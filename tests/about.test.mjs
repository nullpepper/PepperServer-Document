import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { wikiAssets } from '../scripts/wiki-assets.mjs';
import { site, aboutTitle } from '../src/config.js';
import { loadWiki } from '../src/content.mjs';
import { articleHTML } from '../src/data.js';
import { icon } from '../src/icons.js';
import { pageTitle, renderApp } from '../src/render.js';

const base = '/manual/';
const render = wiki => renderApp({ route: 'about', base, ...wiki });

function wiki(body, items = {}, minecraft = true) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lorely-about-'));
  try {
    if (body !== undefined) fs.writeFileSync(path.join(dir, 'about.md'), body);
    fs.mkdirSync(path.join(dir, 'items'));
    for (const [slug, text] of Object.entries(items)) fs.writeFileSync(path.join(dir, 'items', slug + '.md'), text);
    return loadWiki({ dir, base, categories: [{ id: 'items' }], minecraft });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('about labels only shorten the sidebar while the full title and navigation text are escaped', t => {
  const original = site.about;
  t.after(() => { site.about = original; });
  site.about = { title: ' 星河 & <指南> ', label: '<关于>', icon: 'swords' };
  const page = wiki('\uFEFF---\r\nsummary: 页面摘要\r\n---\r\n# 原标题\r\n\r\n欢迎阅读。');
  const html = render(page);
  assert.equal(page.about.summary, '页面摘要');
  assert.equal(pageTitle(aboutTitle()), '星河 & <指南> · ' + site.title);
  assert.match(html, /<h1>星河 &amp; &lt;指南&gt;<\/h1>/);
  assert.match(html, /<span aria-current="page">星河 &amp; &lt;指南&gt;<\/span>/);
  assert.doesNotMatch(html, /原标题|页面摘要|<关于>|<指南>/);
  const sidebarLink = html => html.match(/<a [^>]*href="\/manual\/about\/"[^>]*>.*?<\/a>/s)?.[0];
  const link = sidebarLink(html);
  assert.ok(link?.includes(icon('swords', '', 18)));
  assert.match(link, /aria-current="page".*&lt;关于&gt;/s);
  delete site.about.label;
  assert.match(sidebarLink(render(page)), /星河 &amp; &lt;指南&gt;/);
  site.about = { title: '   ' };
  assert.match(sidebarLink(render(page)), /关于文档/);
});

test('about Markdown resolves wiki and file links, images and headings under the site base', () => {
  const { about, entries } = wiki([
    '阅读 **须知** 与[[宝石|材料]]。', '[详情](./items/gem.md?x=1#notes)', '![封面](/art.png)',
    '## Writing', '## Writing', '> [!TIP]\n> <script>示例</script>',
  ].join('\n\n'), { gem: '# 宝石\n\n## Notes' });
  assert.equal(about.summary, '阅读 须知 与材料。');
  assert.match(about.html, /<strong>须知<\/strong>/);
  assert.match(about.html, /href="\/manual\/wiki\/gem\/"/);
  assert.match(about.html, /href="\/manual\/wiki\/gem\/\?x=1#notes"/);
  assert.match(about.html, /src="\/manual\/art.png"/);
  assert.match(about.html, /callout-tip/);
  assert.match(about.html, /&lt;script&gt;/);
  assert.deepEqual(entries[0].backlinks, []);
  assert.deepEqual(render({ about, entries }).match(/id="writing[^"]*"/g), ['id="writing"', 'id="writing-2"', 'id="writing-3"']);
});

test('lazy and static about pages agree without shadowing a real wiki/about article or polluting search', async t => {
  const { about, entries } = wiki('独立页面正文', { about: '# 同名词条\n\n普通正文' });
  const files = wikiAssets(entries, about);
  const index = files.get('wiki-data.json');
  assert.deepEqual(index.map(entry => entry.slug), ['about']);
  assert.deepEqual(Object.keys(files.get('wiki-search.json')), ['about']);
  assert.doesNotMatch(JSON.stringify([index, files.get('wiki-search.json')]), /独立页面正文/);
  assert.match(files.get('wiki/about/body.json').html, /普通正文/);
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, base + 'about/body.json');
    return Response.json(files.get('about/body.json'));
  });
  const lazy = { url: base + 'about/' };
  assert.equal(await articleHTML(lazy), about.html);
  assert.equal(render({ entries: index, about: lazy }), render({ entries, about }));
  assert.equal(await articleHTML(lazy), about.html);
  assert.equal(fetch.mock.callCount(), 1);
});

test('an empty wiki still has a working about anchor and no searchable entries', () => {
  const { entries, about } = wiki('欢迎访问');
  assert.deepEqual(entries, []);
  assert.deepEqual(Object.keys(wikiAssets(entries, about).get('wiki-search.json')), []);
  assert.match(renderApp({ entries, base }), /href="\/manual\/about\/#writing"/);
  assert.match(render({ entries, about }), /id="writing"[\s\S]*欢迎访问/);
  assert.equal(wiki().about.html, '');
});

test('about trades render without adding article sources, uses or backlinks', () => {
  const { about, entries } = wiki('~~~trade\ntrades: [{cost: gem, result: ring}]\n~~~', { gem: '# 宝石', ring: '# 戒指' });
  assert.match(about.html, /class="mc-trade-row" id="mc-action-1"/);
  for (const entry of entries) {
    assert.deepEqual(entry.backlinks, []);
    assert.doesNotMatch(entry.html, /mc-relations/);
  }
});

test('about components follow the Minecraft switch and require an explicit crafting result', () => {
  const items = { gem: '# 宝石', ring: '# 戒指' };
  const text = ':item[gem]\n\n~~~crafting\ningredients: [gem]\nresult: ring\n~~~';
  const { about } = wiki(text, items);
  assert.match(about.html, /data-item="gem"/);
  assert.match(about.html, /mc-crafting/);
  assert.match(about.html, /href="\/manual\/wiki\/ring\/"/);
  const literal = wiki(text, items, false).about.html;
  assert.match(literal, /:item\[gem\]/);
  assert.match(literal, /language-crafting/);
  assert.doesNotMatch(literal, /mc-crafting|data-item=/);
  assert.throws(() => wiki(text.replace('result: ring', ''), items), /about\.md: 第 3 行 .*result/);
});
