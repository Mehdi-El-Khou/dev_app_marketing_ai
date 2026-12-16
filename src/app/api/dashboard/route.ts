import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveBrand, handleAuthError } from "@/lib/auth";
import { checkPythonAiHealth, getPythonAi } from "@/lib/python-ai-client";

export async function GET() {
  try {
    const { user, brand } = await getActiveBrand();
    const [contents, campaigns, pyHealth, aiEngine] = await Promise.all([
      prisma.marketingContent.findMany({
        where: { brandId: brand.id },
        include: {
          campaign: { select: { id: true, name: true } },
          product: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.campaign.findMany({
        where: { brandId: brand.id },
        include: {
          contents: { select: { id: true, status: true, platform: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      checkPythonAiHealth(),
      getPythonAi<Record<string, unknown>>("/api/py/model-info"),
    ]);

    const statusCounts: Record<string, number> = {
      DRAFT: 0,
      REVIEW: 0,
      SCHEDULED: 0,
      PUBLISHED: 0,
    };
    const platformCounts: Record<string, number> = {};
    const typeCounts: Record<string, number> = {};
    let totalScore = 0;

    for (const c of contents) {
      statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
      platformCounts[c.platform] = (platformCounts[c.platform] || 0) + 1;
      typeCounts[c.contentType] = (typeCounts[c.contentType] || 0) + 1;
      totalScore += c.qualityScore || 85;
    }

    const now = new Date();
    const upcoming = contents
      .filter((c) => c.scheduledAt && new Date(c.scheduledAt) >= new Date(now.getTime() - 24 * 60 * 60 * 1000) && c.status !== "PUBLISHED")
      .sort((a, b) => new Date(a.scheduledAt!).getTime() - new Date(b.scheduledAt!).getTime())
      .slice(0, 6);

    const campaignProgress = campaigns.map((camp) => {
      const total = camp.contents.length;
      const done = camp.contents.filter((c) => c.status === "SCHEDULED" || c.status === "PUBLISHED").length;
      const published = camp.contents.filter((c) => c.status === "PUBLISHED").length;
      const target = Math.max(camp.targetPosts, total, 1);
      const progress = Math.min(100, Math.round((done / target) * 100));
      return {
        id: camp.id,
        name: camp.name,
        objective: camp.objective,
        status: camp.status,
        startDate: camp.startDate,
        endDate: camp.endDate,
        targetPosts: camp.targetPosts,
        totalContents: total,
        readyContents: done,
        publishedContents: published,
        progress,
      };
    });

    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email },
      brand: {
        id: brand.id,
        companyName: brand.companyName,
        industry: brand.industry,
        tagline: brand.tagline,
        primaryColor: brand.primaryColor,
        secondaryColor: brand.secondaryColor,
        productsCount: brand.products.length,
      },
      aiMode:
        pyHealth.mode === "gemini-live" || (!pyHealth.online && process.env.GEMINI_API_KEY?.trim())
          ? "gemini-live"
          : "smart-demo",
      aiEngine,
      pythonAi: pyHealth,
      stats: {
        totalContents: contents.length,
        scheduledCount: statusCounts.SCHEDULED,
        publishedCount: statusCounts.PUBLISHED,
        draftCount: statusCounts.DRAFT + statusCounts.REVIEW,
        avgQualityScore: contents.length ? Math.round(totalScore / contents.length) : 0,
        activeCampaigns: campaigns.filter((c) => c.status === "ACTIVE").length,
      },
      statusCounts,
      platformCounts,
      typeCounts,
      campaignProgress,
      upcoming,
      recentContents: contents.slice(0, 5),
    });
  } catch (err) {
    const authRes = handleAuthError(err);
    if (authRes) return authRes;
    console.error("[API /dashboard GET]", err);
    return NextResponse.json({ error: "Erreur lors du chargement du tableau de bord." }, { status: 500 });
  }
}
