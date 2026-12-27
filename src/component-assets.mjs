// Paths in component YAML refer to files inside public/, even on a subpath deployment.
export function assetPath(value, field, skin = false) {
  const path = typeof value === 'string' ? value.trim().replaceAll('\\', '/').replace(/^\/(?!\/)/, '') : '';
  const parts = path.split('/');
  if (/[?#:\x00-\x1f]/.test(path) || parts.some(part => !part || part === '.' || part === '..')) {
    throw new Error(`${field} 需要 public/ 下的本地文件路径`);
  }
  if (skin && !/[.](png|limg)$/i.test(path)) throw new Error(`${field} 需要 PNG 皮肤文件或 .limg 展示文件`);
  return parts.map(encodeURIComponent).join('/');
}

export function skinModel(model = 'auto') {
  if (!['auto', 'classic', 'slim'].includes(model)) throw new Error('model 必须是 auto、classic 或 slim');
  return model;
}
