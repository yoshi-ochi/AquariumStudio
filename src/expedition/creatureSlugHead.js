import { V, mix, loft, feeler, ceras, eyes, finish, rnd } from './creatureSlugLoft.js';
import { fold, sheetLine, sheetDot, shield } from './creatureSlugSheet.js';

/**
 * 頭楯類（第9弾、2026-12-23、参照なし型）：頭の前が平たい盾になり、体のわきの側足が背中へ立ち上がる種。全長1に正規化、+X が頭、y=0 が底。左は -Z。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   カラスキセワタ Philinopsis speciosa　　長卵形で平滑、頭楯は体長の約半分の長い三角で前は切り落とした形／外套の後ろは左右に張り出し、波打つ鶏冠／足は両わきへ反り上がる／明褐〜黒褐に白斑、ふちは黒〜黄
 *   コナユキツバメガイ Chelidonura amoena　頭楯は点状の褐灰で前は黄・ほかのふちは白／側足は点状の灰で白いふち／後ろの翼は鮮黄、左は右のほぼ2倍
 *   ニシキツバメガイ C. hirundinina　　　　黒地に白・黄（橙）・青緑の細い線と斑点／頭は前が直線で両わきが耳状／後ろに1対の尾
 *   キイロウミコチョウ Siphopteron flavum　クロム黄に微細な白点／側足は大きく放物線状、前半が最大で前へ傾く／背の隆起は大きな卵形、右後ろの角に小さなこぶ／頭楯の後ろのふち・背の正中・こぶは黒
 *   マダラウミコチョウ Sagaminopteron multimaculatum　緑褐の地に白・橙・カナリア黄の斑／側足は細長く内臓の塊より後ろまで／えら4葉、むちの突起なし／足は半透明の白に橙のふち
 * 推定：体の幅と高さ、斑の数。カラスキセワタの地色は、記載の変異のうち和名の由来の黒褐色を選んだ
 */
export const dots = (B, n, t, v, r, hexOf, seed, lift = 0.003) => { for (let i = 0; i < n; i++) B.blob(t[0] + (t[1] - t[0]) * rnd(i, seed), v * (rnd(i, seed + 1) * 2 - 1), r * (0.7 + 0.6 * rnd(i, seed + 2)), hexOf(i), { sides: 6, jag: 0.3, seed: i + seed, lift }); };

const MAKE = {
  karasukisewata(out) {
    const [G, Y] = [0x33241c, 0xf0b828];
    const B = loft(out, { w: [[0, 0.1], [0.06, 0.125], [0.35, 0.14], [0.6, 0.15], [0.85, 0.12], [1, 0.07]], h: [[0, 0.07], [0.06, 0.115], [0.35, 0.16], [0.6, 0.165], [0.85, 0.12], [1, 0.06]], n: 18, foot: 1.05, nose: 0.12, sole: 0x5a4438, paint: (q) => mix(G, 0x281a14, q.r) });
    shield(out, B, { t: [0.01, 0.5], n: 9, half: (u) => 0.72 * (1 - 0.55 * u ** 1.5) - 0.24 * u ** 6, lift: (u) => 0.014 + 0.02 * u ** 3, hex: (k, u, s, h) => (k === 3 ? 0x17100c : k === 2 ? Y : mix(0x3e2c22, G, rnd(k + Math.floor(u * 30), s + h * 4))) });
    shield(out, B, { t: [0.52, 0.97], n: 8, half: (u) => 0.55 + 0.16 * Math.sin(u * 3), lift: () => 0.013, hex: (k, u, s, h) => (k === 3 ? 0x17100c : k === 2 ? Y : mix(0x3e2c22, G, rnd(k + Math.floor(u * 30), s + h * 4 + 1))) });
    const at = fold(out, B, { t: [0.12, 0.95], v: 0.84, n: 16, fs: [0, 0.45, 0.84, 0.93, 1], reach: (u) => 0.165 * Math.sin(Math.PI * (0.08 + 0.86 * u)) ** 0.55, th: [0.8, -0.5], wave: (u, s) => 0.01 * Math.sin(u * 12 + s), hex: (k, u, s, h) => (k === 3 ? Y : k === 2 ? 0x17100c : mix(0x3a2a20, G, rnd(k + Math.floor(u * 30), s + h * 4))) });
    // 外套の後ろ：左右に張り出し、波打つ
    for (const s of [-1, 1]) {
      const row = (f) => Array.from({ length: 9 }, (_, i) => { const a = -0.25 + 1.75 * (i / 8); return V(-0.425 - Math.cos(a) * 0.075 * f, 0.105 + 0.03 * f * Math.sin(i * 1.9) + 0.02 * f, s * (0.05 + (0.055 + 0.07 * f) * Math.max(0, Math.sin(a + 0.25)))); });
      const rs = [0, 0.55, 0.88, 1].map(row);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const hex = [mix(G, 0x44322a, rnd(i, k)), 0x17100c, Y][k]; out.push([rs[k][i], rs[k + 1][i], rs[k][i + 1], hex], [rs[k + 1][i], rs[k + 1][i + 1], rs[k][i + 1], hex]); }
    }
    for (let i = 0; i < 44; i++) { const [t, v] = [0.04 + 0.9 * rnd(i, 71), 0.4 * (rnd(i, 72) * 2 - 1)]; B.blob(t, v * (t > 0.42 && t < 0.56 ? 0.5 : 1), 0.0045 + 0.008 * rnd(i, 73) ** 2, i % 4 ? 0xf6f0e2 : 0xf0d070, { sides: 6, jag: 0.35, seed: i, lift: t < 0.5 ? 0.02 + 0.02 * (t * 2) ** 3 : 0.019 }); }
    at.forEach((f, k) => { for (let i = 0; i < 22; i++) sheetDot(out, f, 0.06 + 0.88 * rnd(i, k + 74), 0.12 + 0.6 * rnd(i, k + 76), 0.004 + 0.005 * rnd(i, 78), i % 5 === 0 ? 0x3c7cd8 : 0xf6f0e2); });
  },
  konayukitsubame(out) {
    const [G, W, Y] = [0xb0a698, 0xfaf8f0, 0xf6cc20];
    const B = loft(out, { x1: -0.26, w: [[0, 0.075], [0.06, 0.092], [0.3, 0.078], [0.6, 0.09], [1, 0.05]], h: [[0, 0.05], [0.06, 0.085], [0.3, 0.11], [0.6, 0.115], [1, 0.055]], n: 15, foot: 1.05, nose: 0.12, sole: 0xe0dcd0, paint: (q) => mix(G, 0xc4bcae, q.r) });
    shield(out, B, { t: [0.0, 0.42], n: 8, half: (u) => 0.92 - 0.42 * Math.sin(u * 2.2) + 0.1 * u, lift: () => 0.012, hex: (k, u, s, h) => (u < 0.1 ? Y : k >= 2 ? W : mix(G, 0x9c9284, rnd(k + Math.floor(u * 30), s + h * 4))) });
    const at = fold(out, B, { t: [0.36, 0.96], v: 0.82, n: 13, fs: [0, 0.4, 0.88, 1], reach: (u) => 0.135 * Math.sin(Math.PI * (0.1 + 0.8 * u)) ** 0.6, th: [0.55, -0.85], hex: (k, u, s, h) => (k === 2 ? W : mix(G, 0xa09688, rnd(k + Math.floor(u * 30), s + h * 4))) });
    dots(B, 70, [0.04, 0.4], 0.62, 0.0042, (i) => (i % 3 ? 0x5c5048 : W), 81, 0.0145);
    dots(B, 30, [0.44, 0.95], 0.4, 0.0042, (i) => (i % 3 ? 0x5c5048 : W), 88);
    at.forEach((f, k) => { for (let i = 0; i < 40; i++) sheetDot(out, f, 0.05 + 0.9 * rnd(i, k + 84), 0.08 + 0.74 * rnd(i, k + 86), 0.004, i % 3 ? 0x5c5048 : W, { sides: 4 }); });
    tails(out, B, [0.24, 0.125], 0.034, [[0, G], [0.16, Y], [0.9, mix(Y, 0xffffff, 0.3)]]);
    for (const s of [-1, 1]) feeler(out, [V(0.485, 0.03, s * 0.055), V(0.5, 0.034, s * 0.085), V(0.485, 0.036, s * 0.105)], 0.016, 0.01, [[0, W], [0.5, Y]], { sides: 5 });
    eyes(B, 0.05, 0.3, 0.005);
  },
  nishikitsubame(out) {
    const [K, W, O, T] = [0x14141a, 0xf8f8f4, 0xf4a020, 0x28b4b0];
    const B = loft(out, { x1: -0.24, w: [[0, 0.085], [0.06, 0.09], [0.3, 0.07], [0.6, 0.082], [1, 0.045]], h: [[0, 0.05], [0.06, 0.085], [0.3, 0.105], [0.6, 0.11], [1, 0.05]], n: 15, foot: 1.05, nose: 0.06, sole: 0x30343c, paint: (q) => mix(K, 0x20222a, q.r) });
    shield(out, B, { t: [0.0, 0.44], n: 8, half: (u) => 0.95 - 0.5 * Math.sin(u * 2.1) + 0.08 * u, lift: () => 0.011, hex: (k, u, s, h) => mix(K, 0x23252e, rnd(k + Math.floor(u * 30), s + h * 4)) });
    const at = fold(out, B, { t: [0.38, 0.96], v: 0.82, n: 13, fs: [0, 0.4, 0.9, 1], reach: (u) => 0.13 * Math.sin(Math.PI * (0.1 + 0.8 * u)) ** 0.6, th: [0.55, -0.85], hex: (k, u, s, h) => (k === 2 ? T : mix(K, 0x23252e, rnd(k + Math.floor(u * 30), s + h * 4))) });
    // 頭：前のふちの青緑、T字の白い線、わきの橙の線
    const L = { sub: 4, lift: 0.0145 };
    B.streak([[0.03, -0.82, 0.003], [0.022, 0, 0.0045], [0.03, 0.82, 0.003]], T, L);
    B.streak([[0.075, -0.6, 0.002], [0.062, 0, 0.005], [0.075, 0.6, 0.002]], W, L);
    B.streak([[0.07, 0, 0.0045], [0.24, 0.02, 0.0036], [0.41, 0, 0.0016]], W, L);
    for (const s of [-1, 1]) {
      B.streak([[0.11, s * 0.52, 0.0012], [0.22, s * 0.34, 0.004], [0.4, s * 0.3, 0.0012]], O, L);
      B.streak([[0.12, s * 0.22, 0.0008], [0.24, s * 0.18, 0.0024], [0.38, s * 0.14, 0.0008]], T, L);
      feeler(out, [V(0.475, 0.03, s * 0.062), V(0.485, 0.036, s * 0.1), V(0.455, 0.04, s * 0.128)], 0.021, 0.011, [[0, K], [0.45, T], [0.7, K]], { sides: 5 }); // 耳のような張り出し
    }
    for (const [v, hex, a, b] of [[0, W, 0.47, 0.9], [0.3, O, 0.5, 0.86], [-0.3, O, 0.48, 0.84]]) B.streak([[a, v, 0.0015], [(a + b) / 2, v * 1.1, 0.0042], [b, v, 0.0012]], hex, { sub: 4, lift: 0.004 });
    at.forEach((f) => {
      sheetLine(out, f, [[0.04, 0.3, 0.001], [0.25, 0.42, 0.0042], [0.55, 0.4, 0.0036], [0.9, 0.3, 0.001]], O);
      sheetLine(out, f, [[0.08, 0.66, 0.001], [0.35, 0.7, 0.0036], [0.7, 0.68, 0.003], [0.92, 0.6, 0.001]], W);
      for (let i = 0; i < 9; i++) sheetDot(out, f, 0.08 + 0.1 * i, i % 2 ? 0.55 : 0.18, 0.0048, i % 3 ? T : W);
    });
    tails(out, B, [0.25, 0.17], 0.026, [[0, K], [0.4, T], [0.55, K], [0.86, W]]);
    eyes(B, 0.05, 0.3, 0.005, 0xf8f8f4);
  },
  kiiroumikocho(out) {
    const [Y, K] = [0xfcc814, 0x1a1712];
    const body = (q) => mix(Y, 0xf4b80c, q.r);
    const B = wing(out, { w: [[0, 0.075], [0.08, 0.1], [0.26, 0.095], [0.5, 0.165], [0.75, 0.145], [1, 0.03]], h: [[0, 0.09], [0.08, 0.15], [0.26, 0.17], [0.5, 0.3], [0.75, 0.255], [1, 0.03]], paint: body, sole: 0xfadc6c });
    shield(out, B, { t: [0.01, 0.27], n: 6, half: (u) => 0.72 - 0.4 * u, lift: (u) => 0.012 + 0.04 * u ** 2, hex: (k, u, s, h) => (u > 0.84 || (k === 3 && u > 0.5) ? K : mix(Y, 0xf8d440, rnd(k + Math.floor(u * 30), s + h))) });
    siphon(out, B, 0.255, 0.11, [[0, Y], [0.45, K]]);
    B.streak([[0.33, 0, 0.004], [0.5, 0, 0.0085], [0.72, 0, 0.007], [0.88, 0, 0.002]], K, { sub: 4, lift: 0.005 });
    const p = B.P(0.8, 0.34);
    ceras(out, p, V(-0.75, 0.6, 0.4), 0.066, 0.027, [[0, 0.7, Y], [0.3, 0.7, K], [0.65, 1, K], [1, 0, K]], { sides: 6 }); // 右後ろの角のこぶ
    const at = fold(out, B, { t: [0.2, 0.86], v: 0.76, n: 14, fs: [0, 0.35, 0.72, 1], reach: (u) => 0.4 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.88 * u ** 0.8)) ** 0.75, th: [1.15, 0.05], back: -0.22, wave: (u, s) => 0.016 * Math.sin(u * 13 + s), hex: (k, u, s, h) => mix(k === 2 ? 0xfcd83c : Y, 0xf0b008, rnd(k + Math.floor(u * 30), s + h * 4) * 0.7) });
    dots(B, 46, [0.04, 0.95], 0.8, 0.0042, () => 0xfffce8, 91);
    at.forEach((f, k) => { for (let i = 0; i < 30; i++) sheetDot(out, f, 0.06 + 0.88 * rnd(i, k + 94), 0.1 + 0.84 * rnd(i, k + 96), 0.0042, 0xfffce8, { sides: 4 }); });
    eyes(B, 0.12, 0.5, 0.006);
  },
  madarakocho(out) {
    const [G, W, O, Y] = [0x67683a, 0xf8f6ec, 0xf08424, 0xf8e03c];
    const B = wing(out, { w: [[0, 0.075], [0.08, 0.1], [0.26, 0.088], [0.48, 0.15], [0.7, 0.13], [1, 0.02]], h: [[0, 0.085], [0.08, 0.14], [0.26, 0.16], [0.48, 0.27], [0.7, 0.215], [1, 0.02]], paint: (q) => (q.last ? mix(W, 0xeef0e4, q.r) : mix(G, 0x55582e, q.r)), sole: 0xf0ece0 });
    for (const s of [-1, 1]) B.streak([[0.03, s * 0.96, 0.003], [0.3, s * 0.97, 0.0045], [0.7, s * 0.97, 0.0045], [0.97, s * 0.95, 0.002]], O, { sub: 4, lift: 0.004 }); // 足の橙のふち
    shield(out, B, { t: [0.01, 0.27], n: 6, half: (u) => 0.8 - 0.52 * u, lift: (u) => 0.012 + 0.036 * u ** 2, hex: (k, u, s, h) => (u < 0.18 ? O : k === 0 && u < 0.72 ? Y : mix(G, 0x767848, rnd(k + Math.floor(u * 30), s + h))) });
    siphon(out, B, 0.255, 0.13, [[0, G], [0.5, W], [0.75, O]]);
    out.push([V(B.X(0.255) + 0.03, 0.2, 0.004), V(B.X(0.255) + 0.03, 0.2, -0.004), V(B.X(0.255) + 0.012, 0.31, 0), W]); // 水管の前の縦の隆起
    const at = fold(out, B, { t: [0.24, 0.97], v: 0.76, n: 15, fs: [0, 0.35, 0.7, 0.93, 1], reach: (u) => 0.3 * Math.sin(Math.PI * Math.min(1, 0.08 + 0.87 * u)) ** 0.6, th: [1.05, -0.05], back: 0.42, wave: (u, s) => 0.014 * Math.sin(u * 14 + s), hex: (k, u, s, h) => (k === 3 ? (Math.floor(u * 15) % 2 ? O : W) : mix(G, 0x55582e, rnd(k + Math.floor(u * 30), s + h * 4))) });
    at.forEach((f, k) => { for (let i = 0; i < 34; i++) sheetDot(out, f, 0.05 + 0.9 * ((i * 0.618 + k * 0.3) % 1), 0.12 + 0.72 * rnd(i, k + 98), 0.0075 + 0.005 * rnd(i, 99), i % 7 === 0 ? W : i % 7 === 3 ? O : Y); });
    dots(B, 26, [0.3, 0.94], 0.6, 0.0125, (i) => [Y, W, O][i % 3], 101);
    for (let i = 0; i < 4; i++) { const o = B.P(0.46 + 0.075 * i, 0.72); for (const e of [-1, 1]) out.push([o.clone(), o.clone().add(V(e * 0.02, 0.028, 0.05)), o.clone().add(V(0, 0.045, 0.085)), e > 0 ? 0xf4e8d0 : 0xe8d8b8]); } // えら4葉（右）
    eyes(B, 0.12, 0.5, 0.006);
  },
};

/** ウミコチョウ類の体（背の隆起がふくらむ、丸みのある断面） */
export function wing(out, S) {
  return loft(out, { n: 17, foot: 1.1, sec: [[0, 1], [0.45, 0.94], [0.8, 0.74], [1, 0.45], [0.9, 0.18]], nose: 0.35, ...S });
}
/** 頭楯の後ろに立つ短い水管 */
export function siphon(out, B, t, len, cols) {
  const o = V(B.X(t), B.H(t) + 0.01, 0);
  feeler(out, [o, o.clone().add(V(-0.012, len * 0.5, 0)), o.clone().add(V(-0.035, len, 0))], 0.036, 0.022, cols, { sides: 7 });
}
/** 後ろへ伸びる1対の平たい尾。len = [左, 右] */
export function tails(out, B, [left, right], r, cols) {
  for (const [s, l] of [[-1, left], [1, right]]) {
    const o = B.P(0.95, s * 0.5).add(V(0.02, -0.012, 0));
    feeler(out, [o, o.clone().add(V(-l * 0.5, -0.006, s * 0.018)), o.clone().add(V(-l, -0.012, s * 0.008))], r, r * 0.42, cols, { sides: 6, m: 3, fat: (u) => 0.85 + 0.4 * Math.sin(u * 3) });
  }
}
/** 頭楯類（id → 形） */
export const HEAD = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
