import { mix, smooth } from './creatureKit.js';
import { hash3 } from './creatureHerpKit.js';
import { Faces, V, line, onSurf, oval, zoned } from './creatureZone.js';
import { FIN } from './finTag.js';
import { X, along, assemble, boss, eyeball, jaws, rayedFin, shell, spike } from './creatureReliefKit.js';

/**
 * フウセンウオ（Eumicrotremus pacificus）。参照なし型（2026-12-22、第44弾）。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 体 | 球に近く、頭は大きく幅が広い | 体高は標準体長の 0.62 倍 | Gemini の要約（比は推定） |
 * | こぶ | 頭と体に骨質のこぶ。近い種（E. orbis）より小さく、なめらか | 片側 30。低く丸い | 同上（数は推定） |
 * | 第1背びれ | 棘。皮膚に半ば埋もれる（属・科の特徴は 4〜8 棘） | 6 | 同上 |
 * | 胸びれ | 付け根が広く、腹の面まで届く | 同じ | 同上 |
 * | 吸盤 | 腹びれが変わった大きな円盤。ふちが房状 | 縁の突起 18 | 同上 |
 * | 色 | 黄〜橙、または緑がかる。小さな暗い点が散る | 橙 | 同上（Wikipedia） |
 * 推定：体幅・目の径・ひれの条の数（第2背びれ 10・尻びれ 9・胸びれ 17・尾びれ 10）。
 */
const SL = 0.8;
const B = shell({
  p: 0.94,
  top: [[0, 0.02], [0.008, 0.062], [0.025, 0.1], [0.05, 0.136], [0.085, 0.172], [0.13, 0.206], [0.18, 0.232], [0.24, 0.25], [0.3, 0.252], [0.37, 0.236], [0.45, 0.199], [0.53, 0.152], [0.6, 0.112], [0.67, 0.084], [0.73, 0.071], [SL, 0.064]],
  bot: [[0, -0.075], [0.008, -0.12], [0.025, -0.155], [0.05, -0.183], [0.085, -0.205], [0.13, -0.221], [0.18, -0.23], [0.24, -0.234], [0.3, -0.231], [0.37, -0.217], [0.45, -0.187], [0.53, -0.145], [0.6, -0.107], [0.67, -0.08], [0.73, -0.067], [SL, -0.06]],
  wid: [[0, 0.075], [0.008, 0.115], [0.025, 0.148], [0.05, 0.177], [0.085, 0.202], [0.13, 0.221], [0.18, 0.23], [0.24, 0.229], [0.3, 0.218], [0.37, 0.194], [0.45, 0.155], [0.53, 0.113], [0.6, 0.078], [0.67, 0.05], [0.73, 0.034], [SL, 0.013]],
});
const { S } = B;

export function balloon(c) {
  const parts = [];
  const fins = [];
  const base = c.colors.body;
  const deep = mix(base, 0x9c4a24, 0.6);
  const pale = 0xecd2ac;
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    const mot = Math.sin(s * 29 + deg * 0.07) * Math.cos(deg * 0.09 - s * 17);
    const k = mix(mix(base, deep, 0.08 + 0.2 * Math.max(0, mot) + 0.3 * h), 0xe6b25c, 0.24 * Math.max(0, -mot));
    return mix(k, pale, smooth(112, 158, deg) * 0.8 * smooth(0.004, 0.02, s));
  };
  parts.push(zoned(S, [0.0004, 0.008, 0.025, 0.05, 0.085, 0.13, 0.18, 0.235, 0.295, 0.36, 0.43, 0.505, 0.58, 0.655, 0.73, SL].map(X), [{ n: 11, hex: skin }]));

  const f = new Faces();
  const PL = [[0.105, 22, 0.014], [0.15, 38, 0.017], [0.165, 14, 0.016], [0.215, 30, 0.02], [0.2, 56, 0.018], [0.25, 74, 0.02], [0.275, 48, 0.022], [0.21, 92, 0.015], [0.33, 34, 0.021], [0.335, 64, 0.022], [0.325, 92, 0.02], [0.395, 48, 0.021], [0.4, 78, 0.021], [0.395, 106, 0.018], [0.4, 20, 0.018], [0.46, 62, 0.02], [0.465, 92, 0.018], [0.47, 34, 0.018], [0.47, 120, 0.015], [0.53, 48, 0.017], [0.535, 78, 0.017], [0.53, 108, 0.015], [0.595, 62, 0.014], [0.6, 94, 0.014], [0.66, 76, 0.011], [0.125, 118, 0.013], [0.165, 112, 0.013], [0.09, 104, 0.011], [0.065, 40, 0.011], [0.71, 90, 0.009]];
  for (const side of [1, -1]) {
    PL.forEach(([s0, d0, r], i) => {
      const [s, d] = [s0 + (hash3(i, side, 0.4) - 0.5) * 0.014, d0 + (hash3(i, side + 2, 0.8) - 0.5) * 6];
      const col = mix(skin(X(s), d, 0.3), 0xf2d6a0, 0.36);
      boss(f, onSurf(S, X(s), d, side), r, r * 0.72, (t, k) => mix(col, t ? 0xfae8c4 : deep, (t ? 0.2 : 0.12) + 0.22 * hash3(i, k, side)), { k: 5, seed: i + side * 0.3, neck: 0.52, rise: 0.66 });
    });
    for (let i = 0; i < 20; i++) { // 小さな暗い点
      const [s, d] = [0.11 + 0.55 * hash3(i, 2.2, side), 16 + 104 * hash3(i, 6.1, side)];
      if (Math.hypot((s - 0.11) * 4, (d - 66) / 60) < 0.45) continue;
      const r = 0.0042 + 0.0035 * hash3(i, 0.3, 1);
      parts.push(oval(S, { u: X(s), deg: d, ru: r, rd: r * 260, hex: mix(deep, 0x4a2414, 0.7), side, n: 5, lift: 0.002 }));
    }
    parts.push(...eyeball(onSurf(S, X(0.092), 63, side, -0.003), 0.0255, { rim: mix(base, deep, 0.75), ring: 1.26, iris: [0xc9a45a, 0x7c4a22], open: 0.62, bulge: 0.95 }));
    for (const [y, z, l] of [[-0.002, 0.052, 0.016], [0.014, 0.084, 0.009]]) { const { p, n } = B.front(y, side * z, -0.002); spike(f, p, p.clone().addScaledVector(n, l).add(V(0, l * 0.4, 0)), 0.0062, (k) => mix(base, deep, k / 4), 4); } // 鼻の管
    parts.push(line(S, [[X(0.212), 68], [X(0.226), 76], [X(0.226), 86], [X(0.214), 92]], [0.003, 0.007, 0.007, 0.003], { hex: mix(deep, 0x35160c, 0.6), side, lift: 0.0024 }));
    const b = [[0.262, 88], [0.248, 104], [0.24, 122], [0.228, 142]].map(([s, d]) => onSurf(S, X(s), d, side, -0.004).p.toArray());
    const t = [[0.35, 80, 0.03], [0.395, 98, 0.052], [0.385, 120, 0.056], [0.315, 146, 0.036]].map(([s, d, l]) => onSurf(S, X(s), d, side, l).p.toArray());
    fins.push([rayedFin(b, t, 17, (i, r) => mix(i % 2 ? 0xe8bb7c : mix(base, deep, 0.25), 0xf2d8a8, r * 0.3), { notch: 0.9, fold: 0.0025, bulge: [0, 0, side * 0.012] }), FIN.PAIRED, b]);
  }
  parts.push(...jaws(B.front, { w: 0.098, y: (k) => -0.066 - 0.016 * k * k, gape: (k) => 0.008 * (1 - k * k) + 0.001, r: 0.0135, inner: 0x3a1510, lower: 0.003, up: (j, i) => mix(mix(base, deep, 0.45), 0xe2ae74, 0.35 * hash3(j, i, 1)), lo: (j, i) => mix(mix(base, pale, 0.4), deep, 0.35 * hash3(j, i, 2)) }));

  // 吸盤：腹の大きな円盤。ふちに房
  const [cx, cy, N] = [X(0.232), B.belly(0.232) + 0.02, 18];
  const ring = (r, y, z = 0) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const q = r * (1 + (i % 2) * z); return V(cx + Math.cos(a) * q * 1.08, cy + y, Math.sin(a) * q); });
  const R = [ring(0.092, 0.03), ring(0.108, -0.012), ring(0.104, -0.026, -0.07), ring(0.074, -0.02), ring(0.05, -0.006)];
  const hx = [mix(pale, base, 0.45), 0xf0dcc0, 0xdcbf9a, 0xc79c74];
  for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) {
    const k = (i + 1) % N;
    const o = j < 2 ? R[j][i].clone().sub(V(cx, cy + 0.02, 0)) : V(0, -1, 0);
    const h = mix(hx[j], 0xa87850, (i % 2) * 0.22);
    f.tri(R[j][i], R[j][k], R[j + 1][i], h, o);
    f.tri(R[j][k], R[j + 1][k], R[j + 1][i], h, o);
  }
  for (let i = 0; i < N; i++) f.tri(R[4][i], R[4][(i + 1) % N], V(cx, cy - 0.004, 0), 0xb98a62, V(0, -1, 0));
  parts.push(f.build(true));

  const ray = (i, r) => mix(i % 2 ? 0xe6b878 : mix(base, deep, 0.3), 0xf2d8a8, r * 0.3);
  const d1 = along(B.back, [[0.235, -0.008], [0.29, -0.006], [0.35, -0.006]]);
  fins.push([rayedFin(d1, along(B.back, [[0.25, 0.026], [0.305, 0.052], [0.375, 0.028]]), 6, (i, r) => mix(skin(X(0.29), 10, 0.4), r ? 0xf0cc90 : deep, 0.3), { notch: 0.74, fold: 0.006 }), FIN.DORSAL, d1]);
  const d2 = along(B.back, [[0.52, -0.005], [0.59, -0.005], [0.67, -0.005]]);
  fins.push([rayedFin(d2, along(B.back, [[0.56, 0.062], [0.655, 0.102], [0.755, 0.088], [0.775, 0.03]]), 10, ray, { notch: 0.9 }), FIN.DORSAL, d2]);
  const an = along(B.belly, [[0.545, 0.005], [0.61, 0.005], [0.68, 0.005]]);
  fins.push([rayedFin(an, along(B.belly, [[0.58, -0.052], [0.665, -0.088], [0.755, -0.076], [0.775, -0.026]]), 9, ray, { notch: 0.9 }), FIN.ANAL, an]);
  const cb = [[X(SL - 0.005), 0.06, 0], [X(SL), 0, 0], [X(SL - 0.005), -0.056, 0]];
  fins.push([rayedFin(cb, [[X(0.955), 0.1, 0], [X(0.992), 0.055, 0], [X(1), 0, 0], [X(0.992), -0.053, 0], [X(0.955), -0.096, 0]], 10, ray, { notch: 0.92 }), FIN.CAUDAL, cb]);
  return { parts: assemble(parts, fins), mode: 0 };
}
