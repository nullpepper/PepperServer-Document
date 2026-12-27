import { defineConfig } from 'vite';
import path from 'node:path';
import { loadWiki } from './src/content.mjs';
import { wikiAssets } from './scripts/wiki-assets.mjs';
import { protectImages } from './scripts/protect-images.mjs';
import { categories, legacyKeys, site, storageKeys } from './src/config.js';
import { animationMode, themeMode } from './src/appearance.js';
import { brandMark, escape as e } from './src/icons.js';

const base = process.env.WIKI_BASE_PATH || '/';

export default defineConfig({
  base,
  // Vite replaces the default deny list when a custom one is provided.
  server: { fs: { deny: [
    '.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**',
    '**/private-images/**',
  ] } },
  plugins: [site.protectImages === true && protectImages(), {
    name: 'wiki-content',
    transformIndexHtml(html) {
      const theme = themeMode(site.theme);
      const animations = animationMode(site.animations);
      const root = `<html lang="zh-CN" data-theme="${theme}" data-animations="${animations}" style="--accent:${e(site.accent)}">`;
      html = html.replace('<html lang="zh-CN">', () => root);
      html = html.replace('<!--wiki-brand-->', () => `${brandMark(base, 56)}<strong>${e(site.title)}</strong>`);
      html = html.replace('</head>', () => `  <link rel="preload" href="${e(base)}wiki-data.json" as="fetch" crossorigin>\n  </head>`);
      if (site.author) html = html.replace('</head>', () => `  <meta name="author" content="${e(site.author)}" />\n  </head>`);
      if (theme !== 'auto') return html;

      // Restore a manual choice before the first paint, even while the bundle loads.
      const keys = [storageKeys.theme, legacyKeys[storageKeys.theme]].filter(Boolean);
      const themeValue = keys.map((key) => `localStorage.getItem(${JSON.stringify(key).replaceAll('<', '\\u003c')})`).join('??');
      return {
        html,
        tags: [{
          tag: 'script', injectTo: 'head-prepend',
          children: `try{const t=JSON.parse(${themeValue});if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch{}`,
        }],
      };
    },
    configureServer(server) {
      let files;
      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?')[0] || '';
        if (!pathname.startsWith(base)) return next();
        const file = pathname.slice(base.length);
        if (!/^(?:wiki-data|wiki-search|(?:wiki\/[^/]+|about)\/body)\.json$/.test(file)) return next();
        try {
          if (!files) {
            const { entries, about } = loadWiki({ dir: path.resolve('content'), categories, base, minecraft: site.minecraft, protectImages: site.protectImages });
            files = wikiAssets(entries, about);
          }
          const data = files.get(decodeURIComponent(file));
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          if (!data) res.statusCode = 404;
          res.end(JSON.stringify(data ?? { error: '词条不存在' }));
        } catch (error) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: error.message }));
        }
      });
      server.watcher.add(path.resolve('content'));
      server.watcher.on('all', (event, file) => {
        if (['add', 'change', 'unlink'].includes(event) && file.endsWith('.md')) {
          files = undefined;
          server.ws.send({ type: 'full-reload' });
        }
      });
    },
  }],
  publicDir: 'public',
  build: { outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 4096 },
});
