"""Moteur de visuels publicitaires — chaîne de fournisseurs, du meilleur au plus simple.

    1. Génération d'image IA Gemini (si le compte Google y a accès : forfait avec facturation)
       -> visuel publicitaire 100 % original, au bon format.
    2. Pexels (si PEXELS_API_KEY)          -> photos professionnelles libres de droits.
    3. Unsplash (si UNSPLASH_ACCESS_KEY)   -> photos professionnelles libres de droits.
    4. Openverse (sans clé)                -> photos sous licence Creative Commons (crédit affiché).
    5. Aucun résultat                       -> l'interface affiche un fond graphique aux couleurs de la marque.

Les images générées par l'IA sont enregistrées dans <projet>/storage/generated et servies
par l'application Next.js via /api/media/<fichier>.
"""
from __future__ import annotations

import asyncio
import json
import os
import re
import time
import uuid
from pathlib import Path
from typing import Any, Optional
from urllib.parse import quote

import httpx

PROJECT_ROOT = Path(__file__).resolve().parent.parent
GENERATED_DIR = PROJECT_ROOT / "storage" / "generated"

IMAGE_MODELS = ["gemini-3.1-flash-image", "gemini-3-pro-image", "gemini-2.5-flash-image"]
USER_AGENT = "MarketGenAI/1.0 (educational project)"

# Formats acceptés par le générateur d'images
GEMINI_RATIOS = {"1:1", "4:5", "9:16", "16:9", "3:4", "4:3"}

CACHE_FILE = PROJECT_ROOT / "storage" / "visual_cache.json"

_disabled_until: dict[str, float] = {}  # fournisseur -> timestamp de réactivation
_CACHE_TTL = 7 * 24 * 3600.0  # les résultats de recherche sont stables : on économise les quotas des API
_image_semaphore = asyncio.Semaphore(3)
_search_semaphore = asyncio.Semaphore(2)  # politesse envers les API gratuites (limites de requêtes)


def _load_cache() -> dict[str, tuple[float, list[dict[str, Any]]]]:
    try:
        raw = json.loads(CACHE_FILE.read_text(encoding="utf-8"))
        return {k: (float(v[0]), list(v[1])) for k, v in raw.items()}
    except Exception:
        return {}


def _save_cache() -> None:
    try:
        CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
        fresh = {k: v for k, v in _cache.items() if time.time() - v[0] < _CACHE_TTL}
        CACHE_FILE.write_text(json.dumps(fresh, ensure_ascii=False), encoding="utf-8")
    except Exception as exc:
        print(f"[Visuels] cache non enregistré : {exc}")


_cache: dict[str, tuple[float, list[dict[str, Any]]]] = _load_cache()


def _is_disabled(provider: str) -> bool:
    return _disabled_until.get(provider, 0) > time.time()


def _disable(provider: str, seconds: float, reason: str) -> None:
    _disabled_until[provider] = time.time() + seconds
    print(f"[Visuels] {provider} désactivé {int(seconds)}s : {reason[:120]}")


def provider_status() -> dict[str, bool]:
    return {
        "gemini_image": bool(os.getenv("GEMINI_API_KEY", "").strip()) and not _is_disabled("gemini_image"),
        "pexels": bool(os.getenv("PEXELS_API_KEY", "").strip()),
        "unsplash": bool(os.getenv("UNSPLASH_ACCESS_KEY", "").strip()),
        "openverse": not _is_disabled("openverse"),
    }


# ---------------------------------------------------------------------------
# 1. Génération IA (Gemini)
# ---------------------------------------------------------------------------
def _gemini_generate_sync(prompt: str, ratio: str) -> Optional[dict[str, Any]]:
    from google import genai
    from google.genai import types

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or _is_disabled("gemini_image"):
        return None
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=60_000))
    full_prompt = (
        f"{prompt}\n\nStyle: premium commercial advertising photography, photorealistic, sharp focus, "
        "professional color grading, strong focal point, generous negative space for ad text overlay. "
        "Absolutely NO text, NO letters, NO logos, NO watermarks in the image."
    )
    last_err = ""
    for model in IMAGE_MODELS:
        try:
            res = client.models.generate_content(
                model=model,
                contents=full_prompt,
                config=types.GenerateContentConfig(
                    response_modalities=["IMAGE"],
                    image_config=types.ImageConfig(aspect_ratio=ratio if ratio in GEMINI_RATIOS else "1:1"),
                ),
            )
            for part in res.candidates[0].content.parts:
                data = getattr(part, "inline_data", None)
                if data and data.data:
                    ext = "png" if "png" in (data.mime_type or "") else "jpg"
                    GENERATED_DIR.mkdir(parents=True, exist_ok=True)
                    name = f"{uuid.uuid4().hex}.{ext}"
                    (GENERATED_DIR / name).write_bytes(data.data)
                    return {"url": f"/api/media/{name}", "provider": f"IA générative ({model})", "credit": None}
        except Exception as exc:
            last_err = str(exc)
            if "limit: 0" in last_err or "RESOURCE_EXHAUSTED" in last_err:
                # Forfait sans accès aux images : inutile de réessayer à chaque génération
                _disable("gemini_image", 3600, "quota image indisponible sur ce compte")
                return None
    if last_err:
        print(f"[Visuels] Génération Gemini impossible : {last_err[:160]}")
    return None


async def generate_ai_image(prompt: str, ratio: str) -> Optional[dict[str, Any]]:
    if not prompt.strip() or _is_disabled("gemini_image"):
        return None
    async with _image_semaphore:
        return await asyncio.to_thread(_gemini_generate_sync, prompt, ratio)


# ---------------------------------------------------------------------------
# 2-4. Banques de photos
# ---------------------------------------------------------------------------
def _orientation(ratio: str) -> str:
    return {"9:16": "portrait", "4:5": "portrait", "3:4": "portrait", "16:9": "landscape", "4:3": "landscape"}.get(
        ratio, "square"
    )


async def _pexels(query: str, ratio: str, count: int) -> list[dict[str, Any]]:
    key = os.getenv("PEXELS_API_KEY", "").strip()
    if not key:
        return []
    async with httpx.AsyncClient(timeout=10.0) as client:
        res = await client.get(
            "https://api.pexels.com/v1/search",
            params={"query": query, "per_page": max(count, 8), "orientation": _orientation(ratio)},
            headers={"Authorization": key},
        )
    if res.status_code != 200:
        return []
    out = []
    for p in res.json().get("photos", [])[:count]:
        src = p.get("src") or {}
        url = src.get("large2x") or src.get("large") or src.get("original")
        if url:
            out.append({"url": url, "provider": "Pexels", "credit": f"Photo : {p.get('photographer', 'Pexels')} / Pexels"})
    return out


async def _unsplash(query: str, ratio: str, count: int) -> list[dict[str, Any]]:
    key = os.getenv("UNSPLASH_ACCESS_KEY", "").strip()
    if not key:
        return []
    w, h = {"4:5": (1080, 1350), "9:16": (1080, 1920), "16:9": (1600, 900)}.get(ratio, (1200, 1200))
    async with httpx.AsyncClient(timeout=10.0) as client:
        res = await client.get(
            "https://api.unsplash.com/search/photos",
            params={"query": query, "per_page": max(count, 8), "orientation": _orientation(ratio).replace("square", "squarish")},
            headers={"Authorization": f"Client-ID {key}", "Accept-Version": "v1"},
        )
    if res.status_code != 200:
        return []
    out = []
    for p in res.json().get("results", [])[:count]:
        raw = (p.get("urls") or {}).get("raw")
        if raw:
            name = (p.get("user") or {}).get("name", "Unsplash")
            out.append({"url": f"{raw}&auto=format&fit=crop&w={w}&h={h}&q=85", "provider": "Unsplash", "credit": f"Photo : {name} / Unsplash"})
    return out


def _openverse_display_url(item: dict[str, Any]) -> str:
    """Image servie par l'API Openverse elle-même (point d'accès officiel prévu pour l'affichage)."""
    thumb = item.get("thumbnail") or ""
    if thumb.startswith("https://api.openverse.org/"):
        return f"{thumb}?full_size=true"
    return item.get("url") or ""


def _license_label(item: dict[str, Any]) -> str:
    lic = (item.get("license") or "").lower()
    version = item.get("license_version") or ""
    if lic == "cc0":
        return "CC0"
    if lic == "pdm":
        return "Domaine public"
    return f"CC {lic.upper()} {version}".strip()


async def _openverse(query: str, ratio: str, count: int) -> list[dict[str, Any]]:
    if _is_disabled("openverse"):
        return []
    aspect = {"portrait": "tall", "landscape": "wide", "square": "square"}[_orientation(ratio)]
    short = " ".join(query.split()[:2])
    params_list = [
        {"q": query, "license_type": "commercial", "category": "photograph", "size": "large", "aspect_ratio": aspect},
        {"q": query, "license_type": "commercial", "category": "photograph", "size": "large"},
    ]
    if short != query:
        params_list.append({"q": short, "license_type": "commercial", "category": "photograph", "size": "large"})
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    async with httpx.AsyncClient(timeout=12.0, headers={"User-Agent": USER_AGENT}) as client:
        for params in params_list:
            res = await client.get(
                "https://api.openverse.org/v1/images/",
                params={**params, "page_size": 20, "mature": "false"},
            )
            if res.status_code == 429:
                _disable("openverse", 600, "limite de requêtes atteinte")
                break
            if res.status_code != 200:
                continue
            for it in res.json().get("results", []):
                if (it.get("width") or 0) < 900:
                    continue
                if re.search(r"(logo|map|diagram|poster|screenshot|text|sign)", (it.get("title") or "").lower()):
                    continue
                url = _openverse_display_url(it)
                if not url or url in seen:
                    continue
                seen.add(url)
                creator = it.get("creator") or "auteur inconnu"
                source = (it.get("source") or "").capitalize()
                out.append({
                    "url": url,
                    "provider": "Openverse",
                    "credit": f"Photo : {creator}{' / ' + source if source else ''} — {_license_label(it)}",
                })
            if len(out) >= count:
                break
    return out[:count]


async def search_photos(query: str, ratio: str = "1:1", count: int = 4) -> list[dict[str, Any]]:
    query = re.sub(r"[^a-zA-Z\s-]", " ", query or "").strip()
    query = " ".join(query.split()[:5]) or "business"
    key = f"{ratio}:{count}:{query.lower()}"
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < _CACHE_TTL:
        return hit[1]
    results: list[dict[str, Any]] = []
    for provider in (_pexels, _unsplash, _openverse):
        try:
            async with _search_semaphore:
                results = await provider(query, ratio, count)
        except Exception as exc:
            print(f"[Visuels] {provider.__name__} : {str(exc)[:120]}")
            results = []
        if results:
            break
    if results:
        _cache[key] = (time.time(), results)
        _save_cache()
    return results


# ---------------------------------------------------------------------------
# API principale
# ---------------------------------------------------------------------------
async def get_ad_visual(
    image_prompt: str, search_query: str, ratio: str, index: int = 0, allow_ai: bool = True
) -> dict[str, Any]:
    """Retourne {url, provider, credit, candidates[], credits{url: crédit}} pour une publicité."""
    ai = await generate_ai_image(image_prompt, ratio) if allow_ai else None
    photos = await search_photos(search_query, ratio, count=10)
    credits = {p["url"]: p.get("credit") for p in photos}
    providers = {p["url"]: p.get("provider") for p in photos}
    if ai:
        return {**ai, "candidates": [ai["url"], *[p["url"] for p in photos[:3]]], "credits": credits, "providers": providers}
    if photos:
        pick = photos[index % len(photos)]
        return {**pick, "candidates": [p["url"] for p in photos], "credits": credits, "providers": providers}
    return {"url": "", "provider": "Fond de marque", "credit": None, "candidates": [], "credits": {}, "providers": {}}


def safe_media_name(name: str) -> bool:
    return bool(re.fullmatch(r"[0-9a-f]{32}\.(png|jpg)", name or ""))


__all__ = ["get_ad_visual", "search_photos", "provider_status", "GENERATED_DIR", "quote", "safe_media_name"]
