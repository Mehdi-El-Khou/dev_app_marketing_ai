import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBrand, handleAuthError } from "@/lib/auth";
import { callPythonAi, PYTHON_OFFLINE_MESSAGE } from "@/lib/python-ai-client";

export async function GET() {
  try {
    const { user, brand } = await getActiveBrand();
    return NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name },
      brand,
    });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /brand GET]", err);
    return NextResponse.json({ error: "Impossible de charger le profil entreprise." }, { status: 500 });
  }
}

const DEMO_LEFTOVER_MARKERS = [
  "science botanique",
  "99% d'origine naturelle",
  "Peau stressée par la pollution",
  "atlasbotanica.example.com",
  "éclat, bio, rituel",
];

function cleanStaleDemoValue(val: string, isCosmeticsBrand: boolean): string {
  if (isCosmeticsBrand) return val;
  const lower = val.toLowerCase();
  if (DEMO_LEFTOVER_MARKERS.some((m) => lower.includes(m.toLowerCase()))) {
    return "";
  }
  return val;
}

const LOGO_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_LOGO_LENGTH = 400_000; // ~300 Ko d'image

/** Logo : data URL d'image uniquement (pas d'URL externe, pas de SVG pouvant contenir du script). */
function sanitizeLogo(value: unknown, current: string): string {
  if (value === undefined) return current;
  const v = String(value ?? "").trim();
  if (!v) return "";
  if (v.length > MAX_LOGO_LENGTH || !LOGO_RE.test(v)) return current;
  return v;
}

export async function PUT(request: Request) {
  try {
    const { brand } = await getActiveBrand();
    const data = await request.json();

    const nextCompany = String(data.companyName ?? brand.companyName).trim();
    const nextIndustry = String(data.industry ?? brand.industry).trim();
    const isCosmetics =
      /botan|cosm|beauté|beaute|skincare|argan/i.test(`${nextCompany} ${nextIndustry}`);

    const updated = await prisma.brandProfile.update({
      where: { id: brand.id },
      data: {
        companyName: nextCompany,
        industry: nextIndustry,
        tagline: cleanStaleDemoValue(String(data.tagline ?? brand.tagline).trim(), isCosmetics),
        description: cleanStaleDemoValue(
          String(data.description ?? brand.description).trim(),
          isCosmetics
        ),
        usp: cleanStaleDemoValue(String(data.usp ?? brand.usp).trim(), isCosmetics),
        targetAudience: String(data.targetAudience ?? brand.targetAudience).trim(),
        audiencePainPoints: cleanStaleDemoValue(
          String(data.audiencePainPoints ?? brand.audiencePainPoints).trim(),
          isCosmetics
        ),
        toneOfVoice: String(data.toneOfVoice ?? brand.toneOfVoice).trim(),
        communicationStyle: String(data.communicationStyle ?? brand.communicationStyle).trim(),
        brandKeywords: cleanStaleDemoValue(
          String(data.brandKeywords ?? brand.brandKeywords).trim(),
          isCosmetics
        ),
        forbiddenWords: String(data.forbiddenWords ?? brand.forbiddenWords).trim(),
        primaryColor: String(data.primaryColor ?? brand.primaryColor).trim(),
        secondaryColor: String(data.secondaryColor ?? brand.secondaryColor).trim(),
        visualStyle: String(data.visualStyle ?? brand.visualStyle).trim(),
        logoUrl: sanitizeLogo(data.logoUrl, brand.logoUrl),
        websiteUrl: cleanStaleDemoValue(
          String(data.websiteUrl ?? brand.websiteUrl).trim(),
          isCosmetics
        ),
      },
      include: { products: { orderBy: { createdAt: "desc" } } },
    });

    return NextResponse.json({ brand: updated });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /brand PUT]", err);
    return NextResponse.json({ error: "Erreur lors de la sauvegarde du profil." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const brief = String(body.brief || "").trim();
    if (brief.length < 10) {
      return NextResponse.json(
        { error: "Veuillez décrire votre entreprise en au moins une phrase." },
        { status: 400 }
      );
    }
    const pyRes = await callPythonAi<Record<string, unknown>>(
      "/api/py/autofill-brand",
      { brief },
      25000
    );
    if (!pyRes || !pyRes.profile) {
      return NextResponse.json(
        { error: PYTHON_OFFLINE_MESSAGE },
        { status: 503 }
      );
    }
    return NextResponse.json(pyRes);
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /brand POST autofill]", err);
    return NextResponse.json({ error: "Impossible de pré-remplir le profil." }, { status: 500 });
  }
}
