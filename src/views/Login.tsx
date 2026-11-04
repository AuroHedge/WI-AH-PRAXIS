import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole, User } from "lucide-react";

import { useAuth } from "../auth/context";
import { useTheme } from "../lib/theme";
import { ApiError, api } from "../lib/api";
import { PASSWORD_HINT, checkPassword } from "../lib/password";
import { papers } from "../content";
import { getCombinedStats } from "../lib/paperStats";
import { playCue } from "../lib/uiSound";

import BetaRibbon from "../components/BetaRibbon/BetaRibbon";

import tabSound from "../assets/sfx/sidebar select.ogg";
import revealSound from "../assets/sfx/collapse.ogg";
import submitSound from "../assets/sfx/jump in.ogg";
import errorSound from "../assets/sfx/notification.ogg";

import logoDark from "../assets/praxis-logo-dark-theme.svg";
import logoLight from "../assets/praxis-logo-light-theme.svg";
import opriLogo from "../assets/opri site.svg";

import "./Login.css";

type Mode = "login" | "register";

export default function Login() {
  const { status, user, login, register } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<Mode>("login");
  const [reveal, setReveal] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [site, setSite] = useState<{ users: number; answers: number } | null>(
    null
  );

  // The same cue set the signed-in app uses, so the first click on the login
  // screen does not feel like a different product. One element per cue because
  // rewinding a single element cuts off its own tail.
  const tabRef = useRef<HTMLAudioElement>(null);
  const revealRef = useRef<HTMLAudioElement>(null);
  const submitRef = useRef<HTMLAudioElement>(null);
  const errorRef = useRef<HTMLAudioElement>(null);

  const platform = papers.reduce(
    (acc, entry) => {
      const value = getCombinedStats(entry);

      return {
        total: acc.total + value.total,
        sections: acc.sections + value.sections.length,
      };
    },
    { total: 0, sections: 0 }
  );

  // Public counters: nice to know how many people are using the thing. A
  // failure here is cosmetic, so it never blocks the form.
  useEffect(() => {
    let alive = true;

    api
      .stats()
      .then((value) => {
        if (alive) setSite(value);
      })
      .catch(() => {
        // Leave the counters out rather than showing a broken number.
      });

    return () => {
      alive = false;
    };
  }, []);

  const from =
    (location.state as { from?: string } | null)?.from ?? "/dashboard";

  if (status === "authenticated" && user) {
    return <Navigate to={from} replace />;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    if (busy) return;

    setError(null);

    if (mode === "register" && password !== confirm) {
      playCue(errorRef);
      setError("Пароли не совпадают");
      return;
    }

    // Checked here rather than after the round trip: the rules are fixed, so
    // the answer does not need a request to become known.
    if (mode === "register") {
      const problem = checkPassword(password);

      if (problem) {
        playCue(errorRef);
        setError(problem);
        return;
      }
    }

    playCue(submitRef);
    setBusy(true);

    try {
      if (mode === "login") {
        await login(username, password);
      } else {
        await register(username, password);
      }

      navigate(from, { replace: true });
    } catch (cause) {
      playCue(errorRef);
      setError(
        cause instanceof ApiError ? cause.message : "Не удалось выполнить запрос"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <BetaRibbon />

      <div className="login-main">
        <div className="login-card">
          <div className="login-brand">
            <img
              src={theme === "dark" ? logoDark : logoLight}
              alt="Praxis"
            />
          </div>

          <div className="login-tabs" role="tablist" aria-label="Вход или регистрация">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`login-tab${mode === "login" ? " is-active" : ""}`}
              onClick={() => {
                playCue(tabRef);
                setMode("login");
                setError(null);
              }}
            >
              Вход
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`login-tab${mode === "register" ? " is-active" : ""}`}
              onClick={() => {
                playCue(tabRef);
                setMode("register");
                setError(null);
              }}
            >
              Регистрация
            </button>
          </div>

          <form className="login-form" onSubmit={submit} noValidate>
            <label className="login-field">
              <span className="login-label">Имя пользователя</span>

              <span className="login-input-wrap">
                <User size={15} aria-hidden="true" />

                <input
                  name="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={32}
                  placeholder="например, artem_gulov"
                  required
                />
              </span>
            </label>

            <label className="login-field">
              <span className="login-label">Пароль</span>

              <span className="login-input-wrap">
                <LockKeyhole size={15} aria-hidden="true" />

                <input
                  name="password"
                  type={reveal ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  maxLength={200}
                  placeholder={mode === "login" ? "ваш пароль" : "минимум 10 символов"}
                  required
                />

                <button
                  type="button"
                  className="login-reveal"
                  onClick={() => {
                    playCue(revealRef);
                    setReveal((value) => !value);
                  }}
                  aria-label={reveal ? "Скрыть пароль" : "Показать пароль"}
                  tabIndex={-1}
                >
                  {reveal ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </span>

              {mode === "register" ? (
                <span className="login-hint">{PASSWORD_HINT}</span>
              ) : null}
            </label>

            {mode === "register" ? (
              <label className="login-field">
                <span className="login-label">Повторите пароль</span>

                <span className="login-input-wrap">
                  <LockKeyhole size={15} aria-hidden="true" />

                  <input
                    name="confirm"
                    type={reveal ? "text" : "password"}
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    autoComplete="new-password"
                    maxLength={200}
                    placeholder="повторите пароль"
                    required
                  />
                </span>
              </label>
            ) : null}

            {error ? (
              <p className="login-error" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="login-submit" disabled={busy}>
              {busy
                ? "Проверяем…"
                : mode === "login"
                ? "Войти"
                : "Создать аккаунт"}
              {!busy ? <ArrowRight size={16} aria-hidden="true" /> : null}
            </button>
          </form>
        </div>
      </div>

      <aside className="login-side">
        <div className="login-side-inner">
          <p className="login-side-lead">
            Тренажёр ВсОШ по английскому. Формат, таймер и прогресс по заданиям —
            в одном месте.
          </p>

          <dl className="login-stats">
            <div className="login-stat">
              <dd>{site ? site.users : "—"}</dd>
              <dt>человек учится</dt>
            </div>

            <div className="login-stat">
              <dd>{site ? site.answers : "—"}</dd>
              <dt>заданий пройдено</dt>
            </div>

            <div className="login-stat">
              <dd>{platform.total}</dd>
              <dt>заданий на платформе</dt>
            </div>

            <div className="login-stat">
              <dd>{platform.sections}</dd>
              <dt>разделов формата</dt>
            </div>
          </dl>

          <ul className="login-side-list">
            <li>Прогресс, закладки и позиция сохраняются за аккаунтом.</li>
            <li>Полные пробники или банки задач под конкретные навыки.</li>
            <li>Фокус-таймер и чек-лист на каждой странице.</li>
          </ul>

          <div className="login-partner">
            <span className="login-partner-label">проект</span>
            <img src={opriLogo} alt="OPRI" />
          </div>
        </div>
      </aside>

      <audio ref={tabRef} src={tabSound} preload="auto" />
      <audio ref={revealRef} src={revealSound} preload="auto" />
      <audio ref={submitRef} src={submitSound} preload="auto" />
      <audio ref={errorRef} src={errorSound} preload="auto" />
    </div>
  );
}
