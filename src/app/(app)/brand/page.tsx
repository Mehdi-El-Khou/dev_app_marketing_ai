"use client";

import React, { useEffect, useState } from "react";
import {
  Building2,
  Sparkles,
  Save,
  Plus,
  Trash2,
  Package,
  Palette,
  CheckCircle2,
  Wand2,
  ImageUp,
  X,
} from "lucide-react";

/** Redimensionne le logo (max 256 px) et le convertit en PNG : léger et sans risque (pas de SVG). */
function resizeLogo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      reject(new Error("Format accepté : PNG, JPEG ou WebP."));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error("Image trop lourde (5 Mo maximum)."));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 256 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image illisible."));
    };
    img.src = url;
  });
}

interface ProductItem {
  id: string;
  name: string;
  category: string;
  description: string;
  keyBenefits: string;
  priceRange: string;
  ctaUrl: string;
}

interface BrandForm {
  companyName: string;
  industry: string;
  tagline: string;
  description: string;
  usp: string;
  targetAudience: string;
  audiencePainPoints: string;
  toneOfVoice: string;
  communicationStyle: string;
  brandKeywords: string;
  forbiddenWords: string;
  primaryColor: string;
  secondaryColor: string;
  visualStyle: string;
  websiteUrl: string;
  logoUrl: string;
}

const EMPTY_PRODUCT = {
  name: "",
  category: "Produit",
  description: "",
  keyBenefits: "",
  priceRange: "",
  ctaUrl: "",
};

export default function BrandPage() {
  const [form, setForm] = useState<BrandForm | null>(null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [brandTab, setBrandTab] = useState<"essential" | "advanced">("essential");
  const [welcome, setWelcome] = useState(false);

  useEffect(() => {
    setWelcome(new URLSearchParams(window.location.search).get("welcome") === "1");
  }, []);

  const [aiBrief, setAiBrief] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const [newProd, setNewProd] = useState(EMPTY_PRODUCT);
  const [addingProd, setAddingProd] = useState(false);

  const loadBrand = async () => {
    const res = await fetch("/api/brand", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setForm({
        companyName: data.brand.companyName || "",
        industry: data.brand.industry || "",
        tagline: data.brand.tagline || "",
        description: data.brand.description || "",
        usp: data.brand.usp || "",
        targetAudience: data.brand.targetAudience || "",
        audiencePainPoints: data.brand.audiencePainPoints || "",
        toneOfVoice: data.brand.toneOfVoice || "",
        communicationStyle: data.brand.communicationStyle || "Vouvoiement",
        brandKeywords: data.brand.brandKeywords || "",
        forbiddenWords: data.brand.forbiddenWords || "",
        primaryColor: data.brand.primaryColor || "#4F46E5",
        secondaryColor: data.brand.secondaryColor || "#0EA5E9",
        visualStyle: data.brand.visualStyle || "",
        websiteUrl: data.brand.websiteUrl || "",
        logoUrl: data.brand.logoUrl || "",
      });
      setProducts(data.brand.products || []);
    }
  };

  useEffect(() => {
    loadBrand();
  }, []);

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setSavedMsg("");
    try {
      const res = await fetch("/api/brand", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setSavedMsg("Brand Kit enregistré avec succès !");
        setTimeout(() => setSavedMsg(""), 3500);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAiAutoFill = async () => {
    if (aiBrief.trim().length < 10) return;
    setAiLoading(true);
    try {
      const res = await fetch("/api/brand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: aiBrief }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile && form) {
          setForm({ ...form, ...data.profile });
          setSavedMsg("Profil pré-rempli par IA — cliquez sur Enregistrer pour valider.");
        }
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProd.name.trim() || !newProd.description.trim()) return;
    setAddingProd(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProd),
      });
      if (res.ok) {
        const data = await res.json();
        setProducts([data.product, ...products]);
        setNewProd(EMPTY_PRODUCT);
      }
    } finally {
      setAddingProd(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts(products.filter((p) => p.id !== id));
    }
  };

  if (!form) {
    return <div className="h-96 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {welcome && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-500 p-5 text-white shadow-lg shadow-indigo-500/20">
          <button
            type="button"
            onClick={() => setWelcome(false)}
            className="absolute top-3 right-3 text-white/70 hover:text-white text-lg leading-none"
            aria-label="Fermer"
          >
            ×
          </button>
          <div className="flex items-start gap-3">
            <Sparkles className="w-6 h-6 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-lg">Bienvenue sur MarketGen AI 🎉</div>
              <p className="text-sm text-indigo-50 mt-1 max-w-2xl">
                Étape 1 : décrivez votre entreprise en une phrase dans le bloc « Pré-remplissage intelligent par IA »
                ci-dessous, vérifiez puis enregistrez. Ensuite, rendez-vous dans le Studio IA pour
                générer votre premier contenu.
              </p>
            </div>
          </div>
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Building2 className="w-6 h-6 text-indigo-600" />
            Profil Entreprise & Brand Kit
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Définissez l&apos;ADN de votre marque : l&apos;IA s&apos;appuie automatiquement sur ces informations
            pour personnaliser chaque publication et visuel.
          </p>
        </div>
        {savedMsg && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            {savedMsg}
          </div>
        )}
      </div>

      {/* AI Quick Auto-Fill */}
      <section className="rounded-2xl bg-gradient-to-r from-indigo-50 via-sky-50 to-white border border-indigo-200/80 p-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Wand2 className="w-4 h-4" />
          </div>
          <div className="flex-1 space-y-2.5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Pré-remplissage intelligent par IA
              </h2>
              <p className="text-xs text-slate-600">
                Décrivez votre activité en 2 phrases (ex. « Agence immobilière digitale à Casablanca
                spécialisée dans les appartements neufs pour jeunes cadres ») et laissez l&apos;IA structurer
                votre Brand Kit.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={aiBrief}
                onChange={(e) => setAiBrief(e.target.value)}
                placeholder="Décrivez votre entreprise, vos clients et ce qui vous rend unique..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-indigo-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={handleAiAutoFill}
                disabled={aiLoading || aiBrief.trim().length < 10}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                {aiLoading ? "Analyse IA..." : "Auto-remplir"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Brand Kit Form */}
        <form
          onSubmit={handleSaveBrand}
          className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6"
        >
          {/* Simple vs Pro Tabs */}
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setBrandTab("essential")}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  brandTab === "essential"
                    ? "bg-white text-indigo-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Essentiel (Rapide)
              </button>
              <button
                type="button"
                onClick={() => setBrandTab("advanced")}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  brandTab === "advanced"
                    ? "bg-white text-indigo-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Avancé (Stratégie & Charte)
              </button>
            </div>
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              {brandTab === "essential"
                ? "L'essentiel en 1 minute"
                : "Réglages experts marketing"}
            </span>
          </div>

          {brandTab === "essential" ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nom de l&apos;entreprise *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Secteur d&apos;activité *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description de l&apos;activité *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Public cible (qui sont vos clients ?) *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.targetAudience}
                  onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Ton de communication
                  </label>
                  <input
                    type="text"
                    value={form.toneOfVoice}
                    onChange={(e) => setForm({ ...form, toneOfVoice: e.target.value })}
                    placeholder="Ex. Professionnel, chaleureux, dynamique..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Style d&apos;adresse
                  </label>
                  <select
                    value={form.communicationStyle}
                    onChange={(e) => setForm({ ...form, communicationStyle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Vouvoiement">Vouvoiement (Vous)</option>
                    <option value="Tutoiement">Tutoiement (Tu)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Couleur principale de la marque
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.primaryColor}
                      onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                      className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={form.primaryColor}
                      onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Couleur secondaire
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.secondaryColor}
                      onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                      className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={form.secondaryColor}
                      onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Logo de la marque (affiché sur vos publicités)
                </label>
                <div className="flex items-center gap-3">
                  {form.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.logoUrl} alt="Logo" className="w-14 h-14 rounded-xl object-contain border border-slate-200 bg-white" />
                  ) : (
                    <span
                      className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold"
                      style={{ backgroundColor: form.primaryColor }}
                    >
                      {form.companyName.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                    <ImageUp className="w-4 h-4" />
                    {form.logoUrl ? "Changer le logo" : "Importer un logo"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        try {
                          const dataUrl = await resizeLogo(file);
                          setForm((f) => (f ? { ...f, logoUrl: dataUrl } : f));
                        } catch (err) {
                          alert(err instanceof Error ? err.message : "Logo non importé.");
                        }
                      }}
                    />
                  </label>
                  {form.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, logoUrl: "" })}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
                    >
                      <X className="w-3.5 h-3.5" /> Retirer
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">PNG, JPEG ou WebP. Pensez à enregistrer le profil.</p>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Slogan / Tagline
                  </label>
                  <input
                    type="text"
                    value={form.tagline}
                    onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Site web
                  </label>
                  <input
                    type="text"
                    value={form.websiteUrl}
                    onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Proposition de valeur unique (USP — ce qui vous distingue)
                </label>
                <textarea
                  rows={2}
                  value={form.usp}
                  onChange={(e) => setForm({ ...form, usp: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Problèmes / Besoins du public (Pain points)
                </label>
                <textarea
                  rows={2}
                  value={form.audiencePainPoints}
                  onChange={(e) => setForm({ ...form, audiencePainPoints: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mots-clés de marque (séparés par virgules)
                  </label>
                  <input
                    type="text"
                    value={form.brandKeywords}
                    onChange={(e) => setForm({ ...form, brandKeywords: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mots à éviter
                  </label>
                  <input
                    type="text"
                    value={form.forbiddenWords}
                    onChange={(e) => setForm({ ...form, forbiddenWords: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-indigo-600" />
                  Direction artistique / Style visuel
                </label>
                <input
                  type="text"
                  value={form.visualStyle}
                  onChange={(e) => setForm({ ...form, visualStyle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? "Enregistrement..." : "Enregistrer le Brand Kit"}
            </button>
          </div>
        </form>

        {/* Products & Services Catalog */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5 h-fit">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-indigo-600" />
              Produits & Services ({products.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sélectionnables directement dans le Studio IA pour créer des posts ciblés.
            </p>
          </div>

          <form onSubmit={handleAddProduct} className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-slate-800">Ajouter un produit / service</div>
            <input
              type="text"
              required
              placeholder="Nom du produit ou service *"
              value={newProd.name}
              onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Catégorie"
                value={newProd.category}
                onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs"
              />
              <input
                type="text"
                placeholder="Prix (ex. 290 MAD)"
                value={newProd.priceRange}
                onChange={(e) => setNewProd({ ...newProd, priceRange: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs"
              />
            </div>
            <textarea
              rows={2}
              required
              placeholder="Description courte *"
              value={newProd.description}
              onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="text"
              placeholder="Bénéfices clés (ex. Livraison 24h, 100% bio...)"
              value={newProd.keyBenefits}
              onChange={(e) => setNewProd({ ...newProd, keyBenefits: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs"
            />
            <button
              type="submit"
              disabled={addingProd}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {addingProd ? "Ajout..." : "Ajouter au catalogue"}
            </button>
          </form>

          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {products.map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-xl border border-slate-200 hover:border-indigo-200 transition-colors space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{p.name}</div>
                    <div className="text-[11px] text-indigo-600 font-medium">
                      {p.category} {p.priceRange ? `• ${p.priceRange}` : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Supprimer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{p.description}</p>
                {p.keyBenefits && (
                  <p className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                    ✓ {p.keyBenefits}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
