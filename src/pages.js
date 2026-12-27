import { aboutTitle, site, categories, journeyTasks } from './config.js';
import { entryIcon, icon, escape as e, imageTag } from './icons.js';
export { entryIcon };

const categoryFor = (id) => categories.find((category) => category.id === id);
const has = (values, key) => values instanceof Set ? values.has(key) : Array.isArray(values) ? values.includes(key) : Boolean(values?.[key]);
const pathFor = (base, slug) => `${base}wiki/${encodeURIComponent(slug)}/`;
const dateLabel = (value) => value ? value.replaceAll('-', '.') : '—';
const compareTitle = (a, b) => a.title.localeCompare(b.title, 'zh-CN');

export function saveButton(entry, saved) {
  const active = has(saved, entry.slug);
  return `<button class="icon-button save-button ${active ? 'is-saved' : ''}" type="button" data-action="save" data-slug="${e(entry.slug)}" aria-pressed="${active}" aria-label="${active ? '取消收藏' : '收藏'}${e(entry.title)}" title="${active ? '取消收藏' : '收藏词条'}">${icon('bookmark')}</button>`;
}

function entryRow(entry, base, saved, lazy) {
  const category = categoryFor(entry.category);
  return `<div class="entry-row">
    <a class="entry-link" href="${e(pathFor(base, entry.slug))}">
      <span class="entry-symbol">${entryIcon(entry, base, { fallback: category?.icon || 'book-open', lazy })}</span>
      <span class="entry-copy"><strong>${e(entry.title)}</strong><span>${e(entry.summary)}</span>${entry.tags.length ? `<span class="entry-tags">${entry.tags.slice(0, 2).map((tag) => `<span>${e(tag)}</span>`).join('')}</span>` : ''}</span>
    </a>
    <span class="entry-meta">${entry.updated ? `<time datetime="${e(entry.updated)}">${e(dateLabel(entry.updated))}</time>` : ''}</span>
    ${saveButton(entry, saved)}
  </div>`;
}

function collectionEntries(route, entries, saved) {
  if (route.startsWith('category/')) return entries.filter((entry) => entry.category === route.slice('category/'.length));
  if (route === 'saved') return entries.filter((entry) => has(saved, entry.slug));
  return [...entries];
}

export function matchesEntry(entry, keywords) {
  if (!keywords.length) return true;
  const fields = [entry.slug, entry.title, entry.summary, ...entry.tags, ...entry.aliases,
    entry.rarity, ...(entry.lore ?? []), ...(entry.enchantments ?? []), ...Object.entries(entry.stats).flat(), entry.text];
  const searchable = fields.join(' ').toLocaleLowerCase();
  return keywords.every((word) => searchable.includes(word));
}

export function collectionContent({ route, entries, base, saved, filter = '', query = '', sort = 'updated' }) {
  const keywords = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const matches = collectionEntries(route, entries, saved).filter((entry) => {
    if (filter && (route.startsWith('category/') ? !entry.tags.includes(filter) : entry.category !== filter)) return false;
    return matchesEntry(entry, keywords);
  });
  matches.sort((a, b) => {
    if (sort === 'title') return compareTitle(a, b);
    if (sort === 'category') return (a.category.localeCompare(b.category) || compareTitle(a, b));
    return (b.updated || '').localeCompare(a.updated || '') || compareTitle(a, b);
  });
  // Keep the first screen eager, even after filtering or reordering the list.
  let html = matches.map((entry, index) => entryRow(entry, base, saved, index >= 8)).join('');
  if (!matches.length) {
    const emptySaved = route === 'saved' && !query && !filter;
    html = `<div class="empty-state">${icon(emptySaved ? 'bookmark' : 'search', '', 32)}<h2>${emptySaved ? '暂无收藏' : '没有找到词条'}</h2>${emptySaved ? '' : '<p>试试其他关键词或筛选条件。</p>'}<a class="text-link" href="${e(base)}">返回首页 ${icon('arrow-right', '', 16)}</a></div>`;
  }
  return { html, count: matches.length };
}

export function renderCollection({ route, entries, base, saved }) {
  const category = route.startsWith('category/') ? categoryFor(route.slice('category/'.length)) : null;
  const title = category?.title || (route === 'saved' ? '我的收藏' : route === 'updates' ? '最近更新' : '全部词条');
  const description = category?.description || '';
  const selected = collectionEntries(route, entries, saved);
  const options = category
    ? [...new Set(selected.flatMap((entry) => entry.tags))].map((tag) => ({ id: tag, title: tag }))
    : categories.filter((item) => selected.some((entry) => entry.category === item.id)).map(({ id, title: categoryTitle }) => ({ id, title: categoryTitle }));
  const result = collectionContent({ route, entries, base, saved });
  return `<section class="collection-page">
    <header class="page-heading"><div><h1>${e(title)}</h1>${description ? `<p>${e(description)}</p>` : ''}</div></header>
    <div class="collection-panel">
      <div class="toolbar"><label class="search-field">${icon('search', '', 18)}<input id="collection-search" type="search" placeholder="搜索${e(title)}…" aria-label="在${e(title)}中搜索" autocomplete="off" /></label><label class="sort-field"><span>排序</span><select id="sort-control" aria-label="词条排序"><option value="updated">最近更新</option><option value="title">名称顺序</option>${category ? '' : '<option value="category">图鉴分类</option>'}</select>${icon('chevron-down', '', 15)}</label></div>
      <div class="collection-filters"><div class="filter-chips"><button class="chip is-active" type="button" data-action="filter" data-filter="" aria-pressed="true">全部</button>${options.map((option) => `<button class="chip" type="button" data-action="filter" data-filter="${e(option.id)}" aria-pressed="false">${e(option.title)}</button>`).join('')}</div><span class="result-summary"><strong id="result-count" aria-live="polite">${result.count}</strong> 个词条</span></div>
      <div id="collection-results" class="entry-list">${result.html}</div>
    </div>
  </section>`;
}

function infoCard(title, body, iconName = 'file', id = '') {
  return `<section class="info-card"${id ? ` id="${e(id)}"` : ''}><h2>${icon(iconName, '', 17)}${e(title)}</h2>${body}</section>`;
}

export function renderArticle({ slug, entries, base, saved }) {
  const entry = entries.find((item) => item.slug === slug);
  if (!entry) return `<section class="empty-state page-empty">${icon('compass', '', 36)}<h1>页面不存在</h1><a class="button button-primary" href="${e(base)}">${icon('arrow-left', '', 17)}返回首页</a></section>`;
  const category = categoryFor(entry.category);
  const bySlug = new Map(entries.map((item) => [item.slug, item]));
  const related = entry.backlinks.map((key) => bySlug.get(key)).filter(Boolean);
  const stats = Object.entries(entry.stats);
  const recipe = entry.recipe.map((part) => {
    const ingredient = bySlug.get(part.item);
    const preview = site.minecraft !== false ? ` data-item="${e(part.item)}"` : '';
    return `<li><a href="${e(pathFor(base, part.item))}"${preview}>${entryIcon(ingredient, base, { fallback: 'package' })}${e(ingredient?.title || part.item)}</a><span data-count="${part.count}">× ${part.count}</span></li>`;
  }).join('');
  const toc = entry.toc.map((heading) => `<li data-level="${heading.level}"><a href="#${e(heading.id)}">${e(heading.text)}</a></li>`).join('');
  return `<div class="article-layout">
    <article class="article-main">
      <header class="article-header">
        <div class="article-title">${entryIcon(entry, base, { size: 48 })}<h1>${e(entry.title)}</h1>${entry.rarity ? `<span class="rarity-badge">${e(entry.rarity)}</span>` : ''}</div>
        <div class="article-actions">
          <div class="article-tags">${entry.tags.map((tag) => `<span class="tag">${e(tag)}</span>`).join('')}</div>
          ${entry.updated ? `<time class="article-updated" datetime="${e(entry.updated)}">${icon('clock', '', 15)}${e(dateLabel(entry.updated))}</time>` : ''}
          ${saveButton(entry, saved)}
        </div>
      </header>
      ${entry.image ? imageTag(base + entry.image, `class="article-image" alt="${e(entry.title)}"`) : ''}
      <div class="prose">${entry.html ?? ''}</div>
      ${related.length ? `<section class="article-backlinks"><h2>相关词条</h2><div class="backlinks">${related.map((relatedEntry) => `<a href="${e(pathFor(base, relatedEntry.slug))}"><span>${e(relatedEntry.title)}</span>${icon('arrow-up-right', '', 16)}</a>`).join('')}</div></section>` : ''}
    </article>
    ${stats.length || recipe || toc ? `<aside class="article-aside">
      ${stats.length ? infoCard('词条速览', `<dl class="stats-list">${stats.map(([key, value]) => `<div><dt>${e(key)}</dt><dd>${e(value != null && typeof value === 'object' ? JSON.stringify(value) : value)}</dd></div>`).join('')}</dl>`, category?.icon || 'file') : ''}
      ${recipe ? infoCard('制作配方', `<div class="batch-control"><span>制作份数</span><div><button type="button" data-action="batch" data-step="-1" aria-label="减少一份" disabled>${icon('minus', '', 15)}</button><output aria-label="制作份数">1</output><button type="button" data-action="batch" data-step="1" aria-label="增加一份">${icon('plus', '', 15)}</button></div></div><ul class="recipe-list" aria-live="polite">${recipe}</ul>`, 'hammer', 'recipe') : ''}
      ${toc ? infoCard('目录', `<nav aria-label="词条目录"><ul class="toc-list">${toc}</ul></nav>`, 'book-open') : ''}
    </aside>` : ''}
  </div>`;
}

export const checklist = journeyTasks;

export function renderJourney({ entries, base, progress }) {
  if (!checklist.length) return `<section class="empty-state"><h1>还没有冒险任务</h1><a href="${e(base)}">返回首页</a></section>`;
  const finished = checklist.filter((task) => has(progress, task.id)).length;
  const percent = Math.round(finished / checklist.length * 100);
  const bySlug = new Map(entries.map((entry) => [entry.slug, entry]));
  return `<section class="journey-page">
    <header class="page-heading"><div><h1>冒险清单</h1></div></header>
    <section class="journey-hero"><div><h2>${finished === checklist.length ? '清单已完成' : e(site.journeyLabel)}</h2><p>${e(site.journeyDescription)}</p></div><div class="journey-progress"><strong>${percent}<small>%</small></strong><span>${finished} / ${checklist.length} 项已完成</span><progress value="${finished}" max="${checklist.length}" aria-label="冒险清单完成进度">${percent}%</progress></div></section>
    <div class="task-list">${checklist.map((task, index) => {
      const complete = has(progress, task.id);
      const entry = bySlug.get(task.slug);
      return `<div class="task-row ${complete ? 'is-done' : ''}"><button class="task-toggle" type="button" data-action="task" data-task="${e(task.id)}" aria-pressed="${complete}" aria-label="${complete ? '标为未完成' : '完成'}${e(task.title)}"><span class="task-checkbox">${complete ? icon('check', '', 17) : ''}</span><span class="task-number">${String(index + 1).padStart(2, '0')}</span><span class="task-copy"><strong>${e(task.title)}</strong><span>${e(task.detail)}</span></span></button>${entry ? `<a class="task-link text-link" href="${e(pathFor(base, task.slug))}">查看词条${icon('arrow-up-right', '', 16)}</a>` : ''}</div>`;
    }).join('')}</div>
    <p class="local-note">${icon('leaf', '', 16)}进度会自动保存在当前浏览器中。</p>
  </section>`;
}

export function renderAbout({ about }) {
  return `<div class="article-layout about-page">
    <article class="article-main">
      <header class="article-header"><h1>${e(aboutTitle())}</h1></header>
      <div class="prose" id="writing">${about?.html ?? ''}</div>
    </article>
  </div>`;
}
