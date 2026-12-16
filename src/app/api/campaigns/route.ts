import { NextResponse } from "next/server";
import { serializeAdFields } from "@/lib/ad-content";
import { prisma } from "@/lib/prisma";
import { getActiveBrand, handleAuthError } from "@/lib/auth";
import { brandForAi, callPythonAi } from "@/lib/python-ai-client";
import { MarketingObjective, Platform } from "@/lib/types";

export async function GET() {
  try {
    const { brand } = await getActiveBrand();
    const campaigns = await prisma.campaign.findMany({
      where: { brandId: brand.id },
      include: {
        contents: {
          select: { id: true, status: true, platform: true, scheduledAt: true, title: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ campaigns });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /campaigns GET]", err);
    return NextResponse.json({ error: "Impossible de charger les campagnes." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { brand } = await getActiveBrand();
    const body = await request.json();

    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Le nom de la campagne est requis." }, { status: 400 });
    }

    const startDate = body.startDate ? new Date(body.startDate) : new Date();
    const endDate = body.endDate
      ? new Date(body.endDate)
      : new Date(startDate.getTime() + 14 * 24 * 60 * 60 * 1000);
    const targetPosts = Math.min(20, Math.max(1, Number(body.targetPosts || 5)));

    const campaign = await prisma.campaign.create({
      data: {
        brandId: brand.id,
        name,
        objective: String(body.objective || "LAUNCH"),
        description: String(body.description || "").trim(),
        status: String(body.status || "ACTIVE"),
        startDate,
        endDate,
        targetPosts,
      },
    });

    let generatedCount = 0;
    let provider: string | undefined;

    if (body.autoGeneratePlan) {
      const platforms: Platform[] =
        Array.isArray(body.platforms) && body.platforms.length > 0
          ? body.platforms
          : ["INSTAGRAM", "LINKEDIN", "FACEBOOK"];
      const product = body.productId
        ? brand.products.find((p) => p.id === body.productId) || null
        : null;

      const plan = await callPythonAi<{
        items: Array<Record<string, unknown>>;
        provider?: string;
      }>(
        "/api/py/campaign-plan",
        {
          brand: brandForAi(brand),
          product,
          campaignName: name,
          objective: (body.objective as MarketingObjective) || "LAUNCH",
          platforms,
          startDate: startDate.toISOString(),
          postsCount: Math.min(targetPosts, 7),
          creativeStyle: String(body.creativeStyle || "VIRAL_BOLD"),
        },
        90000
      );

      if (plan && Array.isArray(plan.items)) {
        provider = plan.provider;
        for (const item of plan.items) {
          const dayOffset = Number(item.dayOffset || 0);
          const plat = String(item.platform || "INSTAGRAM");
          const scheduledAt = new Date(startDate);
          scheduledAt.setDate(scheduledAt.getDate() + dayOffset);
          scheduledAt.setHours(plat === "LINKEDIN" ? 9 : 18, 0, 0, 0);

          await prisma.marketingContent.create({
            data: {
              brandId: brand.id,
              productId: product?.id || null,
              campaignId: campaign.id,
              title: String(item.title || name),
              contentType: String(item.contentType || "POST"),
              platform: plat,
              objective: String(item.objective || body.objective || "LAUNCH"),
              framework: String(item.framework || "AIDA"),
              angle: String(item.pillar || item.angle || "Campagne"),
              hook: String(item.hook || ""),
              body: String(item.body || ""),
              cta: String(item.cta || ""),
              hashtagsJson: JSON.stringify(
                item.hashtags || { broad: [], industry: [], niche: [] }
              ),
              keywordsJson: JSON.stringify(item.keywords || []),
              imagePrompt: String(item.imagePrompt || ""),
              imageUrl: String(item.imageUrl || ""),
              visualRatio: String(item.visualRatio || "1:1"),
              bestTimeTip: String(item.bestTimeTip || ""),
              qualityScore: Number(item.qualityScore || 90),
              adJson: serializeAdFields(item),
              status: "SCHEDULED",
              scheduledAt,
            },
          });
          generatedCount++;
        }
      }
    }

    const fullCampaign = await prisma.campaign.findUnique({
      where: { id: campaign.id },
      include: {
        contents: {
          select: { id: true, status: true, platform: true, scheduledAt: true, title: true },
        },
      },
    });

    return NextResponse.json(
      { campaign: fullCampaign, generatedCount, provider },
      { status: 201 }
    );
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /campaigns POST]", err);
    return NextResponse.json({ error: "Erreur lors de la création de la campagne." }, { status: 500 });
  }
}
