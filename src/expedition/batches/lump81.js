import { mix, smooth } from '../creatureKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { Faces, V, line, onSurf, zoned } from '../creatureZone.js';
import { FIN } from '../finTag.js';
import { X, along, assemble, boss, eyeball, jaws, rayedFin, shell, spike } from '../creatureReliefKit.js';

/**
 * ランプサッカー（Cyclopterus lumpus）。第81弾・参照なし型。全長が1、頭が +X。
 *
 * | 項目 | 値 | 出典・確かさ（◎ 自分でページを開いた／△ 検索結果の要旨／推 推定） |
 * |---|---|---|
 * | 体高 | 標準体長の約 1/2 | ◎ fishes-fnam.linnaeus.naturalis.nl（id=109954） |
 * | いぼ | 体側に大きないぼが3列、あいだに小さないぼ | ◎ 同・en.wikipedia「Cyclopterus」 |
 * | 第1背びれ | 6〜8棘。厚い皮におおわれた高い稜になり、棘は見えない | ◎ 同 |
 * | 第2背びれ・尻びれ | 9〜11条・9〜10条 | ◎・△ |
 * | 吸盤 | 径は標準体長の 1/6〜1/7 | ◎ 同 |
 * | 体幅・列ごとのいぼの数・目の径・ひれの高さ | — | 推 |
 */
const SL = 0.82;
const B = shell({
  p: 0.9,
  top: [[0, 0.0], [0.01, 0.03], [0.03, 0.056], [0.06, 0.082], [0.1, 0.112], [0.15, 0.148], [0.2, 0.182], [0.26, 0.208], [0.32, 0.216], [0.4, 0.206], [0.48, 0.178], [0.56, 0.136], [0.63, 0.096], [0.7, 0.064], [0.76, 0.05], [SL, 0.052]],
  bot: [[0, -0.07], [0.01, -0.098], [0.03, -0.122], [0.06, -0.142], [0.1, -0.158], [0.15, -0.168], [0.2, -0.172], [0.26, -0.173], [0.32, -0.172], [0.4, -0.164], [0.48, -0.144], [0.56, -0.11], [0.63, -0.08], [0.7, -0.058], [0.76, -0.048], [SL, -0.05]],
  wid: [[0, 0.05], [0.01, 0.08], [0.03, 0.105], [0.06, 0.125], [0.1, 0.143], [0.15, 0.156], [0.2, 0.163], [0.26, 0.165], [0.32, 0.162], [0.4, 0.148], [0.48, 0.12], [0.56, 0.086], [0.63, 0.058], [0.7, 0.036], [0.76, 0.024], [SL, 0.01]],
});
const { S } = B;
/** いぼの3列：[s, 角度, 半径] */
const ROWS = [
  [[0.135, 34, 0.013], [0.2, 38, 0.017], [0.265, 42, 0.02], [0.335, 44, 0.021], [0.405, 45, 0.02], [0.475, 45, 0.018], [0.545, 45, 0.015], [0.612, 46, 0.012], [0.672, 48, 0.009]],
  [[0.225, 84, 0.015], [0.29, 82, 0.019], [0.36, 81, 0.021], [0.43, 81, 0.02], [0.5, 82, 0.018], [0.567, 83, 0.015], [0.63, 85, 0.012], [0.69, 86, 0.01], [0.745, 88, 0.008]],
  [[0.33, 132, 0.018], [0.395, 129, 0.019], [0.46, 127, 0.018], [0.525, 125, 0.015], [0.587, 123, 0.012]],
];

export function lumpsucker(c) {
  const [parts, fins] = [[], []];
  const { body: base, belly } = c.colors;
  const deep = mix(base, 0x243a40, 0.6);
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    const mot = Math.sin(s * 23 + deg * 0.05) * Math.cos(deg * 0.08 - s * 13);
    const k = mix(mix(base, deep, 0.1 + 0.34 * Math.max(0, mot) + 0.2 * h), 0x93a68e, 0.32 * Math.max(0, -mot));
    return mix(k, belly, smooth(108, 156, deg) * 0.85);
  };
  parts.push(zoned(S, [0.0004, 0.01, 0.03, 0.06, 0.1, 0.15, 0.205, 0.265, 0.33, 0.4, 0.475, 0.55, 0.625, 0.7, 0.765, SL].map(X), [{ n: 10, hex: skin }]));

  // 第1背びれ：厚い皮におおわれた稜。上の縁はなだらかで、棘は見えない
  const f = new Faces();
  const K = [[0.165, 0, 0.012], [0.2, 0.034, 0.024], [0.245, 0.062, 0.03], [0.3, 0.072, 0.032], [0.355, 0.062, 0.03], [0.405, 0.036, 0.024], [0.45, 0, 0.012]].map(([s, h, w]) => {
    const y = B.back(s);
    return { t: V(X(s) - h * 0.25, y + h, 0), l: [1, -1].map((q) => V(X(s), y - 0.02, q * w)), m: [1, -1].map((q) => V(X(s) - h * 0.15, y + h * 0.62, q * w * 0.52)) };
  });
  for (let i = 0; i < K.length - 1; i++) for (const q of [0, 1]) {
    const [a, b, o] = [K[i], K[i + 1], V(0, 0.3, q ? -1 : 1)];
    const h = (k) => mix(skin(X(0.3), 24, hash3(i, k, q)), deep, 0.12 + 0.3 * hash3(i, q, k + 3));
    f.tri(a.l[q], b.l[q], a.m[q], h(0), o); f.tri(b.l[q], b.m[q], a.m[q], h(0), o);
    f.tri(a.m[q], b.m[q], a.t, h(1), o); f.tri(b.m[q], b.t, a.t, h(1), o);
  }
  for (const side of [1, -1]) {
    ROWS.forEach((row, j) => row.forEach(([s, d, r], i) => {
      const col = mix(skin(X(s), d, 0.2), 0xc6d2bc, 0.36);
      boss(f, onSurf(S, X(s), d, side), r, r * 1.05, (t, k) => mix(col, t ? 0xdfe6d2 : deep, (t ? 0.22 : 0.2) + 0.2 * hash3(i + j * 9, k, side)), { k: 5, seed: i + j * 9 + side * 0.3, neck: 0.42, rise: 0.55, lean: r * 0.4 });
    }));
    for (let i = 0; i < 44; i++) { // あいだの小さないぼ
      const s = 0.09 + 0.62 * ((i * 0.618) % 1);
      const d = [20, 62, 104][i % 3] + 14 * (hash3(i, 5.1, side) - 0.5);
      if (s < 0.17 && d > 40 && d < 90) continue;
      const { p, n } = onSurf(S, X(s), d, side, -0.002);
      spike(f, p, p.clone().addScaledVector(n, 0.0085), 0.0062, (k) => mix(skin(X(s), d, 0.3), 0xd6dec8, 0.24 + 0.08 * k), 4);
    }
    parts.push(...eyeball(onSurf(S, X(0.098), 62, side, -0.002), 0.0215, { rim: mix(base, deep, 0.7), ring: 1.28, iris: [0xb4a468, 0x6c5a34], open: 0.6, bulge: 0.95, m: 9 }));
    for (const [y, z, l] of [[0.012, 0.045, 0.012], [0.024, 0.066, 0.008]]) { const { p, n } = B.front(y, side * z, -0.002); spike(f, p, p.clone().addScaledVector(n, l).add(V(0, l * 0.4, 0)), 0.0055, (k) => mix(base, deep, k / 4), 4); }
    parts.push(line(S, [[X(0.2), 66], [X(0.214), 78], [X(0.214), 92], [X(0.2), 102]], [0.002, 0.005, 0.005, 0.002], { hex: mix(deep, 0x10181a, 0.5), side, lift: 0.0024 }));
    const b = [[0.235, 98], [0.228, 114], [0.218, 130], [0.2, 146]].map(([s, d]) => onSurf(S, X(s), d, side, -0.004).p.toArray());
    const t = [[0.335, 90, 0.034], [0.375, 108, 0.052], [0.36, 128, 0.054], [0.285, 148, 0.034]].map(([s, d, l]) => onSurf(S, X(s), d, side, l).p.toArray());
    fins.push([rayedFin(b, t, 14, (i, r) => mix(i % 2 ? 0x8fa49c : mix(base, deep, 0.35), 0xb8c4b0, r * 0.25), { notch: 0.91, fold: 0.0025, bulge: [0, 0, side * 0.01] }), FIN.PAIRED, b]);
  }
  parts.push(...jaws(B.front, { w: 0.072, y: (k) => -0.03 - 0.014 * k * k, gape: (k) => 0.008 * (1 - k * k) + 0.001, r: 0.0125, inner: 0x1c1416, lower: 0.003, up: (j, i) => mix(mix(base, deep, 0.3), 0xb0bca8, 0.3 * hash3(j, i, 1)), lo: (j, i) => mix(mix(base, belly, 0.6), deep, 0.3 * hash3(j, i, 2)) }));

  // 吸盤：腹びれが変わった円盤。径は標準体長の約 1/6.5
  const [cx, cy, N] = [X(0.2), B.belly(0.2) - 0.003, 14];
  const ring = (r, y, z = 0) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const q = r * (1 + (i % 2) * z); return V(cx + Math.cos(a) * q * 1.08, cy + y, Math.sin(a) * q); });
  const R = [ring(0.056, 0.03), ring(0.066, -0.01), ring(0.062, -0.022, -0.08), ring(0.044, -0.016), ring(0.028, -0.009)];
  const hx = [mix(belly, base, 0.4), 0xd2d8c4, 0xb4b8a2, 0x94947e];
  for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) {
    const k = (i + 1) % N;
    const o = j < 2 ? R[j][i].clone().sub(V(cx, cy + 0.02, 0)) : V(0, -1, 0);
    const h = mix(hx[j], 0x6e7466, (i % 2) * 0.22);
    f.tri(R[j][i], R[j][k], R[j + 1][i], h, o); f.tri(R[j][k], R[j + 1][k], R[j + 1][i], h, o);
  }
  for (let i = 0; i < N; i++) f.tri(R[4][i], R[4][(i + 1) % N], V(cx, cy - 0.006, 0), 0x7e7c6a, V(0, -1, 0));
  parts.push(f.build(true));

  const ray = (i, r) => mix(i % 2 ? 0x8ba098 : mix(base, deep, 0.4), 0xaebcaa, r * 0.25);
  const put = (at, b, t, n, kind) => { const q = along(at, b); fins.push([rayedFin(q, along(at, t), n, ray, { notch: 0.9 }), kind, q]); };
  put(B.back, [[0.55, -0.006], [0.62, -0.005], [0.7, -0.005]], [[0.6, 0.056], [0.68, 0.094], [0.775, 0.086], [0.8, 0.026]], 10, FIN.DORSAL);
  put(B.belly, [[0.565, 0.006], [0.63, 0.005], [0.7, 0.005]], [[0.61, -0.05], [0.685, -0.084], [0.775, -0.078], [0.8, -0.024]], 9, FIN.ANAL);
  const cb = [[X(SL - 0.006), 0.048, 0], [X(SL), 0, 0], [X(SL - 0.006), -0.046, 0]];
  fins.push([rayedFin(cb, [[X(0.965), 0.096, 0], [X(0.995), 0.05, 0], [X(1), 0, 0], [X(0.995), -0.048, 0], [X(0.965), -0.092, 0]], 10, ray, { notch: 0.93 }), FIN.CAUDAL, cb]);
  return { parts: assemble(parts, fins), mode: 0 };
}
