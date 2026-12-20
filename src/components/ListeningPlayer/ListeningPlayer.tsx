import { useEffect } from "react";
import {
  Pause,
  Play,
  ArrowCounterClockwise,
  SpeakerHigh,
} from "@phosphor-icons/react";

import { listeningFileUrl } from "../../lib/api";
import {
  attachListeningTrack,
  releaseListeningTrack,
  restartListening,
  seekListening,
  toggleListening,
  useListeningPlayer,
} from "../../lib/listeningPlayer";

import "./ListeningPlayer.css";

type Props = {
  /**
   * Track id, relative to `public/listening`. `null` means the content has
   * an `<audiofile>` marker but no track named yet, which is a content bug the
   * student should see as a calm note rather than a broken control.
   */
  file: string | null;
  /** Shown above the controls: normally the paper's task title. */
  label?: string;
};

/** Seconds → `m:ss`, which is all a listening player ever needs to show. */
function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;

  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

/**
 * The listening player.
 *
 * Deliberately not `<audio controls>`: the browser's built-in chrome is
 * inconsistent across engines, carries a download affordance an exam should not
 * offer, and cannot be styled to match the rest of the paper. The audio element
 * itself lives in `lib/listeningPlayer.ts`, shared by every listening task of
 * the paper, so jumping between tasks keeps the recording playing from the same
 * second; this card is only the transport around that element.
 *
 * The audio has no track named yet → an explanatory card, not a dead player.
 */
export default function ListeningPlayer({ file, label }: Props) {
  const src = file ? listeningFileUrl(file) : null;
  const player = useListeningPlayer();

  useEffect(() => {
    if (!src) return;

    attachListeningTrack(src);
    return () => releaseListeningTrack();
  }, [src]);

  // A named track that the host does not have yet is the same situation as an
  // unnamed slot: the recording is missing, not the app. Show the calm card
  // once the browser reports the load failure.
  const error = Boolean(src) && player.error;
  const missing = !src || error;

  if (missing) {
    return (
      <div className="listening-empty" role="note">
        <SpeakerHigh size={16} aria-hidden="true" />
        <div>
          <strong>{label ?? "Аудиозапись"}</strong>
          <span>
            {error
              ? "Запись ещё не загружена на сервер."
              : "Файл к этому заданию пока не добавлен."}
          </span>
        </div>
      </div>
    );
  }

  // Before the mount effect loads a different track the snapshot still belongs
  // to the previous one; show neutral zeros rather than its time.
  const active = player.src === src;
  const playing = active && player.playing;
  const current = active ? player.current : 0;
  const duration = active ? player.duration : 0;

  const progress = duration > 0 ? (current / duration) * 100 : 0;

  return (
    <div className="listening-player">
      <div className="listening-head">
        <span className="listening-mark" aria-hidden="true">
          <SpeakerHigh size={15} />
        </span>

        <div className="listening-heading">
          <strong>{label ?? "Аудиозапись"}</strong>
          <span>
            {duration > 0
              ? `${clock(current)} / ${clock(duration)}`
              : "Загрузка…"}
          </span>
        </div>
      </div>

      <div className="listening-transport">
        <button
          type="button"
          className="listening-play"
          onClick={toggleListening}
          aria-label={playing ? "Пауза" : "Слушать"}
        >
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>

        <button
          type="button"
          className="listening-restart"
          onClick={restartListening}
          aria-label="С начала"
          title="С начала"
        >
          <ArrowCounterClockwise size={14} />
        </button>

        <div
          className="listening-seek-track"
          style={{ ["--progress" as string]: `${progress}%` }}
        >
          <span className="listening-seek-fill" aria-hidden="true" />
          <input
            className="listening-seek"
            type="range"
            min={0}
            max={duration > 0 ? duration : 0}
            step={0.1}
            value={Math.min(current, duration || 0)}
            onChange={(event) => seekListening(Number(event.target.value))}
            disabled={duration === 0}
            aria-label="Позиция в записи"
          />
        </div>
      </div>
    </div>
  );
}
