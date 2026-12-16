import Link from "next/link";
import { ArrowLeft, CalendarCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

const CHANNELS = [
  { name: "Instagram", color: "#E1306C" },
  { name: "Facebook", color: "#1877F2" },
  { name: "TikTok", color: "#111827" },
  { name: "LinkedIn", color: "#0A66C2" },
];

const RESULTS = [
  { channel: "Instagram", short: "IG", color: "#E1306C", format: "Post 4:5", hook: "L'été s'invite à table.", score: 89 },
  { channel: "TikTok", short: "TT", color: "#111827", format: "Vidéo 9:16", hook: "POV : la première bouchée de l'été", score: 84 },
  { channel: "LinkedIn", short: "in", color: "#0A66C2", format: "Post", hook: "Une nouvelle carte, pensée avec nos producteurs.", score: 86 },
];

/** Mise en page partagée des pages /login et /register. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[1fr_1.1fr] bg-[#FAF9F6]">
      {/* Formulaire */}
      <main className="flex flex-col">
        <div className="flex items-center justify-between px-6 sm:px-12 h-20">
          <BrandLogo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[14px] text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Retour au site
          </Link>
        </div>
        <div className="flex-1 flex items-center justify-center px-6 sm:px-12 pb-16">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
        <div className="px-6 sm:px-12 pb-6 text-[12.5px] text-slate-400">
          © {new Date().getFullYear()} MarketGen
        </div>
      </main>

      {/* Aperçu du produit */}
      <aside className="relative hidden lg:flex flex-col justify-center overflow-hidden m-3 rounded-[28px] bg-slate-900 px-14 lg:sticky lg:top-3 lg:h-[calc(100vh-1.5rem)]">
        <div className="pointer-events-none absolute -top-40 -right-40 w-[36rem] h-[36rem] rounded-full bg-indigo-500/15 blur-3xl" />

        <div className="relative mx-auto w-full max-w-[460px]">
          {/* Brief */}
          <div className="rounded-2xl bg-white p-5 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                Nouvelle campagne
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11.5px] font-medium text-slate-600">
                Français
              </span>
            </div>
            <p className="mt-3 text-[15px] leading-snug text-slate-900">
              Lancement de notre carte d&apos;été : −15 % sur tous les menus la première semaine.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {CHANNELS.map((c) => (
                <span
                  key={c.name}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-[12px] font-medium text-slate-700"
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.name}
                </span>
              ))}
            </div>
          </div>

          {/* Résultats */}
          <div className="mt-3 rounded-2xl bg-white/[0.06] p-2 ring-1 ring-white/10">
            {RESULTS.map((r) => (
              <div key={r.channel} className="flex items-center gap-3 rounded-xl px-3 py-2.5">
                <span
                  className="flex w-8 h-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white ring-1 ring-white/20"
                  style={{ backgroundColor: r.color }}
                >
                  {r.short}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13.5px] font-medium text-white">{r.hook}</div>
                  <div className="text-[11.5px] text-slate-400">
                    {r.channel} · {r.format}
                  </div>
                </div>
                <span className="rounded-md bg-emerald-400/15 px-2 py-0.5 text-[12px] font-semibold text-emerald-300">
                  {r.score}
                </span>
              </div>
            ))}
            <div className="mt-1 flex items-center gap-2 rounded-xl bg-white/[0.06] px-3 py-2.5 text-[12.5px] text-slate-300">
              <CalendarCheck className="w-4 h-4 text-indigo-300" />
              3 publications planifiées · à partir de jeudi 10:00
            </div>
          </div>

          <p className="mt-12 font-display text-[32px] leading-[1.12] text-white">
            Toute votre communication, dans un seul espace.
          </p>
          <p className="mt-3 text-[15px] text-slate-400">
            Rédaction, visuels, analyse et planification pour vos cinq canaux.
          </p>
        </div>
      </aside>
    </div>
  );
}
