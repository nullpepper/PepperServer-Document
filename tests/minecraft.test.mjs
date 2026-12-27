import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { loadContent, loadWiki } from '../src/content.mjs';
import { getServerStatus } from '../src/server-status.js';
import { parseMotd } from '../src/motd.js';
import { validSkinSize, skinLayout, skinRenderer } from '../src/skin-model.js';

function wiki(page, minecraft = true, servers = {}, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lorely-mc-'));
  try {
    fs.mkdirSync(path.join(dir, 'items'));
    const files = {
      gem: '---\ntitle: 宝石\naliases: [晶体]\nsprite: sprites/gem.png\nlore: [星光]\nenchantments: [耐久 III]\n---',
      stick: '# 木棍',
      result: '# 成品',
      page,
      ...extra,
    };
    for (const [slug, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, 'items', slug + '.md'), text);
    const entries = loadContent({ dir, categories: [{ id: 'items' }], base: '/manual/', minecraft, servers });
    return Object.fromEntries(entries.map(entry => [entry.slug, entry]));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const fence = (type, body) => ['~~~' + type, body, '~~~'].join('\n');
// Item links may also appear below the original recipe in the generated index.
const craftingFigure = page => page.html.match(/<figure\b[^>]*class="mc-crafting"[^>]*>[\s\S]*?<\/figure>/)?.[0];

test('disabling Minecraft preserves ordinary Markdown and wiki links', () => {
  const { page } = wiki([':item[gem] [[宝石]]', fence('command', 'example'), fence('crafting', 'example')].join('\n\n'), false);
  assert.doesNotMatch(page.html, /mc-command|mc-crafting|data-item=/);
  assert.match(page.html, /:item\[gem\]/);
  assert.match(page.html, /language-command/);
  assert.deepEqual(page.links, ['gem']);
});

test('item labels become searchable plain text and do not create nested links or alt text backlinks', () => {
  const { page, stick } = wiki('拿到 :item[gem]。\n\n![手持 :item[stick]](/art.png)\n\n[:item[stick]](result.md)');
  assert.equal(page.summary, '拿到 宝石。');
  assert.match(page.text, /宝石/);
  assert.match(page.html, /alt="手持 木棍"/);
  assert.deepEqual(stick.backlinks, []);
  assert.equal(page.html.match(/<a\b/g)?.length, 2);
});

test('items resolve slugs and aliases, retain tooltip fields and share backlinks with wiki links', () => {
  const { page, gem } = wiki(':item[gem] :item[晶体|<稀有>] [[宝石]] :item[未发布]');
  assert.equal(page.html.match(/<a\b[^>]*data-item="gem"/g)?.length, 2);
  assert.match(page.html, /href="\/manual\/wiki\/gem\/"/);
  assert.match(page.html, /src="\/manual\/sprites\/gem\.png"/);
  assert.match(page.html, /&lt;稀有&gt;/);
  assert.match(page.html, /wiki-link/);
  assert.match(page.html, /wiki-missing/);
  assert.deepEqual(page.links, ['gem']);
  assert.deepEqual(gem.backlinks, ['page']);
  assert.deepEqual(gem.lore, ['星光']);
  assert.deepEqual(gem.enchantments, ['耐久 III']);
});

test('code and unrelated fences preserve literal component examples', () => {
  const { page } = wiki('`:item[gem]`\n\n' + fence('yaml', 'command: /help\nitem: :item[stick]'));
  assert.match(page.html, /:item\[gem\]/);
  assert.match(page.html, /:item\[stick\]/);
  assert.doesNotMatch(page.html, /data-item=|mc-command/);
  assert.deepEqual(page.links, []);
});

test('skin previews resolve local textures and escape names in every model', () => {
  const path = 'skins/fern.png';
  for (const model of ['auto', 'classic', 'slim']) {
    const source = model === 'auto' ? path : 'src: ' + path + '\nname: "<玩家>"\nmodel: ' + model;
    const { html } = wiki(fence('skin', source)).page;
    assert.match(html, /class="[^"]*\bmc-skin(?=[" ])/);
    assert.match(html, /data-skin="\/manual\/skins\/fern\.png"/);
    assert.ok(html.includes('data-model="' + model + '"'));
    if (model !== 'auto') assert.match(html, /&lt;玩家&gt;/);
    assert.doesNotMatch(html, /<玩家>/);
  }
});

test('team cards accept skins, avatars and text-only members under the configured base', () => {
  const body = [
    'members:', '  - name: "<玩家>"', '    skin: skins/fern.png', '    model: slim', '    role: "A & B"',
    '    description: "<script>示例</script>"', '    link: https://example.org/fern',
    '  - name: 松', '    avatar: avatars/pine.png', '  - name: 橙',
  ].join('\n');
  const { html } = wiki(fence('team', body)).page;
  assert.match(html, /class="[^"]*\bmc-team(?=[" ])/);
  assert.match(html, /data-preview-skin="\/manual\/skins\/fern\.png"[^>]*data-model="slim"/);
  assert.equal(html.match(/data-preview-skin/g)?.length, 1);
  assert.equal(html.match(/class="[^"]*\bmc-member(?=[" ])/g)?.length, 3);
  for (const text of ['&lt;玩家&gt;', 'A &amp; B', '&lt;script&gt;', '橙', 'href="https://example.org/fern"',
    'src="/manual/skins/fern.png"', 'src="/manual/avatars/pine.png"']) assert.ok(html.includes(text), text);
  assert.doesNotMatch(html, /<玩家>|<script>/);
});

test('disabled skin and team fences remain ordinary code without validating their contents', () => {
  const { html } = wiki(fence('skin', 'example') + '\n\n' + fence('team', 'example'), false).page;
  assert.match(html, /language-skin/);
  assert.match(html, /language-team/);
  assert.doesNotMatch(html, /mc-skin|mc-team|data-skin=/);
});

test('invalid skin and team inputs identify the original fence line', () => {
  const invalid = {
    skin: ['src: skins/fern.png\nmodel: other', '../fern.png', 'https://example.org/fern.png', 'skins/image.jpg'],
    team: ['members: []', 'members: [{role: 管理}]', 'members: [null]',
      ...['avatar: ../icon.png', 'link: http://example.org', 'link: "javascript:example"', 'model: slim',
        'skin: skins/a.png, avatar: avatars/a.png'].map(fields => 'members: [{name: 松, ' + fields + '}]')],
  };
  for (const [kind, cases] of Object.entries(invalid)) {
    for (const body of cases) {
      const source = '# 示例\n\n' + fence(kind, body);
      assert.throws(() => wiki(source), new RegExp('page\\.md: 第 3 行 ' + kind), body);
    }
  }
});

test('skin dimensions, auto detection and forced models account for both arms and legacy textures', () => {
  for (const [w, h] of [[64, 32], [64, 64], [128, 128], [192, 96]]) assert.ok(validSkinSize(w, h));
  for (const [w, h] of [[0, 0], [32, 32], [96, 96], [64, 48]]) assert.ok(!validSkinSize(w, h));
  const image = { width: 128, height: 128, data: new Uint8ClampedArray(128 * 128 * 4) };
  assert.ok(skinLayout(image).slim);
  assert.ok(!skinLayout(image, 'classic').slim);
  for (const [x, y] of [[54, 20], [47, 63]]) {
    image.data.fill(0);
    image.data[(y * 2 * 128 + x * 2) * 4 + 3] = 255;
    assert.ok(!skinLayout(image).slim);
    assert.ok(skinLayout(image, 'slim').slim);
  }
  assert.deepEqual(skinLayout({ ...image, height: 64 }, 'slim'), { legacy: true, slim: false, scale: 2 });
});

test('the 3D view projects separate face textures, composites headwear and mirrors legacy arms', () => {
  const texture = { width: 64, height: 32, data: new Uint8ClampedArray(64 * 32 * 4) };
  function paint(x, y, width, height, color) {
    for (let row = y; row < y + height; row++) {
      for (let col = x; col < x + width; col++) texture.data.set(color, (row * 64 + col) * 4);
    }
  }
  paint(8, 8, 8, 8, [255, 0, 0, 255]);
  paint(24, 8, 8, 8, [0, 0, 255, 255]);
  paint(40, 8, 8, 8, [0, 255, 0, 128]);
  paint(44, 20, 4, 12, [255, 255, 0, 255]);
  let frame;
  const ctx = {
    canvas: { width: 112, height: 152 },
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData(image) { frame = image.data; },
  };
  function pixel(x, y) {
    const i = (y * ctx.canvas.width + x) * 4;
    return [...frame.slice(i, i + 4)];
  }
  const render = skinRenderer(ctx, texture, skinLayout(texture));
  render(0, 0, false);
  assert.deepEqual(pixel(56, 28), [255, 0, 0, 255]);
  assert.equal(pixel(30, 72)[3], 255);
  assert.equal(pixel(82, 72)[3], 255);
  render(0, 0, true);
  assert.deepEqual(pixel(56, 28), [127, 128, 0, 255]);
  render(180, 0, true);
  assert.deepEqual(pixel(56, 28), [0, 0, 255, 255]);
});

test('command cards render shorthand and escape YAML text including argument descriptions', () => {
  const command = fence('command', [
    'command: /tpa <玩家>', 'description: "<script>示例</script>"',
    'permission: server.tpa', 'cooldown: 30s', 'args:', '  玩家: "<对方>"',
  ].join('\n'));
  const { page } = wiki(command + '\n\n' + fence('command', '/help'));
  assert.equal(page.html.match(/class="mc-command"/g)?.length, 2);
  for (const value of ['/help', '/tpa', '&lt;玩家&gt;', '&lt;对方&gt;', 'server.tpa', '30s', '&lt;script&gt;']) {
    assert.ok(page.html.includes(value), value);
  }
  assert.doesNotMatch(page.html, /<script>/);
});

test('shaped crafting aggregates duplicate slots and avoids a backlink to the current article', () => {
  const grid = 'grid:\n  - [gem, gem, gem]\n  - [null, stick, null]\n  - [null, stick, null]';
  const { page, gem, stick } = wiki(fence('crafting', grid));
  assert.deepEqual(page.recipe, [{ item: 'gem', count: 3 }, { item: 'stick', count: 2 }]);
  assert.deepEqual(gem.backlinks, ['page']);
  assert.deepEqual(stick.backlinks, ['page']);
  assert.deepEqual(page.backlinks, []);
  assert.match(page.html, /data-item="gem"/);
  assert.match(page.html, /data-item="stick"/);
});

test('shapeless crafting links ingredients and the named output without changing the host recipe', () => {
  const { page, gem, result } = wiki(fence('crafting', 'ingredients: [gem]\nresult: result\ncount: 4'));
  assert.deepEqual(page.recipe, []);
  assert.deepEqual(gem.backlinks, ['page']);
  assert.deepEqual(result.backlinks, ['page']);
  assert.match(page.html, /href="\/manual\/wiki\/result\/"/);
  assert.match(page.html, /×4/);
});

test('an explicit recipe takes priority over the first 2x2 grid and later alternatives', () => {
  const grid = fence('crafting', 'grid: [[gem, gem], [null, null]]');
  const alternatives = grid + '\n\n' + fence('crafting', 'ingredients: [stick]');
  assert.deepEqual(wiki(alternatives).page.recipe, [{ item: 'gem', count: 2 }]);
  const result = wiki('---\nrecipe: [{item: stick, count: 3}]\n---\n' + alternatives);
  assert.deepEqual(result.page.recipe, [{ item: 'stick', count: 3 }]);
});

test('furnace links the input and fuel but only counts the input per batch', () => {
  const { page, gem, stick } = wiki(fence('crafting', 'type: furnace\ninput: 晶体\nfuel: stick'));
  assert.deepEqual(page.recipe, [{ item: 'gem', count: 1 }]);
  assert.deepEqual(gem.backlinks, ['page']);
  assert.deepEqual(stick.backlinks, ['page']);
  assert.deepEqual(page.backlinks, []);
  assert.match(page.text, /宝石/);
  assert.match(page.text, /木棍/);
  assert.match(page.html, /熔炉/);
  assert.match(page.html, /src="\/manual\/sprites\/gem\.png"/);
  assert.match(page.html, /href="\/manual\/wiki\/stick\/"/);
  assert.match(page.html, /data-item="stick"/);
});

test('brewing uses one ingredient per batch and one base per bottle, with optional fuel', () => {
  const recipe = 'type: brewing\ningredient: gem\nbase: stick';
  for (const count of [1, 2, 3]) {
    const fields = count === 1 ? '' : '\ncount: ' + count + '\nfuel: result';
    const { page, result } = wiki(fence('crafting', recipe + fields));
    assert.deepEqual(page.recipe, [{ item: 'gem', count: 1 }, { item: 'stick', count }]);
    assert.deepEqual(result.backlinks, count === 1 ? [] : ['page']);
    assert.match(page.html, /酿造台|炼药台/);
    assert.match(page.text, /酿造台/);
    assert.match(page.text, /炼药台/);
    assert.equal(craftingFigure(page).match(/data-item="stick"/g)?.length, count);
    if (count > 1) {
      assert.match(page.html, /data-item="result"/);
      assert.match(page.text, /成品/);
      assert.ok(page.html.includes('×' + count));
    }
  }
});

test('one item can be both brewing ingredient and fuel without doubling its cost', () => {
  const { page, gem } = wiki(fence('crafting', 'type: brewing\ningredient: gem\nbase: stick\nfuel: 晶体'));
  assert.equal(craftingFigure(page).match(/data-item="gem"/g)?.length, 2);
  assert.deepEqual(page.recipe, [{ item: 'gem', count: 1 }, { item: 'stick', count: 1 }]);
  assert.deepEqual(gem.backlinks, ['page']);
  assert.equal(gem.html.match(/<li>/g)?.length, 1);
  assert.match(gem.html, /燃料/);
});

test('smithing lists template, base and addition in slot order regardless of YAML order', () => {
  const { page } = wiki(fence('crafting', 'type: smithing\naddition: result\ntemplate: 晶体\nbase: 木棍'));
  assert.deepEqual(page.recipe, ['gem', 'stick', 'result'].map(item => ({ item, count: 1 })));
  assert.match(page.html, /锻造台/);
  assert.deepEqual([...craftingFigure(page).matchAll(/data-item="([^"]+)"/g)].map(m => m[1]), ['gem', 'stick', 'result', 'page']);
});

test('stonecutting yields multiple items per input and respects the host recipe and Minecraft switch', () => {
  const fields = 'type: stonecutting\ninput: gem\ncount: 2';
  const named = fence('crafting', fields + '\nresult: 成品');
  const { page, result } = wiki(named);
  assert.deepEqual(page.recipe, []);
  assert.deepEqual(result.backlinks, ['page']);
  assert.match(page.html, /切石机/);
  assert.match(page.html, /href="\/manual\/wiki\/result\/"/);
  assert.match(page.html, /×2/);
  const alternatives = fence('crafting', fields) + '\n\n' + fence('crafting', 'type: furnace\ninput: stick');
  assert.deepEqual(wiki(alternatives).page.recipe, [{ item: 'gem', count: 1 }]);
  const override = wiki('---\nrecipe: [{item: stick, count: 4}]\n---\n' + alternatives);
  assert.deepEqual(override.page.recipe, [{ item: 'stick', count: 4 }]);
  const disabled = wiki(named, false).page;
  assert.match(disabled.html, /language-crafting/);
  assert.deepEqual(disabled.links, []);
});

test('invalid workstation types, slots, references and yields identify the source fence', () => {
  for (const body of [
    'type: unknown\ningredients: [gem]', 'type: furnace\nfuel: gem', 'type: furnace\ninput: gem\nfuel: null',
    'type: furnace\ninput: gem\nfuel: missing', 'type: furnace\ninput: gem\ningredients: [gem]',
    'ingredients: [gem]\nfuel: stick', 'grid: [[gem, null], [null, null]]\ninput: gem',
    'type: brewing\nbase: stick', 'type: brewing\ningredient: gem',
    ...[0, 1.5, 4].map(n => 'type: brewing\ningredient: gem\nbase: stick\ncount: ' + n),
    'type: smithing\nbase: gem\naddition: stick', 'type: smithing\ntemplate: gem\nbase: null\naddition: stick',
    'type: stonecutting\ninput: [gem]', 'type: stonecutting\ninput: gem\nfuel: stick',
  ]) {
    const source = '# 示例\n\n' + fence('crafting', body);
    assert.throws(() => wiki(source), /page\.md: 第 3 行 crafting/, body);
  }
});

test('trades resolve both prices and rewards, inherit levels and link to individual offers', () => {
  const { page, gem, result, stick } = wiki(fence('trade', [
    'profession: "工具匠 <A>"', 'level: 2', 'trades:',
    '  - cost: [{ item: 晶体, count: 7 }, 木棍]', '    result: result', '    count: 3', '    maxUses: 12',
    '  - cost: result', '    result: GEM', '    level: 大师',
  ].join('\n')));
  assert.match(page.html, /class="mc-trade"/);
  assert.match(page.html, /工具匠 &lt;A&gt;/);
  assert.doesNotMatch(page.html + gem.html, /<A>/);
  for (const word of ['学徒', '大师', '宝石', '成品']) assert.ok(page.text.includes(word), word);
  assert.match(page.html, /学徒[\s\S]*大师/);
  assert.match(page.html, /×7[\s\S]*×3/);
  assert.match(page.html, /最多 12 次/);
  assert.match(page.html, /src="\/manual\/sprites\/gem\.png"/);
  assert.match(page.html, /href="\/manual\/wiki\/gem\/"/);
  assert.deepEqual([...page.html.matchAll(/data-item="([^"]+)"/g)].map(m => m[1]), ['gem', 'stick', 'result', 'result', 'gem']);
  assert.deepEqual(page.recipe, []);
  assert.doesNotMatch(page.html, /mc-relations/);
  for (const item of [gem, result, stick]) assert.deepEqual(item.backlinks, ['page']);
  const ids = [...page.html.matchAll(/class="mc-trade-row"[^>]*\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, 2);
  assert.notEqual(ids[0], ids[1]);
  assert.match(gem.html, /物品来源/);
  assert.match(gem.html, /物品用途/);
  assert.match(gem.html, /工具匠/);
  assert.doesNotMatch(gem.html, /data-item="gem"/);
  for (const id of ids) assert.ok(gem.html.includes('href="/manual/wiki/page/#' + id + '"'));
  assert.ok(stick.html.includes('#' + ids[0] + '"'));
  assert.ok(!stick.html.includes('#' + ids[1] + '"'));
});

test('a trade on its reward page can coexist with a crafting recipe without changing batch counts', () => {
  const trade = fence('trade', 'trades: [{cost: {item: gem, count: 4}, result: page}]');
  const recipe = fence('crafting', 'ingredients: [stick]');
  const { page, gem, stick } = wiki(trade + '\n\n' + recipe);
  assert.match(page.html, /村民/);
  assert.deepEqual(page.recipe, [{ item: 'stick', count: 1 }]);
  assert.deepEqual(page.backlinks, []);
  const sources = page.html.split('class="mc-sources"')[1];
  assert.match(sources, /data-item="gem"/);
  assert.match(sources, /data-item="stick"/);
  assert.doesNotMatch(sources, /data-item="page"/);
  for (const item of [gem, stick]) assert.match(item.html, /data-item="page"/);
});

test('duplicate recipes collapse while distinct ways to obtain the same item and fuel uses survive', () => {
  const furnace = fence('crafting', 'type: furnace\ninput: gem\nfuel: stick\nresult: result');
  const duplicate = fence('crafting', 'type: furnace\ninput: 晶体\nfuel: 木棍\nresult: 成品');
  const cutter = fence('crafting', 'type: stonecutting\ninput: gem\nresult: result\ncount: 2');
  const { page, result, gem, stick } = wiki([furnace, duplicate, cutter].join('\n\n'));
  assert.doesNotMatch(page.html, /mc-relations/);
  assert.match(result.html, /class="mc-sources"/);
  assert.doesNotMatch(result.html, /mc-uses/);
  assert.match(result.html, /熔炉/);
  assert.match(result.html, /切石机/);
  assert.equal(result.html.match(/data-item="gem"/g)?.length, 2);
  assert.equal(gem.html.match(/data-item="result"/g)?.length, 2);
  assert.match(stick.html, /class="mc-uses"/);
  assert.match(stick.html, /燃料/);
  assert.equal(stick.html.match(/data-item="result"/g)?.length, 1);
  assert.doesNotMatch(stick.html, /mc-sources|切石机/);
  assert.deepEqual(result.backlinks, ['page']);
});

test('only structured ingredients contribute uses, including frontmatter-only recipes', () => {
  const source = '---\nrecipe: [{item: GEM, count: 3}]\n---\n[[木棍]] :item[result]';
  const { page, gem, stick, result } = wiki(source);
  assert.match(page.html, /mc-sources[\s\S]*data-item="gem"/);
  assert.match(gem.html, /mc-uses[\s\S]*data-item="page"/);
  for (const item of [stick, result]) {
    assert.deepEqual(item.backlinks, ['page']);
    assert.doesNotMatch(item.html, /mc-relations/);
  }
  const disabled = wiki(source + '\n\n' + fence('trade', 'invalid'), false);
  assert.match(disabled.page.html, /language-trade/);
  assert.deepEqual(disabled.page.recipe, [{ item: 'gem', count: 3 }]);
  for (const item of Object.values(disabled)) assert.doesNotMatch(item.html, /mc-relations|mc-trade/);
});

test('drops use the published lookup, deduplicate aliases and never infer drops from links', () => {
  const { page, gem, stick } = wiki('---\ndrops: [GEM, 晶体, 宝石, page]\n---\n[[木棍]]');
  assert.equal(gem.html.match(/data-item="page"/g)?.length, 1);
  assert.match(gem.html, /掉落[\s\S]*href="\/manual\/wiki\/page\/"/);
  assert.deepEqual(gem.toc, [{ id: 'mc-sources', text: '物品来源', level: 2 }]);
  assert.deepEqual(gem.backlinks, ['page']);
  assert.match(page.text, /宝石/);
  assert.doesNotMatch(page.html + stick.html, /mc-relations/);
  assert.ok(!('_drops' in page));
  for (const bad of ['gem', '[missing]', '[null]', '[""]']) {
    assert.throws(() => wiki(`---\ndrops: ${bad}\n---`), /page\.md: .*drops/);
  }
  const disabled = wiki('---\ndrops: [gem, missing]\n---', false);
  assert.deepEqual(disabled.gem.backlinks, []);
  assert.doesNotMatch(disabled.gem.html, /mc-relations/);
});

test('equivalent recipes prefer the result page and keep genuinely different slot arrangements', () => {
  const guide = fence('crafting', 'ingredients: [gem, 木棍, gem]\nresult: result');
  const product = [
    '---\nrecipe: [{item: gem}, {item: gem}, {item: stick}]\n---',
    fence('crafting', 'ingredients: [stick, 宝石, 晶体]'),
    fence('crafting', 'grid: [[gem, stick], [null, null]]'),
    fence('crafting', 'grid: [[gem, null], [stick, null]]'),
  ].join('\n\n');
  const { result, gem } = wiki(guide, true, {}, { result: product });
  assert.equal(gem.html.match(/href="\/manual\/wiki\/result\/#mc-action-/g)?.length, 3);
  assert.doesNotMatch(gem.html, /\/wiki\/page\/|#recipe/);
  assert.match(result.html, /href="#mc-action-1"/);
  assert.ok(!('_relations' in result));
});

test('generated relation and offer anchors do not collide with Markdown headings', () => {
  const trades = Array.from({ length: 5 }, (_, i) => `  - { cost: gem, result: page, level: ${i + 1} }`);
  const { page, gem } = wiki(['## MC-Action-1', '## mc-sources', '## MC-USES',
    fence('trade', ['trades:', ...trades].join('\n'))].join('\n\n'));
  const ids = [...page.html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(page.toc.map(h => h.id), ['mc-action-1-section', 'mc-sources-section', 'mc-uses-section', 'mc-sources']);
  assert.match(gem.html, /<details><summary>其他 1 项[\s\S]*#mc-action-5"/);
});

test('trade validation reports the original fence for malformed fields and unpublished items', () => {
  const offer = 'cost: gem, result: result';
  const rows = [
    'cost: gem', 'result: gem', 'cost: [], result: gem', 'cost: [gem, stick, gem], result: result',
    'cost: missing, result: gem', 'cost: gem, result: missing', 'cost: {item: gem, count: 0}, result: result',
    'cost: {item: gem, cout: 3}, result: result',
    ...['count: 1.5', 'count: 9007199254740992', 'maxUses: 0', 'maxUse: 2', 'level: 6', 'level: 未知']
      .map(value => offer + ', ' + value),
  ];
  for (const body of [
    'trades: []', 'trades: [null]', 'trades: {}', 'profession: 2\ntrades: [{' + offer + '}]',
    'profesion: 农民\ntrades: [{' + offer + '}]', 'level: 0\ntrades: [{' + offer + '}]',
    ...rows.map(row => 'trades: [{' + row + '}]'),
  ]) {
    const source = '---\ntitle: 示例\n---\n# 示例\n\n' + fence('trade', body);
    assert.throws(() => wiki(source), /page\.md: 第 6 行 trade/, body);
  }
});

test('component diagnostics report the original line even after frontmatter and a heading', () => {
  const body = ['---', 'title: 示例', '---', '# 示例', '', '普通段落', '', '```crafting', 'ingredients: [missing]', '```'];
  assert.throws(() => wiki(body.join('\r\n')), /page\.md: 第 8 行 .*missing/);
});

test('invalid metadata, commands and recipes identify the offending file', () => {
  for (const field of ['lore: wrong', 'enchantments: [2]']) {
    assert.throws(() => wiki('---\n' + field + '\n---'), /page\.md/);
  }
  for (const body of ['command: help', '/help\n/tpa', 'command: /tpa\nargs: [player]']) {
    assert.throws(() => wiki(fence('command', body)), /page\.md/);
  }
  for (const body of [
    'ingredients: [missing]', 'ingredients: [gem]\nresult: missing',
    'ingredients: []', 'ingredients: [gem]\ncount: 0', 'ingredients: [gem]\ncount: 1.5',
    'grid: [[gem, stick], [null]]',
  ]) {
    assert.throws(() => wiki(fence('crafting', body)), /page\.md/);
  }
});

test('permission tables compare prices, limits and accessible flags with searchable colored labels', () => {
  const { page } = wiki(fence('permissions', [
    'title: 会员等级', 'groups:', '  - {name: 玩家, price: 0}',
    '  - {name: "星<gold>河</gold>", price: ¥15 / 月, highlight: true}',
    'permissions:', '  - {name: 家园, values: [1, "1"]}',
    '  - {name: 彩色聊天, node: chat.color, values: [false, true]}',
    '  - {name: 称号, values: [无, "§a探§b险家"]}',
  ].join('\n')));
  assert.match(page.html, /<figure class="mc-permissions">[\s\S]*<table\b/);
  assert.match(page.html, /<th\b[^>]*scope="col"[^>]*>[\s\S]*玩家[\s\S]*>0</);
  assert.equal(page.html.match(/<th\b[^>]*scope="row"/g)?.length, 3);
  assert.equal(page.html.match(/<td\b[^>]*class="is-highlighted"/g)?.length, 3);
  assert.equal(page.html.match(/<tr class="is-same">/g)?.length, 1);
  assert.match(page.html, /aria-label="无权限"[\s\S]*aria-label="有权限"/);
  for (const text of ['会员等级', '¥15 / 月', 'chat.color', 'type="checkbox"', '仅显示差异', '--mc-color:#ffaa00', '--mc-color:#55ffff']) {
    assert.ok(page.html.includes(text), text);
  }
  assert.match(page.text, /星河/);
  assert.match(page.text, /探险家/);
});

test('permission filters are omitted when all rows match or all rows differ', () => {
  const table = values => fence('permissions', 'groups: [{name: A}, {name: B}]\npermissions: [{name: 限额, values: ' + values + '}]');
  const { html } = wiki(table('[0, 0]') + '\n\n' + table('[0, 3]')).page;
  assert.match(html, /权限组对比/);
  assert.equal(html.match(/<figure class="mc-permissions">/g)?.length, 2);
  assert.equal(html.match(/<tr class="is-same">/g)?.length, 1);
  assert.doesNotMatch(html, /type="checkbox"|仅显示差异/);
});

test('permission comparisons preserve color differences and ignore column highlighting', () => {
  const { html } = wiki(fence('permissions', [
    'groups: [{name: A}, {name: B, highlight: true}, {name: C}]',
    'permissions:',
    '  - {name: 头衔, values: ["§a玩家", "§a玩家", "§b玩家"]}',
    '  - {name: 称号, values: ["§6向导", "&6向导", "<gold>向导</gold>"]}',
  ].join('\n'))).page;
  assert.match(html, /仅显示差异/);
  assert.match(html, /<tr>\s*<th scope="row">头衔/);
  assert.match(html, /<tr class="is-same">\s*<th scope="row">称号/);
});

test('about pages escape permission data and disabled fences skip component validation', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lorely-permissions-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'about.md'), fence('permissions', [
    'title: "<标题>"', 'groups: [{name: "<玩家>"}, {name: VIP, price: "<价格>"}]',
    'permissions: [{name: "<权限>", node: "<节点>", values: [false, "<script>示例</script>"]}]',
  ].join('\n')));
  const { about } = loadWiki({ dir, categories: [] });
  assert.match(about.html, /mc-permissions/);
  for (const label of ['标题', '玩家', '价格', '权限', '节点', 'script']) {
    assert.ok(about.html.includes('&lt;' + label + '&gt;'), label);
  }
  assert.doesNotMatch(about.html, /<script>/);
  const { page } = wiki(fence('permissions', 'invalid'), false);
  assert.match(page.html, /language-permissions/);
  assert.doesNotMatch(page.html, /mc-permissions/);
});

test('invalid permission tables identify the field and the original fence line', () => {
  const groups = 'groups: [{name: 玩家}, {name: VIP}]';
  const rows = 'permissions: [{name: 聊天, values: [false, true]}]';
  for (const [body, field] of [
    [rows, 'groups'], [groups, 'permissions'], [groups + '\npermissions: []', 'permissions'],
    ['groups: [{name: 玩家}]\n' + rows, 'groups'],
    ['groups: [{name: 玩家}, {}]\n' + rows, 'name'],
    ['groups: [{name: VIP}, {name: "§a vip "}]\n' + rows, 'groups'],
    [groups + '\npermissions: [{name: Fly, values: [0, 1]}, {name: fly, values: [1, 2]}]', 'permissions'],
    [groups + '\n' + rows.replace('聊天', '" "'), 'name'],
    [groups + '\n' + rows + '\ntitle: " "', 'title'], [groups + '\n' + rows + '\nextra: 1', 'extra'],
    ...['price: -1', 'price: .inf', 'price: false', 'highlight: 1', 'typo: 1'].map(value =>
      ['groups: [{name: 玩家}, {name: VIP, ' + value + '}]\n' + rows, value.split(':')[0]]),
    ...['node: 2', 'typo: 1'].map(value =>
      [groups + '\n' + rows.replace('聊天', '聊天, ' + value), value.split(':')[0]]),
    ...['[1]', '[1, 2, 3]', '[0, null]', '[0, .nan]', '[0, {}]', '[0, " "]'].map(values =>
      [groups + '\n' + rows.replace('[false, true]', values), 'values']),
  ]) {
    const source = '---\ntitle: 示例\n---\n# 示例\n\n' + fence('permissions', body);
    assert.throws(() => wiki(source), new RegExp('page\\.md: 第 6 行 permissions 组件格式错误：.*' + field), body);
  }
});

test('a configured server is searchable and safely rendered without polling by default', () => {
  const demo = {
    name: '星河生存', address: 'play.example.org:25566', icon: 'sprites/gem.png',
    description: '<script>示例</script>', version: '1.21.4',
  };
  const { page } = wiki(fence('server', 'id: demo'), true, { demo });
  for (const text of [demo.name, demo.address]) {
    assert.ok(page.text.includes(text), text);
    assert.ok(page.html.includes(text), text);
  }
  for (const text of ['class="mc-server"', 'aria-label="复制服务器地址"', '/manual/sprites/gem.png', '&lt;script&gt;', demo.version]) {
    assert.ok(page.html.includes(text), text);
  }
  assert.doesNotMatch(page.html, /<script>|data-server=/);
});

test('only opt-in server cards expose status query parameters for their edition', () => {
  const java = wiki(fence('server', 'address: play.example.org\nport: 25566\nstatus: true')).page;
  assert.match(java.html, /data-server="play\.example\.org:25566"/);
  assert.match(java.html, /data-edition="java"/);
  const bedrock = wiki(fence('server', 'address: be.example.org:19133\nedition: bedrock\nstatus: true')).page;
  assert.match(bedrock.html, /data-server="be\.example\.org:19133"/);
  assert.match(bedrock.html, /data-edition="bedrock"/);
  const literal = wiki(fence('server', 'id: unknown'), false).page;
  assert.match(literal.html, /language-server/);
  assert.doesNotMatch(literal.html, /mc-server|data-server=/);
});

test('invalid server cards identify the source file and fence line', () => {
  const address = 'address: play.example.org';
  for (const body of [
    'id: unknown', 'id: demo\n' + address, 'name: missing-address', 'address: https://example.org/path',
    address + ':25565\nport: 25566', address + ':65536',
    ...['port: 0', 'port: 65536', 'port: 1.5', 'edition: other', 'version: 123', 'status: "true"', 'icon: ../icon.png']
      .map(field => address + '\n' + field),
  ]) {
    const source = '# 示例\n\n' + fence('server', body);
    assert.throws(() => wiki(source, true, { demo: { address: 'demo.example.org' } }), /page\.md: 第 3 行/, body);
  }
});

test('status requests share in-flight work, cache results and refresh without trusting HTML', async t => {
  const address = 'play.example.org:25566';
  const responses = [
    { online: true, version: { name_clean: '1.21' }, players: { online: 0, max: 64 }, motd: { clean: ' 欢迎 ', html: '<b>html</b>' } },
    { online: false, players: { online: 12 } },
    { online: true, version: { name: '1.21.20' }, players: { online: 3, max: null } },
  ];
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(responses.shift()));
  const java = () => getServerStatus('java', address);
  const expected = { state: 'online', version: '1.21', players: '0 / 64', motd: '欢迎' };
  assert.deepEqual(await Promise.all([java(), java()]), [expected, expected]);
  assert.deepEqual(await java(), expected);
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(fetch.mock.calls[0].arguments[0], 'https://api.mcstatus.io/v2/status/java/play.example.org:25566?query=false');
  assert.deepEqual(await getServerStatus('java', address, true), { state: 'offline' });
  assert.deepEqual(await getServerStatus('bedrock', address), { state: 'online', version: '1.21.20', players: '3', motd: '' });
  assert.equal(fetch.mock.calls[2].arguments[0], 'https://api.mcstatus.io/v2/status/bedrock/play.example.org:25566');
});

test('failed queries remain retryable and never report an offline server', async t => {
  const responses = [
    new Response(null, { status: 503 }), Response.json({ online: 'false' }),
    new Response('invalid JSON'), Response.json({ online: false }),
  ];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());
  const request = () => getServerStatus('java', 'retry.example.org');
  await assert.rejects(request(), /503/);
  await assert.rejects(request(), /格式/);
  await assert.rejects(request(), SyntaxError);
  assert.deepEqual(await request(), { state: 'offline' });
});

test('server announcements prefer raw codes, fall back to clean text and ignore HTML', async t => {
  const messages = [
    { raw: '§a欢迎\n§b旅行者', clean: '欢迎\n旅行者' },
    { raw: ' ', clean: '纯文本' }, { raw: 42 },
  ];
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    online: true, motd: { ...messages.shift(), html: '<b>html</b>' },
  }));
  for (const expected of ['§a欢迎\n§b旅行者', '纯文本', '']) {
    const status = await getServerStatus('java', 'motd.example.org', true);
    assert.equal(status.motd, expected);
  }
});

test('Java MOTD handles the full palette, stacked styles, color changes and reset', () => {
  const palette = parseMotd([...('0123456789abcdef')].map(code => '§' + code + '字').join(''), 'java');
  assert.equal(new Set(palette.map(run => run.color)).size, 16);
  assert.deepEqual(parseMotd('§A§l绿§m§n§o字\n§b青§r默认§k文本', 'java'), [
    { text: '绿', color: '#55ff55', bold: true },
    { text: '字\n', color: '#55ff55', bold: true, strike: true, underline: true, italic: true },
    { text: '青', color: '#55ffff' }, { text: '默认' }, { text: '文本' },
  ]);
  assert.deepEqual(parseMotd('§a§r', 'java'), []);
});

test('Bedrock material colors keep decorations and override Java m/n effects', () => {
  assert.deepEqual(parseMotd('§l§m红石§n铜§r重置', 'bedrock'), [
    { text: '红石', color: '#971607', bold: true },
    { text: '铜', color: '#b4684d', bold: true },
    { text: '重置' },
  ]);
});

test('MOTD accepts both RGB encodings and leaves unrelated text and unknown codes alone', () => {
  for (const marker of ['§', '&']) {
    assert.deepEqual(parseMotd('§#12ab56甲§x§a§b§1§2§3§4乙§c丙'.replaceAll('§', marker), 'java'), [
      { text: '甲', color: '#12ab56' }, { text: '乙', color: '#ab1234' }, { text: '丙', color: '#ff5555' },
    ]);
  }
  const plain = 'R&D &amp; ?a=1&b=2 §z §#zzzzzz <b>欢迎</b>';
  assert.deepEqual(parseMotd(plain, 'java'), [{ text: plain }]);
  assert.deepEqual(parseMotd('&aHello&bWorld R&D', 'java'), [
    { text: 'Hello', color: '#55ff55' }, { text: 'World R&D', color: '#55ffff' },
  ]);
});
