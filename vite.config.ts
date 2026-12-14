import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

// Relative base so the same build works on GitHub Pages sub-paths, Vercel, Netlify or any static host.
export default defineConfig({
  base: './',
  plugins: [react(), tailwind()],
  build: { chunkSizeWarningLimit: 1200 },
});
