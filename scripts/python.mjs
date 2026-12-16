// Lance l'interpréteur Python de l'environnement virtuel du service IA,
// quel que soit le système (Windows : .venv\Scripts\python.exe, macOS/Linux : .venv/bin/python).
// Usage : node scripts/python.mjs <arguments python…>   (exécuté dans le dossier ai_service)
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const AI_DIR = path.join(root, "ai_service");

export function venvPython() {
  const candidates =
    process.platform === "win32"
      ? [path.join(AI_DIR, ".venv", "Scripts", "python.exe")]
      : [path.join(AI_DIR, ".venv", "bin", "python3"), path.join(AI_DIR, ".venv", "bin", "python")];
  return candidates.find((p) => existsSync(p)) || null;
}

export function runPython(args, options = {}) {
  const py = venvPython();
  if (!py) {
    console.error(
      "\n[MarketGen] Environnement Python introuvable. Lancez d'abord : npm run ai:setup\n"
    );
    process.exit(1);
  }
  return spawn(py, args, {
    cwd: AI_DIR,
    stdio: "inherit",
    env: { ...process.env, PYTHONIOENCODING: "utf-8" },
    ...options,
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const child = runPython(process.argv.slice(2));
  child.on("exit", (code) => process.exit(code ?? 0));
}
