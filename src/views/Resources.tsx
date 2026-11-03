import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, ExternalLink, Plus, Trash2, X } from "lucide-react";

import {
  MAX_RESOURCES,
  RESOURCE_KINDS,
  hostOf,
  isWebUrl,
  kindLabel,
  loadResources,
  normalizeUrl,
  saveResources,
} from "../lib/resources";
import type { Resource, ResourceKind } from "../lib/resources";

import "./Resources.css";

type Filter = "all" | ResourceKind;

const EMPTY_FORM = {
  title: "",
  url: "",
  kind: "article" as ResourceKind,
  note: "",
};

export default function Resources() {
  const [items, setItems] = useState<Resource[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [form, setForm] = useState(EMPTY_FORM);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;

    loadResources()
      .then((value) => {
        if (alive) setItems(value);
      })
      .catch(() => {
        if (alive) {
          setItems([]);
          setError("Не удалось загрузить список");
        }
      });

    return () => {
      alive = false;
    };
  }, []);

  const counts = useMemo(() => {
    const map = new Map<Filter, number>([["all", items?.length ?? 0]]);

    for (const kind of RESOURCE_KINDS) {
      map.set(
        kind.value,
        (items ?? []).filter((item) => item.kind === kind.value).length
      );
    }

    return map;
  }, [items]);

  const visible = (items ?? []).filter(
    (item) => filter === "all" || item.kind === filter
  );

  async function commit(next: Resource[]) {
    setBusy(true);
    setError(null);

    try {
      setItems(await saveResources(next));
    } catch {
      setError("Не удалось сохранить — проверьте связь");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    const title = form.title.trim();
    const url = normalizeUrl(form.url);

    if (!title) {
      setError("Нужно название");
      return;
    }

    if (!isWebUrl(url)) {
      setError("Ссылка должна начинаться с http:// или https://");
      return;
    }

    if ((items ?? []).length >= MAX_RESOURCES) {
      setError(`В списке уже ${MAX_RESOURCES} ссылок — удалите что-нибудь`);
      return;
    }

    const resource: Resource = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: title.slice(0, 140),
      url,
      kind: form.kind,
      note: form.note.trim().slice(0, 200) || undefined,
      addedAt: Date.now(),
    };

    await commit([resource, ...(items ?? [])]);

    setForm(EMPTY_FORM);
    setOpen(false);
  }

  async function remove(id: string) {
    await commit((items ?? []).filter((item) => item.id !== id));
  }

  return (
    <div className="app-page resources-page">
      <header className="app-page-head">
        <h1>Ресурсы</h1>

        <button
          type="button"
          className="resources-add"
          onClick={() => {
            setOpen((value) => !value);
            setError(null);
          }}
          aria-expanded={open}
        >
          {open ? <X size={15} /> : <Plus size={15} />}
          {open ? "Закрыть" : "Добавить"}
        </button>
      </header>

      {open ? (
        <form className="panel resources-form" onSubmit={submit} noValidate>
          <div className="resources-form-grid">
            <label className="resources-field resources-field--wide">
              <span>Название</span>
              <input
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                placeholder="Разбор Writing 2025"
                maxLength={140}
                autoFocus
                required
              />
            </label>

            <label className="resources-field resources-field--wide">
              <span>Ссылка</span>
              <input
                value={form.url}
                onChange={(event) =>
                  setForm({ ...form, url: event.target.value })
                }
                placeholder="vos.olympiada.ru"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={2000}
                required
              />
            </label>

            <label className="resources-field">
              <span>Тип</span>
              <select
                value={form.kind}
                onChange={(event) =>
                  setForm({ ...form, kind: event.target.value as ResourceKind })
                }
              >
                {RESOURCE_KINDS.map((kind) => (
                  <option key={kind.value} value={kind.value}>
                    {kind.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="resources-field">
              <span>Заметка</span>
              <input
                value={form.note}
                onChange={(event) =>
                  setForm({ ...form, note: event.target.value })
                }
                placeholder="необязательно"
                maxLength={200}
              />
            </label>
          </div>

          {error ? (
            <p className="resources-error" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            className="resources-submit"
            disabled={busy}
          >
            {busy ? "Сохраняем…" : "Сохранить"}
          </button>
        </form>
      ) : error ? (
        <p className="resources-error" role="alert">
          {error}
        </p>
      ) : null}

      {items === null ? (
        <p className="resources-empty">Загружаем…</p>
      ) : items.length === 0 ? (
        <div className="panel resources-blank">
          <h2>Пока пусто</h2>
          <p>
            Соберите здесь то, что пригодится при подготовке: прошлые варианты,
            разборы, лекции. Список хранится за аккаунтом.
          </p>

          <button
            type="button"
            className="resources-add"
            onClick={() => setOpen(true)}
          >
            <Plus size={15} />
            Добавить первую ссылку
          </button>
        </div>
      ) : (
        <>
          <div className="resources-filters" role="group" aria-label="Фильтр">
            {(["all", ...RESOURCE_KINDS.map((kind) => kind.value)] as Filter[]).map(
              (value) => (
                <button
                  key={value}
                  type="button"
                  className={`resources-chip${
                    filter === value ? " is-active" : ""
                  }`}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {value === "all" ? "Все" : kindLabel(value)}
                  <span>{counts.get(value) ?? 0}</span>
                </button>
              )
            )}
          </div>

          <ul className="resources-list">
            {visible.map((item) => (
              <li key={item.id} className="resources-item">
                <a
                  className="resources-main"
                  href={item.url}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <span className="resources-kind">{kindLabel(item.kind)}</span>

                  <span className="resources-title">{item.title}</span>

                  <span className="resources-meta">
                    {hostOf(item.url)}
                    <ExternalLink size={12} aria-hidden="true" />
                  </span>

                  {item.note ? (
                    <span className="resources-note">{item.note}</span>
                  ) : null}
                </a>

                <button
                  type="button"
                  className="resources-remove"
                  onClick={() => void remove(item.id)}
                  aria-label={`Удалить «${item.title}»`}
                  title="Удалить"
                  disabled={busy}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>

          {visible.length === 0 ? (
            <p className="resources-empty">
              В этой категории ничего нет —{" "}
              <button
                type="button"
                className="resources-linklike"
                onClick={() => setFilter("all")}
              >
                показать все
              </button>
              <ArrowUpRight size={12} aria-hidden="true" />
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
