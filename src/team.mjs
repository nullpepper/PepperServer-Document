import { parse } from 'yaml';
import { assetPath, skinModel } from './component-assets.mjs';
import { escape as e, icon, imageTag } from './icons.js';

function portrait({ name, skin, avatar, model }, base, field, imagePath) {
  if (skin !== undefined && avatar !== undefined) throw new Error(`${field} 的 skin 和 avatar 只能填写一个`);
  if (model !== undefined && skin === undefined) throw new Error(`${field} 设置 model 时需要填写 skin`);
  if (skin === undefined && avatar === undefined) return `<span class="mc-avatar" aria-hidden="true">${e(String.fromCodePoint(name.codePointAt(0)))}</span>`;
  const path = skin !== undefined ? assetPath(skin, `${field}.skin`, true) : assetPath(avatar, `${field}.avatar`);
  const url = base + imagePath(path);
  const image = imageTag(url, 'alt="" loading="lazy" decoding="async"');
  if (skin === undefined) return `<span class="mc-avatar">${image}</span>`;
  // The two crops share one texture URL and need no canvas or client script.
  return `<span class="mc-avatar mc-avatar-skin">${image}${image}
    <button type="button" data-preview-skin="${e(url)}" data-name="${e(name)}" data-model="${skinModel(model)}" aria-label="查看 ${e(name)} 的 3D 皮肤" title="查看 3D 皮肤"></button>
  </span>`;
}

function memberCard(member, index, base, imagePath) {
  const field = `members[${index}]`;
  if (!member || typeof member !== 'object' || Array.isArray(member)) throw new Error(`${field} 必须是 YAML 键值表`);
  for (const key of ['name', 'role', 'description', 'link']) {
    if (member[key] !== undefined && typeof member[key] !== 'string') throw new Error(`${field}.${key} 必须是字符串`);
  }
  const name = member.name?.trim();
  if (!name) throw new Error(`${field}.name 不能为空`);
  const role = member.role?.trim();
  const description = member.description?.trim();
  const link = member.link?.trim();
  let title = e(name);
  if (link) {
    if (!/^https:\/\/[^/]/i.test(link) || /[\s\\]/.test(link) || !URL.canParse(link)) {
      throw new Error(`${field}.link 需要有效的 HTTPS 链接`);
    }
    title = `<a href="${e(link)}" target="_blank" rel="noopener noreferrer">${title}${icon('arrow-up-right', '', 15)}</a>`;
  }
  return `<li class="mc-member">
    <div class="mc-member-head">
      ${portrait({ ...member, name }, base, field, imagePath)}
      <div><strong>${title}</strong>${role ? `<span class="mc-member-role">${e(role)}</span>` : ''}</div>
    </div>
    ${description ? `<div class="mc-member-description">${e(description)}</div>` : ''}
  </li>`;
}

export function renderTeam(source, base = '/', imagePath = path => path) {
  const data = parse(source);
  const members = Array.isArray(data) ? data : data?.members;
  if (!Array.isArray(members) || !members.length) throw new Error('members 必须是至少包含一位成员的数组');
  return `<ul class="mc-team" role="list">${members.map((member, index) => memberCard(member, index, base, imagePath)).join('')}</ul>\n`;
}
