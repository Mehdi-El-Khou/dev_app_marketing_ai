"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  CalendarClock,
  CheckCircle2,
  FileText,
  TrendingUp,
  ArrowRight,
  Building2,
  Target,
  Clock,
  Layers,
  Compass,
  Circle,
  Video,
  Megaphone,
  ShoppingBag,
  CalendarPlus,
} from "lucide-react";
import {
  CONTENT_TYPE_META,
  ContentStatus,
  ContentType,
  Platform,
  PLATFORM_META,
  STATUS_META,
} from "@/lib/types";
import { AiTransparencyCard, type AiEngineInfo } from "@/components/AiTransparencyCard";

interface DashboardData {
  brand: {
    companyName: string;
    industry: string;
    tagline: string;
    primaryColor: string;
    secondaryColor: string;
    productsCount: number;
  };
  aiMode: "gemini-live" | "smart-demo";
  aiEngine?: AiEngineInfo | null;
  stats: {
    totalContents: number;
    scheduledCount: number;
    publishedCount: number;
    draftCount: number;
    avgQualityScore: number;
    activeCampaigns: number;
  };
  statusCounts: Record<string, number>;
  platformCounts: Record<string, number>;
  campaignProgress: Array<{
    id: string;
    name: string;
    objective: string;
    status: string;
    targetPosts: number;
    totalContents: number;
    readyContents: number;
    publishedContents: number;
    progress: number;
  }>;
  upcoming: Array<{
    id: string;
    title: string;
    platform: Platform;
    contentType: ContentType;
    status: ContentStatus;
    scheduledAt: string;
    campaign?: { name: string } | null;
  }>;
  recentContents: Array<{
    id: string;
    title: string;
    platform: Platform;
    contentType: ContentType;
    status: ContentStatus;
    qualityScore: number;
    imageUrl: string;
    createdAt: string;
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 bg-white rounded-2xl border border-slate-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const totalPlatforms = Object.values(data.platformCounts).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="space-y-6">
      {/* Executive Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-sm">
        <div
          className="absolute -right-20 -top-20 w-72 h-72 rounded-full opacity-25 blur-3xl pointer-events-none"
          style={{ backgroundColor: data.brand.primaryColor || "#4F46E5" }}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-indigo-100">
              <Building2 className="w-3.5 h-3.5" />
              {data.brand.companyName} • {data.brand.industry}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Tableau de bord Marketing IA
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Pilotez vos campagnes, générez des contenus multi-plateformes alignés sur votre Brand
              Kit ({data.brand.productsCount} produit{data.brand.productsCount > 1 ? "s" : ""}) et
              suivez votre calendrier éditorial en temps réel.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/studio"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm shadow-sm transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Créer un contenu IA
            </Link>
            <Link
              href="/calendar"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-sm transition-colors"
            >
              <CalendarClock className="w-4 h-4" />
              Calendrier éditorial
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Action Launcher: Simple & Direct */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {[
          {
            title: "Post Réseau Social",
            desc: "Instagram, LinkedIn ou Facebook",
            href: "/studio?type=POST",
            icon: Megaphone,
            style: "bg-pink-50 text-pink-600",
          },
          {
            title: "Script Vidéo 30s",
            desc: "Reels, TikTok ou Shorts",
            href: "/studio?type=VIDEO_SCRIPT",
            icon: Video,
            style: "bg-indigo-50 text-indigo-600",
          },
          {
            title: "Fiche Produit / Slogan",
            desc: "Texte persuasif orienté vente",
            href: "/studio?type=PRODUCT_DESCRIPTION",
            icon: ShoppingBag,
            style: "bg-sky-50 text-sky-600",
          },
          {
            title: "Campagne 1 semaine IA",
            desc: "Générer 5 à 7 posts planifiés",
            href: "/calendar",
            icon: CalendarPlus,
            style: "bg-emerald-50 text-emerald-600",
          },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.title}
              href={action.href}
              className="group bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-xs p-4 flex items-center gap-3.5 transition-all"
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${action.style}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                  {action.title}
                </div>
                <div className="text-xs text-slate-500 truncate">{action.desc}</div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          );
        })}
      </section>

      {/* Interactive Quick-Start Onboarding Checklist */}
      {showOnboarding && (
        <section className="bg-white rounded-2xl border border-indigo-200/80 p-5 shadow-2xs space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Parcours recommandé pour démarrer comme un pro
                </h2>
                <p className="text-xs text-slate-500">
                  Suivez ces 4 étapes simples pour préparer et piloter votre campagne marketing.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowOnboarding(false)}
              className="text-xs font-medium text-slate-400 hover:text-slate-600"
            >
              Masquer
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {[
              {
                title: "1. Configurer le Brand Kit",
                desc: "Activité, ton, couleurs & produits",
                href: "/brand",
                done: data.brand.productsCount > 0,
              },
              {
                title: "2. Générer dans le Studio IA",
                desc: "Posts, slogans, scripts & visuels",
                href: "/studio",
                done: data.stats.totalContents > 0,
              },
              {
                title: "3. Planifier une campagne",
                desc: "Calendrier éditorial & export CSV",
                href: "/calendar",
                done: data.stats.scheduledCount + data.stats.publishedCount > 0,
              },
              {
                title: "4. Connecter Gemini Live",
                desc:
                  data.aiMode === "gemini-live"
                    ? "Clé Google Gemini active !"
                    : "Optionnel : ajouter GEMINI_API_KEY",
                href: "/studio",
                done: data.aiMode === "gemini-live",
              },
            ].map((step) => (
              <Link
                key={step.title}
                href={step.href}
                className={`p-3.5 rounded-xl border transition-all flex items-start gap-2.5 ${
                  step.done
                    ? "bg-emerald-50/50 border-emerald-200 hover:border-emerald-300"
                    : "bg-slate-50 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40"
                }`}
              >
                {step.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">{step.title}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{step.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Contenus créés
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">{data.stats.totalContents}</span>
            <span className="text-xs text-slate-500">
              dont {data.stats.draftCount} en préparation
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Planifiés
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">{data.stats.scheduledCount}</span>
            <span className="text-xs text-sky-600 font-medium">prêts sur le calendrier</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Publiés
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">{data.stats.publishedCount}</span>
            <span className="text-xs text-emerald-600 font-medium">
              {data.stats.activeCampaigns} campagne{data.stats.activeCampaigns > 1 ? "s" : ""} active{data.stats.activeCampaigns > 1 ? "s" : ""}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Score Marketing IA
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              {data.stats.avgQualityScore}
              <span className="text-lg text-slate-400 font-medium">/100</span>
            </span>
            <span className="text-xs text-emerald-600 font-medium">Qualité copywriting</span>
          </div>
        </div>
      </section>

      {/* Main 2-column analytics */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Campaign Progress */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-600" />
                Avancement des campagnes
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Suivi des publications planifiées et publiées par rapport à vos objectifs
              </p>
            </div>
            <Link
              href="/calendar"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              Gérer <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {data.campaignProgress.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <p className="text-sm text-slate-600 font-medium">Aucune campagne en cours</p>
              <Link
                href="/calendar"
                className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold text-indigo-600"
              >
                Générer une campagne IA <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {data.campaignProgress.map((camp) => (
                <div
                  key={camp.id}
                  className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{camp.name}</div>
                      <div className="text-xs text-slate-500">
                        {camp.readyContents} / {camp.targetPosts} publications prêtes ou publiées (
                        {camp.totalContents} créées au total)
                      </div>
                    </div>
                    <span className="text-sm font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                      {camp.progress}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-sky-500 transition-all duration-500"
                      style={{ width: `${Math.max(camp.progress, 6)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Platform Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              Répartition plateformes
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Équilibre de votre présence multi-canaux
            </p>
          </div>

          <div className="space-y-3.5">
            {(Object.keys(PLATFORM_META) as Platform[]).map((plat) => {
              const count = data.platformCounts[plat] || 0;
              const pct = Math.round((count / totalPlatforms) * 100);
              const meta = PLATFORM_META[plat];
              return (
                <div key={plat} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{meta.label}</span>
                    <span className="text-slate-500 font-medium">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: meta.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
            {(Object.keys(STATUS_META) as ContentStatus[]).map((st) => {
              const meta = STATUS_META[st];
              return (
                <div
                  key={st}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium ${meta.bgClass} ${meta.textClass}`}
                >
                  <span className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                    {meta.label}
                  </span>
                  <span className="font-bold">{data.statusCounts[st] || 0}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI transparency: real model metrics */}
      <AiTransparencyCard info={data.aiEngine} />

      {/* Bottom 2-column: Upcoming + Recent visuals */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              Prochaines publications planifiées
            </h2>
            <Link
              href="/calendar"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Voir tout
            </Link>
          </div>

          {data.upcoming.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Aucune publication planifiée prochainement.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.upcoming.map((item) => {
                const pMeta = PLATFORM_META[item.platform] || PLATFORM_META.INSTAGRAM;
                const sMeta = STATUS_META[item.status] || STATUS_META.DRAFT;
                const dt = new Date(item.scheduledAt);
                return (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {item.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                        <span
                          className={`px-2 py-0.5 rounded-md font-semibold border ${pMeta.bgClass} ${pMeta.textClass} ${pMeta.borderClass}`}
                        >
                          {pMeta.label}
                        </span>
                        <span>
                          {dt.toLocaleDateString("fr-FR", {
                            day: "2-digit",
                            month: "short",
                          })}{" "}
                          à{" "}
                          {dt.toLocaleTimeString("fr-FR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {item.campaign && (
                          <span className="text-slate-400">• {item.campaign.name}</span>
                        )}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold ${sMeta.bgClass} ${sMeta.textClass}`}
                    >
                      {sMeta.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Contents */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Derniers contenus créés</h2>
            <Link
              href="/library"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Bibliothèque
            </Link>
          </div>

          <div className="space-y-3">
            {data.recentContents.map((item) => {
              const pMeta = PLATFORM_META[item.platform] || PLATFORM_META.INSTAGRAM;
              const tMeta = CONTENT_TYPE_META[item.contentType] || CONTENT_TYPE_META.POST;
              return (
                <Link
                  key={item.id}
                  href="/library"
                  className="flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all"
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 font-bold text-xs">
                      {pMeta.shortLabel}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                      <span>{pMeta.label}</span>
                      <span>•</span>
                      <span>{tMeta.label}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                      {item.qualityScore}/100
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
