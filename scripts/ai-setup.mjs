// Crée l'environnement virtuel Python du service IA et installe ses dépendances.
// Usage : npm run ai:setup
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { AI_DIR, venvPython } from "./python.mjs";

function run(cmd, args) {
  console.log(`> ${cmd} ${args.join(" ")}`);
  const res = spawnSync(cmd, args, { cwd: AI_DIR, stdio: "inherit" });
  return res.status === 0;
}

if (!venvPython()) {
  const systemPy = process.platform === "win32" ? ["python", "py"] : ["python3", "python"];
  const ok = systemPy.some((py) => run(py, ["-m", "venv", ".venv"]));
  if (!ok || !venvPython()) {
    console.error("[MarketGen] Impossible de créer l'environnement Python (Python 3.10+ requis).");
    process.exit(1);
  }
}

const py = venvPython();
if (!run(py, ["-m", "pip", "install", "--upgrade", "pip"])) process.exit(1);
if (!run(py, ["-m", "pip", "install", "-r", "requirements.txt"])) process.exit(1);

if (!existsSync(path.join(AI_DIR, "engagement_model.pkl"))) {
  run(py, ["ml_engagement_model.py"]);
}
console.log("\n[MarketGen] Service IA prêt. Lancez : npm run dev:all\n");
