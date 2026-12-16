import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBrand, handleAuthError } from "@/lib/auth";

export async function GET() {
  try {
    const { brand } = await getActiveBrand();
    const products = await prisma.product.findMany({
      where: { brandId: brand.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ products });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /products GET]", err);
    return NextResponse.json({ error: "Impossible de charger les produits." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { brand } = await getActiveBrand();
    const body = await request.json();
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();

    if (!name || !description) {
      return NextResponse.json(
        { error: "Le nom et la description du produit sont obligatoires." },
        { status: 400 }
      );
    }

    const product = await prisma.product.create({
      data: {
        brandId: brand.id,
        name,
        category: String(body.category || "Produit").trim(),
        description,
        keyBenefits: String(body.keyBenefits || "").trim(),
        priceRange: String(body.priceRange || "").trim(),
        ctaUrl: String(body.ctaUrl || "").trim(),
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /products POST]", err);
    return NextResponse.json({ error: "Erreur lors de la création du produit." }, { status: 500 });
  }
}
