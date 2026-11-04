import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  /**
   * `VERCEL=1` is set by Vercel for the whole build. Baking it in as a
   * compile-time constant lets the app skip the analytics component on the
   * self-hosted deployment, where `/_vercel/insights/script.js` does not exist
   * and would only produce a 404 against the SPA fallback.
   */
  define: {
    __VERCEL__: JSON.stringify(process.env.VERCEL === '1'),
  },

  server: {
    // The auth/progress API lives in server/ and runs separately in dev.
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: false,
      },
    },
  },
})
