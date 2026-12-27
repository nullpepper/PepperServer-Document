import { site, categories, aboutTitle } from './config.js';
import { themeMode } from './appearance.js';
import { imageResolver } from './image-path.js';
import { brandMark, icon, escape as e, imageTag } from './icons.js';
import { renderCollection, renderArticle, renderJourney, renderAbout, checklist, saveButton, entryIcon } from './pages.js';

export function pageTitle(heading) {
  if (heading) return `${heading} · ${site.title}`;
  return site.game ? `${site.title} · ${site.game} Wiki` : site.title;
}

function navItem(title, name, href, active, count) {
  return `<a class="nav-item${active ? ' active' : ''}" href="${e(href)}"${active ? ' aria-current="page"' : ''}>
    ${icon(name, '', 18)}<span>${e(title)}</span>${count ? `<span class="nav-count">${count}</span>` : ''}
  </a>`;
}

function sidebar(route, category, base, saved) {
  return `<aside class="sidebar" id="sidebar">
    <a class="brand" href="${base}">${brandMark(base)}${e(site.title)}</a>
    <nav aria-label="主导航">
      <div class="nav-group">
        ${navItem('首页', 'house', base, !route)}
        ${navItem('最近更新', 'clock', base + 'updates/', route === 'updates')}
        ${navItem('我的收藏', 'bookmark', base + 'saved/', route === 'saved', saved.length)}
        ${checklist.length ? navItem('冒险清单', 'check-check', base + 'journey/', route === 'journey') : ''}
      </div>
      ${categories.length ? '<div class="nav-caption">词条分类</div>' : ''}
      <div class="nav-group categories-nav">
        ${categories.map((cat) => navItem(cat.title, cat.icon, base + 'category/' + cat.id + '/', category === cat.id)).join('')}
      </div>
    </nav>
    <div class="sidebar-bottom">${navItem(site.about?.label?.trim() || aboutTitle(), site.about?.icon || 'book-open', base + 'about/', route === 'about')}</div>
  </aside>`;
}

function githubLink(url) {
  if (!url || !/^https:\/\//i.test(url)) return '';
  return `<a class="icon-button github-button" href="${e(url)}" target="_blank" rel="noopener noreferrer" aria-label="打开 GitHub（新标签页）" title="GitHub">${icon('github', '', 21)}</a>`;
}

function topbar(route, article, category, base, theme) {
  const titles = { updates: '最近更新', saved: '我的收藏', journey: '冒险清单', about: aboutTitle() };
  const label = article?.title || category?.title || (Object.hasOwn(titles, route) ? titles[route] : '页面不存在');
  const parent = article && category ? `<a href="${base}category/${category.id}/">${e(category.title)}</a>${icon('chevron-right', '', 15)}` : '';
  const dark = theme === 'dark';
  return `<header class="topbar">
    <button class="icon-button menu-button" data-action="menu" aria-expanded="false" aria-controls="sidebar" aria-label="打开导航">${icon('menu')}</button>
    <nav class="breadcrumb" aria-label="面包屑">
      <a href="${base}" aria-label="首页">${icon('house', '', 17)}<span>首页</span></a>
      ${route ? `${icon('chevron-right', '', 15)}${parent}<span aria-current="page">${e(label)}</span>` : ''}
    </nav>
    <div class="header-actions">
      <button class="search-trigger" data-action="search" aria-haspopup="dialog" aria-label="搜索所有词条">${icon('search', '', 17)}<span>搜索词条…</span><kbd>Ctrl K</kbd></button>
      ${themeMode(site.theme) === 'auto' ? `<button class="icon-button theme-button" data-action="theme" aria-label="切换${dark ? '浅色' : '深色'}主题">${icon(dark ? 'sun' : 'moon', '', 20)}</button>` : ''}
      ${githubLink(site.githubUrl)}
    </div>
  </header>`;
}

function categoryCard(cat, total, base, imagePath) {
  const art = cat.image
    ? imageTag(base + imagePath(cat.image), 'width="64" height="64" alt=""')
    : icon(cat.icon, '', 32);
  return `<a class="category-card" href="${base}category/${cat.id}/">
    <span class="category-art">${art}</span>
    <span class="category-copy"><strong>${e(cat.title)}</strong><span>${total} 个词条</span></span>
    ${icon('chevron-right', 'card-arrow', 18)}
  </a>`;
}

function recentRow(entry, base, saved) {
  const cat = categories.find((cat) => cat.id === entry.category);
  return `<div class="home-entry-row">
    <a class="entry-row-main" href="${e(entry.url)}">
      ${entryIcon(entry, base, { fallback: cat.icon, fallbackSize: 26 })}<strong>${e(entry.title)}</strong>
      <span class="row-category">${e(cat.title)}</span>
      ${entry.updated ? `<time datetime="${e(entry.updated)}">${e(entry.updated.slice(5).replace('-', '/'))}</time>` : ''}
    </a>
    ${saveButton(entry, saved)}
  </div>`;
}

function homeTasks(base, progress) {
  const done = checklist.filter((task) => progress.includes(task.id)).length;
  return `<section class="home-tasks">
    <div class="section-heading"><h2>冒险清单</h2>
      <a class="section-link" href="${base}journey/" aria-label="查看冒险清单，已完成 ${done} 项，共 ${checklist.length} 项">${done} / ${checklist.length} ${icon('arrow-right', '', 16)}</a>
    </div>
    <div class="home-panel">
      ${checklist.slice(0, 4).map((task) => {
        const complete = progress.includes(task.id);
        return `<button class="home-task" type="button" data-action="task" data-task="${e(task.id)}" aria-pressed="${complete}">
          <span class="home-checkbox">${complete ? icon('check', '', 14) : ''}</span><span>${e(task.title)}</span>
        </button>`;
      }).join('')}
    </div>
  </section>`;
}

function home(entries, base, saved, progress, protectImages) {
  const imagePath = imageResolver(protectImages);
  const intro = site.home;
  const gameLabel = [site.game, site.version].filter(Boolean).join(' ');
  const start = entries.find((entry) => entry.slug === intro.startSlug);
  const recent = [...entries].sort((a, b) => b.updated.localeCompare(a.updated) || a.title.localeCompare(b.title, 'zh-CN')).slice(0, 4);
  const totals = new Map();
  for (const { category } of entries) totals.set(category, (totals.get(category) || 0) + 1);
  return `<section class="hero" aria-labelledby="hero-title">
    ${intro.heroImage ? imageTag(base + imagePath(intro.heroImage), `class="hero-scene" alt="${e(intro.heroAlt)}" fetchpriority="high"`,
      intro.heroImageSmall ? base + imagePath(intro.heroImageSmall) : '') : ''}
    <div class="hero-content">
      <h1 id="hero-title">${e(site.title)}</h1>
      <p>${gameLabel ? `<span>${e(gameLabel)}</span>` : ''}<span>${entries.length} 个词条</span></p>
      <a class="button button-lime" href="${e(start?.url || base + 'updates/')}">${start ? e(intro.startLabel) : '浏览词条'} ${icon('arrow-right', '', 16)}</a>
    </div>
  </section>
  ${categories.length ? `<section class="home-categories">
    <div class="section-heading"><h2>词条分类</h2></div>
    <div class="category-grid">${categories.map((cat) => categoryCard(cat, totals.get(cat.id) || 0, base, imagePath)).join('')}</div>
  </section>` : ''}
  <div class="home-bottom">
    <section class="recent-section">
      <div class="section-heading"><h2>最近更新</h2><a class="section-link" href="${base}updates/">查看全部 ${icon('arrow-right', '', 16)}</a></div>
      <div class="home-panel">${recent.length ? recent.map((entry) => recentRow(entry, base, saved)).join('') : `<div class="empty-state">
        <p>暂无词条，可在 <code>content/分类名/</code> 下添加第一篇词条。</p>
        <a class="text-link" href="${base}about/#writing">${e(aboutTitle())} ${icon('arrow-right', '', 16)}</a>
      </div>`}</div>
    </section>
    ${checklist.length ? homeTasks(base, progress) : ''}
  </div>`;
}

function footer(route) {
  const notice = !route && site.demoNotice;
  if (!notice && !site.author) return '';
  return `<footer class="site-footer">
    ${notice ? `<p>${e(notice)}</p>` : ''}
    ${site.author ? `<p class="footer-author">Made with 💗 by <span>${e(site.author)}</span></p>` : ''}
  </footer>`;
}

export function renderApp({ route = '', entries, base = '/', about, saved = [], progress = [], theme = 'light', protectImages = false }) {
  const published = new Set(entries.map((entry) => entry.slug));
  saved = [...new Set(saved)].filter((slug) => published.has(slug));
  const article = route.startsWith('wiki/') && entries.find((entry) => entry.slug === route.slice(5));
  const category = categories.find((cat) => article ? article.category === cat.id : route === `category/${cat.id}`);
  let content;
  if (!route) content = home(entries, base, saved, progress, protectImages);
  else if (article) content = renderArticle({ slug: article.slug, entries, base, saved });
  else if (category || ['saved', 'updates'].includes(route)) content = renderCollection({ route, entries, base, saved });
  else if (route === 'journey') content = renderJourney({ entries, base, progress });
  else if (route === 'about') content = renderAbout({ about });
  else content = renderArticle({ slug: '', entries, base, saved });
  return `<a href="#main-content" class="skip-link">跳到主要内容</a>
    ${sidebar(route, category?.id, base, saved)}
    <button class="mobile-scrim" data-action="menu" aria-label="关闭导航"></button>
    <div class="workspace">
      ${topbar(route, article, category, base, theme)}
      <main id="main-content" class="main-content">${content}</main>
      ${footer(route)}
    </div>
    <div id="overlay-root"></div><div id="toast" role="status" aria-live="polite"></div>`;
}
