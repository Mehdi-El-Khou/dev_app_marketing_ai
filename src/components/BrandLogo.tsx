import Link from "next/link";

/** Monogramme MarketGen : un « M » construit comme une courbe de croissance. */
export function BrandMark({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <span
      className={`${className} inline-flex items-center justify-center rounded-[10px] bg-slate-900 text-white shrink-0`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="w-[58%] h-[58%]" fill="none">
        <path
          d="M4 18V7.5l5.2 6.2L14 8l6 10"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="6" r="2" fill="#818CF8" />
      </svg>
    </span>
  );
}

export function BrandLogo({
  href = "/",
  tone = "dark",
  size = "md",
}: {
  href?: string;
  tone?: "dark" | "light";
  size?: "sm" | "md";
}) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="MarketGen — accueil">
      <BrandMark className={size === "sm" ? "w-8 h-8" : "w-9 h-9"} />
      <span
        className={`font-semibold tracking-tight ${size === "sm" ? "text-[15px]" : "text-[17px]"} ${
          tone === "light" ? "text-white" : "text-slate-900"
        }`}
      >
        MarketGen
      </span>
    </Link>
  );
}
