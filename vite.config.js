import { defineConfig } from 'vite';
import { writePages } from './scripts/pages.mjs';

const pages = await writePages();

export default defineConfig({
  appType: 'mpa',
  build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: pages } },
  plugins: [{
    name: 'language-pages',
    configureServer(server) {
      server.watcher.on('change', async (file) => {
        if (/i18n|templates|sections\.mjs|games.*\.json|site\.config\.json|jams\.json/.test(file)) {
          try { await writePages(); server.ws.send({ type: 'full-reload' }); } catch (error) { server.config.logger.error(`Pages not written: ${error.stack}`); }
        }
      });
    },
  }],
});
