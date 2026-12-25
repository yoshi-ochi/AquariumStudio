import { mix, smooth } from '../creatureKit.js';
import { curve } from '../creatureHerpKit.js';
import { dot, eyeRings } from '../creatureCephKit.js';
import { rings } from '../creatureCephArm.js';
import { FIN, tagFin } from '../finTag.js';
import { V, D, Faces, photo, smoothPath } from './kit77.js';
import { hash3 } from './kit79.js';
import { tube } from './tube94.js';

/**
 * ナンキョクスカシイカ（参照なし型）。+X がひれの側（ほかのイカと同じ。後ろ向きに泳ぐ）、原点は体軸の中ほど。
 * 外套・頭・腕・ひれは透ける面。透けないのは、目と赤い発光器・立った消化腺・軟甲の筋・いぼと色素胞。短い腕は頭の上へかかげる。
 * 値と出典は docs/model/batches/94.md
 */
const ML = 0.7; // 外套長
const X0 = 0.5; // 後ろの端
const XM = X0 - ML; // 外套の口
const clear = (g, opacity) => { Object.assign(g.userData, { clear: true, opacity }); return g; };
/** 外套の半径（後ろの端からの距離） */
const HALF = curve([[0, 0.0015], [0.03, 0.0035], [0.08, 0.009], [0.15, 0.024], [0.24, 0.05], [0.33, 0.073], [0.42, 0.087], [0.5, 0.091], [0.58, 0.087], [0.65, 0.079], [ML, 0.071]]);

export function glacialglasssquid(c) {
  const { body, belly, fin } = c.colors;
  const glass = mix(body, 0xd0e2ee, 0.4);
  const bright = mix(belly, 0xffffff, 0.5);
  const rust = mix(fin, 0xb0401e, 0.55);
  const skin = new Faces();
  const f = new Faces();
  const N = 16;
  const ring = (x, r, k = 1, y = 0, n = N) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return V(x, y + Math.cos(a) * r * k, Math.sin(a) * r); });
  const tone = (p) => mix(glass, bright, 0.75 * hash3(p.x * 9, p.y * 9, p.z * 9));

  // ---- 外套：細長い紡錘形。口のふちは漏斗・首と3か所で付く ----
  const DS = [0, 0.03, 0.08, 0.14, 0.2, 0.27, 0.34, 0.41, 0.48, 0.55, 0.62, 0.67, ML];
  rings(skin, DS.map((d) => ring(X0 - d, HALF(d))), tone, { end: false });
  // ---- 頭：小さく、目の所で張り出す ----
  const XH = XM - 0.082;
  rings(skin, [[XM + 0.03, 0.05], [XM + 0.002, 0.043], [XM - 0.022, 0.04], [XM - 0.046, 0.04], [XM - 0.066, 0.033], [XH, 0.027]].map(([x, r]) => ring(x, r, 0.95, 0, 12)), tone, { start: false });
  rings(skin, [[XM + 0.04, -0.05, 0.034], [XM - 0.0, -0.057, 0.028], [XM - 0.036, -0.058, 0.018]].map(([x, y, r]) => ring(x, r, 0.62, y, 8)), () => bright, { start: false, end: false }); // 漏斗

  // ---- 目：大きい。下側を三日月の発光器が囲む ----
  const parts = [];
  for (const s of [-1, 1]) {
    const n = V(-0.12, 0.05, s).normalize();
    const E = V(XM - 0.032, 0.004, s * 0.041);
    const r = 0.027;
    parts.push(eyeRings(E, n, [[r * 0.98, -0.02, 0x4a4038], [r * 1.05, -0.002, (i) => (i % 2 ? 0xc8a878 : 0xb08e60)], [r * 0.9, 0.0085, 0x8a98a0], [r * 0.62, 0.0125, 0x0a0c10]], { k: 12, glint: 0.0045 }));
    for (const [r0, r1, a0, a1, hex] of [[1.06, 1.42, 200, 340, rust], [1.5, 1.66, 228, 312, mix(rust, 0xf0a060, 0.45)]]) { // 大きい三日月と、細い弓形
      const K = 7;
      const at = (q, k) => { const a = (a0 + ((a1 - a0) * k) / K) * D; const thin = Math.sin((Math.PI * k) / K); const rr = r * (q ? r0 + (r1 - r0) * (0.25 + 0.75 * thin) : r0); return E.clone().add(V(Math.cos(a) * rr, Math.sin(a) * rr, s * (0.006 - (rr / r - 1) * 0.02))); };
      for (let k = 0; k < K; k++) { const [a, b, d, e] = [at(0, k), at(0, k + 1), at(1, k), at(1, k + 1)]; f.tri(a, b, d, hex, V(0, 0, s)); f.tri(b, e, d, mix(hex, 0x5a1c10, 0.25), V(0, 0, s)); }
    }
  }

  // ---- 腕8本：外套長の約1/4。付け根から上へ折り返し、頭の上にかかげる ----
  for (const s of [-1, 1]) [[25, 0.16, 0.12], [68, 0.17, 0.35], [112, 0.185, 0.62], [155, 0.18, 0.9]].forEach(([deg, L, lag], q) => {
    const [y, z] = [Math.cos(deg * D), s * Math.sin(deg * D)];
    const o = V(XH + 0.008, y * 0.019, z * 0.021);
    const out = V(XH - 0.03 - 0.012 * lag, y * 0.03 + 0.012, z * 0.036);
    const P = [o, out, V(XH - 0.04 - 0.02 * lag, 0.035 + (0.35 * L) * (1 - 0.3 * lag), z * 0.05 + s * 0.006), V(XH - 0.022 - 0.045 * lag, 0.03 + L * 0.72 * (1 - 0.2 * lag), z * 0.058 + s * 0.012), V(XH + 0.028 - 0.06 * lag, 0.026 + L * (1 - 0.18 * lag), z * 0.062 + s * 0.02)];
    const at = smoothPath(P.map((p) => p.toArray()), 60);
    tube(skin, P.map((p) => p.toArray()), (t) => 0.0098 * (1 - 0.82 * t), (t, i, j) => mix(glass, bright, 0.4 + 0.5 * hash3(q, i, j)), { n: 5, steps: 9 });
    tube(f, [0, 0.25, 0.5, 0.75, 0.96].map((t) => at(t).toArray()), (t) => 0.002 * (1 - 0.6 * t), () => mix(bright, rust, 0.12), { n: 3, steps: 7 });
    for (let k = 0; k < 9; k++) { // 吸盤（鉤は無い）
      const t = 0.16 + 0.09 * k;
      const p = at(t);
      const d = at(t + 0.02).sub(at(t - 0.02)).normalize();
      const n = V(1, 0.1, 0).addScaledVector(d, -V(1, 0.1, 0).dot(d)).normalize();
      dot(f, p.addScaledVector(n, 0.0088 * (1 - 0.8 * t)), n, 0.0036 * (1 - 0.5 * t), mix(bright, 0xf0d0b0, 0.5), { k: 5, h: 0.0016 });
    }
  });
  // ---- 触腕2本：外套長の約半分。前へ伸び、先の掌部に鉤が並ぶ ----
  for (const s of [-1, 1]) {
    const P = [[XH + 0.01, -0.006, s * 0.02], [XH - 0.05, -0.022, s * 0.034], [XH - 0.12, -0.012, s * 0.056], [XH - 0.175, 0.034, s * 0.064], [XH - 0.205, 0.094, s * 0.056], [XH - 0.212, 0.15, s * 0.05]];
    const at = smoothPath(P, 80);
    tube(skin, P, (t) => (t < 0.76 ? 0.0066 - 0.002 * t : 0.0052 + 0.0046 * Math.sin(((t - 0.76) / 0.24) * Math.PI)), (t, i) => mix(glass, bright, i % 2 ? 0.8 : 0.4), { n: 5, steps: 14 });
    tube(f, [0, 0.25, 0.5, 0.75, 0.97].map((t) => at(t).toArray()), (t) => 0.0018, () => mix(bright, rust, 0.15), { n: 3, steps: 9 });
    for (let k = 0; k < 10; k++) { // 鉤
      const t = 0.79 + 0.021 * k;
      const p = at(t);
      const n = V(0.8, 0.25, k % 2 ? 0.55 : -0.55).normalize();
      const [a, tip] = [p.clone().addScaledVector(n, 0.005), p.clone().addScaledVector(n, 0.0165).add(V(0.002, 0.005, 0))];
      f.tri(a.clone().add(V(0, 0.0034, 0)), a.clone().add(V(0, -0.0034, 0)), tip, 0xe8b070, V(0, 0, 1)); f.tri(a.clone().add(V(0, 0, 0.003)), a.clone().add(V(0, 0, -0.003)), tip, 0xc88a4c, V(0, 1, 0));
    }
    for (let k = 0; k < 12; k++) { const t = 0.14 + 0.05 * k; const p = at(t); dot(f, p.add(V(0, 0.0062, 0)), V(0, 1, 0), 0.0022, mix(bright, 0xf0d0b0, 0.6), { k: 4, h: 0.001 }); } // 柄の小さな吸盤
  }

  // ---- 中のもの：消化腺（立った紡錘形で、頭のすぐ後ろ）・胃・軟甲の筋 ----
  const spindle = (a, b, r, hex, n = 7, m = 8) => { const d = b.clone().sub(a); tube(f, Array.from({ length: m }, (_, k) => a.clone().addScaledVector(d, k / (m - 1)).toArray()), (t) => Math.max(0.0012, r * Math.sin(Math.PI * (0.04 + 0.92 * t)) ** 0.8), hex, { n, steps: m, start: true }); };
  spindle(V(XM + 0.05, -0.038, 0), V(XM + 0.082, 0.056, 0), 0.0165, (t, i) => mix(rust, i % 2 ? 0xf0a050 : 0x8a3418, 0.35));
  spindle(V(XM + 0.085, -0.01, 0), V(XM + 0.2, 0.012, 0), 0.0105, (t, i) => mix(0xe8c49a, rust, i % 2 ? 0.35 : 0.15), 6, 7);
  tube(f, [[XH + 0.03, 0, 0], [XM - 0.01, 0.002, 0], [XM + 0.04, 0.0, 0], [XM + 0.066, 0.01, 0]], () => 0.0034, () => mix(rust, bright, 0.5), { n: 4, steps: 6 }); // 食道
  tube(f, [0.67, 0.55, 0.42, 0.28, 0.14, 0.01].map((d) => [X0 - d, HALF(d) * 0.97, 0]), (t) => 0.0028 - 0.0012 * t, () => mix(bright, 0xc8b8a0, 0.35), { n: 4, steps: 12 }); // 軟甲（背の正中）
  // ---- いぼ（丸い軟骨の結節。前〜中ほどに散る）と、横に並ぶ赤茶の色素胞 ----
  const wall = (d, deg) => { const r = HALF(d); const a = deg * D; const slope = (HALF(d + 0.01) - HALF(d - 0.01)) / 0.02; return { p: V(X0 - d, Math.cos(a) * r, Math.sin(a) * r), n: V(slope, Math.cos(a), Math.sin(a)).normalize() }; };
  for (let i = 0; i < 92; i++) { const { p, n } = wall(0.27 + 0.41 * hash3(i, 1, 4), 360 * ((i * 0.618) % 1)); dot(f, p, n, 0.0032 + 0.0012 * hash3(i, 2, 4), bright, { k: 5, h: 0.003 }); }
  for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { if (hash3(i, j, 8) < 0.2) continue; const { p, n } = wall(0.2 + 0.074 * j + 0.018 * (hash3(i, j, 5) - 0.5), (i + 0.5 * (j % 2)) * 40 + 14 * hash3(i, j, 6)); dot(f, p.addScaledVector(n, 0.0008), n, 0.0048 + 0.0026 * hash3(i, j, 7), rust, { k: 6 }); }

  // ---- ひれ：後ろの細長い槍の形の1対。後ろの端は短い針になって残る ----
  const fins = [];
  for (const s of [-1, 1]) {
    const g = new Faces();
    const K = 12;
    const w = curve([[0, 0], [0.1, 0.012], [0.25, 0.03], [0.45, 0.05], [0.65, 0.058], [0.82, 0.05], [0.94, 0.028], [1, 0.004]]); // 後ろ 0 → 前 1 の張り出し
    const P = (i, q, up) => { const t = i / K; const d = 0.026 + 0.275 * t; const r = HALF(d); return V(X0 - d - 0.012 * q * (1 - t), r * 0.55 + 0.006 * Math.sin(q * 1.8) + up * 0.0036 * (1 - q) * smooth(0, 0.2, t), s * (r * 0.8 + (w(t) + 0.002) * q)); };
    const QS = [0, 0.5, 1];
    for (const up of [1, -1]) for (let i = 0; i < K; i++) for (let j = 0; j < 2; j++) {
      const [a, b, d, e] = [P(i, QS[j], up), P(i + 1, QS[j], up), P(i, QS[j + 1], up), P(i + 1, QS[j + 1], up)];
      const h = mix(glass, bright, j ? 0.9 : 0.4 + 0.3 * hash3(i, j, s));
      const put = (x, y, z) => (s * up > 0 ? g.tri(x, y, z, h) : g.tri(x, z, y, h)); // 上の面は上、下の面は下を表にする
      put(a, b, d); put(b, e, d);
    }
    fins.push(clear(tagFin(g.build(true), FIN.PAIRED, [1, -1].flatMap((up) => Array.from({ length: K + 1 }, (_, i) => P(i, 0, up).toArray()))), 0.3));
  }
  return photo([f.build(true), ...parts, clear(skin.build(true), 0.3), ...fins]);
}
