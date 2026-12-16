"""Moteur de secours MULTILINGUE : textes du moteur local en anglais, arabe et darija.

Le moteur local (sans IA externe) construit les annonces à partir des faits du brief (offre, inclusions,
urgence). En français, il utilise ses textes d'origine. Pour les autres langues, ce module remplace
tous les textes visibles par leurs équivalents dans la langue demandée. La darija est écrite en
lettres arabes, comme le demande la consigne envoyée à Gemini.
"""
from __future__ import annotations

from typing import Any, Callable

BUTTONS = {
    "English": {"Réserver": "Book", "Commander": "Order", "Acheter": "Buy", "S'inscrire": "Sign up",
                "En savoir plus": "Learn more"},
    "العربية": {"Réserver": "احجز", "Commander": "اطلب", "Acheter": "اشترِ", "S'inscrire": "سجّل",
                "En savoir plus": "اعرف المزيد"},
    "Darija": {"Réserver": "حجز", "Commander": "طلب", "Acheter": "شري", "S'inscrire": "سجل",
               "En savoir plus": "عرف كثر"},
}

T: dict[str, dict[str, Any]] = {
    "English": {
        "default_perk": "An experience designed for you",
        "new": "NEW", "at": "at", "and": "and", "now": "now", "sep": ", ",
        "angles": [
            {"angle": "The upfront offer", "note": "The offer first, benefits as a list: understood in 2 seconds.",
             "trigger": "Clarity + immediate gain",
             "hook_offer": "🔥 {offer_short}.", "hook": "✨ {offer_short}.",
             "body": "{bullets}\n\n{urgency_dot}You deserve this moment.",
             "cta": "👉 {button} {now}{urgency_dash}.",
             "headline_offer": "Your break starts here.", "headline": "The moment is now.",
             "screen": "{offer_or_new} at {name} 👀"},
            {"angle": "The lived experience", "note": "The reader lives the scene before seeing the offer.",
             "trigger": "Sensory projection",
             "hook": "Imagine: {perks2}… and nothing else to plan.",
             "body": "That's exactly what {name} offers you.\n\n{offer_short}.\n{bullets}",
             "cta": "All that's left: {button}. ✨",
             "headline": "Slow down, finally.", "screen": "POV: you finally took this moment for yourself"},
            {"angle": "Fear of missing out", "note": "The scarcity in the brief drives the ad.",
             "trigger": "FOMO / scarcity",
             "hook_urgency": "⏳ {urgency}. And it's happening now.", "hook": "⏳ {offer_short}. Not for long.",
             "body": "{offer_short} at {name}.\n\n{bullets}\n\nThe fastest ones enjoy it. The others just look at the photos.",
             "cta": "👉 {button} {now}{urgency_dash}.",
             "headline": "Last spots.", "screen": "Those who book late will regret it 😬"},
        ],
        "slogans": [
            ("{headline}", "Short, emotional, easy to remember."),
            ("{offer_comma}{perk0}: shall we?", "Puts the offer forward as a question."),
            ("{name}, the right moment.", "Links the brand to the present moment."),
            ("Fewer plans, more memories.", "Rhythmic, memorable contrast."),
            ("Here, {perk_last}.", "Anchors the slogan in a concrete benefit."),
        ],
        "product_long": "{offer_short}.\n\n{name} thought of every detail so you can fully enjoy: {perks3}.\n\n{urgency_dot}",
        "seo": "{name} offer",
        "video": {"concept": "Immersive POV", "music": "Sunny chill pop, medium tempo",
                  "sound": "Whoosh on every cut, natural ambience",
                  "titles": ["Hook", "Offer & CTA"], "nothing": "Nothing else to plan", "enjoy": "Enjoy",
                  "moment": "The moment",
                  "desc": ["Point-of-view arrival shot, golden light", "Close-up: {p}", "Wide shot: {p}",
                           "Signature shot with the brand name"],
                  "camera": ["Handheld forward tracking", "Slow close-up", "Drone or wide shot", "Static shot"]},
    },
    "العربية": {
        "default_perk": "تجربة مصممة خصيصًا لك",
        "new": "جديد", "at": "عند", "and": "و", "now": "الآن", "sep": "، ",
        "angles": [
            {"angle": "العرض المباشر", "note": "العرض أولًا والمزايا في قائمة: يُفهم كل شيء في ثانيتين.",
             "trigger": "الوضوح + مكسب فوري",
             "hook_offer": "🔥 {offer_short}.", "hook": "✨ {offer_short}.",
             "body": "{bullets}\n\n{urgency_dot}أنت تستحق هذه اللحظة.",
             "cta": "👉 {button} {now}{urgency_dash}.",
             "headline_offer": "استراحتك تبدأ هنا.", "headline": "حان الوقت.",
             "screen": "{offer_or_new} عند {name} 👀"},
            {"angle": "التجربة المعاشة", "note": "يعيش القارئ المشهد قبل أن يرى العرض.",
             "trigger": "إسقاط حسّي",
             "hook": "تخيّل: {perks2}… ولا شيء آخر لتخطط له.",
             "body": "هذا بالضبط ما تقدّمه لك {name}.\n\n{offer_short}.\n{bullets}",
             "cta": "لم يبقَ سوى: {button}. ✨",
             "headline": "أخيرًا، لحظة هدوء.", "screen": "عندما تمنح نفسك أخيرًا هذه اللحظة"},
            {"angle": "الخوف من تفويت الفرصة", "note": "ندرة العرض في الموجز هي محرّك الإعلان.",
             "trigger": "الخوف من الفوات / الندرة",
             "hook_urgency": "⏳ {urgency}. والفرصة الآن.", "hook": "⏳ {offer_short}. لفترة محدودة.",
             "body": "{offer_short} عند {name}.\n\n{bullets}\n\nالأسرع يستفيدون، والآخرون يكتفون بالصور.",
             "cta": "👉 {button} {now}{urgency_dash}.",
             "headline": "آخر الأماكن.", "screen": "من يتأخر في الحجز سيندم 😬"},
        ],
        "slogans": [
            ("{headline}", "قصير وعاطفي وسهل التذكّر."),
            ("{offer_comma}{perk0}: هل ننطلق؟", "يبرز العرض في شكل سؤال."),
            ("{name}، اللحظة المناسبة.", "يربط العلامة باللحظة الحاضرة."),
            ("تخطيط أقل، ذكريات أكثر.", "تضاد إيقاعي سهل التذكّر."),
            ("هنا، {perk_last}.", "يرسّخ الشعار في فائدة ملموسة."),
        ],
        "product_long": "{offer_short}.\n\nفكّرت {name} في كل التفاصيل لتستمتع بالكامل: {perks3}.\n\n{urgency_dot}",
        "seo": "عرض {name}",
        "video": {"concept": "منظور غامر", "music": "بوب هادئ ومشمس، إيقاع متوسط",
                  "sound": "صوت انتقال مع كل لقطة، وأجواء طبيعية في الخلفية",
                  "titles": ["الافتتاح", "العرض والدعوة"], "nothing": "ولا شيء آخر لتخطط له", "enjoy": "استمتع",
                  "moment": "اللحظة",
                  "desc": ["لقطة وصول من منظور ذاتي بضوء ذهبي", "لقطة قريبة: {p}", "لقطة واسعة: {p}",
                           "لقطة ختامية مع اسم العلامة"],
                  "camera": ["تتبّع أمامي باليد", "لقطة قريبة بطيئة", "درون أو لقطة واسعة", "لقطة ثابتة"]},
    },
    "Darija": {
        "default_perk": "تجربة مصممة ليك",
        "new": "جديد", "at": "عند", "and": "و", "now": "دابا", "sep": "، ",
        "angles": [
            {"angle": "العرض نيشان", "note": "العرض هو الأول والمزايا فليستة: كلشي كيتفهم فجوج ثواني.",
             "trigger": "الوضوح + ربح دغيا",
             "hook_offer": "🔥 {offer_short}.", "hook": "✨ {offer_short}.",
             "body": "{bullets}\n\n{urgency_dot}نتا تستاهل هاد اللحظة.",
             "cta": "👉 {button} {now}{urgency_dash}.",
             "headline_offer": "الراحة ديالك كتبدا هنا.", "headline": "جا الوقت.",
             "screen": "{offer_or_new} عند {name} 👀"},
            {"angle": "عيش التجربة", "note": "القارئ كيعيش المشهد قبل ما يشوف العرض.",
             "trigger": "تخيل بالحواس",
             "hook": "تخيل: {perks2}… وما خاصك تفكر فحتى حاجة.",
             "body": "هادشي بالضبط اللي كتقدم ليك {name}.\n\n{offer_short}.\n{bullets}",
             "cta": "بقا غير: {button}. ✨",
             "headline": "شوية ديال الراحة، أخيرا.", "screen": "ملي عطيتي لراسك هاد اللحظة"},
            {"angle": "ما تفوتهاش", "note": "قلة البلايص فالعرض هي اللي كتحرك الإعلان.",
             "trigger": "الخوف من الفوات",
             "hook_urgency": "⏳ {urgency}. والفرصة دابا.", "hook": "⏳ {offer_short}. ماشي لمدة طويلة.",
             "body": "{offer_short} عند {name}.\n\n{bullets}\n\nاللي زربو استافدو، والباقيين غير كيشوفو التصاور.",
             "cta": "👉 {button} {now}{urgency_dash}.",
             "headline": "آخر البلايص.", "screen": "اللي تعطل فالحجز غادي يندم 😬"},
        ],
        "slogans": [
            ("{headline}", "قصير، فيه الإحساس، وساهل يتحفظ."),
            ("{offer_comma}{perk0}: يالاه؟", "كيبين العرض على شكل سؤال."),
            ("{name}، الوقت المناسب.", "كيربط الماركة باللحظة."),
            ("تخمام قليل، ذكريات بزاف.", "تضاد خفيف وساهل يتحفظ."),
            ("هنا، {perk_last}.", "كيربط الشعار بفايدة واضحة."),
        ],
        "product_long": "{offer_short}.\n\n{name} فكرات فكل تفصيلة باش تستافد مزيان: {perks3}.\n\n{urgency_dot}",
        "seo": "عرض {name}",
        "video": {"concept": "من عين الزبون", "music": "بوب هادي وفيه الشمس، إيقاع متوسط",
                  "sound": "صوت انتقال مع كل لقطة، وجو طبيعي فالخلفية",
                  "titles": ["البداية", "العرض"], "nothing": "ما خاصك والو", "enjoy": "استافد",
                  "moment": "اللحظة",
                  "desc": ["لقطة الوصول من عين الزبون بضو ذهبي", "لقطة قريبة: {p}", "لقطة واسعة: {p}",
                           "لقطة الختام مع سمية الماركة"],
                  "camera": ["تتبع لقدام باليد", "لقطة قريبة بشوية", "درون ولا لقطة واسعة", "لقطة ثابتة"]},
    },
}


def supported(language: str) -> bool:
    return language in T


def localize_variant(
    v: dict[str, Any], angle_idx: int, language: str, *, name: str, offer: str, offer_short: str,
    perks: list[str], urgency: str, button_fr: str, content_type: str, emoji_for: Callable[[str], str],
) -> dict[str, Any]:
    """Remplace tous les textes visibles d'une variante du moteur local par la langue demandée."""
    L = T[language]
    button = BUTTONS[language].get(button_fr, BUTTONS[language]["En savoir plus"])
    bullets = "\n".join(f"{emoji_for(p)} {p}" for p in perks[:4])
    ctx = {
        "name": name, "offer_short": offer_short, "urgency": urgency, "button": button, "now": L["now"],
        "bullets": bullets,
        "urgency_dot": f"{urgency}. " if urgency else "",
        "urgency_dash": f" — {urgency}" if urgency else "",
        "offer_or_new": offer or L["new"],
        "offer_comma": f"{offer}{L['sep']}" if offer else "",
        "perk0": perks[0], "perk_last": perks[-1],
        "perks2": L["sep"].join(perks[:2]),
        "perks3": L["sep"].join(perks[:3]),
    }
    a = L["angles"][angle_idx % len(L["angles"])]
    if "hook_offer" in a and offer:
        hook = a["hook_offer"]
    elif "hook_urgency" in a and urgency:
        hook = a["hook_urgency"]
    else:
        hook = a["hook"]
    headline = a["headline_offer"] if ("headline_offer" in a and offer) else a["headline"]
    ctx["headline"] = headline
    f = lambda tpl: tpl.format(**ctx).strip()  # noqa: E731
    v.update({
        "angle": a["angle"], "conceptNote": a["note"], "psychologicalTrigger": a["trigger"],
        "title": f"{name} — {a['angle']}",
        "hook": f(hook), "body": f(a["body"]), "cta": f(a["cta"]), "ctaButton": button,
        "adDescription": (urgency or name)[:30],
        "posterBadge": offer or L["new"],
        "posterHeadline": headline,
        "posterSubline": f"{name} • {perks[0]}"[:60],
        "onScreenText": f(a["screen"]),
    })
    if content_type == "SLOGAN":
        v["slogans"] = [{"text": f(t), "rationale": r} for t, r in L["slogans"]]
        v["hook"] = v["slogans"][0]["text"]
    if content_type == "PRODUCT_DESCRIPTION":
        v["productTitle"] = f"{name} — {offer_short}"[:70]
        v["productSubtitle"] = (f"{perks[0]} {L['and']} {perks[1]}" if len(perks) > 1 else perks[0]) + "."
        v["bulletBenefits"] = [f"{emoji_for(p)} {p}" for p in perks[:4]] + ([f"⏳ {urgency}"] if urgency else [])
        v["longDescription"] = f(L["product_long"])
        v["seoKeywords"] = [L["seo"].format(name=name), *perks[:3]]
    if v.get("videoScenes"):
        V = L["video"]
        p1 = perks[1] if len(perks) > 1 else None
        v["videoConceptType"], v["musicMood"], v["soundDesign"] = V["concept"], V["music"], V["sound"]
        texts = [
            (V["titles"][0], V["desc"][0], v["hook"], v["onScreenText"]),
            (perks[0][:30], V["desc"][1].format(p=perks[0]), perks[0] + ".", perks[0][:32]),
            ((p1 or V["moment"])[:30], V["desc"][2].format(p=p1 or perks[0]), (p1 or V["nothing"]) + ".",
             (p1 or V["enjoy"])[:32]),
            (V["titles"][1], V["desc"][3], f"{offer_short}. {urgency}".strip(" ."),
             f"{offer or name} • {button}"),
        ]
        for scene, (title, desc, voice, screen), cam in zip(v["videoScenes"], texts, V["camera"]):
            scene.update({"title": title, "visualDescription": desc, "voiceover": voice, "onScreenText": screen,
                          "cameraMove": cam})
    return v
