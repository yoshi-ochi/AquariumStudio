import { PI, clamp, gain, hash, mixc, noise, sm } from './goldfishKit.js';

/**
 * 金魚の品種（第95弾）の色と模様。paint({ t, a, side, p }) → 体の色。t 0 吻端〜1 尾の付け根、a 0 背〜π 腹、p は座標。
 * 模様は3次元のむらから作るので左右で違う（実物の更紗・キャリコも左右はそろわない）。seed で個体の柄が決まる
 */
export const C = {
  red: 0xe2401a, orange: 0xf0701c, deep: 0xc42c14, white: 0xf6efe6, pearl: 0xfdf8f0, black: 0x1e1c22, ink: 0x2a2a34,
  asagi: 0x7f9bb0, slate: 0x5f7488, gold: 0xe8a838, lemon: 0xf0cf58, brown: 0x7e4a26, copper: 0xa8683a, sakura: 0xf08a78, skin: 0xe9b7a6,
};

const shade = (c, a, k = 0.16) => gain(c, 1 + k * 0.45 - k * (1 - Math.cos(a)) * 0.25 - k * 0.4 * sm(0, 0.35, a) * (1 - sm(0.35, 0.9, a)));
/** 境目が短くぼける2色のむら */
const cut = (n, at, w = 0.03) => sm(at - w, at + w, n);
const field = (p, seed, s = 5.2) => 0.68 * noise(p, s, seed) + 0.32 * noise(p, s * 2.3, seed + 4);

/** 単色（素赤・青文・茶金）。腹へ向かって belly にぼかす */
export const plain = (back, belly, from = 1.5, to = 2.7) => ({ a, p }) => shade(mixc(gain(back, 0.97 + 0.07 * noise(p, 14, 2)), belly, sm(from, to, a)), a);

/** 更紗：白地に赤。amount は赤の割合、high で背に寄せる */
export const sarasa = ({ red = C.red, white = C.white, amount = 0.5, high = 0.25, seed = 1, scale = 5.2, head = 0 }) => ({ t, a, p }) => {
  const n = field(p, seed, scale) + high * (0.55 - a / PI) + head * (1 - sm(0.2, 0.3, t));
  return shade(mixc(white, gain(red, 0.95 + 0.1 * noise(p, 16, seed)), cut(n, 1 - amount - 0.1)), a);
};

/** キャリコ・五花：浅葱の地に白い腹、赤の斑、墨の点。blue 青の強さ、ink 墨の量、red 赤の量 */
export const calico = ({ seed = 1, blue = 0.6, red = 0.4, ink = 0.3, base = C.white, asagi = C.asagi, rouge = C.orange, dots = 26 }) => ({ a, p, snout }) => {
  let c = mixc(base, asagi, blue * (1 - sm(1.4, 2.6, a)) * (0.55 + 0.6 * noise(p, 7, seed + 2)));
  c = mixc(c, rouge, cut(field(p, seed + 7, 5) + 0.1 * (1 - a / PI), 1 - red - 0.06));
  if (snout) return shade(c, a, 0.12);
  const spot = noise(p, dots, seed + 11) * 0.75 + 0.25 * noise(p, dots * 0.4, seed + 13);
  c = mixc(c, C.ink, cut(spot + 0.08 * (1 - sm(1, 2.4, a)), 0.98 - ink * 0.62, 0.02) * 0.94);
  return shade(c, a, 0.12);
};

/** 頭のてっぺんだけ赤（丹頂） */
export const cap = ({ red = C.red, white = C.pearl, t1 = 0.25, a1 = 1.02 }) => ({ t, a, p }) => shade(mixc(white, red, (1 - sm(t1 - 0.02, t1 + 0.01, t)) * (1 - sm(a1 - 0.08, a1 + 0.08, a)) * sm(0.03, 0.05, t)), a, 0.1);

/** 六鱗：体は白く、口とひれが赤い（口は lip、ひれは fin で赤くする）。cheek はえらぶたの赤（南京） */
export const rokurin = ({ red = C.red, white = C.pearl, cheek = 0 }) => ({ t, a }) => shade(mixc(white, red, cheek * (1 - sm(0.045, 0.06, Math.hypot(t - 0.205, (a - 1.55) * 0.09)))), a, 0.1);

/** 白黒（パンダ）・赤黒など2色の大きな塗り分け。黒は目のまわりと背・尾に寄る */
export const panda = ({ dark = C.black, light = C.pearl, seed = 1, amount = 0.5 }) => ({ t, a, p }) => {
  const n = field(p, seed, 4.4) + 0.34 * (1 - sm(0.17, 0.25, t)) + 0.16 * (0.5 - a / PI) + 0.1 * sm(0.8, 0.95, t);
  return shade(mixc(light, dark, cut(n, 1.06 - amount)), a, 0.12);
};

/** 銀青の地に金の更紗（穂竜） */
export const horyu = ({ seed = 1, amount = 0.44 }) => ({ a, p }) => shade(mixc(mixc(0x8397a6, 0xdfe6e8, sm(1.2, 2.5, a)), 0xe0a43c, cut(field(p, seed, 5), 1 - amount - 0.08)), a, 0.12);

/** 褪色の途中：フナ色の背から橙へ（津軽錦） */
export const fading = ({ seed = 1 }) => ({ t, a, p }) => {
  const n = field(p, seed, 4.5);
  const warm = mixc(C.orange, C.gold, sm(1.3, 2.5, a));
  return shade(mixc(warm, 0x6a5a34, clamp(cut(n + 0.3 * (0.42 - a / PI) + 0.1 * (0.3 - t), 0.55, 0.1)) * 0.88), a);
};

/** ひれの色：根元 a → 先 b。edge で先だけ別の色、ray で条の濃淡、blot で墨などの斑（{ color, amount, seed, scale, vs・ss 条を横切る向きと条に沿う向きの細かさ }） */
export const finTone = (root, tip, { from = 0.05, to = 0.8, edge = null, edgeAt = 0.84, blot = null, ray = 0.05 } = {}) => ({ v, s, i, side, p }) => {
  let c = mixc(root, tip, sm(from, to, s));
  if (blot) for (const q of Array.isArray(blot) ? blot : [blot]) c = mixc(c, q.color, cut(noise([v * (q.vs ?? 1.4) + p[0] * 0.3, s * (q.ss ?? 1.1), side * 0.7], q.scale ?? 4, (q.seed ?? 1) + side), 1 - q.amount, 0.04) * (q.k ?? 0.92));
  if (edge !== null) c = mixc(c, edge, sm(edgeAt - 0.06, edgeAt + 0.06, s));
  return gain(c, 1 + (hash(i, 5) - 0.5) * 2 * ray);
};
