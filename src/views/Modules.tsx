import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  FileText,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";

import { ApiError, api } from "../lib/api";
import type { ModulePdf } from "../lib/api";
import { useAuth } from "../auth/context";
import { notify } from "../lib/notify";
import { playCue } from "../lib/uiSound";

import PdfReader from "../components/PdfReader/PdfReader";

import "./Modules.css";

/**
 * Module library.
 *
 * Reading is open to everyone: this is course material. The upload panel only
 * renders for an admin, because a control that always 403s is worse than no
 * control — the server is still the authority, and this is only the UI agreeing
 * with it.
 */

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} Б`;

  const mb = bytes / (1024 * 1024);

  if (mb >= 1) return `${mb.toFixed(mb >= 10 ? 0 : 1)} МБ`;

  return `${Math.round(bytes / 1024)} КБ`;
}

export default function Modules() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [modules, setModules] = useState<ModulePdf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<ModulePdf | null>(null);

  // The library only learns a file's page count by opening it. Persist it so the
  // list can show «12 стр.» next time without parsing the PDF again. Only an
  // admin may write, and only when the count is not already known.
  const rememberPages = useCallback(
    (module: ModulePdf, pages: number) => {
      if (!isAdmin || module.pages === pages) return;

      setModules((list) =>
        list.map((item) => (item.id === module.id ? { ...item, pages } : item))
      );

      void api.setModulePages(module.id, pages).catch(() => {
        // The reader is already open and usable; a missing page count in the
        // list is not worth interrupting reading over.
      });
    },
    [isAdmin]
  );

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const clickRef = useRef<HTMLAudioElement | null>(null);

  // Fetch on mount, writing state only from the promise callbacks. The rule
  // against synchronous setState in an effect is about cascading renders; a
  // load that resolves later is exactly the supported shape.
  useEffect(() => {
    let cancelled = false;

    api
      .listModules()
      .then(({ modules: list }) => {
        if (cancelled) return;
        setModules(list);
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(
          cause instanceof ApiError ? cause.message : "Не удалось загрузить список"
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /* ------------------------------------------------------------ upload */

  function pickFile(next: File | null) {
    if (!next) return;

    if (!/\.pdf$/i.test(next.name)) {
      notify({
        title: "Нужен PDF",
        description: "Поддерживаются только файлы .pdf",
        type: "warning",
      });
      return;
    }

    setFile(next);

    // The filename minus its extension is the best guess at a title, and the
    // one a developer would type anyway. Leave an edited title alone.
    setTitle((current) =>
      current.trim() ? current : next.name.replace(/\.pdf$/i, "")
    );
  }

  async function upload() {
    if (!file || uploading) return;

    setUploading(true);

    try {
      const created = await api.uploadModule(file, {
        title: title.trim() || file.name.replace(/\.pdf$/i, ""),
        note: note.trim(),
      });

      setModules((list) => [created, ...list]);
      setFile(null);
      setTitle("");
      setNote("");

      if (inputRef.current) inputRef.current.value = "";

      playCue(clickRef);

      notify({
        title: "Модуль загружен",
        description: created.title,
        type: "success",
      });
    } catch (cause) {
      notify({
        title: "Загрузка не удалась",
        description:
          cause instanceof ApiError ? cause.message : "Проверьте соединение",
        type: "danger",
      });
    } finally {
      setUploading(false);
    }
  }

  async function remove(module: ModulePdf) {
    const sure = window.confirm(`Удалить «${module.title}»?`);

    if (!sure) return;

    try {
      await api.deleteModule(module.id);
      setModules((list) => list.filter((item) => item.id !== module.id));
      notify({ title: "Модуль удалён", type: "info" });
    } catch (cause) {
      notify({
        title: "Не удалось удалить",
        description: cause instanceof ApiError ? cause.message : undefined,
        type: "danger",
      });
    }
  }

  /* ------------------------------------------------------------ render */

  return (
    <div className="app-page modules-page">
      <header className="app-page-head">
        <h1>Модули</h1>

        <div className="app-page-head-side">
          <span className="modules-count">
            {modules.length} {modules.length === 1 ? "файл" : "файлов"}
          </span>
        </div>
      </header>

      {isAdmin ? (
        <section className="modules-upload">
          <div className="modules-upload-head">
            <span className="modules-upload-kicker">для разработчика</span>

            <h2>Загрузить PDF</h2>
          </div>

          <label
            className={`modules-drop${dragging ? " is-dragging" : ""}${
              file ? " has-file" : ""
            }`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              pickFile(event.dataTransfer.files[0] ?? null);
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="modules-file-input"
              onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
            />

            {file ? (
              <>
                <FileText size={18} aria-hidden="true" />
                <span className="modules-drop-name">{file.name}</span>
                <span className="modules-drop-size">
                  {formatBytes(file.size)}
                </span>
              </>
            ) : (
              <>
                <UploadCloud size={18} aria-hidden="true" />
                <span className="modules-drop-name">
                  Перетащите PDF или выберите файл
                </span>
                <span className="modules-drop-size">до 40 МБ</span>
              </>
            )}
          </label>

          <div className="modules-fields">
            <label className="modules-field">
              <span>Название</span>
              <input
                type="text"
                value={title}
                maxLength={160}
                placeholder="Например: Эссе — структура и связки"
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>

            <label className="modules-field">
              <span>Заметка</span>
              <input
                type="text"
                value={note}
                maxLength={500}
                placeholder="Необязательно"
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
          </div>

          <div className="modules-upload-actions">
            <button
              type="button"
              className="modules-btn modules-btn--primary"
              onClick={() => void upload()}
              disabled={!file || uploading}
            >
              {uploading ? (
                <Loader2 size={15} className="modules-spin" aria-hidden="true" />
              ) : (
                <UploadCloud size={15} aria-hidden="true" />
              )}
              {uploading ? "Загружаем…" : "Загрузить"}
            </button>
          </div>

          <audio ref={clickRef} preload="auto" />
        </section>
      ) : null}

      {loading ? (
        <p className="modules-empty">Загружаем библиотеку…</p>
      ) : error ? (
        <p className="modules-empty">{error}</p>
      ) : modules.length === 0 ? (
        <p className="modules-empty">
          Пока пусто.{" "}
          {isAdmin
            ? "Загрузите первый PDF выше."
            : "Разработчик ещё не добавил материалы."}
        </p>
      ) : (
        <ul className="modules-list">
          {modules.map((module) => (
            <li className="modules-item" key={module.id}>
              <button
                type="button"
                className="modules-open"
                onClick={() => setOpen(module)}
              >
                <span className="modules-icon" aria-hidden="true">
                  <BookOpen size={16} />
                </span>

                <span className="modules-text">
                  <span className="modules-title">{module.title}</span>

                  {module.note ? (
                    <span className="modules-note">{module.note}</span>
                  ) : null}
                </span>

                <span className="modules-meta">
                  {module.pages ? (
                    <span>{module.pages} стр.</span>
                  ) : null}
                  <span>{formatBytes(module.bytes)}</span>
                </span>
              </button>

              {isAdmin ? (
                <button
                  type="button"
                  className="modules-remove"
                  onClick={() => void remove(module)}
                  title="Удалить"
                  aria-label={`Удалить ${module.title}`}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {open ? (
        <PdfReader
          key={open.id}
          id={open.id}
          title={open.title}
          onClose={() => setOpen(null)}
          onPages={(pages) => rememberPages(open, pages)}
        />
      ) : null}
    </div>
  );
}
