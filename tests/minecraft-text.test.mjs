import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { wikiAssets } from '../scripts/wiki-assets.mjs';
import { loadWiki } from '../src/content.mjs';
import { parseMinecraftText as parse, renderTextRuns } from '../src/minecraft-text.js';
import { parseMotd } from '../src/motd.js';

test('named colors, hex and nested decorations restore their enclosing style', () => {
  assert.deepEqual(parse('<Gold>甲<b>乙<color:#12ab34>丙</color></b>丁</gold>戊'), [
    { text: '甲', color: '#ffaa00' }, { text: '乙', color: '#ffaa00', bold: true },
    { text: '丙', color: '#12ab34', bold: true }, { text: '丁', color: '#ffaa00' }, { text: '戊' },
  ]);
  assert.deepEqual(parse('<colour:dark_grey>甲<c:"blue">乙</c><reset>丙'), [
    { text: '甲', color: '#555555' }, { text: '乙', color: '#5555ff' }, { text: '丙' },
  ]);
  const runs = parse('<bold><em>A<!bold>B</!bold><italic:false>C</italic><reset><u><st>D');
  assert.deepEqual(runs.slice(0, 3), [
    { text: 'A', bold: true, italic: true }, { text: 'B', bold: false, italic: true },
    { text: 'C', bold: true, italic: false },
  ]);
  assert.match(renderTextRuns(runs), /text-decoration-line:underline line-through/);
});

test('gradients span nested decorations and keep emoji and accented letters whole', () => {
  const gradient = parse('<gradient:#ff0000:#0000ff>甲<b>👋🏽</b>e\u0301</gradient>。');
  assert.deepEqual(gradient, [
    { text: '甲', color: '#ff0000' }, { text: '👋🏽', color: '#800080', bold: true },
    { text: 'e\u0301', color: '#0000ff' }, { text: '。' },
  ]);
  assert.deepEqual(parse('<gradient:red:green:blue>abc').map(r => r.color), ['#ff5555', '#55ff55', '#5555ff']);
  assert.deepEqual(parse('<gradient:black:white:-1>ab').map(r => r.color), ['#ffffff', '#000000']);
  assert.deepEqual(parse('<transition:black:white:0.5>灰色'), [{ text: '灰色', color: '#808080' }]);
  const spectrum = parse('<rainbow>abc').map(r => r.color);
  assert.deepEqual(spectrum, ['#ff0000', '#00ff00', '#0000ff']);
  assert.deepEqual(parse('<rainbow:!>abc').map(r => r.color), spectrum.reverse());
  assert.deepEqual(parse('<rainbow:5>甲'), [{ text: '甲', color: '#00ffff' }]);
});

test('mixed legacy codes, line breaks, server editions and resets retain their meaning', () => {
  for (const read of [parse, parseMotd]) {
    assert.deepEqual(read('<§aFern§r>'), [{ text: '<' }, { text: 'Fern', color: '#55ff55' }, { text: '>' }]);
  }
  assert.deepEqual(parse('&aHello&r world'), [{ text: 'Hello', color: '#55ff55' }, { text: ' world' }]);
  const source = '<gold><b>A</b><br/>§mB§r<newline>C';
  assert.deepEqual(parseMotd(source, 'java'), parse(source));
  assert.deepEqual(parseMotd(source, 'bedrock'), [
    { text: 'A', color: '#ffaa00', bold: true }, { text: '\n', color: '#ffaa00' },
    { text: 'B', color: '#971607' }, { text: '\n' }, { text: 'C' },
  ]);
});

test('escaped delimiters, unsupported events and malformed colors stay safe and literal', () => {
  const escaped = parse('\\<gold> R&D &amp; \\§a \\&b <obf>可读</obf>');
  assert.equal(escaped.map(run => run.text).join(''), '<gold> R&D &amp; §a &b 可读');
  for (const text of ['<color:var(--ink)>', '<gradient:red:bad>ABC</gradient>', '<rainbow:bad>',
    '<hover:show_text:\'<red>隐藏\'>标题</hover>', '<click:run_command:"/help">帮助</click>',
    '<#123456;display:none>', '<constructor>', '<__proto__>']) {
    assert.deepEqual(parse(text), [{ text }]);
    assert.doesNotMatch(renderTextRuns(parse(text)), /<[^>]+>/);
  }
});

function wiki(body, { minecraft = true, about } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lorely-text-'));
  try {
    fs.mkdirSync(path.join(dir, 'items'));
    fs.writeFileSync(path.join(dir, 'items', 'page.md'), body);
    fs.writeFileSync(path.join(dir, 'items', 'gem.md'), '# 宝石');
    if (about) fs.writeFileSync(path.join(dir, 'about.md'), about);
    const wiki = loadWiki({ dir, base: '/manual/', categories: [{ id: 'items' }], minecraft });
    return { ...wiki, page: wiki.entries.find(entry => entry.slug === 'page') };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('colored text keeps titles, summaries, headings and search terms readable', () => {
  const { page } = wiki([
    '# :mc[<gold>星河</gold>服]', '欢迎 :mc[§6[VIP] §b星\\]河]！',
    '## :mc[<aqua>传送</aqua>门]', ':mc[§a返回§b出生点]。',
  ].join('\n\n'));
  assert.equal(page.title, '星河服');
  assert.equal(page.summary, '欢迎 [VIP] 星]河！');
  assert.deepEqual(page.toc, [{ id: '传送门', text: '传送门', level: 2 }]);
  assert.match(page.html, /mc-text-inline/);
  assert.doesNotMatch(page.html, /:mc\[|§[ab6]|&lt;aqua&gt;/);
  assert.match(page.text, /返回出生点/);
});

test('formatted lore and enchantments can be searched without including the formatting codes', () => {
  const { page } = wiki('---\nlore: ["仍有<gold>星光</gold>"]\nenchantments: ["§a效率§b IV"]\n---\n# 工具');
  assert.match(page.text, /仍有星光/);
  assert.match(page.text, /效率 IV/);
});

test('both message fences render in article and about bodies and index visible article text', () => {
  const body = '~~~mc-text\n&a新手&b礼包\n§e领取\n~~~\n\n~~~minimessage\n<gold>夜间</gold>活动\n~~~';
  const { entries, about, page } = wiki(body, { about: ':mc[§a站点说明]\n\n' + body });
  const files = wikiAssets(entries, about);
  for (const [file, html] of [['wiki/page/body.json', page.html], ['about/body.json', about.html]]) {
    assert.equal(files.get(file).html, html);
    assert.equal(html.match(/mc-text-block/g)?.length, 2);
    assert.doesNotMatch(html, /<pre>|§e|&lt;gold&gt;/);
  }
  assert.equal(about.summary, '站点说明');
  assert.match(about.html, /mc-text-inline/);
  const search = files.get('wiki-search.json');
  assert.match(search.page, /新手礼包/);
  assert.match(search.page, /夜间活动/);
  assert.equal(search.about, undefined);
});

test('colored labels preserve Markdown links, alt text and subpath URLs', () => {
  const { page } = wiki('[:mc[<gold>前往宝石</gold>]](gem.md)\n\n![手持 :mc[§a宝石]](/art.png)');
  assert.match(page.html, /<a [^>]*href="\/manual\/wiki\/gem\/"[^>]*>.*mc-text-inline.*<\/a>/);
  assert.match(page.html, /src="\/manual\/art\.png"/);
  assert.match(page.html, /alt="手持 宝石"/);
  assert.deepEqual(page.links, ['gem']);
});

test('colored messages cannot inject HTML or create wiki links from literal message contents', () => {
  const { page } = wiki(':mc[§a<script>示例</script> & [[gem]]]\n\n~~~minimessage\n<red><img src="x">A & B</red>\n~~~');
  assert.doesNotMatch(page.html, /<script\b|<img\b|<a\b/i);
  assert.match(page.html, /示例/);
  assert.match(page.html, /A &amp; B/);
  assert.deepEqual(page.links, []);
});

test('literal examples, ordinary prose and disabled Minecraft syntax remain unformatted', () => {
  const inline = ':mc[§a示例]';
  const { page } = wiki('§a普通段落 <gold>文字</gold>\n\n`' + inline + '`\n\n~~~yaml\n' + inline + '\n~~~');
  assert.match(page.html, /§a普通段落 &lt;gold&gt;文字&lt;\/gold&gt;/);
  assert.equal(page.html.match(/:mc\[§a示例\]/g)?.length, 2);
  assert.doesNotMatch(page.html, /mc-text-inline/);
  const disabled = wiki(inline + '\n\n~~~mc-text\n§a示例\n~~~\n\n~~~minimessage\n<gold>示例\n~~~', { minecraft: false }).page;
  assert.match(disabled.html, /:mc\[§a示例\]/);
  assert.match(disabled.html, /language-mc-text/);
  assert.match(disabled.html, /language-minimessage/);
  assert.doesNotMatch(disabled.html, /mc-text-inline|mc-text-block/);
});
