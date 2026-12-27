import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { build } from 'vite';
import { protectImages, writeProtectedPublic } from '../scripts/protect-images.mjs';
import { packImages } from '../scripts/pack-images.mjs';
import { categories, site } from '../src/config.js';
import { loadWiki } from '../src/content.mjs';
import { imageTag } from '../src/icons.js';
import { unpackImage } from '../src/image-pack.js';
import { renderApp } from '../src/render.js';

async function temporaryRoot(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'lorely-images-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return root;
}

test('packing keeps the original private, strips metadata and preserves small transparent pixels', async t => {
  const root = await temporaryRoot(t);
  const source = path.join(root, 'private-images', 'items');
  const output = path.join(root, 'public', 'packed', 'items');
  await fs.mkdir(source, { recursive: true });
  const pixels = Buffer.from([0, 0, 0, 0, 34, 128, 62, 128, 255, 0, 0, 255]);
  const png = await sharp(pixels, { raw: { width: 3, height: 1, channels: 4 } }).withMetadata().png().toBuffer();
  await fs.writeFile(path.join(source, '宝石.png'), png);
  await fs.writeFile(path.join(source, 'notes.txt'), 'private');
  assert.deepEqual(await packImages(root), ['packed/items/宝石.limg']);
  assert.deepEqual(await fs.readFile(path.join(source, '宝石.png')), png);
  assert.deepEqual(await fs.readdir(output), ['宝石.limg']);
  const packed = await fs.readFile(path.join(output, '宝石.limg'));
  await assert.rejects(sharp(packed).metadata());
  const preview = sharp(unpackImage(packed));
  const metadata = await preview.metadata();
  assert.equal(metadata.format, 'webp');
  assert.equal(metadata.exif, undefined);
  assert.equal(metadata.icc, undefined);
  assert.deepEqual(await preview.raw().toBuffer(), pixels);
  assert.throws(() => unpackImage(png));
  assert.throws(() => unpackImage(packed.subarray(0, -1)));
});

test('packing limits the longest side and rejects colliding paths before overwriting files', async t => {
  const root = await temporaryRoot(t);
  const source = path.join(root, 'private-images');
  await fs.mkdir(source);
  const image = sharp({ create: { width: 32, height: 64, channels: 3, background: 'blue' } });
  await image.jpeg().toFile(path.join(source, 'cover.jpg'));
  await packImages(root, 16);
  const output = path.join(root, 'public', 'packed', 'cover.limg');
  const packed = await fs.readFile(output);
  const { width, height } = await sharp(unpackImage(packed)).metadata();
  assert.deepEqual([width, height], [8, 16]);
  await image.webp().toFile(path.join(source, 'cover.webp'));
  await assert.rejects(packImages(root), /重复/);
  assert.deepEqual(await fs.readFile(output), packed);
});

test('packed Markdown, item icons and skin previews use the deployment base without direct downloads', async t => {
  const dir = await temporaryRoot(t);
  await fs.mkdir(path.join(dir, 'items'));
  await fs.writeFile(path.join(dir, 'items', 'gem.md'), '---\nsprite: packed/gem.limg\n---\n# 宝石');
  await fs.writeFile(path.join(dir, 'about.md'), [
    ':item[gem]', '![普通](/map.png)', '![A & B](/packed/map.limg "地图")',
    '~~~skin\npacked/fern.limg\n~~~', '~~~team\n- name: Fern\n  skin: packed/fern.limg\n~~~',
  ].join('\n\n'));
  const { about: { html } } = loadWiki({ dir, categories: [{ id: 'items' }], base: '/manual/' });
  assert.match(html, /<img src="\/manual\/map\.png"/);
  assert.match(html, /data-src="\/manual\/packed\/gem\.limg"/);
  assert.match(html, /data-src="\/manual\/packed\/map\.limg"/);
  assert.match(html, /alt="A &amp; B"[^>]*loading="lazy"[^>]*title="地图"/);
  assert.match(html, /data-skin="\/manual\/packed\/fern\.limg"/);
  assert.match(html, /data-preview-skin="\/manual\/packed\/fern\.limg"/);
  assert.match(html, /data-src="\/manual\/packed\/fern\.limg"/);
  assert.doesNotMatch(html, /\s(?:src|href)="[^"]*\.limg"|查看皮肤文件/);
});

test('responsive images use native sources unless either size is packed', () => {
  assert.ok(imageTag('/cover.limg?v=2#top', 'alt=""').includes('data-src="/cover.limg?v=2#top"'));
  assert.doesNotMatch(imageTag('/cover.png?name=sword.limg', 'alt=""'), /lorely-image/);
  const ordinary = imageTag('/large.webp', 'alt=""', '/small.webp');
  assert.match(ordinary, /srcset="\/small\.webp"/);
  assert.doesNotMatch(ordinary, /lorely-image/);
  const packed = imageTag('/large.webp', 'alt=""', '/small.limg');
  assert.match(packed, /data-src="\/large\.webp"/);
  assert.match(packed, /data-small="\/small\.limg"/);
  assert.doesNotMatch(packed, /srcset=/);
});

test('automatic builds replace every public image, preserve manual files and leave sources intact', async t => {
  const root = await temporaryRoot(t);
  const dir = path.join(root, 'public');
  const dist = path.join(root, 'dist');
  await fs.mkdir(path.join(dir, 'textures'), { recursive: true });
  await fs.writeFile(path.join(root, 'index.html'), '<!doctype html><title>Wiki</title>');
  const image = sharp({ create: { width: 1152, height: 72, channels: 4, background: '#ffeecc88' } });
  const png = await image.withMetadata().png().toBuffer();
  const original = path.join(dir, 'textures', '试验.png');
  await fs.writeFile(original, png);
  await image.jpeg().toFile(path.join(dir, 'textures', '试验.JPG'));
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"><rect width="12" height="12"/></svg>';
  await fs.writeFile(path.join(dir, 'mark.svg'), svg);
  await fs.writeFile(path.join(dir, 'favicon.svg'), svg);
  await fs.writeFile(path.join(dir, 'manual.limg'), 'already packed');
  await fs.writeFile(path.join(dir, 'license.txt'), 'license');
  const options = { root, configFile: false, logLevel: 'silent' };
  await build(options);
  assert.deepEqual(await fs.readFile(path.join(dist, 'textures', '试验.png')), png);
  await build({ ...options, plugins: [protectImages()] });
  assert.deepEqual((await fs.readdir(path.join(dist, 'textures'))).sort(), ['试验.JPG.limg', '试验.png.limg']);
  const webp = unpackImage(await fs.readFile(path.join(dist, 'textures', '试验.png.limg')));
  const meta = await sharp(webp).metadata();
  assert.deepEqual([meta.width, meta.height, meta.hasAlpha, meta.exif], [1152, 72, true, undefined]);
  await fs.access(path.join(dist, 'mark.svg.limg'));
  await assert.rejects(fs.access(path.join(dist, 'mark.svg')), { code: 'ENOENT' });
  for (const name of ['favicon.svg', 'manual.limg', 'license.txt']) {
    assert.deepEqual(await fs.readFile(path.join(dist, name)), await fs.readFile(path.join(dir, name)));
  }
  assert.deepEqual(await fs.readFile(original), png);
  assert.deepEqual((await fs.readdir(path.join(dir, 'textures'))).sort(), ['试验.JPG', '试验.png']);
});

test('automatic mode rejects broken images and collisions without copying the source', async t => {
  const root = await temporaryRoot(t);
  const dir = path.join(root, 'public');
  const dist = path.join(root, 'dist');
  await fs.mkdir(dir);
  await fs.writeFile(path.join(dir, 'bad.png'), 'invalid');
  await assert.rejects(writeProtectedPublic(dir, dist), /bad[.]png 图片混淆失败/);
  assert.deepEqual(await fs.readdir(dist), []);
  await fs.writeFile(path.join(dir, 'bad.png.limg'), 'existing');
  await assert.rejects(writeProtectedPublic(dir, dist), /重名/);
  assert.deepEqual(await fs.readdir(dist), []);
});

test('automatic protection covers local article, Markdown and Minecraft images only once', async t => {
  const dir = await temporaryRoot(t);
  const base = '/manual/';
  await fs.mkdir(path.join(dir, 'items'));
  await fs.writeFile(path.join(dir, 'items', 'gem.md'), [
    '---\nsprite: sprites/gem.png\nimage: scenes/gem.webp\n---\n# 宝石',
    '![地图](/map.JPG?v=2#top)', '![手动混淆](/packed/gem.limg)',
    '![远程](https://example.org/remote.png)', '![远程](//example.org/remote.jpg)',
    '~~~skin\nskins/fern.png\n~~~',
    '~~~team\n- name: Fern\n  skin: skins/fern.png\n- name: Iris\n  avatar: iris.jpeg\n~~~',
    '~~~server\naddress: example.org\nicon: logo.png\n~~~',
  ].join('\n\n'));
  await fs.writeFile(path.join(dir, 'about.md'), ':item[gem]');
  const { entries, about } = loadWiki({ dir, categories: [{ id: 'items' }], base, protectImages: true });
  const html = renderApp({ route: 'wiki/gem', entries, base, protectImages: true });
  for (const url of ['sprites/gem.png.limg', 'scenes/gem.webp.limg', 'map.JPG.limg?v=2#top',
    'packed/gem.limg', 'skins/fern.png.limg', 'iris.jpeg.limg', 'logo.png.limg']) {
    assert.ok(html.includes('data-src="/manual/' + url + '"'), url);
  }
  assert.match(about.html, /data-src="\/manual\/sprites\/gem\.png\.limg"/);
  assert.match(html, /data-skin="\/manual\/skins\/fern\.png\.limg"/);
  assert.match(html, /data-preview-skin="\/manual\/skins\/fern\.png\.limg"/);
  assert.match(html, /<img src="https:\/\/example\.org\/remote\.png"/);
  assert.match(html, /<img src="\/\/example\.org\/remote\.jpg"/);
  assert.doesNotMatch(html, /\.limg\.limg|查看皮肤文件|\s(?:src|href)="\/manual\/[^"?]+\.(?:png|jpe?g|webp)[?#"]/i);
});

test('automatic protection covers both hero sizes and category art while retaining the public favicon', t => {
  const original = site.home;
  site.home = { ...original, heroImage: 'large.webp', heroImageSmall: 'small.webp' };
  categories.push({ id: 'art', title: '插画', image: 'art.png' });
  t.after(() => { site.home = original; categories.pop(); });
  const home = renderApp({ entries: [], base: '/manual/', protectImages: true });
  assert.match(home, /data-src="\/manual\/large\.webp\.limg"/);
  assert.match(home, /data-small="\/manual\/small\.webp\.limg"/);
  assert.match(home, /data-src="\/manual\/art\.png\.limg"/);
  assert.match(home, /\ssrc="\/manual\/favicon\.svg"/);
  assert.doesNotMatch(home, /srcset=|favicon\.svg\.limg/);
});
