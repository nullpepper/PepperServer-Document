import { renderMotd } from './motd.js';

const cache = new Map();
const pending = new Map();

function cleanText(text) {
  return typeof text === 'string' ? text.trim() : '';
}

function serverStatus(data) {
  if (typeof data?.online !== 'boolean') throw new Error('服务器状态格式错误');
  if (!data.online) return { state: 'offline' };
  const { online, max } = data.players ?? {};
  const validCount = value => Number.isSafeInteger(value) && value >= 0;
  return {
    state: 'online',
    players: validCount(online) ? String(online) + (validCount(max) ? ' / ' + max : '') : '',
    version: cleanText(data.version?.name_clean ?? data.version?.name),
    motd: cleanText(data.motd?.raw) || cleanText(data.motd?.clean),
  };
}

export async function getServerStatus(edition, address, refresh = false) {
  const url = `https://api.mcstatus.io/v2/status/${edition}/${address}` + (edition === 'java' ? '?query=false' : '');
  if (pending.has(url)) return pending.get(url);
  const saved = cache.get(url);
  if (!refresh && saved?.expires > Date.now()) return saved.status;
  cache.delete(url);
  const request = fetch(url, {
    signal: AbortSignal.timeout(8000), credentials: 'omit', referrerPolicy: 'no-referrer',
    cache: refresh ? 'reload' : 'default',
  }).then(async response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const status = serverStatus(await response.json());
    cache.set(url, { status, expires: Date.now() + 30000 });
    return status;
  }).finally(() => pending.delete(url));
  pending.set(url, request);
  return request;
}

const labels = { loading: '查询中', online: '在线', offline: '离线', error: '查询失败' };

function display(card, { state, players, version, motd }) {
  card.dataset.state = state;
  card.querySelector('.mc-server-state').textContent = labels[state];
  card.querySelector('.mc-server-refresh').disabled = state === 'loading';
  if (state === 'loading') return;

  // Preserve the author's version when the card has one.
  const versionLabel = card.querySelector('[data-server-version]');
  if (versionLabel) versionLabel.textContent = version || '';
  const count = card.querySelector('.mc-server-players');
  count.hidden = !players;
  count.querySelector('span').textContent = players || '';
  renderMotd(card.querySelector('.mc-server-motd'), motd || '', card.dataset.edition);
}

export function watchServers(prose) {
  const cards = [...prose.querySelectorAll('[data-server]')];
  const observer = window.IntersectionObserver && new IntersectionObserver(changes => {
    for (const { target, isIntersecting } of changes) {
      if (isIntersecting && !target.dataset.state) update(target);
    }
  }, { rootMargin: '240px' });

  async function update(card, refresh = false) {
    if (!card.isConnected) return;
    const { server, edition } = card.dataset;
    const group = cards.filter(other => other.dataset.server === server && other.dataset.edition === edition);
    for (const other of group) {
      observer?.unobserve(other);
      display(other, { state: 'loading' });
    }
    const status = await getServerStatus(edition, server, refresh).catch(() => ({ state: 'error' }));
    if (!card.isConnected) return;
    for (const other of group) display(other, status);
  }

  for (const card of cards) {
    const button = card.querySelector('.mc-server-refresh');
    button.hidden = false;
    button.addEventListener('click', () => update(card, true));
    if (observer) observer.observe(card);
    else if (!card.dataset.state) update(card);
  }
  return () => observer?.disconnect();
}
