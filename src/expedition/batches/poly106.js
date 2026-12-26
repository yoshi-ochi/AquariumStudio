import { frond } from '../creatureSlugMantleJorunna.js';
import { horns } from '../creatureSlugTambja.js';
import { V, mixHex, rnd, loft, feeler, finish } from './kit106.js';

/**
 * 第106弾：フジタウミウシ・リュウグウウミウシの仲間3種。外套のふちが張り出さない、背の丸い体。全長1、+X が頭、y=0 が底。
 *   ニシキリュウグウ：細長いナメクジ形。濃い橙赤に淡黄の小斑、触角の先寄りとえらの先が紫、葉のような口触手、えら5葉
 *   コソデ：半透明の淡黄白、黒と橙の斑、頭の前に黒く長い指状の突起6本、えらは7枚で先が黒い
 *   トウモン：背の中央が盛り上がる太い体、褐〜緑の縦縞と赤い盛り上がった斑、触角の間に白い十字、えら4本
 */
/** えら：[前後, 左右, 長さ] の向きへ羽のような葉を立てる。tip があれば、先に別の色の粒を付ける */
function gills(out, B, t, list, w, cols, { lift = 1, fs, r = [0.012, 0.018] } = {}) {
  const c = B.P(t, 0).add(V(0, -0.01, 0));
  for (const [fx, fz, l] of list) frond(out, c.clone().add(V(fx * r[0], -0.004 * Math.abs(fz), fz * r[1])), V(fx, lift, fz), l, w, cols, fs);
}
/** 葉のような平たい口触手 */
function lobe(out, B, len, wide, [a, b]) {
  for (const s of [-1, 1]) {
    const o = V(0.478, B.H(0.03) * 0.42, s * B.W(0.04) * 0.7);
    const d = V(0.62, -0.12, s * 0.78).normalize();
    const e = V(-d.z, 0, d.x).multiplyScalar(wide);
    const p = (u, k, y = 0) => o.clone().addScaledVector(d, len * u).addScaledVector(e, k).add(V(0, y, 0));
    const [m, tip] = [p(0.5, 0, 0.011), p(1, 0, -0.006)];
    const [l, r] = [p(0.55, 1, -0.004), p(0.55, -1, -0.004)];
    const [l0, r0] = [p(0, 0.55), p(0, -0.55)];
    const top = p(0, 0, 0.014);
    const under = p(0.5, 0, -0.01);
    out.push([l0, l, top, a], [l, m, top, a], [top, m, r, a], [top, r, r0, a], [l, tip, m, b], [m, tip, r, b], [l0, l, under, a], [l, tip, under, b], [under, tip, r, b], [r0, r, under, a]);
  }
}

export function nishikiryugu() {
  const out = [];
  const [O, P] = [0xe8541a, 0x6c34a8];
  const B = loft(out, {
    w: [[0, 0.04], [0.05, 0.062], [0.14, 0.064], [0.4, 0.078], [0.62, 0.064], [0.82, 0.032], [1, 0.003]],
    h: [[0, 0.05], [0.05, 0.085], [0.14, 0.098], [0.4, 0.13], [0.6, 0.112], [0.82, 0.052], [1, 0.006]],
    n: 19, foot: 1.12, sole: 0xf08a50, paint: (q) => (q.last ? mixHex(0xf07838, 0xe8682c, q.r) : mixHex(O, 0xd84814, q.r)),
  });
  // 乳白〜淡黄の小斑：背とわきに散る（大小）
  for (let i = 0; i < 70; i++) { // 14列×5行を、大きくずらして並べる
    const t = 0.05 + 0.065 * (Math.floor(i / 5) + 0.5 * (i % 2) + 0.8 * (rnd(i, 2) - 0.5));
    const v = 0.36 * ((i % 5) - 2) + 0.26 * (rnd(i, 3) - 0.5);
    if (Math.hypot((t - 0.44) * 1.3, v * 0.08) < 0.035) continue;
    B.blob(t, v, (0.0052 + 0.0048 * rnd(i, 4) ** 1.6) * (t > 0.8 ? 0.75 : 1), i % 4 ? 0xfaf0cc : 0xfcf8ec, { sides: 6, jag: 0.16, sx: 1.25, seed: i, lift: 0.003 });
  }
  horns(B, out, 0.115, 0.42, 0.125, 0.0185, [O, 0xe04a14, 0xf48850, P], { n: 7, out: 0.32, stem: 0.24 });
  for (const s of [-1, 1]) { // 触角の先寄りの紫の斑
    const d = V(0.2, 1, s * 0.32).normalize();
    const c = B.P(0.115, s * 0.42).add(V(0, -0.006, 0)).addScaledVector(d, 0.108);
    feeler(out, [c, c.clone().addScaledVector(d, 0.012), c.clone().addScaledVector(d, 0.02)], 0.0125, 0.0085, [[0, P]], { sides: 5, m: 1 });
  }
  const G = [[0.85, 0, 0.13], [0.25, 0.8, 0.135], [0.25, -0.8, 0.135], [-0.55, 0.55, 0.12], [-0.55, -0.55, 0.12]];
  gills(out, B, 0.44, G, 0.036, [O, 0xf08a4c, 0xe8641c], { fs: [0.14, 0.34, 0.54, 0.72] });
  gills(out, B, 0.44, G.map(([a, b, l]) => [a, b, l * 1.05]), 0.031, [O, 0x8a50c4, P], { fs: [0.7, 0.86, 1] });
  lobe(out, B, 0.055, 0.02, [0xe8602a, 0xf08a50]);
  return finish(out);
}

export function kosodeumiushi() {
  const out = [];
  const [W, K, OR] = [0xf6f0d2, 0x1c1a1c, 0xf09a24];
  const B = loft(out, {
    x0: 0.44, w: [[0, 0.05], [0.05, 0.07], [0.15, 0.066], [0.4, 0.082], [0.62, 0.066], [0.82, 0.03], [1, 0.003]],
    h: [[0, 0.045], [0.05, 0.085], [0.15, 0.108], [0.4, 0.14], [0.62, 0.112], [0.82, 0.05], [1, 0.006]],
    n: 17, foot: 1.12, sole: 0xf8f4e0, paint: (q) => (q.last ? mixHex(0xfaf6e2, 0xf2ecd0, q.r) : q.k < 3 && q.t > 0.24 && q.t < 0.66 ? mixHex(0xecdfae, 0xf2e8c0, q.r) : mixHex(W, 0xeee6c2, q.r)), // 中ほどは内臓がうっすら透ける
  });
  // 黒い斑と橙の斑：縦に少し長く、入りまじって散る
  for (let i = 0; i < 65; i++) {
    const col = i % 5; // 5本の列に大きくずらして並べる
    const t = 0.06 + 0.86 * ((Math.floor(i / 5) + 0.5 * (col % 2) + 1.1 * (rnd(i, 1) - 0.5) + 0.3) / 12.6);
    const v = 0.36 * (col - 2) + 0.3 * (rnd(i, 2) - 0.5);
    if (Math.hypot(t - 0.5, v * 0.12) < 0.05 || t > 0.94) continue;
    const o = (i * 2 + Math.floor(i / 5)) % 3 === 0;
    B.blob(t, v * (t > 0.75 ? 0.8 : 1), (o ? 0.0098 : 0.0086) * (0.6 + 0.8 * rnd(i, 4)) * (t > 0.75 ? 0.75 : 1), o ? OR : K, { sides: 7, jag: 0.22, sx: 1.5, seed: i, lift: 0.003 });
  }
  // 頭の幕（半円）と、黒く長い指のような突起6本
  const m = Array.from({ length: 9 }, (_, i) => { const a = -1.5 + (3 * i) / 8; return V(0.425 + 0.055 * Math.cos(a), 0.036, 0.07 * Math.sin(a)); });
  for (let i = 0; i < 8; i++) { const c = V(0.42, 0.062, 0); out.push([m[i], m[i + 1], c, mixHex(W, 0xeae0b8, rnd(i, 7))], [m[i], m[i + 1], V(0.42, 0.018, 0), 0xf2ecd0]); }
  for (let i = 0; i < 6; i++) {
    const a = -1.25 + (2.5 * i) / 5;
    const o = V(0.42 + 0.05 * Math.cos(a), 0.036, 0.062 * Math.sin(a));
    const d = V(Math.cos(a), 0, Math.sin(a));
    const l = 0.105 + 0.014 * Math.cos(a * 2);
    const p = (u) => o.clone().addScaledVector(d, l * u).add(V(0, l * (0.42 * u - 0.12 * u * u), 0));
    feeler(out, [p(0), p(0.5), p(1)], 0.0105, 0.0062, [[0, W], [0.12, 0x2a2628], [0.5, K]], { sides: 5 });
  }
  horns(B, out, 0.1, 0.4, 0.15, 0.0175, [0x3a3436, K, 0x4a4446, 0x101012], { n: 7, out: 0.28 });
  // えら：単純な羽が7枚、先だけ黒い
  const G = Array.from({ length: 7 }, (_, i) => { const a = ((i + 0.5) / 7 - 0.5) * 5; return [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.105 - 0.012 * Math.abs(Math.sin(a / 2))]; });
  gills(out, B, 0.5, G, 0.019, [0xf2e8bc, 0xfaf6de, 0xf0e4b4], { fs: [0.12, 0.42, 0.78], r: [0.02, 0.02] });
  const c = B.P(0.5, 0).add(V(0, -0.01, 0));
  for (const [fx, fz, l] of G) { const d = V(fx, 1, fz).normalize(); const o = c.clone().add(V(fx * 0.02, -0.004 * Math.abs(fz), fz * 0.02)).addScaledVector(d, l * 0.78).add(V(-0.12 * l * 0.6, 0, 0)); feeler(out, [o, o.clone().addScaledVector(d, l * 0.14), o.clone().addScaledVector(d, l * 0.26)], 0.0105, 0.008, [[0, K]], { sides: 4, m: 1 }); }
  for (const s of [-1, 1]) feeler(out, [V(0.4, 0.013, s * 0.06), V(0.404, 0.011, s * 0.082), V(0.392, 0.009, s * 0.097)], 0.011, 0.007, [[0, W]], { sides: 4, m: 1 }); // 角張った足の前の角
  return finish(out);
}

export function toumonryugu() {
  const out = [];
  const [R, G, C, OR] = [0x5a2c20, 0x2c4a2c, 0xf8f4e2, 0xf0781c];
  const B = loft(out, {
    w: [[0, 0.055], [0.05, 0.082], [0.14, 0.082], [0.38, 0.112], [0.58, 0.096], [0.78, 0.044], [1, 0.004]],
    h: [[0, 0.06], [0.05, 0.11], [0.14, 0.132], [0.4, 0.215], [0.56, 0.19], [0.78, 0.072], [1, 0.007]],
    n: 20, foot: 1.16, sole: 0x8a5a40, paint: (q) => (q.last ? mixHex(0x7a4630, 0x6c3c28, q.r) : mixHex(R, 0x4a241c, q.r)),
  });
  // 緑と黄褐の縦縞（太さと切れめが左右で違う）
  const L = [[0.2, 0.22, 0.42, 0x3e6a36], [-0.22, 0.2, 0.4, 0x3e6a36], [0.2, 0.62, 0.95, 0x3e6a36], [-0.2, 0.6, 0.93, 0x3e6a36], [0.46, 0.07, 0.9, G], [-0.46, 0.08, 0.86, G], [0.68, 0.1, 0.8, 0x8a6a34], [-0.68, 0.06, 0.78, 0x8a6a34], [0.86, 0.05, 0.92, G], [-0.86, 0.07, 0.9, G]];
  L.forEach(([v, a, b, hex], i) => {
    const n = 5;
    B.streak(Array.from({ length: n + 1 }, (_, j) => { const t = a + ((b - a) * j) / n; return [t, v + 0.035 * Math.sin(j * 2.1 + i), j % n ? 0.0052 + 0.0042 * rnd(j, i) : 0.001]; }), hex, { sub: 3, lift: 0.003 });
  });
  // 赤い盛り上がった斑
  for (let i = 0; i < 24; i++) {
    const t = 0.2 + 0.7 * ((i * 0.618) % 1);
    const v = [0.33, -0.34, 0.57, -0.57, 0.03][i % 5] + 0.05 * (rnd(i, 3) - 0.5);
    if (Math.abs(t - 0.45) < 0.05 && Math.abs(v) < 0.4) continue;
    B.blob(t, v, (0.0092 + 0.004 * rnd(i, 5)) * (t > 0.75 ? 0.7 : 1), 0xc8341c, { sides: 6, jag: 0.12, raise: 0.0075, seed: i, sx: 1.2, lift: 0.003 });
  }
  // 触角の間の白い十字
  B.streak([[0.03, 0, 0.013], [0.07, 0, 0.0115], [0.105, 0, 0.0105], [0.15, 0, 0.0115], [0.2, 0, 0.0135], [0.215, 0, 0.007]], C, { sub: 2, lift: 0.0055 });
  B.streak([[0.09, -0.36, 0.007], [0.095, -0.3, 0.0125], [0.1, -0.15, 0.0105], [0.1, 0, 0.01], [0.1, 0.15, 0.0105], [0.095, 0.3, 0.0125], [0.09, 0.36, 0.007]], C, { sub: 2, lift: 0.006 });
  // 触角：橙のさやから、赤褐の触角が立つ
  horns(B, out, 0.135, 0.42, 0.13, 0.0215, [0x7a3a24, 0x6a2c1c, 0xa8583a, 0x4c1e14], { n: 7, out: 0.36 });
  for (const s of [-1, 1]) {
    const d = V(0.2, 1, s * 0.36).normalize();
    const o = B.P(0.135, s * 0.42).add(V(0, -0.008, 0));
    feeler(out, [o, o.clone().addScaledVector(d, 0.018), o.clone().addScaledVector(d, 0.036), o.clone().addScaledVector(d, 0.03)], 0.02, 0.022, [[0, OR], [0.5, 0xf8943c]], { sides: 7, m: 1, fat: (u) => (u > 0.7 ? 1.05 : 0.95) });
  }
  gills(out, B, 0.45, [[0.72, 0.42, 0.155], [0.72, -0.42, 0.155], [-0.2, 0.85, 0.14], [-0.2, -0.85, 0.14]], 0.046, [0x8a3a22, 0x9c4c30, 0x6c2a1a], { lift: 0.95 });
  lobe(out, B, 0.058, 0.02, [OR, 0xf8943c]);
  return finish(out);
}
