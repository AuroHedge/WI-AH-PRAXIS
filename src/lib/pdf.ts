/**
 * pdf.js loader.
 *
 * The engine is imported lazily: a 400 KB parser and its worker have no
 * business in the main bundle for students who never open a module. Vite turns
 * the dynamic import into its own chunk, so the cost is paid on first open and
 * cached after that.
 *
 * The worker is a URL import rather than `GlobalWorkerOptions.workerSrc`
 * pointing at a CDN: the CSP is `script-src 'self'`, and same-origin is also
 * what keeps the file working offline.
 */

import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

type PdfModule = typeof import("pdfjs-dist");

let engine: Promise<PdfModule> | null = null;

export function loadPdfJs(): Promise<PdfModule> {
  if (!engine) {
    engine = import("pdfjs-dist/build/pdf.min.mjs").then((module) => {
      module.GlobalWorkerOptions.workerSrc = workerUrl;

      return module;
    });
  }

  return engine;
}

export type PdfDocument = Awaited<
  ReturnType<PdfModule["getDocument"]>["promise"]
>;
