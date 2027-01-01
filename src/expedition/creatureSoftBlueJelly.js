import { mix, smooth, TAU, V, Faces, hash3, bellOf, stripe, polar, bell, flaps, curtain, limb, tufts, column, done, WHITE } from './batches/kit91.js';

/**
 * ブルージェリー（画像登録型。reference/fish/ブルージェリー/main.png を計測）。傘の直径を1、+Y が上。縁の触手は無い。
 * 画像の比（傘の直径 403px。約16°見上げた写真なので、楕円の式で戻した値）：傘の高さ 0.55（なめらかな半球）、口腕の先は縁から 約0.7 下、
 *   口腕の上半分はなめらかで透ける柄（幅 0.15）、下半分は細かいひだの房（上の幅 0.22 → 先はとがる）、房は外へ開く（中心から 0.22〜0.3）。
 * 色：傘は頂が淡い藤色、下へ青くなり、縁の帯がいちばん濃い。縁に淡い細かな筋。房は上が青白く、先は黄土色。
 * 推定：口腕の数（8本。根口クラゲ。画像では手前の4〜5本が見える）、縁弁の数（72）、傘の内側。
 */
const TAN = 0xc2a56c;

export function blueJelly(c) {
  const { body, belly, fin } = c.colors;
  const deep = mix(body, 0x1f62b4, 0.72);
  const lilac = mix(belly, 0xc9b4dc, 0.6);
  const B = bellOf([[0, 0, 0.53], [0.13, 0.155, 0.512], [0.27, 0.285, 0.462], [0.42, 0.39, 0.374], [0.57, 0.455, 0.266], [0.72, 0.489, 0.148], [0.87, 0.5, 0.038], [1, 0.486, -0.035]]);
  const In = bellOf([[0, 0, 0.16], [0.4, 0.27, 0.14], [0.75, 0.43, 0.06], [1, 0.476, -0.028]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, In, {
    n: 36, ss: [0.12, 0.26, 0.41, 0.56, 0.71, 0.86, 1], inSs: [0.4, 0.75, 1],
    hex: (a, s, i, j) => mix(mix(mix(lilac, body, smooth(0.1, 0.55, s)), deep, smooth(0.5, 0.86, s)), WHITE, 0.05 * hash3(i, j, 1)),
    inHex: (a, s, i, j) => mix(deep, body, 0.25 + 0.14 * hash3(i, j, 5)),
  });
  flaps(glass, B, { n: 72, drop: 0.016, rows: [[0, 0.48], [1, 0.3]], flare: -0.02, hex: (i, k) => mix(deep, body, 0.5 + 0.3 * hash3(i, k, 1)) });
  for (let k = 0; k < 56; k++) { const a = ((k + 0.5) / 56) * TAU; stripe(f, B, { ss: [0.85 + 0.03 * hash3(k, 1, 1), 1], ang: () => a, half: () => 0.0026, lift: 0.002, hex: () => mix(belly, body, 0.35 + 0.3 * hash3(k, 2, 1)) }); }

  // 腕盤：口腕の柄が集まる所。傘ごしに淡い橙が透ける
  column(f, [[0.24, 0.12], [0.22, 0.03], [0.17, -0.03], [0.02, -0.05]], { n: 16, rib: 0.1, hex: (i, j) => mix(mix(body, belly, 0.3 + 0.3 * hash3(i, j, 1)), 0xe0a878, j === 0 && i % 4 === 0 ? 0.5 : 0.04) });

  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * TAU + 0.06 * (hash3(k, 1, 1) - 0.5);
    const L = 0.69 + 0.07 * (hash3(k, 2, 2) - 0.5);
    const P = (t) => polar(a + 0.05 * Math.sin(t * 4 + k * 2), 0.165 + 0.12 * smooth(0.25, 0.75, t) - 0.03 * smooth(0.75, 1, t), 0.03 - (L + 0.03) * t);
    // 上半分：なめらかな柄
    const Q = (t) => P(t * 0.56);
    limb(f, Q, { n: 4, sides: 6, ref: polar(a, 1, 0), w: (t) => 0.062 + 0.014 * Math.cos(t * Math.PI * 2), shape: (g) => 0.78 + 0.34 * Math.sin(g) ** 2, hex: (t, i, j) => mix(mix(body, deep, 0.35 * (1 - t)), belly, 0.24 + 0.2 * hash3(i, j, k)) });
    // 下半分：3枚の翼に分かれた、細かいひだの房。先へとがる
    const U = (t) => P(0.46 + 0.54 * t);
    const w = (t) => 0.098 * (0.5 + 0.5 * smooth(0, 0.24, t)) * (1 - 0.86 * smooth(0.28, 1, t) ** 1.15);
    const tone = (t, h) => mix(mix(mix(belly, fin, 0.5), TAN, 0.1 + 0.9 * smooth(0.1, 0.85, t)), h > 0.5 ? WHITE : body, 0.3 * Math.abs(h - 0.5));
    limb(f, U, { n: 6, sides: 6, ref: polar(a, 1, 0), w: (t) => w(t) * 0.84, shape: (g, t, i, j) => 0.82 + 0.34 * hash3(i, j, k), hex: (t, i, j) => mix(tone(t, hash3(i, j, k)), deep, 0.18) });
    for (let m = 0; m < 3; m++) curtain(f, U, { n: 8, dir: () => a + (m / 3) * TAU, w: (t) => w(t) * 1.2, wave: 0.34, folds: 2, ph: k + m * 2, hex: (t, col, i) => tone(t, hash3(i, k, m + col)) });
    tufts(f, U, { count: 17, w, r: 0.033, h: 0.024, seed: k * 3 + 1, from: 0.04, to: 0.9, hex: (t, i, m) => mix(tone(t, hash3(i, m, k)), WHITE, 0.14) });
  }
  return done(glass, f, 0.8);
}
