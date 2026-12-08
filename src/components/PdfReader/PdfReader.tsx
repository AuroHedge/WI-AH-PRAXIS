import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
} from "lucide-react";

import { moduleFileUrl, staticModuleFileUrl } from "../../lib/api";
import { formatClock, useFocus } from "../../lib/focusStore";
import { loadPdfJs } from "../../lib/pdf";
import type { PdfDocument } from "../../lib/pdf";

import "./PdfReader.css";

/**
 * The module reader.
 *
 * In-house chrome around pdf.js: pdf.js rasterises a page to a canvas, and
 * everything else here is ours — the toolbar, the scroll position, the page
 * field, zoom, fit-to-width, full screen and the keyboard map.
 *
 * Pages render on demand. A 40 MB scan would stall the tab if it painted every
 * page up front, so each page gets a placeholder of the right height and is
 * drawn when an IntersectionObserver says it is near the viewport. Nothing is
 * re-rendered on scroll; a page that has been drawn stays a bitmap.
 *
 * The device pixel ratio is folded into the canvas size while the CSS size
 * stays in layout pixels, which is what keeps text sharp on a retina screen
 * instead of softly upscaled.
 */

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.15;

/** How far outside the viewport a page starts rendering, in CSS pixels. */
const PRELOAD_MARGIN = "600px 0px";

type Props = {
  id: string;
  title: string;
  /**
   * Where the bytes come from. A committed file in `public/modules` is served
   * statically from the CDN; a developer's disk file is streamed through
   * `/api/modules/:id/file`. Passed in rather than derived from `id`, because
   * the same relative path can exist in both libraries and only the caller
   * knows which one this row came from.
   */
  source: "static" | "disk";
  onClose: () => void;
  /**
   * Reports the page count once the file opens. The library caches it so the
   * list can show «12 стр.» without re-parsing the PDF on every visit.
   */
  onPages?: (pages: number) => void;
};

export default function PdfReader({ id, title, source, onClose, onPages }: Props) {
  const [doc, setDoc] = useState<PdfDocument | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [page, setPage] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [fitWidth, setFitWidth] = useState(true);

  // The reader covers the whole viewport, so the sidebar's clock is behind it.
  // Reading is one of the things the timer is for, so the toolbar carries its
  // own copy rather than making the student close the file to check the time.
  const focus = useFocus();

  const shellRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pagerRef = useRef<HTMLInputElement | null>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  // The page-count reporter is usually an inline arrow, so a new identity every
  // parent render. Reading it through a ref keeps the load effect keyed on the
  // file alone — otherwise opening a PDF would restart its download each time
  // the library re-rendered. The sync happens in an effect, not during render.
  const pagesRef = useRef(onPages);

  useEffect(() => {
    pagesRef.current = onPages;
  }, [onPages]);

  /* ------------------------------------------------------------ load */

  useEffect(() => {
    let cancelled = false;

    // No state resets here: the reader is mounted per file (see Modules.tsx),
    // so `doc`, `page` and `pageCount` already start empty. Resetting them
    // synchronously in an effect would just cascade a second render.

    const url = source === "static" ? staticModuleFileUrl(id) : moduleFileUrl(id);

    loadPdfJs()
      .then((pdfjs) =>
        pdfjs.getDocument({
          url,
          // Same-origin: the session cookie is enough, and pdf.js would
          // otherwise refuse to fetch without explicit credentials.
          withCredentials: true,
        }).promise
      )
      .then((loaded) => {
        if (cancelled) {
          void loaded.destroy();
          return;
        }

        setDoc(loaded);
        setPageCount(loaded.numPages);
        pagesRef.current?.(loaded.numPages);
      })
      .catch((cause) => {
        // A reader that only says "failed" is undebuggable. The console keeps
        // the engine's own reason (worker blocked, corrupt file, 404) while the
        // reader shows one sentence the student can act on.
        console.error("[pdf] open failed", cause);

        if (!cancelled) setError("Не удалось открыть файл");
      });

    return () => {
      cancelled = true;
    };
  }, [id, source]);

  /* --------------------------------------------------------- fullscreen */

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));

    document.addEventListener("fullscreenchange", onChange);

    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }

    void shellRef.current?.requestFullscreen?.();
  }, []);

  /* ------------------------------------------------------------- zoom */

  const clampZoom = (value: number) =>
    Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(value.toFixed(2))));

  const zoomBy = useCallback((delta: number) => {
    setFitWidth(false);
    setZoom((value) => clampZoom(value + delta));
  }, []);

  /* ------------------------------------------------------ page jumping */

  const goToPage = useCallback(
    (target: number) => {
      if (!pageCount) return;

      const safe = Math.min(pageCount, Math.max(1, Math.round(target)));
      const element = pageRefs.current.get(safe);

      if (!element) return;

      element.scrollIntoView({ block: "start", behavior: "smooth" });
      setPage(safe);
    },
    [pageCount]
  );

  /* --------------------------------------------------- scroll position */

  /**
   * Which page is on screen. Measured from the scroll container's top rather
   * than with IntersectionObserver thresholds: with pages of wildly different
   * heights a ratio test reports the wrong one, while "closest to the top edge"
   * matches what the reader sees.
   */
  useEffect(() => {
    const container = scrollRef.current;

    if (!container || !pageCount) return;

    let frame = 0;

    const measure = () => {
      frame = 0;

      const top = container.getBoundingClientRect().top;
      let best = 1;
      let bestDistance = Infinity;

      for (const [number, element] of pageRefs.current) {
        const distance = Math.abs(
          element.getBoundingClientRect().top - top - 8
        );

        if (distance < bestDistance) {
          bestDistance = distance;
          best = number;
        }
      }

      setPage(best);
    };

    const onScroll = () => {
      if (frame) return;

      frame = requestAnimationFrame(measure);
    };

    container.addEventListener("scroll", onScroll, { passive: true });
    measure();

    return () => {
      container.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pageCount, zoom, fitWidth]);

  /* ------------------------------------------------------- keyboard map */

  /**
   * The reader is a full-screen dialog, so it is the one place where bare keys
   * are unambiguously about the document: there is no text to type into and no
   * page behind it competing for the same keys. That makes a real reading map
   * viable instead of a few convenience bindings.
   *
   * The callbacks are read through a ref and the listener is bound once. Every
   * one of them is a fresh identity on most renders — `onClose` is an inline
   * arrow in the library list — so keying the effect on them would unbind and
   * rebind a window listener on every scroll frame that moved the page counter.
   *
   * Keys that the browser or the OS owns are left alone: a modifier means the
   * student wants Ctrl+`+` to zoom the *page*, not the document, and the print
   * dialog must not be intercepted. The page-number field keeps its own keys,
   * which is why `INPUT` is excluded rather than special-cased per key.
   */
  const keys = useRef({
    page,
    pageCount,
    goToPage,
    zoomBy,
    onClose,
    toggleFullscreen,
    focusPager: () => {},
  });

  // Written after every render, before any key can fire, so the handler always
  // sees current values. (`react-hooks/refs` forbids doing this during render.)
  useEffect(() => {
    keys.current = {
      page,
      pageCount,
      goToPage,
      zoomBy,
      onClose,
      toggleFullscreen,
      focusPager: () => pagerRef.current?.focus(),
    };
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;

      if (target?.isContentEditable) return;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      const k = keys.current;
      const lower = event.key.toLowerCase();

      switch (lower) {
        case "arrowright":
        case "pagedown":
        case "j":
          event.preventDefault();
          k.goToPage(k.page + 1);
          break;
        case "arrowleft":
        case "pageup":
        case "k":
          event.preventDefault();
          k.goToPage(k.page - 1);
          break;
        case "home":
          event.preventDefault();
          k.goToPage(1);
          break;
        case "end":
          event.preventDefault();
          k.goToPage(k.pageCount);
          break;
        case "+":
        case "=":
          event.preventDefault();
          k.zoomBy(ZOOM_STEP);
          break;
        case "-":
        case "_":
          event.preventDefault();
          k.zoomBy(-ZOOM_STEP);
          break;
        // Fit-to-width and 100% are different intentions, so 0 and 1 are not
        // the same key: one fills the column, the other is a true 1:1 page.
        case "0":
          event.preventDefault();
          setFitWidth(true);
          break;
        case "1":
          event.preventDefault();
          setFitWidth(false);
          setZoom(1);
          break;
        case "f":
          event.preventDefault();
          k.toggleFullscreen();
          break;
        case "g":
          event.preventDefault();
          k.focusPager();
          break;
        case "escape":
          // In full screen, Escape is the browser's own exit gesture; closing
          // the file as well would skip a step the student did not ask for.
          if (!document.fullscreenElement) k.onClose();
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const percent = Math.round(zoom * 100);

  return (
    <div className="pdf-reader" ref={shellRef} role="dialog" aria-label={title}>
      <header className="pdf-bar">
        <button
          type="button"
          className="pdf-btn pdf-btn--ghost"
          onClick={onClose}
          title="Закрыть (Esc)"
          aria-label="Закрыть"
        >
          <ArrowLeft size={17} aria-hidden="true" />
        </button>

        <div className="pdf-title" title={title}>
          {title}
        </div>

        {/* The focus clock, because the rail's copy is hidden behind this
            overlay. Reading is what the timer is for; making the student close
            the file to check it would defeat the point. */}
        <div
          className={`pdf-timer${focus.running ? " is-running" : ""}${
            focus.remaining > 0 && focus.remaining <= 60 ? " is-low" : ""
          }${focus.remaining > 0 && focus.remaining <= 30 ? " is-critical" : ""}`}
          title={focus.mode === "pomodoro" ? "Помодоро" : "Сессия"}
        >
          <button
            type="button"
            className="pdf-timer-btn"
            onClick={focus.running ? focus.pause : focus.start}
            aria-label={focus.running ? "Пауза" : "Запустить таймер"}
            title={focus.running ? "Пауза" : "Запустить таймер"}
          >
            {focus.running ? (
              <Pause size={11} aria-hidden="true" />
            ) : (
              <Play size={11} aria-hidden="true" />
            )}
          </button>

          <span className="pdf-timer-time">
            {formatClock(
              focus.remaining === 0 ? focus.minutes * 60 : focus.remaining
            )}
          </span>

          <span className="pdf-timer-mode" aria-hidden="true">
            {focus.mode === "pomodoro" ? "помодоро" : "сессия"}
          </span>
        </div>

        <div className="pdf-tools">
          <button
            type="button"
            className="pdf-btn"
            onClick={() => goToPage(page - 1)}
            disabled={page <= 1}
            title="Предыдущая страница (←, K)"
            aria-label="Предыдущая страница"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>

          <div className="pdf-pager">
            <input
              className="pdf-pager-input"
              ref={pagerRef}
              type="number"
              min={1}
              max={pageCount || 1}
              value={page}
              aria-label="Страница"
              title="Страница (G)"
              onChange={(event) => {
                const next = Number(event.target.value);

                if (Number.isFinite(next) && next >= 1 && next <= pageCount) {
                  goToPage(next);
                }
              }}
            />

            <span className="pdf-pager-total">/ {pageCount || "—"}</span>
          </div>

          <button
            type="button"
            className="pdf-btn"
            onClick={() => goToPage(page + 1)}
            disabled={!pageCount || page >= pageCount}
            title="Следующая страница (→, J)"
            aria-label="Следующая страница"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>

          <span className="pdf-divider" aria-hidden="true" />

          <button
            type="button"
            className="pdf-btn"
            onClick={() => zoomBy(-ZOOM_STEP)}
            disabled={zoom <= MIN_ZOOM}
            title="Уменьшить (−)"
            aria-label="Уменьшить"
          >
            <Minus size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`pdf-zoom${fitWidth ? " is-fit" : ""}`}
            onClick={() => setFitWidth((value) => !value)}
            title="По ширине (0) · 100% (1)"
          >
            {fitWidth ? "по ширине" : `${percent}%`}
          </button>

          <button
            type="button"
            className="pdf-btn"
            onClick={() => zoomBy(ZOOM_STEP)}
            disabled={zoom >= MAX_ZOOM}
            title="Увеличить (+)"
            aria-label="Увеличить"
          >
            <Plus size={15} aria-hidden="true" />
          </button>

          <span className="pdf-divider" aria-hidden="true" />

          <a
            className="pdf-btn pdf-download"
            href={source === "static" ? staticModuleFileUrl(id) : moduleFileUrl(id)}
            download={`${title}.pdf`}
            title="Скачать"
            aria-label="Скачать"
          >
            <Download size={16} aria-hidden="true" />
          </a>

          <button
            type="button"
            className="pdf-btn pdf-fullscreen"
            onClick={toggleFullscreen}
            title={
              fullscreen ? "Выйти из полного экрана (F)" : "На весь экран (F)"
            }
            aria-label={
              fullscreen ? "Выйти из полного экрана" : "На весь экран"
            }
          >
            {fullscreen ? (
              <Minimize2 size={16} aria-hidden="true" />
            ) : (
              <Maximize2 size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <div className="pdf-scroll" ref={scrollRef}>
        {error ? (
          <div className="pdf-state">{error}</div>
        ) : !doc ? (
          <div className="pdf-state">
            <span className="pdf-spinner" aria-hidden="true" />
            Открываем файл…
          </div>
        ) : (
          <div className={`pdf-pages${fitWidth ? " is-fit" : ""}`}>
            {Array.from({ length: pageCount }, (_, index) => (
              <PdfPage
                key={index + 1}
                doc={doc}
                number={index + 1}
                zoom={zoom}
                fitWidth={fitWidth}
                register={(element) => {
                  if (element) {
                    pageRefs.current.set(index + 1, element);
                  } else {
                    pageRefs.current.delete(index + 1);
                  }
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- page */

type PageProps = {
  doc: PdfDocument;
  number: number;
  zoom: number;
  fitWidth: boolean;
  register: (element: HTMLDivElement | null) => void;
};

/**
 * One page.
 *
 * Two sizes to keep straight: the *viewport* size at zoom 1 (from pdf.js, in
 * PDF points) drives the placeholder's aspect ratio, and the *render* size is
 * the viewport scaled by zoom and device pixel ratio. Hold the same ratio in
 * the placeholder so the scroll height does not jump when the bitmap lands.
 */
function PdfPage({ doc, number, zoom, fitWidth, register }: PageProps) {
  const holderRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTask = useRef<{ cancel: () => void } | null>(null);

  const [baseSize, setBaseSize] = useState<{ width: number; height: number } | null>(
    null
  );
  const [drawn, setDrawn] = useState(false);
  const [visible, setVisible] = useState(false);

  // Page geometry, once. `getViewport({ scale: 1 })` is the size at 100%.
  useEffect(() => {
    let cancelled = false;

    doc.getPage(number).then((page) => {
      if (cancelled) return;

      const viewport = page.getViewport({ scale: 1 });

      setBaseSize({ width: viewport.width, height: viewport.height });
    });

    return () => {
      cancelled = true;
    };
  }, [doc, number]);

  // Render only when the page is near the viewport.
  useEffect(() => {
    const element = holderRef.current;

    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setVisible(true);
      },
      { rootMargin: PRELOAD_MARGIN }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  // Draw. Re-runs on zoom; the previous task is cancelled first so a fast
  // pinch does not leave two renders fighting over one canvas.
  useEffect(() => {
    if (!visible || !baseSize) return;

    const canvas = canvasRef.current;

    if (!canvas) return;

    let cancelled = false;

    const scale = fitWidth ? undefined : zoom;

    doc.getPage(number).then((page) => {
      if (cancelled) return;

      const unit = page.getViewport({ scale: 1 });
      const ratio = Math.min(window.devicePixelRatio || 1, 2);

      // Fit-width resolves against the actual column width at render time, so
      // a resized window re-fits instead of leaving a page at the old width.
      const holder = holderRef.current;
      const available = holder?.clientWidth ?? unit.width;
      const fitScale = available > 0 ? available / unit.width : 1;

      const cssScale = scale ?? fitScale;

      const viewport = page.getViewport({ scale: cssScale * ratio });

      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${Math.floor(viewport.width / ratio)}px`;
      canvas.style.height = `${Math.floor(viewport.height / ratio)}px`;

      renderTask.current?.cancel();

      const task = page.render({
        canvas,
        canvasContext: canvas.getContext("2d")!,
        viewport,
      });

      renderTask.current = task;

      task.promise
        .then(() => {
          if (!cancelled) setDrawn(true);
        })
        .catch(() => {
          // A cancelled render rejects by design; a real failure leaves the
          // placeholder in place rather than blanking the page.
        });
    });

    return () => {
      cancelled = true;
      renderTask.current?.cancel();
    };
  }, [visible, baseSize, zoom, fitWidth, doc, number]);

  const aspect = baseSize ? baseSize.height / baseSize.width : 1.414;

  const placeholder = useMemo(
    () => ({
      aspectRatio: `1 / ${aspect}`,
    }),
    [aspect]
  );

  return (
    <div
      className={`pdf-page${drawn ? " is-drawn" : ""}`}
      ref={(element) => {
        holderRef.current = element;
        register(element);
      }}
      style={placeholder}
      data-page={number}
    >
      <canvas ref={canvasRef} aria-label={`Страница ${number}`} />
      <span className="pdf-page-number" aria-hidden="true">
        {number}
      </span>
    </div>
  );
}
