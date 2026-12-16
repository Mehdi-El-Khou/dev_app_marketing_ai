"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff, type LucideIcon } from "lucide-react";

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon: LucideIcon;
  error?: string;
  hint?: React.ReactNode;
}

/** Champ de formulaire stylisé avec icône, message d'erreur et aide. */
export function AuthField({ label, icon: Icon, error, hint, id, type, ...props }: FieldProps) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  const inputId = id || props.name;

  return (
    <div>
      <label htmlFor={inputId} className="block text-[13.5px] font-medium text-slate-700 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        <input
          id={inputId}
          type={isPassword && show ? "text" : type}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-xl border bg-white pl-10 ${
            isPassword ? "pr-11" : "pr-4"
          } py-3 text-[15px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:ring-4 ${
            error
              ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/10"
              : "border-slate-900/15 hover:border-slate-900/25 focus:border-slate-900 focus:ring-slate-900/5"
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700"
            aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          >
            {show ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
          </button>
        )}
      </div>
      {error ? (
        <p className="mt-1.5 text-[13px] text-rose-600 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5" /> {error}
        </p>
      ) : hint ? (
        <div className="mt-1.5">{hint}</div>
      ) : null}
    </div>
  );
}

export function FormAlert({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
    >
      <AlertCircle className="w-4.5 h-4.5 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

/** Évalue la robustesse d'un mot de passe (0 à 4). */
export function passwordStrength(pw: string) {
  const checks = {
    length: pw.length >= 8,
    letter: /[A-Za-z]/.test(pw),
    digit: /\d/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw) || pw.length >= 12,
  };
  const score = Object.values(checks).filter(Boolean).length;
  return { checks, score };
}

const STRENGTH_LABELS = ["Très faible", "Faible", "Moyen", "Bon", "Excellent"];
const STRENGTH_COLORS = ["bg-rose-500", "bg-rose-500", "bg-amber-500", "bg-emerald-500", "bg-emerald-600"];

export function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) {
    return (
      <p className="text-[12px] text-slate-500">8 caractères minimum, avec au moins une lettre et un chiffre.</p>
    );
  }
  const { score, checks } = passwordStrength(password);
  return (
    <div>
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors ${i < score ? STRENGTH_COLORS[score] : "bg-slate-200"}`}
          />
        ))}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
        <span className="font-semibold text-slate-700">{STRENGTH_LABELS[score]}</span>
        <span className={checks.length ? "text-emerald-600" : "text-slate-400"}>✓ 8 caractères</span>
        <span className={checks.letter ? "text-emerald-600" : "text-slate-400"}>✓ une lettre</span>
        <span className={checks.digit ? "text-emerald-600" : "text-slate-400"}>✓ un chiffre</span>
      </div>
    </div>
  );
}
