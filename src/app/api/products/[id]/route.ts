import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBrand, handleAuthError } from "@/lib/auth";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { brand } = await getActiveBrand();
    await prisma.product.deleteMany({
      where: { id, brandId: brand.id },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /products/:id DELETE]", err);
    return NextResponse.json({ error: "Impossible de supprimer le produit." }, { status: 500 });
  }
}
