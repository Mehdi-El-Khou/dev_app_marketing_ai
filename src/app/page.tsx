import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  Check,
  Clapperboard,
  Heart,
  Hotel,
  ImageIcon,
  MessageCircle,
  Music2,
  Send,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { BrandLogo } from "@/components/BrandLogo";

export const dynamic = "force-dynamic";

const CHANNELS = ["Instagram", "Facebook", "TikTok", "LinkedIn", "Site web"];
const LANGUAGES = ["Français", "English", "العربية", "Darija"];

const OUTCOMES = [
  {
    title: "Une campagne en quelques minutes",
    text: "Décrivez votre offre une fois. Recevez des publications prêtes pour chaque réseau, avec visuel, texte et appel à l'action.",
  },
  {
    title: "Le ton de votre marque, partout",
    text: "Votre identité, votre cible et vos produits sont mémorisés. Chaque contenu vous ressemble, sans tout réexpliquer.",
  },
  {
    title: "Un avis clair avant de publier",
    text: "Chaque publication reçoit une note sur 100 et des recommandations concrètes pour gagner en impact.",
  },
];

const EXTRAS = [
  { icon: Clapperboard, title: "Scripts vidéo", text: "Reels et TikTok découpés scène par scène, voix off comprise." },
  { icon: ImageIcon, title: "Affiches & visuels", text: "Formats 4:5, 9:16 et 16:9 aux couleurs de votre marque." },
  { icon: ShoppingBag, title: "Fiches produits", text: "Titres, bénéfices et descriptions prêts pour votre boutique." },
  { icon: CalendarDays, title: "Calendrier éditorial", text: "Planifiez vos publications et exportez votre planning." },
];

const STEPS = [
  { n: "1", title: "Présentez votre marque", text: "Quelques lignes suffisent : nous complétons votre fiche marque avec vous." },
  { n: "2", title: "Décrivez votre offre", text: "Une promotion, un lancement, un événement. Choisissez vos réseaux et votre style." },
  { n: "3", title: "Choisissez, ajustez, publiez", text: "Comparez les variantes, retouchez en un clic et planifiez." },
];

const AUDIENCES = [
  { icon: Store, title: "Commerces & restaurants", text: "Promotions, nouveautés, événements du week-end." },
  { icon: Hotel, title: "Hôtels & tourisme", text: "Offres de séjour, saisons, expériences à vivre." },
  { icon: ShoppingBag, title: "E-commerce", text: "Lancements produits, soldes, fiches boutique." },
  { icon: Users, title: "Agences & indépendants", text: "Plusieurs marques, un seul espace de production." },
];

const FAQ = [
  {
    q: "Dois-je avoir une expérience en marketing ?",
    a: "Non. Vous décrivez votre offre avec vos mots. MarketGen applique les méthodes éprouvées du copywriting et les codes propres à chaque réseau.",
  },
  {
    q: "Puis-je modifier les contenus proposés ?",
    a: "Oui, tout est modifiable. Vous pouvez aussi demander une version plus courte, plus émotionnelle ou un appel à l'action plus fort en un clic.",
  },
  {
    q: "Dans quelles langues puis-je créer mes publicités ?",
    a: "En français, en anglais, en arabe et en darija, pour parler à chacun de vos publics dans sa langue.",
  },
  {
    q: "Mes données sont-elles protégées ?",
    a: "Votre espace est privé. Les mots de passe sont chiffrés, les sessions expirent automatiquement et vos contenus ne sont jamais partagés.",
  },
];

/* ------------------------------------------------------------------ Visuels */

function InstagramPreview() {
  return (
    <div className="w-[300px] rounded-2xl bg-white shadow-[0_30px_60px_-20px_rgba(15,23,42,0.35)] ring-1 ring-slate-900/5 overflow-hidden">
      <div className="flex items-center gap-2.5 px-3.5 py-3">
        <span className="w-8 h-8 rounded-full bg-emerald-900 text-[10px] font-bold text-amber-200 flex items-center justify-center">
          RA
        </span>
        <div className="leading-tight">
          <div className="text-[13px] font-semibold text-slate-900">riad.amane</div>
          <div className="text-[11px] text-slate-500">Sponsorisé</div>
        </div>
      </div>
      <div className="relative aspect-[4/5] bg-emerald-950 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(251,191,36,0.55),transparent_45%),radial-gradient(circle_at_10%_90%,rgba(16,185,129,0.35),transparent_50%)]" />
        <div className="absolute -right-10 top-10 w-44 h-60 rounded-t-full border-[10px] border-amber-200/25" />
        <div className="absolute -right-2 top-20 w-28 h-44 rounded-t-full bg-amber-100/10" />
        <span className="absolute left-5 top-5 rounded-full bg-amber-300 px-3 py-1 text-[11px] font-bold text-emerald-950">
          −20 % ce week-end
        </span>
        <div className="absolute left-5 right-5 bottom-6">
          <div className="font-display text-[30px] leading-[1.02] text-amber-50">
            Votre week-end
            <br />
            commence ici.
          </div>
          <div className="mt-2 text-[12px] text-emerald-100/80">Petit-déjeuner et piscine inclus</div>
        </div>
      </div>
      <div className="flex items-center justify-between bg-emerald-50 px-3.5 py-2.5 text-[12px] font-semibold text-emerald-900">
        Réserver maintenant <ArrowRight className="w-3.5 h-3.5" />
      </div>
      <div className="flex items-center gap-3.5 px-3.5 pt-3 text-slate-800">
        <Heart className="w-5 h-5" />
        <MessageCircle className="w-5 h-5" />
        <Send className="w-5 h-5" />
        <Bookmark className="w-5 h-5 ml-auto" />
      </div>
      <p className="px-3.5 pt-2 pb-4 text-[12.5px] leading-snug text-slate-700">
        <span className="font-semibold text-slate-900">riad.amane</span> Deux nuits au calme de la médina,
        sans regarder l&apos;heure…
      </p>
    </div>
  );
}

function TikTokPreview() {
  return (
    <div className="w-[176px] aspect-[9/16] rounded-[26px] bg-slate-950 p-1.5 shadow-[0_30px_60px_-20px_rgba(15,23,42,0.5)]">
      <div className="relative h-full w-full overflow-hidden rounded-[21px] bg-gradient-to-b from-orange-300 via-rose-400 to-indigo-900">
        <div className="absolute inset-x-0 top-1/4 mx-auto w-24 h-24 rounded-full bg-amber-100/40 blur-xl" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute left-3 right-9 bottom-4 text-white">
          <div className="text-[11px] font-semibold">@cafe.nomade</div>
          <p className="mt-1 text-[11px] leading-snug">Le latte qui fait lever tôt 🧡 #cafe #casablanca</p>
          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-white/80">
            <Music2 className="w-3 h-3" /> son original
          </div>
        </div>
        <div className="absolute right-2 bottom-6 flex flex-col items-center gap-3 text-white">
          <Heart className="w-5 h-5 fill-white" />
          <MessageCircle className="w-5 h-5" />
          <Send className="w-5 h-5" />
        </div>
        <div className="absolute left-3 top-4 rounded-md bg-white px-2 py-1 text-[11px] font-extrabold text-slate-900">
          POV : ton premier café
        </div>
      </div>
    </div>
  );
}

function ScoreChip() {
  return (
    <div className="rounded-2xl bg-white px-4 py-3 shadow-[0_20px_40px_-15px_rgba(15,23,42,0.3)] ring-1 ring-slate-900/5">
      <div className="flex items-center gap-3">
        <div className="relative w-11 h-11">
          <svg viewBox="0 0 36 36" className="w-11 h-11 -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="#E2E8F0" strokeWidth="3.5" />
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              stroke="#059669"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={`${0.88 * 97.4} 97.4`}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[13px] font-bold text-slate-900">
            88
          </span>
        </div>
        <div className="leading-tight">
          <div className="text-[13px] font-semibold text-slate-900">Prêt à publier</div>
          <div className="text-[11.5px] text-slate-500">Accroche forte · CTA clair</div>
        </div>
      </div>
    </div>
  );
}

function BrandKitMock() {
  const rows = [
    ["Secteur", "Hôtellerie · Riad"],
    ["Cible", "Couples 28–45 ans, citadins"],
    ["Ton", "Chaleureux, premium"],
    ["Promesse", "Le calme de la médina, à 10 min du centre"],
  ];
  return (
    <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/5 shadow-[0_24px_48px_-24px_rgba(15,23,42,0.25)]">
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-xl bg-emerald-900 text-amber-200 text-sm font-bold flex items-center justify-center">
          RA
        </span>
        <div>
          <div className="font-semibold text-slate-900">Riad Amane</div>
          <div className="text-[12.5px] text-slate-500">Fiche marque</div>
        </div>
        <span className="ml-auto rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          Complète
        </span>
      </div>
      <dl className="mt-5 divide-y divide-slate-100 text-[13.5px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex gap-4 py-2.5">
            <dt className="w-24 shrink-0 text-slate-500">{k}</dt>
            <dd className="text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex items-center gap-2">
        <span className="text-[12.5px] text-slate-500 w-24">Couleurs</span>
        {["#064E3B", "#FCD34D", "#FFFBEB", "#0F172A"].map((c) => (
          <span key={c} className="w-7 h-7 rounded-lg ring-1 ring-slate-900/10" style={{ backgroundColor: c }} />
        ))}
      </div>
    </div>
  );
}

function StudioMock() {
  const variants = [
    { tag: "Instagram", hook: "Deux nuits. Zéro notification.", score: 88 },
    { tag: "Facebook", hook: "Le week-end que vous repoussez depuis des mois.", score: 84 },
    { tag: "LinkedIn", hook: "Votre meilleure idée viendra loin de votre bureau.", score: 86 },
  ];
  return (
    <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/5 shadow-[0_24px_48px_-24px_rgba(15,23,42,0.25)]">
      <div className="rounded-xl bg-slate-50 px-4 py-3 text-[13px] text-slate-600">
        <span className="font-semibold text-slate-900">Votre brief :</span> −20 % sur les séjours ce week-end,
        petit-déjeuner et piscine inclus.
      </div>
      <div className="mt-4 space-y-2.5">
        {variants.map((v) => (
          <div key={v.tag} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
            <span className="w-20 shrink-0 text-[11.5px] font-semibold text-slate-500">{v.tag}</span>
            <span className="flex-1 text-[13.5px] font-medium text-slate-900">{v.hook}</span>
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[12px] font-bold text-emerald-700">
              {v.score}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewMock() {
  const criteria = [
    ["Accroche", 92],
    ["Clarté", 86],
    ["Appel à l'action", 78],
    ["Cohérence de marque", 95],
  ] as const;
  return (
    <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/5 shadow-[0_24px_48px_-24px_rgba(15,23,42,0.25)]">
      <div className="flex items-baseline justify-between">
        <div className="font-semibold text-slate-900">Analyse de la publication</div>
        <div className="text-2xl font-bold text-slate-900">
          86<span className="text-sm font-medium text-slate-400">/100</span>
        </div>
      </div>
      <div className="mt-5 space-y-3">
        {criteria.map(([label, value]) => (
          <div key={label}>
            <div className="flex justify-between text-[12.5px]">
              <span className="text-slate-600">{label}</span>
              <span className="font-semibold text-slate-800">{value}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-100">
              <div className="h-1.5 rounded-full bg-slate-900" style={{ width: `${value}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
        <span className="font-semibold">Conseil :</span> ajoutez une date limite à votre appel à l&apos;action
        pour créer l&apos;urgence.
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- Page */

export default async function LandingPage() {
  let isLoggedIn = false;
  try {
    isLoggedIn = Boolean(await getCurrentUser());
  } catch {
    isLoggedIn = false;
  }
  const primaryHref = isLoggedIn ? "/dashboard" : "/register";

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F6] text-slate-900">
      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-slate-900/[0.06] bg-[#FAF9F6]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <BrandLogo />
          <nav className="hidden md:flex items-center gap-8 text-[14px] text-slate-600">
            <a href="#produit" className="hover:text-slate-900 transition-colors">Produit</a>
            <a href="#methode" className="hover:text-slate-900 transition-colors">Méthode</a>
            <a href="#clients" className="hover:text-slate-900 transition-colors">Pour qui</a>
            <a href="#faq" className="hover:text-slate-900 transition-colors">Questions</a>
          </nav>
          <div className="flex items-center gap-1.5">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-[14px] font-medium text-white hover:bg-slate-800 transition-colors"
              >
                Mon espace <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-flex rounded-full px-4 py-2 text-[14px] font-medium text-slate-700 hover:bg-slate-900/5 transition-colors"
                >
                  Connexion
                </Link>
                <Link
                  href="/register"
                  className="rounded-full bg-slate-900 px-4 py-2 text-[14px] font-medium text-white hover:bg-slate-800 transition-colors"
                >
                  <span className="sm:hidden">Commencer</span>
                  <span className="hidden sm:inline">Essayer gratuitement</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="overflow-hidden">
        <div className="max-w-6xl mx-auto px-5 pt-16 pb-20 lg:pt-24 lg:pb-28 grid lg:grid-cols-[1.05fr_1fr] gap-14 items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-slate-900/10 bg-white px-3 py-1 text-[13px] text-slate-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Le studio de contenu des marques qui avancent
            </p>
            <h1 className="mt-6 font-display text-[44px] sm:text-[56px] lg:text-[64px] leading-[1.02] text-slate-900">
              Des publicités qui vous ressemblent.{" "}
              <span className="italic text-indigo-700">Prêtes à publier.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-slate-600">
              MarketGen rédige, illustre et planifie vos campagnes pour Instagram, Facebook, TikTok, LinkedIn
              et votre site, dans le ton de votre marque et avec vos vraies offres.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row gap-3">
              <Link
                href={primaryHref}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 px-7 py-3.5 font-medium text-white hover:bg-slate-800 transition-colors"
              >
                {isLoggedIn ? "Accéder à mon espace" : "Créer ma première campagne"}
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!isLoggedIn && (
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-full border border-slate-900/15 bg-white px-7 py-3.5 font-medium text-slate-800 hover:border-slate-900/30 transition-colors"
                >
                  Se connecter
                </Link>
              )}
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-slate-500">
              {["Sans carte bancaire", "Prise en main en 5 minutes", "4 langues dont la darija"].map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" /> {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto hidden sm:block h-[540px] w-full max-w-[530px]">
            <div className="absolute inset-x-6 top-10 bottom-6 rounded-[40px] bg-[#EFEBE3]" />
            <div className="absolute left-0 top-0 lp-float">
              <InstagramPreview />
            </div>
            <div className="absolute right-0 top-28 lp-float [animation-delay:1.2s]">
              <TikTokPreview />
            </div>
            <div className="absolute right-0 bottom-4">
              <ScoreChip />
            </div>
          </div>
        </div>
      </section>

      {/* Canaux et langues */}
      <section className="border-y border-slate-900/[0.06] bg-white">
        <div className="max-w-6xl mx-auto px-5 py-7 flex flex-col md:flex-row md:items-center gap-5 md:gap-10 text-[14px]">
          <span className="text-slate-500 shrink-0">Une campagne, tous vos canaux</span>
          <div className="flex flex-wrap gap-x-8 gap-y-2 font-semibold text-slate-800">
            {CHANNELS.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
          <div className="md:ml-auto flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <span key={l} className="rounded-full bg-slate-100 px-3 py-1 text-[13px] text-slate-600">
                {l}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Bénéfices */}
      <section className="py-24">
        <div className="max-w-6xl mx-auto px-5">
          <h2 className="max-w-2xl font-display text-[36px] sm:text-[44px] leading-[1.08]">
            Moins de temps à rédiger. Plus de temps pour votre activité.
          </h2>
          <div className="mt-14 grid md:grid-cols-3 gap-10">
            {OUTCOMES.map((o, i) => (
              <div key={o.title} className="border-t border-slate-900/10 pt-6">
                <div className="text-[13px] font-semibold text-indigo-700">0{i + 1}</div>
                <h3 className="mt-3 text-[19px] font-semibold text-slate-900">{o.title}</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-slate-600">{o.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Produit */}
      <section id="produit" className="scroll-mt-16 bg-white py-24">
        <div className="max-w-6xl mx-auto px-5 space-y-24">
          {[
            {
              kicker: "Fiche marque",
              title: "Votre marque, définie une seule fois.",
              text: "Secteur, clientèle, ton, promesse et couleurs : MarketGen les retient et les applique à chaque contenu. Fini les textes génériques qui pourraient appartenir à n'importe qui.",
              points: ["Pré-remplie à partir d'une simple description", "Catalogue produits intégré", "Plusieurs marques par compte"],
              visual: <BrandKitMock />,
            },
            {
              kicker: "Studio de création",
              title: "Un brief, une publication par réseau.",
              text: "Une même offre ne se raconte pas de la même façon sur TikTok et sur LinkedIn. Chaque version respecte le format, la longueur et les codes de sa plateforme.",
              points: ["Jusqu'à 3 variantes par réseau", "Posts, slogans, fiches produits, scripts vidéo", "Styles : premium, direct, viral, institutionnel"],
              visual: <StudioMock />,
            },
            {
              kicker: "Analyse avant publication",
              title: "Sachez ce qui fonctionne avant de publier.",
              text: "Chaque publication est notée sur 100 selon l'accroche, la clarté, l'appel à l'action et la cohérence avec votre marque, avec des conseils concrets pour l'améliorer.",
              points: ["Estimation du potentiel d'engagement", "Améliorations en un clic", "Basée sur l'analyse de vraies publicités"],
              visual: <ReviewMock />,
            },
          ].map((row, i) => (
            <div key={row.kicker} className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
              <div className={i % 2 === 1 ? "lg:order-2" : ""}>
                <div className="text-[13px] font-semibold uppercase tracking-[0.12em] text-indigo-700">{row.kicker}</div>
                <h3 className="mt-3 font-display text-[32px] sm:text-[38px] leading-[1.1] text-slate-900">{row.title}</h3>
                <p className="mt-4 text-[16.5px] leading-relaxed text-slate-600">{row.text}</p>
                <ul className="mt-6 space-y-2.5">
                  {row.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-[15px] text-slate-700">
                      <Check className="mt-0.5 w-4 h-4 shrink-0 text-emerald-600" /> {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={`rounded-[28px] bg-[#F3F0E9] p-6 sm:p-10 ${i % 2 === 1 ? "lg:order-1" : ""}`}>
                {row.visual}
              </div>
            </div>
          ))}

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {EXTRAS.map((e) => {
              const Icon = e.icon;
              return (
                <div key={e.title} className="rounded-2xl border border-slate-900/[0.08] p-6">
                  <Icon className="w-5 h-5 text-slate-900" />
                  <h4 className="mt-4 font-semibold text-slate-900">{e.title}</h4>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-slate-600">{e.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Méthode */}
      <section id="methode" className="scroll-mt-16 py-24">
        <div className="max-w-6xl mx-auto px-5">
          <div className="max-w-2xl">
            <div className="text-[13px] font-semibold uppercase tracking-[0.12em] text-indigo-700">Méthode</div>
            <h2 className="mt-3 font-display text-[36px] sm:text-[44px] leading-[1.08]">
              De l&apos;idée à la publication, en trois étapes.
            </h2>
          </div>
          <ol className="mt-14 grid md:grid-cols-3 gap-6">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-3xl bg-white p-8 ring-1 ring-slate-900/[0.06]">
                <span className="flex w-10 h-10 items-center justify-center rounded-full bg-slate-900 font-semibold text-white">
                  {s.n}
                </span>
                <h3 className="mt-6 text-[19px] font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pour qui */}
      <section id="clients" className="scroll-mt-16 bg-white py-24">
        <div className="max-w-6xl mx-auto px-5 grid lg:grid-cols-[1fr_1.4fr] gap-14 items-start">
          <div>
            <div className="text-[13px] font-semibold uppercase tracking-[0.12em] text-indigo-700">Pour qui</div>
            <h2 className="mt-3 font-display text-[36px] sm:text-[44px] leading-[1.08]">
              Pensé pour les équipes qui n&apos;ont pas de temps à perdre.
            </h2>
            <p className="mt-5 text-[16.5px] leading-relaxed text-slate-600">
              Que vous gériez seul la communication de votre établissement ou plusieurs marques pour vos clients,
              MarketGen s&apos;adapte à votre secteur et à votre rythme.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {AUDIENCES.map((a) => {
              const Icon = a.icon;
              return (
                <div key={a.title} className="rounded-2xl bg-[#FAF9F6] p-6 ring-1 ring-slate-900/[0.06]">
                  <span className="flex w-10 h-10 items-center justify-center rounded-xl bg-white ring-1 ring-slate-900/[0.08]">
                    <Icon className="w-5 h-5 text-slate-800" />
                  </span>
                  <h3 className="mt-4 font-semibold text-slate-900">{a.title}</h3>
                  <p className="mt-1 text-[14.5px] text-slate-600">{a.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-16 py-24">
        <div className="max-w-3xl mx-auto px-5">
          <h2 className="font-display text-[36px] sm:text-[44px] leading-[1.08] text-center">Questions fréquentes</h2>
          <div className="mt-12 divide-y divide-slate-900/10 border-y border-slate-900/10">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[17px] font-medium text-slate-900">
                  {f.q}
                  <span className="ml-6 text-2xl font-light leading-none text-slate-400 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 pr-10 text-[15.5px] leading-relaxed text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Appel final */}
      <section className="px-5 pb-24">
        <div className="max-w-6xl mx-auto rounded-[32px] bg-slate-900 px-8 py-16 sm:px-16 text-center">
          <h2 className="font-display text-[36px] sm:text-[48px] leading-[1.05] text-white">
            Votre prochaine campagne commence aujourd&apos;hui.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[17px] text-slate-300">
            Créez votre compte et publiez votre premier contenu en quelques minutes.
          </p>
          <Link
            href={primaryHref}
            className="mt-9 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-medium text-slate-900 hover:bg-slate-100 transition-colors"
          >
            {isLoggedIn ? "Accéder à mon espace" : "Commencer gratuitement"}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Pied de page */}
      <footer className="border-t border-slate-900/[0.06] bg-white">
        <div className="max-w-6xl mx-auto px-5 py-12 grid gap-10 sm:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <BrandLogo size="sm" />
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-slate-500">
              Le studio de contenu marketing pour créer, améliorer et planifier vos campagnes.
            </p>
          </div>
          <div className="text-[14px]">
            <div className="font-semibold text-slate-900">Produit</div>
            <ul className="mt-3 space-y-2 text-slate-500">
              <li><a href="#produit" className="hover:text-slate-900">Fonctionnalités</a></li>
              <li><a href="#methode" className="hover:text-slate-900">Méthode</a></li>
              <li><a href="#faq" className="hover:text-slate-900">Questions fréquentes</a></li>
            </ul>
          </div>
          <div className="text-[14px]">
            <div className="font-semibold text-slate-900">Compte</div>
            <ul className="mt-3 space-y-2 text-slate-500">
              <li><Link href="/login" className="hover:text-slate-900">Connexion</Link></li>
              <li><Link href="/register" className="hover:text-slate-900">Créer un compte</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-900/[0.06]">
          <div className="max-w-6xl mx-auto px-5 py-5 text-[13px] text-slate-400">
            © {new Date().getFullYear()} MarketGen. Tous droits réservés.
          </div>
        </div>
      </footer>
    </div>
  );
}
