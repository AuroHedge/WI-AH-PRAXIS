import { useEffect, useState } from "react";

import { loadModel } from "../../lib/ml/artifact";
import type { Artifact } from "../../lib/ml/artifact";
import type { ModelName } from "../../lib/ml/predict";

import "./ModelStatus.css";

/**
 * Which models are actually deployed, and how well each one scored.
 *
 * This exists because "we have ML" is a claim and "held-out 61% · baseline 58%"
 * is a result. At beta volume the honest display is usually three `—` rows:
 * the trainer refuses to ship a model that has not been measured against a
 * baseline, so the absence here is the finding, not a bug.
 *
 * No prose. A row per model: name, held-out, baseline, rows. A dash means the
 * file is not there.
 */

const NAMES: Array<{ id: ModelName; label: string }> = [
  { id: "attempt-outcome", label: "исход попытки" },
  { id: "churn", label: "возврат" },
  { id: "ranker", label: "ранжирование" },
];

function pct(value: number | null | undefined) {
  return value === null || value === undefined
    ? "—"
    : `${Math.round(value * 100)}%`;
}

export default function ModelStatus() {
  const [models, setModels] = useState<Record<string, Artifact | null> | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;

    Promise.all(NAMES.map((item) => loadModel(item.id))).then((loaded) => {
      if (cancelled) return;

      const next: Record<string, Artifact | null> = {};

      NAMES.forEach((item, at) => {
        next[item.id] = loaded[at];
      });

      setModels(next);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const shipped = models
    ? NAMES.filter((item) => models[item.id]).length
    : 0;

  return (
    <section className="panel model-panel">
      <div className="panel-head">
        <h2 className="panel-title">Модели</h2>

        <span className="model-count">
          {models === null ? "проверка" : `${shipped} из ${NAMES.length}`}
        </span>
      </div>

      <ul className="model-list">
        {NAMES.map((item) => {
          const artifact = models?.[item.id] ?? null;

          return (
            <li className="model-row" key={item.id}>
              <span className="model-name">{item.label}</span>

              {artifact ? (
                <span className="model-numbers">
                  <span className="model-num">
                    held-out {pct(artifact.evaluation.accuracy)}
                  </span>
                  <span className="model-num">
                    baseline {pct(artifact.evaluation.baseline)}
                  </span>
                  <span className="model-num">
                    строк {artifact.evaluation.rows}
                  </span>
                </span>
              ) : (
                <span className="model-none">не обучена</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
