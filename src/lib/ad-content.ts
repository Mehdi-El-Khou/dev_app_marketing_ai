import {
  CategorizedHashtags,
  ContentType,
  CopywritingFramework,
  GeneratedVariant,
  MarketingObjective,
  Platform,
  safeParseHashtags,
} from "@/lib/types";

/**
 * Éléments publicitaires conservés dans MarketingContent.adJson, en plus des colonnes classiques
 * (accroche, texte, CTA, image…). Ils permettent de réafficher la publicité à l'identique
 * dans la bibliothèque et le calendrier.
 */
export const AD_FIELDS = [
  "brandName",
  "conceptNote",
  "creativeStyle",
  "creativeStyleLabel",
  "visualLayout",
  "ctaButton",
  "adHeadline",
  "adDescription",
  "posterBadge",
  "posterHeadline",
  "posterSubline",
  "onScreenText",
  "imageCredit",
  "visualCandidates",
  "visualCredits",
  "slogans",
  "productTitle",
  "productSubtitle",
  "bulletBenefits",
  "longDescription",
  "seoKeywords",
  "videoScenes",
  "videoConceptType",
  "musicMood",
  "soundDesign",
  "language",
] as const;

const MAX_AD_JSON = 60_000;

/** Sérialise les éléments publicitaires d'une variante (taille bornée). */
export function serializeAdFields(data: Record<string, unknown>): string {
  const out: Record<string, unknown> = {};
  for (const key of AD_FIELDS) {
    if (data[key] !== undefined && data[key] !== null) out[key] = data[key];
  }
  const json = JSON.stringify(out);
  return json.length > MAX_AD_JSON ? "{}" : json;
}

export function parseAdJson(raw: unknown): Partial<GeneratedVariant> {
  if (typeof raw !== "string" || !raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Partial<GeneratedVariant>) : {};
  } catch {
    return {};
  }
}

export interface StoredContent {
  id: string;
  title: string;
  contentType: string;
  platform: string;
  objective?: string;
  framework?: string;
  angle?: string;
  hook: string;
  body: string;
  cta: string;
  hashtagsJson?: string;
  imagePrompt?: string;
  imageUrl?: string;
  visualRatio?: string;
  bestTimeTip?: string;
  qualityScore?: number;
  adJson?: string;
}

/** Reconstruit une variante affichable à partir d'un contenu enregistré. */
export function contentToVariant(item: StoredContent): GeneratedVariant {
  const ad = parseAdJson(item.adJson);
  const hashtags: CategorizedHashtags = safeParseHashtags(item.hashtagsJson || "");
  return {
    ...ad,
    id: item.id,
    title: item.title,
    angle: item.angle || "",
    platform: (item.platform || "INSTAGRAM") as Platform,
    contentType: (item.contentType || "POST") as ContentType,
    framework: (item.framework || "AIDA") as CopywritingFramework,
    objective: (item.objective || "ENGAGEMENT") as MarketingObjective,
    hook: item.hook,
    body: item.body,
    cta: item.cta,
    hashtags,
    keywords: [],
    imagePrompt: item.imagePrompt || "",
    imageUrl: item.imageUrl || "",
    visualRatio: item.visualRatio || "1:1",
    bestTimeTip: item.bestTimeTip || "",
    qualityScore: item.qualityScore ?? 0,
  };
}
