import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { games, validateCatalog } from './games/catalog.js';

const path = relative => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  // One root server serves the landing page and every game workspace.
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: {
        catalog: path('./index.html'),
        ...Object.fromEntries(validateCatalog(games).map(game => [game.id, path(`./games/${game.id}/index.html`)])),
      },
    },
  },
});
