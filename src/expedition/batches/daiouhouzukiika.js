import { mix, smooth } from '../creatureKit.js';
import { curve, hash3 } from '../creatureHerpKit.js';
import { dot, eyeRings, onPipe, pipe } from '../creatureCephKit.js';
import { arm, blotch, papilla, rings } from '../creatureCephArm.js';
import { FIN, tagFin } from '../finTag.js';
import { V, D, Faces, carry, photo } from './kit77.js';

/**
 * ダイオウホウズキイカ（Mesonychoteuthis hamiltoni。第77弾、参照なし型）。外套の後ろの端〜触腕の先を1とし、
 * +X がひれの側（ダイオウイカ・スルメイカと同じ。後ろ向きに泳ぐ）、原点は体軸の中ほど。外套長 ML = 0.46。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 外套 | 長さ約 2.5m・幅 982mm（0.39 倍） | 幅 0.39 倍 | Te Papa（検索結果の要旨） |
 * | ひれ | 長さ 1,183mm（外套長の 0.47 倍）。幅は 982mm（0.39 倍）と約 1.2m（0.48 倍）の2通り | 長さ 0.5 倍・幅 0.6 倍 | 同上（1.2m は △）。輪郭で分かるように広め |
 * | 腕 | 8本、0.85〜1.15m（0.34〜0.46 倍） | 0.38〜0.47 倍 | Te Papa「Arms and tentacles」本文 |
 * | 触腕 | 2本、約 2.1m（0.84 倍。解凍した標本） | 1.0 倍（生きて伸ばした姿） | 同上。1.0 倍は推定 |
 * | 触腕の鉤 | 掌部の中ほどに2列、合わせて 22〜25 個。回る | 片方 22 個 | 同上 |
 * | 腕の鉤 | 中ほどに2列。その上下は吸盤 | 1本に 10 個（数は推定） | 同上 |
 * | 目 | 径 27cm（標本） | 径 0.056（ML 2.5m なら 30cm） | Te Papa の冊子（要旨）。生時 30〜40cm は △ |
 * | 色 | 赤みのある桃色〜赤 | 赤紫に寄せた（ユーザーの指定） | △Gemini の調査 |
 *
 * 推定：外套の輪郭、頭の長さ、腕の開き方、吸盤の数。
 */
const ML = 0.46;
const X0 = 0.5;
const XM = X0 - ML;
const HALF = curve([[0, 0.002], [0.012, 0.0075], [0.05, 0.019], [0.11, 0.038], [0.18, 0.06], [0.25, 0.078], [0.32, 0.088], [0.38, 0.0895], [0.43, 0.085], [ML, 0.079]]);
const N = 16;

export function daiouhouzukiika(c) {
  const { body, belly, fin } = c.colors;
  const wine = mix(body, 0x86204f, 0.66);
  const deep = mix(fin, 0x4a1236, 0.66);
  const pink = mix(belly, 0xd07aa0, 0.5);
  const claw = 0xe9cf9a;
  const h3 = (p) => hash3(p.x * 9, p.y * 9, p.z * 9 + 0.2);
  const f = new Faces();
  const cups = new Faces();
  const parts = [];
  const skin = (p, under = 0) => mix(mix(mix(wine, deep, 0.15 + 0.6 * smooth(0.35, 0.7, blotch(p, 0.07))), body, 0.3 * h3(p)), pink, under);
  const ring = (x, r, k = 0.94, y = 0) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return V(x, y + Math.cos(a) * r * k, Math.sin(a) * r); });

  // ---- 外套：太い樽形から、とがった尾へすぼまる ----
  const DS = [0, 0.012, 0.035, 0.07, 0.11, 0.15, 0.19, 0.23, 0.27, 0.31, 0.35, 0.39, 0.43, ML];
  rings(f, DS.map((d) => ring(X0 - d, HALF(d))), (p, j, i) => skin(p, 0.5 * smooth(105, 160, Math.min(i + 0.5, N - i - 0.5) * (360 / N))), { end: false });
  // 外套の口の縁：頭とのすき間をふさぐ暗い段
  const [M0, M1] = [ring(XM, HALF(ML)), ring(XM - 0.003, 0.055)];
  M0.forEach((p, i) => { const m = (i + 1) % N; for (const q of [[p, M0[m], M1[i]], [M0[m], M1[m], M1[i]]]) f.tri(...q, 0x4a1430, V(-1, 0, 0)); });
  // ---- 頭：短く、目の所で張り出し、腕の付け根へ ----
  const XH = XM - 0.085;
  rings(f, [[XM + 0.022, 0.056], [XM - 0.004, 0.058], [XM - 0.026, 0.063], [XM - 0.046, 0.0595], [XM - 0.066, 0.05], [XH, 0.042]].map(([x, r]) => ring(x, r, 0.9)), (p) => skin(p, p.y < -0.025 ? 0.35 : 0), { start: false });
  // 漏斗
  rings(f, [[XM + 0.008, -0.052, 0.034], [XM - 0.03, -0.062, 0.027], [XM - 0.06, -0.063, 0.017]].map(([x, y, r]) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return V(x, y + Math.cos(a) * r * 0.65, Math.sin(a) * r); })), (p) => skin(p, 0.5));
  // ---- 目：動物で最大級 ----
  for (const s of [-1, 1]) {
    const n = V(-0.1, 0.08, s).normalize();
    const r = 0.028;
    parts.push(eyeRings(V(XM - 0.032, 0.006, s * 0.056), n, [[r * 1.2, -0.012, deep], [r * 1.03, 0.006, (i) => (i % 2 ? 0xd9cdbb : 0xc6b8a6)], [r * 0.86, 0.0105, 0x9fb0b6], [r * 0.56, 0.0135, 0x0a0b10]], { k: 12, glint: 0.004 }));
  }

  // ---- 腕8本：短く太い。中ほどに鉤が2列、根元と先に吸盤 ----
  const T = [0, 0.12, 0.26, 0.4, 0.54, 0.68, 0.82, 0.93, 1];
  const cup = mix(pink, 0xfff2ea, 0.7);
  for (const s of [-1, 1]) [[22, 0.175, 0.03], [66, 0.195, 0.052], [112, 0.215, 0.055], [157, 0.205, 0.036]].forEach(([deg, L, open], q) => {
    const wave = q * 1.7 + (s > 0 ? 0 : 0.6);
    const P = T.map((t) => {
      const rho = 0.026 + open * Math.sin(t * 2.1) ** 1.1 * 1.1;
      const a = deg * D + 0.14 * Math.sin(t * 4 + wave) * t;
      return V(XH + 0.008 - L * t, Math.cos(a) * rho * 0.95, s * Math.sin(a) * rho * 1.08);
    });
    const R = (t) => 0.0165 * (1 - 0.88 * t ** 1.5);
    const o0 = V(0, -Math.cos(deg * D), -s * Math.sin(deg * D));
    const O = carry(P, o0);
    arm(f, cups, { P, r: T.map(R), oral: O, half: [0, 60, 125], skin: (p, side) => (side > 0.6 ? mix(pink, wine, 0.25) : skin(p)), cups: { from: 0.05, to: 0.95, n: 0 } });
    const on = (t) => { const u = Math.min(0.9999, t) * 1; let i = 0; while (i < T.length - 2 && T[i + 1] < u) i++; const w = (u - T[i]) / (T[i + 1] - T[i]); const d = P[i + 1].clone().sub(P[i]).normalize(); const o = O[i].clone().lerp(O[i + 1], w).normalize(); return { p: P[i].clone().lerp(P[i + 1], w), o, e: d.clone().cross(o), d }; };
    for (const m of [-1, 1]) {
      for (const t of [0.08, 0.16, 0.24, 0.32, 0.8, 0.86, 0.92]) { const { p, o, e } = on(t); const r = R(t); dot(cups, p.addScaledVector(o, r * 0.76).addScaledVector(e, m * r * 0.42), o, r * 0.36, cup, { k: 4, h: r * 0.16 }); }
      for (let k = 0; k < 5; k++) { const t = 0.4 + k * 0.08 + (m > 0 ? 0.02 : 0); const { p, o, e, d } = on(t); const r = R(t); papilla(cups, p.addScaledVector(o, r * 0.7).addScaledVector(e, m * r * 0.42), o.clone().addScaledVector(d, -0.55).addScaledVector(e, m * 0.3).normalize(), r * 0.24, r * 0.95, mix(claw, 0x8a5a30, 0.35), { k: 3, tip: claw }); }
    }
  });

  // ---- 触腕2本：長い柄の先に、回る鉤が2列に並ぶ掌部 ----
  for (const s of [-1, 1]) {
    const w = (x) => -0.03 - 0.045 * Math.sin((XH - x) * 5.2) + 0.008 * Math.sin((XH - x) * 17 + s);
    const z = (x) => 0.026 + 0.05 * Math.sin((XH - x) * 5) + 0.01 * s * Math.sin((XH - x) * 12);
    const xs = [XH + 0.012, -0.1, -0.16, -0.22, -0.28, -0.335];
    const shaft = pipe(xs.map((x) => [x, w(x), s * z(x)]), [0.0105, 0.0098, 0.0088, 0.0082, 0.0078, 0.0082], 12);
    const tube = (sp, n, hex) => rings(f, sp.map((q) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return q.p.clone().addScaledVector(q.n1, Math.cos(a) * q.r[0]).addScaledVector(q.n2, Math.sin(a) * q.r[1]); })), hex);
    tube(shaft, 6, (p) => skin(p, 0.22));
    const xc = [-0.33, -0.365, -0.4, -0.435, -0.47, -0.5];
    // 掌部は口側を斜め前の外へ向ける（横と上の両方から鉤が見える）
    const club = pipe(xc.map((x, i) => [x, w(x) + 0.004 * i, s * z(x)]), [[0.0078, 0.009], [0.0095, 0.0175], [0.0098, 0.0205], [0.0085, 0.018], [0.0058, 0.0115], [0.001, 0.0015]], 10, [0, 0.62, -s * 0.78]);
    tube(club, 8, (p, j, i) => (i >= 3 && i <= 4 ? mix(pink, wine, 0.2) : skin(p, 0.12)));
    for (const m of [-1, 1]) for (let k = 0; k < 11; k++) {
      const t = 0.17 + 0.058 * k;
      const e = onPipe(club, t, Math.PI + m * 0.62, 0);
      const long = k % 2 ? 0.55 : -0.35; // 1つおきに向きが変わる（回る鉤）
      papilla(cups, e.p, e.n.clone().add(V(-long, 0, 0)).normalize(), e.r[1] * 0.2, 0.0145 * (1 - 0.35 * Math.abs(t - 0.42)), mix(claw, 0x8a5a30, 0.3), { k: 4, tip: claw });
      if (k % 2) { const g = onPipe(club, t, Math.PI + m * 1.15, 0.0006); dot(cups, g.p, g.n, 0.0026, cup, { k: 4 }); }
    }
  }

  // ---- ひれ：外套の後ろ半分に付く、大きく厚い1対。合わせてハート形 ----
  const fins = [];
  for (const s of [-1, 1]) {
    const g = new Faces();
    const K = 12;
    const P = (i, w, up) => {
      const t = i / K;
      const d = 0.002 + 0.228 * t; // 後ろの端からの距離
      const r = HALF(d);
      const reach = 0.098 * Math.sin(Math.PI * Math.min(1, 0.04 + 0.96 * t ** 0.86)) ** 0.62 * (0.75 + 0.45 * t);
      const z = r * 0.8 + (reach + 0.004) * w;
      return V(X0 - d - 0.02 * w * smooth(0.4, 1, t) - 0.012 * w * (1 - t), r * 0.42 + 0.016 * Math.sin(w * 1.8) * smooth(0, 0.4, t) + up * 0.0075 * (1 - w) * smooth(0, 0.3, t), s * z);
    };
    const WS = [0, 0.35, 0.7, 1];
    for (const up of [1, -1]) for (let i = 0; i < K; i++) for (let j = 0; j < 3; j++) {
      const [a, b, d, e] = [P(i, WS[j], up), P(i + 1, WS[j], up), P(i, WS[j + 1], up), P(i + 1, WS[j + 1], up)];
      const hex = (q) => mix(mix(wine, deep, 0.25 + 0.4 * hash3(i, j, q)), pink, (up < 0 ? 0.25 : 0) + [0, 0.08, 0.26][j]);
      g.tri(a, b, d, hex(1), V(0, up, 0));
      g.tri(b, e, d, hex(2), V(0, up, 0));
    }
    fins.push(tagFin(g.build(true), FIN.PAIRED, [1, -1].flatMap((up) => Array.from({ length: K + 1 }, (_, i) => P(i, 0, up).toArray()))));
  }
  return photo([f.build(true), cups.build(true), ...parts, ...fins]);
}
