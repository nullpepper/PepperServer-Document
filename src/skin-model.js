// Orthographic textured cuboids. Coordinates are skin pixels, +Y down and +Z
// toward the viewer. Nothing needs a GPU context or a continuous render loop.
const radians = Math.PI / 180;

export function validSkinSize(width, height) {
  return width > 0 && width % 64 === 0 && (width === height * 2 || width === height);
}

export function skinLayout({ width, height, data }, model = 'auto') {
  const scale = width / 64;
  const legacy = width === height * 2;
  // These strips at the ends of the two arms are unused on slim skins.
  const empty = (x, y) => {
    for (let row = y * scale; row < (y + 12) * scale; row++) {
      for (let col = x * scale; col < (x + 2) * scale; col++) {
        if (data[(row * width + col) * 4 + 3]) return false;
      }
    }
    return true;
  };
  const slim = !legacy && (model === 'slim' || (model === 'auto' && empty(54, 20) && empty(46, 52)));
  return { legacy, slim, scale };
}

// Place the model once. The left limbs on a legacy skin mirror the right limbs.
function makeModel({ legacy, slim }) {
  const arm = slim ? 3 : 4;
  const boxes = [];
  function part(w, h, d, x, y, pivot, swing, spread, base, overlay, mirror = false) {
    const a = swing * radians;
    const b = spread * radians;
    for (const outer of [false, true]) {
      if (outer && !overlay) continue;
      const grow = outer ? (h === 8 ? .5 : .25) : 0;
      const points = Array.from({ length: 8 }, (_, i) => {
        const dx = ((i & 1) ? 1 : -1) * (w / 2 + grow) * (mirror ? -1 : 1);
        const dy = ((i & 2) ? 1 : -1) * (h / 2 + grow) + pivot;
        const dz = ((i & 4) ? 1 : -1) * (d / 2 + grow);
        const sy = dy * Math.cos(a) - dz * Math.sin(a);
        return [
          x + dx * Math.cos(b) - sy * Math.sin(b),
          y - pivot + dx * Math.sin(b) + sy * Math.cos(b),
          dy * Math.sin(a) + dz * Math.cos(a),
        ];
      });
      const [u, v] = outer ? overlay : base;
      // Each face lists its origin, U and V corners, then its texture rectangle.
      const faces = [
        [4, 5, 6, u + d, v + d, w, h],             // front
        [1, 0, 3, u + 2 * d + w, v + d, w, h],     // back
        [0, 4, 2, u, v + d, d, h],                 // left of the texture
        [5, 1, 7, u + d + w, v + d, d, h],
        [0, 1, 4, u + d, v, w, d],                 // top
        [2, 3, 6, u + d + w, v, w, d, -1],         // bottom, reversed winding
      ];
      boxes.push({ points, faces, mirror, outer });
    }
  }
  part(8, 8, 8, 0, -12, 0, 0, 0, [0, 0], [32, 0]);
  part(8, 12, 4, 0, -2, 0, 0, 0, [16, 16], !legacy && [16, 32]);
  for (const side of [-1, 1]) {
    const left = side === 1;
    const mirror = legacy && left;
    part(arm, 12, 4, side * (4 + arm / 2), -2, 4, side * 8, -side * 7,
      left && !legacy ? [32, 48] : [40, 16], !legacy && (left ? [48, 48] : [40, 32]), mirror);
    part(4, 12, 4, side * 2, 10, 6, -side * 10, -side * 2,
      left && !legacy ? [16, 48] : [0, 16], !legacy && (left ? [0, 48] : [0, 32]), mirror);
  }
  return boxes.sort((a, b) => a.outer - b.outer);
}

export function skinRenderer(context, texture, layout) {
  const { width, height } = context.canvas;
  const frame = context.createImageData(width, height);
  const pixels = frame.data;
  const depth = new Float32Array(width * height);
  const boxes = makeModel(layout);
  const { scale } = layout;
  const unit = height / 38;
  const source = texture.data;

  function face([x, y, z], b, c, u, v, w, h, winding) {
    const bx = b[0] - x, by = b[1] - y, bz = b[2] - z;
    const cx = c[0] - x, cy = c[1] - y, cz = c[2] - z;
    const area = bx * cy - by * cx;
    if (area * winding < .001) return;
    // Directional light from above and to the left, independent of the camera angle.
    const nx = by * cz - bz * cy, ny = bz * cx - bx * cz;
    const light = .76 + winding * (.24 * area - .13 * ny - .09 * nx) / Math.hypot(nx, ny, area);
    const x0 = Math.max(0, Math.floor(x + Math.min(0, bx) + Math.min(0, cx)));
    const x1 = Math.min(width, Math.ceil(x + Math.max(0, bx) + Math.max(0, cx)));
    const y0 = Math.max(0, Math.floor(y + Math.min(0, by) + Math.min(0, cy)));
    const y1 = Math.min(height, Math.ceil(y + Math.max(0, by) + Math.max(0, cy)));
    // Inverse projection at pixel centers gives nearest-neighbour UVs and exact
    // depth where the two clothing layers or swinging limbs overlap.
    for (let j = y0; j < y1; j++) {
      for (let i = x0; i < x1; i++) {
        const dx = i + .5 - x, dy = j + .5 - y;
        const s = (dx * cy - dy * cx) / area;
        const t = (dy * bx - dx * by) / area;
        if (s < 0 || s >= 1 || t < 0 || t >= 1) continue;
        const distance = z + s * bz + t * cz;
        const index = j * width + i;
        if (distance <= depth[index]) continue;
        const offset = 4 * (Math.floor((v + t * h) * scale) * texture.width + Math.floor((u + s * w) * scale));
        const alpha = source[offset + 3] / 255;
        if (!alpha) continue;
        depth[index] = distance;
        const dest = index * 4;
        const behind = (1 - alpha) * pixels[dest + 3] / 255;
        for (let k = 0; k < 3; k++) {
          pixels[dest + k] = (source[offset + k] * light * alpha + pixels[dest + k] * behind) / (alpha + behind);
        }
        pixels[dest + 3] = 255 * (alpha + behind);
      }
    }
  }

  return (yaw, pitch, layers) => {
    const a = yaw * radians, b = pitch * radians;
    const project = ([x, y, z]) => {
      const side = x * Math.cos(a) + z * Math.sin(a);
      const front = z * Math.cos(a) - x * Math.sin(a);
      return [width / 2 + side * unit, height / 2 + (y * Math.cos(b) - front * Math.sin(b)) * unit,
        (y * Math.sin(b) + front * Math.cos(b)) * unit];
    };
    pixels.fill(0);
    depth.fill(-Infinity);
    for (const box of boxes) {
      if (box.outer && !layers) continue;
      const points = box.points.map(project);
      for (const [i, j, k, u, v, w, h, sign = 1] of box.faces) {
        face(points[i], points[j], points[k], u, v, w, h, box.mirror ? -sign : sign);
      }
    }
    context.putImageData(frame, 0, 0);
  };
}
