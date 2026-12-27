import {
  Compass, Search, ArrowUp, ArrowUpRight, ArrowRight, ArrowLeft, ChevronRight, ChevronDown,
  BookOpen, Map, PawPrint, Package, Swords, UsersRound, ScrollText, Bookmark,
  Clock3, Sun, Moon, Check, X, Menu, Leaf, SlidersHorizontal, House,
  CircleHelp, Wind, FileText, Plus, Minus, Hammer, ListChecks, Box, Pickaxe, Trees, Gem,
  Terminal, Copy, KeyRound, Server, RefreshCw, RotateCcw, RotateCw, Focus, Layers, Move3d, Flame, FlaskRound, Store,
} from 'lucide';

// Lucide 0.468.0 github.svg, before brand icons were removed. See public/lucide-license.txt.
const github = [
  ['path', { d: 'M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4' }],
  ['path', { d: 'M9 18c-4.51 2-5-2-7-2' }],
];

const nodes = {
  github, box: Box, pickaxe: Pickaxe, trees: Trees, gem: Gem,
  compass: Compass, search: Search, 'arrow-up': ArrowUp, 'arrow-up-right': ArrowUpRight, 'arrow-right': ArrowRight,
  'arrow-left': ArrowLeft, 'chevron-right': ChevronRight, 'chevron-down': ChevronDown,
  'book-open': BookOpen, map: Map, 'paw-print': PawPrint, package: Package, swords: Swords,
  'users-round': UsersRound, 'scroll-text': ScrollText, bookmark: Bookmark, clock: Clock3,
  sun: Sun, moon: Moon, check: Check, x: X, menu: Menu, leaf: Leaf, house: House,
  sliders: SlidersHorizontal, help: CircleHelp, wind: Wind,
  file: FileText, plus: Plus, minus: Minus, hammer: Hammer, 'check-check': ListChecks,
  terminal: Terminal, copy: Copy, key: KeyRound, server: Server, refresh: RefreshCw,
  'rotate-ccw': RotateCcw, 'rotate-cw': RotateCw, focus: Focus, layers: Layers, 'move-3d': Move3d,
  flame: Flame, 'flask-round': FlaskRound, store: Store,
};
export const escape = (value = '') => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
export function brandMark(base, size = 36) {
  return `<img class="brand-mark" src="${escape(base)}favicon.svg" width="${size}" height="${size}" alt="">`;
}

export const isPackedImage = url => /^[^?#]*[.]limg(?:[?#]|$)/i.test(url);

// Leave ordinary images native, including responsive hero image selection.
export function imageTag(url, attrs, small = '') {
  if (isPackedImage(url) || isPackedImage(small)) {
    const mobile = small ? ` data-small="${escape(small)}"` : '';
    return `<lorely-image data-src="${escape(url)}"${mobile}><img ${attrs} draggable="false"></lorely-image>`;
  }
  const image = `<img src="${escape(url)}" ${attrs}>`;
  if (!small) return image;
  return `<picture><source media="(max-width: 760px)" srcset="${escape(small)}">${image}</picture>`;
}

// Keep the 16×16 artwork on an integer grid, independently of the Lucide fallback.
export function entryIcon(entry, base, { size = 32, fallback, fallbackSize = 22, className = '', lazy = false } = {}) {
  if (!entry?.sprite) return fallback ? icon(fallback, className, fallbackSize) : '';
  return imageTag(base + entry.sprite, `class="entry-sprite${className ? ' ' + escape(className) : ''}" width="${size}" height="${size}" alt=""${lazy ? ' loading="lazy" decoding="async"' : ''}`);
}

export function icon(name, className = '', size = 20) {
  const content = (nodes[name] || Compass).map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([key, val]) => `${key}="${escape(val)}"`).join(' ')}/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="icon ${escape(className)}" aria-hidden="true">${content}</svg>`;
}
