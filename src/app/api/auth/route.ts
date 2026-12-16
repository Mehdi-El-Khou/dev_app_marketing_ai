import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { clearSessionCookie, getCurrentUser, setSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientIp, resetRateLimit } from "@/lib/rate-limit";

const LoginSchema = z.object({
  mode: z.literal("login"),
  email: z.string().trim().toLowerCase().email("Adresse email invalide."),
  password: z.string().min(1, "Mot de passe requis.").max(128),
});

const RegisterSchema = z.object({
  mode: z.literal("register"),
  name: z
    .string()
    .trim()
    .min(2, "Le nom doit contenir au moins 2 caractères.")
    .max(80, "Nom trop long."),
  email: z.string().trim().toLowerCase().email("Adresse email invalide."),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
    .max(128, "Mot de passe trop long.")
    .regex(/[A-Za-z]/, "Le mot de passe doit contenir au moins une lettre.")
    .regex(/\d/, "Le mot de passe doit contenir au moins un chiffre."),
});

const AuthSchema = z.discriminatedUnion("mode", [LoginSchema, RegisterSchema]);

const LOGIN_LIMIT = 5; // tentatives
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function publicUser(user: { id: string; email: string; name: string }) {
  return { id: user.id, email: user.email, name: user.name };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user: publicUser(user) });
}

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = AuthSchema.safeParse(raw);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      return NextResponse.json(
        { error: first?.message || "Données invalides.", field: first?.path?.[0] },
        { status: 400 }
      );
    }
    const data = parsed.data;
    const ip = getClientIp(request);

    if (data.mode === "register") {
      const limit = checkRateLimit(`register:${ip}`, 10, 60 * 60 * 1000);
      if (!limit.allowed) {
        return NextResponse.json(
          { error: "Trop de créations de compte. Réessayez plus tard." },
          { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
        );
      }
      const existing = await prisma.user.findUnique({ where: { email: data.email } });
      if (existing) {
        return NextResponse.json(
          { error: "Un compte existe déjà avec cet email.", field: "email" },
          { status: 409 }
        );
      }
      const passwordHash = await bcrypt.hash(data.password, 12);
      const user = await prisma.user.create({
        data: { email: data.email, name: data.name, passwordHash },
      });
      await setSessionCookie(user.id);
      return NextResponse.json({ user: publicUser(user), isNew: true }, { status: 201 });
    }

    // Connexion — limitée par IP + email pour bloquer la force brute
    const key = `login:${ip}:${data.email}`;
    const limit = checkRateLimit(key, LOGIN_LIMIT, LOGIN_WINDOW_MS);
    if (!limit.allowed) {
      const minutes = Math.ceil(limit.retryAfterSec / 60);
      return NextResponse.json(
        { error: `Trop de tentatives. Réessayez dans ${minutes} minute(s).` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const user = await prisma.user.findUnique({ where: { email: data.email } });
    // Message identique que l'email existe ou non (évite l'énumération de comptes)
    const ok = user ? await bcrypt.compare(data.password, user.passwordHash) : false;
    if (!user || !ok) {
      return NextResponse.json({ error: "Email ou mot de passe incorrect." }, { status: 401 });
    }

    resetRateLimit(key);
    await setSessionCookie(user.id);
    return NextResponse.json({ user: publicUser(user) });
  } catch (err) {
    console.error("[API /auth POST]", err);
    return NextResponse.json({ error: "Erreur d'authentification." }, { status: 500 });
  }
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
