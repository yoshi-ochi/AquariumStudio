import { mix, smooth, TAU, V, Faces, hash3, bellOf, thread, hang, polar, bell, flaps, bump, curtain, limb, tufts, column, net, done, WHITE, GOLD } from './kit91.js';

/**
 * 根口クラゲのうち、いぼの冠を持たない5種（参照なし型）。傘の直径を1、+Y が上。縁の触手は無い。
 *
 * | 種 | 形 | 色 |
 * |---|---|---|
 * | ムラサキクラゲ | △傘 幅80mm・高さ30mm（AFD の基準標本）、多角形の網目、むちのように細長い三角断面の口腕で先に付属器が無い、腕盤に短く細い糸が多数。推 縁弁64・口腕の長さ（直径の1.3〜1.7倍。実物は1.5〜3倍△） | ◎紫（依頼） |
 * | カラージェリーフィッシュ | ◎丸い傘、口腕8、触手なし（Wikipedia）。△粗い粒でモザイク状、口腕は翼が3枚（Museums Victoria）。推 高さ・縁弁64・口腕の長さ | ◎淡青〜濃青・紫。△褐色・白もある |
 * | キャノンボールジェリー | △半球よりやや高く側面が立つ固い傘、口腕は短く合わさって先が開く、肩板16（Naturalis）、平均の高さ12.7・幅18.0cm（ADW）。推 縁弁64 | ◎縁が褐色 |
 * | ビゼンクラゲ | △半球の傘、縁弁は1区画14〜20、肩板8対は大きい、口腕に糸状と大きな紡錘形の付属器（SeaLifeBase ほか）。推 付属器の数 | △傘も口腕も赤褐色 |
 * | リゾストーマ・プルモ | △細かい粒、縁弁は1区画8〜12、肩板16、口腕8の先に大きな透ける棒（Naturalis）。推 棒の長さ | △縁弁のふちに群青〜紫の細い線、肩板のひだは桃・青・紫 |
 */
/** 3枚の翼を持つ口腕の断面 */
const wing3 = (a, deep = 0.3) => 1 - deep + deep * Math.cos(3 * a);

/** 肩板：口柄の上から外へ張り出し、ふちに細かい口が並ぶ板を n 枚 */
function scapulets(f, { n, r, out, y0, y1, w, hex }) {
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n) * TAU;
    const P = (t) => polar(a + 0.06 * Math.sin(t * 4 + k), r + out * Math.sin(0.25 + t * 2.1), y0 + (y1 - y0) * t);
    for (const e of [-0.6, 0.6]) curtain(f, P, { n: 5, dir: () => a + e, w: (t) => w * Math.sin(Math.PI * (0.2 + 0.7 * t)), wave: 0.42, folds: 1.6, ph: k + e, hex: (t, m, i) => hex(i, m, k) });
  }
}

export function murasakikurage(c) {
  const { body, belly, fin } = c.colors;
  const B = bellOf([[0, 0, 0.35], [0.15, 0.152, 0.34], [0.32, 0.302, 0.302], [0.49, 0.414, 0.236], [0.66, 0.48, 0.146], [0.83, 0.5, 0.05], [1, 0.476, -0.03]]);
  const In = bellOf([[0, 0, 0.14], [0.4, 0.27, 0.13], [0.75, 0.42, 0.06], [1, 0.466, -0.022]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, In, { ss: [0.12, 0.28, 0.43, 0.58, 0.72, 0.86, 1], hex: (a, s, i, j) => mix(mix(body, belly, 0.5 * hash3(i, j, 1)), fin, 0.45 * smooth(0.5, 1, s)), inHex: (a, s, i, j) => mix(fin, body, 0.5 * hash3(i, j, 5)) });
  flaps(glass, B, { n: 64, drop: 0.036, rows: [[0, 0.46], [0.6, 0.38], [1, 0.14]], hex: (i, k) => mix(fin, belly, 0.1 + 0.2 * k + 0.2 * hash3(i, k, 1)) });
  net(f, B, { levels: [[0.13, 9], [0.29, 16], [0.45, 24], [0.62, 32], [0.79, 38], [0.96, 40]], w: 0.0034, lift: 0.0035, jit: 0.8, seed: 2, hex: (s, i, j) => mix(mix(belly, body, 0.3), body, 0.5 * hash3(i, j, 2)) });
  column(f, [[0.21, 0.13], [0.2, 0.05], [0.15, -0.02], [0.02, -0.06]], { n: 16, hex: (i, j) => mix(fin, body, 0.3 + 0.4 * hash3(i, j, 1)) });
  // 腕盤の短い糸
  for (let i = 0; i < 40; i++) { const a = i * GOLD; thread(f, hang(polar(a, 0.07 + 0.1 * hash3(i, 1, 1), -0.02), 0.09 + 0.1 * hash3(i, 2, 2), { sway: 0.012, ph: i, pull: -0.3 }), { n: 2, w: (t) => 0.0045 * (1 - 0.7 * t), ph: a, twist: 2, hex: () => mix(belly, body, 0.5 * hash3(i, 3, 3)) }); }
  // 口腕8本：むちのように細長く、三角の断面の3つの稜に細かいひだ
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * TAU;
    const L = 1.3 + 0.36 * hash3(k, 2, 5);
    const P0 = hang(polar(a, 0.13, 0), L, { lean: V(-0.13 + 0.05 * hash3(k, 1, 2), 0, 0.1 * (hash3(k, 4, 4) - 0.5)), sway: 0.05, freq: 5.2 + 1.6 * hash3(k, 3, 3), ph: k * 2.2, pull: -0.35 });
    const P = (t) => P0(t).add(polar(a, 0.08 * Math.sin(Math.min(1, t * 3.2) * Math.PI * 0.5), 0));
    const w = (t) => 0.066 * (0.55 + 0.45 * smooth(0, 0.14, t)) * (1 - 0.68 * smooth(0.18, 1, t));
    for (let m = 0; m < 3; m++) curtain(f, P, { n: 21, dir: (t) => a + (m / 3) * TAU + t * 1.4, w, wave: 0.62, folds: 6.5, ph: k * 1.7 + m * 2, ease: 1.1, hex: (t, col, i) => mix(col ? mix(belly, WHITE, 0.12) : fin, body, 0.2 + 0.55 * hash3(i, k, m)) });
  }
  return done(glass, f, 0.84);
}

export function colorjelly(c) {
  const { body, belly, fin } = c.colors;
  const B = bellOf([[0, 0, 0.5], [0.12, 0.155, 0.488], [0.26, 0.305, 0.44], [0.41, 0.42, 0.354], [0.56, 0.485, 0.24], [0.72, 0.5, 0.115], [0.87, 0.486, 0.01], [1, 0.45, -0.06]]);
  const In = bellOf([[0, 0, 0.12], [0.4, 0.25, 0.11], [0.75, 0.4, 0.03], [1, 0.44, -0.05]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, In, { ss: [0.11, 0.25, 0.4, 0.55, 0.7, 0.86, 1], hex: (a, s, i, j) => mix(mix(body, belly, 0.22 + 0.45 * hash3(i, j, 1)), fin, 0.5 * smooth(0.55, 1, s)), inHex: (a, s, i, j) => mix(fin, body, 0.4 * hash3(i, j, 5)) });
  flaps(glass, B, { n: 112, drop: 0.036, rows: [[0, 0.46], [1, 0.22]], flare: -0.06, hex: (i, k) => mix(fin, belly, 0.12 + 0.25 * k + 0.15 * hash3(i, k, 1)) });
  // 粗い粒：低く幅のある粒を敷きつめて、モザイクのような肌にする
  for (let i = 0; i < 170; i++) { const s = 0.03 + 0.85 * Math.sqrt((i + 0.5) / 170); const h = hash3(i, 3, 3); bump(glass, B, i * GOLD, s, { r: 0.02 + 0.011 * h, h: 0.0075, k: 5, spin: i, sink: 0.001, hex: (m) => mix(mix(belly, body, 0.35 + 0.4 * h), s > 0.7 ? fin : belly, 0.3 + 0.15 * hash3(i, m, 1)) }); }
  const cream = 0xe8dcb4;
  column(f, [[0.25, 0.08], [0.23, 0], [0.17, -0.07], [0.02, -0.1]], { n: 16, hex: (i, j) => mix(mix(body, belly, 0.5), cream, 0.2 + 0.3 * hash3(i, j, 1)) });
  // 口腕8本：付け根が太く先へ細る、ざらざらした三角の棒
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * TAU;
    const L = 0.56 + 0.1 * hash3(k, 2, 2);
    const P = (t) => polar(a + 0.12 * Math.sin(t * 3 + k * 2) * t, 0.15 + 0.12 * Math.sin(t * 2.5) , -0.03 - L * t).add(V(-0.07 * t * t, 0, 0.02 * t * Math.sin(k)));
    const w = (t) => 0.098 * (0.62 + 0.38 * smooth(0, 0.25, t)) * (1 - 0.72 * smooth(0.3, 1, t));
    limb(f, P, { n: 7, sides: 9, ref: polar(a, 1, 0), w, shape: (g, t, i, j) => wing3(g, 0.2) * (0.84 + 0.34 * hash3(i, j, k)), hex: (t, i, j) => mix(mix(body, belly, 0.35 + 0.4 * hash3(i, j, k)), cream, 0.18 + 0.2 * t) });
    tufts(f, P, { count: 32, w, r: 0.027, h: 0.017, seed: k * 3 + 1, hex: (t, i, m) => mix(mix(belly, cream, 0.5), body, 0.3 * hash3(i, 1, k) + 0.12 * m / 3) });
  }
  return done(glass, f, 0.93);
}

export function cannonball(c) {
  const { body, belly } = c.colors;
  const brown = mix(c.colors.fin, 0x8a4a22, 0.35);
  const B = bellOf([[0, 0, 0.62], [0.1, 0.16, 0.607], [0.22, 0.31, 0.555], [0.35, 0.418, 0.462], [0.49, 0.48, 0.335], [0.64, 0.5, 0.19], [0.8, 0.494, 0.05], [1, 0.452, -0.08]]);
  const In = bellOf([[0, 0, 0.14], [0.4, 0.24, 0.12], [0.75, 0.39, 0.02], [1, 0.442, -0.07]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, In, { n: 34, ss: [0.1, 0.23, 0.37, 0.52, 0.67, 0.78, 0.89, 1], hex: (a, s, i, j) => (s > 0.78 ? mix(brown, body, 0.12 * hash3(i, j, 1)) : mix(mix(body, belly, hash3(i, j, 1)), brown, 0.05 + 0.07 * smooth(0.4, 0.75, s))), inHex: (a, s, i, j) => mix(brown, body, 0.35 + 0.3 * hash3(i, j, 5)) });
  flaps(glass, B, { n: 128, drop: 0.03, rows: [[0, 0.46], [1, 0.2]], flare: -0.05, hex: (i, k) => mix(brown, 0x2e1610, 0.25 * hash3(i, k, 1)) });
  // 帯の上のふち：褐色のしみが、上へ離れるほど小さくまばらになる
  for (let i = 0; i < 170; i++) {
    const u = hash3(i, 1, 1) ** 1.9;
    const s = 0.775 - 0.24 * u;
    const h = hash3(i, 2, 2);
    bump(f, B, i * GOLD, s, { r: (0.03 - 0.021 * u ** 0.6) * (0.75 + 0.5 * h), h: 0.0045, k: u < 0.3 ? 5 : 4, spin: i, long: 0.8 + 0.5 * h, sink: 0.001, hex: mix(brown, 0xd0a47c, 0.05 + 0.6 * u + 0.16 * h) });
  }
  // 口腕：合わさって1本の太い柱になり、先だけが開く。上に肩板16
  const cream = mix(belly, 0xd8b898, 0.3);
  column(f, [[0.26, 0.1], [0.24, 0], [0.2, -0.1], [0.19, -0.19], [0.03, -0.23]], { n: 16, rib: 0.2, hex: (i, j) => mix(cream, brown, 0.08 + 0.22 * hash3(i, j, 1)) });
  scapulets(f, { n: 16, r: 0.19, out: 0.1, y0: 0.0, y1: -0.15, w: 0.07, hex: (i, m, k) => mix(m ? mix(cream, WHITE, 0.4) : cream, brown, 0.3 * hash3(i, m, k)) });
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU + 0.1 * hash3(k, 1, 1);
    const L = 0.12 + 0.035 * hash3(k, 2, 2);
    const P = (t) => polar(a, 0.145 + 0.115 * t ** 1.4 + (k % 2) * 0.02, -0.15 - L * t);
    const w = (t) => 0.043 * (0.8 + 0.5 * Math.sin(t * 2.4)) * (1 - 0.35 * t);
    limb(f, P, { n: 3, sides: 5, ref: polar(a, 1, 0), w, shape: (g, t, i, j) => 0.8 + 0.4 * hash3(i, j, k), hex: (t, i, j) => mix(cream, brown, 0.35 * hash3(i, j, k) * (0.5 + t)) });
    tufts(f, P, { count: 9, w, r: 0.02, h: 0.014, seed: k + 5, from: 0.3, arc: [a, 4.4], hex: (t, i, m) => mix(mix(cream, WHITE, 0.5), brown, 0.3 * hash3(i, m, k)) });
  }
  return done(glass, f, 0.96);
}

export function bizenkurage(c) {
  const { body, belly, fin: red } = c.colors;
  const B = bellOf([[0, 0, 0.5], [0.12, 0.152, 0.489], [0.27, 0.302, 0.442], [0.42, 0.413, 0.36], [0.57, 0.48, 0.25], [0.73, 0.5, 0.125], [0.88, 0.486, 0.018], [1, 0.45, -0.05]]);
  const In = bellOf([[0, 0, 0.16], [0.4, 0.26, 0.14], [0.75, 0.4, 0.06], [1, 0.44, -0.04]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, In, { ss: [0.12, 0.27, 0.42, 0.57, 0.72, 0.86, 1], hex: (a, s, i, j) => mix(mix(mix(body, belly, 0.2 + 0.34 * hash3(i, j, 1)), 0x9a4a38, 0.22), red, 0.42 * smooth(0.62, 1, s)), inHex: (a, s, i, j) => mix(body, red, 0.3 + 0.3 * hash3(i, j, 5)) });
  // 縁弁：1区画16枚の細かい垂れ（128枚）
  flaps(glass, B, { n: 128, drop: 0.036, rows: [[0, 0.46], [1, 0.2]], flare: -0.05, hex: (i, k) => mix(red, belly, 0.12 + 0.3 * hash3(i, k, 1)) });
  const deep = mix(red, 0x7a2418, 0.55);
  column(f, [[0.24, 0.14], [0.21, 0.04], [0.18, -0.1], [0.16, -0.2], [0.02, -0.24]], { n: 16, hex: (i, j) => mix(body, red, 0.3 + 0.4 * hash3(i, j, 1)) });
  const frond = (i, m, k) => mix(m ? mix(deep, 0xc87a60, 0.5) : deep, belly, 0.3 * hash3(i, m, k));
  scapulets(f, { n: 16, r: 0.19, out: 0.16, y0: 0.06, y1: -0.17, w: 0.1, hex: frond });
  // 口腕8本：太い三角の棒。口のひだに覆われる
  const arms = [];
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * TAU;
    const L = 0.46 + 0.07 * hash3(k, 2, 2);
    const P = (t) => polar(a + 0.1 * Math.sin(t * 3 + k * 2) * t, 0.13 + 0.11 * Math.sin(t * 2.2), -0.17 - L * t).add(V(-0.06 * t * t, 0, 0.02 * t));
    const w = (t) => 0.1 * (0.6 + 0.4 * smooth(0, 0.3, t)) * (1 - 0.6 * smooth(0.55, 1, t));
    arms.push([a, P, w]);
    limb(f, P, { n: 5, sides: 6, ref: polar(a, 1, 0), w, shape: (g, t, i, j) => wing3(g, 0.24) * (0.85 + 0.3 * hash3(i, j, k)), hex: (t, i, j) => mix(deep, belly, 0.12 + 0.3 * hash3(i, j, k)) });
    tufts(f, P, { count: 24, w, r: 0.03, h: 0.019, seed: k * 3 + 2, hex: (t, i, m) => mix(mix(deep, 0xb8604a, 0.5), belly, 0.4 * hash3(i, 1, k) + 0.1 * m / 3) });
  }
  // 付属器：口腕ごとに、長い棒状のもの（中ほどがふくらむ）と細い糸
  arms.forEach(([a, P, w], k) => {
    for (let m = 0; m < 5; m++) {
      const i = k * 5 + m;
      const big = m < 3;
      const t0 = big ? 0.98 - m * 0.2 : 0.25 + 0.5 * hash3(i, 1, 1);
      const o = P(t0).add(polar(a + (m - 1) * 1.3, w(t0) * 0.4, 0));
      const L = big ? 0.36 + 0.3 * hash3(i, 2, 2) - m * 0.05 : 0.5 + 0.35 * hash3(i, 2, 2);
      const Q = hang(o, L, { lean: V(-0.16, 0, 0.06 * (hash3(i, 4, 4) - 0.5)), sway: 0.03, freq: 4 + 2 * hash3(i, 3, 3), ph: i * 1.7, pull: -0.12 });
      if (big) limb(f, Q, { n: 6, sides: 4, w: (t) => (0.007 + 0.0125 * smooth(0.08, 0.5, t) - 0.006 * smooth(0.8, 1, t)), hex: (t, s, j) => mix(mix(belly, 0xe0b0a0, 0.4), deep, 0.1 + 0.6 * (1 - t) ** 1.5 + 0.12 * hash3(i, s, j)) });
      else thread(f, Q, { n: 6, w: (t) => 0.0062 * (1 - 0.65 * t), ph: a, twist: 3, hex: (t, j) => mix(red, belly, 0.3 + 0.4 * hash3(i, j, 1)) });
    }
  });
  return done(glass, f, 0.76);
}

export function barreljelly(c) {
  const { body, belly, fin: blue } = c.colors;
  const violet = mix(blue, 0x6a2ab0, 0.4);
  const B = bellOf([[0, 0, 0.46], [0.13, 0.155, 0.45], [0.28, 0.305, 0.406], [0.43, 0.415, 0.328], [0.58, 0.48, 0.226], [0.74, 0.5, 0.112], [0.88, 0.494, 0.014], [1, 0.47, -0.05]]);
  const In = bellOf([[0, 0, 0.15], [0.4, 0.26, 0.135], [0.75, 0.41, 0.06], [1, 0.46, -0.04]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, In, { ss: [0.12, 0.28, 0.43, 0.58, 0.73, 0.87, 1], hex: (a, s, i, j) => mix(mix(body, belly, hash3(i, j, 1)), blue, 0.03 + 0.1 * smooth(0.6, 1, s)), inHex: (a, s, i, j) => mix(belly, body, hash3(i, j, 5)) });
  // 縁弁80：先のふちに、群青〜紫の濃い線
  flaps(glass, B, { n: 80, drop: 0.05, rows: [[0, 0.47], [0.66, 0.42]], hex: () => mix(body, blue, 0.14) });
  flaps(f, (a, s) => { const p = B(a, s); return V(p.x * 0.98, p.y - 0.031, p.z * 0.98); }, { n: 80, drop: 0.022, rows: [[0, 0.44], [1, 0.24]], hex: (i, k) => mix(blue, violet, hash3(i, k, 2)) });
  column(f, [[0.23, 0.13], [0.2, 0.04], [0.17, -0.08], [0.16, -0.18], [0.02, -0.22]], { n: 16, hex: (i, j) => mix(belly, blue, 0.06 + 0.12 * hash3(i, j, 1)) });
  scapulets(f, { n: 16, r: 0.18, out: 0.13, y0: 0.05, y1: -0.13, w: 0.075, hex: (i, m, k) => mix(m ? mix(belly, 0xb088d0, 0.5) : belly, blue, 0.08 + 0.18 * hash3(i, m, k)) });
  // 口腕8本：上はひだに覆われ、先はなめらかで透けるこん棒
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * TAU;
    const L = 0.36 + 0.05 * hash3(k, 2, 2);
    const P = (t) => polar(a + 0.08 * Math.sin(t * 3 + k * 2) * t, 0.13 + 0.115 * Math.sin(t * 2.1), -0.15 - L * t).add(V(-0.03 * t * t, 0, 0));
    const w = (t) => 0.094 * (0.62 + 0.38 * smooth(0, 0.3, t)) * (1 - 0.55 * smooth(0.5, 1, t));
    limb(f, P, { n: 5, sides: 6, ref: polar(a, 1, 0), w, shape: (g, t, i, j) => wing3(g, 0.24) * (0.86 + 0.28 * hash3(i, j, k)), hex: (t, i, j) => mix(belly, blue, 0.08 + 0.18 * hash3(i, j, k)) });
    tufts(f, P, { count: 26, w, r: 0.029, h: 0.018, seed: k * 3 + 4, hex: (t, i, m) => mix(mix(belly, WHITE, 0.6), mix(blue, 0xb088d0, 0.7), 0.08 + 0.34 * hash3(i, 1, k) ** 2 + 0.04 * m) });
    const o = P(0.97);
    const Q = hang(o, 0.34 + 0.07 * hash3(k, 3, 3), { lean: V(-0.13, 0, 0.05 * (hash3(k, 5, 5) - 0.5)), sway: 0.018, freq: 4, ph: k * 1.9, pull: -0.2 });
    limb(f, Q, { n: 7, sides: 6, ref: polar(a, 1, 0), w: (t) => 0.02 + 0.021 * smooth(0.15, 0.6, t) - 0.022 * smooth(0.8, 1, t) - 0.006 * Math.sin(t * Math.PI), shape: (g) => wing3(g, 0.1), hex: (t, i, j) => mix(mix(belly, body, 0.5), blue, 0.1 + 0.5 * smooth(0.55, 1, t) + 0.1 * hash3(i, j, k)) });
  }
  return done(glass, f, 0.8);
}
