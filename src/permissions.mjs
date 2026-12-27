import { parse } from 'yaml';
import { escape as e, icon } from './icons.js';
import { parseMinecraftText, renderTextRuns } from './minecraft-text.js';

function checkFields(data, field, keys) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(`${field} 必须是 YAML 键值表`);
  for (const key of Object.keys(data)) {
    if (!keys.includes(key)) throw new Error(`${field} 不支持 ${key} 字段`);
  }
}

function text(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${field} 必须是非空字符串`);
  return value.trim();
}

function uniqueName(name, field, names) {
  const key = name.toLowerCase();
  if (names.has(key)) throw new Error(`${field}.name 名称重复「${name}」`);
  names.add(key);
}

function styledText(value, field, entry) {
  const runs = parseMinecraftText(text(value, field));
  const plain = runs.map(run => run.text).join('').trim();
  if (!plain) throw new Error(`${field} 不能只有样式代码`);
  entry._searchTerms.add(plain);
  const html = renderTextRuns(runs);
  return { plain, html: runs.some(run => run.color) ? `<span class="mc-text mc-text-inline">${html}</span>` : html };
}

function permissionValue(value, field, entry) {
  if (typeof value === 'boolean') {
    const label = value ? '有权限' : '无权限';
    return `<span role="img" aria-label="${label}">${icon(value ? 'check' : 'x', value ? 'mc-allowed' : 'mc-denied', 18)}</span>`;
  }
  if (Number.isFinite(value)) return String(value);
  if (typeof value === 'string') return styledText(value, field, entry).html;
  throw new Error(`${field} 必须是布尔值、有限数字或非空字符串`);
}

export function renderPermissions(source, entry) {
  const data = parse(source);
  checkFields(data, 'permissions', ['title', 'groups', 'permissions']);
  const { groups, permissions } = data;
  const title = data.title === undefined ? '权限组对比' : text(data.title, 'title');
  if (!Array.isArray(groups) || groups.length < 2) throw new Error('groups 至少需要 2 个权限组');
  if (!Array.isArray(permissions) || !permissions.length) throw new Error('permissions 至少需要 1 项权限');
  entry._searchTerms.add('权限组对比');
  entry._searchTerms.add(title);

  const groupNames = new Set();
  const columns = groups.map((group, i) => {
    const field = `groups[${i}]`;
    checkFields(group, field, ['name', 'price', 'highlight']);
    const name = styledText(group.name, `${field}.name`, entry);
    uniqueName(name.plain, field, groupNames);
    const { price, highlight = false } = group;
    if (typeof highlight !== 'boolean') throw new Error(`${field}.highlight 必须是 true 或 false`);
    if (price !== undefined && !(typeof price === 'string' && price.trim()) && !(Number.isFinite(price) && price >= 0)) {
      throw new Error(`${field}.price 必须是非空字符串或非负有限数字`);
    }
    const cost = price === undefined ? '' : `<span class="mc-price">${e(String(price).trim())}</span>`;
    const attr = highlight ? ' class="is-highlighted"' : '';
    return { attr, heading: `<th scope="col"${attr}>${name.html}${cost}</th>` };
  });

  const rowNames = new Set();
  let sameRows = 0;
  const rows = permissions.map((row, i) => {
    const field = `permissions[${i}]`;
    checkFields(row, field, ['name', 'node', 'values']);
    const name = text(row.name, `${field}.name`);
    uniqueName(name, field, rowNames);
    const node = row.node === undefined ? '' : text(row.node, `${field}.node`);
    if (!Array.isArray(row.values) || row.values.length !== columns.length) {
      throw new Error(`${field}.values 请按 groups 顺序填写 ${columns.length} 个值`);
    }
    // Compare before highlighting columns. A change of color alone can distinguish two prefixes.
    const cells = row.values.map((value, j) => permissionValue(value, `${field}.values[${j}]`, entry));
    const same = cells.every(cell => cell === cells[0]);
    if (same) sameRows++;
    return `<tr${same ? ' class="is-same"' : ''}>
      <th scope="row">${e(name)}${node ? `<span class="mc-permission-node">${e(node)}</span>` : ''}</th>
      ${cells.map((cell, j) => `<td${columns[j].attr}>${cell}</td>`).join('')}
    </tr>`;
  });
  const filter = sameRows && sameRows < rows.length
    ? '<label>仅显示差异<input type="checkbox" role="switch"></label>' : '';
  return `<figure class="mc-permissions">
    <figcaption>${icon('users-round', '', 18)}<strong>${e(title)}</strong>${filter}</figcaption>
    <div class="mc-permissions-scroll" tabindex="0">
      <table aria-label="${e(title)}" style="--group-count:${columns.length}">
        <thead><tr><th scope="col">权限项</th>${columns.map(column => column.heading).join('')}</tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    </div>
  </figure>\n`;
}
