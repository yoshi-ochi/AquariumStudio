import { mix, smooth } from '../creatureKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { dot, eyeRings } from '../creatureCephKit.js';
import { cutPaint } from '../creaturePaint.js';
import { arm, rings } from '../creatureCephArm.js';
import { V, D, Faces, carry, photo, sack } from './kit77.js';

/**
 * ムラサキダコ（Tremoctopus gracilis）の雌（第77弾、参照なし型）。外套の側を +X に、膜をマントのように後ろ（−X）へなびかせて泳ぐ姿。
 * 外套の後ろの端〜第1腕の先を1とする。原点は全体の中ほど。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 膜 | 背側の4本の腕（第1・第2腕）のあいだに深く張る。ほかの腕のあいだには無い | 4本の腕が骨になる一枚の膜 | Tree of Life（Tremoctopus）本文 |
 * | 腕 | 背側の4本が、腹側の4本よりずっと長い | 第1腕 2.7 倍・第2腕 2.5 倍・第3腕 1.0 倍・第4腕 1.15 倍（外套長比） | 同上。倍率は △Thomas 1977 を引く Gemini の調査（2〜3倍・0.8〜1.4倍） |
 * | 外套の幅 | 外套長の 45〜60% | 0.55 倍 | △同上 |
 * | 色 | 背はとても濃い青紫、脇は銀色 | 同じ | Tree of Life 本文 |
 * | 膜の目玉模様 | 大きな目玉模様を膜に出す。T. gracilis は2列 | 片側2列 | Tree of Life（列の数は △） |
 * | 水孔 | 背側と腹側の腕の付け根に2対 | 同じ | Tree of Life 本文 |
 *
 * 推定：膜の広がり・ふちの赤紫（種のデータの色）、目の大きさ、膜の波。
 */
const XM = 0.25; // 外套の口
const XA = 0.165; // 腕の付け根
const LEN = 0.6; // 膜の長さ
/** 膜の面。t：付け根 0 → ふち 1、v：左の第2腕 −1 → 右の第2腕 1（第1腕は ±0.36） */
const sheet = (t, v) => {
  const w = 0.03 + 0.27 * t ** 0.72;
  const a = Math.abs(v);
  const end = 1 - 0.1 * a ** 2 - 0.05 * Math.cos((v / 0.36) * Math.PI) * -1 * smooth(0.55, 1, t); // ふちは腕の先で後ろへ出る
  const wave = (0.03 * Math.sin(t * 8.5 + a * 2.2) + 0.022 * Math.sin(v * 8 + t * 4 + 0.6)) * smooth(0.12, 0.75, t);
  return V(XA - LEN * t * end, 0.028 + 0.09 * Math.sin(t * 2.1) * (1 - 1.75 * a ** 1.7) - 0.03 * t * a + wave, w * Math.sin(v * 1.32) * 1.03);
};
const sheetN = (t, v) => { const n = sheet(t, v + 0.02).sub(sheet(t, v - 0.02)).cross(sheet(Math.min(1, t + 0.02), v).sub(sheet(t - 0.02, v))).normalize(); return n.y < 0 ? n.negate() : n; };

export function murasakidako(c) {
  const { body, belly, fin } = c.colors;
  const deep = mix(body, 0x241c54, 0.6);
  const silver = mix(belly, 0xdfe6f2, 0.75);
  const rose = mix(fin, body, 0.3);
  const h3 = (p) => hash3(p.x * 9, p.y * 9, p.z * 9 + 0.7);
  const f = new Faces();
  const cups = new Faces();
  const parts = [];

  // ---- 外套と頭：背は濃い青紫、脇から腹は銀色。境は波打つ ----
  const b = new Faces();
  const S = sack([[XA - 0.012, 0.004, 0.044, 0.04], [XA + 0.03, 0.006, 0.054, 0.047], [XA + 0.066, 0.007, 0.052, 0.046], [XM, 0.006, 0.055, 0.05], [0.31, 0.004, 0.068, 0.063], [0.375, 0.003, 0.073, 0.067], [0.438, 0.002, 0.065, 0.06], [0.484, 0.002, 0.041, 0.038], [0.5, 0.002, 0.008, 0.008]], { flat: 0.95 });
  rings(b, S.rings([0, 0.09, 0.18, 0.27, 0.36, 0.38, 0.47, 0.57, 0.67, 0.77, 0.86, 0.94, 1], 16), (p) => mix(deep, body, 0.15 + 0.45 * h3(p)));
  const line = (p) => 0.012 + 0.006 * Math.sin(p.x * 60) + 0.004 * Math.sin(p.x * 131 + 1) - p.y;
  const two = cutPaint(b.build(true), line, silver, 0);
  parts.push(two);
  // 脇の青い光沢の点と、背の淡い点
  for (let k = 0; k < 46; k++) {
    const u = 0.4 + 0.52 * hash3(k, 1, 2);
    const deg = (k % 2 ? 1 : -1) * (20 + 95 * hash3(k, 4, 3));
    const p = S.at(u, deg, 0.0012);
    const n = p.clone().sub(S.at(u, deg, -0.01)).normalize();
    dot(f, p, n, 0.0022 + 0.0026 * hash3(k, 2, 9), Math.abs(deg) > 78 ? mix(0x7f9fd8, body, 0.25) : mix(silver, 0x8f8ad0, 0.45), { k: 4 });
  }
  // 外套の口の段と漏斗
  rings(f, [[XM + 0.03, -0.03, 0.026], [XM - 0.01, -0.043, 0.021], [XM - 0.05, -0.048, 0.013]].map(([x, y, r]) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return V(x, y + Math.cos(a) * r * 0.7, Math.sin(a) * r); })), (p) => mix(silver, body, 0.15 + 0.15 * h3(p)));
  // 目
  for (const s of [-1, 1]) {
    const E = V(XA + 0.043, 0.01, s * 0.046);
    const n = V(-0.08, 0.1, s).normalize();
    const r = 0.021;
    parts.push(eyeRings(E, n, [[r * 1.4, -0.012, mix(deep, body, 0.5)], [r * 1.1, 0.006, (i) => (i % 2 ? silver : mix(silver, 0x8aa8e0, 0.5))], [r * 0.86, 0.0095, 0xc9b27a], [r * 0.56, 0.0115, 0x0b0c10]], { k: 10, glint: 0.003 }));
    // 水孔：背側は第1・第2腕の付け根、腹側は第4腕の付け根
    for (const [u, deg] of [[0.1, s * 38], [0.07, s * 150]]) { const p = S.at(u, deg, 0.0014); dot(f, p, p.clone().sub(S.at(u, deg, -0.01)).normalize(), 0.0068, 0x151022, { k: 6 }); }
  }

  // ---- 膜：付け根の濃い青紫から、ふちの赤紫へ。ふちに淡い線 ----
  const web = new Faces();
  const TS = [0, 0.05, 0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.68, 0.76, 0.84, 0.91, 0.965, 1];
  const NV = 14;
  for (let j = 0; j < TS.length - 1; j++) for (let i = 0; i < NV; i++) {
    const [v0, v1] = [-1 + (2 * i) / NV, -1 + (2 * (i + 1)) / NV];
    const [a, p, d, e] = [sheet(TS[j], v0), sheet(TS[j], v1), sheet(TS[j + 1], v0), sheet(TS[j + 1], v1)];
    const hex = (k) => (j === TS.length - 2 ? mix(silver, rose, 0.45) : mix(mix(deep, rose, smooth(0.1, 0.95, TS[j]) * 0.85), body, 0.4 * hash3(i, j, k)));
    for (const q of (i + j) % 2 ? [[a, p, d], [p, e, d]] : [[a, p, e], [a, e, d]]) web.tri(...q, hex(q[1] === p ? 1 : 2), V(0, 1, 0));
  }
  const W = web.build(true);
  W.userData.clear = true;
  W.userData.opacity = 0.88;
  parts.push(W);
  // 目玉模様：第1・第2腕のあいだに、片側2列
  for (const s of [-1, 1]) for (const [t0, v, m] of [[0.36, 0.56, 4], [0.42, 0.8, 4]]) for (let k = 0; k < m; k++) {
    const t = t0 + k * 0.135;
    const r = 0.0105 + 0.0085 * t;
    const [p, n] = [sheet(t, s * v), sheetN(t, s * v)];
    for (const e of [1, -1]) {
      const N = n.clone().multiplyScalar(e);
      dot(f, p.clone().addScaledVector(N, 0.0035), N, r, mix(silver, rose, 0.12), { k: 8 });
      dot(f, p.clone().addScaledVector(N, 0.0052), N, r * 0.62, mix(deep, 0x120c24, 0.4), { k: 7 });
    }
  }

  // ---- 腕：膜の骨になる長い4本と、腹側の短い4本 ----
  const T = [0, 0.08, 0.18, 0.3, 0.42, 0.55, 0.68, 0.8, 0.9, 1];
  const skin = (p, side) => (side > 0.6 ? mix(silver, rose, 0.25) : mix(mix(deep, body, 0.5), silver, 0.12 + 0.16 * h3(p)));
  for (const s of [-1, 1]) {
    for (const [v, over, r] of [[0.36, 0.085, 0.02], [1, 0.02, 0.019]]) {
      const P = T.map((t) => {
        const p = sheet(Math.min(1, t * 1.06), s * v);
        if (t * 1.06 > 1) p.x -= over * ((t * 1.06 - 1) / 0.06); // 先は膜を越えて糸のように伸びる
        return p.addScaledVector(sheetN(Math.min(0.97, Math.max(0.03, t)), s * v), -0.002);
      });
      arm(f, cups, { P, r: T.map((t) => r * (1 - 0.9 * t ** 0.85)), oral: carry(P, V(0, -1, 0)), half: [0, 65, 130], skin, cups: { from: 0.08, to: 0.9, n: 12, size: 0.38, hex: silver, k: 4 } });
    }
    [[118, 0.24, 0.05, 0.07], [156, 0.275, 0.075, 0.028]].forEach(([deg, L, drop, out], q) => {
      const P = T.map((t) => V(XA - L * t, Math.cos(deg * D) * 0.026 - drop * Math.sin(t * 2.3) + 0.012 * Math.sin(t * 7 + q * 2 + s) * t, s * (Math.sin(deg * D) * 0.03 + out * Math.sin(t * 1.9))));
      arm(f, cups, { P, r: T.map((t) => 0.0165 * (1 - 0.9 * t ** 1.1)), oral: carry(P, V(0, 0.4, -s)), half: [0, 65, 130], skin: (p, side) => (side > 0.6 ? silver : mix(skin(p, 0), silver, 0.35)), cups: { from: 0.1, to: 0.88, n: 8, size: 0.38, hex: mix(silver, 0xffffff, 0.4), k: 4 } });
    });
  }
  return photo([f.build(true), cups.build(true), ...parts]);
}
