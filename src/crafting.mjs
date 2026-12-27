import { parse } from 'yaml';
import { entryIcon, escape as e, icon } from './icons.js';
import { recordRelation, resolveItem } from './item-relations.mjs';

const stations = {
  furnace: { name: '熔炉', fields: ['input', 'fuel'] },
  brewing: { name: '酿造台', fields: ['ingredient', 'base', 'fuel'] },
  smithing: { name: '锻造台', fields: ['template', 'base', 'addition'] },
  stonecutting: { name: '切石机', fields: ['input'] },
};
const stationFields = new Set(Object.values(stations).flatMap(station => station.fields));

function gridInputs(data) {
  const field = Object.keys(data).find(key => stationFields.has(key));
  if (field) throw new Error(`工作台配方不支持 ${field} 字段，其他工作站请用 type 指定类型`);
  const { grid, ingredients } = data;
  if ((grid === undefined) === (ingredients === undefined)) {
    throw new Error('请用 grid 指定摆放方式，或用 ingredients 列出无序配方的材料');
  }
  if (grid !== undefined) {
    if (!Array.isArray(grid) || ![2, 3].includes(grid.length) ||
        grid.some(row => !Array.isArray(row) || row.length !== grid.length)) {
      throw new Error('grid 必须是 2×2 或 3×3 的方阵，空格填 null');
    }
    return { size: grid.length, slots: grid.flat(), kind: '有序合成' };
  }
  if (!Array.isArray(ingredients) || !ingredients.length || ingredients.length > 9 || ingredients.includes(null)) {
    throw new Error('ingredients 需要 1 至 9 个物品，每个物品占一格');
  }
  const size = ingredients.length <= 4 ? 2 : 3;
  const slots = Array.from({ length: size ** 2 }, (_, i) => ingredients[i] ?? null);
  return { size, slots, kind: '无序合成' };
}

function gridLayout(data, slot) {
  const { size, slots, kind } = gridInputs(data);
  if (slots.every(key => key === null)) throw new Error('合成格不能全部为空');
  const cells = slots.map((key, index) => key === null
    ? '<span class="mc-slot" aria-hidden="true"></span>'
    : slot(key, `第 ${Math.floor(index / size) + 1} 行第 ${index % size + 1} 列`));
  return {
    kind, dimensions: `${size} × ${size}，`,
    html: `<div class="mc-grid mc-grid-${size}">${cells.join('')}</div>`,
  };
}

function stationLayout(data, count, slot) {
  const { type } = data;
  if (typeof type !== 'string' || !Object.hasOwn(stations, type)) {
    throw new Error(`type 请填写 ${Object.keys(stations).join('、')}，工作台配方请省略 type`);
  }
  const { name, fields } = stations[type];
  const allowed = ['type', 'result', 'count', ...fields];
  for (const field of Object.keys(data)) {
    if (!allowed.includes(field)) throw new Error(`${name}配方不支持 ${field} 字段`);
  }
  for (const field of fields) {
    if (field === 'fuel' && data.fuel === undefined) continue;
    if (typeof data[field] !== 'string' || !data[field].trim()) throw new Error(`请用 ${field} 指定${name}的物品词条`);
  }

  function part(field, label) {
    // One fuel item can power several operations, so it is only a visual reference.
    const empty = field === 'fuel' && data.fuel === undefined;
    const cell = empty
      ? `<span class="mc-slot mc-empty">${type === 'brewing' ? icon('flame') : ''}</span>`
      : slot(data[field], label, field !== 'fuel');
    return `<div class="mc-part">${cell}<span aria-hidden="${!empty}">${label}</span></div>`;
  }

  let inputs;
  switch (type) {
    case 'furnace':
      inputs = `${part('input', '原料')}${icon('flame', 'mc-heat', 18)}${part('fuel', '燃料')}`;
      break;
    case 'brewing': {
      if (count > 3) throw new Error('酿造台的 count 必须是 1 至 3 的整数');
      const ingredient = part('ingredient', '药材');
      const bottles = Array.from({ length: 3 }, (_, i) => i < count
        ? slot(data.base, `第 ${i + 1} 瓶基底`)
        : `<span class="mc-slot mc-empty" aria-hidden="true">${icon('flask-round')}</span>`);
      inputs = `${part('fuel', '燃料')}${ingredient}<div class="mc-bottles">${bottles.join('')}</div>`;
      break;
    }
    case 'smithing':
      inputs = [part('template', '模板'), part('base', '装备'), part('addition', '材料')].join(icon('plus', '', 14));
      break;
    case 'stonecutting':
      inputs = part('input', '原料');
      break;
  }
  return { kind: name, html: `<div class="mc-station mc-${type}">${inputs}</div>` };
}

export function renderCrafting(source, entry, lookup, base) {
  const data = parse(source);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('请使用 YAML 键值表');
  const { result = entry.slug, count = 1 } = data;
  if (!entry.slug && !result) throw new Error('独立页面中的合成表需用 result 指定产物词条');
  if (!Number.isSafeInteger(count) || count < 1) throw new Error('count 必须是正整数');

  const totals = new Map();
  // Shaped grids and workstations can use the same items in different slots.
  const layout = data.ingredients === undefined ? [] : undefined;
  let fuel;
  function slot(key, position, consumed = true) {
    const item = resolveItem(key, entry, lookup);
    if (consumed) {
      totals.set(item.slug, (totals.get(item.slug) ?? 0) + 1);
      layout?.push([position, item.slug]);
    } else fuel = item.slug;
    const image = entryIcon(item, base, { lazy: true });
    return `<a class="mc-slot" href="${e(item.url)}" data-item="${e(item.slug)}" aria-label="${position}，${e(item.title)}">${image || `<span>${e(item.title)}</span>`}</a>`;
  }

  const { kind, html, dimensions = '' } = data.type === undefined
    ? gridLayout(data, slot)
    : stationLayout(data, count, slot);
  if (data.type) entry._searchTerms.add(kind);
  if (data.type === 'brewing') entry._searchTerms.add('炼药台');
  const output = resolveItem(result, entry, lookup);
  const inputs = Array.from(totals, ([item, count]) => ({ item, count }));
  const id = recordRelation(entry, { type: 'crafting', method: kind, inputs, layout, fuel, result: output.slug, count });
  // The first recipe for this page can also drive the existing batch calculator.
  if (output === entry && !entry.recipe.length) entry.recipe = inputs;
  const unit = data.type === 'brewing' ? '瓶' : '个';
  return `<figure class="mc-crafting" id="${id}" aria-label="${kind}，${dimensions}产出 ${count} ${unit}${e(output.title)}">
    <div class="mc-recipe">
      ${html}
      <div class="mc-arrow">${icon('arrow-right', '', 24)}<span>${kind}</span></div>
      <a class="mc-result" href="${e(output.url)}" data-item="${e(output.slug)}">
        <span class="mc-slot">${entryIcon(output, base, { size: 48, fallback: 'package', fallbackSize: 32, lazy: true })}
          ${count > 1 ? `<span class="mc-quantity">×${count}</span>` : ''}</span>
        <span>${e(output.title)}</span>
      </a>
    </div>
  </figure>\n`;
}
