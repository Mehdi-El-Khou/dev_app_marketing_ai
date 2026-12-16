"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  X,
  Building2,
  Sparkles,
  Eye,
  CalendarDays,
  BarChart3,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Compass,
} from "lucide-react";

interface QuickGuideModalProps {
  open: boolean;
  onClose: () => void;
}

const GUIDE_STEPS = [
  {
    step: 1,
    icon: Building2,
    color: "bg-teal-50 text-teal-600 border-teal-200",
    title: "Configurez votre Brand Kit (1 seule fois)",
    subtitle: "Apprenez à l'IA qui vous êtes pour des contenus 100% cohérents.",
    points: [
      "Utilisez « Auto-remplir par IA » en décrivant votre entreprise en 2 phrases.",
      "Définissez votre public cible, votre ton (Vouvoiement/Tutoiement) et vos 2 couleurs.",
      "Ajoutez vos produits ou services pour pouvoir les promouvoir précisément.",
    ],
    ctaLabel: "Ouvrir le Profil Entreprise",
    ctaHref: "/brand",
  },
  {
    step: 2,
    icon: Sparkles,
    color: "bg-indigo-50 text-indigo-600 border-indigo-200",
    title: "Créez vos contenus dans le Studio IA",
    subtitle: "Transformez une simple idée en campagne multi-plateformes.",
    points: [
      "Choisissez le type : Publication, Slogan, Description produit ou Script vidéo 30s.",
      "Cochez plusieurs plateformes (Instagram, LinkedIn, Facebook, TikTok) en même temps.",
      "Sélectionnez une méthode pro : AIDA (vendre), PAS (convaincre) ou Storytelling.",
    ],
    ctaLabel: "Accéder au Studio IA",
    ctaHref: "/studio",
  },
  {
    step: 3,
    icon: Eye,
    color: "bg-sky-50 text-sky-600 border-sky-200",
    title: "Affinez, prévisualisez et créez le visuel",
    subtitle: "Choisissez la meilleure variante avant toute publication.",
    points: [
      "Comparez jusqu'à 3 variantes (Éducatif, Émotionnel, Conversion) avec leur score /100.",
      "Perfectionnez le texte en 1 clic : « Hook + percutant », « Raccourcir », « Booster le CTA ».",
      "Basculez en mode « Aperçu » pour voir le rendu réel + régénérez le visuel au bon format.",
    ],
    ctaLabel: "Tester dans le Studio",
    ctaHref: "/studio",
  },
  {
    step: 4,
    icon: CalendarDays,
    color: "bg-amber-50 text-amber-600 border-amber-200",
    title: "Planifiez une campagne entière en 1 clic",
    subtitle: "Passez d'un post isolé à une vraie stratégie éditoriale.",
    points: [
      "Cliquez sur « Générer une Campagne IA » pour créer automatiquement 5 à 7 posts équilibrés.",
      "Cliquez sur n'importe quel post du calendrier pour modifier sa date ou son statut.",
      "Exportez tout votre planning au format CSV (Excel) en un clic.",
    ],
    ctaLabel: "Ouvrir le Calendrier",
    ctaHref: "/calendar",
  },
  {
    step: 5,
    icon: BarChart3,
    color: "bg-emerald-50 text-emerald-600 border-emerald-200",
    title: "Pilotez & modifiez au quotidien",
    subtitle: "Gardez une vue claire sur votre activité marketing.",
    points: [
      "Retrouvez tous vos contenus enregistrés dans la Bibliothèque (filtres, édition, copie 1 clic).",
      "Suivez la progression (%) de chaque campagne et l'équilibre de vos plateformes sur le Tableau de bord.",
      "Astuce : ajoutez votre clé gratuite GEMINI_API_KEY dans .env pour activer Google Gemini Live.",
    ],
    ctaLabel: "Voir le Tableau de bord",
    ctaHref: "/",
  },
];

export function QuickGuideModal({ open, onClose }: QuickGuideModalProps) {
  const [idx, setIdx] = useState(0);

  if (!open) return null;

  const current = GUIDE_STEPS[idx];
  const Icon = current.icon;
  const isLast = idx === GUIDE_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-indigo-600" />
            <span className="text-sm font-bold text-slate-900">
              Guide rapide MarketGen AI
            </span>
            <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
              Étape {current.step} / {GUIDE_STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
            aria-label="Fermer le guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper pills */}
        <div className="px-6 pt-4 flex items-center gap-1.5">
          {GUIDE_STEPS.map((s, i) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setIdx(i)}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                i === idx
                  ? "bg-indigo-600"
                  : i < idx
                  ? "bg-indigo-300"
                  : "bg-slate-200"
              }`}
              aria-label={`Aller à l'étape ${s.step}`}
            />
          ))}
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${current.color}`}
            >
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 leading-snug">
                {current.title}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">{current.subtitle}</p>
            </div>
          </div>

          <ul className="space-y-2.5 bg-slate-50 rounded-xl p-4 border border-slate-200/80">
            {current.points.map((pt, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between pt-2">
            <Link
              href={current.ctaHref}
              onClick={onClose}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              {current.ctaLabel} <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <div className="flex items-center gap-2">
              {idx > 0 && (
                <button
                  type="button"
                  onClick={() => setIdx(idx - 1)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Précédent
                </button>
              )}
              {isLast ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                >
                  C&apos;est compris, démarrer !
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIdx(idx + 1)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  Suivant
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
