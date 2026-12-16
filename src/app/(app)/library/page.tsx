"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Library,
  Search,
  Copy,
  Check,
  Trash2,
  Edit3,
  Sparkles,
  X,
  RefreshCw,
  Save,
  Calendar,
} from "lucide-react";
import {
  CONTENT_TYPE_META,
  ContentStatus,
  ContentType,
  flattenHashtags,
  Platform,
  PLATFORM_META,
  safeParseHashtags,
  STATUS_META,
} from "@/lib/types";
import { AdBrand, AdCreativeView, AdVisual } from "@/components/AdCreativeView";
import { contentToVariant, parseAdJson } from "@/lib/ad-content";
import { GeneratedVariant } from "@/lib/types";

interface SavedContent {
  id: string;
  title: string;
  contentType: ContentType;
  platform: Platform;
  objective: string;
  framework: string;
  angle: string;
  hook: string;
  body: string;
  cta: string;
  hashtagsJson: string;
  imagePrompt: string;
  imageUrl: string;
  visualRatio: string;
  qualityScore: number;
  adJson?: string;
  status: ContentStatus;
  scheduledAt: string | null;
  campaign?: { id: string; name: string } | null;
  product?: { id: string; name: string } | null;
}

type EditingContent = SavedContent & { ad: Partial<GeneratedVariant> };

function toVariant(item: SavedContent, ad?: Partial<GeneratedVariant>): GeneratedVariant {
  return contentToVariant({ ...item, adJson: ad ? JSON.stringify(ad) : item.adJson });
}

export default function LibraryPage() {
  const [contents, setContents] = useState<SavedContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [adBrand, setAdBrand] = useState<AdBrand>({
    companyName: "MarketGen AI",
    primaryColor: "#4F46E5",
    secondaryColor: "#0EA5E9",
  });

  const [q, setQ] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editing, setEditingState] = useState<EditingContent | null>(null);
  const setEditing = (item: SavedContent | EditingContent | null) =>
    setEditingState(item ? { ...item, ad: "ad" in item ? item.ad : parseAdJson(item.adJson) } : null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [regenVisualLoading, setRegenVisualLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (platformFilter !== "ALL") params.set("platform", platformFilter);
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (typeFilter !== "ALL") params.set("contentType", typeFilter);
    if (q.trim()) params.set("q", q.trim());

    try {
      const [cRes, bRes] = await Promise.all([
        fetch(`/api/contents?${params.toString()}`, { cache: "no-store" }),
        fetch("/api/brand", { cache: "no-store" }),
      ]);
      if (cRes.ok) {
        const data = await cRes.json();
        setContents(data.contents || []);
      }
      if (bRes.ok) {
        const bData = await bRes.json();
        if (bData.brand) {
          setAdBrand({
            companyName: bData.brand.companyName,
            primaryColor: bData.brand.primaryColor,
            secondaryColor: bData.brand.secondaryColor,
            logoUrl: bData.brand.logoUrl || undefined,
          });
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platformFilter, statusFilter, typeFilter]);

  const handleCopy = async (item: SavedContent) => {
    const tags = flattenHashtags(safeParseHashtags(item.hashtagsJson)).join(" ");
    const full = [item.hook, item.body, item.cta, tags].filter(Boolean).join("\n\n");
    await navigator.clipboard.writeText(full);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/contents/${id}`, { method: "DELETE" });
    if (res.ok) {
      setContents((prev) => prev.filter((c) => c.id !== id));
      if (editing?.id === id) setEditing(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/contents/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editing.title,
          hook: editing.hook,
          body: editing.body,
          cta: editing.cta,
          status: editing.status,
          scheduledAt: editing.scheduledAt,
          imagePrompt: editing.imagePrompt,
          imageUrl: editing.imageUrl,
          ad: editing.ad,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setContents((prev) =>
          prev.map((c) => (c.id === editing.id ? data.content : c))
        );
        setEditing(null);
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleRegenerateVisual = async () => {
    if (!editing) return;
    setRegenVisualLoading(true);
    try {
      const res = await fetch("/api/ai/visual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: editing.imagePrompt || editing.title,
          visualRatio: editing.visualRatio,
          styleVariant: Math.floor(Math.random() * 3),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.imageUrl) {
          setEditing({ ...editing, imageUrl: data.imageUrl, ad: { ...editing.ad, imageCredit: data.imageCredit ?? null } });
        }
      }
    } finally {
      setRegenVisualLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Library className="w-6 h-6 text-indigo-600" />
            Bibliothèque de contenus
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Retrouvez, modifiez, prévisualisez et copiez tous vos contenus marketing sauvegardés.
          </p>
        </div>
        <Link
          href="/studio"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          Nouveau contenu IA
        </Link>
      </div>

      {/* Filters bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col lg:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData();
          }}
          className="relative flex-1"
        >
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher par titre, accroche ou texte..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </form>

        <div className="flex flex-wrap gap-2">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
          >
            <option value="ALL">Toutes plateformes</option>
            {(Object.keys(PLATFORM_META) as Platform[]).map((p) => (
              <option key={p} value={p}>
                {PLATFORM_META[p].label}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
          >
            <option value="ALL">Tous types</option>
            {(Object.keys(CONTENT_TYPE_META) as ContentType[]).map((t) => (
              <option key={t} value={t}>
                {CONTENT_TYPE_META[t].label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
          >
            <option value="ALL">Tous statuts</option>
            {(Object.keys(STATUS_META) as ContentStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Contents Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : contents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700">Aucun contenu ne correspond à vos filtres.</p>
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600"
          >
            Créer un nouveau contenu dans le Studio IA →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {contents.map((item) => {
            const pMeta = PLATFORM_META[item.platform] || PLATFORM_META.INSTAGRAM;
            const sMeta = STATUS_META[item.status] || STATUS_META.DRAFT;
            const tMeta = CONTENT_TYPE_META[item.contentType] || CONTENT_TYPE_META.POST;
            const tags = flattenHashtags(safeParseHashtags(item.hashtagsJson));

            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-sm transition-shadow flex flex-col"
              >
                {(
                  <div className="bg-slate-100 overflow-hidden relative">
                    <AdVisual v={toVariant(item)} brand={adBrand} aspect="16 / 10" />


                  </div>
                )}

                <div className="p-4 flex-1 flex flex-col space-y-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 font-medium">
                      <span className="truncate">
                        <span className="font-bold mr-1" style={{ color: pMeta.color }}>{pMeta.label}</span>
                        • {tMeta.label} {item.campaign ? `• ${item.campaign.name}` : ""}
                      </span>
                      <span className={`shrink-0 px-2.5 py-0.5 rounded-full font-semibold ${sMeta.bgClass} ${sMeta.textClass}`}>
                        {sMeta.label}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1 mt-0.5">
                      {item.title}
                    </h3>
                  </div>

                  <p className="text-xs font-semibold text-slate-800 line-clamp-2">
                    {item.hook}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {item.body}
                  </p>

                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {tags.slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}

                  {item.scheduledAt && (
                    <div className="text-[11px] text-indigo-600 font-medium flex items-center gap-1 pt-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Planifié le{" "}
                      {new Date(item.scheduledAt).toLocaleDateString("fr-FR", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  )}

                  <div className="pt-3 mt-auto border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(item)}
                      className="flex-1 py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Modifier / Aperçu
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600"
                      title="Copier le contenu"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-2 rounded-xl border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-500"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit & Preview Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Modifier le contenu & Prévisualisation
                </h2>
                <p className="text-xs text-slate-500">
                  {PLATFORM_META[editing.platform]?.label} •{" "}
                  {CONTENT_TYPE_META[editing.contentType]?.label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEdit}
              className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-2 gap-6"
            >
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Titre</label>
                  <input
                    type="text"
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Statut</label>
                    <select
                      value={editing.status}
                      onChange={(e) =>
                        setEditing({ ...editing, status: e.target.value as ContentStatus })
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
                      Planification
                    </label>
                    <input
                      type="datetime-local"
                      value={
                        editing.scheduledAt
                          ? new Date(
                              new Date(editing.scheduledAt).getTime() -
                                new Date().getTimezoneOffset() * 60000
                            )
                              .toISOString()
                              .slice(0, 16)
                          : ""
                      }
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          scheduledAt: e.target.value ? new Date(e.target.value).toISOString() : null,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Accroche</label>
                  <textarea
                    rows={2}
                    value={editing.hook}
                    onChange={(e) => setEditing({ ...editing, hook: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Corps</label>
                  <textarea
                    rows={6}
                    value={editing.body}
                    onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Titre du visuel</label>
                    <input
                      type="text"
                      value={editing.ad.posterHeadline || ""}
                      onChange={(e) => setEditing({ ...editing, ad: { ...editing.ad, posterHeadline: e.target.value } })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Badge</label>
                    <input
                      type="text"
                      value={editing.ad.posterBadge || ""}
                      onChange={(e) => setEditing({ ...editing, ad: { ...editing.ad, posterBadge: e.target.value } })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">CTA</label>
                  <input
                    type="text"
                    value={editing.cta}
                    onChange={(e) => setEditing({ ...editing, cta: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {savingEdit ? "Enregistrement..." : "Enregistrer les modifications"}
                  </button>
                  <button
                    type="button"
                    disabled={regenVisualLoading}
                    onClick={handleRegenerateVisual}
                    className="py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${regenVisualLoading ? "animate-spin" : ""}`}
                    />
                    Visuel
                  </button>
                </div>
              </div>

              <div>
                <div className="max-w-md mx-auto">
                  <AdCreativeView variant={toVariant(editing, editing.ad)} brand={adBrand} />
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
