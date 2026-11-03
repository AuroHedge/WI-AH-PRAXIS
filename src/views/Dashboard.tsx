import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock3,
  FileText,
  Headphones,
  Layers,
  Sparkles,
  Timer,
} from "lucide-react";

import { papers } from "../content";
import { getCombinedStats } from "../lib/paperStats";
import { loadProgress } from "../lib/storage";

import "./Dashboard.css";

function greeting() {
  const hour = new Date().getHours();

  if (hour < 5) return "Доброй ночи";
  if (hour < 12) return "Доброе утро";
  if (hour < 18) return "Добрый день";

  return "Добрый вечер";
}

const today = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
}).format(new Date());

export default function Dashboard() {
  const paper = papers[0];

  const saved = useMemo(() => loadProgress(paper.id), [paper.id]);

  // Answers are not persisted, so the counts come from the snapshots written on
  // every save; untimed practice runs contribute too.
  const stats = useMemo(() => getCombinedStats(paper), [paper]);

  const savedSection = saved
    ? stats.sections[saved.sectionIndex]?.title ?? null
    : null;
  const bookmarks = saved?.bookmarks.length ?? 0;
  const savedMinutes = saved ? Math.ceil(saved.timeLeft / 60) : 0;

  /** Nothing answered anywhere yet — show the first-run panel. */
  const started = stats.answered > 0;

  const firstSections = stats.sections.slice(0, 2);

  return (
    <div className="app-page dashboard-page">
      <div className="page-ambient" aria-hidden="true" />

      <header className="app-page-head">
        <div>
          <span className="eyebrow">Практика</span>
          <h1>{greeting()}. Это Praxis.</h1>
          <p>
            Тренажёр ВсОШ по английскому: разбор формата, таймер как на
            олимпиаде и прогресс по каждому заданию.
          </p>
        </div>

        <div className="app-page-meta">{today}</div>
      </header>

      <div className="panel-grid">
        {/* FIRST RUN ------------------------------------------------- */}

        {!started && (
          <section className="panel panel--12 liquid dash-start">
            <div className="dash-start-top">
              <span className="dash-start-icon" aria-hidden="true">
                <Sparkles size={18} />
              </span>

              <div className="dash-start-copy">
                <h2>Вы ещё ничего не решали</h2>
                <p>
                  Это нормальная точка старта. Возьмите короткий раздел —
                  пятнадцати минут Listening достаточно, чтобы понять формат и
                  получить первые реальные цифры на этой странице.
                </p>
              </div>

              <Link
                className="dash-cta"
                to={`/practice/${paper.id}/${paper.sections[0]?.id ?? ""}`}
              >
                Начать с Listening
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <div className="dash-start-grid">
              <Link
                className="dash-start-card"
                to={`/practice/${paper.id}/${paper.sections[0]?.id ?? ""}`}
              >
                <span className="dash-start-tag">
                  <Headphones size={13} aria-hidden="true" />
                  разминка · без таймера
                </span>
                <h3>{firstSections[0]?.title ?? "Listening"}</h3>
                <p>
                  {firstSections[0]?.total ?? 15} заданий ·{" "}
                  {firstSections[0]?.minutes ?? 15} мин
                </p>
                <span className="dash-start-go">
                  Открыть <ArrowRight size={14} aria-hidden="true" />
                </span>
              </Link>

              <Link className="dash-start-card" to={`/paper/${paper.id}`}>
                <span className="dash-start-tag">
                  <Layers size={13} aria-hidden="true" />
                  полный мок · с таймером
                </span>
                <h3>{paper.title}</h3>
                <p>
                  {stats.total} заданий · {paper.duration} мин ·{" "}
                  {stats.sections.length} раздела
                </p>
                <span className="dash-start-go">
                  Пройти целиком <ArrowRight size={14} aria-hidden="true" />
                </span>
              </Link>

              <Link className="dash-start-card" to="/focus">
                <span className="dash-start-tag">
                  <Timer size={13} aria-hidden="true" />
                  подготовка
                </span>
                <h3>Фокус-сессия</h3>
                <p>25 минут без отвлечений и чек-лист на сессию.</p>
                <span className="dash-start-go">
                  Запустить <ArrowRight size={14} aria-hidden="true" />
                </span>
              </Link>
            </div>
          </section>
        )}

        {/* CONTINUE -------------------------------------------------- */}

        <section className="panel panel--7 liquid dash-continue">
          <div className="panel-head">
            <h2 className="panel-title">Продолжить</h2>
            <Link className="panel-link" to="/papers">
              Все задания
            </Link>
          </div>

          <div className="dash-paper">
            <div className="dash-paper-main">
              <span className="dash-paper-kicker">
                <FileText size={13} aria-hidden="true" />
                {paper.level} • {paper.year}
              </span>

              <h3>{paper.title}</h3>

              <p className="dash-paper-note">
                {saved
                  ? `Вы остановились на разделе «${
                      savedSection ?? "начало"
                    }». Позиция, таймер и закладки сохранены.`
                  : "Работа ещё не начата — таймер запустится на первом задании."}
              </p>
            </div>

            <Link className="dash-cta" to={`/paper/${paper.id}`}>
              {saved ? "Продолжить" : "Начать"}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="dash-progress">
            <div className="dash-progress-head">
              <span>
                {stats.answered} из {stats.total} заданий
              </span>
              <span className="dash-progress-pct">{stats.progress}%</span>
            </div>

            <div
              className="bar bar--amber"
              role="progressbar"
              aria-label="Прогресс по тесту"
              aria-valuemin={0}
              aria-valuemax={stats.total}
              aria-valuenow={stats.answered}
            >
              <span style={{ width: `${stats.progress}%` }} />
            </div>
          </div>

          <div className="metric-row">
            <div className="metric">
              <span className="metric-value">{stats.total}</span>
              <span className="metric-label">заданий в варианте</span>
            </div>
            <div className="metric">
              <span className="metric-value">{stats.sections.length}</span>
              <span className="metric-label">раздела формата</span>
            </div>
            <div className="metric">
              <span className="metric-value metric-value--amber">
                {paper.duration}
              </span>
              <span className="metric-label">минут на всё</span>
            </div>
          </div>
        </section>

        {/* SESSION -------------------------------------------------- */}

        <section className="panel panel--5 liquid panel--amber dash-session">
          <div className="panel-head">
            <h2 className="panel-title panel-title--accent">Сейчас</h2>
          </div>

          <div className="dash-session-card">
            <span className="dash-session-icon">
              <Timer size={18} aria-hidden="true" />
            </span>

            <div>
              <h3>Фокус-сессия</h3>
              <p>
                Отдельный таймер без отвлечений и чек-лист на сессию. Не
                связан с экзаменационным — можно ставить перед разбором.
              </p>
            </div>

            <Link className="dash-cta dash-cta--ghost" to="/focus">
              Открыть
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="dash-facts">
            <div className="dash-fact">
              <Clock3 size={14} aria-hidden="true" />
              <span>
                {saved
                  ? `В запасе: ${savedMinutes} ${
                      savedMinutes === 1 ? "минута" : "мин"
                    }`
                  : `Полный лимит: ${paper.duration} мин`}
              </span>
            </div>

            <div className="dash-fact">
              <Sparkles size={14} aria-hidden="true" />
              <span>
                {bookmarks > 0
                  ? `Закладок в работе: ${bookmarks}`
                  : "Закладок пока нет"}
              </span>
            </div>
          </div>
        </section>

        {/* SECTIONS ------------------------------------------------- */}

        <section className="panel panel--7 liquid">
          <div className="panel-head">
            <h2 className="panel-title">Структура варианта</h2>
            <span className="dash-hint">как на олимпиаде</span>
          </div>

          <ul className="dash-sections">
            {stats.sections.map((section) => (
              <li key={section.id} className="dash-section">
                <div className="dash-section-top">
                  <span className="dash-section-name">{section.title}</span>
                  <span className="dash-section-meta">
                    {section.minutes > 0 ? `${section.minutes} мин · ` : ""}
                    {section.total}{" "}
                    {section.total === 1 ? "задание" : "заданий"}
                  </span>
                </div>

                <div className="bar">
                  <span
                    style={{
                      width: `${
                        section.total === 0
                          ? 0
                          : (section.answered / section.total) * 100
                      }%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* ACTIVITY ------------------------------------------------- */}

        <section className="panel panel--5 liquid">
          <div className="panel-head">
            <h2 className="panel-title">История попыток</h2>
          </div>

          <div className="dash-attempts" aria-hidden="true">
            <div className="dash-attempt dash-attempt--head">
              <span>Вариант</span>
              <span>Дата</span>
              <span>Балл</span>
            </div>

            <div className="dash-attempt">
              <span>{paper.title}</span>
              <span>—</span>
              <span>—</span>
            </div>
          </div>

          <p className="panel-empty dash-attempts-note">
            <strong>Пока пусто</strong>
            Завершённые попытки появятся здесь после того, как добавим проверку
            и баллы по разделам.
          </p>
        </section>

        {/* HOW IT WORKS --------------------------------------------- */}

        <section className="panel panel--5 liquid">
          <div className="panel-head">
            <h2 className="panel-title">Как это работает</h2>
          </div>

          <ol className="dash-steps">
            <li>
              <span className="dash-step-num">01</span>
              <p>
                Открываете вариант — таймер идёт, как на реальном этапе.
              </p>
            </li>
            <li>
              <span className="dash-step-num">02</span>
              <p>
                Одно задание = одна страница. В навигаторе видно, что уже
                отвечено.
              </p>
            </li>
            <li>
              <span className="dash-step-num">03</span>
              <p>
                «Сохранить и выйти» запоминает позицию, таймер и закладки.
              </p>
            </li>
          </ol>
        </section>

        {/* MODULES -------------------------------------------------- */}

        <section className="panel panel--7 liquid">
          <div className="panel-head">
            <h2 className="panel-title">Модули</h2>
            <Link className="panel-link" to="/modules">
              Открыть
            </Link>
          </div>

          <div className="dash-modules">
            <div className="dash-module">
              <span className="dash-module-tag">Формат</span>
              <h3>Listening</h3>
              <p>Типы заданий, ловушки, стратегия первого прослушивания.</p>
            </div>

            <div className="dash-module">
              <span className="dash-module-tag">Формат</span>
              <h3>Reading</h3>
              <p>Множественный выбор и подстановка предложений в текст.</p>
            </div>

            <div className="dash-module">
              <span className="dash-module-tag">Формат</span>
              <h3>Use of English</h3>
              <p>Словообразование, трансформации, поиск лишнего слова.</p>
            </div>

            <div className="dash-module">
              <span className="dash-module-tag">Формат</span>
              <h3>Writing</h3>
              <p>Письменная часть: структура, объём, критерии оценивания.</p>
            </div>
          </div>

          <p className="dash-module-note">
            Наполнение модулей появится позже — сейчас доступны сами варианты.
          </p>
        </section>
      </div>
    </div>
  );
}
