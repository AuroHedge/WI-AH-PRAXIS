/// <reference types="vite/client" />

declare module "*.css" {
  const content: { [className: string]: string };
  export default content;
}

/** Injected by `vite.config.ts`; true only for a Vercel build. */
declare const __VERCEL__: boolean;
