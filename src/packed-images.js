import { isPackedImage } from './icons.js';
import { unpackImage } from './image-pack.js';

// Avatars use one sheet twice. Share simultaneous reads without retaining decoded images.
const pending = new Map();
function preview(url) {
  url = new URL(url, document.baseURI).href;
  if (!pending.has(url)) {
    const request = fetch(url, { mode: 'same-origin' }).then(async response => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const bytes = unpackImage(new Uint8Array(await response.arrayBuffer()));
      return new Blob([bytes], { type: 'image/webp' });
    }).finally(() => pending.delete(url));
    pending.set(url, request);
  }
  return pending.get(url);
}

export async function loadPreview(image, url, current) {
  const blob = await preview(url);
  if (!current()) return;
  const src = URL.createObjectURL(blob);
  try {
    image.loading = 'eager';
    image.src = src;
    await image.decode();
  } finally {
    URL.revokeObjectURL(src);
  }
}

const lazy = window.IntersectionObserver && new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    lazy.unobserve(target);
    if (target.isConnected) show(target);
  }
}, { rootMargin: '200px' });

// Resizing can change the hero while the previous request is still in flight.
async function show(image, small = false) {
  const { src, small: mobile } = image.parentElement.dataset;
  const url = small ? mobile : src;
  image.dataset.active = url;
  const current = () => image.isConnected && image.dataset.active === url;
  const packed = isPackedImage(url);
  image.draggable = !packed;
  image.oncontextmenu = packed ? event => event.preventDefault() : null;
  if (!packed) {
    image.src = url;
    return;
  }
  try {
    await loadPreview(image, url, current);
  } catch (error) {
    if (!current()) return;
    image.removeAttribute('src');
    if (!image.alt) image.alt = '图片加载失败';
    console.warn('无法显示混淆图片', url, error);
  }
}

export function mountImage(host) {
  const image = host.querySelector('img');
  if (host.dataset.small) {
    const media = matchMedia('(max-width: 760px)');
    const update = () => show(image, media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }
  if (image.loading === 'lazy' && lazy) lazy.observe(image);
  else show(image);
  return () => lazy?.unobserve(image);
}
