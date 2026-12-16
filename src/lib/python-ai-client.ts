import { getInternalServiceToken } from "./session";

const PYTHON_AI_URL = (
  process.env.PYTHON_AI_SERVICE_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

export interface PythonHealth {
  online: boolean;
  service?: string;
  mode?: "gemini-live" | "demo-local";
  models?: string[];
  primaryModel?: string;
}

export async function checkPythonAiHealth(): Promise<PythonHealth> {
  try {
    const res = await fetch(`${PYTHON_AI_URL}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return { online: false };
    const data = await res.json();
    return {
      online: true,
      service: data.service,
      mode: data.mode,
      models: data.models,
      primaryModel: data.primary_model,
    };
  } catch {
    return { online: false };
  }
}

async function internalHeaders(): Promise<Record<string, string>> {
  return {
    "Content-Type": "application/json",
    "X-Internal-Token": await getInternalServiceToken(),
  };
}

/** Appel POST authentifié vers le microservice Python. Retourne null si indisponible. */
export async function callPythonAi<T>(
  endpoint: string,
  payload: unknown,
  timeoutMs: number = 45000
): Promise<T | null> {
  try {
    const res = await fetch(`${PYTHON_AI_URL}${endpoint}`, {
      method: "POST",
      headers: await internalHeaders(),
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      console.warn(`[Python AI Bridge] ${endpoint} HTTP ${res.status}:`, txt.slice(0, 200));
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.warn(
      `[Python AI Bridge] ${endpoint} injoignable :`,
      (err as Error)?.message?.slice(0, 100)
    );
    return null;
  }
}

/** Appel GET authentifié vers le microservice Python. */
export async function getPythonAi<T>(endpoint: string, timeoutMs = 3000): Promise<T | null> {
  try {
    const res = await fetch(`${PYTHON_AI_URL}${endpoint}`, {
      headers: await internalHeaders(),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export const PYTHON_OFFLINE_MESSAGE =
  "Le service IA Python (port 8000) n'est pas joignable. Lancez `npm run dev:all` ou `npm run ai:dev`.";

/** Profil de marque envoyé au service IA : sans le logo (image lourde, inutile pour le texte). */
export function brandForAi<T extends { logoUrl?: string | null }>(brand: T): Omit<T, "logoUrl"> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { logoUrl, ...rest } = brand;
  return rest;
}
