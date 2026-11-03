import { useState } from "react";

import { useAuth } from "../auth/context";
import { useTheme } from "../lib/theme";
import { isTimerSoundOn, setTimerSound } from "../lib/timerSound";

import "./Settings.css";

export default function Settings() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  const [sound, setSound] = useState(isTimerSoundOn);

  return (
    <div className="app-page settings-page">
      <header className="app-page-head">
        <h1>Настройки</h1>
        <div className="app-page-meta">{user?.username ?? "—"}</div>
      </header>

      <div className="panel-grid">
        <section className="panel panel--7">
          <div className="panel-head">
            <h2 className="panel-title">Вид</h2>
          </div>

          <div className="settings-theme" role="group" aria-label="Тема">
            <button
              type="button"
              className={`settings-theme-option${
                theme === "dark" ? " is-active" : ""
              }`}
              aria-pressed={theme === "dark"}
              onClick={() => setTheme("dark")}
            >
              Тёмная
            </button>

            <button
              type="button"
              className={`settings-theme-option${
                theme === "light" ? " is-active" : ""
              }`}
              aria-pressed={theme === "light"}
              onClick={() => setTheme("light")}
            >
              Светлая
            </button>
          </div>

          <div className="settings-row settings-row--switch">
            <span className="settings-row-label">Звуки таймера</span>

            <button
              type="button"
              role="switch"
              aria-checked={sound}
              aria-label="Звуки таймера"
              className={`settings-switch${sound ? " is-on" : ""}`}
              onClick={() => {
                const next = !sound;
                setTimerSound(next);
                setSound(next);
              }}
            >
              <span />
            </button>
          </div>
        </section>

        <section className="panel panel--5">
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

          <button
            type="button"
            className="settings-danger"
            onClick={() => void logout()}
          >
            Выйти
          </button>
        </section>
      </div>
    </div>
  );
}
