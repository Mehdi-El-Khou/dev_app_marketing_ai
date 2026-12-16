export type Platform = "INSTAGRAM" | "LINKEDIN" | "FACEBOOK" | "TIKTOK" | "WEB";
export type ContentType = "POST" | "SLOGAN" | "PRODUCT_DESCRIPTION" | "VIDEO_SCRIPT";
export type MarketingObjective = "AWARENESS" | "ENGAGEMENT" | "CONVERSION" | "EDUCATION" | "LAUNCH";
export type CopywritingFramework = "AIDA" | "PAS" | "STORYTELLING" | "HOOK_VALUE_CTA";
export type ContentStatus = "DRAFT" | "REVIEW" | "SCHEDULED" | "PUBLISHED";
export type CreativeStyle =
  | "VIRAL_BOLD"
  | "PREMIUM_CINEMATIC"
  | "DIRECT_CONVERSION"
  | "B2B_AUTHORITY";

export const CREATIVE_STYLE_META: Record<
  CreativeStyle,
  { label: string; emoji: string; description: string }
> = {
  VIRAL_BOLD: {
    label: "Audacieux & Viral",
    emoji: "🔥",
    description: "Hooks chocs, contraste fort, rythme TikTok/Reels & angles inattendus",
  },
  PREMIUM_CINEMATIC: {
    label: "Premium & Cinématique",
    emoji: "💎",
    description: "Élégance, désir, émotion visuelle et storytelling haut de gamme",
  },
  DIRECT_CONVERSION: {
    label: "Pub Performance (Meta Ads)",
    emoji: "🎯",
    description: "Orienté clics & ventes : Avant/Après, preuves chiffrées et CTA fort",
  },
  B2B_AUTHORITY: {
    label: "Expert & Autorité (B2B)",
    emoji: "🧠",
    description: "Insights contre-intuitifs, cas terrain et crédibilité dirigeant",
  },
};

export interface CategorizedHashtags {
  broad: string[];
  industry: string[];
  niche: string[];
}

export interface VideoScene {
  timecode: string;
  title: string;
  visualDescription: string;
  voiceover: string;
  onScreenText: string;
  cameraMove: string;
  sfx?: string;
  visualQuery: string;
  imageUrl?: string;
  videoUrl?: string;
}

export interface GeneratedVariant {
  id: string;
  angle: string;
  creativeConcept?: string;
  psychologicalTrigger?: string;
  title: string;
  platform: Platform;
  contentType: ContentType;
  framework: CopywritingFramework;
  objective: MarketingObjective;
  posterBadge?: string;
  posterHeadline?: string;
  posterSubline?: string;
  posterProofPoints?: string[];
  hook: string;
  body: string;
  cta: string;
  hashtags: CategorizedHashtags;
  keywords: string[];
  imagePrompt: string;
  visualSearchQuery?: string;
  imageUrl?: string;
  visualCandidates?: string[];
  visualProvider?: string;
  visualRatio: string;
  bestTimeTip: string;
  qualityScore: number;
  estimatedEngagementRate?: string;
  mlModel?: string;
  nlpScore?: number;
  mlScore?: number;
  nlpBreakdown?: Record<string, number>;
  nlpBreakdownMax?: Record<string, number>;
  nlpBreakdownLabels?: Record<string, string>;
  scoreTips?: string[];
  clichesDetected?: string[];
  videoScenes?: VideoScene[];
  videoConceptType?: string;
  soundDesign?: string;
  musicMood?: string;

  // Éléments publicitaires (format des vraies annonces Meta / TikTok / LinkedIn)
  brandName?: string;
  conceptNote?: string;
  creativeStyle?: CreativeStyle;
  creativeStyleLabel?: string;
  visualLayout?: VisualLayout;
  ctaButton?: string;
  adHeadline?: string;
  adDescription?: string;
  onScreenText?: string;
  imageCredit?: string | null;
  visualCredits?: Record<string, string | null>;
  language?: string;

  // Formats spécifiques
  slogans?: { text: string; rationale: string }[];
  productTitle?: string;
  productSubtitle?: string;
  bulletBenefits?: string[];
  longDescription?: string;
  seoKeywords?: string[];
}

/** Mise en page du visuel publicitaire, déduite de la direction créative. */
export type VisualLayout = "OFFER" | "EDITORIAL" | "BOLD" | "SPLIT";

export const STYLE_LAYOUT: Record<CreativeStyle, VisualLayout> = {
  VIRAL_BOLD: "BOLD",
  PREMIUM_CINEMATIC: "EDITORIAL",
  DIRECT_CONVERSION: "OFFER",
  B2B_AUTHORITY: "SPLIT",
};

export const PLATFORM_META: Record<
  Platform,
  {
    label: string;
    shortLabel: string;
    color: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    maxChars: number;
    foldChars: number;
    defaultRatio: string;
    hashtagAdvice: string;
    styleGuide: string;
  }
> = {
  INSTAGRAM: {
    label: "Instagram",
    shortLabel: "IG",
    color: "#E1306C",
    bgClass: "bg-pink-50",
    textClass: "text-pink-700",
    borderClass: "border-pink-200",
    maxChars: 2200,
    foldChars: 125,
    defaultRatio: "4:5",
    hashtagAdvice: "5 à 10 hashtags ciblés (mix portée + niche)",
    styleGuide: "Accroche visuelle, ton dynamique, emojis dosés, sauts de ligne courts et CTA d'enregistrement/partage.",
  },
  LINKEDIN: {
    label: "LinkedIn",
    shortLabel: "IN",
    color: "#0A66C2",
    bgClass: "bg-sky-50",
    textClass: "text-sky-700",
    borderClass: "border-sky-200",
    maxChars: 3000,
    foldChars: 210,
    defaultRatio: "16:9",
    hashtagAdvice: "3 à 5 hashtags professionnels ciblés",
    styleGuide: "Accroche forte avant le 'voir plus', structure aérée (1 idée par paragraphe), expertise, preuve concrète et question d'ouverture.",
  },
  FACEBOOK: {
    label: "Facebook",
    shortLabel: "FB",
    color: "#1877F2",
    bgClass: "bg-blue-50",
    textClass: "text-blue-700",
    borderClass: "border-blue-200",
    maxChars: 2000,
    foldChars: 180,
    defaultRatio: "1:1",
    hashtagAdvice: "2 à 4 hashtags pertinents",
    styleGuide: "Ton chaleureux et communautaire, histoire accessible, appel aux commentaires et lien direct si pertinent.",
  },
  TIKTOK: {
    label: "TikTok / Reels",
    shortLabel: "TT",
    color: "#111827",
    bgClass: "bg-zinc-100",
    textClass: "text-zinc-800",
    borderClass: "border-zinc-300",
    maxChars: 1500,
    foldChars: 100,
    defaultRatio: "9:16",
    hashtagAdvice: "4 à 6 hashtags tendances + niche",
    styleGuide: "Rythme rapide, hook dans les 3 premières secondes, phrases orales percutantes, indications visuelles scène par scène.",
  },
  WEB: {
    label: "Site Web / E-commerce",
    shortLabel: "WEB",
    color: "#4F46E5",
    bgClass: "bg-indigo-50",
    textClass: "text-indigo-700",
    borderClass: "border-indigo-200",
    maxChars: 2500,
    foldChars: 160,
    defaultRatio: "16:9",
    hashtagAdvice: "Mots-clés SEO prioritaires",
    styleGuide: "Orienté bénéfices clients, mots-clés SEO naturels, structure claire avec promesse et bouton d'action.",
  },
};

export const CONTENT_TYPE_META: Record<ContentType, { label: string; description: string }> = {
  POST: {
    label: "Publication Réseau Social",
    description: "Post complet avec accroche, corps structuré, CTA et hashtags",
  },
  SLOGAN: {
    label: "Slogans & Taglines",
    description: "Formules courtes, mémorables et différenciantes pour la marque",
  },
  PRODUCT_DESCRIPTION: {
    label: "Description Produit",
    description: "Fiche persuasive axée bénéfices clients, réassurance et conversion",
  },
  VIDEO_SCRIPT: {
    label: "Script Vidéo Courte (30–45s)",
    description: "Scénario rythmé Reels/TikTok : Hook 0-3s, Scènes, Voix-off et CTA",
  },
};

export const OBJECTIVE_META: Record<MarketingObjective, { label: string; description: string }> = {
  AWARENESS: { label: "Notoriété", description: "Faire connaître la marque et élargir l'audience" },
  ENGAGEMENT: { label: "Engagement", description: "Générer des likes, commentaires, partages et sauvegardes" },
  CONVERSION: { label: "Conversion / Vente", description: "Inciter à l'achat, à la démo ou à la prise de contact" },
  EDUCATION: { label: "Éducation & Expertise", description: "Apporter de la valeur, conseiller et bâtir la confiance" },
  LAUNCH: { label: "Lancement Produit", description: "Créer de l'enthousiasme autour d'une nouveauté" },
};

export const FRAMEWORK_META: Record<CopywritingFramework, { label: string; formula: string }> = {
  AIDA: { label: "AIDA", formula: "Attention → Intérêt → Désir → Action" },
  PAS: { label: "PAS", formula: "Problème → Agitation → Solution" },
  STORYTELLING: { label: "Storytelling", formula: "Contexte → Déclic → Transformation → Leçon" },
  HOOK_VALUE_CTA: { label: "Hook-Valeur-CTA", formula: "Accroche choc → 3 points de valeur → Appel à l'action" },
};

export const STATUS_META: Record<
  ContentStatus,
  { label: string; bgClass: string; textClass: string; dotClass: string }
> = {
  DRAFT: {
    label: "Brouillon",
    bgClass: "bg-slate-100",
    textClass: "text-slate-700",
    dotClass: "bg-slate-400",
  },
  REVIEW: {
    label: "À valider",
    bgClass: "bg-amber-50",
    textClass: "text-amber-700",
    dotClass: "bg-amber-500",
  },
  SCHEDULED: {
    label: "Planifié",
    bgClass: "bg-indigo-50",
    textClass: "text-indigo-700",
    dotClass: "bg-indigo-500",
  },
  PUBLISHED: {
    label: "Publié",
    bgClass: "bg-emerald-50",
    textClass: "text-emerald-700",
    dotClass: "bg-emerald-500",
  },
};

export function safeParseHashtags(raw: string): CategorizedHashtags {
  try {
    const parsed = JSON.parse(raw);
    return {
      broad: Array.isArray(parsed?.broad) ? parsed.broad : [],
      industry: Array.isArray(parsed?.industry) ? parsed.industry : [],
      niche: Array.isArray(parsed?.niche) ? parsed.niche : [],
    };
  } catch {
    return { broad: [], industry: [], niche: [] };
  }
}

export function safeParseKeywords(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function flattenHashtags(h: CategorizedHashtags): string[] {
  return [...h.broad, ...h.industry, ...h.niche];
}
