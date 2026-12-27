// LIMG v1 contains an obfuscated WebP preview. The decoder ships with the site.
const header = [76, 73, 77, 71, 1];

// A reversible byte mask keeps the download from being a directly usable image.
function mask(source, target) {
  for (let i = 0; i < source.length; i++) target[i] = source[i] ^ (i * 73 + 157);
}

export function packImage(webp) {
  const packed = new Uint8Array(header.length + webp.length);
  packed.set(header);
  mask(webp, packed.subarray(header.length));
  return packed;
}

export function unpackImage(packed) {
  if (!header.every((byte, i) => packed[i] === byte)) throw new Error('不是有效的 Lorely 展示文件');
  const bytes = new Uint8Array(packed.length - header.length);
  mask(packed.subarray(header.length), bytes);
  const view = new DataView(bytes.buffer);
  if (bytes.length < 20 || view.getUint32(0) !== 0x52494646 || view.getUint32(8) !== 0x57454250 ||
      view.getUint32(4, true) + 8 !== bytes.length) throw new Error('WebP 展示图已损坏');
  return bytes;
}
