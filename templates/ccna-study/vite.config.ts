import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// The app reads the course box (../../courses/ccna-200-301-v2/*.md) at build time,
// so the dev server must be allowed to serve files from the repo root.
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

// Progress lives in localStorage, which is per-origin. Pin the port (and fail if it's
// taken) so dev and preview always share one origin and one copy of the learner's state.
const PORT = 5173;

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@alter/shared': fileURLToPath(new URL('../shared/src/index.ts', import.meta.url)),
    },
  },
  server: { port: PORT, strictPort: true, fs: { allow: [repoRoot] } },
  preview: { port: PORT, strictPort: true },
});
