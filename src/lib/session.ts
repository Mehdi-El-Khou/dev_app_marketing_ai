/**
 * Gestion des jetons de session — compatible Edge (middleware) ET Node (routes API).
 * Utilise uniquement la Web Crypto API (crypto.subtle), disponible dans les deux runtimes.
 *
 * Format du jeton : `<userId>.<expiration_unix_ms>.<signature_hmac_sha256_hex>`
 * - signé avec AUTH_SECRET (HMAC-SHA256)
 * - expire automatiquement (SESSION_TTL_MS)
 * - comparaison de signature en temps constant
 */

export const SESSION_COOKIE = "marketgen_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

const DEV_FALLBACK_SECRET = "marketgen-ai-dev-secret-2026";

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    console.warn(
      "[Sécurité] AUTH_SECRET n'est pas défini : utilisez un secret fort en production."
    );
  }
  return DEV_FALLBACK_SECRET;
}

const encoder = new TextEncoder();

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createSessionToken(userId: string): Promise<string> {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `${userId}.${exp}`;
  const sig = await hmacHex(getAuthSecret(), payload);
  return `${payload}.${sig}`;
}

/** Retourne l'identifiant utilisateur si le jeton est valide et non expiré, sinon null. */
export async function verifySessionToken(token: string | undefined | null): Promise<string | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!userId || !Number.isFinite(exp) || exp < Date.now()) return null;
  const expected = await hmacHex(getAuthSecret(), `${userId}.${expStr}`);
  return constantTimeEqual(sig, expected) ? userId : null;
}

/**
 * Jeton interne partagé entre Next.js et le microservice Python.
 * Dérivé de AUTH_SECRET : aucun secret supplémentaire à configurer.
 * (Python calcule exactement la même valeur : HMAC-SHA256(AUTH_SECRET, "marketgen-ai-service")).
 */
export async function getInternalServiceToken(): Promise<string> {
  const explicit = process.env.AI_SERVICE_TOKEN?.trim();
  if (explicit) return explicit;
  return hmacHex(getAuthSecret(), "marketgen-ai-service");
}
