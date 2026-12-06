import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { handleExportPdfRequest } from './api/export-pdf';

/**
 * Local Vite dev middleware exposing `/api/export-pdf` so on-demand backend PDF generation
 * works identically during local development (`npm run dev`) and in Vercel production.
 */
function localApiPlugin(): Plugin {
  return {
    name: 'local-pdf-export-api',
    configureServer(server) {
      server.middlewares.use('/api/export-pdf', (req, res) => {
        void handleExportPdfRequest(req, res);
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), localApiPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
