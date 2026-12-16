import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  createSessionToken,
  verifySessionToken,
} from "./session";

/** Erreur levée quand une ressource protégée est demandée sans session valide. */
export class UnauthorizedError extends Error {
  constructor() {
    super("Authentification requise");
    this.name = "UnauthorizedError";
  }
}

/** Réponse HTTP 401 standard. */
export function unauthorizedResponse() {
  return NextResponse.json(
    { error: "Session expirée ou invalide. Veuillez vous reconnecter." },
    { status: 401 }
  );
}

/** Si l'erreur est une erreur d'authentification, retourne la réponse 401 correspondante. */
export function handleAuthError(err: unknown) {
  return err instanceof UnauthorizedError ? unauthorizedResponse() : null;
}

export async function setSessionCookie(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, await createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/**
 * Retourne l'utilisateur connecté (cookie signé et non expiré), ou null.
 * IMPORTANT : plus aucune connexion automatique à un compte par défaut.
 */
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  return prisma.user.findUnique({ where: { id: userId } });
}

/** Comme getCurrentUser, mais lève UnauthorizedError si personne n'est connecté. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

/**
 * Retourne le profil de marque actif de l'utilisateur connecté (avec produits).
 * Un nouvel utilisateur reçoit un Brand Kit vierge à compléter (onboarding).
 */
export async function getActiveBrand() {
  const user = await requireUser();
  let brand = await prisma.brandProfile.findFirst({
    where: { userId: user.id },
    include: {
      products: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { createdAt: "asc" },
  });

  if (!brand) {
    brand = await prisma.brandProfile.create({
      data: {
        userId: user.id,
        companyName: user.name || "Mon Entreprise",
        industry: "",
        tagline: "",
        description: "",
        usp: "",
        targetAudience: "",
        audiencePainPoints: "",
        toneOfVoice: "Professionnel, clair et engageant",
        communicationStyle: "Vouvoiement",
        brandKeywords: "",
        forbiddenWords: "",
        primaryColor: "#4F46E5",
        secondaryColor: "#0EA5E9",
        visualStyle: "Moderne, professionnel et photoréaliste",
        websiteUrl: "",
      },
      include: {
        products: true,
      },
    });
  }

  return { user, brand };
}
