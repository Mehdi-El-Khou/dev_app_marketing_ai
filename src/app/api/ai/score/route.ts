import { NextResponse } from "next/server";
import { getActiveBrand, handleAuthError } from "@/lib/auth";
import { callPythonAi, PYTHON_OFFLINE_MESSAGE } from "@/lib/python-ai-client";

/**
 * Recalcule le score de qualité (NLP explicable + RandomForest) d'un contenu
 * modifié manuellement par l'utilisateur.
 */
export async function POST(request: Request) {
  try {
    const { brand } = await getActiveBrand();
    const body = await request.json();

    const pyRes = await callPythonAi<Record<string, unknown>>(
      "/api/py/score",
      {
        companyName: brand.companyName,
        platform: String(body.platform || "INSTAGRAM"),
        hook: String(body.hook || ""),
        body: String(body.body || ""),
        cta: String(body.cta || ""),
        hashtags: body.hashtags || {},
      },
      10000
    );

    if (!pyRes) {
      return NextResponse.json({ error: PYTHON_OFFLINE_MESSAGE }, { status: 503 });
    }
    return NextResponse.json(pyRes);
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /ai/score POST]", err);
    return NextResponse.json({ error: "Erreur lors du calcul du score." }, { status: 500 });
  }
}
