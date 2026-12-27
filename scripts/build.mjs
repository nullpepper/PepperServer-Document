import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { wikiAssets } from './wiki-assets.mjs';
import { loadWiki } from '../src/content.mjs';
import { aboutTitle, categories, site } from '../src/config.js';
import { pageTitle, renderApp } from '../src/render.js';
import { escape as e } from '../src/icons.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.WIKI_BASE_PATH || '/';
if (!base.startsWith('/') || !base.endsWith('/') || /[?#\\\s]/.test(base) || base.includes('//') || base.split('/').includes('..')) {
  throw new Error('WIKI_BASE_PATH must be an absolute directory path such as / or /my-wiki/.');
}
const { entries, about } = loadWiki({ dir: path.join(root, 'content'), categories, base, minecraft: site.minecraft, protectImages: site.protectImages });

await build({ configFile: path.join(root, 'vite.config.js'), root });

const dist = path.join(root, 'dist');
await fs.copyFile(path.join(root, 'LICENSE'), path.join(dist, 'license.txt'));
const template = await fs.readFile(path.join(dist, 'index.html'), 'utf8');
const routes = [
  { route: '', description: site.description },
  ...categories.map((cat) => ({ route: `category/${cat.id}`, title: cat.title, description: cat.description })),
  ...entries.map((entry) => ({ route: `wiki/${entry.slug}`, title: entry.title, description: entry.summary })),
  { route: 'updates', title: '最近更新' },
  { route: 'saved', title: '我的收藏' },
  { route: 'journey', title: '冒险清单' },
  { route: 'about', title: aboutTitle(), description: about.summary },
];
function pageHtml({ route, title, description }) {
  const content = renderApp({ route, entries, base, about, protectImages: site.protectImages });
  const fullTitle = e(pageTitle(title));
  const html = template
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${fullTitle}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${e(description || site.description)}" />`)
    .replace(/<div id="app">[\s\S]*?<\/div>\s*(?=<\/body>)/, () => `<div id="app">${content}</div>`)
    .replace('</head>', () => `<meta property="og:site_name" content="${e(site.title)}" /><meta property="og:title" content="${fullTitle}" /><meta property="og:description" content="${e(description || site.description)}" /></head>`);
  if (!html.includes('<main id="main-content"') || html.includes('<div class="boot">')) throw new Error(`Static rendering failed: ${route}`);
  return html;
}
for (const page of routes) {
  const routeDir = path.join(dist, page.route);
  await fs.mkdir(routeDir, { recursive: true });
  await fs.writeFile(path.join(routeDir, 'index.html'), pageHtml(page), 'utf8');
}
for (const [name, data] of wikiAssets(entries, about)) {
  await fs.writeFile(path.join(dist, name), JSON.stringify(data), 'utf8');
}

// 兼容旧版 VitePress 路径（/<slug>.html）与 PepperBotAgent PlayerDocs 爬虫同步：
// 浏览器访问自动跳转到 /wiki/<slug>/，静态解析器可直接读取 main .vp-doc 全文与导航链接。
const legacyNav = entries.map((item) => `<a href="${e(base)}${e(item.slug)}.html">${e(item.title)}</a>`).join('\n');
for (const entry of entries) {
  const targetUrl = `${base}wiki/${entry.slug}/`;
  const legacyHtml = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${e(pageTitle(entry.title))}</title>
  <meta name="description" content="${e(entry.summary || site.description)}" />
  <link rel="canonical" href="${e(targetUrl)}" />
  <meta http-equiv="refresh" content="0;url=${e(targetUrl)}" />
</head>
<body>
  <nav>${legacyNav}</nav>
  <main>
    <div class="vp-doc">
      <h1>${e(entry.title)}</h1>
      ${entry.html}
    </div>
  </main>
  <script>location.replace(${JSON.stringify(targetUrl)});</script>
</body>
</html>`;
  await fs.writeFile(path.join(dist, `${entry.slug}.html`), legacyHtml, 'utf8');
}

await fs.writeFile(path.join(dist, '404.html'), pageHtml({ route: '404', title: '页面不存在' }), 'utf8');
await fs.writeFile(path.join(dist, '.nojekyll'), '', 'utf8');
console.log(`Built ${entries.length} entries, ${routes.length} static pages, and ${entries.length} legacy .html compat pages at ${base}`);
