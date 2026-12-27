import './back-to-top.js';
import { readJSON, articleHTML, loadSearchText } from './data.js';
import { pageTitle, renderApp } from './render.js';
import { collectionContent, checklist, matchesEntry, entryIcon } from './pages.js';
import { categories, legacyKeys, site, storageKeys } from './config.js';
import { resolveTheme, themeMode } from './appearance.js';
import { brandMark, icon, escape as e } from './icons.js';
import { installCodeCopy } from './copy-code.js';

const base = import.meta.env.BASE_URL;
const about = { url: base + 'about/' };
const app = document.querySelector('#app');
const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key) ?? (legacyKeys[key] ? localStorage.getItem(legacyKeys[key]) : null);
    return JSON.parse(raw) ?? fallback;
  } catch { return fallback; }
};
const listValue = (key) => { const value = read(key, []); return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []; };
let entries = [];
let ready = false;
let saved = listValue(storageKeys.saved);
let progress = listValue(storageKeys.progress);
const mode = themeMode(site.theme);
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let preference = mode === 'auto' ? read(storageKeys.theme, null) : null;
let theme;
let route = getRoute();
let collectionState = readCollection();
let toastTimer;
let searchFocus = null;
let searchResults = [];
let searchIndex = 0;
let searchState = 'idle';
let recipeAmount = 1;
let tooltipModule;
let closeItemPreview;
let stopServers;
let stopSkins;

if (site.minecraft !== false) installCodeCopy({ app, toast });

function prepareArticle(prose) {
  prepareItems();
  if (prose.querySelector('[data-skin]')) {
    import('./skin-viewer.js').then(({ watchSkins }) => {
      if (prose.isConnected) stopSkins = watchSkins(prose);
    }).catch(() => {
      for (const status of prose.querySelectorAll('.skin-status')) status.textContent = '皮肤预览加载失败';
    });
  }
  if (!prose.querySelector('[data-server]')) return;
  import('./server-status.js').then(({ watchServers }) => {
    if (prose.isConnected) stopServers = watchServers(prose);
  }).catch(error => {
    for (const badge of prose.querySelectorAll('.mc-server-state')) badge.textContent = '查询失败';
    console.warn('服务器状态组件加载失败', error);
  });
}

// Load the preview UI only on pages with item links. Native links work independently.
function prepareItems() {
  if (tooltipModule || !app.querySelector('a[data-item]')) return;
  tooltipModule = import('./item-tooltip.js').then(({ installItemTooltip }) => {
    closeItemPreview = installItemTooltip({ app, entries, base });
  }).catch(error => {
    tooltipModule = undefined;
    console.warn('物品预览加载失败', error);
  });
}

function applyTheme(animate = false) {
  theme = resolveTheme(mode, preference, systemTheme.matches);
  document.documentElement.dataset.theme = theme;
  const button = app.querySelector('.theme-button');
  if (!button) return;
  const dark = theme === 'dark';
  button.innerHTML = icon(dark ? 'sun' : 'moon', animate ? 'theme-enter' : '', 20);
  button.setAttribute('aria-label', `切换${dark ? '浅色' : '深色'}主题`);
}
applyTheme();
if (mode === 'auto') systemTheme.addEventListener('change', () => applyTheme());

// Filter reductions and fractional scales. Only enlarge small sprites with
// nearest-neighbour sampling when their pixels fit the displayed grid.
const spriteSelector = 'img.entry-sprite, .category-art img';
const categorySizes = window.ResizeObserver && new ResizeObserver((changes) => {
  for (const { target, contentRect } of changes) {
    if (target.isConnected) updateSprite(target, contentRect.width);
    else categorySizes.unobserve(target);
  }
});
function updateSprite(image, width) {
  const edge = Math.max(image.naturalWidth, image.naturalHeight);
  image.classList.toggle('pixel-art', edge > 0 && width % edge === 0);
}
function prepareSprite(image) {
  if (!image.naturalWidth || Math.max(image.naturalWidth, image.naturalHeight) > 64) return;
  // Only category images change size at breakpoints. Lists can be very long.
  if (image.classList.contains('entry-sprite')) updateSprite(image, Number(image.getAttribute('width')));
  else if (categorySizes) categorySizes.observe(image);
  else updateSprite(image, image.width);
}
app.querySelectorAll(spriteSelector).forEach(prepareSprite);
app.addEventListener('load', ({ target }) => {
  if (target.matches(spriteSelector)) prepareSprite(target);
}, true);

function getRoute() {
  const pathname = location.pathname;
  if (!pathname.startsWith(base)) return '404';
  try { return decodeURIComponent(pathname.slice(base.length)).replace(/(^|\/)index\.html$/, '').replace(/^\/+|\/+$/g, ''); } catch { return '404'; }
}
function persist(key, value) {
  try {
    // An explicit null keeps a cleared choice from falling back to the old theme.
    if (value === null && (!legacyKeys[key] || localStorage.getItem(legacyKeys[key]) === null)) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch { toast('浏览器未允许本地保存，本次记录将在关闭后丢失。'); return false; }
}
function toast(text) {
  const element = document.querySelector('#toast');
  if (!element) return;
  clearTimeout(toastTimer);
  element.textContent = text;
  element.classList.add('visible');
  toastTimer = setTimeout(() => element.classList.remove('visible'), 2800);
}
function currentArticle() {
  if (route === 'about') return about;
  if (route.startsWith('wiki/')) return entries.find(item => item.slug === route.slice(5));
}
function paint({ keepScroll = false, entering = false, reuse = false } = {}) {
  closeItemPreview?.();
  stopSkins?.();
  stopSkins = undefined;
  stopServers?.();
  stopServers = undefined;
  const y = window.scrollY;
  if (!keepScroll) recipeAmount = 1;
  const navScroll = document.querySelector('.sidebar nav')?.scrollTop || 0;
  if (!reuse) {
    app.innerHTML = renderApp({ route, entries, base, about, saved, progress, theme, protectImages: site.protectImages });
    document.body.classList.remove('menu-open');
  }
  document.querySelector('.sidebar nav').scrollTop = navScroll;
  if (/Mac|iPhone|iPad/.test(navigator.platform)) app.querySelector('.search-trigger kbd').textContent = '⌘ K';
  if (entering) app.querySelector('main').classList.add('page-enter');
  document.title = pageTitle(route && app.querySelector('main h1')?.textContent);
  if (document.querySelector('#collection-search')) {
    document.querySelector('#collection-search').value = collectionState.query;
    const sort = document.querySelector('#sort-control');
    if (![...sort.options].some((option) => option.value === collectionState.sort)) collectionState.sort = 'updated';
    sort.value = collectionState.sort;
    if (collectionState.filter && ![...app.querySelectorAll('[data-filter]')].some((chip) => chip.dataset.filter === collectionState.filter)) {
      collectionState.filter = '';
    }
    if (location.search || collectionState.query || collectionState.sort !== 'updated') updateCollection();
  }
  const prose = app.querySelector('.article-main .prose');
  if (prose) {
    const entry = currentArticle();
    if (entry && entry.html === undefined) showArticle(prose, entry);
    prepareArticle(prose);
  }
  if (recipeAmount !== 1) setRecipeAmount(recipeAmount);
  if (keepScroll) {
    markHashTarget();
    window.scrollTo(0, y);
  }
}
async function showArticle(prose, entry) {
  prose.setAttribute('aria-busy', 'true');
  prose.innerHTML = '<div class="article-placeholder" role="status" aria-label="正在加载正文"><span></span><span></span><span></span><span></span></div>';
  try {
    const html = await articleHTML(entry);
    // A slow response must never replace the next article or move its scroll position.
    if (!prose.isConnected) return;
    prose.innerHTML = html;
    prepareArticle(prose);
    scrollToHash();
  } catch {
    if (!prose.isConnected) return;
    prose.innerHTML = '<div class="empty-state" role="alert">正文加载失败<button type="button" class="button button-primary">重新加载</button></div>';
    prose.querySelector('button').addEventListener('click', () => showArticle(prose, entry), { once: true });
  } finally {
    prose.removeAttribute('aria-busy');
  }
}
function setRecipeAmount(amount) {
  const controls = app.querySelector('.batch-control');
  if (!controls) return;
  recipeAmount = Math.max(1, Math.min(999, amount));
  controls.querySelector('output').value = String(recipeAmount);
  for (const item of app.querySelectorAll('.recipe-list [data-count]')) {
    item.textContent = '× ' + (BigInt(item.dataset.count) * BigInt(recipeAmount));
  }
  controls.querySelector('[data-step="-1"]').disabled = recipeAmount === 1;
  controls.querySelector('[data-step="1"]').disabled = recipeAmount === 999;
}
function readCollection() {
  const params = new URLSearchParams(location.search);
  return { filter: params.get('filter') || '', query: params.get('q') || '', sort: params.get('sort') || 'updated' };
}
async function prepareSearch() {
  if (searchState === 'loading' || searchState === 'ready') return;
  searchState = 'loading';
  try {
    await loadSearchText(entries, base);
    searchState = 'ready';
  } catch {
    searchState = 'failed';
    toast('正文搜索暂不可用，仍可搜索标题、标签和属性。');
  }
  // Use the current inputs, even if the user changed the query while waiting.
  const input = document.querySelector('#global-search');
  if (input?.value.trim()) search(input.value, searchResults[searchIndex]);
  if (collectionState.query.trim()) updateCollection();
}
function waitingForSearch(query) {
  if (!query.trim()) return false;
  if (searchState === 'idle') prepareSearch();
  return searchState === 'loading';
}
function updateCollection() {
  const container = document.querySelector('#collection-results');
  if (!container) return;
  // Keep the list shareable without adding one history entry per keystroke.
  const url = new URL(location.href);
  const { query, filter, sort } = collectionState;
  for (const [key, value] of [['q', query], ['filter', filter], ['sort', sort === 'updated' ? '' : sort]]) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url);
  const loading = waitingForSearch(query);
  const result = collectionContent({ route, entries, base, saved, ...collectionState });
  container.setAttribute('aria-busy', String(loading));
  container.innerHTML = loading && !result.count ? loadingResults : result.html;
  const count = document.querySelector('#result-count');
  count.setAttribute('aria-busy', String(loading));
  count.textContent = result.count;
  document.querySelectorAll('[data-action=filter]').forEach((button) => {
    const active = button.dataset.filter === collectionState.filter;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active);
  });
}
// pushState and lazy article renders don't set the browser's :target.
function markHashTarget() {
  app.querySelector('.hash-target')?.classList.remove('hash-target');
  if (!location.hash) return;
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const target = document.getElementById(id);
  if (target?.matches('.mc-crafting, .mc-trade-row')) target.classList.add('hash-target');
  return target;
}
function scrollToHash() {
  markHashTarget()?.scrollIntoView({ behavior: 'instant' });
}
function navigate(url) {
  closeSearch();
  history.pushState({}, '', url);
  route = getRoute();
  collectionState = readCollection();
  paint({ entering: true });
  window.scrollTo(0, 0);
  scrollToHash();
  const main = document.querySelector('#main-content');
  main.setAttribute('tabindex', '-1');
  main.focus({ preventScroll: true });
}

function toggleMenu(open) {
  closeItemPreview?.();
  document.body.classList.toggle('menu-open', open);
  const trigger = document.querySelector('.menu-button');
  trigger.setAttribute('aria-expanded', String(open));
  document.querySelector('.workspace').inert = open;
  (open ? document.querySelector('.sidebar .brand') : trigger).focus({ preventScroll: true });
}
window.matchMedia('(max-width: 760px)').addEventListener('change', () => {
  if (document.body.classList.contains('menu-open')) toggleMenu(false);
});
function closeSearch() {
  const dialog = document.querySelector('#search-dialog');
  if (!dialog) return;
  dialog.close();
  dialog.remove();
  searchFocus?.focus?.({ preventScroll: true });
}
function openSearch(query = '') {
  closeItemPreview?.();
  if (document.body.classList.contains('menu-open')) toggleMenu(false);
  if (document.querySelector('#search-dialog')) { closeSearch(); return; }
  searchFocus = document.activeElement;
  document.querySelector('#overlay-root').innerHTML = `<dialog id="search-dialog" class="search-dialog" aria-label="搜索 Wiki">
    <div class="dialog-search-row">
      ${icon('search', '', 21)}
      <input id="global-search" placeholder="${e(site.searchHint)}" aria-label="搜索所有词条" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="search-results" aria-expanded="true"/>
      <button class="key-button" data-action="close-search" aria-label="关闭搜索"><kbd>Esc</kbd>${icon('x', '', 20)}</button>
    </div>
    <div id="search-caption" class="search-results-header" role="status"></div>
    <div id="search-results" class="search-results" role="listbox" aria-label="搜索结果"></div>
    <div class="search-dialog-footer"><span><kbd>↑</kbd><kbd>↓</kbd> 选择</span><span><kbd>↵</kbd> 打开</span></div>
  </dialog>`;
  const dialog = document.querySelector('#search-dialog');
  dialog.addEventListener('click', (event) => { if (event.target === dialog) closeSearch(); });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeSearch(); });
  dialog.showModal();
  const input = document.querySelector('#global-search');
  input.value = query;
  input.focus();
  search(query);
}
const loadingResults = '<div class="loading-results" aria-hidden="true"><span class="load-track"></span></div>';
function search(query, selection) {
  const caption = document.querySelector('#search-caption');
  const results = document.querySelector('#search-results');
  if (!ready) {
    caption.textContent = '正在加载词条…';
    results.setAttribute('aria-busy', 'true');
    results.innerHTML = loadingResults;
    return;
  }
  const loading = waitingForSearch(query);
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const matches = entries.filter((entry) => matchesEntry(entry, words)).sort((a, b) => {
    if (!words.length) return (a.featured || Infinity) - (b.featured || Infinity) || b.updated.localeCompare(a.updated);
    const score = (entry) => words.reduce((total, word) => total + (entry.title.toLocaleLowerCase().includes(word) ? 4 : 0) + (entry.tags.some((tag) => tag.toLocaleLowerCase().includes(word)) ? 2 : 0), 0);
    return score(b) - score(a);
  });
  searchResults = matches.slice(0, 12);
  // A keyboard selection made while full-text matches load belongs to an
  // article, even if its position in the final results changes.
  if (selection && matches.includes(selection) && !searchResults.includes(selection)) {
    searchResults[searchResults.length - 1] = selection;
  }
  searchIndex = Math.max(0, searchResults.indexOf(selection));
  caption.textContent = loading ? '正在搜索正文…' : words.length ? `${matches.length} 个结果` : '推荐词条';
  if (searchState === 'failed' && words.length) caption.textContent += '（不含正文）';
  if (matches.length > searchResults.length) {
    const link = document.createElement('a');
    link.href = base + 'updates/' + (words.length ? '?q=' + encodeURIComponent(query.trim()) : '');
    link.className = 'text-link';
    link.textContent = '查看全部';
    caption.append(link);
  }
  results.setAttribute('aria-busy', String(loading));
  if (!selection) results.scrollTop = 0;
  results.innerHTML = searchResults.length ? searchResults.map((entry, index) => {
    const cat = categories.find((cat) => cat.id === entry.category);
    return `<a id="search-result-${index}" class="search-result ${index === searchIndex ? 'selected' : ''}" href="${e(entry.url)}" role="option" aria-selected="${index === searchIndex}">${entryIcon(entry, base, { fallback: cat.icon, fallbackSize: 25, className: 'search-result-icon' })}<span><strong>${e(entry.title)}</strong><small>${e(entry.summary)}</small></span><span class="search-result-category">${e(cat.title)}</span></a>`;
  }).join('') : loading ? loadingResults : `<div class="search-empty">${icon('wind', '', 32)}<p>没有找到匹配的词条</p></div>`;
  document.querySelector('#global-search').setAttribute('aria-activedescendant', searchResults.length ? `search-result-${searchIndex}` : '');
  if (selection) results.querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
}

function confirmAction(button) {
  if (!button) return;
  button.focus({ preventScroll: true });
  button.classList.add('just-changed');
}

document.addEventListener('click', (event) => {
  const action = event.target.closest('[data-action]');
  if (!ready && !['menu', 'theme', 'close-search'].includes(action?.dataset.action)) {
    if (action?.dataset.action === 'search' && document.documentElement.classList.contains('loading')) openSearch();
    return;
  }
  const member = event.target.closest('[data-preview-skin]');
  if (member) {
    closeItemPreview?.();
    import('./skin-viewer.js').then(({ previewMember }) => previewMember(member))
      .catch(() => toast('皮肤预览加载失败，请稍后重试。'));
    return;
  }
  if (action) {
    const name = action.dataset.action;
    if (name === 'search') openSearch();
    if (name === 'close-search') closeSearch();
    if (name === 'menu') toggleMenu(!document.body.classList.contains('menu-open'));
    if (name === 'theme' && mode === 'auto') {
      const next = theme === 'light' ? 'dark' : 'light';
      // Switching back to the system color scheme resumes automatic updates.
      preference = next === (systemTheme.matches ? 'dark' : 'light') ? null : next;
      persist(storageKeys.theme, preference);
      applyTheme(true);
    }
    if (name === 'save') {
      const slug = action.dataset.slug;
      if (!entries.some((entry) => entry.slug === slug)) return;
      const wasSaved = saved.includes(slug);
      saved = wasSaved ? saved.filter((item) => item !== slug) : [...saved, slug];
      const savedOK = persist(storageKeys.saved, saved);
      paint({ keepScroll: true });
      confirmAction(app.querySelector(`[data-action="save"][data-slug="${CSS.escape(slug)}"]`));
      if (savedOK) toast(wasSaved ? '已取消收藏' : '已收藏');
    }
    if (name === 'task') {
      const id = action.dataset.task;
      if (!checklist.some((task) => task.id === id)) return;
      progress = progress.includes(id) ? progress.filter((item) => item !== id) : [...progress, id];
      persist(storageKeys.progress, progress);
      paint({ keepScroll: true });
      confirmAction(app.querySelector(`[data-task="${CSS.escape(id)}"]`));
    }
    if (name === 'batch') setRecipeAmount(recipeAmount + Number(action.dataset.step));
    if (name === 'filter') { collectionState.filter = action.dataset.filter; updateCollection(); }
    return;
  }
  const anchor = event.target.closest('a[href]');
  if (!anchor || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
  const url = new URL(anchor.href, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith(base)) return;
  if (url.pathname === location.pathname && url.hash) return;
  const relative = url.pathname.slice(base.length);
  if (!/^(?:(?:category|wiki)\/[^/]+|updates|saved|journey|about)?\/?$/.test(relative)) return;
  event.preventDefault();
  navigate(url);
});
document.addEventListener('focusin', (event) => {
  if (ready && event.target.matches('#collection-search, #global-search')) prepareSearch();
});
document.addEventListener('input', (event) => {
  if (event.target.id === 'global-search') search(event.target.value);
  if (event.target.id === 'collection-search') {
    collectionState.query = event.target.value;
    if (ready) updateCollection();
  }
});
document.addEventListener('change', (event) => {
  if (event.target.id === 'sort-control') {
    collectionState.sort = event.target.value;
    if (ready) updateCollection();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.isComposing || (!ready && !document.querySelector('.loading #overlay-root'))) return;
  if (document.querySelector('.skin-dialog[open]')) return;
  if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === 'k') { event.preventDefault(); openSearch(); return; }
  if (event.key === 'Escape' && document.body.classList.contains('menu-open')) toggleMenu(false);
  if (!document.querySelector('#search-dialog')) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (!searchResults.length) return;
    searchIndex = (searchIndex + (event.key === 'ArrowDown' ? 1 : -1) + searchResults.length) % searchResults.length;
    document.querySelectorAll('.search-result').forEach((result, index) => { result.classList.toggle('selected', index === searchIndex); result.setAttribute('aria-selected', index === searchIndex); });
    document.querySelector(`#search-result-${searchIndex}`)?.scrollIntoView({ block: 'nearest' });
    document.querySelector('#global-search').setAttribute('aria-activedescendant', `search-result-${searchIndex}`);
  }
  if (event.key === 'Enter' && searchResults[searchIndex] && document.activeElement?.id === 'global-search') { event.preventDefault(); navigate(searchResults[searchIndex].url); }
});
window.addEventListener('hashchange', markHashTarget);
window.addEventListener('popstate', () => {
  if (!ready || (route === getRoute() && !app.querySelector('.collection-page'))) return;
  closeSearch();
  route = getRoute();
  collectionState = readCollection();
  paint({ entering: true });
  scrollToHash();
});
window.addEventListener('storage', (event) => {
  if (event.key === storageKeys.theme || event.key === null) {
    if (mode === 'auto') {
      preference = read(storageKeys.theme, null);
      applyTheme();
    }
    if (event.key === storageKeys.theme) return;
  }
  if (!ready || !Object.values(storageKeys).includes(event.key)) return;
  if (event.key === storageKeys.saved) saved = listValue(storageKeys.saved);
  if (event.key === storageKeys.progress) progress = listValue(storageKeys.progress);
  paint({ keepScroll: true });
});

document.documentElement.classList.add('loading');
try {
  const data = await readJSON(base + 'wiki-data.json');
  if (!Array.isArray(data)) throw new Error(data?.error || '词条数据格式错误');
  entries = data;
  ready = true;
  document.documentElement.classList.add('interactive');
  saved = saved.filter((slug) => entries.some((entry) => entry.slug === slug));
  // The static build already contains the complete article. Preserve it on
  // first visit and cache its markup for client-side back/forward navigation.
  const article = currentArticle();
  const prose = app.querySelector('.article-main .prose');
  if (article && prose) article.html = prose.innerHTML;
  const typedQuery = app.querySelector('#collection-search')?.value;
  if (typedQuery) collectionState.query = typedQuery;
  const personalized = saved.length || (progress.length && (!route || route === 'journey'));
  const earlySearch = document.querySelector('#global-search')?.value;
  paint({ reuse: !personalized && !!app.querySelector('#main-content') });
  if (earlySearch !== undefined) {
    if (!document.querySelector('#global-search')) openSearch(earlySearch);
    else {
      prepareSearch();
      search(earlySearch);
    }
  }
  scrollToHash();
} catch (error) {
  console.error('Wiki content could not be loaded', error);
  closeSearch();
  if (app.querySelector('.sidebar')) toast('交互数据暂时未能加载，刷新后可以重试。');
  else app.innerHTML = `<div class="boot error-state" role="alert">${brandMark(base, 56)}<h1>加载失败</h1><p>请检查网络连接后重试。</p><button class="button button-dark" onclick="location.reload()">重新加载</button><small>${e(error.message)}</small></div>`;
} finally {
  document.documentElement.classList.remove('loading');
}

// Register after caching the prerendered article, before it contains temporary blob URLs.
customElements.define('lorely-image', class extends HTMLElement {
  async connectedCallback() {
    try {
      const { mountImage } = await import('./packed-images.js');
      if (this.isConnected && !this.cleanup) this.cleanup = mountImage(this);
    } catch (error) {
      console.warn('混淆图片组件加载失败', error);
    }
  }
  disconnectedCallback() {
    this.cleanup?.();
    this.cleanup = null;
  }
});
