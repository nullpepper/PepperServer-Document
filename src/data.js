// Repaints and rapid navigation can ask for the same article before it arrives.
// Keep just the in-flight request here. Completed content lives on its entry.
const pending = new Map();

export function readJSON(url) {
  if (!pending.has(url)) {
    pending.set(url, fetch(url).then(async (response) => {
      const data = await response.json().catch(() => { throw new Error(`HTTP ${response.status} · 数据格式错误`); });
      if (!response.ok) throw new Error(data?.error || `HTTP ${response.status}`);
      return data;
    }).finally(() => pending.delete(url)));
  }
  return pending.get(url);
}

export async function articleHTML(entry) {
  if (entry.html === undefined) {
    const data = await readJSON(entry.url + 'body.json');
    if (typeof data?.html !== 'string') throw new Error('词条正文格式错误');
    entry.html = data.html;
  }
  return entry.html;
}

export async function loadSearchText(entries, base) {
  const text = await readJSON(base + 'wiki-search.json');
  if (!text || typeof text !== 'object' || Array.isArray(text)) throw new Error('搜索索引格式错误');
  for (const entry of entries) {
    entry.text = typeof text[entry.slug] === 'string' ? text[entry.slug] : '';
  }
}
