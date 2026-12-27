import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packImage } from '../src/image-pack.js';

const extensions = /\.(?:png|jpe?g|webp)$/i;

// Some PNG decoders expose only the first frame. APNG declares acTL before IDAT.
function animatedPng(bytes) {
  for (let i = 8; i + 12 <= bytes.length; i += 12 + bytes.readUInt32BE(i)) {
    const type = bytes.toString('latin1', i + 4, i + 8);
    if (type === 'acTL') return true;
    if (type === 'IDAT') break;
  }
  return false;
}

// Only the manual command downsizes images. Site-wide packing keeps the layout
// and pixel grid intact, including the separate desktop and mobile banners.
export async function packPreview(file, { maxSize } = {}) {
  const { default: sharp } = await import('sharp');
  const bytes = await fs.readFile(file);
  const image = sharp(bytes, { animated: !maxSize });
  const { format, pages, width, height, hasAlpha } = await image.metadata();
  if (format === 'png' && animatedPng(bytes)) throw new Error('暂不支持 APNG，请先转为动画 WebP');
  if (maxSize) {
    if (pages > 1) throw new Error('暂不支持动画图片');
    if (!['png', 'jpeg', 'webp'].includes(format)) throw new Error('仅支持 PNG、JPEG 和 WebP 图片');
    image.resize(maxSize, maxSize, { fit: 'inside', withoutEnlargement: true });
  }
  // Encoding large photographic covers losslessly would multiply their download size.
  const photo = !maxSize && !hasAlpha && ['jpeg', 'webp', 'heif'].includes(format) && Math.max(width, height) > 1024;
  const webp = await image.autoOrient().webp(photo ? { quality: 90 } : { lossless: true }).toBuffer();
  return packImage(webp);
}

export async function packImages(root, maxSize = 1024) {
  if (!Number.isInteger(maxSize) || maxSize < 1 || maxSize > 16383) throw new Error('最长边须为 1 至 16383 的整数');
  const source = path.join(root, 'private-images');
  const dir = await fs.lstat(source).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (!dir?.isDirectory()) throw new Error('请在项目根目录创建 private-images/ 并放入待处理的图片');

  // Detect collisions across file types and platforms before writing any output.
  const files = new Map();
  async function collect(folder) {
    for (const item of await fs.readdir(path.join(source, folder), { withFileTypes: true })) {
      const name = path.posix.join(folder, item.name);
      if (item.isDirectory()) await collect(name);
      if (!item.isFile() || !extensions.test(name)) continue;
      const output = 'packed/' + name.replace(extensions, '.limg');
      const key = output.normalize().toLowerCase();
      if (files.has(key)) throw new Error(files.get(key).name + ' 与 ' + name + ' 的输出路径重复，请先改名');
      files.set(key, { name, output });
    }
  }
  await collect('');

  const paths = [];
  for (const { name, output } of files.values()) {
    const target = path.join(root, 'public', output);
    try {
      const data = await packPreview(path.join(source, name), { maxSize });
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, data);
      paths.push(output);
    } catch (error) {
      throw new Error(name + ' 处理失败，' + error.message, { cause: error });
    }
  }
  return paths;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const paths = await packImages(process.cwd(), process.argv[2] === undefined ? undefined : Number(process.argv[2]));
    console.log(paths.length ? paths.join('\n') : 'private-images/ 下没有 PNG、JPEG 或 WebP 图片');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
