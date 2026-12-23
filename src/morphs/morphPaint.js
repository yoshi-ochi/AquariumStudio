import * as THREE from 'three';

/**
 * 変色個体の塗り方の部品（計算だけ）。面 s を受け取り、新しい色（hex）を返す。null なら元の色のまま。
 *   s = { hex, h, s, l, q, x, y, z, kind, finT, seed }
 *   q … その種の中での明るさ（0 いちばん暗い模様 〜 1 いちばん明るい所）。模様をうっすら残すのに使う
 *   x … 頭 +0.5 〜 尾 −0.5、y … 背が +、kind … ひれの部位（finTag.js の FIN。0 は体）
 */
const A = new THREE.Color();
const B = new THREE.Color();

export const mix = (a, b, k) => A.set(a).lerp(B.set(b), Math.min(1, Math.max(0, k))).getHex();
const use = (paint, s) => (typeof paint === 'function' ? paint(s) : paint);

/** なめらかな3次元のむら（0〜1）。まだら・錦鯉柄に使う */
const hash = (x, y, z) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
export function blob(x, y, z, seed = 0) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = (t) => t * t * (3 - 2 * t);
  const [u, v, w] = [f(x - i), f(y - j), f(z - k)];
  const at = (a, b, c) => hash(i + a + seed, j + b, k + c);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(at(0, 0, 0), at(1, 0, 0), u), l(at(0, 1, 0), at(1, 1, 0), u), v), l(l(at(0, 0, 1), at(1, 0, 1), u), l(at(0, 1, 1), at(1, 1, 1), u), v), w);
}

/** 明るさ q を色の段階に置き換える。stops = [暗い所の色, …, 明るい所の色]（等間隔） */
export const ramp = (...stops) => (s) => {
  const t = Math.min(1, Math.max(0, s.q)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(t));
  return mix(stops[i], stops[i + 1], t - i);
};
/** 条件で塗り分ける */
export const when = (test, yes, no = null) => (s) => use(test(s) ? yes : no, s);
/** むらで塗り分ける。amount＝yes の割合の目安（0〜1）、scale＝まだらの細かさ */
export const patches = (amount, scale, yes, no = null, seed = 0) => (s) => {
  const n = blob(s.x * scale, s.y * scale * 1.2, s.z * scale, seed) * 0.8 + blob(s.x * scale * 2.3, s.y * scale * 2.3, s.z * scale * 2.3, seed + 9) * 0.2;
  return use(n < 0.22 + amount * 0.56 ? yes : no, s);
};
/** 境目の位置を少しでこぼこさせる（塗り分けの線がまっすぐに見えないように） */
export const jag = (s, k = 0.06, scale = 14) => (blob(s.x * scale, s.y * scale, s.z * scale, 3) - 0.5) * 2 * k;
/** 小さな斑点（面1枚ごと） */
export const specks = (amount, yes, no = null) => (s) => use(s.seed < amount ? yes : no, s);
/** 背から腹へのぼかし。y0 より下が belly、y1 より上が back */
export const shaded = (belly, back, y0 = -0.08, y1 = 0.06) => (s) => mix(use(belly, s) ?? s.hex, use(back, s) ?? s.hex, (s.y - y0) / (y1 - y0));
/** 元の色に混ぜる */
export const tint = (paint, k) => (s) => mix(s.hex, use(paint, s) ?? s.hex, k);
/** ひれだけ／体だけ別の塗り方 */
export const finBody = (fin, body) => (s) => use(s.kind ? fin : body, s);

// ---- 色の見分け（元の色） ----
export const isWhite = (s) => s.l > 0.72 && (s.s < 0.35 || s.l > 0.9);
export const isBlack = (s) => s.l < 0.2;
export const isWarm = (s) => (s.h < 0.17 || s.h > 0.94) && s.s > 0.35 && s.l > 0.2;
export const isYellow = (s) => s.h > 0.1 && s.h < 0.19 && s.s > 0.4 && s.l > 0.3;
export const isBlue = (s) => s.h > 0.48 && s.h < 0.76 && s.s > 0.2 && s.l > 0.12;

// ---- よく使う型 ----
/** アルビノ：黒・青が抜けて白〜淡い桃色。模様は淡い色でうっすら残る */
export const ALBINO = ramp(0xf3d9c4, 0xf8e8da, 0xfdf6f0);
/** アルビノ（黄・橙の色素は残る） */
export const ALBINO_WARM = when(isWarm, (s) => mix(s.hex, 0xffe0b0, 0.5), ALBINO);
/** 黄みのアルビノ（ナマズ・ポリプテルスなど） */
export const ALBINO_YELLOW = ramp(0xf0c878, 0xf6dfa6, 0xfdf3dc);
/** 白変：白い体、目は暗いまま。模様はごく薄い灰色 */
export const LEUCISTIC = ramp(0xd9dcdd, 0xeeefee, 0xfbfbf9);
/** プラチナ：青みのある銀白 */
export const PLATINUM = ramp(0xd6dfe6, 0xe9eff2, 0xfafcfd);
/** 黄変：明るい金色 */
export const XANTHIC = ramp(0xd9900f, 0xf0b51e, 0xffdc62);
/** 黒化：ほぼ黒 */
export const MELANISTIC = ramp(0x0e0f12, 0x191a1e, 0x2a2b30);
