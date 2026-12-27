import fs from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import { parse as parseYaml } from 'yaml';
import { entryIcon, escape as e, imageTag, isPackedImage } from './icons.js';
import { imageResolver } from './image-path.js';
import { parseMinecraftText, renderTextRuns } from './minecraft-text.js';
import { renderCommand } from './command.mjs';
import { renderCrafting } from './crafting.mjs';
import { renderTrade } from './trade.mjs';
import { renderPermissions } from './permissions.mjs';
import { appendItemRelations, resolveItem } from './item-relations.mjs';
import { servers as configuredServers } from './config.js';
import { parseServer, renderServer } from './server.mjs';
import { renderSkin } from './skin.mjs';
import { renderTeam } from './team.mjs';

const CALLOUTS = new Map([
  ['NOTE', ['note', '备注']], ['TIP', ['tip', '技巧']],
  ['IMPORTANT', ['important', '重要']], ['WARNING', ['warning', '警告']],
  ['CAUTION', ['caution', '注意']],
]);

function fail(file, message) {
  throw new Error(`${file}: ${message}`);
}

// Published slugs become directory names on both the build and hosting systems.
const windowsDevice = /^(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/i;

function slugFor(file) {
  const slug = path.basename(file).slice(0, -'.md'.length);
  if (!slug || slug === '.' || slug === '..') fail(file, 'filename must produce a non-empty wiki slug');
  if (slug.trim() !== slug || slug.endsWith('.') || /[\x00-\x1f<>:"/\\|?*]/.test(slug) || windowsDevice.test(slug)) {
    fail(file, 'invalid wiki slug: use a portable directory name without edge whitespace or a trailing dot');
  }
  if (slug.toLowerCase() === 'index.html') fail(file, 'index.html is reserved for static page routing');
  return slug;
}

function listMarkdownFiles(root) {
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) return listMarkdownFiles(full);
    return entry.isFile() && entry.name.toLowerCase().endsWith('.md') ? [full] : [];
  }).sort((a, b) => a.localeCompare(b, 'en'));
}

function parseDocument(source, file) {
  source = source.replace(/^\uFEFF/, '');
  if (!source.startsWith('---\n') && !source.startsWith('---\r\n')) {
    return { data: {}, body: source };
  }
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) fail(file, 'malformed YAML frontmatter (expected closing ---)');
  let data;
  try {
    data = parseYaml(match[1], { uniqueKeys: true });
  } catch (error) {
    fail(file, `invalid YAML frontmatter: ${error.message}`);
  }
  if (data == null) data = {};
  if (typeof data !== 'object' || Array.isArray(data)) fail(file, 'frontmatter must be a YAML mapping');
  return { data, body: source.slice(match[0].length) };
}

function stringField(data, key, file, fallback = '') {
  if (data[key] == null) return fallback;
  if (typeof data[key] !== 'string') fail(file, `"${key}" must be a string`);
  return data[key].trim();
}

function stringList(data, key, file) {
  if (data[key] == null) return [];
  if (!Array.isArray(data[key]) || data[key].some((value) => typeof value !== 'string')) {
    fail(file, `"${key}" must be a list of strings`);
  }
  return data[key].map((value) => value.trim()).filter(Boolean);
}

function normalizeImage(value, file, field = 'image') {
  if (value === '') return '';
  if (typeof value !== 'string') fail(file, `"${field}" must be a path string`);
  const clean = value.trim().replaceAll('\\', '/').replace(/^\/+/, '');
  if (!clean || /[?#:]|[\x00-\x1f]/.test(clean) || clean.split('/').includes('..')) fail(file, `"${field}" must be a path inside public/`);
  return clean;
}

function headingId(text) {
  return text.trim().toLocaleLowerCase().replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{N}_\- ]/gu, '').replace(/\s+/g, '-');
}

function inlineText(token) {
  return (token.children ?? []).map((child) => {
    if (child.type === 'text' || child.type === 'mc_text' || child.type === 'code_inline' || child.type === 'image') return child.content;
    if (child.type === 'softbreak' || child.type === 'hardbreak') return ' ';
    return '';
  }).join('').trim();
}

const plainText = runs => runs.map(run => run.text).join('');

function installMinecraftTextRule(md) {
  md.inline.ruler.before('link', 'mc_text', (state, silent) => {
    if (!state.src.startsWith(':mc[', state.pos)) return false;
    // Chat ranks such as [VIP] are part of the message, not Markdown links.
    let depth = 1;
    let message = '';
    let pos = state.pos + 4;
    while (pos < state.posMax) {
      const char = state.src[pos++];
      if (char === '\n') return false;
      if (char === '\\' && pos < state.posMax && state.src[pos] !== '\n') {
        const next = state.src[pos++];
        message += next === '[' || next === ']' ? next : char + next;
        continue;
      }
      if (char === '[') depth++;
      if (char === ']' && --depth === 0) {
        if (!message) return false;
        state.pos = pos;
        if (!silent) {
          const token = state.push('mc_text', 'span', 0);
          token.meta = parseMinecraftText(message);
          token.content = plainText(token.meta);
        }
        return true;
      }
      message += char;
    }
    return false;
  });
  md.renderer.rules.mc_text = (tokens, index) =>
    `<span class="mc-text mc-text-inline">${renderTextRuns(tokens[index].meta)}</span>`;
  // Markdown-it only reads standard text tokens when generating image alt text.
  md.inline.ruler2.push('mc_image_alt', ({ tokens }) => {
    for (const token of tokens) {
      if (token.type !== 'image' || !token.children.some(child => child.type === 'mc_text')) continue;
      token.content = inlineText(token);
      for (const child of token.children) if (child.type === 'mc_text') child.type = 'text';
    }
  });
}

function installWikiLinkRule(md, lookup, base, minecraft) {
  md.renderer.rules.item_icon = (tokens, index) =>
    entryIcon(tokens[index].meta, base, { size: 16, fallback: 'package', fallbackSize: 16, lazy: true });
  md.inline.ruler.before('link', 'wiki_link', (state, silent) => {
    const start = state.pos;
    const item = minecraft && state.src.startsWith(':item[', start);
    if (!item && !state.src.startsWith('[[', start)) return false;
    const from = start + (item ? 6 : 2);
    const close = item ? ']' : ']]';
    const end = state.src.indexOf(close, from);
    if (end < 0 || end + close.length > state.posMax) return false;
    const raw = state.src.slice(from, end).trim();
    const separator = raw.indexOf('|');
    const target = (separator < 0 ? raw : raw.slice(0, separator)).trim();
    if (!target) return false;
    state.pos = end + close.length;
    if (silent) return true;
    const entry = lookup.get(target.toLocaleLowerCase());
    const label = (separator >= 0 && raw.slice(separator + 1).trim()) || (item && entry?.title) || target;
    if (state.linkLevel) {
      state.pending += label;
      return true;
    }
    if (entry) {
      const open = state.push('link_open', 'a', 1);
      open.attrSet('href', entry.url);
      open.attrSet('class', item ? 'wiki-link mc-item' : 'wiki-link');
      open.attrSet('data-slug', entry.slug);
      if (item) {
        open.attrSet('data-item', entry.slug);
        state.push('item_icon', '', 0).meta = entry;
      }
      const text = state.push('text', '', 0);
      text.content = label;
      state.push('link_close', 'a', -1);
    } else {
      const open = state.push('wiki_missing_open', 'span', 1);
      open.attrSet('class', 'wiki-missing');
      open.attrSet('data-target', target);
      open.attrSet('title', '词条尚未发布');
      const text = state.push('text', '', 0);
      text.content = label;
      state.push('wiki_missing_close', 'span', -1);
    }
    return true;
  });
}

function createMarkdown(entry, lookup, base, minecraft, servers, imagePath) {
  const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
  const image = md.renderer.rules.image;
  md.renderer.rules.image = (tokens, index, options, env, renderer) => {
    const token = tokens[index];
    const url = token.attrGet('src');
    if (!isPackedImage(url) || !url.startsWith(base) || url.startsWith('//')) return image(tokens, index, options, env, renderer);
    const alt = renderer.renderInlineAsText(token.children, options, env);
    const title = token.attrGet('title');
    return imageTag(url, `alt="${e(alt)}" loading="lazy" decoding="async"${title ? ` title="${e(title)}"` : ''}`);
  };
  installWikiLinkRule(md, lookup, base, minecraft);
  if (minecraft) {
    installMinecraftTextRule(md);
    const fence = md.renderer.rules.fence;
    md.renderer.rules.fence = (tokens, index, ...args) => {
      const token = tokens[index];
      const kind = token.info.trim();
      try {
        if (kind === 'mc-text' || kind === 'mc' || kind === 'minimessage') {
          const runs = parseMinecraftText(token.content.replace(/\n$/, ''));
          entry._searchTerms.add(plainText(runs));
          return `<div class="mc-text mc-text-block">${renderTextRuns(runs)}</div>\n`;
        }
        if (kind === 'command') return renderCommand(token.content);
        if (kind === 'skin') return renderSkin(token.content, base, imagePath);
        if (kind === 'team') return renderTeam(token.content, base, imagePath);
        if (kind === 'crafting') return renderCrafting(token.content, entry, lookup, base);
        if (kind === 'trade') return renderTrade(token.content, entry, lookup, base);
        if (kind === 'permissions') return renderPermissions(token.content, entry);
        if (kind === 'server') {
          const server = parseServer(token.content, servers);
          server.icon = imagePath(normalizeImage(server.icon, entry.file, 'icon'));
          entry._searchTerms.add(server.name);
          entry._searchTerms.add(server.address);
          return renderServer(server, base);
        }
      } catch (error) {
        // The renderer receives only the body, without frontmatter and the leading H1.
        const source = fs.readFileSync(entry.file, 'utf8').trimEnd();
        const offset = source.split('\n').length - entry.text.split('\n').length;
        fail(entry.file, `第 ${offset + token.map[0] + 1} 行 ${kind} 组件格式错误：${error.message}`);
      }
      return fence(tokens, index, ...args);
    };
  }

  md.core.ruler.push('wiki_heading_ids', (state) => {
    const used = new Set(['app', 'main-content', 'sidebar', 'recipe', 'overlay-root', 'toast', 'search-dialog', 'global-search', 'search-caption', 'search-results', 'lorely-item-tooltip']);
    if (!entry.slug) used.add('writing');
    for (let index = 0; index < state.tokens.length; index += 1) {
      const token = state.tokens[index];
      if (token.type !== 'heading_open') continue;
      const inline = state.tokens[index + 1];
      const title = inline ? inlineText(inline) || inline.content : '';
      const rootId = headingId(title) || 'section';
      const reserved = /^search-result-\d+$/.test(rootId) || (minecraft && /^mc-(?:action-\d+|sources|uses)$/.test(rootId));
      const anchor = reserved ? rootId + '-section' : rootId;
      let id = anchor;
      let suffix = 2;
      while (used.has(id)) id = `${anchor}-${suffix++}`;
      used.add(id);
      token.attrSet('id', id);
      if (Number(token.tag.slice(1)) >= 2) entry.toc.push({ id, text: title, level: Number(token.tag.slice(1)) });
    }
  });

  md.core.ruler.push('wiki_callouts', (state) => {
    for (let i = 0; i < state.tokens.length; i += 1) {
      const open = state.tokens[i];
      if (open.type !== 'blockquote_open') continue;
      let inline;
      for (let j = i + 1; j < state.tokens.length && state.tokens[j].type !== 'blockquote_close'; j += 1) {
        if (state.tokens[j].type === 'inline') {
          inline = state.tokens[j];
          break;
        }
      }
      if (!inline || inline.type !== 'inline') continue;
      const match = inline.content.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\s*\n)?/i);
      if (!match) continue;
      const kind = match[1].toUpperCase();
      const [slug, label] = CALLOUTS.get(kind);
      open.attrSet('class', `callout callout-${slug}`);
      inline.content = inline.content.slice(match[0].length);
      const children = inline.children ?? [];
      let firstText = children.find((token) => token.type === 'text');
      if (firstText && /^\s*\[!/.test(firstText.content)) firstText.content = firstText.content.replace(/^\s*\[![A-Z]+\]\s*/, '');
      const titleOpen = new state.Token('html_inline', '', 0);
      titleOpen.content = `<strong class="callout-title">${label}</strong> `;
      children.unshift(titleOpen);
    }
  });

  md.core.ruler.push('wiki_links_and_images', (state) => {
    for (const [index, block] of state.tokens.entries()) {
      if (block.type !== 'inline' || !block.children) continue;
      if (minecraft && block.content.includes(':mc[')) entry._searchTerms.add(inlineText(block));
      if (!entry.summary && state.tokens[index - 1]?.type === 'paragraph_open') {
        entry.summary = inlineText(block).replace(/\s+/g, ' ').trim();
      }
      for (const token of block.children) {
        if (token.type === 'link_open') {
          // Only rendered links contribute backlinks, never markup in image alt text.
          const wikiSlug = token.attrGet('data-slug');
          if (wikiSlug) {
            if (wikiSlug !== entry.slug) entry._wikiLinks.add(wikiSlug);
            if (token.attrGet('data-item')) entry._searchTerms.add(lookup.get(wikiSlug.toLocaleLowerCase()).title);
            continue;
          }
          const href = token.attrGet('href') ?? '';
          const target = resolveMarkdownLink(entry, href);
          if (!target) continue;
          token.attrSet('href', `${target.url}${target.query}${target.hash}`);
          token.attrSet('class', 'wiki-link');
          token.attrSet('data-slug', target.slug);
          entry._wikiLinks.add(target.slug);
        }
        if (token.type === 'image') {
          token.attrSet('loading', 'lazy');
          token.attrSet('decoding', 'async');
          const src = token.attrGet('src') ?? '';
          if (src.startsWith('/') && !src.startsWith('//')) {
            const local = src.slice(src.startsWith(base) ? base.length : 1);
            const file = local.split(/[?#]/, 1)[0];
            token.attrSet('src', base + imagePath(file) + local.slice(file.length));
          }
        }
      }
    }
  });

  md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n';
  md.renderer.rules.table_close = () => '</table></div>\n';
  return md;
}

function resolveMarkdownLink(entry, href) {
  if (!href || /^(?:[a-z]+:|\/\/|#)/i.test(href)) return null;
  const match = href.match(/^([^?#]+\.md)(\?[^#]*)?(#.*)?$/i);
  if (!match) return null;
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(match[1]);
  } catch {
    return null;
  }
  const sourcePath = path.resolve(path.dirname(entry.file), decodedPath);
  const target = entry._byFile.get(sourcePath.toLocaleLowerCase());
  if (!target) return null;
  return { ...target, query: match[2] ?? '', hash: match[3] ?? '' };
}

function stripLeadingH1(body) {
  const tokens = new MarkdownIt({ html: false }).parse(body, {});
  const first = tokens[0];
  if (first?.type !== 'heading_open' || first.tag !== 'h1' || !first.map) return body.trim();
  const lines = body.split(/\r?\n/);
  return lines.slice(first.map[1]).join('\n').trim();
}

function inferTitle(body, minecraft) {
  const md = new MarkdownIt({ html: false });
  if (minecraft) installMinecraftTextRule(md);
  const tokens = md.parse(body, {});
  const index = tokens.findIndex((token) => token.type === 'heading_open' && token.tag === 'h1');
  return index >= 0 ? inlineText(tokens[index + 1]) : '';
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function validateStats(stats, file) {
  if (typeof stats !== 'object' || stats === null || Array.isArray(stats)) fail(file, '"stats" must be a YAML mapping');
  for (const [key, value] of Object.entries(stats)) {
    if (!key.trim() || !['string', 'number', 'boolean'].includes(typeof value) || (typeof value === 'number' && !Number.isFinite(value))) {
      fail(file, '"stats" values must be strings, finite numbers, or booleans');
    }
  }
  return stats;
}

function normalizeRecipe(value, file) {
  if (value == null) return [];
  if (!Array.isArray(value)) fail(file, '"recipe" must be a list of { item, count } entries');
  return value.map((part, index) => {
    if (!part || typeof part !== 'object' || typeof part.item !== 'string') fail(file, `"recipe[${index}]" needs an item slug`);
    const count = part.count ?? 1;
    if (!Number.isSafeInteger(count) || count < 1) fail(file, `"recipe[${index}].count" must be a positive integer`);
    return { item: part.item.trim(), count };
  });
}

/** Read Markdown entries and build a linkable static-wiki content index. */
export function loadContent(options) {
  return loadWiki(options).entries;
}

export function loadWiki({ dir, categories, base = '/', minecraft = true, servers = configuredServers, protectImages = false }) {
  const imagePath = imageResolver(protectImages);
  if (!path.isAbsolute(dir)) throw new Error('loadContent: "dir" must be an absolute path');
  if (!Array.isArray(categories)) throw new Error('loadContent: "categories" must be a list');
  if (typeof base !== 'string' || !base.startsWith('/') || !base.endsWith('/')) {
    throw new Error('loadContent: "base" must start and end with /, such as /wiki/');
  }
  const categoryIds = new Set();
  const files = [];
  for (const category of categories) {
    if (!category || typeof category.id !== 'string' || !category.id.trim()) throw new Error('loadContent: each category needs a non-empty id');
    if (!/^[\p{L}\p{N}_-]+$/u.test(category.id) || windowsDevice.test(category.id)) throw new Error(`loadContent: invalid category id "${category.id}"`);
    const key = category.id.toLowerCase();
    if (categoryIds.has(key)) throw new Error(`loadContent: duplicate category id "${category.id}"`);
    categoryIds.add(key);
    for (const file of listMarkdownFiles(path.join(dir, category.id))) files.push({ file, category: category.id });
  }

  const entries = [];
  const bySlug = new Map();
  const byFile = new Map();
  for (const { file, category } of files) {
    const slug = slugFor(file);
    const { data, body } = parseDocument(fs.readFileSync(file, 'utf8'), file);
    if (data.draft === true || data.draft === 'true') continue;
    const key = slug.toLocaleLowerCase();
    if (bySlug.has(key)) fail(file, `duplicate slug "${slug}" (also used by ${bySlug.get(key).file})`);
    const rawTitle = stringField(data, 'title', file);
    const title = rawTitle || inferTitle(body, minecraft) || slug;
    const summary = stringField(data, 'summary', file);
    const tags = stringList(data, 'tags', file);
    const aliases = stringList(data, 'aliases', file);
    const sprite = imagePath(normalizeImage(data.sprite ?? '', file, 'sprite'));
    const image = imagePath(normalizeImage(data.image ?? '', file));
    const rarity = stringField(data, 'rarity', file);
    const updated = stringField(data, 'updated', file);
    if (updated && !validDate(updated)) fail(file, '"updated" must be a real date in YYYY-MM-DD format');
    const featured = data.featured ?? 0;
    if (!Number.isFinite(featured) || featured < 0) fail(file, '"featured" must be a non-negative number');
    const stats = validateStats(data.stats ?? {}, file);
    const recipe = normalizeRecipe(data.recipe, file);
    const entry = {
      slug, category, title, summary, tags, aliases, image, sprite, rarity, stats, recipe, updated, featured,
      html: '', toc: [], text: stripLeadingH1(body), links: [], backlinks: [],
      url: `${base}wiki/${encodeURIComponent(slug)}/`, file, _wikiLinks: new Set(), _byFile: byFile,
    };
    if (minecraft) {
      if (data.drops !== undefined) {
        if (!Array.isArray(data.drops)) fail(file, 'drops 必须是物品名称数组');
        entry._drops = data.drops;
      }
      for (const field of ['lore', 'enchantments']) {
        if (data[field] != null) entry[field] = stringList(data, field, file);
      }
    }
    entries.push(entry);
    bySlug.set(key, entry);
    byFile.set(path.resolve(file).toLocaleLowerCase(), entry);
  }

  const lookup = new Map();
  for (const entry of entries) {
    for (const alias of [entry.slug, entry.title, ...entry.aliases]) {
      const key = alias.toLocaleLowerCase();
      const existing = lookup.get(key);
      if (existing && existing !== entry) fail(entry.file, `ambiguous slug/title/alias "${alias}" also used by ${existing.file}`);
      lookup.set(key, entry);
    }
  }

  for (const entry of entries) {
    entry._searchTerms = new Set();
    for (const line of [...(entry.lore ?? []), ...(entry.enchantments ?? [])]) {
      if (/[§&<]/.test(line)) entry._searchTerms.add(plainText(parseMinecraftText(line)));
    }
    const md = createMarkdown(entry, lookup, base, minecraft, servers, imagePath);
    entry.html = md.render(entry.text);
    if (entry._drops) {
      try {
        entry._drops = entry._drops.map(key => resolveItem(key, entry, lookup).slug);
      } catch (error) {
        fail(entry.file, 'drops 格式错误：' + error.message);
      }
    }
    // Include names and addresses even when Markdown contains only an ID.
    for (const term of entry._searchTerms) {
      if (!entry.text.includes(term)) entry.text += '\n' + term;
    }
    delete entry._searchTerms;
    for (const part of entry.recipe) {
      const ingredient = bySlug.get(part.item.toLocaleLowerCase());
      if (!ingredient) fail(entry.file, `recipe item "${part.item}" does not match a published slug`);
      part.item = ingredient.slug;
      if (ingredient !== entry) entry._wikiLinks.add(ingredient.slug);
    }
  }

  if (minecraft) appendItemRelations(entries, base);
  for (const entry of entries) {
    entry.links = [...entry._wikiLinks];
    for (const slug of entry.links) {
      const target = bySlug.get(slug.toLocaleLowerCase());
      if (target && !target.backlinks.includes(entry.slug)) target.backlinks.push(entry.slug);
    }
    delete entry.file;
    delete entry._wikiLinks;
    delete entry._byFile;
  }

  // Resolve links like a normal article, without registering the page as a wiki entry.
  const file = path.join(dir, 'about.md');
  if (!fs.existsSync(file)) return { entries, about: { html: '', summary: '' } };
  const { data, body } = parseDocument(fs.readFileSync(file, 'utf8'), file);
  const page = {
    file, text: stripLeadingH1(body), summary: stringField(data, 'summary', file),
    toc: [], _byFile: byFile, _wikiLinks: new Set(), _searchTerms: new Set(),
  };
  const html = createMarkdown(page, lookup, base, minecraft, servers, imagePath).render(page.text);
  return { entries, about: { html, summary: page.summary } };
}
