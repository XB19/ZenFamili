import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** Navigateur le plus ancien visé : le WebView Chromium 83 des émulateurs
 * Android 11 (API 30), sans Chrome. Le code récent y est transpilé. */
const LEGACY_TARGET = 'chrome83';

export default defineConfig({
  base: './',
  plugins: [react()],
  oxc: { target: LEGACY_TARGET },
  optimizeDeps: { rolldownOptions: { transform: { target: LEGACY_TARGET } } },
  build: { target: LEGACY_TARGET },
});
