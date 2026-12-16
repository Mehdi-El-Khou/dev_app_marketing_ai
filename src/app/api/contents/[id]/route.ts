import { NextResponse } from "next/server";
import { parseAdJson, serializeAdFields } from "@/lib/ad-content";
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

    const existing = await prisma.marketingContent.findFirst({
      where: { id, brandId: brand.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Contenu introuvable." }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (data.title !== undefined) updateData.title = String(data.title);
    if (data.hook !== undefined) updateData.hook = String(data.hook);
    if (data.body !== undefined) updateData.body = String(data.body);
    if (data.cta !== undefined) updateData.cta = String(data.cta);
    if (data.platform !== undefined) updateData.platform = String(data.platform);
    if (data.contentType !== undefined) updateData.contentType = String(data.contentType);
    if (data.campaignId !== undefined) updateData.campaignId = data.campaignId || null;
    if (data.imagePrompt !== undefined) updateData.imagePrompt = String(data.imagePrompt);
    if (data.imageUrl !== undefined) updateData.imageUrl = String(data.imageUrl);
    if (data.ad && typeof data.ad === "object") {
      // Fusion avec les éléments publicitaires déjà enregistrés (badge, titre du visuel, bouton…)
      updateData.adJson = serializeAdFields({ ...parseAdJson(existing.adJson), ...data.ad });
    }
    if (data.hashtags !== undefined) {
      updateData.hashtagsJson =
        typeof data.hashtags === "string" ? data.hashtags : JSON.stringify(data.hashtags);
    }
    if (data.status !== undefined) {
      updateData.status = String(data.status);
      if (data.status === "PUBLISHED" && !existing.publishedAt) {
        updateData.publishedAt = new Date();
      }
    }
    if (data.scheduledAt !== undefined) {
      updateData.scheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : null;
      if (data.scheduledAt && existing.status === "DRAFT" && !data.status) {
        updateData.status = "SCHEDULED";
      }
    }

    const content = await prisma.marketingContent.update({
      where: { id },
      data: updateData,
      include: {
        product: { select: { id: true, name: true } },
        campaign: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ content });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /contents/:id PATCH]", err);
    return NextResponse.json({ error: "Erreur lors de la mise à jour." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { brand } = await getActiveBrand();
    await prisma.marketingContent.deleteMany({
      where: { id, brandId: brand.id },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /contents/:id DELETE]", err);
    return NextResponse.json({ error: "Impossible de supprimer ce contenu." }, { status: 500 });
  }
}
