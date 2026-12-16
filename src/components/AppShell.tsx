"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Sparkles,
  Library,
  CalendarDays,
  Menu,
  X,
  LogOut,
  Loader2,
  Cpu,
  CheckCircle2,
  Compass,
} from "lucide-react";
import { BrandMark } from "@/components/BrandLogo";
import { clearStudioDraft } from "@/lib/studioDraft";
import { QuickGuideModal } from "./QuickGuideModal";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/studio", label: "Studio IA", icon: Sparkles, badge: "IA" },
  { href: "/brand", label: "Profil Entreprise", icon: Building2 },
  { href: "/library", label: "Bibliothèque", icon: Library },
  { href: "/calendar", label: "Calendrier & Campagnes", icon: CalendarDays },
];

interface UserInfo {
  id: string;
  name: string;
  email: string;
}

interface BrandSummary {
  companyName: string;
  industry: string;
  primaryColor: string;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [brand, setBrand] = useState<BrandSummary | null>(null);
  const [aiMode, setAiMode] = useState<"gemini-live" | "smart-demo">("smart-demo");
  const [pythonOnline, setPythonOnline] = useState(false);

  const router = useRouter();
  const [guideOpen, setGuideOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadContext = async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(pathname)}`;
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setBrand(data.brand);
        setAiMode(data.aiMode);
        setPythonOnline(Boolean(data.pythonAi?.online));
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadContext();
  }, [pathname]);

  useEffect(() => {
    try {
      const seen = localStorage.getItem("marketgen_guide_seen");
      if (!seen) {
        setGuideOpen(true);
        localStorage.setItem("marketgen_guide_seen", "1");
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    clearStudioDraft();
    try {
      await fetch("/api/auth", { method: "DELETE" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-68 shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Logo */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <BrandMark />
            <div>
              <div className="font-bold text-slate-900 tracking-tight leading-none text-[15px]">
                MarketGen <span className="text-indigo-600">AI</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Studio Marketing Pro</div>
            </div>
          </Link>
          <button
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            onClick={() => setMobileOpen(false)}
            aria-label="Fermer le menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Brand Card */}
        <div className="px-4 pt-4">
          <Link
            href="/brand"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-indigo-300 transition-colors"
          >
            <div
              className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center text-white font-bold text-sm shadow-xs"
              style={{ backgroundColor: brand?.primaryColor || "#4F46E5" }}
            >
              {(brand?.companyName || "M").slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {brand?.companyName || "Chargement..."}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {brand?.industry || "Brand Kit actif"}
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-indigo-50 text-indigo-700 shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-[18px] h-[18px] ${
                      active ? "text-indigo-600" : "text-slate-400"
                    }`}
                  />
                  {item.label}
                </span>
                {item.badge && (
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-indigo-600 text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Status & User */}
        <div className="p-4 border-t border-slate-100 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setGuideOpen(true);
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 text-indigo-700 text-xs font-semibold transition-colors"
          >
            <Compass className="w-4 h-4" />
            Guide rapide (5 étapes)
          </button>

          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs border ${
              !pythonOnline
                ? "bg-rose-50 border-rose-200 text-rose-800"
                : aiMode === "gemini-live"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-amber-50 border-amber-200 text-amber-800"
            }`}
          >
            {pythonOnline && aiMode === "gemini-live" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <Cpu
                className={`w-4 h-4 shrink-0 ${pythonOnline ? "text-amber-600" : "text-rose-600"}`}
              />
            )}
            <div className="min-w-0">
              <div className="font-semibold leading-tight">
                {!pythonOnline
                  ? "Service IA hors ligne"
                  : aiMode === "gemini-live"
                  ? "Gemini + RAG + ML actifs"
                  : "Mode démo local actif"}
              </div>
              <div className="text-[10px] opacity-80 truncate">
                {!pythonOnline
                  ? "Lancez npm run dev:all"
                  : aiMode === "gemini-live"
                  ? "Python FastAPI • scikit-learn"
                  : "RAG + ML • ajoutez GEMINI_API_KEY"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-2 py-2 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 to-sky-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {(user?.name || "?")
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-800 truncate">
                {user?.name || "Chargement..."}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{user?.email || ""}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Se déconnecter"
              aria-label="Se déconnecter"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
            >
              {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile topbar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Ouvrir le menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-slate-900 text-sm">
            MarketGen <span className="text-indigo-600">AI</span>
          </span>
          <Link
            href="/studio"
            className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
          >
            + Créer
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Quick Interactive Guide Modal */}
      <QuickGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

    </div>
  );
}
