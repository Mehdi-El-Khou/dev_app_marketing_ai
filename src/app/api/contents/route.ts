import { NextResponse } from "next/server";
import { serializeAdFields } from "@/lib/ad-content";
import { prisma } from "@/lib/prisma";
import { getActiveBrand, handleAuthError } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const { brand } = await getActiveBrand();
    const { searchParams } = new URL(request.url);
    const platform = searchParams.get("platform");
    const status = searchParams.get("status");
    const contentType = searchParams.get("contentType");
    const campaignId = searchParams.get("campaignId");
    const q = searchParams.get("q")?.trim();

    const where: Record<string, unknown> = { brandId: brand.id };
    if (platform && platform !== "ALL") where.platform = platform;
    if (status && status !== "ALL") where.status = status;
    if (contentType && contentType !== "ALL") where.contentType = contentType;
    if (campaignId && campaignId !== "ALL") where.campaignId = campaignId;
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { hook: { contains: q } },
        { body: { contains: q } },
      ];
    }

    const contents = await prisma.marketingContent.findMany({
      where,
      include: {
        product: { select: { id: true, name: true } },
        campaign: { select: { id: true, name: true } },
      },
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ contents });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /contents GET]", err);
    return NextResponse.json({ error: "Impossible de charger les contenus." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { brand } = await getActiveBrand();
    const data = await request.json();

    const hashtagsJson =
      typeof data.hashtags === "string"
        ? data.hashtags
        : JSON.stringify(data.hashtags || { broad: [], industry: [], niche: [] });

    const keywordsJson =
      typeof data.keywords === "string"
        ? data.keywords
        : JSON.stringify(data.keywords || []);

    const scheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : null;
    const status = data.status || (scheduledAt ? "SCHEDULED" : "DRAFT");

    const content = await prisma.marketingContent.create({
      data: {
        brandId: brand.id,
        productId: data.productId || null,
        campaignId: data.campaignId || null,
        title: String(data.title || "Contenu Marketing").trim(),
        contentType: String(data.contentType || "POST"),
        platform: String(data.platform || "INSTAGRAM"),
        objective: String(data.objective || "ENGAGEMENT"),
        framework: String(data.framework || "AIDA"),
        angle: String(data.angle || "Standard"),
        hook: String(data.hook || ""),
        body: String(data.body || ""),
        cta: String(data.cta || ""),
        hashtagsJson,
        keywordsJson,
        imagePrompt: String(data.imagePrompt || ""),
        imageUrl: String(data.imageUrl || ""),
        visualRatio: String(data.visualRatio || "1:1"),
        bestTimeTip: String(data.bestTimeTip || ""),
        qualityScore: Number(data.qualityScore || 88),
        adJson: typeof data.adJson === "string" ? data.adJson.slice(0, 60000) : serializeAdFields(data),
        status,
        scheduledAt,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
      },
      include: {
        product: { select: { id: true, name: true } },
        campaign: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ content }, { status: 201 });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /contents POST]", err);
    return NextResponse.json({ error: "Erreur lors de la sauvegarde du contenu." }, { status: 500 });
  }
}
