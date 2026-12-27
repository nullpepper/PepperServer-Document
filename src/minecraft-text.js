import { escape as e } from './icons.js';

const javaColors = {
  0: '#000000', 1: '#0000aa', 2: '#00aa00', 3: '#00aaaa',
  4: '#aa0000', 5: '#aa00aa', 6: '#ffaa00', 7: '#aaaaaa',
  8: '#555555', 9: '#5555ff', a: '#55ff55', b: '#55ffff',
  c: '#ff5555', d: '#ff55ff', e: '#ffff55', f: '#ffffff',
};
const bedrockColors = {
  ...javaColors, g: '#ddd605', h: '#e3d4d1', i: '#cecaca', j: '#443a3b',
  m: '#971607', n: '#b4684d', p: '#deb12d', q: '#47a036', s: '#2cbaa8',
  t: '#21497b', u: '#9a5cc6', v: '#eb7114',
};
const effects = { l: 'bold', m: 'strike', n: 'underline', o: 'italic' };

const named = new Map([
  'black', 'dark_blue', 'dark_green', 'dark_aqua', 'dark_red', 'dark_purple', 'gold', 'gray',
  'dark_gray', 'blue', 'green', 'aqua', 'red', 'light_purple', 'yellow', 'white',
].map((name, i) => [name, javaColors[i.toString(16)]]));
const decorations = new Map([
  ['bold', 'bold'], ['b', 'bold'], ['italic', 'italic'], ['i', 'italic'], ['em', 'italic'],
  ['underlined', 'underline'], ['u', 'underline'], ['strikethrough', 'strike'], ['st', 'strike'],
  ['obfuscated', 'obfuscated'], ['obf', 'obfuscated'],
]);
const hex = /^#[\da-f]{6}$/i;
const colorOf = value => hex.test(value) ? value : named.get(value.replace('grey', 'gray'));

// Position 0 is the first stop. Non-zero phases wrap from the last stop to the first.
function interpolate(colors, position) {
  const index = Math.floor(position);
  const start = colors[index % colors.length];
  const end = colors[(index + 1) % colors.length];
  if (index === position) return start;
  return '#' + [1, 3, 5].map(offset => {
    const a = parseInt(start.slice(offset, offset + 2), 16);
    const b = parseInt(end.slice(offset, offset + 2), 16);
    return Math.round(a + (b - a) * (position - index)).toString(16).padStart(2, '0');
  }).join('');
}

const spectrum = ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff'];
function colorEffect(name, args) {
  if (name === 'rainbow') {
    const value = args[0] ?? '';
    if (args.length > 1 || !/^!?(?:[+-]?\d+)?$/.test(value)) return;
    const reverse = value.startsWith('!');
    const phase = Number(reverse ? value.slice(1) : value);
    if (!Number.isSafeInteger(phase)) return;
    const offset = ((phase % 10 + 10) % 10) / 10;
    return (i, n) => interpolate(spectrum, 6 * ((reverse ? n - 1 - i : i) / n + offset));
  }
  const phase = /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(args.at(-1)) ? Number(args.pop()) : 0;
  const colors = args.length ? args.map(colorOf) : ['#ffffff', '#000000'];
  if (Math.abs(phase) > 1 || colors.length < 2 || colors.some(c => !c)) return;
  if (phase < 0) colors.reverse();
  const offset = phase < 0 ? 1 + phase : phase;
  const paint = (i, n) => interpolate(colors, (offset + i / Math.max(1, n - 1)) * (colors.length - 1));
  return name === 'transition' ? paint(0, 1) : paint;
}

// Match full RGB codes first. Quoted arguments of unsupported tags stay literal,
// while chat prefixes such as <§aFern§r> still admit legacy colors.
const codes = /([§&])(?:x(?:\1[\da-f]){6}|#[\da-f]{6}|[\da-v])/gi;
const tags = /\\[<\\§&]|<\/?[!#]?[\w-]+(?::(?:[^<>"'\n]|"[^"\n]*"|'[^'\n]*')*)?\/?>/;
const tokens = new RegExp(tags.source + '|' + codes.source, 'gi');

function tagStyle(name, args) {
  const decoration = decorations.get(name.replace(/^!/, ''));
  if (decoration) {
    if (args.length > 1 || (args.length && !['true', 'false'].includes(args[0]))) return;
    // As with §k, leave obfuscated text readable and avoid flashing.
    return decoration === 'obfuscated' ? {} : { [decoration]: !name.startsWith('!') && args[0] !== 'false' };
  }
  if (['gradient', 'rainbow', 'transition'].includes(name)) {
    const effect = colorEffect(name, args);
    if (effect) return { color: typeof effect === 'string' ? effect : { paint: effect, size: 0 } };
    return;
  }
  const color = ['color', 'colour', 'c'].includes(name) && args.length === 1 ? colorOf(args[0]) : !args.length && colorOf(name);
  if (color) return { color };
}

let segmenter;
function paintGradients(runs) {
  // Measure the whole gradient before applying colors across nested formatting.
  const result = [];
  for (const run of runs) {
    if (typeof run.color !== 'object') {
      result.push(run);
      continue;
    }
    if (Intl.Segmenter) segmenter ??= new Intl.Segmenter('und', { granularity: 'grapheme' });
    for (const part of segmenter?.segment(run.text) ?? run.text) {
      result.push({ ...run, text: part.segment ?? part });
      run.color.size++;
    }
  }
  for (const run of result) {
    const color = run.color;
    if (typeof color !== 'object') continue;
    color.index ??= 0;
    run.color = color.paint(color.index++, color.size);
  }
  return result;
}

export function parseMinecraftText(text, edition = 'java', miniMessage = true) {
  const bedrock = edition === 'bedrock';
  const colors = bedrock ? bedrockColors : javaColors;
  const runs = [];
  const stack = [];
  let style = {};
  let start = 0;
  let ampersand = false;
  for (const { 0: token, 1: marker, index } of text.matchAll(miniMessage ? tokens : codes)) {
    let next = style;
    let literal;
    if (marker) {
      const code = token[1].toLowerCase();
      const color = code === 'x' ? '#' + token.slice(2).replaceAll(marker, '') :
        code === '#' ? token.slice(1) : colors[code];
      if (!color && !effects[code] && code !== 'r' && code !== 'k') continue;
      if (marker === '&') {
        // Keep ordinary text such as R&D, HTML entities and URL parameters intact.
        const inWord = /[a-z0-9]/i.test(text[index - 1] || '');
        if (inWord && (!ampersand || (code !== 'r' && !/\S/.test(text[index + token.length] || '')))) continue;
        if (/^&[\w-]+[;=]/.test(text.slice(index))) continue;
        ampersand = true;
      }
      if (color) next = bedrock ? { ...style, color } : { color };
      else if (code === 'r') { stack.length = 0; next = {}; }
      else if (effects[code]) next = { ...style, [effects[code]]: true };
    } else if (token[0] === '\\') literal = token[1];
    else {
      const closing = token[1] === '/';
      const selfClosing = token.endsWith('/>');
      const raw = token.slice(closing ? 2 : 1, selfClosing ? -2 : -1).toLowerCase();
      const [name, ...args] = raw.split(':').map(part => part.replace(/^(["'])(.*)\1$/, '$2'));
      if (closing) {
        const match = stack.findLastIndex(frame => frame.name === name && (!args.length || frame.raw === raw));
        if (match < 0) continue;
        next = stack[match].style;
        stack.length = match;
      } else if (raw === 'newline' || raw === 'br') literal = '\n';
      else if (raw === 'reset') { stack.length = 0; next = {}; }
      else {
        const change = tagStyle(name, args);
        if (!change || stack.length >= 128) continue;
        if (!selfClosing) {
          stack.push({ name, raw, style });
          next = { ...style, ...change };
        }
      }
    }
    if (index > start) runs.push({ text: text.slice(start, index), ...style });
    if (literal) runs.push({ text: literal, ...style });
    style = next;
    start = index + token.length;
  }
  if (start < text.length) runs.push({ text: text.slice(start), ...style });
  return runs.some(run => typeof run.color === 'object') ? paintGradients(runs) : runs;
}

// Only these declarations can reach the static HTML or the live server card.
export function textStyles(run) {
  const css = {};
  if (hex.test(run.color)) css['--mc-color'] = run.color;
  if (run.bold !== undefined) css['font-weight'] = run.bold ? 'bold' : 'normal';
  if (run.italic !== undefined) css['font-style'] = run.italic ? 'italic' : 'normal';
  if (run.underline || run.strike) {
    css['text-decoration-line'] = [run.underline && 'underline', run.strike && 'line-through'].filter(Boolean).join(' ');
  }
  return Object.entries(css);
}

export function renderTextRuns(runs) {
  return runs.map(run => {
    const css = textStyles(run).map(([key, value]) => key + ':' + value).join(';');
    return css ? `<span style="${css}">${e(run.text)}</span>` : e(run.text);
  }).join('');
}
