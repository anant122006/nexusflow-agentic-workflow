import { defineConfig } from 'vite';

// Keep the standalone Forge app independent of the parent site's Vite and Tailwind setup.
export default defineConfig({
  css: { postcss: { plugins: [] } }
});
