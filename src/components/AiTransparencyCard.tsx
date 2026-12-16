import { BarChart3, Brain, Database, FlaskConical } from "lucide-react";

interface ModelMetrics {
  mae: number;
  rmse: number;
  r2: number;
}

interface RealModelInfo {
  datasetSource?: string;
  datasetSize?: number;
  target?: string;
  medianEngagementRatePct?: number;
  cvR2Mean?: number;
  cvR2Std?: number;
  test?: {
    baseline_mean: ModelMetrics;
    previous_model?: ModelMetrics;
    linear_regression: ModelMetrics;
    random_forest: ModelMetrics;
    gradient_boosting?: ModelMetrics;
  };
  algorithm?: string;
  featureImportances?: Array<{ feature: string; label: string; importance: number }>;
  appliesTo?: string;
}

export interface AiEngineInfo {
  ml: {
    algorithm: string;
    datasetSource?: string;
    datasetSize?: number;
    trainSize?: number;
    testSize?: number;
    bestParams?: Record<string, unknown>;
    cvR2Mean?: number;
    cvR2Std?: number;
    test?: {
      baseline_mean: ModelMetrics;
      linear_regression: ModelMetrics;
      random_forest: ModelMetrics;
      gradient_boosting?: ModelMetrics;
    };
    featureImportances?: Array<{ feature: string; label: string; importance: number }>;
    realTiktok?: RealModelInfo | null;
  };
  rag: {
    method: string;
    documents: number;
    sectors: string[];
    realLibrary?: Record<string, number>;
    realSources?: string[];
  };
  llm: { provider: string; primaryModel: string | null };
}

const fmt = (n: number | undefined, digits = 2) =>
  n === undefined || n === null ? "—" : n.toLocaleString("fr-FR", { maximumFractionDigits: digits });

/** Carte de transparence : métriques réelles du modèle ML, du RAG et du LLM. */
export function AiTransparencyCard({ info }: { info: AiEngineInfo | null | undefined }) {
  if (!info) return null;
  const t = info.ml.test;
  const maxImp = Math.max(...(info.ml.featureImportances || []).map((f) => f.importance), 0.0001);
  const real = info.ml.realTiktok;
  const rt = real?.test;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-indigo-600" />
            Transparence IA — performances mesurées
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Métriques calculées sur un jeu de test jamais vu pendant l&apos;entraînement.
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold">
          Données : {info.ml.datasetSource} · {info.ml.datasetSize} exemples
        </span>
      </div>

      <div className="mt-5 grid lg:grid-cols-3 gap-5">
        {/* Comparaison des modèles */}
        <div className="lg:col-span-1">
          <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-2">
            <BarChart3 className="w-4 h-4 text-indigo-600" /> Comparaison des modèles (test)
          </div>
          <table className="w-full text-[12px]">
            <thead>
              <tr className="text-slate-500">
                <th className="text-left font-semibold py-1">Modèle</th>
                <th className="text-right font-semibold py-1">MAE</th>
                <th className="text-right font-semibold py-1">R²</th>
              </tr>
            </thead>
            <tbody className="text-slate-700">
              <tr className="border-t border-slate-100">
                <td className="py-1.5">Référence (moyenne)</td>
                <td className="text-right">{fmt(t?.baseline_mean.mae)}</td>
                <td className="text-right">{fmt(t?.baseline_mean.r2)}</td>
              </tr>
              <tr className="border-t border-slate-100">
                <td className="py-1.5">Régression linéaire</td>
                <td className="text-right">{fmt(t?.linear_regression.mae)}</td>
                <td className="text-right">{fmt(t?.linear_regression.r2)}</td>
              </tr>
              <tr className="border-t border-slate-100">
                <td className="py-1.5">RandomForest</td>
                <td className="text-right">{fmt(t?.random_forest.mae)}</td>
                <td className="text-right">{fmt(t?.random_forest.r2)}</td>
              </tr>
              <tr className="border-t border-slate-100 font-bold text-emerald-700 bg-emerald-50/60">
                <td className="py-1.5 pl-1">GradientBoosting ✓</td>
                <td className="text-right">{fmt(t?.gradient_boosting?.mae)}</td>
                <td className="text-right pr-1">{fmt(t?.gradient_boosting?.r2)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-1 text-[11px] font-semibold text-slate-600">Modèle simulé (toutes plateformes)</p>
          <p className="mt-1 text-[11px] text-slate-500">
            Validation croisée 5 plis : R² = {fmt(info.ml.cvR2Mean)} ± {fmt(info.ml.cvR2Std)} ·{" "}
            {info.ml.trainSize} entraînement / {info.ml.testSize} test
          </p>
        </div>

        {/* Importance des variables */}
        <div>
          <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-2">
            <Brain className="w-4 h-4 text-indigo-600" /> Variables les plus influentes
          </div>
          <div className="space-y-1.5">
            {(info.ml.featureImportances || []).map((f) => (
              <div key={f.feature} className="flex items-center gap-2 text-[11px]">
                <span className="w-36 shrink-0 text-slate-600 truncate">{f.label}</span>
                <span className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <span
                    className="block h-full rounded-full bg-indigo-500"
                    style={{ width: `${(f.importance / maxImp) * 100}%` }}
                  />
                </span>
                <span className="w-10 text-right font-semibold text-slate-700">
                  {Math.round(f.importance * 100)} %
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* RAG + LLM */}
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Database className="w-4 h-4 text-indigo-600" /> RAG : {info.rag.documents} références
            </div>
            <p className="mt-1 text-[11px] text-slate-500">{info.rag.method}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Brain className="w-4 h-4 text-indigo-600" /> LLM : {info.llm.provider}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              {info.llm.primaryModel
                ? `Modèle principal : ${info.llm.primaryModel}`
                : "Ajoutez GEMINI_API_KEY dans .env pour activer Gemini."}
            </p>
          </div>
        </div>
      </div>

      {real && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
              <Database className="w-4 h-4" /> Modèle entraîné sur de VRAIES publicités TikTok
            </div>
            <span className="text-[11px] text-emerald-800 font-semibold">
              {real.datasetSize} pubs · taux d&apos;engagement médian {fmt(real.medianEngagementRatePct)} %
            </span>
          </div>
          <div className="mt-3 grid sm:grid-cols-5 gap-3 text-[12px] text-slate-700">
            <div>
              <div className="text-[11px] text-slate-500">Référence (moyenne)</div>
              MAE {fmt(rt?.baseline_mean.mae)} · R² {fmt(rt?.baseline_mean.r2)}
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Ancien modèle (12 variables)</div>
              MAE {fmt(rt?.previous_model?.mae)} · R² {fmt(rt?.previous_model?.r2)}
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Régression linéaire</div>
              MAE {fmt(rt?.linear_regression.mae)} · R² {fmt(rt?.linear_regression.r2)}
            </div>
            <div>
              <div className="text-[11px] text-slate-500">RandomForest</div>
              MAE {fmt(rt?.random_forest.mae)} · R² {fmt(rt?.random_forest.r2)}
            </div>
            <div className="font-bold text-emerald-700">
              <div className="text-[11px] text-slate-500 font-normal">GradientBoosting ✓</div>
              MAE {fmt(rt?.gradient_boosting?.mae)} · R² {fmt(rt?.gradient_boosting?.r2)}
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Validation croisée : R² = {fmt(real.cvR2Mean)} ± {fmt(real.cvR2Std)}. Utilisé pour : {real.appliesTo}.
            Un R² plus faible est normal sur des données réelles (le texte n&apos;explique qu&apos;une partie de
            l&apos;engagement : visuel, musique, audience…).
          </p>
          {info.rag.realLibrary && (
            <p className="mt-2 text-[11px] text-slate-600">
              Exemples réels pour Gemini :{" "}
              {Object.entries(info.rag.realLibrary)
                .map(([k, v]) => `${k} ${v.toLocaleString("fr-FR")}`)
                .join(" · ")}
              {info.rag.realSources?.length ? ` — sources : ${info.rag.realSources.join(" ; ")}` : ""}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
