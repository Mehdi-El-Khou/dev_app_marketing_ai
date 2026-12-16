import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBrand, handleAuthError } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { brand } = await getActiveBrand();
    const data = await request.json();

    const existing = await prisma.campaign.findFirst({
      where: { id, brandId: brand.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Campagne introuvable." }, { status: 404 });
    }

    const campaign = await prisma.campaign.update({
      where: { id },
      data: {
        status: data.status !== undefined ? String(data.status) : existing.status,
        name: data.name !== undefined ? String(data.name) : existing.name,
        description: data.description !== undefined ? String(data.description) : existing.description,
      },
    });

    return NextResponse.json({ campaign });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /campaigns/:id PATCH]", err);
    return NextResponse.json({ error: "Erreur de mise à jour." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { brand } = await getActiveBrand();
    await prisma.campaign.deleteMany({
      where: { id, brandId: brand.id },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /campaigns/:id DELETE]", err);
    return NextResponse.json({ error: "Impossible de supprimer la campagne." }, { status: 500 });
  }
}
