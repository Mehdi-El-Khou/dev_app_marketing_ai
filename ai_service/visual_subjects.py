"""Cohérence entre le brief et la photo choisie.

Problème corrigé : un même secteur RAG regroupe plusieurs sujets (ex. « Restauration, Café & Food » =
café + burger + boulangerie). Sans précaution, une publicité pour un café pouvait recevoir une photo de burger.

On repère donc le SUJET exact du brief (mots français, anglais, arabe ou darija) et :
  1. on remplace une requête photo qui parle d'un AUTRE sujet connu (burger pour un café) ;
  2. on ne garde, parmi les mots-clés photo du secteur, que ceux qui parlent de ce sujet.
"""
from __future__ import annotations

import re
import unicodedata


# sujet -> (mots qui le signalent dans le brief, requête photo anglaise, mots anglais qui le signalent dans une requête)
SUBJECTS: dict[str, tuple[tuple[str, ...], str, tuple[str, ...]]] = {
    "coffee": (("cafe", "coffee", "espresso", "cappuccino", "latte", "barista", "قهوة", "كافي", "كافيه", "قهوه"),
               "coffee cup cafe", ("coffee", "cafe", "espresso", "latte", "cappuccino", "barista")),
    "tea": (("the a la menthe", "tea", "atay", "أتاي", "شاي"), "mint tea glass", ("tea",)),
    "burger": (("burger", "hamburger", "smash", "برغر", "برجر"), "gourmet burger", ("burger", "hamburger")),
    "pizza": (("pizza", "pizzeria", "بيتزا"), "pizza oven", ("pizza", "pizzeria")),
    "sushi": (("sushi", "maki", "سوشي"), "sushi platter", ("sushi",)),
    "tacos": (("tacos", "taco", "طاكوس"), "tacos food", ("tacos", "taco")),
    "bakery": (("boulangerie", "patisserie", "croissant", "viennoiserie", "bakery", "pastry", "gateau", "cake",
                "حلويات", "مخبزة"), "fresh pastry bakery", ("bakery", "pastry", "croissant", "bread", "cake")),
    "icecream": (("glace", "glacier", "ice cream", "gelato", "مثلجات", "لاكلاص"), "ice cream cone", ("ice", "gelato")),
    "juice": (("jus", "smoothie", "juice", "عصير"), "fresh juice", ("juice", "smoothie")),
    "hotel": (("hotel", "riad", "chambre", "sejour", "فندق", "رياض"), "hotel room", ("hotel", "riad", "resort", "room")),
    "pool": (("piscine", "pool", "مسبح"), "swimming pool", ("pool",)),
    "spa": (("spa", "hammam", "massage", "حمام", "مساج"), "spa massage", ("spa", "hammam", "massage")),
    "skincare": (("serum", "creme", "soins du visage", "peau", "skincare", "cosmetique", "سيروم", "كريم", "بشرة"),
                 "skincare serum bottle", ("skincare", "serum", "cream", "cosmetic")),
    "perfume": (("parfum", "perfume", "fragrance", "عطر"), "perfume bottle", ("perfume", "fragrance")),
    "clothing": (("vetement", "robe", "pret-a-porter", "t-shirt", "fashion", "ملابس", "قفطان", "caftan"),
                 "fashion clothing", ("fashion", "clothing", "dress", "outfit")),
    "shoes": (("chaussure", "basket", "sneaker", "shoes", "حذاء", "صباط"), "sneakers shoes", ("shoes", "sneakers")),
    "car": (("voiture", "automobile", "سيارة", "طوموبيل"), "modern car", ("car", "automobile")),
    "delivery": (("livraison", "colis", "delivery", "توصيل"), "delivery van parcel", ("delivery", "parcel", "van", "truck")),
    "gym": (("salle de sport", "fitness", "musculation", "gym", "رياضة"), "gym workout", ("gym", "fitness", "workout")),
    "phone": (("telephone", "smartphone", "iphone", "phone", "هاتف", "تيليفون"), "smartphone hand", ("phone", "smartphone")),
    "apartment": (("appartement", "villa", "immobilier", "maison", "apartment", "شقة", "عقار"), "modern apartment interior",
                  ("apartment", "villa", "house", "interior", "home")),
}


def _norm(text: str) -> str:
    text = unicodedata.normalize("NFKD", text.lower())
    text = "".join(c for c in text if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", text)


def _contains(text: str, word: str) -> bool:
    w = _norm(word)
    if re.search(r"[؀-ۿ]", w):  # arabe : simple inclusion
        return w in text
    return re.search(rf"(?<![a-z]){re.escape(w)}s?(?![a-z])", text) is not None


def detect_subjects(*texts: str) -> list[str]:
    """Sujets mentionnés dans le brief / le produit, dans l'ordre d'apparition."""
    joined = _norm(" ".join(t for t in texts if isinstance(t, str) and t))
    found: list[tuple[int, str]] = []
    for key, (words, _q, _e) in SUBJECTS.items():
        positions = [joined.find(_norm(w)) for w in words if _contains(joined, w)]
        if positions:
            found.append((min(positions), key))
    return [k for _, k in sorted(found)]


def _query_subjects(query: str) -> set[str]:
    q = _norm(query)
    return {k for k, (_w, _q, eng) in SUBJECTS.items() if any(_contains(q, e) for e in eng)}


def subject_query(subjects: list[str], idx: int = 0) -> str:
    return SUBJECTS[subjects[idx % len(subjects)]][1] if subjects else ""


def fix_query(query: str, subjects: list[str], idx: int = 0) -> str:
    """Remplace une requête photo qui parle d'un autre sujet que celui du brief (burger pour un café)."""
    if not subjects:
        return query
    in_query = _query_subjects(query or "")
    if not query or (in_query and not in_query & set(subjects)):
        return subject_query(subjects, idx)
    return query


def relevant_tags(tags: list[str], subjects: list[str]) -> list[str]:
    """Mots-clés photo du secteur limités au sujet du brief (sinon : requêtes du sujet, sinon : tous)."""
    if not subjects:
        return tags
    keep = [t for t in tags if _query_subjects(t) & set(subjects)]
    return keep or [SUBJECTS[s][1] for s in subjects]
