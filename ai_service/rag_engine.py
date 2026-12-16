"""Moteur RAG (Retrieval-Augmented Generation) hybride — scikit-learn.

Retrouve, dans une base de 24 publicités de référence (1 par secteur), celles qui
ressemblent le plus à la demande de l'utilisateur, pour les injecter dans le prompt du LLM.

Recherche hybride (3 signaux combinés) :
    1. TF-IDF sur les MOTS (unigrammes + bigrammes)       -> correspondance exacte des termes
    2. TF-IDF sur les N-GRAMMES DE CARACTÈRES (3 à 5)      -> robuste aux fautes, pluriels,
                                                              conjugaisons ("resto" ~ "restaurant")
    3. Expansion de requête par synonymes métier            -> "voiture" -> automobile, garage…

    score = 0.55 × cos(mots) + 0.45 × cos(caractères)

Avantages : 100 % local, instantané, explicable, aucune dépendance lourde (pas de GPU).
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

DATASET_PATH = Path(__file__).parent / "ads_dataset.json"

WORD_WEIGHT = 0.55
CHAR_WEIGHT = 0.45

# Expansion de requête : termes courants -> vocabulaire présent dans la base
SYNONYMS: dict[str, str] = {
    "resto": "restaurant restauration food",
    "snack": "restauration food fast-food",
    "pizza": "restauration food restaurant",
    "café": "café restauration",
    "voiture": "automobile véhicule garage location",
    "auto": "automobile voiture garage",
    "taxi": "transport mobilité voyage",
    "colis": "livraison logistique transport",
    "appartement": "immobilier logement",
    "maison": "immobilier maison décoration",
    "villa": "immobilier construction",
    "peau": "cosmétique beauté skincare soins",
    "parfum": "beauté cosmétique",
    "maquillage": "beauté cosmétique",
    "salle": "sport fitness",
    "gym": "sport fitness coaching",
    "musculation": "sport fitness",
    "appli": "application tech saas",
    "logiciel": "tech saas logiciel",
    "site": "tech web digital",
    "dentiste": "santé clinique dentaire",
    "médecin": "santé clinique consultation",
    "pharmacie": "santé soins",
    "cours": "éducation formation",
    "école": "éducation formation école",
    "formation": "éducation formation",
    "crédit": "banque finance",
    "assurance": "finance assurance",
    "travaux": "construction rénovation btp",
    "plombier": "construction rénovation",
    "tapis": "artisanat fait main",
    "mariage": "événementiel mariage",
    "hôtel": "hôtellerie hébergement",
    "riad": "hôtellerie riad hébergement",
    "chien": "animaux chien",
    "chat": "animaux chat",
    "solaire": "énergie solaire photovoltaïques",
    "panneau": "énergie solaire panneaux photovoltaïques",
    "photovoltaïque": "énergie solaire panneaux",
    "bague": "bijouterie bijoux",
    "montre": "bijouterie montre luxe",
    "don": "association ong solidarité",
    "vêtement": "mode vêtements e-commerce",
    "chaussure": "mode chaussures",
    "téléphone": "électronique téléphone smartphone",
    "avocat": "juridique conseil",
}


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").lower()).strip()


def expand_query(text: str) -> str:
    tokens = re.findall(r"[\wàâäéèêëîïôöùûüç'-]+", _normalize(text))
    extra = []
    for t in tokens:
        # Gère les pluriels simples : "solaires" -> "solaire", "panneaux" -> "panneau"
        for cand in (t, t[:-1] if t.endswith(("s", "x")) and len(t) > 3 else None):
            if cand and cand in SYNONYMS:
                extra.append(SYNONYMS[cand])
                break
    return " ".join([text, *extra])


class CreativeRAGEngine:
    def __init__(self) -> None:
        with open(DATASET_PATH, "r", encoding="utf-8") as f:
            self.ads: list[dict[str, Any]] = json.load(f)

        # Le secteur et les tags sont répétés pour peser davantage que le texte créatif
        corpus = [
            _normalize(
                f"{ad['sector']} {ad['sector']} {ad['tags']} {ad['tags']} "
                f"{ad['concept']} {ad['hook']} {ad['video_concept']}"
            )
            for ad in self.ads
        ]
        self.word_vectorizer = TfidfVectorizer(
            lowercase=True, ngram_range=(1, 2), strip_accents="unicode", sublinear_tf=True
        )
        self.char_vectorizer = TfidfVectorizer(
            lowercase=True, analyzer="char_wb", ngram_range=(3, 5), strip_accents="unicode",
            sublinear_tf=True,
        )
        self.word_matrix = self.word_vectorizer.fit_transform(corpus)
        self.char_matrix = self.char_vectorizer.fit_transform(corpus)

    def retrieve(
        self,
        company_name: str,
        industry: str,
        topic: str,
        top_k: int = 2,
    ) -> list[dict[str, Any]]:
        # Le secteur et le sujet comptent double ; le nom de l'entreprise est un signal faible
        query = _normalize(expand_query(f"{industry} {industry} {topic} {topic} {company_name}"))
        word_scores = cosine_similarity(self.word_vectorizer.transform([query]), self.word_matrix).flatten()
        char_scores = cosine_similarity(self.char_vectorizer.transform([query]), self.char_matrix).flatten()
        scores = WORD_WEIGHT * word_scores + CHAR_WEIGHT * char_scores
        ranked = scores.argsort()[::-1][:top_k]

        results: list[dict[str, Any]] = []
        for idx in ranked:
            i = int(idx)
            ad = dict(self.ads[i])
            ad["similarity_score"] = round(float(scores[i]), 4)
            ad["word_score"] = round(float(word_scores[i]), 4)
            ad["char_score"] = round(float(char_scores[i]), 4)
            results.append(ad)
        return results

    @property
    def sectors(self) -> list[str]:
        return [ad["sector"] for ad in self.ads]


rag_engine = CreativeRAGEngine()


# ---------------------------------------------------------------------------
# Bibliothèque de VRAIES publicités (données publiques, voir prepare_real_datasets.py)
# ---------------------------------------------------------------------------
REAL_DIR = Path(__file__).parent / "data" / "real"

# Une légende TikTok n'est proposée comme EXEMPLE que si elle a un vrai contenu publicitaire
# (offre, produit, appel à l'action, mention #ad…). Les autres restent utiles pour entraîner le ML.
COMMERCIAL_RE = re.compile(
    r"(?i)(#ad\b|#adv\b|#anzeige|#publi|#sponsored|\bshop\b|\bbuy\b|\bsale\b|\b\d+\s?%|\boff\b|\bdeal|"
    r"\boffer|\bdiscount|\border\b|\bbook\b|\bnew\b|\blaunch|\bcollection\b|\bavailable\b|\bfree\b|"
    r"\btry\b|\bdiscover|link in bio|\bget (yours|it|the|tickets)|\bintroducing|\blimited\b|\bstore\b|"
    r"\bproduct|€|\$|£|promo|\bcode\b|download|subscribe|\bvisit\b|delivery|\bhotel|\btravel|\bmenu\b|"
    r"\brecipe|\bskin|\bserum|\bcream)"
)
# Publicité DÉCLARÉE par le créateur (mention légale #ad, partenariat, publicité…)
DECLARED_AD_RE = re.compile(
    r"(?i)(#ad\b|#ads\b|#adv\b|^ad\b|\bad\s*[|:]|#sponsored|#sponsoris|#publi|publicité|#anzeige|#werbung|"
    r"#\w*partner\b|paid partnership)"
)
# Exclus des exemples : vulgarité (ce ne sont pas des modèles à montrer à un client) et offres d'emploi
EXCLUDED_RE = re.compile(r"(?i)(\bshi+t?\b|\bfuck|\bwtf\b|\bbitch|\bdamn\b|\bass\b|\bjobs?\b|\bcareers?\b|"
                         r"\bhiring\b|\bpositions\b|\brecruit)")
# Seuil de similarité (mots) au-dessus duquel un exemple est considéré « du même univers » que le brief.
# Seulement les MOTS : les n-grammes de caractères rapprochaient des pubs sans rapport via des mots
# français communs (« profitez », « week-end »…).
MIN_SECTOR_SIMILARITY = 0.08
# Bannières : seuil plus strict (textes très courts, donc plus de faux rapprochements)
BANNER_MIN_SIMILARITY = 0.11


class RealAdsLibrary:
    """~8 000 publicités réellement diffusées : légendes TikTok (avec engagement mesuré) et bannières web.

    Sert d'exemples concrets dans le prompt : Gemini s'inspire de leur rythme, de leurs accroches et de
    leurs CTA (sans recopier ni phrases, ni marques, ni chiffres). La recherche se fait en anglais
    (langue majoritaire des données) à partir des mots-clés anglais du secteur trouvé par le RAG.
    """

    def __init__(self) -> None:
        import bisect
        import csv

        self.ads: list[dict[str, Any]] = []
        tiktok_path = REAL_DIR / "tiktok_ads_real.csv"
        banner_path = REAL_DIR / "banner_ads_real.csv"
        if tiktok_path.exists():
            with open(tiktok_path, newline="", encoding="utf-8") as fh:
                rows = [r for r in csv.DictReader(fh) if r.get("region") != "FAKE-AD"]
            rates = sorted(float(r["engagement_rate_pct"]) for r in rows)
            n = max(len(rates) - 1, 1)
            for r in rows:
                rate = float(r["engagement_rate_pct"])
                # rang centile de l'engagement réel (0 = le plus faible, 100 = le plus fort)
                pct = 100.0 * bisect.bisect_left(rates, rate) / n
                caption = r["caption"].strip()
                self.ads.append({
                    "source": "TikTok", "text": caption, "engagement_pct": round(pct),
                    "engagement_rate": rate, "views": int(r["views"]), "cta": r.get("cta_button_text", ""),
                    "commercial": bool(COMMERCIAL_RE.search(caption)) and not EXCLUDED_RE.search(caption),
                    "declared_ad": bool(DECLARED_AD_RE.search(caption)) and not EXCLUDED_RE.search(caption),
                })
        if banner_path.exists():
            with open(banner_path, newline="", encoding="utf-8") as fh:
                for r in csv.DictReader(fh):
                    text = " · ".join(line.strip() for line in r["text"].splitlines() if line.strip())
                    self.ads.append({"source": "Bannière web", "text": text, "engagement_pct": None,
                                     "dimensions": r.get("dimensions", ""),
                                     "commercial": not EXCLUDED_RE.search(text), "declared_ad": True})
        self.ready = len(self.ads) > 0
        if not self.ready:
            return
        corpus = [_normalize(a["text"]) for a in self.ads]
        self.word_vectorizer = TfidfVectorizer(
            lowercase=True, ngram_range=(1, 2), strip_accents="unicode", sublinear_tf=True,
            stop_words="english", min_df=1,
        )
        self.word_matrix = self.word_vectorizer.fit_transform(corpus)

    @property
    def counts(self) -> dict[str, int]:
        out: dict[str, int] = {}
        for a in self.ads:
            out[a["source"]] = out.get(a["source"], 0) + 1
        out["TikTok utilisables comme exemples"] = sum(1 for a in self.ads if a["source"] == "TikTok" and a["commercial"])
        return out

    def _ranked(self, query: str, source: str, pool: int) -> list[tuple[float, dict[str, Any]]]:
        q = _normalize(query)
        scores = cosine_similarity(self.word_vectorizer.transform([q]), self.word_matrix).flatten()
        idx = [
            i for i in scores.argsort()[::-1]
            if self.ads[int(i)]["source"] == source and self.ads[int(i)]["commercial"]
        ][:pool]
        return [(float(scores[int(i)]), self.ads[int(i)]) for i in idx]

    def examples_for(self, sector_ad: dict[str, Any], topic: str, platform: str,
                     content_type: str = "POST") -> list[dict[str, Any]]:
        """Exemples réels adaptés à la plateforme. LinkedIn : aucun (aucune donnée réelle B2B pertinente)."""
        if not self.ready or platform == "LINKEDIN":
            return []
        query = " ".join([
            " ".join(sector_ad.get("photo_tags") or []), " ".join(sector_ad.get("video_tags") or []), topic,
        ])
        short_video = platform == "TIKTOK" or content_type == "VIDEO_SCRIPT"
        picks: list[tuple[str, dict[str, Any]]] = []  # (type de correspondance, publicité)
        if short_video or platform == "INSTAGRAM":
            wanted = 3 if short_video else 2
            ranked = self._ranked(query, "TikTok", pool=400)
            # 1) même univers que le brief : parmi les plus proches, on privilégie le MEILLEUR engagement réel
            close = [x for x in ranked if x[0] >= MIN_SECTOR_SIMILARITY][:30]
            close.sort(key=lambda x: x[1]["engagement_pct"] or 0, reverse=True)
            picks += [("secteur", a) for _, a in close[:wanted]]
            # 2) sinon : références de STYLE = publicités DÉCLARÉES (#ad…) parmi les plus engageantes
            if len(picks) < wanted:
                chosen = {id(a) for _, a in picks}
                best = sorted((a for _, a in ranked if id(a) not in chosen and a["declared_ad"]),
                              key=lambda a: a["engagement_pct"] or 0, reverse=True)
                picks += [("style", a) for a in best[: wanted - len(picks)]]
        if not short_video:
            wanted = 1 if platform == "INSTAGRAM" else 3
            banners = [x for x in self._ranked(query, "Bannière web", pool=wanted) if x[0] >= BANNER_MIN_SIMILARITY]
            picks += [("secteur", a) for _, a in banners]
        return [
            {
                "source": a["source"],
                "match": match,
                "text": a["text"][:260],
                "engagementPercentile": a.get("engagement_pct"),
                "engagementRate": a.get("engagement_rate"),
            }
            for match, a in picks
        ]


real_ads = RealAdsLibrary()
