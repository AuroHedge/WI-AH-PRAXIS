import { useEffect, useMemo, useState } from "react";
import { ArrowRight, EyeSlash, ThumbsDown, ThumbsUp } from "@phosphor-icons/react";
import { Link } from "react-router-dom";

import { papers } from "../../content";
import { useAllAttempts } from "../../lib/attemptStore";
import { useLevels } from "../../lib/levelStore";
import {
  dismissals,
  recordFeedback,
  useRecommendationFeedback,
} from "../../lib/recommend/feedbackStore";
import { getRecommendations, remoteConfigured } from "../../lib/recommend/provider";
import { rankLocally } from "../../lib/recommend/engine";
import { signalFromProgress } from "../../lib/recommend/fromProgress";
import type {
  Recommendation,
  RecommendationResult,
} from "../../lib/recommend/types";

import "./Recommendations.css";

/**
 * "What to do next", on the dashboard.
 *
 * Three things this panel refuses to do, because the product's whole stance is
 * that advice has to be earned:
 *
 *   - It never shows a card without the number behind it. "Try Reading" is a
 *     horoscope; "42% correct in Reading, 5 of 12" is a recommendation.
 *   - It never pays XP for following advice. XP comes from checked work, and a
 *     suggestion that paid would make clicking the card the goal.
 *   - It never argues with a dismissal. "Not useful" hides the card for a week
 *     and is the training signal; re-showing it would poison the log.
 *
 * The card set is computed locally and only *reordered* by a model, if one is
 * configured — see `lib/recommend/provider.ts`.
 */
export default function Recommendations() {
  const attempts = useAllAttempts();
  const levels = useLevels();
  const events = useRecommendationFeedback();

  const [remote, setRemote] = useState<{
    key: string;
    result: RecommendationResult;
  } | null>(null);

  const dismissed = useMemo(() => dismissals([...events]), [events]);

  /**
   * Recompute when the evidence changes, not on a timer. The inputs are the
   * checked runs, the focus total and the dismissal log; all of them are
   * already reactive, so that *is* the refresh story — no polling, no cache to
   * invalidate.
   */
  const signal = useMemo(
    () => signalFromProgress(papers, attempts, levels.focusMinutes),
    [attempts, levels.focusMinutes]
  );

  /**
   * The local ranking is pure and instant, so it is computed during render. Only
   * an optional remote re-rank needs an effect, and the result is stored against
   * the exact inputs that produced it — no `loading` flag to flip, and a stale
   * answer for previous evidence can never be rendered alongside new evidence.
   */
  const local = useMemo(
    () => rankLocally(signal, dismissed),
    [signal, dismissed]
  );

  const key = `${signal.generatedAt}:${signal.overall.runs}:${signal.overall.graded}:${Object.keys(dismissed).sort().join(",")}`;

  useEffect(() => {
    if (!remoteConfigured()) return;

    let cancelled = false;

    getRecommendations(signal, dismissed).then((payload) => {
      if (!cancelled) setRemote({ key, result: payload });
    });

    return () => {
      cancelled = true;
    };
  }, [key, signal, dismissed]);

  const result: RecommendationResult =
    remote && remote.key === key
      ? remote.result
      : { source: "local", model: null, items: local };

  const items = result.items;

  /**
   * The latest verdict per card, so the button the student pressed stays lit.
   * Without this a click is invisible, the card looks untouched, and the same
   * verdict gets logged again and again.
   */
  const verdicts = useMemo(() => {
    const out: Record<string, string> = {};

    for (const event of events) out[event.id] = event.verdict;

    return out;
  }, [events]);

  return (
    <section className="panel panel--12 rec-panel" aria-labelledby="rec-title">
      <div className="panel-head">
        <h2 className="panel-title" id="rec-title">
          Рекомендации
        </h2>

        {result?.source === "remote" ? (
          <span className="rec-source">модель{result.model ? ` · ${result.model}` : ""}</span>
        ) : null}
      </div>

      {items.length === 0 ? (
        <p className="rec-empty">
          {events.some((event) => event.verdict === "dismissed")
            ? "Всё скрыто до следующей недели. Новые рекомендации появятся после проверки."
            : "Пока нечего советовать: проверьте одну работу, и появится на чём строить совет."}
        </p>
      ) : (
        <ul className="rec-list">
          {items.map((item) => (
            <RecommendationCard
              key={item.id}
              item={item}
              verdict={verdicts[item.id] ?? null}
              onVerdict={(verdict) =>
                recordFeedback(
                  { id: item.id, kind: item.kind, score: item.score },
                  verdict
                )
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function RecommendationCard({
  item,
  verdict,
  onVerdict,
}: {
  item: Recommendation;
  verdict: string | null;
  onVerdict: (verdict: "useful" | "not-useful" | "dismissed") => void;
}) {
  return (
    <li className="rec-item" data-kind={item.kind}>
      <div className="rec-body">
        <Link className="rec-link" to={item.href}>
          <span className="rec-title">{item.title}</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>

        <p className="rec-reason">{item.reason}</p>
      </div>

      <div className="rec-actions">
        <button
          type="button"
          className="rec-action"
          data-on={verdict === "useful" ? "true" : undefined}
          aria-pressed={verdict === "useful"}
          onClick={() => onVerdict("useful")}
          aria-label="Совет полезен"
          title="Полезно"
        >
          <ThumbsUp size={13} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="rec-action"
          data-on={verdict === "not-useful" ? "true" : undefined}
          aria-pressed={verdict === "not-useful"}
          onClick={() => onVerdict("not-useful")}
          aria-label="Совет не полезен"
          title="Не полезно"
        >
          <ThumbsDown size={13} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="rec-action"
          onClick={() => onVerdict("dismissed")}
          aria-label="Скрыть совет на неделю"
          title="Скрыть на неделю"
        >
          <EyeSlash size={13} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}
