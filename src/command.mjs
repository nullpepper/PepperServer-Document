import { parse } from 'yaml';
import { escape as e, icon } from './icons.js';

function highlight(command) {
  // Split before escaping so literal brackets in the command survive copying.
  return command.split(/(^\S+|<[^<>]+>|\[[^\[\]]+\])/g).map((part, index) => {
    if (index === 1) return `<b>${e(part)}</b>`;
    return index % 2 ? `<span>${e(part)}</span>` : e(part);
  }).join('');
}

export function renderCommand(source) {
  const text = source.trim();
  const data = text.startsWith('/') ? { command: text } : parse(text);
  if (typeof data?.command !== 'string' || !/^\/\S/.test(data.command) || /[\r\n]/.test(data.command)) {
    throw new Error('command 必须是以 / 开头的单行指令');
  }
  for (const key of ['description', 'permission', 'cooldown']) {
    if (data[key] != null && typeof data[key] !== 'string') throw new Error(`${key} 必须是字符串`);
  }
  const { command, description, permission, cooldown, args = {} } = data;
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('args 必须是参数名与说明的键值表');
  const rows = Object.entries(args).map(([name, detail]) => {
    if (!name.trim() || typeof detail !== 'string' || !detail.trim()) throw new Error('args 的参数名与说明必须是非空字符串');
    return `<div><dt>${e(name)}</dt><dd>${e(detail)}</dd></div>`;
  }).join('');
  const meta = [
    permission && `<span>${icon('key', '', 14)}权限 <b>${e(permission)}</b></span>`,
    cooldown && `<span>${icon('clock', '', 14)}冷却 <b>${e(cooldown)}</b></span>`,
  ].filter(Boolean).join('');
  return `<div class="mc-command">
    <div class="mc-command-line">
      ${icon('terminal', '', 19)}
      <code>${highlight(command)}</code>
      <button type="button" class="icon-button mc-command-copy" data-copy="指令" aria-label="复制指令" title="复制指令">${icon('copy', '', 17)}</button>
    </div>
    ${description ? `<div class="mc-command-description">${e(description)}</div>` : ''}
    ${rows ? `<dl class="mc-command-args">${rows}</dl>` : ''}
    ${meta ? `<div class="mc-command-meta">${meta}</div>` : ''}
  </div>\n`;
}
