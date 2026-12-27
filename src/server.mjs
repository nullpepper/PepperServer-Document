import { isIPv6 } from 'node:net';
import { parse } from 'yaml';
import { entryIcon, escape as e, icon } from './icons.js';

function connectionAddress(address, port) {
  // Brackets keep an IPv6 literal unambiguous when a port is present.
  const match = /^(\[[\da-f:.]+\]|[\p{L}\p{N}_.-]+)(?::(\d{1,5}))?$/iu.exec(address);
  const host = match?.[1];
  if (!host || (host.startsWith('[') ? !isIPv6(host.slice(1, -1)) :
    host.length > 253 || host.split('.').some(label => !label || label.length > 63 || /^-|-$/.test(label)))) {
    throw new Error('address 请填写服务器域名或 IP，可带端口，如 play.example.com:25565');
  }
  if (match[2]) {
    if (port !== undefined) throw new Error('address 已包含端口，请移除 port');
    port = Number(match[2]);
  }
  if (port === undefined) return host;
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('port 必须是 1 至 65535 的整数');
  return `${host}:${port}`;
}

export function parseServer(source, servers) {
  let data = parse(source);
  if (data && Object.hasOwn(data, 'id')) {
    const { id } = data;
    if (typeof id !== 'string' || !id.trim() || !Object.hasOwn(servers, id)) {
      throw new Error(`找不到服务器「${id}」，请检查 src/config.js 中的 servers`);
    }
    if (Object.keys(data).length !== 1) throw new Error('引用服务器配置时只需填写 id');
    data = servers[id];
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('请使用 YAML 键值表');
  const { edition = 'java', status = false } = data;
  if (!['java', 'bedrock'].includes(edition)) throw new Error('edition 必须是 java 或 bedrock');
  if (typeof status !== 'boolean') throw new Error('status 必须是 true 或 false');
  const server = { edition, status };
  for (const key of ['name', 'icon', 'description', 'version', 'address']) {
    if (data[key] !== undefined && typeof data[key] !== 'string') throw new Error(`${key} 必须是字符串`);
    server[key] = data[key]?.trim() || '';
  }
  server.address = connectionAddress(server.address, data.port);
  server.name ||= 'Minecraft 服务器';
  return server;
}

export function renderServer({ name, address, edition, version, description, icon: sprite, status }, base) {
  const live = status ? ` data-server="${e(address)}" data-edition="${edition}"` : '';
  return `<div class="mc-server"${live}>
    <div class="mc-server-head">
      <span class="mc-server-icon">${entryIcon({ sprite }, base, { fallback: 'server', fallbackSize: 24, lazy: true })}</span>
      <strong>${e(name)}</strong>
      <div class="mc-server-meta">
        <span>${edition === 'java' ? 'Java 版' : '基岩版'} <span${status && !version ? ' data-server-version' : ''}>${e(version)}</span></span>
        ${status ? `<span class="mc-server-players" title="在线人数" hidden>${icon('users-round', '', 15)}<span></span></span>` : ''}
      </div>
      ${status ? `<div class="mc-server-live">
        <span class="mc-server-state" role="status">待查询</span>
        <button type="button" class="icon-button mc-server-refresh" aria-label="刷新服务器状态" title="刷新服务器状态" hidden>${icon('refresh', '', 16)}</button>
      </div>` : ''}
    </div>
    ${description ? `<div class="mc-server-description">${e(description)}</div>` : ''}
    ${status ? '<div class="mc-server-motd" hidden></div>' : ''}
    <div class="mc-server-address">
      <code>${e(address)}</code>
      <button type="button" class="mc-server-copy" data-copy="服务器地址" aria-label="复制服务器地址">${icon('copy', '', 15)}复制</button>
    </div>
  </div>\n`;
}
