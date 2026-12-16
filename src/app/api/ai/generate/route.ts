import { NextResponse } from "next/server";
import { getActiveBrand, handleAuthError } from "@/lib/auth";
import { brandForAi, callPythonAi, PYTHON_OFFLINE_MESSAGE } from "@/lib/python-ai-client";
import {
  ContentType,
  CopywritingFramework,
  CreativeStyle,
  MarketingObjective,
  Platform,
} from "@/lib/types";

/**
 * Passerelle HTTP Next.js -> Microservice IA Python (ai_service/main.py)
 */
export async function POST(request: Request) {
  try {
    const { brand } = await getActiveBrand();
    const body = await request.json();

    const topic = String(body.topic || "").trim();
    if (!topic) {
      return NextResponse.json(
        { error: "Veuillez saisir un sujet, une offre ou un brief marketing." },
        { status: 400 }
      );
    }

    const platforms: Platform[] =
      Array.isArray(body.platforms) && body.platforms.length > 0
        ? body.platforms
        : ["INSTAGRAM"];

    const product = body.productId
      ? brand.products.find((p) => p.id === body.productId) || null
      : null;

    const pyResult = await callPythonAi<Record<string, unknown>>(
      "/api/py/generate",
      {
        brand: brandForAi(brand),
        product,
        topic,
        platforms,
        contentType: (body.contentType as ContentType) || "POST",
        objective: (body.objective as MarketingObjective) || "ENGAGEMENT",
        framework: (body.framework as CopywritingFramework) || "AIDA",
        creativeStyle: (body.creativeStyle as CreativeStyle) || "VIRAL_BOLD",
        variantCount: Number(body.variantCount || (platforms.length > 1 ? 2 : 3)),
        language: ["Français", "English", "العربية", "Darija"].includes(String(body.language))
          ? String(body.language)
          : "Français",
      },
      120000
    );

    if (!pyResult) {
      return NextResponse.json(
        { error: PYTHON_OFFLINE_MESSAGE },
        { status: 503 }
      );
    }

    return NextResponse.json(pyResult);
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /ai/generate POST]", err);
    return NextResponse.json(
      { error: "Erreur lors de la génération IA Python." },
      { status: 500 }
    );
  }
}
