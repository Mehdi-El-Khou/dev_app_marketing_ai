import { NextResponse } from "next/server";
import { getActiveBrand, handleAuthError } from "@/lib/auth";
import { brandForAi, callPythonAi, PYTHON_OFFLINE_MESSAGE } from "@/lib/python-ai-client";
import { ContentType, Platform } from "@/lib/types";

/**
 * Passerelle Next.js -> Microservice IA Python : affinage d'un contenu.
 * La réponse contient le texte réécrit ET le score de qualité recalculé.
 */
export async function POST(request: Request) {
  try {
    const { brand } = await getActiveBrand();
    const body = await request.json();

    const pyRes = await callPythonAi<Record<string, unknown>>(
      "/api/py/refine",
      {
        brand: brandForAi(brand),
        platform: (body.platform as Platform) || "INSTAGRAM",
        contentType: (body.contentType as ContentType) || "POST",
        hook: String(body.hook || ""),
        body: String(body.body || ""),
        cta: String(body.cta || ""),
        hashtags: body.hashtags || {},
        action: body.action || "STRONGER_HOOK",
        language: String(body.language || "Français"),
        posterHeadline: String(body.posterHeadline || ""),
        posterSubline: String(body.posterSubline || ""),
        adHeadline: String(body.adHeadline || ""),
        onScreenText: String(body.onScreenText || ""),
      },
      30000
    );

    if (!pyRes) {
      return NextResponse.json({ error: PYTHON_OFFLINE_MESSAGE }, { status: 503 });
    }

    return NextResponse.json(pyRes);
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /ai/refine POST]", err);
    return NextResponse.json(
      { error: "Erreur lors de l'affinage du contenu." },
      { status: 500 }
    );
  }
}
