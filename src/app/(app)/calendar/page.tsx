"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdBrand, AdVisual } from "@/components/AdCreativeView";
import { contentToVariant } from "@/lib/ad-content";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Download,
  Target,
  Trash2,
  X,
  CheckCircle2,
  Clock,
  Plus,
} from "lucide-react";
import {
  ContentStatus,
  MarketingObjective,
  OBJECTIVE_META,
  Platform,
  PLATFORM_META,
  STATUS_META,
} from "@/lib/types";

interface CalendarItem {
  id: string;
  title: string;
  platform: Platform;
  contentType: string;
  status: ContentStatus;
  hook: string;
  body: string;
  cta: string;
  scheduledAt: string | null;
  imageUrl?: string;
  visualRatio?: string;
  adJson?: string;
  campaign?: { id: string; name: string } | null;
}

interface CampaignItem {
  id: string;
  name: string;
  objective: string;
  description: string;
  status: string;
  startDate: string | null;
  endDate: string | null;
  targetPosts: number;
  contents: Array<{ id: string; status: string; platform: string }>;
}

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const PLATFORMS: Platform[] = ["INSTAGRAM", "LINKEDIN", "FACEBOOK", "TIKTOK"];

export default function CalendarPage() {
  const [contents, setContents] = useState<CalendarItem[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [calendarBrand, setCalendarBrand] = useState<AdBrand>({
    companyName: "",
    primaryColor: "#4F46E5",
    secondaryColor: "#0EA5E9",
  });

  useEffect(() => {
    fetch("/api/brand", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.brand) {
          setCalendarBrand({
            companyName: d.brand.companyName,
            primaryColor: d.brand.primaryColor,
            secondaryColor: d.brand.secondaryColor,
            logoUrl: d.brand.logoUrl || undefined,
          });
        }
      })
      .catch(() => undefined);
  }, []);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [platformFilter, setPlatformFilter] = useState<string>("ALL");

  const [selectedPost, setSelectedPost] = useState<CalendarItem | null>(null);
  const [updatingPost, setUpdatingPost] = useState(false);

  // Campaign AI generator modal
  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [campForm, setCampForm] = useState({
    name: "",
    objective: "LAUNCH" as MarketingObjective,
    description: "",
    startDate: new Date().toISOString().slice(0, 10),
    targetPosts: 5,
    platforms: ["INSTAGRAM", "LINKEDIN", "FACEBOOK"] as Platform[],
    autoGeneratePlan: true,
  });
  const [creatingCamp, setCreatingCamp] = useState(false);
  const [toast, setToast] = useState("");

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cRes, campRes] = await Promise.all([
        fetch("/api/contents", { cache: "no-store" }),
        fetch("/api/campaigns", { cache: "no-store" }),
      ]);
      if (cRes.ok) {
        const d = await cRes.json();
        setContents(d.contents || []);
      }
      if (campRes.ok) {
        const d = await campRes.json();
        setCampaigns(d.campaigns || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredContents = useMemo(() => {
    if (platformFilter === "ALL") return contents;
    return contents.filter((c) => c.platform === platformFilter);
  }, [contents, platformFilter]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ date: Date; inMonth: boolean }> = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      cells.push({ date: new Date(year, month, -i), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ date: new Date(year, month, d), inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const nextIdx = cells.length - startOffset - daysInMonth + 1;
      cells.push({ date: new Date(year, month + 1, nextIdx), inMonth: false });
    }
    return cells;
  }, [currentMonth]);

  const postsByDayKey = useMemo(() => {
    const map: Record<string, CalendarItem[]> = {};
    for (const c of filteredContents) {
      if (!c.scheduledAt) continue;
      const d = new Date(c.scheduledAt);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!map[key]) map[key] = [];
      map[key].push(c);
    }
    return map;
  }, [filteredContents]);

  const unscheduled = useMemo(
    () => filteredContents.filter((c) => !c.scheduledAt),
    [filteredContents]
  );

  const handleUpdatePost = async (patch: { status?: ContentStatus; scheduledAt?: string | null }) => {
    if (!selectedPost) return;
    setUpdatingPost(true);
    try {
      const res = await fetch(`/api/contents/${selectedPost.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = await res.json();
        setContents((prev) =>
          prev.map((c) => (c.id === selectedPost.id ? data.content : c))
        );
        setSelectedPost(data.content);
      }
    } finally {
      setUpdatingPost(false);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campForm.name.trim()) return;
    setCreatingCamp(true);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(campForm),
      });
      if (res.ok) {
        const data = await res.json();
        setCampaignModalOpen(false);
        setCampForm({
          name: "",
          objective: "LAUNCH",
          description: "",
          startDate: new Date().toISOString().slice(0, 10),
          targetPosts: 5,
          platforms: ["INSTAGRAM", "LINKEDIN", "FACEBOOK"],
          autoGeneratePlan: true,
        });
        setToast(
          data.generatedCount > 0
            ? `Campagne créée + ${data.generatedCount} publications générées et planifiées !`
            : "Campagne créée avec succès !"
        );
        setTimeout(() => setToast(""), 4500);
        await loadAll();
      }
    } finally {
      setCreatingCamp(false);
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    const res = await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
    if (res.ok) {
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const handleExportCsv = () => {
    const headers = ["Date", "Plateforme", "Statut", "Campagne", "Titre", "Accroche"];
    const rows = filteredContents.map((c) => [
      c.scheduledAt ? new Date(c.scheduledAt).toLocaleString("fr-FR") : "Non planifié",
      PLATFORM_META[c.platform]?.label || c.platform,
      STATUS_META[c.status]?.label || c.status,
      c.campaign?.name || "",
      c.title.replace(/"/g, '""'),
      c.hook.replace(/"/g, '""'),
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows].map((r) => r.map((cell) => `"${cell}"`).join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `calendrier-editorial-marketgen-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const today = new Date();
  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <CalendarDays className="w-6 h-6 text-indigo-600" />
            Calendrier Éditorial & Campagnes
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Planifiez vos publications par date et plateforme, ou générez un plan de campagne IA complet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            Exporter CSV
          </button>
          <button
            type="button"
            onClick={() => setCampaignModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white text-xs font-semibold shadow-xs transition-all"
          >
            <Sparkles className="w-4 h-4" />
            Générer une Campagne IA
          </button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}

      {/* Active Campaigns Strip */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {campaigns.map((camp) => {
          const total = camp.contents.length;
          const ready = camp.contents.filter(
            (c) => c.status === "SCHEDULED" || c.status === "PUBLISHED"
          ).length;
          const pct = Math.min(100, Math.round((ready / Math.max(camp.targetPosts, total, 1)) * 100));
          return (
            <div
              key={camp.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-indigo-600 flex items-center gap-1">
                    <Target className="w-3.5 h-3.5" />
                    {OBJECTIVE_META[camp.objective as MarketingObjective]?.label || camp.objective}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-0.5">{camp.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCampaign(camp.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                  title="Supprimer la campagne"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  {ready} / {camp.targetPosts} posts planifiés/publiés
                </span>
                <span className="font-bold text-slate-800">{pct}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full"
                  style={{ width: `${Math.max(pct, 5)}%` }}
                />
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setCampaignModalOpen(true)}
          className="rounded-2xl border-2 border-dashed border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 p-4 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-indigo-700 transition-colors min-h-[116px]"
        >
          <Plus className="w-5 h-5" />
          <span className="text-xs font-semibold">Nouvelle campagne marketing</span>
        </button>
      </section>

      {/* Calendar Controls & Grid */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setCurrentMonth(
                  new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
                )
              }
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
              aria-label="Mois précédent"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-base font-bold text-slate-900 capitalize min-w-[160px] text-center">
              {currentMonth.toLocaleDateString("fr-FR", {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <button
              type="button"
              onClick={() =>
                setCurrentMonth(
                  new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
                )
              }
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
              aria-label="Mois suivant"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlatformFilter("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                platformFilter === "ALL"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Toutes
            </button>
            {(Object.keys(PLATFORM_META) as Platform[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatformFilter(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                  platformFilter === p
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {PLATFORM_META[p].label}
              </button>
            ))}
          </div>
        </div>

        {/* Weekdays Header */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Cells */}
        {loading ? (
          <div className="h-96 animate-pulse bg-slate-50" />
        ) : (
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {calendarDays.map(({ date, inMonth }, idx) => {
              const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
              const dayPosts = postsByDayKey[key] || [];
              const isToday = isSameDay(date, today);

              return (
                <div
                  key={idx}
                  className={`min-h-[115px] p-2 space-y-1.5 ${
                    inMonth ? "bg-white" : "bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday
                          ? "bg-indigo-600 text-white"
                          : inMonth
                          ? "text-slate-700"
                          : "text-slate-400"
                      }`}
                    >
                      {date.getDate()}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {dayPosts.map((post) => {
                      const pMeta = PLATFORM_META[post.platform] || PLATFORM_META.INSTAGRAM;
                      return (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() => setSelectedPost(post)}
                          className="w-full text-left px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-all hover:shadow-xs truncate flex items-center gap-1.5"
                          style={{
                            borderLeftWidth: "3px",
                            borderLeftColor: pMeta.color,
                            backgroundColor:
                              post.status === "PUBLISHED" ? "#ECFDF5" : "#F8FAFC",
                          }}
                          title={post.title}
                        >
                          <span className="truncate text-slate-800">{post.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Unscheduled drafts */}
      {unscheduled.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            Contenus non encore planifiés ({unscheduled.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {unscheduled.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedPost(item)}
                className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-xs font-semibold text-slate-700 transition-colors"
              >
                {PLATFORM_META[item.platform]?.shortLabel} • {item.title}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Selected Post Detail / Reschedule Modal */}
      {selectedPost && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                    PLATFORM_META[selectedPost.platform]?.bgClass
                  } ${PLATFORM_META[selectedPost.platform]?.textClass} ${
                    PLATFORM_META[selectedPost.platform]?.borderClass
                  }`}
                >
                  {PLATFORM_META[selectedPost.platform]?.label}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1.5">
                  {selectedPost.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-[140px_1fr] gap-3 items-start">
              <div className="rounded-xl overflow-hidden border border-slate-200">
                <AdVisual v={contentToVariant(selectedPost)} brand={calendarBrand} aspect="4 / 5" />
              </div>
              <div dir="auto" className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-line max-h-48 overflow-y-auto space-y-2">
                <div className="font-bold text-slate-900">{selectedPost.hook}</div>
                <div>{selectedPost.body}</div>
                {selectedPost.cta && (
                  <div className="font-semibold text-indigo-700">{selectedPost.cta}</div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Statut</label>
                <select
                  value={selectedPost.status}
                  disabled={updatingPost}
                  onChange={(e) =>
                    handleUpdatePost({ status: e.target.value as ContentStatus })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  {(Object.keys(STATUS_META) as ContentStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Date & heure
                </label>
                <input
                  type="datetime-local"
                  disabled={updatingPost}
                  value={
                    selectedPost.scheduledAt
                      ? new Date(
                          new Date(selectedPost.scheduledAt).getTime() -
                            new Date().getTimezoneOffset() * 60000
                        )
                          .toISOString()
                          .slice(0, 16)
                      : ""
                  }
                  onChange={(e) =>
                    handleUpdatePost({
                      scheduledAt: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : null,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Campaign Generator Modal */}
      {campaignModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                Créer & Générer une Campagne IA
              </h2>
              <button
                type="button"
                onClick={() => setCampaignModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nom de la campagne *
                </label>
                <input
                  type="text"
                  required
                  value={campForm.name}
                  onChange={(e) => setCampForm({ ...campForm, name: e.target.value })}
                  placeholder="Ex. Campagne Promo Printemps 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Objectif</label>
                  <select
                    value={campForm.objective}
                    onChange={(e) =>
                      setCampForm({ ...campForm, objective: e.target.value as MarketingObjective })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    {(Object.keys(OBJECTIVE_META) as MarketingObjective[]).map((o) => (
                      <option key={o} value={o}>
                        {OBJECTIVE_META[o].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Date de début
                  </label>
                  <input
                    type="date"
                    value={campForm.startDate}
                    onChange={(e) => setCampForm({ ...campForm, startDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Plateformes de la campagne
                </label>
                <div className="flex flex-wrap gap-2">
                  {PLATFORMS.map((p) => {
                    const active = campForm.platforms.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() =>
                          setCampForm((prev) => ({
                            ...prev,
                            platforms: active
                              ? prev.platforms.length > 1
                                ? prev.platforms.filter((x) => x !== p)
                                : prev.platforms
                              : [...prev.platforms, p],
                          }))
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                          active
                            ? "bg-indigo-50 border-indigo-400 text-indigo-700"
                            : "bg-white border-slate-200 text-slate-600"
                        }`}
                      >
                        {PLATFORM_META[p].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={campForm.autoGeneratePlan}
                    onChange={(e) =>
                      setCampForm({ ...campForm, autoGeneratePlan: e.target.checked })
                    }
                    className="rounded border-indigo-300 text-indigo-600"
                  />
                  <span className="text-xs font-bold text-indigo-900">
                    Générer automatiquement un plan éditorial équilibré (mix 80/20)
                  </span>
                </label>
                {campForm.autoGeneratePlan && (
                  <div className="flex items-center justify-between text-xs text-indigo-800 pl-6">
                    <span>Nombre de publications à générer :</span>
                    <select
                      value={campForm.targetPosts}
                      onChange={(e) =>
                        setCampForm({ ...campForm, targetPosts: Number(e.target.value) })
                      }
                      className="px-2 py-1 rounded-lg bg-white border border-indigo-200 font-bold"
                    >
                      <option value={3}>3 posts</option>
                      <option value={5}>5 posts (recommandé)</option>
                      <option value={7}>7 posts (semaine complète)</option>
                    </select>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={creatingCamp}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {creatingCamp
                  ? "Génération de la campagne IA en cours..."
                  : campForm.autoGeneratePlan
                  ? "Créer et générer le planning IA"
                  : "Créer la campagne"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
