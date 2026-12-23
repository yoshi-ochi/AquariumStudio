import { mix, smooth, TAU, V, Faces, hash3, bellOf, stripe, thread, hang, polar, bell, flaps, bump, limb, tufts, column, done, WHITE, GOLD } from './kit91.js';

/**
 * 根口クラゲのうち、傘の中央が高まり、まわりが堀のようにくぼむ3種（参照なし型）。傘の直径を1、+Y が上。
 *
 * | 種 | 形 | 色 |
 * |---|---|---|
 * | コティロリーザ | ◎なめらかな中央の高まりと溝の輪、縁弁は細長い長方形、口腕は付け根で分かれて何度も枝分かれ、先が円盤の短いこん棒形の付属器が多数と、より大きな付属器（Wikipedia）。推 縁弁96・付属器114 | ◎黄橙の中央、紫のボタン（種のデータ） |
 * | エビクラゲ | △幅10〜20cm、中央の高まりを50以上の固くとがった突起が覆う、広い環状の溝、縁弁は1区画6〜8、口のひだのあいだに短い付属器が多数（SeaLifeBase） | 推 淡い褐色の地に褐色の点と放射の筋 |
 * | イボクラゲ | △高まりに大きないぼ約30（資料により10〜50）、縁弁80〜90、100本を超える長く先細りの糸、口腕は太く下半分が枝分かれ（SeaLifeBase・Naturalis） | ◎青紫（Wikipedia）。推 口腕は褐色 |
 */
/** 短く枝分かれした口腕8本。付け根は太く、外へ開いた先が2つに分かれる */
function bushArms(f, { r0, y0, out, L, w, hex, tuft, count, tr = 0.028, th = 0.018 }) {
  for (let k = 0; k < 8; k++) for (const e of [-1, 0, 1]) {
    const a = ((k + 0.5) / 8) * TAU;
    const side = e * 0.24;
    const len = L * (e ? 0.8 + 0.3 * hash3(k, e, 2) : 1);
    const P = (t) => polar(a + side * smooth(0.15, 0.9, t) + 0.05 * Math.sin(k * 2.3 + t * 3), r0 + (out + (e ? 0.02 : -0.05)) * t ** 0.8, y0 - len * t ** (e ? 1.3 : 1.05));
    const W = (t) => w * (e ? 0.8 : 1) * (0.7 + 0.5 * Math.sin(0.3 + t * 2.3)) * (1 - 0.35 * t);
    limb(f, P, { n: 4, sides: 5, ref: V(0, 1, 0), w: W, shape: (g, t, i, j) => 0.78 + 0.42 * hash3(i, j + 3, k * 3 + e), hex: (t, i, j) => hex(t, i, j, k) });
    tufts(f, P, { count, w: W, r: tr, h: th, seed: k * 3 + e + 2, from: 0.15, hex: (t, i, m) => tuft(i, m, k * 3 + e) });
  }
}

/** 先が円盤のボタン形の付属器 */
function button(f, o, L, { r, i, lean, stem, face, rim }) {
  const P = hang(o, L, { lean, sway: 0.01, freq: 4, ph: i, pull: -0.35 });
  thread(f, P, { n: 2, w: () => r * 0.3, ph: i, twist: 1.5, hex: () => stem });
  const e = P(1);
  const d = e.clone().sub(P(0.8)).normalize();
  const u = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
  const v = d.clone().cross(u);
  const q = [0, 1, 2, 3, 4].map((m) => e.clone().addScaledVector(u, Math.cos((m / 5) * TAU + i) * r).addScaledVector(v, Math.sin((m / 5) * TAU + i) * r));
  const top = e.clone().addScaledVector(d, r * 0.45);
  const back = e.clone().addScaledVector(d, -r * 0.7);
  q.forEach((p, m) => { const n = q[(m + 1) % 5]; f.tri(p, n, top, face, d); f.tri(n, p, back, rim, p.clone().add(n).add(back).divideScalar(3).sub(e)); });
}

export function cotylorhiza(c) {
  const { body, belly, fin: violet } = c.colors;
  const yolk = 0xe08a1c;
  const olive = 0xb8a460;
  const B = bellOf([[0, 0, 0.215], [0.1, 0.095, 0.206], [0.2, 0.168, 0.166], [0.28, 0.212, 0.116], [0.36, 0.26, 0.1], [0.46, 0.318, 0.104], [0.62, 0.402, 0.09], [0.78, 0.464, 0.058], [0.9, 0.492, 0.026], [1, 0.5, -0.004]]);
  const In = bellOf([[0, 0, 0.06], [0.4, 0.27, 0.05], [0.75, 0.44, 0.03], [1, 0.49, 0]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, In, { ss: [0.1, 0.2, 0.28, 0.37, 0.5, 0.65, 0.8, 0.91, 1], hex: (a, s, i, j) => (s < 0.3 ? mix(yolk, mix(body, yolk, 0.4), 0.55 * hash3(i, j, 1) + 0.2 * smooth(0.12, 0.28, s)) : mix(mix(body, yolk, 0.32 * (1 - smooth(0.3, 0.5, s))), belly, 0.25 + 0.6 * smooth(0.45, 1, s) - 0.25 * hash3(i, j, 1))), inHex: (a, s, i, j) => mix(olive, belly, 0.3 + 0.3 * hash3(i, j, 5)) });
  flaps(glass, B, { n: 96, drop: 0.075, vary: 0.25, rows: [[0, 0.45], [0.75, 0.4], [1, 0.22]], hex: (i, k) => mix(belly, body, 0.15 + 0.5 * hash3(i, k, 1)) });
  // 縁の放射の溝
  for (let k = 0; k < 48; k++) stripe(glass, B, { ss: [0.66 + 0.1 * hash3(k, 1, 1), 0.84, 1], ang: () => (k / 48) * TAU, half: (s) => 0.0016 + 0.003 * s, lift: 0.002, hex: () => mix(body, olive, 0.6) });
  column(f, [[0.25, 0.03], [0.22, -0.03], [0.17, -0.12], [0.02, -0.17]], { n: 16, hex: (i, j) => mix(olive, belly, 0.2 + 0.4 * hash3(i, j, 1)) });
  bushArms(f, { r0: 0.12, y0: -0.04, out: 0.22, L: 0.22, w: 0.05, count: 8, hex: (t, i, j, k) => mix(olive, belly, 0.15 + 0.5 * hash3(i, j, k)), tuft: (i, m, k) => mix(mix(belly, olive, 0.4), WHITE, 0.45 * hash3(i, m, k)) });
  // ボタンのような付属器：短いものが房になって口腕を覆い、ところどころ長いものが混じる
  for (let i = 0; i < 114; i++) {
    const h = hash3(i, 2, 2);
    const a = i * GOLD;
    const r = 0.09 + 0.27 * Math.sqrt((i + 0.5) / 114);
    const long = i % 9 === 4;
    const tone = hash3(i, 5, 5);
    const face = tone < 0.78 ? mix(violet, 0x4a5ad0, 0.7 * hash3(i, 6, 6)) : mix(WHITE, violet, 0.12);
    button(f, polar(a, r, -0.1 - 0.13 * (1 - (r / 0.36) ** 2) - 0.03 * h), (long ? 0.13 : 0.045) + 0.075 * h, { r: (long ? 0.021 : 0.016) + 0.005 * h, i, lean: polar(a, 0.12, 0).add(V(-0.12, 0, 0)), stem: mix(belly, olive, 0.3), face, rim: mix(face, WHITE, 0.25) });
  }
  return done(glass, f, 0.9);
}

export function ebikurage(c) {
  const { body, belly, fin: brown } = c.colors;
  const B = bellOf([[0, 0, 0.255], [0.1, 0.09, 0.247], [0.2, 0.158, 0.216], [0.28, 0.202, 0.176], [0.37, 0.256, 0.158], [0.48, 0.322, 0.156], [0.63, 0.412, 0.124], [0.78, 0.474, 0.068], [0.9, 0.5, 0.012], [1, 0.495, -0.03]]);
  const In = bellOf([[0, 0, 0.09], [0.4, 0.27, 0.08], [0.75, 0.44, 0.04], [1, 0.486, -0.024]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, In, { ss: [0.1, 0.2, 0.29, 0.4, 0.52, 0.66, 0.8, 0.91, 1], hex: (a, s, i, j) => mix(mix(body, belly, 0.6 * hash3(i, j, 1)), brown, (s < 0.29 ? 0.22 : 0.3 * (1 - smooth(0.3, 0.42, s))) + 0.22 * smooth(0.75, 1, s)), inHex: (a, s, i, j) => mix(belly, brown, 0.12 + 0.2 * hash3(i, j, 5)) });
  flaps(glass, B, { n: 56, drop: 0.05, rows: [[0, 0.47], [0.6, 0.42], [1, 0.2]], hex: (i, k) => mix(mix(body, brown, 0.35), belly, 0.3 * k + 0.2 * hash3(i, k, 1)) });
  // 中央の高まりを覆う、固くとがった小さな突起の群れ
  for (let i = 0; i < 58; i++) { const s = 0.02 + 0.235 * Math.sqrt((i + 0.4) / 58); const h = hash3(i, 1, 4); bump(f, B, i * GOLD, s, { r: 0.0125 + 0.003 * h, h: 0.028 + 0.018 * h, k: 4, spin: i, hex: (m) => mix(mix(brown, body, 0.2 + 0.35 * h), belly, 0.3 * hash3(i, m, 2)) }); }
  // 外側の褐色の点と、縁の短い放射の筋
  for (let i = 0; i < 80; i++) { const s = 0.36 + 0.54 * ((i + hash3(i, 3, 3)) / 80); bump(f, B, i * GOLD, s, { r: 0.0065 + 0.0035 * hash3(i, 2, 2), h: 0.0035, k: 3, spin: i * 2, hex: mix(brown, body, 0.2 + 0.3 * hash3(i, 1, 1)) }); }
  for (let k = 0; k < 56; k++) stripe(f, B, { ss: [0.8 + 0.08 * hash3(k, 1, 1), 0.9, 1], ang: () => (k / 56) * TAU, half: (s) => 0.0015 + 0.0022 * s, hex: () => mix(brown, body, 0.3) });
  column(f, [[0.25, 0.07], [0.22, 0], [0.15, -0.06], [0.02, -0.08]], { n: 16, hex: (i, j) => mix(body, brown, 0.2 + 0.3 * hash3(i, j, 1)) });
  bushArms(f, { r0: 0.1, y0: -0.01, out: 0.17, L: 0.29, w: 0.056, count: 11, hex: (t, i, j, k) => (t < 0.55 && hash3(i, j, k + 9) > 0.84 ? mix(0x8a4228, body, 0.5) : mix(mix(body, brown, 0.35), belly, 0.4 * hash3(i, j, k))), tuft: (i, m, k) => mix(belly, brown, 0.1 + 0.4 * hash3(i, m, k)) });
  // 口のひだのあいだの短い付属器と、細い糸
  for (let i = 0; i < 72; i++) {
    const h = hash3(i, 4, 4);
    const a = i * GOLD;
    const r = 0.07 + 0.2 * Math.sqrt((i + 0.5) / 72);
    const long = i % 3 === 0;
    const P = hang(polar(a, r, -0.17 - 0.1 * h), long ? 0.13 + 0.12 * h : 0.07 + 0.05 * h, { lean: V(-0.14, 0, 0.02), sway: 0.016, freq: 5, ph: i, pull: -0.15 });
    thread(f, P, { n: long ? 5 : 2, w: (t) => (long ? 0.0046 : 0.0075) * (1 - 0.6 * t), ph: a, twist: 3, hex: (t, k) => mix(belly, brown, 0.15 + 0.35 * hash3(i, k, 1)) });
  }
  return done(glass, f, 0.82);
}

export function ibokurage(c) {
  const { body, belly, fin: brown } = c.colors;
  const deep = mix(body, 0x2a2a80, 0.4);
  const B = bellOf([[0, 0, 0.33], [0.1, 0.115, 0.316], [0.2, 0.202, 0.262], [0.29, 0.25, 0.182], [0.37, 0.292, 0.132], [0.46, 0.345, 0.128], [0.6, 0.42, 0.108], [0.76, 0.475, 0.054], [0.89, 0.5, -0.004], [1, 0.492, -0.056]]);
  const In = bellOf([[0, 0, 0.1], [0.4, 0.27, 0.07], [0.75, 0.44, 0.02], [1, 0.484, -0.048]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, In, { ss: [0.1, 0.2, 0.29, 0.38, 0.5, 0.64, 0.78, 0.9, 1], hex: (a, s, i, j) => mix(mix(body, belly, 0.45 * hash3(i, j, 1)), deep, (s < 0.38 ? 0.25 + 0.45 * smooth(0.2, 0.36, s) : 0.3 * (1 - smooth(0.4, 0.6, s))) + 0.3 * smooth(0.8, 1, s)), inHex: (a, s, i, j) => mix(deep, body, 0.3 + 0.4 * hash3(i, j, 5)) });
  // 縁弁88：8か所の深い切れ込みで、浅い8つの葉に分かれる
  flaps(glass, B, { n: 88, drop: 0.062, vary: 0.2, rows: [[0, 0.46], [0.7, 0.36], [1, 0.12]], hex: (i, k) => mix(i % 11 === 5 ? deep : body, belly, 0.2 * k + 0.3 * hash3(i, k, 1)) });
  for (let k = 0; k < 40; k++) stripe(glass, B, { ss: [0.5 + 0.1 * hash3(k, 1, 1), 0.7, 0.86, 1], ang: () => (k / 40) * TAU, half: (s) => 0.002 + 0.0045 * s, lift: 0.002, hex: () => mix(body, deep, 0.6) });
  // 冠のように並ぶ大きないぼ30：外の列ほど大きく、外へ傾く
  const rows = [[0.02, 1, 0.8], [0.1, 6, 0.9], [0.185, 10, 1.15], [0.265, 13, 1]];
  rows.forEach(([s, n, g], j) => { for (let i = 0; i < n; i++) { const h = hash3(i, j, 1); bump(f, B, ((i + 0.5 * (j % 2) + 0.3 * (h - 0.5)) / n) * TAU, s + 0.015 * (hash3(i, j, 2) - 0.5), { r: 0.034 * g * (0.85 + 0.3 * h), h: 0.082 * g * (0.75 + 0.5 * hash3(i, j, 3)), k: 5, sink: 0.006, dome: 0.66, spin: i, hex: (m) => mix(mix(body, belly, 0.35 + 0.35 * h), m % 2 ? WHITE : deep, 0.1 + 0.18 * hash3(i, m, j)) }); } });
  column(f, [[0.26, 0.05], [0.23, -0.03], [0.16, -0.09], [0.02, -0.11]], { n: 16, hex: (i, j) => mix(brown, body, 0.2 + 0.3 * hash3(i, j, 1)) });
  bushArms(f, { r0: 0.13, y0: -0.04, out: 0.24, L: 0.32, w: 0.062, count: 11, hex: (t, i, j, k) => mix(brown, 0x5a3830, 0.6 * hash3(i, j, k)), tuft: (i, m, k) => mix(mix(brown, belly, 0.35), body, 0.4 * hash3(i, m, k)) });
  // 長く先細りの糸
  for (let i = 0; i < 60; i++) {
    const h = hash3(i, 4, 4);
    const a = i * GOLD;
    const r = 0.06 + 0.27 * Math.sqrt((i + 0.5) / 60);
    const P = hang(polar(a, r, -0.16 - 0.12 * h), 0.42 + 0.78 * hash3(i, 5, 5) ** 1.5, { lean: V(-0.15 + 0.05 * h, 0, 0.06 * (hash3(i, 6, 6) - 0.5)), sway: 0.03, freq: 4.5 + 2 * h, ph: i * 1.3, pull: -0.05 });
    thread(f, P, { n: 7, w: (t) => 0.0088 * (1 - 0.88 * t), ph: a, twist: 3.5, hex: (t, k) => mix(mix(belly, body, 0.3), brown, 0.35 * (1 - t) + 0.2 * hash3(i, k, 1)) });
  }
  return done(glass, f, 0.88);
}
