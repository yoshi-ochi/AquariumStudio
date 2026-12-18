import * as THREE from 'three';

/**
 * 流木の表面（画像ファイルなし・その場で描く）：木の繊維の筋・縦のひび割れ・小さな穴。
 * 横（u）は枝のまわり、縦（v）は枝の長さ方向。上下左右につながる（くり返して貼れる）。
 * 色の濃淡（map：頂点色に掛ける）と凹凸（normalMap）の2枚を返す。全流木で1組を共有する。
 */

function hash2(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const fade = (t) => t * t * (3 - 2 * t);
const mod = (a, p) => ((a % p) + p) % p;

/** 周期 (px, py) でつながる 2D の値ノイズ（-1..1） */
function pnoise(x, y, px, py, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), u = fade(x - xi), v = fade(y - yi);
  const c = (dx, dy) => hash2(mod(xi + dx, px), mod(yi + dy, py), seed);
  const a = c(0, 0) + (c(1, 0) - c(0, 0)) * u, b = c(0, 1) + (c(1, 1) - c(0, 1)) * u;
  return (a + (b - a) * v) * 2 - 1;
}
/** 周期つきの重ねノイズ。fx・fy は1周あたりの格子の数（整数） */
function pfbm(x, y, fx, fy, seed, oct = 4) {
  let s = 0, a = 0.5;
  for (let i = 0; i < oct; i++) {
    s += a * pnoise(x * fx, y * fy, fx, fy, seed + i * 31);
    fx *= 2;
    fy *= 2;
    a *= 0.5;
  }
  return s;
}

const cache = new Map();

/** fiber・crack・pit・fine は強さ（1 が標準）。種類ごとに変えて、同じ設定なら使い回す */
export function barkTextures({ W = 256, H = 512, seed = 7, fiber: kF = 1, crack: kC = 1, pit: kP = 1, fine: kN = 1, bump = 3.2 } = {}) {
  const key = [W, H, seed, kF, kC, kP, kN, bump].join();
  if (cache.has(key)) return cache.get(key);
  const height = new Float32Array(W * H), tone = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = i / W, y = j / H;
      // 繊維：横に細かく・縦に長い筋
      const fiber = pfbm(x, y, 24, 3, seed, 4);
      const fine = pnoise(x * 96, y * 8, 96, 8, seed + 5);
      // ひび：ゆがめた線の近くを深く。ところどころで途切れる
      const wx = x + 0.04 * pfbm(x, y, 4, 6, seed + 11, 3);
      const line = Math.abs(pnoise(wx * 6, y * 1, 6, 1, seed + 17) + 0.25 * pnoise(wx * 12, y * 2, 12, 2, seed + 19));
      const gate = THREE.MathUtils.smoothstep(pfbm(x, y, 3, 2, seed + 23, 2), -0.1, 0.2);
      const crack = (1 - THREE.MathUtils.smoothstep(line, 0, 0.035)) * gate;
      // 小さな虫食いの穴
      const pit = THREE.MathUtils.smoothstep(pfbm(x, y, 12, 8, seed + 29, 2), 0.42, 0.5);
      const k = j * W + i;
      height[k] = 0.6 * kF * fiber + 0.2 * kN * fine - 0.9 * kC * crack - 0.4 * kP * pit;
      tone[k] = 0.84 + 0.3 * kF * fiber + 0.06 * kN * fine - 0.5 * kC * crack - 0.3 * kP * pit;
    }
  }
  const mk = (fill, srgb) => {
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(W, H);
    for (let k = 0; k < W * H; k++) fill(k, img.data, k * 4);
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const map = mk((k, d, o) => {
    const v = Math.round(THREE.MathUtils.clamp(tone[k], 0, 1) * 255);
    d[o] = v;
    d[o + 1] = Math.round(v * 0.97);
    d[o + 2] = Math.round(v * 0.93);
    d[o + 3] = 255;
  }, true);
  const S = bump; // 凹凸の強さ
  const at = (i, j) => height[mod(j, H) * W + mod(i, W)];
  const normalMap = mk((k, d, o) => {
    const i = k % W, j = (k - i) / W;
    const nx = -(at(i + 1, j) - at(i - 1, j)) * S, ny = -(at(i, j + 1) - at(i, j - 1)) * S;
    const l = Math.hypot(nx, ny, 1);
    d[o] = Math.round((nx / l * 0.5 + 0.5) * 255);
    d[o + 1] = Math.round((ny / l * 0.5 + 0.5) * 255);
    d[o + 2] = Math.round((1 / l * 0.5 + 0.5) * 255);
    d[o + 3] = 255;
  }, false);
  const out = { map, normalMap };
  cache.set(key, out);
  return out;
}
