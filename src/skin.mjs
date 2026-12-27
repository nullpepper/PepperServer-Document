import { parse } from 'yaml';
import { assetPath, skinModel } from './component-assets.mjs';
import { skinCard } from './skin-card.js';

export function renderSkin(source, base = '/', imagePath = path => path) {
  const data = parse(source);
  const options = typeof data === 'string' ? { src: data } : data;
  const src = assetPath(options?.src, 'src', true);
  const { name = '', model } = options;
  if (typeof name !== 'string') throw new Error('name 必须是字符串');
  return skinCard(base + imagePath(src), name.trim() || '皮肤预览', skinModel(model));
}
