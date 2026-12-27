import { icon, isPackedImage } from './icons.js';
import { skinCard } from './skin-card.js';
import { validSkinSize, skinLayout, skinRenderer } from './skin-model.js';

function bindView(card, render) {
  const canvas = card.querySelector('canvas');
  const stage = card.querySelector('.skin-stage');
  const layer = card.querySelector('[data-view=layer]');
  const initial = [-24, -12];
  let [yaw, pitch] = initial;
  let layers = true;
  let drag, frame;

  function update(x, y) {
    yaw = x % 360;
    pitch = Math.max(-75, Math.min(75, y));
    frame ??= requestAnimationFrame(() => {
      frame = undefined;
      if (!card.isConnected) return;
      stage.style.setProperty('--shadow-opacity', Math.min(1, Math.max(0, (35 - Math.abs(pitch)) / 15)));
      render(yaw, pitch, layers);
    });
  }
  const actions = {
    layer() {
      layers = !layers;
      layer.setAttribute('aria-pressed', String(layers));
      update(yaw, pitch);
    },
    left: () => update(yaw - 30, pitch),
    right: () => update(yaw + 30, pitch),
    reset: () => update(...initial),
  };
  card.querySelector('.skin-controls').addEventListener('click', event => {
    const button = event.target.closest('[data-view]');
    if (button) actions[button.dataset.view]();
  });
  canvas.addEventListener('keydown', event => {
    const keys = { ArrowLeft: actions.left, ArrowRight: actions.right, Home: actions.reset,
      ArrowUp: () => update(yaw, pitch + 10), ArrowDown: () => update(yaw, pitch - 10) };
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    keys[event.key]();
  });
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    stage.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch };
  });
  stage.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    update(drag.yaw + (event.clientX - drag.x) * 1.2, drag.pitch - (event.clientY - drag.y) * .6);
  });
  stage.addEventListener('lostpointercapture', () => { drag = null; });
  render(yaw, pitch, layers);
}

async function mountSkin(card) {
  const image = new Image();
  try {
    if (isPackedImage(card.dataset.skin)) {
      const { loadPreview } = await import('./packed-images.js');
      await loadPreview(image, card.dataset.skin, () => card.isConnected);
    } else {
      image.src = card.dataset.skin;
      await image.decode();
    }
    if (!card.isConnected) return;
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!validSkinSize(width, height)) {
      card.querySelector('.skin-status').textContent = '皮肤尺寸不符，请使用 64×64、64×32 或等比例整数倍尺寸。';
      return;
    }
    const sheet = document.createElement('canvas');
    sheet.width = Math.min(width, 512);
    sheet.height = sheet.width * height / width;
    const ctx = sheet.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0, sheet.width, sheet.height);
    const texture = ctx.getImageData(0, 0, sheet.width, sheet.height);
    const layout = skinLayout(texture, card.dataset.model);
    const render = skinRenderer(card.querySelector('canvas').getContext('2d'), texture, layout);
    bindView(card, render);
    card.querySelector('.skin-model').textContent = layout.slim ? '细臂' : '宽臂';
    card.dataset.ready = '';
  } catch (error) {
    card.querySelector('.skin-status').textContent = '无法显示皮肤，请检查文件和路径。';
    console.warn('皮肤预览失败', card.dataset.skin, error);
  }
}

export function watchSkins(prose) {
  const cards = prose.querySelectorAll('[data-skin]');
  if (!window.IntersectionObserver) {
    cards.forEach(mountSkin);
    return;
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      mountSkin(entry.target);
    }
  }, { rootMargin: '180px' });
  cards.forEach(card => observer.observe(card));
  return () => observer.disconnect();
}

export function previewMember(button) {
  if (!button.isConnected || document.querySelector('dialog[open]')) return;
  const { previewSkin, name, model } = button.dataset;
  const dialog = document.createElement('dialog');
  dialog.className = 'skin-dialog';
  dialog.setAttribute('aria-label', name + ' 的皮肤');
  dialog.innerHTML = skinCard(previewSkin, name, model) +
    '<button type="button" class="icon-button skin-close" autofocus aria-label="关闭预览">' + icon('x') + '</button>';
  dialog.querySelector('.skin-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.querySelector('#overlay-root').append(dialog);
  dialog.showModal();
  mountSkin(dialog.querySelector('[data-skin]'));
}
