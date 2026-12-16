import { NextResponse } from "next/server";
import { getActiveBrand, handleAuthError } from "@/lib/auth";
import { callPythonAi, PYTHON_OFFLINE_MESSAGE } from "@/lib/python-ai-client";

/**
 * Passerelle HTTP Next.js -> Microservice IA Python (ai_service/media_scraper.py)
 */
export async function POST(request: Request) {
  try {
    const { brand } = await getActiveBrand();
    const body = await request.json();

    const prompt = String(body.prompt || "").trim();
    if (!prompt) {
      return NextResponse.json(
        { error: "Veuillez fournir une description pour le visuel." },
        { status: 400 }
      );
    }

    const pyVisual = await callPythonAi<Record<string, unknown>>(
      "/api/py/visual",
      {
        prompt,
        companyName: brand.companyName,
        industry: brand.industry,
        visualRatio: String(body.visualRatio || "1:1"),
        styleVariant: Number(body.styleVariant ?? Math.floor(Math.random() * 4)),
      },
      45000
    );

    if (!pyVisual) {
      return NextResponse.json(
        { error: PYTHON_OFFLINE_MESSAGE },
        { status: 503 }
      );
    }

    return NextResponse.json(pyVisual);
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /ai/visual POST]", err);
    return NextResponse.json(
      { error: "Erreur lors de la recherche visuelle Python." },
      { status: 500 }
    );
  }
}
