/**
 * Brouillon du Studio IA conservé dans l'onglet (sessionStorage) : le brief, les réglages et les
 * publications générées survivent à un changement de page. Effacé à la déconnexion.
 */
export const STUDIO_DRAFT_KEY = "marketgen:studio-draft:v1";

export function readStudioDraft<T>(): T | null {
  try {
    const raw = window.sessionStorage.getItem(STUDIO_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeStudioDraft(draft: unknown): void {
  try {
    window.sessionStorage.setItem(STUDIO_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // stockage plein ou indisponible : on ignore, le Studio reste utilisable
  }
}

export function clearStudioDraft(): void {
  try {
    window.sessionStorage.removeItem(STUDIO_DRAFT_KEY);
  } catch {
    // ignore
  }
}
