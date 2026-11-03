import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole, User } from "lucide-react";

import { useAuth } from "../auth/context";
import { ApiError } from "../lib/api";

import "./Login.css";

type Mode = "login" | "register";

export default function Login() {
  const { status, user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<Mode>("login");
  const [reveal, setReveal] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
      setError("Пароли не совпадают");
      return;
    }

    setBusy(true);

    try {
      if (mode === "login") {
        await login(username, password);
      } else {
        await register(username, password);
      }

      navigate(from, { replace: true });
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : "Не удалось выполнить запрос"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-ambient" aria-hidden="true" />

      <div className="login-card">
        <div className="login-brand">
          <span className="login-mark">praxis</span>
          <span className="login-mark-sub">OPRI edition</span>
        </div>

        <div className="login-tabs" role="tablist" aria-label="Вход или регистрация">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`login-tab${mode === "login" ? " is-active" : ""}`}
            onClick={() => {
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
                placeholder="например, ivan_petrov"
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
                placeholder={
                  mode === "login" ? "ваш пароль" : "минимум 10 символов и цифра"
                }
                required
              />

              <button
                type="button"
                className="login-reveal"
                onClick={() => setReveal((value) => !value)}
                aria-label={reveal ? "Скрыть пароль" : "Показать пароль"}
                tabIndex={-1}
              >
                {reveal ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </span>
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
                  placeholder="ещё раз"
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

        <p className="login-note">
          {mode === "login"
            ? "Нет аккаунта? Переключитесь на регистрацию — прогресс, таймер и чек-лист будут сохраняться за вами."
            : "Имя видно только вам. Пароль хранится как scrypt-хеш и никогда не покидает сервер."}
        </p>
      </div>
    </div>
  );
}
