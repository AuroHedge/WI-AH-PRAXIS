import { useAuth } from "../auth/context";

import "./Settings.css";

export default function Settings() {
  const { user, logout } = useAuth();

  return (
    <div className="app-page settings-page">
      <div className="page-ambient" aria-hidden="true" />

      <header className="app-page-head">
        <div>
          <span className="eyebrow">Параметры</span>
          <h1>Настройки</h1>
          <p>
            Аккаунт, в котором хранится весь прогресс, и данные, которые Praxis
            помнит о вас между сессиями.
          </p>
        </div>

        <div className="app-page-meta">аккаунт</div>
      </header>

      <div className="panel-grid">
        <section className="panel panel--7 liquid">
          <div className="panel-head">
            <h2 className="panel-title panel-title--accent">Аккаунт</h2>
          </div>

          <dl className="settings-list">
            <div className="settings-row">
              <dt>Имя пользователя</dt>
              <dd>{user?.username ?? "—"}</dd>
            </div>

            <div className="settings-row">
              <dt>Хранение прогресса</dt>
              <dd>На сервере, за аккаунтом</dd>
            </div>

            <div className="settings-row">
              <dt>Пароль</dt>
              <dd>scrypt-хеш, сервер не хранит открытый текст</dd>
            </div>

            <div className="settings-row">
              <dt>Сессия</dt>
              <dd>HttpOnly-cookie, 14 дней без активности</dd>
            </div>
          </dl>

          <button
            type="button"
            className="settings-danger"
            onClick={() => void logout()}
          >
            Выйти на этом устройстве
          </button>
        </section>

        <section className="panel panel--5 liquid">
          <div className="panel-head">
            <h2 className="panel-title">Данные</h2>
          </div>

          <p className="panel-lead">
            Прогресс, позиция в варианте, таймер, закладки, фокус-сессии и
            чек-лист синхронизируются с аккаунтом. Ответы на задания
            по-прежнему живут только в открытой вкладке — так задумано.
          </p>

          <p className="panel-empty">
            <strong>Что это значит</strong>
            Можно начать на одном компьютере и продолжить на другом под тем же
            именем — раздел, страница и оставшееся время восстановятся.
          </p>
        </section>
      </div>
    </div>
  );
}
