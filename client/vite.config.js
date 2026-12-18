import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the React app runs on :5173 and Vite forwards /api to the Express server on :5000,
// so the browser sees one origin (cookies work, no CORS needed). In production Express serves the built files.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': { target: process.env.API_URL || 'http://localhost:5000', changeOrigin: false } } },
  build: { outDir: 'dist', sourcemap: false },
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.js', css: false },
});
