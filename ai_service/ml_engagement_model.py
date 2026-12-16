"""Modèle de Machine Learning supervisé — prédiction du potentiel d'engagement.

Pipeline complet et reproductible :
    1. Données     : jeu RÉEL (data/real_posts.csv) s'il est fourni, sinon jeu SIMULÉ
                     documenté (data/training_dataset.csv, exporté pour transparence).
    2. Features    : 12 variables NLP extraites du texte (voir FEATURE_NAMES).
    3. Découpage   : 80 % entraînement / 20 % test (random_state=42).
    4. Modèles     : DummyRegressor (baseline) vs LinearRegression vs RandomForestRegressor.
    5. Tuning      : GridSearchCV (validation croisée 5 plis) sur le RandomForest.
    6. Évaluation  : MAE, RMSE, R² sur le jeu de test + R² moyen en validation croisée.
    7. Sauvegarde  : engagement_model.pkl (modèle + métadonnées) et model_metrics.json.

Usage :
    python ml_engagement_model.py                 # entraîne (données réelles si présentes)
    python ml_engagement_model.py --data mon.csv  # entraîne sur un CSV réel

Format d'un CSV réel : colonnes hook, body, cta, hashtag_count, platform, engagement_score (0-100).

⚠️ Honnêteté scientifique : sans données réelles, le modèle apprend sur un jeu SIMULÉ dont
la cible est générée par des règles issues des bonnes pratiques marketing (longueur de l'accroche,
CTA, hashtags par plateforme…) avec interactions non linéaires et bruit. Il démontre la chaîne
ML de bout en bout ; ses prédictions sont des estimations, pas des mesures d'engagement réel.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import GridSearchCV, KFold, cross_val_predict, cross_val_score, train_test_split

from nlp_scorer import BANNED_CLICHES, CTA_ACTION_VERBS, EMOJI_RE, READER_RE

BASE_DIR = Path(__file__).parent
MODEL_PATH = BASE_DIR / "engagement_model.pkl"
METRICS_PATH = BASE_DIR / "model_metrics.json"
DATA_DIR = BASE_DIR / "data"
REAL_DATA_PATH = DATA_DIR / "real_posts.csv"
SIMULATED_DATA_PATH = DATA_DIR / "training_dataset.csv"
REAL_TIKTOK_PATH = DATA_DIR / "real" / "tiktok_ads_real.csv"
MODEL_VERSION = 4
RANDOM_STATE = 42
# Le modèle entraîné sur de VRAIES publicités TikTok s'applique à TikTok et aux vidéos verticales courtes
# (Reels Instagram / Facebook). Les publications du fil, LinkedIn et le Web gardent le modèle simulé.
REAL_MODEL_PLATFORMS = {"TIKTOK"}
SHORT_VIDEO_PLATFORMS = {"INSTAGRAM", "FACEBOOK"}

PLATFORM_CODE = {"INSTAGRAM": 0, "LINKEDIN": 1, "FACEBOOK": 2, "TIKTOK": 3, "WEB": 4}

FEATURE_NAMES = [
    "hook_len",
    "body_len",
    "hook_has_question",
    "hook_has_number",
    "hook_addresses_reader",
    "paragraph_count",
    "has_structure",
    "has_strong_cta",
    "hashtag_count",
    "cliche_count",
    "emoji_count",
    "platform_code",
]

FEATURE_LABELS_FR = {
    "hook_len": "Longueur de l'accroche",
    "body_len": "Longueur du texte",
    "hook_has_question": "Question dans l'accroche",
    "hook_has_number": "Chiffre dans l'accroche",
    "hook_addresses_reader": "Interpellation du lecteur",
    "paragraph_count": "Nombre de paragraphes",
    "has_structure": "Structure (puces)",
    "has_strong_cta": "CTA avec verbe d'action",
    "hashtag_count": "Nombre de hashtags",
    "cliche_count": "Clichés détectés",
    "emoji_count": "Nombre d'emojis",
    "platform_code": "Plateforme",
}


# ---------------------------------------------------------------------------
# 1. Extraction de caractéristiques (feature engineering)
# ---------------------------------------------------------------------------
def extract_features(hook: str, body: str, cta: str, hashtag_count: int, platform: str) -> list[float]:
    hook = (hook or "").strip()
    body = (body or "").strip()
    cta = (cta or "").strip()
    full = f"{hook}\n{body}\n{cta}".lower()
    return [
        float(len(hook)),
        float(len(body)),
        1.0 if "?" in hook else 0.0,
        1.0 if re.search(r"\d", hook) else 0.0,
        1.0 if READER_RE.search(hook.lower()) else 0.0,
        float(len([p for p in body.split("\n") if p.strip()])),
        1.0 if re.search(r"(•|→|✓|✅|^\s*\d+[.)]|^\s*- )", body, flags=re.MULTILINE) else 0.0,
        1.0 if any(v in cta.lower() for v in CTA_ACTION_VERBS) else 0.0,
        float(hashtag_count),
        float(sum(1 for c in BANNED_CLICHES if c in full)),
        float(len(EMOJI_RE.findall(full))),
        float(PLATFORM_CODE.get((platform or "").upper(), 0)),
    ]


# ---------------------------------------------------------------------------
# 2. Données
# ---------------------------------------------------------------------------
def _simulated_target(f: dict[str, float], rng: np.random.Generator) -> float:
    """Cible simulée : bonnes pratiques marketing + interactions plateforme + bruit."""
    plat = int(f["platform_code"])
    s = 35.0
    # Accroche : courbe en cloche autour de 60-120 caractères
    s += 14.0 * np.exp(-(((f["hook_len"] - 90.0) / 55.0) ** 2))
    s += 6.0 * f["hook_has_question"] + 4.0 * f["hook_has_number"] + 4.0 * f["hook_addresses_reader"]
    # Longueur du corps : LinkedIn récompense les textes longs, TikTok/Instagram les textes courts
    ideal_body = {1: 900.0, 3: 250.0, 0: 400.0, 2: 450.0, 4: 700.0}[plat]
    s += 10.0 * np.exp(-(((f["body_len"] - ideal_body) / (ideal_body * 0.6)) ** 2))
    s += 2.0 * min(f["paragraph_count"], 5.0) + 5.0 * f["has_structure"]
    s += 9.0 * f["has_strong_cta"]
    # Hashtags : zone idéale différente selon la plateforme
    lo, hi = {0: (5, 10), 1: (3, 5), 2: (1, 4), 3: (3, 6), 4: (0, 3)}[plat]
    if lo <= f["hashtag_count"] <= hi:
        s += 7.0
    else:
        s -= 1.2 * min(abs(f["hashtag_count"] - lo), abs(f["hashtag_count"] - hi))
    # Emojis : utiles sur Instagram/TikTok, pénalisants sur LinkedIn au-delà de 3
    if plat in (0, 3):
        s += 1.5 * min(f["emoji_count"], 4.0)
    elif plat == 1 and f["emoji_count"] > 3:
        s -= 2.0 * (f["emoji_count"] - 3)
    # Clichés : forte pénalité
    s -= 8.0 * f["cliche_count"]
    # Bruit (variabilité réelle de l'engagement : heure, audience, algorithme…)
    s += float(rng.normal(0.0, 4.0))
    return float(np.clip(s, 0.0, 100.0))


def build_simulated_dataset(n: int = 2000) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(RANDOM_STATE)
    X_rows: list[list[float]] = []
    y_rows: list[float] = []
    for _ in range(n):
        f = {
            "hook_len": float(rng.integers(8, 240)),
            "body_len": float(rng.integers(40, 1600)),
            "hook_has_question": float(rng.random() < 0.4),
            "hook_has_number": float(rng.random() < 0.35),
            "hook_addresses_reader": float(rng.random() < 0.55),
            "paragraph_count": float(rng.integers(1, 9)),
            "has_structure": float(rng.random() < 0.55),
            "has_strong_cta": float(rng.random() < 0.7),
            "hashtag_count": float(rng.integers(0, 16)),
            "cliche_count": float(rng.choice([0, 1, 2, 3], p=[0.6, 0.25, 0.1, 0.05])),
            "emoji_count": float(rng.integers(0, 9)),
            "platform_code": float(rng.integers(0, 5)),
        }
        X_rows.append([f[name] for name in FEATURE_NAMES])
        y_rows.append(_simulated_target(f, rng))

    DATA_DIR.mkdir(exist_ok=True)
    with open(SIMULATED_DATA_PATH, "w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        writer.writerow(FEATURE_NAMES + ["engagement_score"])
        for x, y in zip(X_rows, y_rows):
            writer.writerow([*x, round(y, 2)])
    return np.array(X_rows), np.array(y_rows)


def load_real_dataset(path: Path) -> tuple[np.ndarray, np.ndarray]:
    X_rows: list[list[float]] = []
    y_rows: list[float] = []
    with open(path, newline="", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            try:
                y = float(row["engagement_score"])
            except (KeyError, ValueError):
                continue
            X_rows.append(
                extract_features(
                    row.get("hook", ""),
                    row.get("body", ""),
                    row.get("cta", ""),
                    int(float(row.get("hashtag_count") or 0)),
                    row.get("platform", "INSTAGRAM"),
                )
            )
            y_rows.append(y)
    if len(y_rows) < 50:
        raise ValueError(f"{path} contient trop peu de lignes exploitables ({len(y_rows)} < 50).")
    return np.array(X_rows), np.array(y_rows)


def split_caption(caption: str) -> tuple[str, str]:
    """Découpe une légende réelle en (accroche, corps) : 1re ligne, ou 1re phrase si tout tient sur une ligne."""
    lines = [ln for ln in (caption or "").split("\n") if ln.strip()]
    if not lines:
        return "", ""
    if len(lines) == 1:
        m = re.match(r"(.{10,}?[.!?])\s+(.+)", lines[0], flags=re.S)
        if m:
            return m.group(1).strip(), m.group(2).strip()
        return lines[0].strip(), ""
    return lines[0].strip(), "\n".join(lines[1:]).strip()


def load_real_tiktok(path: Path = REAL_TIKTOK_PATH) -> dict[str, Any]:
    """Vraies publicités TikTok -> textes, variables, cible (rang centile 0-100) et taux brut en %."""
    from scipy.stats import rankdata

    captions: list[str] = []
    cats: list[list[str]] = []
    X_rows: list[list[float]] = []
    rates: list[float] = []
    with open(path, newline="", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            if row.get("region") == "FAKE-AD":
                continue
            try:
                rate = float(row["engagement_rate_pct"])
            except (KeyError, ValueError):
                continue
            caption = row.get("caption", "")
            hook, body = split_caption(caption)
            tags = len(re.findall(r"#\w+", caption))
            captions.append(caption)
            cats.append([row.get("region", ""), row.get("ad_format", ""), row.get("cta_button_text", "")])
            X_rows.append(extract_features(hook, body, row.get("cta_button_text", ""), tags, "TIKTOK"))
            rates.append(rate)
    raw = np.array(rates)
    # Cible = rang centile du taux d'engagement (0 = la moins engageante, 100 = la plus engageante) :
    # robuste aux valeurs extrêmes (taux de 0,01 % à plus de 30 %).
    y = 100.0 * (rankdata(raw) - 1) / max(len(raw) - 1, 1)
    return {"captions": np.array(captions, dtype=object), "cats": np.array(cats, dtype=object),
            "X": np.array(X_rows), "y": y, "raw": raw}


CONTEXT_COLUMNS = ["region", "ad_format", "cta_button"]
CONTEXT_LABELS_FR = {"region": "Région", "ad_format": "Format de la pub", "cta_button": "Bouton d'action"}
TEXT_SCORE_LABEL = "Contenu du texte (TF-IDF)"
RIDGE_ALPHA = 0.5


class TikTokTextPipeline:
    """Étape 1 du modèle réel : lit le CONTENU du texte.

    TF-IDF mots (1-2) + TF-IDF caractères (2-5) + région / format / bouton (one-hot) + 12 variables,
    puis une régression Ridge qui en tire un « score texte » (0-100).
    """

    def fit(self, captions: np.ndarray, cats: np.ndarray, X: np.ndarray, y: np.ndarray) -> "TikTokTextPipeline":
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.linear_model import Ridge
        from sklearn.preprocessing import OneHotEncoder

        self.words = TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True).fit(captions)
        self.chars = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), min_df=3, sublinear_tf=True).fit(captions)
        self.onehot = OneHotEncoder(handle_unknown="ignore", min_frequency=5).fit(cats)
        self.scale = X.max(axis=0) + 1e-9
        self.ridge = Ridge(alpha=RIDGE_ALPHA).fit(self.matrix(captions, cats, X), y)
        return self

    def matrix(self, captions: np.ndarray, cats: np.ndarray, X: np.ndarray):
        from scipy.sparse import csr_matrix, hstack

        return hstack([
            self.words.transform(captions), self.chars.transform(captions),
            self.onehot.transform(cats), csr_matrix(X / self.scale),
        ]).tocsr()

    def text_score(self, captions: np.ndarray, cats: np.ndarray, X: np.ndarray) -> np.ndarray:
        return self.ridge.predict(self.matrix(captions, cats, X))

    def context(self, cats: np.ndarray) -> np.ndarray:
        return self.onehot.transform(cats).toarray()

    def context_names(self) -> list[str]:
        return [str(n) for n in self.onehot.get_feature_names_out(CONTEXT_COLUMNS)]


def _oof_text_scores(captions: np.ndarray, cats: np.ndarray, X: np.ndarray, y: np.ndarray) -> np.ndarray:
    """Score texte « hors échantillon » : chaque publicité est notée par un pipeline qui ne l'a PAS vue
    (5 plis). Évite que le modèle final apprenne sur un score texte trop optimiste (fuite)."""
    out = np.zeros(len(y))
    for fit_idx, pred_idx in KFold(5, shuffle=True, random_state=RANDOM_STATE).split(X):
        pipe = TikTokTextPipeline().fit(captions[fit_idx], cats[fit_idx], X[fit_idx], y[fit_idx])
        out[pred_idx] = pipe.text_score(captions[pred_idx], cats[pred_idx], X[pred_idx])
    return out


def _real_features(pipe: TikTokTextPipeline, text_scores: np.ndarray, cats: np.ndarray, X: np.ndarray) -> np.ndarray:
    """Étape 2 : 12 variables + contexte (région, format, bouton) + score texte."""
    return np.hstack([X, pipe.context(cats), text_scores[:, None]])


def _grouped_importances(pipe: TikTokTextPipeline, importances: np.ndarray) -> list[dict[str, Any]]:
    names = FEATURE_NAMES + pipe.context_names() + ["text_score"]
    groups: dict[str, float] = {}
    for name, imp in zip(names, importances):
        if name in FEATURE_LABELS_FR:
            key = name
        elif name == "text_score":
            key = "text_score"
        else:
            key = next(c for c in CONTEXT_COLUMNS if name.startswith(c + "_"))
        groups[key] = groups.get(key, 0.0) + float(imp)
    labels = {**FEATURE_LABELS_FR, **CONTEXT_LABELS_FR, "text_score": TEXT_SCORE_LABEL}
    return sorted(
        ({"feature": k, "label": labels[k], "importance": round(v, 4)} for k, v in groups.items()),
        key=lambda d: d["importance"], reverse=True,
    )


GB_PARAM_GRID = {"learning_rate": [0.03, 0.05], "max_depth": [2, 3], "n_estimators": [400, 800], "subsample": [0.8]}


def train_real_tiktok() -> dict[str, Any] | None:
    """Entraîne et évalue le modèle sur les VRAIES publicités TikTok (si le fichier est présent).

    Modèle en 2 étapes (« stacking ») :
        1. TikTokTextPipeline : TF-IDF du texte + contexte -> Ridge -> score texte ;
        2. GradientBoosting   : 12 variables + contexte + score texte -> rang d'engagement (0-100).
    """
    if not REAL_TIKTOK_PATH.exists():
        return None
    d = load_real_tiktok()
    caps, cats, X, y, raw = d["captions"], d["cats"], d["X"], d["y"], d["raw"]
    if len(y) < 200:
        return None
    tr, te = train_test_split(np.arange(len(y)), test_size=0.2, random_state=RANDOM_STATE)

    # Étape 1 : score texte (hors échantillon sur l'entraînement, pipeline entraîné sur le train pour le test)
    oof = _oof_text_scores(caps[tr], cats[tr], X[tr], y[tr])
    pipe = TikTokTextPipeline().fit(caps[tr], cats[tr], X[tr], y[tr])
    F_train = _real_features(pipe, oof, cats[tr], X[tr])
    F_test = _real_features(pipe, pipe.text_score(caps[te], cats[te], X[te]), cats[te], X[te])
    y_train, y_test = y[tr], y[te]

    baseline = DummyRegressor(strategy="mean").fit(F_train, y_train)
    linear = LinearRegression().fit(F_train, y_train)
    old_forest = RandomForestRegressor(n_estimators=300, max_depth=6, min_samples_leaf=3,
                                       random_state=RANDOM_STATE, n_jobs=-1).fit(X[tr], y_train)
    forest = RandomForestRegressor(n_estimators=500, max_depth=8, min_samples_leaf=3,
                                   random_state=RANDOM_STATE, n_jobs=-1).fit(F_train, y_train)
    grid = GridSearchCV(GradientBoostingRegressor(random_state=RANDOM_STATE), GB_PARAM_GRID,
                        cv=5, scoring="r2", n_jobs=-1)
    grid.fit(F_train, y_train)
    gbr: GradientBoostingRegressor = grid.best_estimator_
    cv_scores = cross_val_score(gbr, F_train, y_train, cv=5, scoring="r2", n_jobs=-1)

    metrics = {
        "dataset_source": "réel : publicités TikTok publiques (Hugging Face tikultra/tiktok-ads, CC-BY-NC 4.0)",
        "dataset_size": int(len(y)),
        "train_size": int(len(y_train)),
        "test_size": int(len(y_test)),
        "target": "rang centile du taux d'engagement mesuré (likes + commentaires + partages + enregistrements / vues)",
        "engagement_rate_median_pct": round(float(np.median(raw)), 3),
        "algorithm": "Stacking : TF-IDF + Ridge (score texte) -> GradientBoostingRegressor",
        "best_params": grid.best_params_,
        "cv_r2_mean": round(float(cv_scores.mean()), 4),
        "cv_r2_std": round(float(cv_scores.std()), 4),
        "test": {
            "baseline_mean": _metrics(y_test, baseline.predict(F_test)),
            "previous_model": _metrics(y_test, old_forest.predict(X[te])),
            "linear_regression": _metrics(y_test, linear.predict(F_test)),
            "random_forest": _metrics(y_test, forest.predict(F_test)),
            "gradient_boosting": _metrics(y_test, gbr.predict(F_test)),
        },
        "feature_importances": _grouped_importances(pipe, gbr.feature_importances_),
        "applies_to": "TikTok + vidéos courtes (Reels Instagram / Facebook)",
    }
    # Modèle final ré-entraîné sur TOUTES les données (mêmes réglages) ; les centiles du taux réel
    # servent à convertir un score (0-100) en taux d'engagement réaliste.
    final_pipe = TikTokTextPipeline().fit(caps, cats, X, y)
    final_model = GradientBoostingRegressor(random_state=RANDOM_STATE, **grid.best_params_)
    final_model.fit(_real_features(final_pipe, _oof_text_scores(caps, cats, X, y), cats, X), y)
    rate_quantiles = [round(float(q), 4) for q in np.percentile(raw, np.arange(101))]
    return {"model": final_model, "pipeline": final_pipe, "metrics": metrics, "rate_quantiles": rate_quantiles}


# ---------------------------------------------------------------------------
# 3. Entraînement + évaluation
# ---------------------------------------------------------------------------
def _metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, float]:
    return {
        "mae": round(float(mean_absolute_error(y_true, y_pred)), 3),
        "rmse": round(float(np.sqrt(mean_squared_error(y_true, y_pred))), 3),
        "r2": round(float(r2_score(y_true, y_pred)), 4),
    }


def train_and_evaluate(data_path: Path | None = None) -> dict[str, Any]:
    if data_path and data_path.exists():
        X, y = load_real_dataset(data_path)
        source = f"réel ({data_path.name})"
    elif REAL_DATA_PATH.exists():
        X, y = load_real_dataset(REAL_DATA_PATH)
        source = f"réel ({REAL_DATA_PATH.name})"
    else:
        X, y = build_simulated_dataset()
        source = "simulé (règles marketing + bruit gaussien)"

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=RANDOM_STATE
    )

    baseline = DummyRegressor(strategy="mean").fit(X_train, y_train)
    linear = LinearRegression().fit(X_train, y_train)

    grid = GridSearchCV(
        RandomForestRegressor(random_state=RANDOM_STATE, n_jobs=-1),
        param_grid={
            "n_estimators": [150, 300],
            "max_depth": [8, 14, None],
            "min_samples_leaf": [1, 3],
        },
        cv=5,
        scoring="r2",
        n_jobs=-1,
    )
    grid.fit(X_train, y_train)
    forest: RandomForestRegressor = grid.best_estimator_

    # Modèle retenu : GradientBoosting (arbres construits l'un après l'autre, chacun corrige les erreurs
    # du précédent). Réglages choisis par validation croisée, comme pour le RandomForest.
    gb_grid = GridSearchCV(GradientBoostingRegressor(random_state=RANDOM_STATE), GB_PARAM_GRID,
                           cv=5, scoring="r2", n_jobs=-1)
    gb_grid.fit(X_train, y_train)
    gbr: GradientBoostingRegressor = gb_grid.best_estimator_
    cv_scores = cross_val_score(gbr, X_train, y_train, cv=5, scoring="r2", n_jobs=-1)
    rf_cv = cross_val_score(forest, X_train, y_train, cv=5, scoring="r2", n_jobs=-1)

    importances = sorted(
        (
            {"feature": name, "label": FEATURE_LABELS_FR[name], "importance": round(float(imp), 4)}
            for name, imp in zip(FEATURE_NAMES, gbr.feature_importances_)
        ),
        key=lambda d: d["importance"],
        reverse=True,
    )

    metrics = {
        "model_version": MODEL_VERSION,
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "dataset_source": source,
        "dataset_size": int(len(y)),
        "train_size": int(len(y_train)),
        "test_size": int(len(y_test)),
        "features": FEATURE_NAMES,
        "algorithm": "GradientBoostingRegressor",
        "best_params": gb_grid.best_params_,
        "random_forest_params": grid.best_params_,
        "cv_r2_mean": round(float(cv_scores.mean()), 4),
        "cv_r2_std": round(float(cv_scores.std()), 4),
        "random_forest_cv_r2_mean": round(float(rf_cv.mean()), 4),
        "test": {
            "baseline_mean": _metrics(y_test, baseline.predict(X_test)),
            "linear_regression": _metrics(y_test, linear.predict(X_test)),
            "random_forest": _metrics(y_test, forest.predict(X_test)),
            "gradient_boosting": _metrics(y_test, gbr.predict(X_test)),
        },
        "feature_importances": importances,
    }

    # Second modèle : entraîné sur de VRAIES publicités TikTok (utilisé pour TikTok et Instagram)
    real = train_real_tiktok()
    if real:
        metrics["real_tiktok"] = real["metrics"]

    joblib.dump(
        {
            "model": gbr,
            "version": MODEL_VERSION,
            "features": FEATURE_NAMES,
            "metrics": metrics,
            "real_model": real["model"] if real else None,
            "real_pipeline": real["pipeline"] if real else None,
            "real_rate_quantiles": real["rate_quantiles"] if real else None,
        },
        MODEL_PATH,
        compress=3,
    )
    with open(METRICS_PATH, "w", encoding="utf-8") as fh:
        json.dump(metrics, fh, ensure_ascii=False, indent=2)
    return metrics


# ---------------------------------------------------------------------------
# 4. Prédiction (utilisée par l'API)
# ---------------------------------------------------------------------------
class EngagementPredictorML:
    def __init__(self) -> None:
        bundle = None
        if MODEL_PATH.exists():
            try:
                bundle = joblib.load(MODEL_PATH)
            except Exception as exc:  # fichier corrompu / version sklearn incompatible
                print(f"[ML] Modèle illisible ({exc}), ré-entraînement.")
        if not isinstance(bundle, dict) or bundle.get("version") != MODEL_VERSION:
            train_and_evaluate()
            bundle = joblib.load(MODEL_PATH)
        self.model = bundle["model"]
        self.metrics: dict[str, Any] = bundle.get("metrics", {})
        self.real_model = bundle.get("real_model")
        self.real_pipeline: TikTokTextPipeline | None = bundle.get("real_pipeline")
        self.real_rate_quantiles: list[float] | None = bundle.get("real_rate_quantiles")

    def predict(
        self,
        hook: str,
        body: str,
        cta: str,
        hashtags: dict[str, list[str]],
        platform: str,
        short_video: bool = False,
    ) -> dict[str, Any]:
        total_tags = sum(len(hashtags.get(k, []) or []) for k in ("broad", "industry", "niche"))
        plat = (platform or "").upper()
        use_real = plat in REAL_MODEL_PLATFORMS or (short_video and plat in SHORT_VIDEO_PLATFORMS)
        if self.real_model is not None and self.real_pipeline is not None and self.real_rate_quantiles and use_real:
            # Modèle RÉEL : texte complet (TF-IDF) + contexte + 12 variables, comme à l'entraînement
            tags = " ".join(f"#{t.lstrip('#')}" for k in ("broad", "industry", "niche") for t in (hashtags.get(k) or []))
            caption = np.array([f"{hook}\n{body}\n{tags}".strip()], dtype=object)
            cats = np.array([["", "spark_ad", ""]], dtype=object)  # région / bouton inconnus -> ignorés
            X1 = np.array([extract_features(hook, body, cta, total_tags, "TIKTOK")])
            text = self.real_pipeline.text_score(caption, cats, X1)
            pred = float(self.real_model.predict(_real_features(self.real_pipeline, text, cats, X1))[0])
            score = int(round(max(0.0, min(100.0, pred))))
            # Le score est un rang centile : on lit le taux d'engagement réellement observé à ce centile
            est_rate = self.real_rate_quantiles[score]
            return {
                "ml_score": score,
                "estimated_engagement_rate": f"{est_rate:.2f}%",
                "model_name": "GradientBoosting + TF-IDF entraîné sur de vraies publicités TikTok",
                "model_source": "real",
            }
        feats = extract_features(hook, body, cta, total_tags, plat)
        pred = float(self.model.predict(np.array([feats]))[0])
        score = int(round(max(0.0, min(100.0, pred))))
        # Conversion indicative en taux d'engagement (0,5 % -> 8 %)
        est_rate = round(0.5 + (score / 100.0) * 7.5, 1)
        return {
            "ml_score": score,
            "estimated_engagement_rate": f"{est_rate}%",
            "model_name": "GradientBoostingRegressor (scikit-learn, GridSearchCV) — données simulées",
            "model_source": "simulated",
        }


# Instancié à l'import par l'API (évite un double entraînement en exécution directe)
ml_predictor = EngagementPredictorML() if __name__ != "__main__" else None  # type: ignore[assignment]

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Entraîne le modèle d'engagement MarketGen AI")
    parser.add_argument("--data", type=Path, default=None, help="CSV de publications réelles")
    args = parser.parse_args()
    # Import par le nom du module : les objets sauvegardés (TikTokTextPipeline) restent lisibles par l'API
    import ml_engagement_model as _module

    m = _module.train_and_evaluate(args.data)
    rf = m["test"]["random_forest"]
    gb = m["test"]["gradient_boosting"]
    base = m["test"]["baseline_mean"]
    lin = m["test"]["linear_regression"]
    print(f"Données       : {m['dataset_source']} — {m['dataset_size']} lignes")
    print(f"Meilleurs hyperparamètres : {m['best_params']}")
    print(f"CV R² (5 plis): {m['cv_r2_mean']} ± {m['cv_r2_std']}")
    print(f"Test baseline : MAE={base['mae']}  R²={base['r2']}")
    print(f"Test linéaire : MAE={lin['mae']}  R²={lin['r2']}")
    print(f"Test RF       : MAE={rf['mae']}  RMSE={rf['rmse']}  R²={rf['r2']}")
    print(f"Test GB       : MAE={gb['mae']}  RMSE={gb['rmse']}  R²={gb['r2']}")
    print("Top 5 variables :", ", ".join(f"{d['label']} ({d['importance']})" for d in m["feature_importances"][:5]))
    real = m.get("real_tiktok")
    if real:
        rt = real["test"]
        print(f"\nDonnées RÉELLES : {real['dataset_source']} — {real['dataset_size']} publicités")
        print(f"Meilleurs hyperparamètres : {real['best_params']}")
        print(f"CV R² (5 plis): {real['cv_r2_mean']} ± {real['cv_r2_std']}")
        for key, label in (("baseline_mean", "baseline"), ("previous_model", "ancien"), ("linear_regression", "linéaire"),
                           ("random_forest", "RF"), ("gradient_boosting", "GB")):
            print(f"Test {label:9}: MAE={rt[key]['mae']}  RMSE={rt[key]['rmse']}  R²={rt[key]['r2']}")
        print("Top 5 variables :", ", ".join(f"{d['label']} ({d['importance']})" for d in real["feature_importances"][:5]))
    print(f"Modèle sauvegardé : {MODEL_PATH}")
