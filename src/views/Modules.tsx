import { useCallback, useEffect, useState } from "react";
import { BookOpen, FolderOpen } from "lucide-react";

import { ApiError, api } from "../lib/api";
import type { ModulePdf } from "../lib/api";

import PdfReader from "../components/PdfReader/PdfReader";

import "./Modules.css";

/**
 * Module library.
 *
 * Read-only by design. The library is a folder on the server — filename is the
 * title, subfolder chain is the tag — so there is no upload form, no delete
 * button and no admin role anywhere in the product. A file appears here because
 * it exists on disk, and disappears when it is removed.
 *
 * Grouped by tag because that is the only ordering the folder can express: a
 * subfolder reads as a section, and loose files collect under «Без раздела».
 */

const UNTAGGED = "Без раздела";

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} Б`;

  const mb = bytes / (1024 * 1024);

  if (mb >= 1) return `${mb.toFixed(mb >= 10 ? 0 : 1)} МБ`;

  return `${Math.round(bytes / 1024)} КБ`;
}

export default function Modules() {
  const [modules, setModules] = useState<ModulePdf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<ModulePdf | null>(null);

  // The library only learns a file's page count by opening it. Report it once
  // so the list can show «12 стр.» next time without parsing the PDF again. The
  // reader is already usable at that point, so a failed write is not worth
  // interrupting reading over.
  const rememberPages = useCallback((module: ModulePdf, pages: number) => {
    if (module.pages === pages) return;

    setModules((list) =>
      list.map((item) => (item.id === module.id ? { ...item, pages } : item))
    );

    void api.setModulePages(module.id, pages).catch(() => {
      // A missing hint in the list, nothing more.
    });
  }, []);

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

  /* ------------------------------------------------------------ render */

  // Preserve the server's tag-then-title order while grouping.
  const sections: { tag: string; files: ModulePdf[] }[] = [];

  for (const module of modules) {
    const tag = module.tag || UNTAGGED;
    const last = sections[sections.length - 1];

    if (last && last.tag === tag) {
      last.files.push(module);
    } else {
      sections.push({ tag, files: [module] });
    }
  }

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

      {loading ? (
        <p className="modules-empty">Загружаем библиотеку…</p>
      ) : error ? (
        <p className="modules-empty">{error}</p>
      ) : modules.length === 0 ? (
        <p className="modules-empty">
          Пока пусто. Материалы появятся здесь, когда их добавят.
        </p>
      ) : (
        sections.map((section) => (
          <section className="modules-section" key={section.tag}>
            <h2 className="modules-section-head">
              <FolderOpen size={13} aria-hidden="true" />
              {section.tag}
            </h2>

            <ul className="modules-list">
              {section.files.map((module) => (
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
                    </span>

                    <span className="modules-meta">
                      {module.pages ? (
                        <span>{module.pages} стр.</span>
                      ) : null}
                      <span>{formatBytes(module.bytes)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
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
