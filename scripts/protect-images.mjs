import fs from 'node:fs/promises';
import path from 'node:path';
import { protectedPath } from '../src/image-path.js';
import { packPreview } from './pack-images.mjs';

// Only indexed public files can be requested. Never turn a URL into a disk path.
async function publicFiles(root) {
  const files = new Map();
  for (const item of await fs.readdir(root, { recursive: true, withFileTypes: true })) {
    if (!item.isFile()) continue;
    const file = path.join(item.parentPath, item.name);
    const name = path.relative(root, file).split(path.sep).join('/');
    const output = protectedPath(name);
    if (files.has(output)) throw new Error('图片展示文件与 public/ 下的文件重名：' + output);
    files.set(output, { file, pack: output !== name });
  }
  return files;
}

async function packed(file) {
  try {
    return await packPreview(file);
  } catch (error) {
    throw new Error(file + ' 图片混淆失败：' + error.message, { cause: error });
  }
}

export async function writeProtectedPublic(root, dist) {
  for (const [output, { file, pack }] of await publicFiles(root)) {
    const target = path.join(dist, output);
    await fs.mkdir(path.dirname(target), { recursive: true });
    if (pack) await fs.writeFile(target, await packed(file));
    else await fs.copyFile(file, target);
  }
}

export function protectImages() {
  let source;
  return {
    name: 'lorely-protect-images',
    // Replace the default copy step. Raw images must never pass through dist/.
    config: () => ({ build: { copyPublicDir: false } }),
    configResolved(config) { source = path.resolve(config.publicDir); },
    writeBundle({ dir }) { return writeProtectedPublic(source, dir); },
    configureServer(server) {
      const { base } = server.config;
      let files;
      server.watcher.on('all', (_, file) => {
        if (path.resolve(file).startsWith(source + path.sep)) files = undefined;
      });
      server.middlewares.use(async (req, res, next) => {
        const url = req.url.split('?')[0];
        if (!url.startsWith(base)) return next();
        let name;
        try { name = decodeURIComponent(url.slice(base.length)); }
        catch { res.statusCode = 400; return res.end(); }
        if (name !== protectedPath(name)) {
          res.statusCode = 403;
          return res.end();
        }
        if (!name.endsWith('.limg')) return next();
        try {
          files ??= publicFiles(source);
          const entry = (await files).get(name);
          if (!entry) {
            res.statusCode = 404;
            return res.end();
          }
          if (!entry.pack) return next();
          // Some editors replace files without triggering a watcher event.
          const { mtimeMs, size } = await fs.stat(entry.file);
          if (!entry.preview || entry.mtimeMs !== mtimeMs || entry.size !== size) {
            Object.assign(entry, { mtimeMs, size, preview: packed(entry.file) });
          }
          const bytes = await entry.preview;
          res.setHeader('Content-Type', 'application/octet-stream');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(bytes);
        } catch (error) {
          files = undefined;
          next(error);
        }
      });
    },
  };
}
