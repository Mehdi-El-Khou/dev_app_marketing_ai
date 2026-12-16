import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

/**
 * Sert les visuels publicitaires générés par l'IA (ai_service/visual_engine.py -> storage/generated).
 * Seuls des noms de fichiers générés (32 caractères hexadécimaux) sont acceptés : aucune traversée de dossier possible.
 */
const SAFE_NAME = /^[0-9a-f]{32}\.(png|jpg)$/;
const GENERATED_DIR = path.join(process.cwd(), "storage", "generated");

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!SAFE_NAME.test(file)) {
    return NextResponse.json({ error: "Fichier introuvable." }, { status: 404 });
  }
  try {
    const data = await readFile(path.join(GENERATED_DIR, file));
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": file.endsWith(".png") ? "image/png" : "image/jpeg",
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Fichier introuvable." }, { status: 404 });
  }
}
