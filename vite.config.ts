import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

// Relative base so the same build works on GitHub Pages sub-paths, Vercel, Netlify or any static host.
export default defineConfig({
  base: './',
  plugins: [react(), tailwind()],
  define: { __BUILD__: JSON.stringify(new Date().toISOString()) },
  // Older targets so phones from 2019 onward can open it.
  build: { chunkSizeWarningLimit: 1200, target: ['es2019', 'safari13', 'chrome80', 'firefox78'], cssTarget: ['safari13', 'chrome80'] },
});
