"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { readStudioDraft, writeStudioDraft } from "@/lib/studioDraft";
import { useSearchParams } from "next/navigation";
import {
  Sparkles,
  Wand2,
  Copy,
  Check,
  Save,
  CalendarPlus,
  RefreshCw,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Building2,
  Download,
  PenLine,
  ImagePlus,
  Loader2,
  X,
  Layers,
} from "lucide-react";
import Link from "next/link";
import {
  CONTENT_TYPE_META,
  ContentType,
  CopywritingFramework,
  CREATIVE_STYLE_META,
  CreativeStyle,
  flattenHashtags,
  FRAMEWORK_META,
  GeneratedVariant,
  MarketingObjective,
  OBJECTIVE_META,
  Platform,
  PLATFORM_META,
} from "@/lib/types";
import {
  AdBrand,
  AdCreativeView,
  captionOf,
  downloadAdVisual,
  hashtagsOf,
} from "@/components/AdCreativeView";

interface ProductOption {
  id: string;
  name: string;
  category: string;
}

interface CampaignOption {
  id: string;
  name: string;
}

interface BrandInfo {
  companyName: string;
  industry: string;
  description: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
  products: ProductOption[];
}

interface ResultMeta {
  creativeStyle: CreativeStyle;
  contentType: ContentType;
  platforms: Platform[];
}

const LANGUAGES = [
  { id: "Français", label: "Français" },
  { id: "English", label: "English" },
  { id: "العربية", label: "العربية" },
  { id: "Darija", label: "Darija 🇲🇦" },
];

const ALL_PLATFORMS: Platform[] = ["INSTAGRAM", "LINKEDIN", "FACEBOOK", "TIKTOK", "WEB"];

const REFINE_ACTIONS = [
  { id: "STRONGER_HOOK", label: "Accroche plus percutante" },
  { id: "SHORTER", label: "Plus court" },
  { id: "BETTER_CTA", label: "CTA plus fort" },
  { id: "MORE_EMOTIONAL", label: "Plus émotionnel" },
  { id: "MORE_PROFESSIONAL", label: "Plus professionnel" },
] as const;

const CTA_BUTTONS = [
  "Réserver",
  "Acheter",
  "Commander",
  "En savoir plus",
  "S'inscrire",
  "Obtenir l'offre",
  "Nous contacter",
  "Envoyer un message",
  "Demander un devis",
  "Télécharger",
  "Voir le menu",
];

const GENERATION_STEPS = [
  "Analyse du brief et de votre marque",
  "Recherche d'inspiration dans la base publicitaire (RAG)",
  "Écriture des concepts créatifs par Gemini",
  "Adaptation native à chaque plateforme",
  "Direction artistique et sélection des visuels",
  "Mise en page des publicités",
];

function GenerationProgress({ platforms, styleLabel }: { platforms: Platform[]; styleLabel: string }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, GENERATION_STEPS.length - 1)), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6">
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow">
          <Sparkles className="w-5 h-5 animate-pulse" />
        </span>
        <div>
          <h2 className="font-bold text-slate-900">Votre agence IA crée vos publicités…</h2>
          <p className="text-xs text-slate-500">Direction créative : {styleLabel}</p>
        </div>
      </div>
      <ol className="space-y-2.5">
        {GENERATION_STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-2.5 text-sm">
            {i < step ? (
              <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                <Check className="w-3 h-3" />
              </span>
            ) : i === step ? (
              <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
            ) : (
              <span className="w-5 h-5 rounded-full border-2 border-slate-200" />
            )}
            <span className={i <= step ? "text-slate-900 font-medium" : "text-slate-400"}>{label}</span>
          </li>
        ))}
      </ol>
      <div className="grid sm:grid-cols-2 gap-4">
        {platforms.slice(0, 2).map((p) => (
          <div key={p} className="rounded-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center gap-2 p-3">
              <span className="w-8 h-8 rounded-full ad-shimmer" />
              <span className="h-3 w-24 rounded ad-shimmer" />
            </div>
            <div className="aspect-[4/5] ad-shimmer" />
            <div className="p-3 space-y-2">
              <span className="block h-3 w-full rounded ad-shimmer" />
              <span className="block h-3 w-2/3 rounded ad-shimmer" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface StudioDraft {
  topic: string;
  productId: string;
  contentType: ContentType;
  selectedPlatforms: Platform[];
  objective: MarketingObjective;
  framework: CopywritingFramework;
  creativeStyle: CreativeStyle;
  variantCount: number;
  language: string;
  showAdvanced: boolean;
  variants: GeneratedVariant[];
  resultMeta: ResultMeta | null;
  platformFilter: Platform | "ALL";
}

function StudioContent() {
  const searchParams = useSearchParams();
  const [brand, setBrand] = useState<BrandInfo | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignOption[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Generator controls
  const [topic, setTopic] = useState("");
  const [productId, setProductId] = useState("");
  const [contentType, setContentType] = useState<ContentType>("POST");
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(["INSTAGRAM", "FACEBOOK"]);
  const [objective, setObjective] = useState<MarketingObjective>("ENGAGEMENT");
  const [framework, setFramework] = useState<CopywritingFramework>("AIDA");
  const [creativeStyle, setCreativeStyle] = useState<CreativeStyle>("VIRAL_BOLD");
  const [variantCount, setVariantCount] = useState<number>(2);
  const [language, setLanguage] = useState<string>("Français");

  // Results state
  const [generating, setGenerating] = useState(false);
  const [variants, setVariants] = useState<GeneratedVariant[]>([]);
  const [resultMeta, setResultMeta] = useState<ResultMeta | null>(null);
  const [platformFilter, setPlatformFilter] = useState<Platform | "ALL">("ALL");

  // Brouillon : restauré au retour sur la page (avant l'éventuel ?type= de l'URL, qui reste prioritaire)
  const [draftRestored, setDraftRestored] = useState(false);
  useEffect(() => {
    const d = readStudioDraft<StudioDraft>();
    if (d) {
      if (typeof d.topic === "string") setTopic(d.topic);
      if (typeof d.productId === "string") setProductId(d.productId);
      if (d.contentType) setContentType(d.contentType);
      if (Array.isArray(d.selectedPlatforms) && d.selectedPlatforms.length) setSelectedPlatforms(d.selectedPlatforms);
      if (d.objective) setObjective(d.objective);
      if (d.framework) setFramework(d.framework);
      if (d.creativeStyle) setCreativeStyle(d.creativeStyle);
      if (typeof d.variantCount === "number") setVariantCount(d.variantCount);
      if (typeof d.language === "string") setLanguage(d.language);
      if (typeof d.showAdvanced === "boolean") setShowAdvanced(d.showAdvanced);
      if (Array.isArray(d.variants)) setVariants(d.variants);
      if (d.resultMeta) setResultMeta(d.resultMeta);
      if (d.platformFilter) setPlatformFilter(d.platformFilter);
    }
    setDraftRestored(true);
  }, []);

  useEffect(() => {
    if (!draftRestored) return;
    const draft: StudioDraft = {
      topic, productId, contentType, selectedPlatforms, objective, framework, creativeStyle,
      variantCount, language, showAdvanced, variants, resultMeta, platformFilter,
    };
    writeStudioDraft(draft);
  }, [
    draftRestored, topic, productId, contentType, selectedPlatforms, objective, framework, creativeStyle,
    variantCount, language, showAdvanced, variants, resultMeta, platformFilter,
  ]);

  useEffect(() => {
    const paramType = searchParams.get("type") as ContentType | null;
    if (paramType && ["POST", "SLOGAN", "PRODUCT_DESCRIPTION", "VIDEO_SCRIPT"].includes(paramType)) {
      setContentType(paramType);
      if (paramType === "VIDEO_SCRIPT") {
        setSelectedPlatforms(["TIKTOK", "INSTAGRAM"]);
      } else if (paramType === "PRODUCT_DESCRIPTION") {
        setSelectedPlatforms(["WEB"]);
      }
    }
  }, [searchParams]);

  // Per-card actions
  const [editingId, setEditingId] = useState<string | null>(null);
  const [refineMenuId, setRefineMenuId] = useState<string | null>(null);
  const [refiningId, setRefiningId] = useState<string | null>(null);
  const [visualLoadingId, setVisualLoadingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [scheduleId, setScheduleId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState("");
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [noticeMsg, setNoticeMsg] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/brand", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/campaigns", { cache: "no-store" }).then((r) => r.json()),
    ]).then(([brandData, campData]) => {
      if (brandData.brand) setBrand(brandData.brand);
      if (campData.campaigns) setCampaigns(campData.campaigns);
    });
  }, []);

  const adBrand: AdBrand = useMemo(
    () => ({
      companyName: brand?.companyName || "Votre marque",
      primaryColor: brand?.primaryColor || "#4F46E5",
      secondaryColor: brand?.secondaryColor || "#F59E0B",
      logoUrl: brand?.logoUrl || undefined,
    }),
    [brand]
  );

  const togglePlatform = (p: Platform) => {
    setSelectedPlatforms((prev) => {
      if (prev.includes(p)) {
        return prev.length > 1 ? prev.filter((x) => x !== p) : prev;
      }
      return [...prev, p];
    });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setErrorMsg("Décrivez le sujet ou l'offre que vous souhaitez promouvoir.");
      return;
    }
    setErrorMsg("");
    setNoticeMsg("");
    setGenerating(true);
    setEditingId(null);
    setScheduleId(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          productId: productId || null,
          platforms: selectedPlatforms,
          contentType,
          objective,
          framework,
          creativeStyle,
          variantCount,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Erreur lors de la génération.");
      } else {
        const vars: GeneratedVariant[] = data.variants || [];
        setVariants(vars);
        setPlatformFilter("ALL");
        setNoticeMsg(typeof data.notice === "string" ? data.notice : "");
        setResultMeta({
          creativeStyle: (data.creativeStyle as CreativeStyle) || creativeStyle,
          contentType,
          platforms: Array.from(new Set(vars.map((v) => v.platform))),
        });
      }
    } catch {
      setErrorMsg("Erreur réseau lors de la génération.");
    } finally {
      setGenerating(false);
    }
  };

  const updateVariant = (id: string, patch: Partial<GeneratedVariant>) => {
    setVariants((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  };

  const handleRefine = async (v: GeneratedVariant, action: (typeof REFINE_ACTIONS)[number]["id"]) => {
    setRefineMenuId(null);
    setRefiningId(v.id);
    try {
      const res = await fetch("/api/ai/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: v.platform,
          contentType: v.contentType,
          hook: v.hook,
          body: v.body,
          cta: v.cta,
          hashtags: v.hashtags,
          action,
          language: v.language || language,
          posterHeadline: v.posterHeadline,
          posterSubline: v.posterSubline,
          adHeadline: v.adHeadline,
          onScreenText: v.onScreenText,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        updateVariant(v.id, {
          hook: data.hook,
          body: data.body,
          cta: data.cta,
          qualityScore: data.qualityScore ?? v.qualityScore,
          ...(data.posterHeadline ? { posterHeadline: data.posterHeadline } : {}),
          ...(data.posterSubline ? { posterSubline: data.posterSubline } : {}),
          ...(data.adHeadline ? { adHeadline: data.adHeadline } : {}),
          ...(data.onScreenText ? { onScreenText: data.onScreenText } : {}),
        });
        setErrorMsg("");
      } else {
        setErrorMsg(data.error || "Affinage impossible pour le moment.");
      }
    } catch {
      setErrorMsg("Erreur réseau lors de l'affinage.");
    } finally {
      setRefiningId(null);
    }
  };

  const handleNextVisual = async (v: GeneratedVariant) => {
    const candidates = (v.visualCandidates || []).filter(Boolean);
    const idx = v.imageUrl ? candidates.indexOf(v.imageUrl) : -1;
    const usedElsewhere = new Set(variants.filter((x) => x.id !== v.id).map((x) => x.imageUrl));
    const next = candidates.slice(idx + 1).concat(candidates.slice(0, Math.max(idx, 0))).find((c) => !usedElsewhere.has(c));
    if (next && next !== v.imageUrl) {
      updateVariant(v.id, { imageUrl: next, imageCredit: v.visualCredits?.[next] ?? null });
      return;
    }
    setVisualLoadingId(v.id);
    try {
      const res = await fetch("/api/ai/visual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: v.imagePrompt || v.visualSearchQuery || v.hook,
          visualRatio: v.visualRatio,
          styleVariant: Math.floor(Math.random() * 6),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.imageUrl) {
          updateVariant(v.id, {
            imageUrl: data.imageUrl,
            imageCredit: data.imageCredit ?? null,
            visualCandidates: data.candidates || [data.imageUrl],
            visualCredits: data.credits || {},
          });
        }
      }
    } finally {
      setVisualLoadingId(null);
    }
  };

  const handleDownload = async (v: GeneratedVariant) => {
    setDownloadingId(v.id);
    try {
      await downloadAdVisual(v, adBrand);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopy = async (v: GeneratedVariant) => {
    let text: string;
    if (v.contentType === "SLOGAN" && v.slogans?.length) {
      text = v.slogans.map((s, i) => `${i + 1}. ${s.text}`).join("\n");
    } else if (v.contentType === "PRODUCT_DESCRIPTION") {
      text = [v.productTitle, v.productSubtitle, (v.bulletBenefits || []).join("\n"), v.longDescription || v.body, v.cta]
        .filter(Boolean)
        .join("\n\n");
    } else if (v.contentType === "VIDEO_SCRIPT" && v.videoScenes?.length) {
      text = v.videoScenes
        .map((s) => `[${s.timecode}] ${s.title}\nPlan : ${s.visualDescription}\nTexte écran : ${s.onScreenText}\nVoix-off : ${s.voiceover}`)
        .join("\n\n");
      text += `\n\nLégende :\n${captionOf(v)}\n\n${hashtagsOf(v).join(" ")}`;
    } else {
      text = [captionOf(v), hashtagsOf(v).join(" ")].filter(Boolean).join("\n\n");
    }
    await navigator.clipboard.writeText(text);
    setCopiedId(v.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSave = async (v: GeneratedVariant, scheduleNow: boolean) => {
    setSavingId(v.id);
    setSavedToast("");
    try {
      const scheduledAt =
        scheduleNow && scheduleDate
          ? new Date(scheduleDate).toISOString()
          : scheduleNow
          ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
          : null;

      const res = await fetch("/api/contents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...v,
          productId: productId || null,
          campaignId: selectedCampaignId || null,
          scheduledAt,
          status: scheduledAt ? "SCHEDULED" : "DRAFT",
        }),
      });
      if (res.ok) {
        setScheduleId(null);
        setSavedToast(
          scheduledAt ? "Publicité enregistrée et planifiée dans le calendrier !" : "Publicité enregistrée dans la bibliothèque !"
        );
        setTimeout(() => setSavedToast(""), 4000);
      } else {
        setErrorMsg("Enregistrement impossible pour le moment.");
      }
    } finally {
      setSavingId(null);
    }
  };

  // Meilleure prédiction : variante au score le plus élevé (NLP + RandomForest) pour chaque plateforme
  const bestIds = useMemo(() => {
    const best = new Map<Platform, GeneratedVariant>();
    for (const v of variants) {
      const cur = best.get(v.platform);
      if (!cur || (v.qualityScore ?? 0) > (cur.qualityScore ?? 0)) best.set(v.platform, v);
    }
    const counts = variants.reduce<Record<string, number>>((acc, v) => ({ ...acc, [v.platform]: (acc[v.platform] || 0) + 1 }), {});
    return new Set([...best.values()].filter((v) => counts[v.platform] > 1).map((v) => v.id));
  }, [variants]);

  const visibleVariants = variants.filter((v) => platformFilter === "ALL" || v.platform === platformFilter);
  const styleMeta = resultMeta ? CREATIVE_STYLE_META[resultMeta.creativeStyle] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-indigo-600" />
            Studio de Création IA
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Des publicités prêtes à diffuser, au format natif de chaque plateforme : texte, visuel et bouton
            d&apos;action.
          </p>
        </div>
        {savedToast && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <Check className="w-4 h-4" />
            {savedToast}
          </div>
        )}
      </div>

      {brand && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 shadow-2xs text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-[11px] shrink-0"
              style={{ backgroundColor: brand.primaryColor || "#4F46E5" }}
            >
              {brand.companyName.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <span className="font-bold text-slate-900">{brand.companyName}</span>
              <span className="text-slate-400 mx-1.5">•</span>
              <span className="text-slate-600">{brand.industry || "Secteur non encore renseigné"}</span>
              {(!brand.industry || !brand.description) && (
                <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold text-[10px]">
                  Complétez votre profil pour des résultats encore plus précis
                </span>
              )}
            </div>
          </div>
          <Link
            href="/brand"
            className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-700 font-semibold shrink-0"
          >
            <Building2 className="w-3.5 h-3.5" />
            Modifier le profil entreprise
          </Link>
        </div>
      )}

      {noticeMsg && variants.length > 0 && (
        <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">{noticeMsg}</div>
      )}
      {errorMsg && variants.length > 0 && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{errorMsg}</div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: BRIEF & CONTROLS */}
        <form
          onSubmit={handleGenerate}
          className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-5"
        >
          {/* Step 1: Subject */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              1. De quoi voulez-vous parler ? *
            </label>
            <textarea
              rows={3}
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ex. -20% sur votre séjour ce week-end, petit-déjeuner inclus et accès à la piscine. Places limitées."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {[
                "Offre de lancement -15%",
                "3 conseils utiles pour nos clients",
                "Présentation de notre savoir-faire",
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTopic(preset)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 transition-colors"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Content Type (Compact 4 buttons) */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              2. Format souhaité
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(CONTENT_TYPE_META) as ContentType[]).map((ct) => {
                const active = contentType === ct;
                return (
                  <button
                    key={ct}
                    type="button"
                    onClick={() => setContentType(ct)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      active
                        ? "border-indigo-500 bg-indigo-50/80 text-indigo-900 shadow-2xs"
                        : "border-slate-200 hover:border-slate-300 text-slate-700"
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">
                      {CONTENT_TYPE_META[ct].label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Multi-Platforms */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              3. Plateformes ciblées
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_PLATFORMS.map((p) => {
                const active = selectedPlatforms.includes(p);
                const meta = PLATFORM_META[p];
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      active
                        ? `${meta.bgClass} ${meta.textClass} ${meta.borderClass} ring-2 ring-indigo-500/20`
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 4: Creative Direction (Agency Level!) */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              4. Direction créative (style d&apos;annonce)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(CREATIVE_STYLE_META) as CreativeStyle[]).map((st) => {
                const meta = CREATIVE_STYLE_META[st];
                const active = creativeStyle === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setCreativeStyle(st)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      active
                        ? "border-indigo-500 bg-indigo-50/90 text-indigo-950 shadow-2xs"
                        : "border-slate-200 hover:border-slate-300 text-slate-700"
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">
                      {meta.emoji} {meta.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 5: Language */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">5. Langue des publicités</label>
            <div className="grid grid-cols-4 gap-1.5">
              {LANGUAGES.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLanguage(l.id)}
                  className={`px-2 py-2 rounded-xl border text-xs font-semibold transition-all ${
                    language === l.id
                      ? "border-indigo-500 bg-indigo-50/90 text-indigo-900"
                      : "border-slate-200 hover:border-slate-300 text-slate-700"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {/* Collapsible Pro Options */}
          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                Options avancées (Produit, Objectif, Méthode)
              </span>
              {showAdvanced ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-3.5 p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Produit / Service ciblé
                  </label>
                  <select
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Communication globale de la marque</option>
                    {brand?.products?.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Objectif marketing
                    </label>
                    <select
                      value={objective}
                      onChange={(e) => setObjective(e.target.value as MarketingObjective)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    >
                      {(Object.keys(OBJECTIVE_META) as MarketingObjective[]).map((obj) => (
                        <option key={obj} value={obj}>
                          {OBJECTIVE_META[obj].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Méthode (Framework)
                    </label>
                    <select
                      value={framework}
                      onChange={(e) => setFramework(e.target.value as CopywritingFramework)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    >
                      {(Object.keys(FRAMEWORK_META) as CopywritingFramework[]).map((fw) => (
                        <option key={fw} value={fw}>
                          {FRAMEWORK_META[fw].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Variantes par plateforme :</span>
                  <div className="flex gap-1.5">
                    {[1, 2, 3].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setVariantCount(n)}
                        className={`w-7 h-7 rounded-lg font-bold transition-colors ${
                          variantCount === n
                            ? "bg-indigo-600 text-white"
                            : "bg-white border border-slate-200 text-slate-700"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={generating}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white font-semibold text-sm shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {generating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Génération multi-plateformes...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                Générer les contenus IA
              </>
            )}
          </button>
        </form>

        {/* RIGHT PANEL: LES PUBLICITÉS, ET RIEN D'AUTRE */}
        <div className="xl:col-span-8 space-y-5">
          {generating ? (
            <GenerationProgress
              platforms={selectedPlatforms}
              styleLabel={`${CREATIVE_STYLE_META[creativeStyle].emoji} ${CREATIVE_STYLE_META[creativeStyle].label}`}
            />
          ) : variants.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <Sparkles className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h2 className="text-lg font-bold text-slate-900">Vos publicités apparaîtront ici</h2>
                <p className="text-sm text-slate-500">
                  Décrivez votre offre, choisissez le format, les plateformes et la direction créative. MarketGen AI
                  crée des annonces prêtes à diffuser, au format natif de chaque réseau, avec leur visuel.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2 text-xs text-slate-600">
                <span className="px-3 py-1.5 rounded-full bg-slate-100">📱 Format natif par plateforme</span>
                <span className="px-3 py-1.5 rounded-full bg-slate-100">🎨 Visuel designé</span>
                <span className="px-3 py-1.5 rounded-full bg-slate-100">💡 Concepts créatifs différents</span>
              </div>
            </div>
          ) : (
            <>
              {/* En-tête des résultats : uniquement le format et la direction créative */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {styleMeta && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold">
                      {styleMeta.emoji} {styleMeta.label}
                    </span>
                  )}
                  {resultMeta && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-semibold">
                      <Layers className="w-3.5 h-3.5" /> {CONTENT_TYPE_META[resultMeta.contentType].label}
                    </span>
                  )}
                </div>
                {resultMeta && resultMeta.platforms.length > 1 && (
                  <div className="flex p-1 bg-slate-200/70 rounded-xl text-xs font-semibold">
                    {(["ALL", ...resultMeta.platforms] as (Platform | "ALL")[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPlatformFilter(p)}
                        className={`px-3 py-1.5 rounded-lg transition-colors ${
                          platformFilter === p ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {p === "ALL" ? `Toutes (${variants.length})` : PLATFORM_META[p].label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-5 items-start">
                {visibleVariants.map((v, i) => {
                  const pMeta = PLATFORM_META[v.platform];
                  const isEditing = editingId === v.id;
                  return (
                    <article key={v.id} className="space-y-3 ad-rise" style={{ animationDelay: `${i * 80}ms` }}>
                      {/* Concept */}
                      <div className="flex items-start gap-2.5">
                        <span
                          className="mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold text-white shrink-0"
                          style={{ backgroundColor: pMeta.color }}
                        >
                          {pMeta.label}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 leading-tight flex flex-wrap items-center gap-1.5">
                            {v.angle}
                            {bestIds.has(v.id) && (
                              <span
                                className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold"
                                title="Variante au meilleur engagement prédit par le modèle ML (RandomForest) et le score NLP"
                              >
                                ⭐ Meilleure prédiction IA
                              </span>
                            )}
                          </h3>
                          {v.conceptNote && <p className="text-xs text-slate-500 leading-snug">{v.conceptNote}</p>}
                        </div>
                      </div>

                      {/* La publicité */}
                      <div className={`relative transition-opacity ${refiningId === v.id || visualLoadingId === v.id ? "opacity-60" : ""}`}>
                        <AdCreativeView variant={v} brand={adBrand} />
                        {(refiningId === v.id || visualLoadingId === v.id) && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white shadow text-xs font-semibold text-slate-700">
                              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                              {refiningId === v.id ? "Réécriture en cours…" : "Nouveau visuel…"}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Barre d'actions */}
                      <div className="space-y-1.5 text-xs font-semibold">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(v)}
                            title="Copier le texte"
                            aria-label="Copier le texte"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700"
                          >
                            {copiedId === v.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                          </button>
                          {v.contentType !== "VIDEO_SCRIPT" && (
                            <button
                              type="button"
                              onClick={() => handleDownload(v)}
                              disabled={downloadingId === v.id}
                              title="Télécharger le visuel (PNG HD)"
                              aria-label="Télécharger le visuel"
                              className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 disabled:opacity-60"
                            >
                              {downloadingId === v.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleNextVisual(v)}
                            disabled={visualLoadingId === v.id}
                            title="Autre visuel"
                            aria-label="Autre visuel"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 disabled:opacity-60"
                          >
                            <ImagePlus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(isEditing ? null : v.id)}
                            title="Modifier le texte et le visuel"
                            aria-label="Modifier"
                            className={`h-8 w-8 inline-flex items-center justify-center rounded-lg border ${
                              isEditing ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            <PenLine className="w-4 h-4" />
                          </button>
                          <div className="relative flex-1">
                            <button
                              type="button"
                              onClick={() => setRefineMenuId(refineMenuId === v.id ? null : v.id)}
                              disabled={refiningId === v.id}
                              className="h-8 w-full inline-flex items-center justify-center gap-1 px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 disabled:opacity-60"
                            >
                              <Wand2 className="w-3.5 h-3.5 text-indigo-600" /> Affiner avec l&apos;IA <ChevronDown className="w-3 h-3" />
                            </button>
                            {refineMenuId === v.id && (
                              <div className="absolute right-0 z-20 mt-1 w-52 p-1 rounded-xl bg-white border border-slate-200 shadow-lg">
                                {REFINE_ACTIONS.map((a) => (
                                  <button
                                    key={a.id}
                                    type="button"
                                    onClick={() => handleRefine(v, a.id)}
                                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 text-slate-700"
                                  >
                                    {a.label}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSave(v, false)}
                            disabled={savingId === v.id}
                            className="h-8 inline-flex items-center justify-center gap-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 disabled:opacity-60"
                          >
                            {savingId === v.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                            Enregistrer
                          </button>
                          <button
                            type="button"
                            onClick={() => setScheduleId(scheduleId === v.id ? null : v.id)}
                            className="h-8 inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" /> Planifier
                          </button>
                        </div>
                      </div>

                      {/* Planification */}
                      {scheduleId === v.id && (
                        <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-sm space-y-2.5 text-xs">
                          <div className="flex items-center justify-between font-bold text-slate-800">
                            Planifier cette publicité
                            <button type="button" onClick={() => setScheduleId(null)} aria-label="Fermer">
                              <X className="w-4 h-4 text-slate-400" />
                            </button>
                          </div>
                          <select
                            value={selectedCampaignId}
                            onChange={(e) => setSelectedCampaignId(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white"
                          >
                            <option value="">Sans campagne</option>
                            {campaigns.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <input
                            type="datetime-local"
                            value={scheduleDate}
                            onChange={(e) => setScheduleDate(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-lg border border-slate-200"
                          />
                          <p className="text-slate-500">Créneau conseillé : {v.bestTimeTip}</p>
                          <button
                            type="button"
                            onClick={() => handleSave(v, true)}
                            disabled={savingId === v.id}
                            className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold disabled:opacity-60"
                          >
                            Confirmer la planification
                          </button>
                        </div>
                      )}

                      {/* Édition du texte */}
                      {isEditing && (
                        <div className="p-3.5 rounded-xl bg-white border border-indigo-200 shadow-sm space-y-2.5 text-xs">
                          <div className="flex items-center justify-between font-bold text-slate-800">
                            Modifier la publicité
                            <button type="button" onClick={() => setEditingId(null)} aria-label="Fermer">
                              <X className="w-4 h-4 text-slate-400" />
                            </button>
                          </div>
                          <label className="block space-y-1">
                            <span className="font-semibold text-slate-600">Accroche (1re ligne)</span>
                            <textarea
                              rows={2}
                              value={v.hook}
                              onChange={(e) => updateVariant(v.id, { hook: e.target.value })}
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-200"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="font-semibold text-slate-600">Texte</span>
                            <textarea
                              rows={5}
                              value={v.body}
                              onChange={(e) => updateVariant(v.id, { body: e.target.value })}
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-200"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="font-semibold text-slate-600">Appel à l&apos;action</span>
                            <input
                              value={v.cta}
                              onChange={(e) => updateVariant(v.id, { cta: e.target.value })}
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-200"
                            />
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="block space-y-1">
                              <span className="font-semibold text-slate-600">Titre du visuel</span>
                              <input
                                value={v.posterHeadline || ""}
                                onChange={(e) => updateVariant(v.id, { posterHeadline: e.target.value })}
                                className="w-full px-2.5 py-2 rounded-lg border border-slate-200"
                              />
                            </label>
                            <label className="block space-y-1">
                              <span className="font-semibold text-slate-600">Badge</span>
                              <input
                                value={v.posterBadge || ""}
                                onChange={(e) => updateVariant(v.id, { posterBadge: e.target.value })}
                                className="w-full px-2.5 py-2 rounded-lg border border-slate-200"
                              />
                            </label>
                            <label className="block space-y-1">
                              <span className="font-semibold text-slate-600">Sous-titre du visuel</span>
                              <input
                                value={v.posterSubline || ""}
                                onChange={(e) => updateVariant(v.id, { posterSubline: e.target.value })}
                                className="w-full px-2.5 py-2 rounded-lg border border-slate-200"
                              />
                            </label>
                            <label className="block space-y-1">
                              <span className="font-semibold text-slate-600">Bouton</span>
                              <select
                                value={v.ctaButton || "En savoir plus"}
                                onChange={(e) => updateVariant(v.id, { ctaButton: e.target.value })}
                                className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white"
                              >
                                {CTA_BUTTONS.map((b) => (
                                  <option key={b}>{b}</option>
                                ))}
                              </select>
                            </label>
                            {(v.platform === "FACEBOOK" || v.platform === "LINKEDIN") && (
                              <label className="block space-y-1 col-span-2">
                                <span className="font-semibold text-slate-600">Titre de l&apos;annonce</span>
                                <input
                                  value={v.adHeadline || ""}
                                  onChange={(e) => updateVariant(v.id, { adHeadline: e.target.value })}
                                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200"
                                />
                              </label>
                            )}
                            {v.platform === "TIKTOK" && (
                              <label className="block space-y-1 col-span-2">
                                <span className="font-semibold text-slate-600">Texte à l&apos;écran</span>
                                <input
                                  value={v.onScreenText || ""}
                                  onChange={(e) => updateVariant(v.id, { onScreenText: e.target.value })}
                                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200"
                                />
                              </label>
                            )}
                          </div>
                          <label className="block space-y-1">
                            <span className="font-semibold text-slate-600">Hashtags</span>
                            <input
                              key={`tags-${v.id}`}
                              defaultValue={flattenHashtags(v.hashtags).join(" ")}
                              onBlur={(e) =>
                                updateVariant(v.id, {
                                  hashtags: {
                                    broad: e.target.value
                                      .split(/\s+/)
                                      .filter(Boolean)
                                      .map((t) => (t.startsWith("#") ? t : `#${t}`)),
                                    industry: [],
                                    niche: [],
                                  },
                                })
                              }
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-200"
                            />
                          </label>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense
      fallback={<div className="h-96 bg-white rounded-2xl border border-slate-200 animate-pulse" />}
    >
      <StudioContent />
    </Suspense>
  );
}
