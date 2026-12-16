"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { AuthField, FormAlert } from "@/components/auth/AuthFields";

/** N'autorise que les redirections internes (évite les redirections ouvertes). */
function safeNext(next: string | null): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return "/dashboard";
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async (creds: { email: string; password: string }) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "login", ...creds }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Connexion impossible.");
        setLoading(false);
        return;
      }
      router.replace(safeNext(params.get("next")));
      router.refresh();
    } catch {
      setError("Erreur réseau. Vérifiez que la plateforme est bien lancée.");
      setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Veuillez saisir votre email et votre mot de passe.");
      return;
    }
    login({ email, password });
  };

  return (
    <>
      <h1 className="font-display text-[38px] leading-tight text-slate-900">Connexion</h1>
      <p className="mt-2 text-[15px] text-slate-500">Accédez à votre espace MarketGen.</p>

      {params.get("next") && (
        <div className="mt-6 rounded-xl border border-slate-900/10 bg-white px-4 py-3 text-sm text-slate-700">
          Connectez-vous pour continuer vers cette page.
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-9 space-y-5" noValidate>
        <FormAlert message={error} />
        <AuthField
          label="Adresse email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="vous@entreprise.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthField
          label="Mot de passe"
          name="password"
          type="password"
          icon={Lock}
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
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
              Se connecter <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-10 text-center text-[14px] text-slate-500">
        Pas encore de compte ?{" "}
        <Link href="/register" className="font-medium text-slate-900 underline underline-offset-4 decoration-slate-300 hover:decoration-slate-900">
          Créer un compte
        </Link>
      </p>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Loader2 className="w-6 h-6 animate-spin text-slate-400 mx-auto" />}>
      <LoginForm />
    </Suspense>
  );
}
