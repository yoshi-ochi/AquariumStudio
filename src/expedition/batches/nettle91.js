import { mix, smooth, TAU, V, Faces, hash3, bellOf, stripe, thread, hang, bell, flaps, bump, limb, net, gonads, lace, column, done, WHITE, GOLD } from './kit91.js';

/**
 * オキクラゲとヤナギクラゲ属3種（参照なし型）。傘の直径を1、+Y が上。◎ 記載を確かめた　△ 要約だけ　推 推定
 *
 * | 種 | 形 | 色 |
 * |---|---|---|
 * | オキクラゲ | △半球〜やや平たい傘、刺胞のいぼ、角の丸い長方形の縁弁16、口腕は傘の高さの約5倍、触手は傘の半径の2〜3倍（Naturalis）。◎触手8・感覚器8が交互、口腕4（Wikipedia） | ◎藤色・紫・桃・淡褐 |
 * | アトランティックシーネットル | △触手 平均40（1区画5）・縁弁48（1区画6）（Bayha ほか 2017 の要約）。推 縞16・傘の高さ | ◎半透明で白い小さな点、赤褐色の放射の縞 |
 * | コンパスジェリー | ◎細長い V 字の褐色の模様16、中央に褐色の斑、触手24（3本ずつ8群）、口腕4は触手より長い（Wikipedia）。推 縁弁32 | ◎黄白色に褐色 |
 * | ブラックシーネットル | ◎縁に淡い褐色の網目、感覚器のあいだに触手3本（計24）（Wikipedia）。推 縁弁32・傘の高さ | ◎不透明な暗紫〜黒。△触手は白っぽい桃、口腕は赤みの桃（Aquarium of the Pacific） |
 * 長さは水槽に収まるよう、傘の直径の1.8倍までに縮めた。
 */
const SS = [0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 0.92, 1];
const low = (h, k = 1) => bellOf([[0, 0, h * 0.55 * k], [0.35, 0.25, h * 0.47 * k], [0.7, 0.42, h * 0.24 * k], [1, 0.476, -0.012]]);

/** 触手：傘の縁の角度 a から垂れる細い帯 */
const tentacle = (f, B, a, i, { len, n = 11, w, hex, sway = 0.028 }) => {
  const o = B(a, 0.99);
  const P = hang(o, len, { lean: V(-0.11 + 0.05 * hash3(i, 1, 1), 0, 0.05 * (hash3(i, 6, 1) - 0.4)), sway, freq: 5.5 + 2.5 * hash3(i, 2, 2), ph: a * 2 + hash3(i, 7, 7), pull: 0.14 });
  thread(f, P, { n, w: (t) => w * (1 - 0.72 * t), ph: a, twist: 4, hex: (t, k) => hex(t, k, i) });
};

export function pelagia(c) {
  const { body, belly, fin } = c.colors;
  const deep = 0x9a3a78;
  const B = bellOf([[0, 0, 0.4], [0.15, 0.158, 0.388], [0.31, 0.3, 0.345], [0.47, 0.405, 0.274], [0.63, 0.472, 0.184], [0.8, 0.5, 0.088], [1, 0.482, 0]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, low(0.4, 1.1), { ss: SS, hex: (a, s, i, j) => mix(mix(body, belly, 0.35 * hash3(i, j, 1)), fin, 0.1 + 0.4 * smooth(0.55, 1, s)), inHex: (a, s, i, j) => mix(belly, body, 0.3 + 0.3 * hash3(i, j, 5)) });
  // 縁弁16：角の丸い長方形。切れ込みごとに触手と感覚器が交互に並ぶ
  flaps(glass, B, { n: 16, drop: 0.082, rows: [[0, 0.5], [0.5, 0.485], [0.85, 0.4], [1, 0.22]], hex: (i, k) => mix(mix(body, fin, 0.45), belly, 0.16 * k), flare: 0.012 });
  for (let k = 0; k < 16; k++) stripe(glass, B, { ss: [0.5, 0.68, 0.84, 0.99], ang: () => (k / 16) * TAU, half: (s) => 0.004 + 0.006 * s, hex: () => mix(fin, deep, 0.35) });
  // いぼ：放射状のゆるい列。縁へ向かって細長くなる
  for (let k = 0; k < 16; k++) for (let i = 0; i < 8; i++) {
    const s = 0.12 + i * 0.105 + (k % 2) * 0.05 + 0.03 * (hash3(i, k, 5) - 0.5);
    if (k % 2 && i === 0) continue;
    const h = hash3(k, i, 6);
    bump(f, B, ((k + 0.5 + 0.55 * (hash3(k, i, 2) - 0.5)) / 16) * TAU, s, { r: 0.0068 + 0.0035 * h, h: 0.008 + 0.005 * h, long: 1.2 + 0.9 * s, k: 4, hex: mix(deep, body, 0.05 + 0.35 * h) });
  }
  gonads(f, { R: 0.135, r: 0.078, y: 0.185, w: 0.034, n: 16, hex: (i, k) => mix(deep, fin, 0.25 + 0.5 * hash3(i, k, 4)) });
  column(f, [[0.1, 0.16], [0.07, 0.08], [0.06, 0.01]], { n: 8, rib: 0.25, hex: (i, j) => mix(belly, fin, 0.3 + 0.3 * hash3(i, j, 1)) });
  lace(f, { r0: 0.04, y0: 0.05, lens: [1.72, 1.5, 1.64, 1.42], w: 0.092, n: 34, sheets: 2, turn: 5, wave: 0.5, taper: 0.72, spread: 0.1, hex: (t, m, i, k) => (hash3(i, k, 7) > 0.88 ? mix(deep, body, 0.3) : mix(m ? mix(belly, WHITE, 0.25) : mix(body, fin, 0.5), body, 0.25 + 0.2 * hash3(i, k, m))) });
  // 触手8本：太めで、縮んだところが数珠のように見える
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const o = B(a, 0.985);
    const P = hang(o, 1.15 + 0.35 * hash3(i, 3, 3), { lean: V(-0.13 + 0.07 * hash3(i, 1, 1), 0, 0.09 * (hash3(i, 5, 1) - 0.5)), sway: 0.045, freq: 6 + 2 * hash3(i, 2, 2), ph: i * 2.3, pull: 0.12 });
    limb(f, P, { n: 16, sides: 3, w: (t) => (t > 0.99 ? 0 : 0.0105 * (1 - 0.72 * t) * (1 + 0.16 * Math.sin(t * 50 + i))), hex: (t, m, j) => mix(mix(deep, 0x6a1c40, 0.35), fin, 0.2 + 0.3 * t + 0.25 * hash3(j, i, m)) });
  }
  return done(glass, f, 0.6);
}

export function atlanticnettle(c) {
  const { body, belly, fin } = c.colors;
  const rust = 0xa04a34;
  const B = bellOf([[0, 0, 0.37], [0.14, 0.14, 0.36], [0.3, 0.278, 0.326], [0.46, 0.384, 0.264], [0.62, 0.456, 0.18], [0.78, 0.495, 0.086], [0.9, 0.5, 0.016], [1, 0.485, -0.034]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, low(0.37), { ss: SS, hex: (a, s, i, j) => mix(mix(body, WHITE, 0.4 * hash3(i, j, 1)), fin, 0.12 + 0.32 * smooth(0.6, 1, s)), inHex: (a, s, i, j) => mix(belly, fin, 0.1 + 0.15 * hash3(i, j, 5)) });
  const line = (k) => 0.75 + 0.5 * hash3(k, 4, 4);
  flaps(glass, B, { n: 48, drop: 0.045, rows: [[0, 0.46], [0.62, 0.38], [1, 0.12]], hex: (i, k) => mix(i % 3 === 1 ? mix(fin, rust, 0.4) : mix(body, fin, 0.5), WHITE, 0.14 * k) });
  // 赤褐色の放射線16本：中央では細く、縁に近いほど太く濃い
  for (let k = 0; k < 16; k++) stripe(f, B, {
    ss: [0.24 + 0.07 * hash3(k, 1, 1), 0.42, 0.56, 0.7, 0.82, 0.92, 1], ang: () => ((k + 0.5) / 16) * TAU, half: (s) => (0.003 + 0.0165 * smooth(0.3, 0.86, s) - 0.007 * smooth(0.9, 1, s)) * line(k),
    hex: (s, i) => mix(mix(fin, rust, 0.35 + 0.5 * smooth(0.25, 0.8, s)), rust, 0.3 * hash3(k, i, 3)),
  });
  for (let i = 0; i < 70; i++) { const s = 0.08 + 0.86 * Math.sqrt((i + 0.5) / 70); bump(f, B, i * GOLD, s, { r: 0.0052, h: 0.004, k: 3, spin: i, hex: mix(WHITE, body, 0.2) }); }
  gonads(f, { R: 0.115, r: 0.07, y: 0.185, w: 0.04, n: 12, hex: (i, k) => mix(belly, fin, 0.25 + 0.4 * hash3(i, k, 4)) });
  column(f, [[0.12, 0.16], [0.085, 0.07], [0.07, 0]], { n: 8, rib: 0.25, hex: (i, j) => mix(belly, fin, 0.2 + 0.2 * hash3(i, j, 1)) });
  lace(f, { r0: 0.055, y0: 0.03, lens: [1.34, 1.16, 1.42, 1.24], w: 0.165, n: 30, sheets: 3, turn: 5.5, wave: 0.5, hex: (t, m, i, k) => mix(m ? WHITE : mix(belly, fin, 0.3), body, 0.2 + 0.3 * hash3(i, k, m)) });
  for (let i = 0; i < 40; i++) tentacle(f, B, ((i + 0.5 + 0.2 * (hash3(i, 8, 8) - 0.5)) / 40) * TAU, i, { len: 1.12 + 0.5 * hash3(i, 4, 2), n: 10, w: 0.0066, hex: (t, k) => mix(mix(fin, rust, 0.16), belly, 0.25 + 0.4 * t + 0.15 * hash3(i, k, 8)) });
  return done(glass, f, 0.66);
}

export function compassjelly(c) {
  const { body, belly, fin: brown } = c.colors;
  const B = bellOf([[0, 0, 0.32], [0.14, 0.145, 0.312], [0.3, 0.285, 0.28], [0.46, 0.392, 0.226], [0.62, 0.462, 0.152], [0.78, 0.497, 0.068], [0.9, 0.5, 0.006], [1, 0.488, -0.036]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, low(0.32), { ss: SS, hex: (a, s, i, j) => mix(mix(belly, WHITE, 0.4 * hash3(i, j, 1)), body, 0.3 + 0.35 * smooth(0.5, 1, s)), inHex: (a, s, i, j) => mix(belly, body, 0.4 + 0.3 * hash3(i, j, 5)) });
  // 縁弁32：ふちまで褐色の半円
  flaps(f, B, { n: 32, drop: 0.052, rows: [[0, 0.47], [0.55, 0.4], [1, 0.16]], hex: (i, k) => mix(brown, body, 0.12 + 0.1 * k + 0.2 * hash3(i, k, 2)) });
  // V 字16組：中央の輪の外で閉じ、縁へ開く。内側はうすい褐色
  const open = (s) => 0.012 + 0.108 * smooth(0.3, 0.95, s) ** 0.9;
  for (let k = 0; k < 16; k++) {
    const a0 = ((k + 0.5) / 16) * TAU;
    stripe(glass, B, { ss: [0.36, 0.5, 0.64, 0.78, 0.9, 1], ang: () => a0, half: (s) => open(s) * Math.hypot(B(0, s).x, B(0, s).z) * 0.92, lift: 0.002, hex: (s, i) => mix(mix(body, brown, 0.46), belly, 0.25 * hash3(k, i, 2)) });
    for (const e of [-1, 1]) stripe(f, B, {
      ss: [0.25, 0.4, 0.54, 0.68, 0.8, 0.91, 1], ang: (s) => a0 + e * open(s), half: (s) => (0.0062 + 0.0095 * smooth(0.3, 0.9, s)) * (0.85 + 0.3 * hash3(k, e, 1)), lift: 0.005,
      hex: (s, i) => mix(brown, body, 0.05 + 0.2 * hash3(k, i, e)),
    });
  }
  // 中央の褐色の斑：濃い輪と、その内側の淡い褐色
  for (let k = 0; k < 16; k++) {
    const p = (i, s) => B((i / 16) * TAU, s, 0.004);
    const wob = (i) => 0.012 * (hash3(i % 16, 3, 3) - 0.5);
    const up = V(0, 1, 0);
    f.tri(B(0, 0, 0.004), p(k, 0.105), p(k + 1, 0.105), mix(brown, body, 0.45 + 0.2 * hash3(k, 1, 1)), up);
    const q = [p(k, 0.105), p(k + 1, 0.105), p(k, 0.15 + wob(k)), p(k + 1, 0.15 + wob(k + 1))];
    f.tri(q[0], q[1], q[2], mix(brown, body, 0.1), up);
    f.tri(q[1], q[3], q[2], mix(brown, body, 0.2), up);
  }
  gonads(f, { R: 0.125, r: 0.072, y: 0.15, w: 0.034, n: 12, hex: (i, k) => mix(belly, brown, 0.12 + 0.2 * hash3(i, k, 4)) });
  column(f, [[0.12, 0.13], [0.085, 0.05], [0.07, -0.01]], { n: 8, rib: 0.25, hex: (i, j) => mix(belly, body, 0.4 * hash3(i, j, 1)) });
  lace(f, { r0: 0.055, y0: 0.02, lens: [1.76, 1.5, 1.66, 1.4], w: 0.135, n: 36, sheets: 2, turn: 7, wave: 0.5, spread: 0.09, hex: (t, m, i, k) => mix(m ? mix(belly, WHITE, 0.55) : mix(body, brown, 0.16), belly, 0.25 + 0.3 * hash3(i, k, m)) });
  // 触手24本：3本ずつ8群
  for (let q = 0; q < 8; q++) for (let j = 0; j < 3; j++) { const i = q * 3 + j; tentacle(f, B, ((q + 0.24 + j * 0.26) / 8) * TAU, i, { len: 0.92 + 0.35 * hash3(i, 4, 2), n: 11, w: 0.0078, hex: (t, k) => mix(mix(body, brown, 0.3), belly, 0.55 * t + 0.2 * hash3(i, k, 8)) }); }
  return done(glass, f, 0.6);
}

export function blacknettle(c) {
  const { body, belly, fin: pink } = c.colors;
  const black = mix(body, 0x14040e, 0.45);
  const B = bellOf([[0, 0, 0.42], [0.14, 0.145, 0.41], [0.3, 0.288, 0.37], [0.46, 0.396, 0.3], [0.62, 0.466, 0.205], [0.78, 0.5, 0.1], [0.9, 0.5, 0.024], [1, 0.482, -0.03]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, low(0.42), { ss: SS, hex: (a, s, i, j) => mix(mix(black, body, 0.25 + 0.4 * hash3(i, j, 1)), belly, 0.3 * smooth(0.62, 1, s)), inHex: (a, s, i, j) => mix(black, body, 0.4 * hash3(i, j, 5)) });
  flaps(glass, B, { n: 32, drop: 0.055, rows: [[0, 0.47], [0.55, 0.42], [1, 0.16]], hex: (i, k) => mix(mix(belly, 0xa87a68, 0.35), body, 0.35 - 0.12 * k + 0.2 * hash3(i, k, 1)) });
  // 縁に近い所の、淡い褐色の網目
  net(f, B, { levels: [[0.5, 20], [0.62, 30], [0.74, 40], [0.86, 48], [0.99, 48]], w: 0.0055, seed: 4, hex: (s, i, j) => mix(mix(body, 0xb08070, Math.max(0.1, 0.32 + 0.8 * (s - 0.62))), body, 0.3 * hash3(i, j, 2)) });
  column(f, [[0.13, 0.17], [0.095, 0.06], [0.08, -0.02]], { n: 8, rib: 0.25, hex: (i, j) => mix(pink, body, 0.35 + 0.2 * hash3(i, j, 1)) });
  // 口腕：とても長い桃色のレース。上は太い束、下へらせんに細くなる
  lace(f, { r0: 0.06, y0: 0.02, lens: [1.82, 1.64, 1.78, 1.52], w: 0.2, n: 36, sheets: 3, turn: 8, wave: 0.48, taper: 0.8, sway: 0.075, freq: 6.4, spread: 0.08, hex: (t, m, i, k) => mix(m ? mix(pink, WHITE, 0.32) : mix(pink, belly, 0.55), pink, 0.2 + 0.32 * hash3(i, k, m)) });
  for (let q = 0; q < 8; q++) for (let j = 0; j < 3; j++) { const i = q * 3 + j; tentacle(f, B, ((q + 0.22 + j * 0.28) / 8) * TAU, i, { len: 1.3 + 0.42 * hash3(i, 4, 2), n: 12, w: 0.0074, sway: 0.036, hex: (t, k) => mix(mix(pink, WHITE, 0.4), pink, 0.25 + 0.4 * hash3(i, k, 8)) }); }
  return done(glass, f, 0.93);
}
