import { useRef, useState } from "react";
import {
  Pause,
  Play,
  ArrowCounterClockwise,
  SpeakerHigh,
} from "@phosphor-icons/react";

import { listeningFileUrl } from "../../lib/api";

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
 * offer, and cannot be styled to match the rest of the paper. This is the
 * native element hidden behind a custom transport, so behaviour (buffering,
 * seeking, range requests) is still the browser's.
 *
 * The audio has no track named yet → an explanatory card, not a dead player.
 */
export default function ListeningPlayer({ file, label }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);

  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(false);

  const src = file ? listeningFileUrl(file) : null;

  // A named track that the host does not have yet is the same situation as an
  // unnamed slot: the recording is missing, not the app. Show the calm card
  // once the browser reports the load failure.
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

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      void audio.play().catch(() => setError(true));
    } else {
      audio.pause();
    }
  };

  const restart = () => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = 0;
    void audio.play().catch(() => setError(true));
  };

  const seek = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = value;
    setCurrent(value);
  };

  const progress = duration > 0 ? (current / duration) * 100 : 0;

  return (
    <div className="listening-player">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) =>
          setDuration(
            Number.isFinite(event.currentTarget.duration)
              ? event.currentTarget.duration
              : 0
          )
        }
        onError={() => setError(true)}
      />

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
          onClick={toggle}
          aria-label={playing ? "Пауза" : "Слушать"}
        >
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>

        <button
          type="button"
          className="listening-restart"
          onClick={restart}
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
            onChange={(event) => seek(Number(event.target.value))}
            disabled={duration === 0}
            aria-label="Позиция в записи"
          />
        </div>
      </div>
    </div>
  );
}
