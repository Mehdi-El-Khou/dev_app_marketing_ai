"""Deuxième fournisseur d'IA : Groq (API compatible OpenAI, offre gratuite, modèles open source).

Chaîne de génération utilisée par l'API :
    1. Gemini (cascade de modèles) ;
    2. si Gemini est surchargé (503 / délai dépassé) : courte pause puis NOUVEL ESSAI ;
    3. si Gemini échoue encore : Groq (cascade de modèles) ;
    4. si Groq échoue aussi : l'appelant bascule sur le moteur de secours local (multilingue).

Configuration (.env) :
    GROQ_API_KEY      clé gratuite créée sur https://console.groq.com
    GROQ_TEXT_MODEL   (optionnel) modèle à essayer en premier
"""
from __future__ import annotations

import asyncio
import json
import os
import time
from typing import Any, Callable, Optional

import httpx

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL_CANDIDATES = ["llama-3.3-70b-versatile", "openai/gpt-oss-120b"]
GROQ_BUDGET_S = float(os.getenv("GROQ_BUDGET_S", "30"))
# Avec un second fournisseur, Gemini dispose d'un budget plus court pour laisser le temps à Groq
GEMINI_BUDGET_WITH_BACKUP_S = float(os.getenv("GEMINI_BUDGET_WITH_BACKUP_S", "50"))
RETRY_PAUSE_S = 3.0
TRANSIENT_MARKERS = ("503", "UNAVAILABLE", "high demand", "overloaded", "504", "DEADLINE", "timed out", "Timeout")

_groq_cooldown: dict[str, float] = {}


def groq_configured() -> bool:
    return bool(os.getenv("GROQ_API_KEY", "").strip())


def groq_models() -> list[str]:
    env_m = os.getenv("GROQ_TEXT_MODEL", "").strip()
    seq = [env_m] if env_m else []
    return seq + [m for m in GROQ_MODEL_CANDIDATES if m not in seq]


def normalize_json(data: Any) -> Optional[dict[str, Any]]:
    """Certains modèles renvoient une liste au lieu de l'objet demandé : on la remet au bon format."""
    if isinstance(data, list):
        if len(data) == 1 and isinstance(data[0], dict) and "variants" in data[0]:
            return data[0]
        return {"variants": [x for x in data if isinstance(x, dict)]}
    return data if isinstance(data, dict) else None


def call_groq_json(
    prompt: str, system_instruction: Optional[str] = None, temperature: float = 0.9, budget_s: float = GROQ_BUDGET_S,
) -> tuple[dict[str, Any], str]:
    """Appel bloquant à Groq en mode JSON. Retourne (objet JSON, « groq:<modèle> »)."""
    key = os.getenv("GROQ_API_KEY", "").strip()
    if not key:
        raise RuntimeError("GROQ_API_KEY absente")
    start = time.time()
    system = (system_instruction or "") + "\nRéponds uniquement avec un objet JSON valide."
    last_err = ""
    for model in [m for m in groq_models() if _groq_cooldown.get(m, 0) <= start] or groq_models()[:1]:
        remaining = budget_s - (time.time() - start)
        if remaining < 5:
            last_err = last_err or "budget de temps dépassé"
            break
        try:
            res = httpx.post(
                GROQ_URL,
                headers={"Authorization": f"Bearer {key}"},
                json={
                    "model": model,
                    "messages": [{"role": "system", "content": system}, {"role": "user", "content": prompt}],
                    "temperature": min(temperature, 1.0),
                    "response_format": {"type": "json_object"},
                },
                timeout=remaining,
            )
            if res.status_code == 429:
                _groq_cooldown[model] = time.time() + 60
                last_err = f"{model} : quota atteint (429)"
                print(f"[Python AI] Groq {last_err}")
                continue
            res.raise_for_status()
            content = res.json()["choices"][0]["message"]["content"]
            data = normalize_json(json.loads(content))
            if data is not None:
                return data, f"groq:{model}"
            last_err = "réponse JSON inattendue"
        except Exception as exc:
            last_err = str(exc)[:140]
            print(f"[Python AI] Groq {model} indisponible : {last_err}")
    raise RuntimeError(f"Tous les modèles Groq ont échoué : {last_err}")


def _is_transient(message: str) -> bool:
    return any(m.lower() in message.lower() for m in TRANSIENT_MARKERS)


async def llm_json(
    gemini_call: Optional[Callable[[float], tuple[dict[str, Any], str]]],
    prompt: str,
    system_instruction: Optional[str],
    temperature: float,
    gemini_budget_s: float,
) -> tuple[dict[str, Any], str]:
    """Gemini -> (pause + nouvel essai si surcharge) -> Groq. Lève RuntimeError si tout échoue.

    `gemini_call(budget)` exécute la cascade Gemini (bloquante) avec le budget de temps donné ;
    None si aucune clé Gemini n'est configurée.
    """
    errors: list[str] = []
    if gemini_call is not None:
        budget = min(gemini_budget_s, GEMINI_BUDGET_WITH_BACKUP_S) if groq_configured() else gemini_budget_s
        start = time.time()
        for attempt in range(2):
            remaining = budget - (time.time() - start)
            if remaining < 12:
                break
            try:
                return await asyncio.wait_for(asyncio.to_thread(gemini_call, remaining), timeout=remaining)
            except Exception as exc:
                message = str(exc) or type(exc).__name__
                errors.append(f"Gemini : {message[:120]}")
                # Surcharge passagère : on attend un peu et on réessaie une seule fois
                if attempt == 0 and _is_transient(message):
                    print(f"[Python AI] Gemini surchargé, nouvel essai dans {RETRY_PAUSE_S:.0f} s")
                    await asyncio.sleep(RETRY_PAUSE_S)
                    continue
                break
    if groq_configured():
        try:
            print("[Python AI] Bascule sur le second fournisseur : Groq")
            return await asyncio.wait_for(
                asyncio.to_thread(call_groq_json, prompt, system_instruction, temperature, GROQ_BUDGET_S),
                timeout=GROQ_BUDGET_S + 2,
            )
        except Exception as exc:
            errors.append(f"Groq : {(str(exc) or type(exc).__name__)[:120]}")
    raise RuntimeError(" | ".join(errors) or "aucun fournisseur d'IA configuré")
