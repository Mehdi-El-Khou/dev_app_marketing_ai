"""Analyseur NLP marketing (système expert à base de règles).

Évalue un contenu sur 100 points répartis en 6 critères pondérés et explicables :

    Critère                     Points max
    ---------------------------------------
    Impact de l'accroche (hook)      25
    Originalité (anti-clichés)       20
    Lisibilité & structure           20
    Force de l'appel à l'action      20
    Stratégie de hashtags            10
    Cohérence de marque               5
    ---------------------------------------
    TOTAL                           100

Contrairement à la version précédente, le score n'a plus de plancher artificiel :
un texte faible obtient une note faible. Chaque critère est accompagné d'un conseil
d'amélioration lorsqu'il n'atteint pas son maximum.
"""
from __future__ import annotations

import re
from typing import Any

BANNED_CLICHES = [
    "dans un monde où",
    "dans le monde actuel",
    "découvrez notre",
    "ne cherchez plus",
    "passez au niveau supérieur",
    "nous sommes fiers de",
    "une solution innovante",
    "n'attendez plus",
    "transformez votre quotidien",
    "révolutionnez",
    "à l'ère du numérique",
    "plus que jamais",
]

CTA_ACTION_VERBS = [
    "cliquez",
    "réservez",
    "commentez",
    "écrivez",
    "testez",
    "demandez",
    "contactez",
    "commandez",
    "téléchargez",
    "enregistrez",
    "partagez",
    "profitez",
    "rejoignez",
    "inscrivez",
    "essayez",
    "appelez",
    "découvrez",
    "lien",
    "whatsapp",
    "bio",
    "dm",
    # Anglais
    "shop now", "buy now", "order now", "book now", "get yours", "learn more", "sign up", "subscribe",
    "download", "join", "call us", "visit", "claim", "try it", "discover", "click",
    # Arabe standard et darija (alphabet arabe)
    "احجز", "اطلب", "اشتر", "سجل", "سجّل", "اكتشف", "تواصل", "اتصل", "جرب", "جرّب", "حمل", "حمّل",
    "اضغط", "زور", "استافد", "استفيد", "استفد",
]

# Fourchettes idéales de hashtags par plateforme (min, max)
HASHTAG_SWEET_SPOT = {
    "INSTAGRAM": (5, 10),
    "TIKTOK": (3, 6),
    "LINKEDIN": (3, 5),
    "FACEBOOK": (1, 4),
    "WEB": (0, 3),
}

CRITERIA_MAX = {
    "hook_impact": 25,
    "originality": 20,
    "readability": 20,
    "cta_strength": 20,
    "hashtag_strategy": 10,
    "brand_consistency": 5,
}

CRITERIA_LABELS = {
    "hook_impact": "Impact de l'accroche",
    "originality": "Originalité",
    "readability": "Lisibilité",
    "cta_strength": "Appel à l'action",
    "hashtag_strategy": "Hashtags",
    "brand_consistency": "Cohérence marque",
}

EMOJI_RE = re.compile("[\U0001F300-\U0001FAFF☀-➿]")

# Le lecteur est interpellé directement (français, anglais, arabe, darija)
READER_RE = re.compile(
    r"\b(vous|votre|vos|tu|ton|tes|you|your|yours|أنت|انت|أنتم|انتوما|لك|لكم|ليك|ديالك|ديالكم)\b"
)
# Urgence ou bénéfice immédiat dans le CTA
URGENCY_RE = re.compile(
    r"(aujourd'hui|maintenant|dès|offert|gratuit|now|today|free|limited|الآن|اليوم|دابا|مجانا|مجاني|محدود"
    r"|\d+\s?(min|h|%|jours?|days?))"
)


def _count_tags(hashtags: dict[str, list[str]]) -> int:
    return sum(len(hashtags.get(k, []) or []) for k in ("broad", "industry", "niche"))


def evaluate_marketing_copy(
    hook: str,
    body: str,
    cta: str,
    hashtags: dict[str, list[str]],
    platform: str,
    company_name: str = "",
) -> dict[str, Any]:
    hook = (hook or "").strip()
    body = (body or "").strip()
    cta = (cta or "").strip()
    platform = (platform or "INSTAGRAM").upper()
    full_text = f"{hook}\n{body}\n{cta}".lower()

    breakdown: dict[str, int] = {}
    tips: list[str] = []

    # 1. Impact de l'accroche (25)
    hook_score = 0
    hook_len = len(hook)
    if 20 <= hook_len <= 140:
        hook_score += 12
    elif 10 <= hook_len < 20 or 140 < hook_len <= 200:
        hook_score += 6
    if re.search(r"[?!]", hook):
        hook_score += 5
    if re.search(r"\d", hook):
        hook_score += 4
    if READER_RE.search(hook.lower()):
        hook_score += 4
    hook_score = min(hook_score, CRITERIA_MAX["hook_impact"])
    breakdown["hook_impact"] = hook_score
    if hook_score < 18:
        tips.append("Accroche : visez 20 à 140 caractères, interpellez le lecteur et ajoutez une question ou un chiffre.")

    # 2. Originalité (20) — pénalité par cliché détecté
    cliche_hits = [c for c in BANNED_CLICHES if c in full_text]
    originality = max(0, CRITERIA_MAX["originality"] - 7 * len(cliche_hits))
    breakdown["originality"] = originality
    if cliche_hits:
        tips.append(f"Originalité : supprimez les clichés détectés ({', '.join(cliche_hits)}).")

    # 3. Lisibilité & structure (20)
    readability = 0
    paragraphs = [p for p in body.split("\n") if p.strip()]
    if len(paragraphs) >= 3:
        readability += 8
    elif len(paragraphs) == 2:
        readability += 4
    if re.search(r"(•|→|✓|✅|^\s*\d+[.)]|^\s*- )", body, flags=re.MULTILINE):
        readability += 5
    sentences = [s for s in re.split(r"[.!?]+", body) if s.strip()]
    if sentences:
        avg_words = sum(len(s.split()) for s in sentences) / len(sentences)
        if avg_words <= 20:
            readability += 7
        elif avg_words <= 28:
            readability += 3
    readability = min(readability, CRITERIA_MAX["readability"])
    breakdown["readability"] = readability
    if readability < 14:
        tips.append("Lisibilité : aérez le texte (3 paragraphes ou plus), ajoutez des puces et raccourcissez les phrases.")

    # 4. Force du CTA (20)
    cta_score = 0
    cta_lower = cta.lower()
    if len(cta) >= 12:
        cta_score += 6
    if any(v in cta_lower for v in CTA_ACTION_VERBS):
        cta_score += 10
    if URGENCY_RE.search(cta_lower):
        cta_score += 4
    cta_score = min(cta_score, CRITERIA_MAX["cta_strength"])
    breakdown["cta_strength"] = cta_score
    if cta_score < 16:
        tips.append("CTA : commencez par un verbe d'action concret et ajoutez une notion d'urgence ou de bénéfice immédiat.")

    # 5. Stratégie de hashtags (10)
    total_tags = _count_tags(hashtags)
    lo, hi = HASHTAG_SWEET_SPOT.get(platform, (3, 8))
    if lo <= total_tags <= hi:
        tag_score = 10
    elif abs(total_tags - lo) <= 2 or abs(total_tags - hi) <= 2:
        tag_score = 5
    else:
        tag_score = 0
    breakdown["hashtag_strategy"] = tag_score
    if tag_score < 10:
        tips.append(f"Hashtags : {platform.capitalize()} fonctionne mieux avec {lo} à {hi} hashtags (actuellement {total_tags}).")

    # 6. Cohérence de marque (5)
    brand_score = 5 if company_name and company_name.lower() in full_text else 0
    breakdown["brand_consistency"] = brand_score
    if not brand_score and company_name:
        tips.append(f"Marque : citez « {company_name} » au moins une fois pour renforcer la mémorisation.")

    total = sum(breakdown.values())
    return {
        "quality_score": int(max(0, min(100, total))),
        "cliches_detected": cliche_hits,
        "breakdown": breakdown,
        "breakdown_max": CRITERIA_MAX,
        "breakdown_labels": CRITERIA_LABELS,
        "tips": tips,
        "emoji_count": len(EMOJI_RE.findall(full_text)),
    }
