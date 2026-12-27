import { entryIcon, escape as e, icon } from './icons.js';

export function resolveItem(key, entry, lookup) {
  if (typeof key !== 'string' || !key.trim()) throw new Error('物品名必须是非空字符串');
  const item = lookup.get(key.trim().toLocaleLowerCase());
  if (!item) throw new Error(`找不到已发布的物品「${key}」`);
  if (item !== entry) entry._wikiLinks.add(item.slug);
  entry._searchTerms.add(item.title);
  return item;
}

// Anchors are local to the article and point to a specific recipe or trade row.
export function recordRelation(entry, relation) {
  const rows = entry._relations ??= [];
  const id = `mc-action-${rows.length + 1}`;
  rows.push({ ...relation, host: entry.slug, id });
  return id;
}

function inputKey(inputs) {
  const totals = new Map();
  for (const { item, count } of inputs) totals.set(item, (totals.get(item) ?? 0) + count);
  return [...totals].sort(([a], [b]) => a.localeCompare(b));
}

function collectRelations(entries) {
  const unique = new Map();
  const recipes = new Set();
  for (const entry of entries) {
    for (const row of entry._relations ?? []) {
      const { type, method, inputs, result, count, fuel, profession, level, maxUses } = row;
      const parts = inputKey(inputs);
      if (type === 'crafting') recipes.add(JSON.stringify([parts, result]));
      // When a guide repeats an item's recipe, link to the recipe on the item itself.
      const key = JSON.stringify([type, method, row.layout ?? parts, result, count, fuel, profession, level, maxUses]);
      if (!unique.has(key) || (entry.slug === result && unique.get(key).host !== result)) unique.set(key, row);
    }
    delete entry._relations;
  }

  const index = new Map(entries.map(({ slug }) => [slug, { sources: [], uses: [] }]));
  function add(row) {
    index.get(row.result).sources.push(row);
    const materials = new Set(row.inputs.map(part => part.item));
    if (row.fuel) materials.add(row.fuel);
    for (const slug of materials) index.get(slug).uses.push(row);
  }
  for (const entry of entries) {
    const { slug, recipe } = entry;
    for (const result of new Set(entry._drops)) {
      if (result !== slug) index.get(result).sources.push({ type: 'drop', host: slug });
    }
    delete entry._drops;
    // The batch calculator can also be populated from the first visual recipe.
    if (recipe.length && !recipes.has(JSON.stringify([inputKey(recipe), slug]))) {
      add({ type: 'recipe', method: '制作配方', host: slug, id: 'recipe', inputs: recipe, result: slug });
    }
  }
  for (const row of unique.values()) add(row);
  return index;
}

function renderRow(row, current, bySlug, base) {
  const host = bySlug.get(row.host);
  function itemLabel(slug, count) {
    const item = bySlug.get(slug);
    const image = entryIcon(item, base, { size: 16, fallback: 'package', fallbackSize: 16, lazy: true });
    const label = `${image}<span>${e(item.title)}</span>${count > 1 ? `<small>×${count}</small>` : ''}`;
    return slug === current.slug
      ? `<span class="mc-current">${label}</span>`
      : `<a href="${e(item.url)}" data-item="${e(slug)}">${label}</a>`;
  }
  if (row.type === 'drop') {
    return `<li><span class="mc-method">掉落</span><div class="mc-flow">${itemLabel(host.slug)}</div></li>`;
  }
  const method = row.type === 'trade' ? [row.profession, row.level].filter(Boolean).join(' · ') : row.method;
  const label = row.type === 'trade' ? '交易' : '配方';
  const url = (host === current ? '' : host.url) + '#' + row.id;
  const inputs = row.inputs.map(({ item, count }, i) => {
    const label = itemLabel(item, count);
    return i ? `<span class="mc-addend"><span class="mc-plus">+</span>${label}</span>` : label;
  });
  const fuel = row.fuel ? `<span class="mc-fuel">燃料 ${itemLabel(row.fuel)}</span>` : '';
  return `<li>
    <a class="mc-method" href="${e(url)}" aria-label="${e(method)}，查看《${e(host.title)}》中的${label}">
      ${icon(row.type === 'trade' ? 'store' : 'hammer', '', 15)}<span>${e(method)}</span>${icon('arrow-up-right', '', 13)}
    </a>
    <div class="mc-flow">${inputs.join('')}
      <span class="mc-yield">${icon('arrow-right', '', 16)}${itemLabel(row.result, row.count)}</span>${fuel}
    </div>
  </li>`;
}

// Append once at build time so direct visits and lazy-loaded bodies share the same markup.
export function appendItemRelations(entries, base) {
  const index = collectRelations(entries);
  const bySlug = new Map(entries.map(entry => [entry.slug, entry]));
  for (const entry of entries) {
    const { sources, uses } = index.get(entry.slug);
    if (!sources.length && !uses.length) continue;
    function section(id, title, rows) {
      if (!rows.length) return '';
      entry.toc.push({ id, text: title, level: 2 });
      const list = rows.map(row => renderRow(row, entry, bySlug, base));
      const extra = rows.length > 4 ? `<details><summary>其他 ${rows.length - 4} 项${icon('chevron-down', '', 15)}</summary><ul>${list.slice(4).join('')}</ul></details>` : '';
      return `<section class="${id}"><h2 id="${id}">${title}<span>${rows.length}</span></h2><ul>${list.slice(0, 4).join('')}</ul>${extra}</section>`;
    }
    entry.html += `<div class="mc-relations">${section('mc-sources', '物品来源', sources)}${section('mc-uses', '物品用途', uses)}</div>\n`;
  }
}
