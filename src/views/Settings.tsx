import { useState } from "react";

import { useAuth } from "../auth/context";
import { useTheme } from "../lib/theme";
import type { ThemeChoice } from "../lib/theme";
import { setPref, usePrefs } from "../lib/prefs";
import type { ReadingSize } from "../lib/prefs";
import { ApiError, api } from "../lib/api";
import { PASSWORD_HINT, checkPassword } from "../lib/password";
import { playFinish } from "../lib/timerSound";
import { notify } from "../lib/notify";
import { ACCOUNT_NOTIFICATIONS } from "../content/notifications";

import "./Settings.css";

type PrefKey = "uiSounds" | "timerSounds" | "warnBeforeEnd";

const TOGGLES: Array<{ key: PrefKey; label: string; hint: string }> = [
  {
    key: "timerSounds",
    label: "Звуки таймера",
    hint: "Сигналы старта, паузы и конца сессии",
  },
  {
    key: "uiSounds",
    label: "Звуки интерфейса",
    hint: "Клики, выбор ответа, закладки",
  },
  {
    key: "warnBeforeEnd",
    label: "Напоминание за 10 минут",
    hint: "Уведомление перед концом варианта",
  },
];

export default function Settings() {
  const { user } = useAuth();
  const { choice, setTheme } = useTheme();
  const prefs = usePrefs();

  return (
    <div className="app-page settings-page">
      <header className="app-page-head">
        <h1>Настройки</h1>
        <div className="app-page-meta">{user?.username ?? "—"}</div>
      </header>

      <div className="settings-stack">
        {/* ---------- ВИД ---------- */}
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Вид</h2>
          </div>

          <div className="settings-theme" role="group" aria-label="Тема">
            {(
              [
                { value: "system", label: "Как в системе" },
                { value: "dark", label: "Тёмная" },
                { value: "light", label: "Светлая" },
              ] as Array<{ value: ThemeChoice; label: string }>
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                className={`settings-theme-option${choice === option.value ? " is-active" : ""}`}
                aria-pressed={choice === option.value}
                onClick={() => setTheme(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="settings-block">
            <span className="settings-block-label">Размер текста в заданиях</span>

            <div className="settings-segmented" role="group" aria-label="Размер текста">
              {(
                [
                  { value: "normal", label: "Обычный" },
                  { value: "large", label: "Крупный" },
                ] as Array<{ value: ReadingSize; label: string }>
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`settings-segment${
                    prefs.readingSize === option.value ? " is-active" : ""
                  }`}
                  aria-pressed={prefs.readingSize === option.value}
                  onClick={() => setPref("readingSize", option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- ЗВУК ---------- */}
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Звук</h2>
          </div>

          <div className="settings-switches">
            {TOGGLES.map((toggle) => (
              <div className="settings-row settings-row--switch" key={toggle.key}>
                <span className="settings-row-text">
                  <span className="settings-row-label">{toggle.label}</span>
                  <span className="settings-row-hint">{toggle.hint}</span>
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs[toggle.key]}
                  aria-label={toggle.label}
                  className={`settings-switch${prefs[toggle.key] ? " is-on" : ""}`}
                  onClick={() => {
                    setPref(toggle.key, !prefs[toggle.key]);

                    // Turning timer sound on should prove itself.
                    if (toggle.key === "timerSounds" && !prefs.timerSounds) {
                      playFinish();
                    }
                  }}
                >
                  <span />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- АККАУНТ ---------- */}
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Аккаунт</h2>
          </div>

          <dl className="settings-list">
            <div className="settings-row">
              <dt>Имя</dt>
              <dd>{user?.username ?? "—"}</dd>
            </div>

            <div className="settings-row">
              <dt>Прогресс</dt>
              <dd>на сервере</dd>
            </div>
          </dl>

          <PasswordForm />

          <DangerZone />
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function PasswordForm() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <button
        type="button"
        className="settings-action"
        onClick={() => setOpen(true)}
      >
        Сменить пароль
      </button>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    if (busy) return;

    setError(null);

    const problem = checkPassword(next);

    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);

    try {
      await api.changePassword(current, next);

      setCurrent("");
      setNext("");
      setOpen(false);

      notify(ACCOUNT_NOTIFICATIONS.passwordChanged);
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : "Не удалось сменить пароль"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="settings-form" onSubmit={submit} noValidate>
      <label className="settings-field">
        <span>Текущий пароль</span>
        <input
          type="password"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
          autoComplete="current-password"
          maxLength={200}
          required
        />
      </label>

      <label className="settings-field">
        <span>Новый пароль</span>
        <input
          type="password"
          value={next}
          onChange={(event) => setNext(event.target.value)}
          autoComplete="new-password"
          maxLength={200}
          required
        />
        <span className="settings-hint">{PASSWORD_HINT}</span>
      </label>

      {error ? (
        <p className="settings-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="settings-form-actions">
        <button type="submit" className="settings-action" disabled={busy}>
          {busy ? "Сохраняем…" : "Сохранить"}
        </button>

        <button
          type="button"
          className="settings-action settings-action--quiet"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
        >
          Отмена
        </button>
      </div>
    </form>
  );
}

function DangerZone() {
  const { logout } = useAuth();

  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove(event: React.FormEvent) {
    event.preventDefault();

    if (busy) return;

    setError(null);
    setBusy(true);

    try {
      await api.deleteAccount(password);
      await logout();
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : "Не удалось удалить аккаунт"
      );
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="settings-footer">
        <button type="button" className="settings-danger" onClick={() => void logout()}>
          Выйти
        </button>

        <button
          type="button"
          className="settings-danger"
          onClick={() => setOpen(true)}
        >
          Удалить аккаунт
        </button>
      </div>
    );
  }

  return (
    <form className="settings-form settings-form--danger" onSubmit={remove} noValidate>
      <p className="settings-warning">
        Аккаунт и весь прогресс удаляются безвозвратно.
      </p>

      <label className="settings-field">
        <span>Подтвердите паролем</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          maxLength={200}
          required
        />
      </label>

      {error ? (
        <p className="settings-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="settings-form-actions">
        <button
          type="submit"
          className="settings-danger settings-danger--solid"
          disabled={busy}
        >
          {busy ? "Удаляем…" : "Удалить навсегда"}
        </button>

        <button
          type="button"
          className="settings-action settings-action--quiet"
          onClick={() => {
            setOpen(false);
            setPassword("");
            setError(null);
          }}
        >
          Отмена
        </button>
      </div>
    </form>
  );
}
