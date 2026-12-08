import { useCallback, useEffect, useState } from "react";
import { BookOpen, FolderOpen } from "lucide-react";

import { api, listStaticModules } from "../lib/api";
import type { ModulePdf } from "../lib/api";

import PdfReader from "../components/PdfReader/PdfReader";

import "./Modules.css";

/**
 * Module library.
 *
 * Read-only by design. There is no upload form, no delete button and no admin
 * role anywhere in the product.
 *
 * Material comes from **two** sources, and the page is where they are merged:
 *
 * - `public/modules` — PDFs committed as content, catalogued in
 *   `public/modules/manifest.json` and served from the CDN. This is the library
 *   a tester sees on Vercel, where there is no server volume.
 * - `DATA_DIR/modules` — a developer's own folder, listed by `/api/modules` and
 *   streamed through it. It is empty on Vercel, and that is normal.
 *
 * Both use the same contract — filename is the title, subfolder chain is the
 * tag — so neither needs special-casing in the list. Grouped by tag because that
 * is the only ordering a folder can express: a subfolder reads as a section, and
 * loose files collect under «Без раздела».
 */

const UNTAGGED = "Без раздела";

/**
 * Merge the two catalogues.
 *
 * A committed file and a local file with the same id are the same document, and
 * the local one is the copy being iterated on — so it wins. Without this, a
 * developer editing `server/data/modules` would see their work shadowed by the
 * build's copy.
 */
function merge(disk: ModulePdf[], committed: ModulePdf[]): ModulePdf[] {
  const byId = new Map<string, ModulePdf>();

  for (const module of committed) byId.set(module.id, module);
  for (const module of disk) byId.set(module.id, module);

  const merged = [...byId.values()];

  merged.sort((a, b) => {
    if (a.tag !== b.tag) return a.tag.localeCompare(b.tag, "ru");
    return a.title.localeCompare(b.title, "ru");
  });

  return merged;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} Б`;

  const mb = bytes / (1024 * 1024);

  if (mb >= 1) return `${mb.toFixed(mb >= 10 ? 0 : 1)} МБ`;

  return `${Math.round(bytes / 1024)} КБ`;
}

export default function Modules() {
  const [modules, setModules] = useState<ModulePdf[]>([]);
  const [loading, setLoading] = useState(true);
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

    // Only the disk library takes reports; a committed file's count is a build
    // fact from the manifest.
    if (module.source !== "disk") return;

    void api.setModulePages(module.id, pages).catch(() => {
      // A missing hint in the list, nothing more.
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    // Both fetches always resolve; a missing disk library is empty, not failed.
    Promise.all([
      api.listModules().catch(() => [] as ModulePdf[]),
      listStaticModules(),
    ]).then(([disk, committed]) => {
      if (cancelled) return;

      setModules(merge(disk, committed));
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
          source={open.source}
          title={open.title}
          onClose={() => setOpen(null)}
          onPages={(pages) => rememberPages(open, pages)}
        />
      ) : null}
    </div>
  );
}
