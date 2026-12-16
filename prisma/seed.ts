import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SEED_PHOTOS = [
  "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=800&h=1000&q=85",
  "https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=1200&h=675&q=85",
  "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=720&h=1280&q=85",
  "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=900&h=900&q=85",
  "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=1200&h=675&q=85",
];

async function main() {
  const existingUser = await prisma.user.findUnique({
    where: { email: "demo@marketgen.ai" },
  });

  if (existingUser) {
    console.log("Base déjà initialisée (compte demo@marketgen.ai existant).");
    return;
  }

  const passwordHash = await bcrypt.hash("demo1234", 10);

  const user = await prisma.user.create({
    data: {
      email: "demo@marketgen.ai",
      name: "Youssef Benali",
      passwordHash,
    },
  });

  const brand = await prisma.brandProfile.create({
    data: {
      userId: user.id,
      companyName: "Atlas Botanica",
      industry: "Cosmétiques Naturels & Bien-être",
      tagline: "La science botanique au service de votre éclat naturel",
      description:
        "Marque marocaine de soins naturels éco-responsables formulés à base d'huile d'argan bio, de pépins de figue de barbarie et d'actifs botaniques certifiés.",
      usp: "99% d'ingrédients d'origine naturelle, pressés à froid au Maroc, traçabilité totale et flacons recyclables.",
      targetAudience: "Femmes et hommes actifs (25–45 ans) recherchant une routine skincare efficace, clean et transparente.",
      audiencePainPoints:
        "Peau fatiguée par le stress urbain, manque de transparence sur les compositions, routines trop complexes.",
      toneOfVoice: "Élégant, chaleureux, expert et rassurant",
      communicationStyle: "Vouvoiement",
      brandKeywords: "éclat naturel, bio, rituel, argan, pureté, skincare clean",
      forbiddenWords: "miracle, pas cher, chimique",
      primaryColor: "#0F766E",
      secondaryColor: "#D97706",
      visualStyle: "Éditorial lumineux, textures naturelles, minimaliste haut de gamme",
      websiteUrl: "https://atlasbotanica.example.com",
    },
  });

  const [serum, creme, coffret] = await Promise.all([
    prisma.product.create({
      data: {
        brandId: brand.id,
        name: "Sérum Éclat Figue de Barbarie",
        category: "Soin Visage",
        description: "Élixir concentré anti-âge et illuminateur à l'huile pure de pépins de figue de barbarie bio.",
        keyBenefits: "Éclat immédiat dès 7 jours, hydratation 24h, texture sèche non grasse, certifié bio",
        priceRange: "390 MAD",
        ctaUrl: "https://atlasbotanica.example.com/serum-eclat",
      },
    }),
    prisma.product.create({
      data: {
        brandId: brand.id,
        name: "Crème Hydratation Solaire SPF30",
        category: "Protection & Jour",
        description: "Soin de jour léger enrichi en argan bio et filtres minéraux sans traces blanches.",
        keyBenefits: "Protection UV quotidienne, fini velouté invisible, convient aux peaux sensibles",
        priceRange: "260 MAD",
        ctaUrl: "https://atlasbotanica.example.com/creme-spf30",
      },
    }),
    prisma.product.create({
      data: {
        brandId: brand.id,
        name: "Coffret Rituel Renaissance",
        category: "Coffret Cadeau",
        description: "Le duo signature sérum + brume florale à la rose de Dadès dans un écrin éco-conçu.",
        keyBenefits: "Routine complète en 2 minutes, -15% en coffret, idée cadeau premium",
        priceRange: "540 MAD",
        ctaUrl: "https://atlasbotanica.example.com/coffret-renaissance",
      },
    }),
  ]);

  const now = new Date();
  const addDays = (days: number, hour = 11) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d;
  };

  const launchCampaign = await prisma.campaign.create({
    data: {
      brandId: brand.id,
      name: "Lancement Sérum Éclat Hiver",
      objective: "LAUNCH",
      description: "Campagne multi-plateformes pour présenter le Sérum Figue de Barbarie et générer les premières commandes.",
      status: "ACTIVE",
      startDate: addDays(-3),
      endDate: addDays(14),
      targetPosts: 6,
    },
  });

  const brandCampaign = await prisma.campaign.create({
    data: {
      brandId: brand.id,
      name: "Éducation Skincare Clean",
      objective: "EDUCATION",
      description: "Série éducative LinkedIn & Instagram autour de la transparence cosmétique et du savoir-faire botanique.",
      status: "ACTIVE",
      startDate: addDays(-1),
      endDate: addDays(20),
      targetPosts: 5,
    },
  });

  const seedPosts = [
    {
      productId: serum.id,
      campaignId: launchCampaign.id,
      title: "Lancement Sérum Éclat — Carrousel Instagram",
      contentType: "POST",
      platform: "INSTAGRAM",
      objective: "LAUNCH",
      framework: "AIDA",
      angle: "Conversion & Impact Direct",
      hook: "✨ 3 gouttes le soir. Un teint lumineux au réveil.",
      body: "Découvrez notre Sérum Éclat à la Figue de Barbarie bio : 99% d'actifs naturels pressés à froid, sans texture grasse.\n\n• Hydratation intense pendant 24h\n• Peau plus lisse et lumineuse dès 7 jours\n• Fabriqué avec soin et traçabilité complète au Maroc\n\nVotre peau mérite une routine simple, pure et vraiment efficace.",
      cta: "👉 Cliquez sur le lien en bio pour profiter de l'offre de lancement (-15% cette semaine).",
      hashtagsJson: JSON.stringify({
        broad: ["#SkincareNaturel", "#BeauteBio"],
        industry: ["#CleanBeauty", "#RoutineVisage", "#CosmetiqueMaroc"],
        niche: ["#AtlasBotanica", "#FigueDeBarbarie", "#SerumEclat"],
      }),
      keywordsJson: JSON.stringify(["sérum éclat", "figue de barbarie", "soin visage bio", "Atlas Botanica"]),
      imagePrompt: "Flacon en verre ambré minimaliste de sérum botanique posé sur une pierre travertin baignée de lumière dorée matinale, feuilles naturelles, esthétique éditoriale luxe.",
      visualRatio: "4:5",
      bestTimeTip: "Mercredi ou Vendredi entre 12h00 et 14h00",
      qualityScore: 95,
      status: "PUBLISHED",
      scheduledAt: addDays(-2, 12),
      publishedAt: addDays(-2, 12),
    },
    {
      productId: serum.id,
      campaignId: brandCampaign.id,
      title: "Transparence cosmétique — Post Expert LinkedIn",
      contentType: "POST",
      platform: "LINKEDIN",
      objective: "EDUCATION",
      framework: "PAS",
      angle: "Éducatif & Valeur",
      hook: "Pourquoi 7 consommateurs sur 10 ne comprennent toujours pas l'étiquette de leur soin visage ?",
      body: "Les listes INCI à rallonge créent de la confusion et de la méfiance.\n\nChez Atlas Botanica, nous avons fait un choix radical dès le premier jour :\n\n1. Des formules courtes (99% d'origine naturelle).\n2. Une traçabilité complète de nos coopératives partenaires jusqu'au flacon.\n3. Zéro promesse irréaliste : uniquement des actifs botaniques concentrés et prouvés.\n\nLa vraie modernité en cosmétique, c'est la clarté.",
      cta: "En tant que consommateur ou professionnel, quel est le premier critère que vous vérifiez sur un produit ? Partagez-le en commentaire.",
      hashtagsJson: JSON.stringify({
        broad: ["#Innovation"],
        industry: ["#CosmetiqueNaturelle", "#MadeInMorocco"],
        niche: ["#AtlasBotanica", "#CleanBeauty"],
      }),
      keywordsJson: JSON.stringify(["transparence cosmétique", "clean beauty", "traçabilité", "Atlas Botanica"]),
      imagePrompt: "Ambiance laboratoire botanique moderne et épuré, ingrédients naturels pressés à froid, lumière naturelle douce.",
      visualRatio: "16:9",
      bestTimeTip: "Mardi à Jeudi entre 08h30 et 10h00",
      qualityScore: 93,
      status: "SCHEDULED",
      scheduledAt: addDays(1, 9),
      publishedAt: null,
    },
    {
      productId: coffret.id,
      campaignId: launchCampaign.id,
      title: "Script Reels — Routine 2 minutes chrono",
      contentType: "VIDEO_SCRIPT",
      platform: "TIKTOK",
      objective: "ENGAGEMENT",
      framework: "HOOK_VALUE_CTA",
      angle: "Émotionnel & Storytelling",
      hook: "[0-3s • HOOK] « Vous n'avez pas 20 minutes le matin pour votre peau ? Voici le rituel en 2 étapes. »",
      body: "[3-10s • ÉTAPE 1] Vaporisation de la Brume à la Rose de Dadès sur peau propre — plan ralenti lumineux.\n\n[10-22s • ÉTAPE 2] 3 gouttes du Sérum Éclat Figue de Barbarie chauffées dans les mains. Texte écran : « Texture sèche • Absorption instantanée ».\n\n[22-30s • RÉSULTAT] Plan lumineux naturel : peau hydratée, lumineuse et protégée pour toute la journée.",
      cta: "[30-35s • CTA] « Enregistrez ce rituel et commentez 'COFFRET' pour recevoir le lien avec -15% ! »",
      hashtagsJson: JSON.stringify({
        broad: ["#SkincareRoutine", "#ReelsBeaute"],
        industry: ["#RoutineMatin", "#SoinsNaturels"],
        niche: ["#AtlasBotanica", "#CoffretRenaissance"],
      }),
      keywordsJson: JSON.stringify(["script reels", "routine rapide", "coffret skincare"]),
      imagePrompt: "Portrait lumineux skincare naturel, geste doux d'application de sérum doré, format vertical dynamique 9:16.",
      visualRatio: "9:16",
      bestTimeTip: "Jeudi ou Dimanche entre 19h00 et 21h00",
      qualityScore: 91,
      status: "SCHEDULED",
      scheduledAt: addDays(3, 19),
      publishedAt: null,
    },
    {
      productId: creme.id,
      campaignId: brandCampaign.id,
      title: "Mythe SPF en hiver — Post Communauté Facebook",
      contentType: "POST",
      platform: "FACEBOOK",
      objective: "ENGAGEMENT",
      framework: "STORYTELLING",
      angle: "Éducatif & Valeur",
      hook: "☀️ Même quand le ciel est voilé, 80% des rayons UV atteignent votre peau...",
      body: "On pense souvent que la protection solaire est réservée à l'été. Pourtant, les UVA responsables du vieillissement cutané sont présents toute l'année !\n\nC'est pour cela que notre Crème Hydratation Solaire SPF30 a été pensée comme un vrai soin de jour : ultra-légère, enrichie à l'argan bio et 100% sans traces blanches.\n\nUn seul geste le matin pour hydrater et protéger votre éclat.",
      cta: "Et vous, appliquez-vous un SPF toute l'année ou seulement en été ? Dites-nous en commentaire 👇",
      hashtagsJson: JSON.stringify({
        broad: ["#ConseilBeaute"],
        industry: ["#ProtectionSolaire", "#SoinVisage"],
        niche: ["#AtlasBotanica", "#SPF30Naturel"],
      }),
      keywordsJson: JSON.stringify(["crème SPF30", "protection UV", "argan bio"]),
      imagePrompt: "Crème solaire naturelle minimaliste sur fond sable chaud et ombre de palmier douce, lumière naturelle.",
      visualRatio: "1:1",
      bestTimeTip: "Samedi entre 13h00 et 15h30",
      qualityScore: 89,
      status: "REVIEW",
      scheduledAt: addDays(5, 14),
      publishedAt: null,
    },
    {
      productId: coffret.id,
      campaignId: launchCampaign.id,
      title: "Fiche Produit — Coffret Rituel Renaissance",
      contentType: "PRODUCT_DESCRIPTION",
      platform: "WEB",
      objective: "CONVERSION",
      framework: "AIDA",
      angle: "Conversion & Impact Direct",
      hook: "Offrez le meilleur de la nature marocaine dans un rituel complet en 2 minutes.",
      body: "Le Coffret Rituel Renaissance réunit nos deux essentiels iconiques — le Sérum Éclat Figue de Barbarie et la Brume Florale à la Rose de Dadès — pour réveiller l'éclat des peaux stressées.\n\n• Routine simple matin & soir\n• 99% d'ingrédients d'origine naturelle certifiés bio\n• Écrin cadeau éco-conçu prêt à offrir\n• Avantage coffret : -15% par rapport aux produits séparés",
      cta: "Commandez votre Coffret Rituel Renaissance (540 MAD) — livraison offerte dès 500 MAD.",
      hashtagsJson: JSON.stringify({
        broad: ["#CoffretCadeau"],
        industry: ["#CosmetiqueBio", "#SkincareMaroc"],
        niche: ["#AtlasBotanica", "#RituelRenaissance"],
      }),
      keywordsJson: JSON.stringify(["coffret cadeau bio", "rituel visage", "rose de dadès", "figue de barbarie"]),
      imagePrompt: "Coffret cadeau cosmétique éco-luxe vert émeraude et or posé sur lin naturel, mise en scène e-commerce studio.",
      visualRatio: "16:9",
      bestTimeTip: "Mise en ligne fiche e-commerce + bannière d'accueil",
      qualityScore: 92,
      status: "DRAFT",
      scheduledAt: addDays(7, 10),
      publishedAt: null,
    },
  ];

  for (let i = 0; i < seedPosts.length; i++) {
    const p = seedPosts[i];
    await prisma.marketingContent.create({
      data: {
        brandId: brand.id,
        ...p,
        imageUrl: SEED_PHOTOS[i % SEED_PHOTOS.length],
      },
    });
  }

  console.log("Seed MarketGen AI terminé avec succès !");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
