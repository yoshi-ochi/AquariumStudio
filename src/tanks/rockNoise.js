/**
 * 岩の形と模様に使うノイズ（依存なし・seed が同じなら同じ値）。
 * noise3：なめらかな値ノイズ（-1..1）、fbm：重ねたノイズ、cells：細胞ノイズ（いちばん近い点までの距離。穴・こぶ）。
 * tileNoise / tileCells：縦横がつながる（繰り返しても継ぎ目の出ない）2D 版。共有テクスチャ（rockTexture.js）用
 */
function hash3(x, y, z, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const fade = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

export function noise3(x, y, z, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz, seed);
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u), x10 = lerp(c(0, 1, 0), c(1, 1, 0), u);
  const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u), x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
  return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w) * 2 - 1;
}

export function fbm(x, y, z, seed = 0, oct = 3) {
  let a = 0.5, f = 1, s = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x * f, y * f, z * f, seed + i * 17);
    a *= 0.5;
    f *= 2.03;
  }
  return s;
}

/** 細胞ノイズ：いちばん近い点までの距離（0 で点の真上、だいたい 0..1） */
export function cells(x, y, z, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let best = 9;
  for (let dz = -1; dz <= 1; dz++)
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const cx = xi + dx, cy = yi + dy, cz = zi + dz;
        const px = cx + hash3(cx, cy, cz, seed), py = cy + hash3(cx, cy, cz, seed + 1), pz = cz + hash3(cx, cy, cz, seed + 2);
        const d = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2;
        if (d < best) best = d;
      }
  return Math.sqrt(best);
}

const wrap = (i, p) => ((i % p) + p) % p;

/** 周期 p（格子の数）でつながる 2D の値ノイズ（0..1） */
export function tileNoise(x, y, p, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = fade(x - xi), v = fade(y - yi);
  const c = (dx, dy) => hash3(wrap(xi + dx, p), wrap(yi + dy, p), 0, seed);
  return lerp(lerp(c(0, 0), c(1, 0), u), lerp(c(0, 1), c(1, 1), u), v);
}

/** 周期 p でつながる重ねたノイズ（0..1）。u, v は 0..1 */
export function tileFbm(u, v, p, seed = 0, oct = 4) {
  let a = 0.5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) {
    const q = p << i;
    s += a * tileNoise(u * q, v * q, q, seed + i * 31);
    n += a;
    a *= 0.5;
  }
  return s / n;
}

/** 周期 p でつながる細胞ノイズ（いちばん近い点までの距離）。u, v は 0..1 */
export function tileCells(u, v, p, seed = 0) {
  const x = u * p, y = v * p;
  const xi = Math.floor(x), yi = Math.floor(y);
  let best = 9;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const cx = xi + dx, cy = yi + dy;
      const wx = wrap(cx, p), wy = wrap(cy, p);
      const px = cx + hash3(wx, wy, 1, seed), py = cy + hash3(wx, wy, 2, seed);
      const d = (px - x) ** 2 + (py - y) ** 2;
      if (d < best) best = d;
    }
  return Math.sqrt(best);
}
