import { parse } from 'yaml';
import { entryIcon, escape as e, icon } from './icons.js';
import { recordRelation, resolveItem } from './item-relations.mjs';

const levels = ['新手', '学徒', '老手', '专家', '大师'];

function levelName(value, field) {
  if (value === undefined) return '';
  if (Number.isInteger(value) && value >= 1 && value <= levels.length) return levels[value - 1];
  if (typeof value === 'string' && levels.includes(value.trim())) return value.trim();
  throw new Error(`${field} 请填写 1 至 5 的整数或${levels.join('、')}`);
}

function checkFields(data, field, keys) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(`${field} 必须是 YAML 键值表`);
  for (const key of Object.keys(data)) {
    if (!keys.includes(key)) throw new Error(`${field} 不支持 ${key} 字段`);
  }
}

function quantity(value, field) {
  if (!Number.isSafeInteger(value) || value < 1) throw new Error(`${field} 必须是正整数`);
  return value;
}

function itemLink(item, count, base, label) {
  const image = entryIcon(item, base, { fallback: 'package', lazy: true });
  return `<a class="mc-trade-item" href="${e(item.url)}" data-item="${e(item.slug)}" aria-label="${label} ${count} × ${e(item.title)}">
    <span class="mc-trade-icon">${image}</span>
    <span>${e(item.title)}${count > 1 ? ` <span class="mc-trade-count">×${count}</span>` : ''}</span>
  </a>`;
}

export function renderTrade(source, entry, lookup, base) {
  const data = parse(source);
  checkFields(data, 'trade', ['profession', 'level', 'trades']);
  if (data.profession !== undefined && (typeof data.profession !== 'string' || !data.profession.trim())) {
    throw new Error('profession 必须是非空字符串');
  }
  const profession = data.profession?.trim() || '村民';
  const defaultLevel = levelName(data.level, 'level');
  if (!Array.isArray(data.trades) || !data.trades.length) throw new Error('trades 必须是至少包含一笔交易的数组');
  entry._searchTerms.add('村民交易');
  entry._searchTerms.add(profession);

  const rows = data.trades.map((trade, index) => {
    const field = `trades[${index}]`;
    checkFields(trade, field, ['cost', 'result', 'count', 'maxUses', 'level']);
    const { cost, result, count = 1, maxUses } = trade;
    const level = levelName(trade.level, `${field}.level`) || defaultLevel;
    if (level) entry._searchTerms.add(level);
    quantity(count, `${field}.count`);
    if (maxUses !== undefined) quantity(maxUses, `${field}.maxUses`);
    if (typeof result !== 'string' || !result.trim()) throw new Error(`请用 ${field}.result 指定换得的物品`);
    const costs = Array.isArray(cost) ? cost : [cost];
    if (cost === undefined || !costs.length || costs.length > 2) throw new Error(`${field}.cost 需要 1 至 2 个物品`);
    const payment = costs.map((value, i) => {
      const path = `${field}.cost[${i}]`;
      const part = typeof value === 'string' ? { item: value } : value;
      checkFields(part, path, ['item', 'count']);
      const { item, count = 1 } = part;
      if (typeof item !== 'string' || !item.trim()) throw new Error(`请用 ${path}.item 指定支付的物品`);
      return { item: resolveItem(item, entry, lookup), count: quantity(count, `${path}.count`) };
    });
    const output = resolveItem(result, entry, lookup);
    const inputs = payment.map(({ item, count }) => ({ item: item.slug, count }));
    const id = recordRelation(entry, { type: 'trade', inputs, result: output.slug, count, profession, level, maxUses });
    const prices = payment.map(({ item, count }) => itemLink(item, count, base, '支付')).join(icon('plus', '', 14));
    return `<li class="mc-trade-row" id="${e(id)}">
      ${level || maxUses ? `<div class="mc-trade-meta">
        ${level ? `<span class="mc-trade-level">${level}</span>` : ''}
        ${maxUses ? `<span>最多 ${maxUses} 次</span>` : ''}
      </div>` : ''}
      <div class="mc-trade-cost">${prices}</div>
      ${icon('arrow-right', 'mc-trade-arrow', 20)}
      ${itemLink(output, count, base, '换得')}
    </li>`;
  });
  const caption = profession === '村民' ? '<strong>村民交易</strong>' : `<strong>${e(profession)}</strong><span>村民交易</span>`;
  return `<figure class="mc-trade">
    <figcaption>${icon('store', '', 18)}${caption}</figcaption>
    <ul role="list">${rows.join('')}</ul>
  </figure>\n`;
}
