// Lance en une seule commande le service IA Python (port 8000) et l'application Next.js (port 3000).
// Usage : npm run dev:all        (développement, rechargement automatique)
//         npm run start:all      (production : nécessite `npm run build` au préalable)
import { spawn } from "node:child_process";
import path from "node:path";
import { AI_DIR, runPython } from "./python.mjs";

const prod = process.argv.includes("--prod");
const port = process.env.PORT || "3000";

const uvicornArgs = ["-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"];
if (!prod) uvicornArgs.push("--reload");
const ai = runPython(uvicornArgs);

const nextCli = path.join(AI_DIR, "..", "node_modules", "next", "dist", "bin", "next");
const web = spawn(process.execPath, [nextCli, prod ? "start" : "dev", "-p", port], {
  stdio: "inherit",
  // Lancement local en HTTP (localhost) : cookies non "Secure". En déploiement HTTPS, ne pas utiliser ce script.
  env: { ...process.env, INSECURE_COOKIES: process.env.INSECURE_COOKIES ?? "1" },
});

console.log(`\n[MarketGen] Service IA : http://127.0.0.1:8000/docs`);
console.log(`[MarketGen] Application : http://localhost:${port}\n`);

let stopping = false;
function stopAll(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of [ai, web]) {
    try {
      if (process.platform === "win32" && child.pid) {
        // Sous Windows, kill() ne termine pas les sous-processus : on arrête tout l'arbre
        spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      } else {
        child.kill();
      }
    } catch {
      /* déjà arrêté */
    }
  }
  setTimeout(() => process.exit(code), 500);
}

ai.on("exit", (code) => {
  if (!stopping) console.error(`[MarketGen] Le service IA s'est arrêté (code ${code}).`);
  stopAll(code ?? 1);
});
web.on("exit", (code) => stopAll(code ?? 0));
process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));
