"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Lock, Mail, ShieldCheck, User } from "lucide-react";
import {
  AuthField,
  FormAlert,
  PasswordStrengthMeter,
  passwordStrength,
} from "@/components/auth/AuthFields";

type FieldErrors = Partial<Record<"name" | "email" | "password" | "confirm", string>>;

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((errs) => ({ ...errs, [key]: undefined }));
  };

  const validate = (): FieldErrors => {
    const errs: FieldErrors = {};
    if (form.name.trim().length < 2) errs.name = "Indiquez votre nom (2 caractères minimum).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = "Adresse email invalide.";
    const { checks } = passwordStrength(form.password);
    if (!checks.length || !checks.letter || !checks.digit)
      errs.password = "8 caractères minimum, avec au moins une lettre et un chiffre.";
    if (form.confirm !== form.password) errs.confirm = "Les mots de passe ne correspondent pas.";
    return errs;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "register",
          name: form.name,
          email: form.email,
          password: form.password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.field && ["name", "email", "password"].includes(data.field)) {
          setErrors({ [data.field]: data.error });
        } else {
          setError(data.error || "Inscription impossible.");
        }
        setLoading(false);
        return;
      }
      // Nouvel utilisateur : on commence par le Brand Kit
      router.replace("/brand?welcome=1");
      router.refresh();
    } catch {
      setError("Erreur réseau. Vérifiez que la plateforme est bien lancée.");
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="font-display text-[38px] leading-tight text-slate-900">Créer un compte</h1>
      <p className="mt-2 text-[15px] text-slate-500">Gratuit, sans carte bancaire.</p>

      <form onSubmit={onSubmit} className="mt-9 space-y-4" noValidate>
        <FormAlert message={error} />
        <AuthField
          label="Nom"
          name="name"
          icon={User}
          autoComplete="name"
          placeholder="Ex. Salma Benjelloun"
          value={form.name}
          onChange={update("name")}
          error={errors.name}
        />
        <AuthField
          label="Adresse email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="vous@entreprise.com"
          value={form.email}
          onChange={update("email")}
          error={errors.email}
        />
        <AuthField
          label="Mot de passe"
          name="password"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder="••••••••"
          value={form.password}
          onChange={update("password")}
          error={errors.password}
          hint={<PasswordStrengthMeter password={form.password} />}
        />
        <AuthField
          label="Confirmation"
          name="confirm"
          type="password"
          icon={ShieldCheck}
          autoComplete="new-password"
          placeholder="••••••••"
          value={form.confirm}
          onChange={update("confirm")}
          error={errors.confirm}
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3.5 font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              Créer mon compte <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-10 text-center text-[14px] text-slate-500">
        Déjà un compte ?{" "}
        <Link href="/login" className="font-medium text-slate-900 underline underline-offset-4 decoration-slate-300 hover:decoration-slate-900">
          Se connecter
        </Link>
      </p>
    </>
  );
}
