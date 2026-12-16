"use client";

/**
 * Rendu des publicités générées, au format NATIF de chaque plateforme :
 *  • Instagram (annonce dans le fil 4:5), Facebook (annonce Meta avec titre + bouton),
 *    TikTok (In-Feed 9:16 plein écran), LinkedIn (post sponsorisé 1.91:1), Site web (bannière héros) ;
 *  • formats spécifiques : slogans, fiche produit, script vidéo.
 *
 * Le visuel publicitaire (AdVisual) est mis en page selon la direction créative :
 *  OFFER (Meta Ads), EDITORIAL (Premium), BOLD (Viral), SPLIT (B2B).
 */
import React, { useEffect, useState } from "react";
import {
  Bookmark,
  ChevronRight,
  Globe2,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Music2,
  Plus,
  Repeat2,
  Send,
  Share2,
  ThumbsUp,
  Check,
  Search,
  ShoppingBag,
} from "lucide-react";
import {
  CREATIVE_STYLE_META,
  GeneratedVariant,
  STYLE_LAYOUT,
  VisualLayout,
  flattenHashtags,
} from "@/lib/types";
import { VideoStoryboardPlayer } from "@/components/VideoStoryboardPlayer";

export interface AdBrand {
  companyName: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
}

/** Réduit la taille d'un titre trop long pour qu'il ne déborde jamais du visuel. */
function fitScale(text: string, base = 22): number {
  const len = text.length;
  if (len <= base) return 1;
  return Math.max(0.55, Math.sqrt(base / len));
}

function scaled(cqw: number, text: string, base?: number): string {
  return `${(cqw * fitScale(text, base)).toFixed(2)}cqw`;
}

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------
function hexToRgb(hex: string): [number, number, number] {
  const h = (hex || "").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0");
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return [79, 70, 229];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Couleur de texte lisible (noir ou blanc) sur un fond donné. */
export function readableOn(hex: string): string {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.42 ? "#0b1220" : "#ffffff";
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
}

function handleOf(name: string): string {
  return name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9_.]/g, "");
}

export function captionOf(v: GeneratedVariant): string {
  return [v.hook, v.body, v.cta].filter((x) => x && x.trim()).join("\n\n");
}

export function hashtagsOf(v: GeneratedVariant): string[] {
  return v.hashtags ? flattenHashtags(v.hashtags) : [];
}

export function layoutOf(v: GeneratedVariant): VisualLayout {
  return v.visualLayout || (v.creativeStyle ? STYLE_LAYOUT[v.creativeStyle] : "OFFER");
}

export function brandNameOf(v: GeneratedVariant, brand: AdBrand): string {
  return (v.brandName || brand.companyName || "Votre marque").trim();
}

function aspectFor(v: GeneratedVariant): string {
  if (v.platform === "LINKEDIN") return "1.91 / 1";
  switch (v.visualRatio) {
    case "4:5":
      return "4 / 5";
    case "9:16":
      return "9 / 16";
    case "16:9":
      return "16 / 9";
    default:
      return "1 / 1";
  }
}

function Avatar({
  name,
  color,
  size = 32,
  ring = false,
  logo,
}: {
  name: string;
  color: string;
  size?: number;
  ring?: boolean;
  logo?: string;
}) {
  const inner = logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logo}
      alt={name}
      className="rounded-full object-cover bg-white shrink-0 border border-slate-100"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className="rounded-full flex items-center justify-center font-extrabold shrink-0"
      style={{ width: size, height: size, backgroundColor: color, color: readableOn(color), fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  );
  if (!ring) return inner;
  return (
    <span className="rounded-full p-[2px] bg-gradient-to-tr from-amber-400 via-pink-500 to-violet-600 shrink-0">
      <span className="block rounded-full p-[2px] bg-white">{inner}</span>
    </span>
  );
}

function ExpandableText({
  text,
  lines = 3,
  moreLabel = "plus",
  className = "",
  prefix,
}: {
  text: string;
  lines?: number;
  moreLabel?: string;
  className?: string;
  prefix?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const long = text.length > 140 || text.split("\n").length > lines;
  return (
    <div className={className}>
      <p
        dir="auto"
        className="whitespace-pre-line break-words"
        style={
          open || !long
            ? undefined
            : { display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" }
        }
      >
        {prefix}
        {text}
      </p>
      {long && (
        <button type="button" onClick={() => setOpen(!open)} className="text-slate-500 font-medium hover:underline">
          {open ? "moins" : `… ${moreLabel}`}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Visuel publicitaire designé
// ---------------------------------------------------------------------------
export function AdVisual({
  v,
  brand,
  aspect,
  bare = false,
  className = "",
}: {
  v: GeneratedVariant;
  brand: AdBrand;
  aspect?: string;
  bare?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [v.imageUrl]);
  const hasImg = Boolean(v.imageUrl) && !failed;
  const primary = brand.primaryColor || "#4F46E5";
  const secondary = brand.secondaryColor || "#F59E0B";
  const name = brandNameOf(v, brand);
  const layout = layoutOf(v);
  const ratio = aspect || aspectFor(v);
  const [rw, rh] = ratio.split("/").map((x) => parseFloat(x));
  const wide = rw / rh > 1.2;
  const badge = (v.posterBadge || "").trim();
  const headline = (v.posterHeadline || v.adHeadline || v.hook || "").trim();
  const subline = (v.posterSubline || "").trim();

  const background = (
    <>
      {hasImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={v.imageUrl}
          alt={v.imagePrompt?.slice(0, 120) || headline}
          onError={() => setFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover ${bare ? "ad-kenburns" : ""}`}
          loading="lazy"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 18% 22%, ${secondary}cc 0%, transparent 52%), radial-gradient(circle at 85% 80%, ${primary} 0%, transparent 60%), linear-gradient(140deg, ${primary} 0%, #0b1220 100%)`,
          }}
        >
          <span
            className="absolute -right-[6%] -bottom-[12%] font-black text-white/10 select-none leading-none"
            style={{ fontSize: "58cqw" }}
          >
            {initials(name)}
          </span>
        </div>
      )}
    </>
  );

  const root = (children: React.ReactNode) => (
    <div
      className={`relative w-full overflow-hidden bg-slate-900 ${className}`}
      style={{ aspectRatio: ratio, containerType: "inline-size" }}
    >
      {children}
    </div>
  );

  // Contenus créés avant la mise en page publicitaire : leur image contient déjà son texte
  const legacy = !v.visualLayout && !v.creativeStyle && !v.posterHeadline;
  if (bare || (legacy && hasImg)) {
    return root(
      <>
        {background}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70" />
      </>
    );
  }

  const ctaPill = v.ctaButton ? (
    <span
      className="inline-flex items-center gap-1 rounded-full font-bold shadow-lg"
      style={{ backgroundColor: primary, color: readableOn(primary), fontSize: "3.4cqw", padding: "1.6cqw 3.6cqw" }}
    >
      {v.ctaButton} <ChevronRight style={{ width: "3.6cqw", height: "3.6cqw" }} />
    </span>
  ) : null;

  if (layout === "EDITORIAL") {
    return root(
      <>
        {background}
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/5 to-black/80" />
        <div
          className="absolute inset-x-0 top-0 text-center text-white/95 font-semibold uppercase"
          style={{ paddingTop: "6cqw", fontSize: "2.9cqw", letterSpacing: "0.42em" }}
        >
          {name}
        </div>
        <div className="absolute inset-x-0 bottom-0 text-center text-white ad-rise" style={{ padding: "0 8cqw 8cqw" }}>
          {badge && (
            <span
              className="inline-block border border-white/70 rounded-full uppercase font-semibold"
              style={{ fontSize: "2.5cqw", padding: "0.9cqw 3cqw", letterSpacing: "0.22em", marginBottom: "3cqw" }}
            >
              {badge}
            </span>
          )}
          <h3 dir="auto" className="font-serif italic leading-[1.08] drop-shadow-md" style={{ fontSize: scaled(wide ? 5.6 : 8.4, headline, 24) }}>
            {headline}
          </h3>
          <div className="mx-auto bg-white/70" style={{ width: "10cqw", height: 1, margin: "3cqw auto" }} />
          {subline && (
            <p className="uppercase text-white/85" style={{ fontSize: "2.5cqw", letterSpacing: "0.24em" }}>
              {subline}
            </p>
          )}
        </div>
      </>
    );
  }

  if (layout === "BOLD") {
    return root(
      <>
        {background}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/65" />
        <div className="absolute inset-x-0 top-0 ad-rise" style={{ padding: "7cqw 6cqw" }}>
          <h3
            className="font-black uppercase text-slate-950 leading-[1.42] tracking-tight"
            style={{ fontSize: scaled(wide ? 5 : 7.4, headline, 26), transform: "rotate(-2deg)", transformOrigin: "left" }}
          >
            <span className="ad-caption-box bg-white rounded-md" style={{ padding: "0.12em 0.3em" }}>
              {headline}
            </span>
          </h3>
        </div>
        {badge && (
          <div
            className="absolute ad-pop font-black shadow-2xl rounded-2xl text-center"
            style={{
              right: "6cqw",
              bottom: "9cqw",
              backgroundColor: secondary,
              color: readableOn(secondary),
              fontSize: badge.length > 7 ? "5cqw" : "9cqw",
              padding: "2cqw 4cqw",
            }}
          >
            {badge}
          </div>
        )}
        <div className="absolute left-0 bottom-0 text-white font-bold drop-shadow" style={{ padding: "6cqw", fontSize: "3.3cqw" }}>
          @{handleOf(name)}
          {subline && <div className="font-medium text-white/85 max-w-[60cqw]" style={{ fontSize: "3cqw" }}>{subline}</div>}
        </div>
      </>
    );
  }

  if (layout === "SPLIT") {
    const panel = (
      <div
        className="relative flex flex-col justify-center bg-slate-950 text-white"
        style={{ padding: wide ? "5cqw" : "6cqw", gap: "2cqw" }}
      >
        <span className="absolute left-0 top-0 h-full" style={{ width: "1.2cqw", backgroundColor: primary }} />
        <span className="uppercase font-bold" style={{ color: primary, fontSize: wide ? "1.9cqw" : "2.8cqw", letterSpacing: "0.2em" }}>
          {name}
        </span>
        <h3 dir="auto" className="font-extrabold leading-[1.12]" style={{ fontSize: scaled(wide ? 3.6 : 6, headline, 34) }}>
          {headline}
        </h3>
        {subline && (
          <p className="text-slate-300" style={{ fontSize: wide ? "1.9cqw" : "3cqw" }}>
            {subline}
          </p>
        )}
        {badge && (
          <span
            className="self-start rounded-md font-bold"
            style={{ backgroundColor: primary, color: readableOn(primary), fontSize: wide ? "1.9cqw" : "3cqw", padding: "0.8cqw 2cqw" }}
          >
            {badge}
          </span>
        )}
      </div>
    );
    return root(
      <div className={`absolute inset-0 grid ${wide ? "grid-cols-[46%_54%]" : "grid-rows-[56%_44%]"}`}>
        {wide && panel}
        <div className="relative overflow-hidden">{background}</div>
        {!wide && panel}
      </div>
    );
  }

  // OFFER (Meta Ads performance)
  return root(
    <>
      {background}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/10" />
      <div
        className="absolute flex items-center gap-1.5 rounded-full bg-white/92 backdrop-blur font-bold text-slate-900 shadow"
        style={{ top: "4cqw", left: "4cqw", fontSize: "2.8cqw", padding: "1.2cqw 2.6cqw" }}
      >
        {brand.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={brand.logoUrl} alt="" className="rounded-full object-cover" style={{ width: "4cqw", height: "4cqw" }} />
        ) : (
          <span className="rounded-full" style={{ width: "2.2cqw", height: "2.2cqw", backgroundColor: primary }} />
        )}
        {name}
      </div>
      {badge && (
        <div
          className={`absolute ad-pop flex items-center justify-center font-black text-center shadow-2xl ring-white/85 ${
            badge.length > 6 ? "rounded-2xl" : "rounded-full aspect-square"
          }`}
          style={{
            top: "4cqw",
            right: "4cqw",
            backgroundColor: secondary,
            color: readableOn(secondary),
            fontSize: badge.length > 6 ? "4.4cqw" : "7.4cqw",
            padding: badge.length > 6 ? "2cqw 3.4cqw" : "0",
            width: badge.length > 6 ? undefined : "21cqw",
            boxShadow: "0 0 0 1cqw rgba(255,255,255,0.85), 0 12px 30px rgba(0,0,0,0.35)",
          }}
        >
          {badge}
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 text-white ad-rise" style={{ padding: "6cqw", display: "grid", gap: "2.2cqw" }}>
        <h3 dir="auto" className="font-black uppercase leading-[0.98] tracking-tight drop-shadow-lg" style={{ fontSize: scaled(wide ? 5.4 : 8, headline, 22) }}>
          {headline}
        </h3>
        {subline && (
          <p className="font-medium text-white/90" style={{ fontSize: wide ? "2.4cqw" : "3.6cqw" }}>
            {subline}
          </p>
        )}
        {ctaPill && <div>{ctaPill}</div>}
      </div>
    </>
  );
}

function Credit({ v }: { v: GeneratedVariant }) {
  if (!v.imageCredit) return null;
  return <p className="px-3 pt-1 text-[9px] text-slate-400 truncate" title={v.imageCredit}>{v.imageCredit}</p>;
}

// ---------------------------------------------------------------------------
// Maquettes de plateformes
// ---------------------------------------------------------------------------
function InstagramAd({ v, brand }: { v: GeneratedVariant; brand: AdBrand }) {
  const name = brandNameOf(v, brand);
  const tags = hashtagsOf(v);
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-[13px] text-slate-900">
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <Avatar name={name} color={brand.primaryColor} logo={brand.logoUrl} size={30} ring />
        <div className="leading-tight flex-1 min-w-0">
          <div className="font-semibold truncate">{handleOf(name)}</div>
          <div className="text-[11px] text-slate-500">Sponsorisé</div>
        </div>
        <MoreHorizontal className="w-5 h-5 text-slate-700" />
      </div>
      <AdVisual v={v} brand={brand} />
      <div
        className="flex items-center justify-between px-3 py-2.5 font-semibold text-[13px]"
        style={{ backgroundColor: brand.primaryColor, color: readableOn(brand.primaryColor) }}
      >
        {v.ctaButton || "En savoir plus"}
        <ChevronRight className="w-4 h-4" />
      </div>
      <div className="flex items-center gap-3.5 px-3 pt-2.5">
        <Heart className="w-6 h-6" />
        <MessageCircle className="w-6 h-6 -scale-x-100" />
        <Send className="w-6 h-6" />
        <Bookmark className="w-6 h-6 ml-auto" />
      </div>
      <div className="px-3 pt-2 pb-3 space-y-1.5 leading-snug">
        <ExpandableText text={captionOf(v)} lines={2} prefix={<span className="font-semibold mr-1">{handleOf(name)}</span>} />
        {tags.length > 0 && <p className="text-[#00376B]">{tags.join(" ")}</p>}
      </div>
      <Credit v={v} />
    </div>
  );
}

function FacebookAd({ v, brand }: { v: GeneratedVariant; brand: AdBrand }) {
  const name = brandNameOf(v, brand);
  const tags = hashtagsOf(v);
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-[14px] text-[#050505]">
      <div className="flex items-center gap-2.5 px-3.5 pt-3">
        <Avatar name={name} color={brand.primaryColor} logo={brand.logoUrl} size={40} />
        <div className="leading-tight flex-1 min-w-0">
          <div className="font-semibold truncate">{name}</div>
          <div className="text-[12px] text-[#65676B] flex items-center gap-1">
            Sponsorisé · <Globe2 className="w-3 h-3" />
          </div>
        </div>
        <MoreHorizontal className="w-5 h-5 text-[#65676B]" />
      </div>
      <div className="px-3.5 py-2.5 leading-[1.38]">
        <ExpandableText text={captionOf(v)} lines={4} moreLabel="Voir plus" />
        {tags.length > 0 && <p className="text-[#216FDB] mt-1">{tags.join(" ")}</p>}
      </div>
      <AdVisual v={v} brand={brand} />
      <div className="flex items-center gap-3 px-3.5 py-2.5 bg-[#F0F2F5]">
        <div className="flex-1 min-w-0 leading-tight">
          <div className="text-[11px] uppercase text-[#65676B] truncate">{name}</div>
          <div className="font-semibold text-[15px] truncate">{v.adHeadline || v.posterHeadline}</div>
          {v.adDescription && <div className="text-[13px] text-[#65676B] truncate">{v.adDescription}</div>}
        </div>
        <span className="shrink-0 px-3.5 py-2 rounded-md bg-[#E4E6EB] font-semibold text-[14px]">
          {v.ctaButton || "En savoir plus"}
        </span>
      </div>
      <div className="grid grid-cols-3 text-[#65676B] font-semibold text-[13px] border-t border-slate-200 mx-3.5">
        <span className="flex items-center justify-center gap-1.5 py-2"><ThumbsUp className="w-4 h-4" /> J&apos;aime</span>
        <span className="flex items-center justify-center gap-1.5 py-2"><MessageCircle className="w-4 h-4" /> Commenter</span>
        <span className="flex items-center justify-center gap-1.5 py-2"><Share2 className="w-4 h-4" /> Partager</span>
      </div>
      <Credit v={v} />
    </div>
  );
}

function TikTokAd({ v, brand }: { v: GeneratedVariant; brand: AdBrand }) {
  const name = brandNameOf(v, brand);
  const tags = hashtagsOf(v);
  const caption = [v.hook, v.body].filter(Boolean).join(" ").replace(/\s+/g, " ");
  return (
    <div>
      <div
        className="relative mx-auto w-full max-w-[330px] rounded-[34px] overflow-hidden bg-black border-[7px] border-slate-950 shadow-2xl"
        style={{ containerType: "inline-size" }}
      >
        <AdVisual v={v} brand={brand} aspect="9 / 16" bare />
        <div className="absolute top-0 inset-x-0 flex justify-center gap-4 pt-4 text-[13px] font-semibold text-white/70">
          <span>Suivis</span>
          <span className="text-white border-b-2 border-white pb-0.5">Pour toi</span>
          <Search className="absolute right-4 top-4 w-4.5 h-4.5 text-white" />
        </div>
        {/* Texte incrusté façon TikTok */}
        <div className="absolute inset-x-0 top-[30%] px-[7cqw] text-center ad-rise">
          <p dir="auto" className="font-extrabold text-black leading-[1.55]" style={{ fontSize: scaled(6, v.onScreenText || v.posterHeadline || "", 34) }}>
            <span className="ad-caption-box bg-white rounded-md" style={{ padding: "0.15em 0.35em" }}>
              {v.onScreenText || v.posterHeadline}
            </span>
          </p>
        </div>
        {/* Rail d'actions */}
        <div className="absolute right-[3cqw] bottom-[30cqw] flex flex-col items-center gap-[5cqw] text-white">
          <div className="relative">
            <Avatar name={name} color={brand.primaryColor} logo={brand.logoUrl} size={40} />
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-[#FE2C55] flex items-center justify-center">
              <Plus className="w-3 h-3" />
            </span>
          </div>
          <Heart className="w-8 h-8 fill-white/95" />
          <MessageCircle className="w-8 h-8 fill-white/95" />
          <Bookmark className="w-7 h-7 fill-white/95" />
          <Share2 className="w-7 h-7" />
        </div>
        {/* Légende + CTA */}
        <div className="absolute inset-x-0 bottom-0 px-[4cqw] pb-[4cqw] space-y-[2cqw] text-white">
          <div className="pr-[16cqw] space-y-1">
            <div className="font-bold text-[14px]">@{handleOf(name)}</div>
            <p className="text-[12.5px] leading-snug line-clamp-2">
              {caption} <span className="font-semibold">{tags.slice(0, 4).join(" ")}</span>
            </p>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="px-1.5 py-0.5 rounded bg-white/25 font-semibold">Sponsorisé</span>
              <span className="flex items-center gap-1 truncate"><Music2 className="w-3 h-3" /> Son original — {name}</span>
            </div>
          </div>
          <div
            className="w-full flex items-center justify-between rounded-md px-3.5 py-2.5 font-bold text-[14px]"
            style={{ backgroundColor: brand.primaryColor, color: readableOn(brand.primaryColor) }}
          >
            {v.ctaButton || "En savoir plus"}
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      </div>
      <Credit v={v} />
    </div>
  );
}

function LinkedInAd({ v, brand }: { v: GeneratedVariant; brand: AdBrand }) {
  const name = brandNameOf(v, brand);
  const tags = hashtagsOf(v);
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-[14px] text-slate-900">
      <div className="flex items-start gap-2.5 px-3.5 pt-3">
        {brand.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={brand.logoUrl} alt={name} className="w-12 h-12 rounded-md object-cover border border-slate-100 shrink-0" />
        ) : (
          <span
            className="w-12 h-12 rounded-md flex items-center justify-center font-extrabold text-[16px] shrink-0"
            style={{ backgroundColor: brand.primaryColor, color: readableOn(brand.primaryColor) }}
          >
            {initials(name)}
          </span>
        )}
        <div className="leading-tight flex-1 min-w-0">
          <div className="font-semibold truncate">{name}</div>
          <div className="text-[12px] text-slate-500">Sponsorisé</div>
        </div>
        <span className="text-[#0A66C2] font-semibold text-[14px] flex items-center gap-0.5">
          <Plus className="w-4 h-4" /> Suivre
        </span>
      </div>
      <div className="px-3.5 py-2.5 leading-[1.45]">
        <ExpandableText text={captionOf(v)} lines={3} moreLabel="plus" />
        {tags.length > 0 && <p className="text-[#0A66C2] font-semibold mt-1">{tags.join(" ")}</p>}
      </div>
      <AdVisual v={v} brand={brand} aspect="1.91 / 1" />
      <div className="flex items-center gap-3 px-3.5 py-3 bg-[#EEF3F8]">
        <div className="flex-1 min-w-0 leading-tight">
          <div className="font-semibold truncate">{v.adHeadline || v.posterHeadline}</div>
          <div className="text-[12px] text-slate-500 truncate">{name}</div>
        </div>
        <span className="shrink-0 px-4 py-1.5 rounded-full border-2 border-[#0A66C2] text-[#0A66C2] font-semibold text-[14px]">
          {v.ctaButton || "En savoir plus"}
        </span>
      </div>
      <div className="grid grid-cols-4 text-slate-600 font-semibold text-[12px] px-2">
        <span className="flex items-center justify-center gap-1 py-2.5"><ThumbsUp className="w-4 h-4" /> J&apos;aime</span>
        <span className="flex items-center justify-center gap-1 py-2.5"><MessageCircle className="w-4 h-4" /> Commenter</span>
        <span className="flex items-center justify-center gap-1 py-2.5"><Repeat2 className="w-4 h-4" /> Republier</span>
        <span className="flex items-center justify-center gap-1 py-2.5"><Send className="w-4 h-4" /> Envoyer</span>
      </div>
      <Credit v={v} />
    </div>
  );
}

function BrowserFrame({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-100 border-b border-slate-200">
        <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
        <span className="ml-2 flex-1 px-3 py-1 rounded-md bg-white text-[11px] text-slate-500 truncate">
          🔒 {handleOf(name)} — page d&apos;offre
        </span>
      </div>
      {children}
    </div>
  );
}

function WebAd({ v, brand }: { v: GeneratedVariant; brand: AdBrand }) {
  const name = brandNameOf(v, brand);
  return (
    <BrowserFrame name={name}>
      <AdVisual v={v} brand={brand} aspect="16 / 9" />
      <div className="p-5 space-y-3">
        <h3 dir="auto" className="text-lg font-extrabold text-slate-900 leading-snug">{v.hook}</h3>
        <p dir="auto" className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">{v.body}</p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <span
            className="px-5 py-2.5 rounded-xl font-bold text-sm shadow"
            style={{ backgroundColor: brand.primaryColor, color: readableOn(brand.primaryColor) }}
          >
            {v.ctaButton || "En savoir plus"}
          </span>
          {v.cta && <span className="text-xs text-slate-500">{v.cta}</span>}
        </div>
      </div>
      <Credit v={v} />
    </BrowserFrame>
  );
}

// ---------------------------------------------------------------------------
// Formats spécifiques
// ---------------------------------------------------------------------------
function SloganBoard({ v, brand }: { v: GeneratedVariant; brand: AdBrand }) {
  const slogans = v.slogans && v.slogans.length ? v.slogans : [{ text: v.hook, rationale: "" }];
  const [hero, ...rest] = slogans;
  return (
    <div className="space-y-3">
      <div className="rounded-2xl overflow-hidden shadow-sm border border-slate-200">
        <AdVisual v={{ ...v, posterHeadline: hero.text }} brand={brand} aspect="4 / 5" />
      </div>
      <div className="space-y-2">
        {rest.map((s, i) => (
          <div key={i} className="flex gap-3 p-3 rounded-xl bg-white border border-slate-200 ad-rise" style={{ animationDelay: `${i * 70}ms` }}>
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0"
              style={{ backgroundColor: brand.primaryColor, color: readableOn(brand.primaryColor) }}
            >
              {i + 2}
            </span>
            <div className="min-w-0">
              <p className="font-extrabold text-slate-900 leading-snug">« {s.text} »</p>
              {s.rationale && <p className="text-[12px] text-slate-500 mt-0.5">{s.rationale}</p>}
            </div>
          </div>
        ))}
      </div>
      <Credit v={v} />
    </div>
  );
}

function ProductPage({ v, brand }: { v: GeneratedVariant; brand: AdBrand }) {
  const name = brandNameOf(v, brand);
  const bullets = v.bulletBenefits && v.bulletBenefits.length ? v.bulletBenefits : [];
  const description = v.longDescription || v.body;
  return (
    <BrowserFrame name={name}>
      <div className="grid sm:grid-cols-2 gap-5 p-5">
        <div className="rounded-xl overflow-hidden border border-slate-100">
          <AdVisual v={v} brand={brand} aspect="1 / 1" />
        </div>
        <div className="space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: brand.primaryColor }}>
            {name}
          </div>
          <h3 dir="auto" className="text-xl font-extrabold text-slate-900 leading-tight">{v.productTitle || v.hook}</h3>
          {v.productSubtitle && <p className="text-sm text-slate-600">{v.productSubtitle}</p>}
          {v.posterBadge && (
            <span className="inline-block px-2.5 py-1 rounded-md bg-red-50 text-red-600 text-xs font-black">{v.posterBadge}</span>
          )}
          {bullets.length > 0 && (
            <ul className="space-y-1.5 text-[13px] text-slate-700">
              {bullets.map((b, i) => (
                <li key={i} className="leading-snug">{b}</li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm shadow"
            style={{ backgroundColor: brand.primaryColor, color: readableOn(brand.primaryColor) }}
          >
            <ShoppingBag className="w-4 h-4" /> {v.ctaButton || "Acheter"}
          </button>
          {v.cta && <p className="text-[11px] text-slate-500 text-center">{v.cta}</p>}
        </div>
      </div>
      <div className="px-5 pb-5 space-y-3">
        <h4 className="text-sm font-bold text-slate-900">Description</h4>
        <p dir="auto" className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">{description}</p>
        {v.seoKeywords && v.seoKeywords.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {v.seoKeywords.map((k) => (
              <span key={k} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px]">
                {k}
              </span>
            ))}
          </div>
        )}
      </div>
      <Credit v={v} />
    </BrowserFrame>
  );
}

function VideoAd({ v, brand }: { v: GeneratedVariant; brand: AdBrand }) {
  const name = brandNameOf(v, brand);
  return (
    <div className="space-y-3">
      <VideoStoryboardPlayer
        scenes={v.videoScenes || []}
        companyName={name}
        primaryColor={brand.primaryColor}
        secondaryColor={brand.secondaryColor}
        videoConceptType={v.videoConceptType}
        musicMood={v.musicMood}
        soundDesign={v.soundDesign}
        fallbackImage={v.imageUrl}
      />
      <div className="p-3 rounded-xl bg-white border border-slate-200 text-[13px] text-slate-700 space-y-1">
        <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Légende de publication</div>
        <ExpandableText text={captionOf(v)} lines={3} />
        {hashtagsOf(v).length > 0 && <p className="text-indigo-700 font-medium">{hashtagsOf(v).join(" ")}</p>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Point d'entrée
// ---------------------------------------------------------------------------
export function AdCreativeView({ variant, brand }: { variant: GeneratedVariant; brand: AdBrand }) {
  if (variant.contentType === "VIDEO_SCRIPT" && variant.videoScenes?.length) return <VideoAd v={variant} brand={brand} />;
  if (variant.contentType === "SLOGAN") return <SloganBoard v={variant} brand={brand} />;
  if (variant.contentType === "PRODUCT_DESCRIPTION") return <ProductPage v={variant} brand={brand} />;
  switch (variant.platform) {
    case "FACEBOOK":
      return <FacebookAd v={variant} brand={brand} />;
    case "TIKTOK":
      return <TikTokAd v={variant} brand={brand} />;
    case "LINKEDIN":
      return <LinkedInAd v={variant} brand={brand} />;
    case "WEB":
      return <WebAd v={variant} brand={brand} />;
    default:
      return <InstagramAd v={variant} brand={brand} />;
  }
}

export function styleChipLabel(v: GeneratedVariant): string {
  const meta = v.creativeStyle ? CREATIVE_STYLE_META[v.creativeStyle] : null;
  return meta ? `${meta.emoji} ${meta.label}` : v.creativeStyleLabel || "";
}

// ---------------------------------------------------------------------------
// Export PNG du visuel (canvas haute définition)
// ---------------------------------------------------------------------------
const EXPORT_SIZES: Record<string, [number, number]> = {
  "4:5": [1080, 1350],
  "1:1": [1080, 1080],
  "9:16": [1080, 1920],
  "16:9": [1600, 900],
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 4): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines);
    cut[maxLines - 1] = `${cut[maxLines - 1].replace(/[.,;:!?]?$/, "")}…`;
    return cut;
  }
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function downloadAdVisual(v: GeneratedVariant, brand: AdBrand): Promise<void> {
  const ratio = v.platform === "TIKTOK" || v.contentType === "VIDEO_SCRIPT" ? "9:16" : v.visualRatio;
  const [W, H] = EXPORT_SIZES[ratio] || EXPORT_SIZES["1:1"];
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const font = getComputedStyle(document.body).fontFamily || "Arial, sans-serif";
  const primary = brand.primaryColor || "#4F46E5";
  const secondary = brand.secondaryColor || "#F59E0B";
  const name = brandNameOf(v, brand);
  const layout = v.platform === "TIKTOK" ? "BOLD" : layoutOf(v);
  const headline = (v.platform === "TIKTOK" ? v.onScreenText : v.posterHeadline) || v.hook || "";
  const badge = (v.posterBadge || "").trim();
  const u = W / 100; // 1 % de la largeur

  const drawBackground = (img: HTMLImageElement | null, x: number, y: number, w: number, h: number) => {
    if (img) {
      const s = Math.max(w / img.width, h / img.height);
      const iw = img.width * s;
      const ih = img.height * s;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
      ctx.restore();
    } else {
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, primary);
      g.addColorStop(1, "#0b1220");
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    }
  };

  const draw = (img: HTMLImageElement | null) => {
    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = "alphabetic";
    if (layout === "SPLIT") {
      const wide = W / H > 1.2;
      const px = wide ? 0 : 0;
      const panelW = wide ? W * 0.46 : W;
      const panelH = wide ? H : H * 0.44;
      const panelY = wide ? 0 : H * 0.56;
      drawBackground(img, wide ? panelW : 0, 0, wide ? W - panelW : W, wide ? H : H * 0.56);
      ctx.fillStyle = "#0b1220";
      ctx.fillRect(px, panelY, panelW, panelH);
      ctx.fillStyle = primary;
      ctx.fillRect(px, panelY, u * 1.2, panelH);
      const pad = u * 6;
      let y = panelY + pad + u * 3;
      ctx.fillStyle = primary;
      ctx.font = `700 ${u * 2.6}px ${font}`;
      ctx.fillText(name.toUpperCase(), pad, y);
      y += u * 6;
      ctx.fillStyle = "#ffffff";
      const hs = wide ? u * 3.6 : u * 6;
      ctx.font = `800 ${hs}px ${font}`;
      for (const line of wrapLines(ctx, headline, panelW - pad * 2, 4)) {
        ctx.fillText(line, pad, y);
        y += hs * 1.15;
      }
      if (v.posterSubline) {
        ctx.fillStyle = "#cbd5e1";
        ctx.font = `500 ${hs * 0.5}px ${font}`;
        for (const line of wrapLines(ctx, v.posterSubline, panelW - pad * 2, 2)) {
          y += hs * 0.2;
          ctx.fillText(line, pad, y);
          y += hs * 0.55;
        }
      }
      return;
    }

    drawBackground(img, 0, 0, W, H);
    const shade = ctx.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, "rgba(0,0,0,0.35)");
    shade.addColorStop(0.45, "rgba(0,0,0,0.05)");
    shade.addColorStop(1, "rgba(0,0,0,0.82)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);

    if (layout === "EDITORIAL") {
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.font = `600 ${u * 2.9}px ${font}`;
      ctx.fillText(name.toUpperCase().split("").join(" "), W / 2, u * 9);
      const hs = u * 8;
      ctx.font = `italic 400 ${hs}px Georgia, 'Times New Roman', serif`;
      const lines = wrapLines(ctx, headline, W * 0.84, 3);
      let y = H - u * 14 - (lines.length - 1) * hs * 1.1;
      if (badge) {
        ctx.font = `600 ${u * 2.6}px ${font}`;
        const bw = ctx.measureText(badge.toUpperCase()).width + u * 6;
        ctx.strokeStyle = "rgba(255,255,255,0.75)";
        ctx.lineWidth = 2;
        roundRect(ctx, W / 2 - bw / 2, y - hs * 1.6, bw, u * 5, u * 2.5);
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.fillText(badge.toUpperCase(), W / 2, y - hs * 1.6 + u * 3.4);
        ctx.font = `italic 400 ${hs}px Georgia, 'Times New Roman', serif`;
      }
      ctx.fillStyle = "#fff";
      for (const line of lines) {
        ctx.fillText(line, W / 2, y);
        y += hs * 1.1;
      }
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.fillRect(W / 2 - u * 5, y - hs * 0.55, u * 10, 2);
      if (v.posterSubline) {
        ctx.font = `500 ${u * 2.5}px ${font}`;
        ctx.fillStyle = "rgba(255,255,255,0.88)";
        ctx.fillText(v.posterSubline.toUpperCase(), W / 2, y + u * 1.5);
      }
      ctx.textAlign = "left";
      return;
    }

    if (layout === "BOLD") {
      const hs = (W / H > 1.2 ? 5 : 7.4) * u;
      ctx.font = `900 ${hs}px ${font}`;
      const lines = wrapLines(ctx, headline.toUpperCase(), W * 0.82, 4);
      let y = u * 8 + hs;
      ctx.save();
      ctx.translate(u * 6, 0);
      ctx.rotate((-2 * Math.PI) / 180);
      for (const line of lines) {
        const w = ctx.measureText(line).width;
        ctx.fillStyle = "#ffffff";
        roundRect(ctx, -u * 1.5, y - hs * 0.95, w + u * 3, hs * 1.25, u);
        ctx.fill();
        ctx.fillStyle = "#0b1220";
        ctx.fillText(line, 0, y);
        y += hs * 1.4;
      }
      ctx.restore();
      if (badge) {
        const bs = badge.length > 7 ? u * 5 : u * 9;
        ctx.font = `900 ${bs}px ${font}`;
        const bw = ctx.measureText(badge).width + u * 8;
        const bh = bs * 1.5;
        ctx.save();
        ctx.translate(W - u * 6 - bw / 2, H - u * 10 - bh / 2);
        ctx.rotate((-8 * Math.PI) / 180);
        ctx.fillStyle = secondary;
        roundRect(ctx, -bw / 2, -bh / 2, bw, bh, u * 2);
        ctx.fill();
        ctx.fillStyle = readableOn(secondary);
        ctx.textAlign = "center";
        ctx.fillText(badge, 0, bs * 0.36);
        ctx.restore();
        ctx.textAlign = "left";
      }
      ctx.fillStyle = "#fff";
      ctx.font = `700 ${u * 3.3}px ${font}`;
      ctx.fillText(`@${handleOf(name)}`, u * 6, H - u * 7);
      return;
    }

    // OFFER
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.font = `700 ${u * 2.8}px ${font}`;
    const pillW = ctx.measureText(name).width + u * 8;
    roundRect(ctx, u * 4, u * 4, pillW, u * 6, u * 3);
    ctx.fill();
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(u * 7, u * 7, u * 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0b1220";
    ctx.fillText(name, u * 9.4, u * 8);
    if (badge) {
      const r = u * 10.5;
      const cx = W - u * 4 - r;
      const cy = u * 4 + r;
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.arc(cx, cy, r + u, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = readableOn(secondary);
      ctx.textAlign = "center";
      const bs = badge.length > 6 ? u * 3.6 : u * 7;
      ctx.font = `900 ${bs}px ${font}`;
      ctx.fillText(badge, cx, cy + bs * 0.36);
      ctx.textAlign = "left";
    }
    const hs = (W / H > 1.2 ? 5.4 : 8) * u;
    ctx.font = `900 ${hs}px ${font}`;
    const lines = wrapLines(ctx, headline.toUpperCase(), W - u * 12, 3);
    const subLines = v.posterSubline ? (ctx.font = `500 ${u * 3.6}px ${font}`, wrapLines(ctx, v.posterSubline, W - u * 12, 2)) : [];
    const ctaH = v.ctaButton ? u * 8 : 0;
    let y = H - u * 6 - ctaH - subLines.length * u * 4.6 - (lines.length - 1) * hs * 0.98;
    ctx.fillStyle = "#fff";
    ctx.font = `900 ${hs}px ${font}`;
    for (const line of lines) {
      ctx.fillText(line, u * 6, y);
      y += hs * 0.98;
    }
    ctx.font = `500 ${u * 3.6}px ${font}`;
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (const line of subLines) {
      ctx.fillText(line, u * 6, y + u * 1.2);
      y += u * 4.6;
    }
    if (v.ctaButton) {
      ctx.font = `700 ${u * 3.4}px ${font}`;
      const label = `${v.ctaButton}  ›`;
      const bw = ctx.measureText(label).width + u * 7;
      ctx.fillStyle = primary;
      roundRect(ctx, u * 6, y + u * 1.5, bw, u * 6.6, u * 3.3);
      ctx.fill();
      ctx.fillStyle = readableOn(primary);
      ctx.fillText(label, u * 9.5, y + u * 6);
    }
  };

  const img = await loadImage(v.imageUrl || "");
  draw(img);
  let dataUrl: string;
  try {
    dataUrl = canvas.toDataURL("image/png");
  } catch {
    // Image sans autorisation CORS : on exporte la version sur fond de marque
    draw(null);
    dataUrl = canvas.toDataURL("image/png");
  }
  const link = document.createElement("a");
  const safe = `${name}-${v.platform}-${v.angle}`.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-");
  link.download = `${safe.replace(/^-|-$/g, "")}.png`;
  link.href = dataUrl;
  link.click();
}
