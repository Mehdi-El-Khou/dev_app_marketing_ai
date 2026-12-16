"""Préparation des DATASETS RÉELS de publicités (sources publiques, licences vérifiées).

Sources (Hugging Face Hub, téléchargées via l'API publique du Dataset Viewer) :
    1. tikultra/tiktok-ads  (licence CC-BY-NC 4.0, usage non commercial)
       -> ~2 000 vraies publicités TikTok avec leurs métriques mesurées
          (vues, likes, commentaires, partages, enregistrements, taux d'engagement).
    2. PeterBrendan/Ads_Creative_Ad_Copy_Programmatic  (licence MIT)
       -> ~7 100 textes de vraies bannières publicitaires web (format 300x250, 728x90…).

Prétraitement appliqué (voir clean_text et les filtres plus bas) :
    • suppression des colonnes personnelles (identifiants, noms d'utilisateur, liens, auteurs) ;
    • suppression des URL, @mentions, emails et numéros de téléphone dans les textes ;
    • normalisation des espaces, textes trop courts ou trop longs écartés ;
    • suppression des doublons (texte normalisé) ;
    • exclusion des thèmes sensibles (politique, jeux d'argent, alcool, contenus adultes…) ;
    • TikTok : on garde seulement les publicités avec assez de vues (>= 1 000) pour que le taux
      d'engagement soit statistiquement significatif.

Usage :  python prepare_real_datasets.py      (écrit data/real/*.csv)
"""
from __future__ import annotations

import csv
import hashlib
import re
import time
from pathlib import Path
from typing import Any

import httpx

DATA_DIR = Path(__file__).parent / "data" / "real"
ROWS_API = "https://datasets-server.huggingface.co/rows"
PAGE = 100

TIKTOK_REPO = "tikultra/tiktok-ads"
BANNER_REPO = "PeterBrendan/Ads_Creative_Ad_Copy_Programmatic"

TIKTOK_CSV = DATA_DIR / "tiktok_ads_real.csv"
BANNER_CSV = DATA_DIR / "banner_ads_real.csv"

MIN_VIEWS = 1000

SENSITIVE = re.compile(
    r"(?i)\b(vote|election|elect|candidate|senator|congress|republican|democrat|trump|biden|campaign for|"
    r"casino|betting|bet now|poker|gambl|lottery|alcohol|beer|vodka|whisky|wine|cbd|cannabis|vape|"
    r"tobacco|cigar|sexy|dating|hookup|onlyfans|xxx|church|fellowship|worship|gun|firearm|weapon)\b"
)
URL_RE = re.compile(r"(https?://\S+|www\.\S+|\b\S+\.(com|net|org|io|co|fr|ma|uk|de|br)(/\S*)?\b)", re.I)
MENTION_RE = re.compile(r"@[\w.]+")
EMAIL_RE = re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.]+\b")
PHONE_RE = re.compile(r"\+?\d[\d\s().-]{7,}\d")


def clean_text(text: Any) -> str:
    t = str(text or "")
    t = EMAIL_RE.sub(" ", t)
    t = URL_RE.sub(" ", t)
    t = MENTION_RE.sub(" ", t)
    t = PHONE_RE.sub(" ", t)
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r"\s*\n\s*", "\n", t)
    return t.strip()


def _key(text: str) -> str:
    return hashlib.md5(re.sub(r"\W+", "", text.lower()).encode()).hexdigest()


def fetch_rows(repo: str, config: str = "default", split: str = "train") -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    offset = 0
    with httpx.Client(timeout=60, headers={"User-Agent": "MarketGenAI/1.0 (educational project)"}) as client:
        while True:
            params = {"dataset": repo, "config": config, "split": split, "offset": offset, "length": PAGE}
            for attempt in range(5):
                r = client.get(ROWS_API, params=params)
                if r.status_code == 200:
                    break
                time.sleep(2 + attempt * 3)
            r.raise_for_status()
            data = r.json()
            batch = [x["row"] for x in data.get("rows", [])]
            rows.extend(batch)
            total = data.get("num_rows_total", 0)
            offset += PAGE
            print(f"  {repo} : {len(rows)}/{total}", end="\r")
            if not batch or offset >= total:
                break
    print()
    return rows


def build_tiktok() -> int:
    raw = fetch_rows(TIKTOK_REPO)
    seen: set[str] = set()
    kept = 0
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open(TIKTOK_CSV, "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["caption", "cta_button_text", "ad_format", "region", "category", "views", "likes",
                    "comments", "shares", "saves", "engagement_rate_pct"])
        for row in raw:
            caption = clean_text(row.get("caption") or row.get("title"))
            views = int(row.get("view_count") or 0)
            if views < MIN_VIEWS or not (15 <= len(caption) <= 1500):
                continue
            if SENSITIVE.search(caption) or SENSITIVE.search(str(row.get("advertiser_legal_name") or "")):
                continue
            k = _key(caption)
            if k in seen:
                continue
            seen.add(k)
            likes = int(row.get("like_count") or 0)
            comments = int(row.get("comment_count") or 0)
            shares = int(row.get("share_count") or 0)
            saves = int(row.get("save_count") or 0)
            rate = row.get("engagement_rate_pct")
            if rate is None:
                rate = 100.0 * (likes + comments + shares + saves) / views
            w.writerow([caption, clean_text(row.get("cta_button_text"))[:40], row.get("ad_format") or "",
                        row.get("region") or "", row.get("classify") or "", views, likes, comments, shares,
                        saves, round(float(rate), 4)])
            kept += 1
    print(f"TikTok : {len(raw)} lignes brutes -> {kept} publicités conservées ({TIKTOK_CSV.name})")
    return kept


def fetch_csv(url: str) -> list[dict[str, Any]]:
    """Fichier CSV publié directement dans le dépôt (évite la limite de débit de l'API par pages)."""
    import io

    with httpx.Client(timeout=120, follow_redirects=True,
                      headers={"User-Agent": "MarketGenAI/1.0 (educational project)"}) as client:
        r = client.get(url)
        r.raise_for_status()
    return list(csv.DictReader(io.StringIO(r.content.decode("utf-8", errors="replace"))))


BANNER_CSV_URL = f"https://huggingface.co/datasets/{BANNER_REPO}/resolve/main/Ads_Creative_Ad_Copy_Programmatic.csv"


def build_banners() -> int:
    raw = fetch_csv(BANNER_CSV_URL)
    seen: set[str] = set()
    kept = 0
    with open(BANNER_CSV, "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["text", "dimensions"])
        for row in raw:
            text = clean_text(row.get("text"))
            if not (20 <= len(text) <= 400) or len(text.split()) < 4 or SENSITIVE.search(text):
                continue
            k = _key(text)
            if k in seen:
                continue
            seen.add(k)
            w.writerow([text, row.get("dimensions") or ""])
            kept += 1
    print(f"Bannières : {len(raw)} lignes brutes -> {kept} publicités conservées ({BANNER_CSV.name})")
    return kept


if __name__ == "__main__":
    import sys

    if "--banners-only" not in sys.argv:
        build_tiktok()
    build_banners()
