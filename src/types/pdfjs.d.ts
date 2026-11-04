/**
 * pdf.js ships its ESM bundles without type declarations for the deep build
 * paths, while the package root does declare the API. Re-export the root types
 * for the two specifiers `lib/pdf.ts` imports.
 */

declare module "pdfjs-dist/build/pdf.min.mjs" {
  export * from "pdfjs-dist";
}

declare module "pdfjs-dist/build/pdf.worker.min.mjs?url" {
  const url: string;
  export default url;
}
