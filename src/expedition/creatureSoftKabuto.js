import { mix, smooth } from './creatureKit.js';
import { curve, hash3 } from './creatureHerpKit.js';
import { Faces, V } from './creatureZone.js';
import { eyeRings } from './creatureCephKit.js';
import { thorns } from './creatureSpineKit.js';
import { limb, leaf, finish } from './creatureArthro.js';

/**
 * カブトガニ Tachypleus tridentatus（第49弾で一から作り直した。参照なし型。雌の成体）。全長1、+X が頭、海底が y = 0。
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 全長：尾剣：前体の幅 | 66.5 : 34.5 : 31 cm（雌の平均）→ 尾剣 0.52・幅 0.466 | Wikipedia「Tachypleus tridentatus」（本文を確認） |
 * | 前体 | なめらかなドーム。後ろの両角が尖って伸びる（頬棘）。左右の隆起線に複眼1対、中央に単眼1対 | Wikipedia「カブトガニ」（本文を確認） |
 * | 前の縁 | 雌は丸い（雄は中央が突き出て、左右にくぼみ） | 同上 |
 * | 後体 | 後ろが狭まる台形。縁に6対の可動棘、雌は後ろの3対が小さい。後ろの端の背に3本の小さな棘 | 同上 |
 * | 下の面 | 鋏角1対と歩脚5対、蓋板6対 | 同上 |
 * | 前体長：後体長 | 全長の 27%：21%（雌、パラワンの標本群の平均） | Gemini の調べ（本文は未確認） |
 * | 正中稜の3つの小棘、筋の付くくぼみ6対、尾剣の断面は三角 | — | 同上 |
 * 推定：甲の高さ、頬棘の長さ、眼と稜の位置、色のむら。
 *
 * 甲は、正中の点から縁の点へ引いた「肋」を並べて1枚の面にする。肋の上の位置は r（0 正中 → 1 縁）。r = 0.5 が隆起線
 */
const RS = [0, 0.09, 0.24, 0.4, 0.5, 0.6, 0.74, 0.87, 0.96, 1];
const cloth = (x, y, z) => hash3(x * 1.7, y, Math.abs(z)) - 0.5;

/** 肋の表 [正中 x, 縁 x, 縁 z, 曲がり] を、細かさ steps で引く */
function plate({ ribs, steps, rs, top, low, hex, under, exact = false, wall = null }) {
  const n = ribs.length - 1;
  const C = [0, 1, 2, 3].map((k) => curve(ribs.map((q, i) => [i / n, q[k]])));
  const at = (t, r, s, fn) => {
    const i = Math.min(n - 1, Math.floor(t * n + 1e-6));
    const [m, x, z, p] = exact ? ribs[i].map((v, k) => v + (ribs[i + 1][k] - v) * (t * n - i)) : C.map((f) => f(t));
    const px = m + (x - m) * r ** p;
    return V(px, fn(r, t, px, z * r), s * z * r);
  };
  const f = new Faces();
  const sheet = (list, fn, paint, up) => {
    for (const s of [1, -1]) {
      const P = Array.from({ length: steps + 1 }, (_, j) => list.map((r) => at(j / steps, r, s, fn)));
      for (let j = 0; j < steps; j++) for (let i = 0; i < list.length - 1; i++) {
        const [a, b, c, d] = [P[j][i], P[j + 1][i], P[j][i + 1], P[j + 1][i + 1]];
        const [r, t] = [(list[i] + list[i + 1]) / 2, (j + 0.5) / steps];
        const one = (p, q, o) => { const g = p.clone().add(q).add(o).divideScalar(3); f.tri(p, q, o, paint(r, t, g), V(0, up, 0)); };
        if ((i + j) % 2) one(a, b, c), one(c, b, d);
        else one(a, b, d), one(a, d, c);
      }
    }
  };
  sheet(rs, top, hex, 1);
  sheet([1, 0.94, 0.7, 0.35, 0], low, under, -1);
  // 後ろの端：上の面と下の面のあいだをふさぐ（後ろから甲の中が見えないように）
  for (const s of wall ? [1, -1] : []) for (let i = 0; i < rs.length - 1; i++) {
    const [a, b, c, d] = [at(1, rs[i], s, top), at(1, rs[i + 1], s, top), at(1, rs[i], s, wall), at(1, rs[i + 1], s, wall)];
    for (const q of [[a, b, c], [c, b, d]]) f.tri(...q, under(1, 1, q[1]), V(-1, 0, 0));
  }
  const on = (t, r, s) => {
    const p = at(t, r, s, top);
    const e = 0.02;
    const n1 = at(Math.min(1, t + e), r, s, top).sub(at(Math.max(0, t - e), r, s, top)).cross(at(t, Math.min(1, r + e), s, top).sub(at(t, Math.max(0, r - e), s, top))).normalize();
    if (n1.y < 0) n1.negate();
    return { p, n: n1 };
  };
  return { g: f.build(true), on };
}

/* ---- 前体 ---- */
const PRO = [ // 前の中央 → 頬棘の先
  [0.452, 0.5, 0, 1], [0.44, 0.496, 0.052, 1], [0.424, 0.481, 0.104, 1], [0.402, 0.453, 0.153, 1], [0.376, 0.411, 0.194, 1.1],
  [0.348, 0.358, 0.222, 1.3], [0.32, 0.3, 0.233, 1.6], [0.293, 0.243, 0.229, 2.1], [0.268, 0.19, 0.216, 2.9], [0.25, 0.146, 0.198, 4], [0.243, 0.112, 0.184, 5.4],
];
const PRO_Y = curve([[0, 0.074], [0.12, 0.088], [0.3, 0.107], [0.55, 0.122], [0.8, 0.12], [1, 0.106]]); // 正中の高さ
const bump = (r, c, w) => Math.exp(-(((r - c) / w) ** 2));
const proTop = (r, t) => {
  const rim = 0.013;
  const dome = Math.max(0, 1 - r ** 2.1) ** 0.8;
  const ridge = 0.0085 * bump(r, 0.5, 0.07) * smooth(0.1, 0.42, t); // 隆起線
  const keel = 0.006 * bump(r, 0, 0.07) * smooth(0.05, 0.3, t);
  const groove = -0.005 * bump(r, 0.27, 0.12) * smooth(0.35, 0.8, t);
  const lip = 0.0028 * bump(r, 0.96, 0.03); // 縁の細い盛り上がり
  return rim + (PRO_Y(t) - rim) * dome + ridge + keel + groove + lip;
};
const proLow = (r, t) => (r > 0.97 ? 0.013 : r > 0.9 ? 0.0085 : 0.012 + (PRO_Y(t) * 0.62 - 0.012) * (1 - r) ** 0.6);

/* ---- 後体 ---- */
const OP_EDGE = [[0.232, 0.118], [0.214, 0.153], [0.2, 0.16], [0.176, 0.157], [0.15, 0.149], [0.122, 0.138], [0.094, 0.123], [0.066, 0.104], [0.036, 0.082], [0.012, 0.062]];
/** 縁：可動棘の付け根のくぼみと、その間の小さな固定の棘 */
const OP = (() => {
  const E = [0, 1].map((k) => curve(OP_EDGE.map((q, i) => [i / 9, q[k]])));
  const rows = [[0.275, 0.272, 0.05, 1], [0.272, 0.262, 0.1, 1]];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const tooth = i > 1 && i < 14 ? (i % 2 ? -0.004 : 0.0045) : 0;
    rows.push([0.248 - 0.176 * t, E[0](t) - tooth * 0.7, E[1](t) + tooth, 1 + 0.5 * t]);
  }
  rows.push([0.07, 0.032, 0.036, 1.6], [0.068, 0.052, 0.018, 1.4]); // 尾剣の付け根のくぼみ
  return rows;
})();
const nOP = OP.length - 1;
const OP_Y = curve([[0, 0.096], [0.2, 0.094], [0.5, 0.078], [0.8, 0.056], [1, 0.045]]);
const opTop = (r, t) => {
  const h = OP_Y(t);
  const shelf = 0.016 + 0.012 * (1 - r); // 縁の平たい棚
  const lobe = Math.max(0, 1 - (r / 0.8) ** 2) ** 0.75;
  return shelf + (h - 0.028) * lobe + 0.006 * bump(r, 0, 0.08) - 0.004 * bump(r, 0.42, 0.08) * smooth(0.02, 0.2, t);
};

export function kabuto(c, { solid }) {
  const { body, belly, fin } = c.colors;
  const pale = c.mark ?? belly;
  const dark = mix(body, 0x241c12, 0.5);
  const shade = (base, g, k = 0.12) => { const h = cloth(g.x, g.y, g.z); return mix(base, h > 0 ? pale : dark, Math.abs(h) * k * 2); };
  const under = (r, t, g) => shade(r > 0.82 ? mix(body, belly, 0.45) : mix(belly, 0x4a3826, 0.42), g, 0.08);
  const P = plate({
    ribs: PRO, steps: 15, rs: RS, top: proTop, low: proLow, under, wall: (r) => 0.013 + 0.02 * (1 - r),
    hex: (r, t, g) => {
      if (r > 0.95) return shade(mix(dark, body, 0.25), g, 0.08);
      if (r < 0.05 || Math.abs(r - 0.5) < 0.06) return shade(mix(body, pale, 0.32), g); // 正中と隆起線は、すれて少し淡い
      return shade(mix(body, dark, 0.3 * bump(r, 0.27, 0.12) + 0.22 * smooth(0.7, 0.95, r)), g);
    },
  });
  const O = plate({
    ribs: OP, steps: nOP, exact: true, rs: [0, 0.1, 0.26, 0.42, 0.6, 0.78, 0.9, 1], top: opTop, under,
    low: (r, t) => (r > 0.9 ? 0.014 : 0.018 + OP_Y(t) * 0.3 * (1 - r)),
    hex: (r, t, g) => shade(r > 0.86 ? mix(dark, body, 0.5) : r < 0.06 ? mix(body, pale, 0.32) : mix(body, dark, (0.2 + 0.5 * (Math.floor(t * nOP) % 2)) * bump(r, 0.42, 0.1)), g),
  });
  const parts = [P.g, O.g];
  const list = [];
  const amber = mix(fin, pale, 0.7);
  // 可動棘6対（雌は後ろの3対が小さい）
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const [, x, z] = OP[2 + 3 + k * 2];
    const a = (143 + k * 1.5) * (Math.PI / 180);
    list.push({ p: V(x + 0.004, 0.0165, s * (z - 0.003)), n: V(0, 1, 0), dir: V(Math.cos(a), 0.02, s * Math.sin(a)), len: k < 3 ? 0.07 - k * 0.004 : 0.03 - (k - 3) * 0.002, w: k < 3 ? 0.0085 : 0.0065, hex: k % 2 ? amber : mix(amber, dark, 0.18), flat: 0.8 });
  }
  // 正中の稜の棘と、後ろの端の3本
  for (const [t, len] of [[0.42, 0.009], [0.66, 0.011], [0.93, 0.011]]) { const q = P.on(t, 0, 1); list.push({ p: q.p, n: V(0, 1, 0), dir: V(-1, 0.55, 0), len, w: 0.004, hex: dark }); }
  for (const [t, len] of [[0.16, 0.012], [0.5, 0.012]]) { const q = O.on(t, 0, 1); list.push({ p: q.p, n: V(0, 1, 0), dir: V(-1, 0.6, 0), len, w: 0.004, hex: dark }); }
  const end = O.on(0.93, 0, 1).p;
  for (const z of [-1, 0, 1]) list.push({ p: V(end.x - (z ? 0.012 : 0), end.y - (z ? 0.006 : 0), z * 0.022), n: V(0, 1, 0), dir: V(-1, 0.75, z * 0.12), len: z ? 0.016 : 0.02, w: 0.0052, hex: dark });
  // 隆起線の棘：眼の後ろと後ろの端
  for (const s of [-1, 1]) for (const t of [0.86]) { const q = P.on(t, 0.5, s); list.push({ p: q.p, n: q.n, dir: V(-1, 0.45, 0), len: 0.011, w: 0.0042, hex: dark }); }
  parts.push(thorns(list));
  for (const s of [-1, 1]) {
    // 複眼：隆起線の外の面に埋まる、低い楕円
    const e = P.on(0.6, 0.53, s);
    const n = e.n.clone().add(V(0, 0, s * 0.35)).normalize();
    parts.push(eyeRings(e.p.clone().addScaledVector(n, -0.001), n, [[0.0105, 0, mix(body, dark, 0.5)], [0.0085, 0.0034, 0x2b241b], [0.005, 0.0052, 0x17130f]], { k: 9, stretch: 1.6 }));
    const m = P.on(0.3, 0.045, s); // 単眼
    parts.push(eyeRings(m.p, m.n, [[0.0028, 0, dark], [0.0016, 0.0012, 0x1c1712]], { k: 6 }));
  }
  // 尾剣：断面が三角の長い剣。上の稜に細かな棘
  const tx = curve([[0, 0.062], [1, -0.5]]);
  const ty = curve([[0, 0.032], [0.3, 0.031], [0.7, 0.02], [1, 0.008]]);
  const tw = curve([[0, 0.0165], [0.06, 0.0185], [0.25, 0.0135], [0.6, 0.0085], [0.93, 0.0036], [1, 0.0006]]);
  const f = new Faces();
  const ring = (t) => { const [x, y, w] = [tx(t), ty(t), tw(t)]; return [V(x, y + w * 0.95, 0), V(x, y - w * 0.15, w), V(x, y - w * 0.62, 0), V(x, y - w * 0.15, -w)]; };
  const T = [0, 0.04, 0.12, 0.22, 0.33, 0.45, 0.57, 0.69, 0.81, 0.92, 1];
  for (let j = 0; j < T.length - 1; j++) {
    const [A, B, mid] = [ring(T[j]), ring(T[j + 1]), V((tx(T[j]) + tx(T[j + 1])) / 2, ty((T[j] + T[j + 1]) / 2), 0)];
    for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4;
      const out = A[i].clone().add(B[k]).multiplyScalar(0.5).sub(mid);
      const hex = shade(mix(i === 1 || i === 2 ? mix(body, belly, 0.3) : body, dark, 0.25 + 0.3 * T[j]), out.clone().add(mid), 0.16);
      f.tri(A[i], B[i], A[k], hex, out); f.tri(A[k], B[i], B[k], hex, out);
    }
  }
  parts.push(f.build(true));
  parts.push(thorns(Array.from({ length: 13 }, (_, i) => { const t = 0.1 + i * 0.055; return { p: V(tx(t), ty(t) + tw(t) * 0.9, 0), n: V(0, 1, 0), dir: V(-1, 0.5, 0), len: 0.0066, w: 0.0018, hex: dark }; })));
  // 下の面：鋏角・歩脚5対・蓋板
  const horn = mix(belly, 0x7a5a3a, 0.2);
  for (const s of [-1, 1]) {
    parts.push(limb([[0.385, 0.032, s * 0.008], [0.41, 0.02, s * 0.014], [0.418, 0.012, s * 0.012]], [0.006, 0.006, 0.002], () => horn, { n: 4 }));
    for (let k = 0; k < 5; k++) {
      const x = 0.375 - k * 0.027;
      const back = (k - 1.6) * 0.01;
      const w = [0.092, 0.112, 0.122, 0.12, 0.112][k];
      parts.push(limb([[x, 0.042, s * 0.018], [x - back * 0.4 + 0.004, 0.046, s * (w * 0.52)], [x - back * 1.2, 0.034, s * w * 0.88], [x - back * 1.9, 0.004, s * w]], [0.0095, 0.0088, 0.0066, k === 4 ? 0.0055 : 0.0018], (j) => mix(horn, belly, j % 2 ? 0.3 : 0), { n: 5, steps: 6 }));
      if (k < 4) parts.push(limb([[x - back * 1.4, 0.024, s * w * 0.93], [x - back * 1.7 + 0.008, 0.006, s * w * 0.95]], [0.0038, 0.0012], () => horn, { n: 3 }));
    }
    for (let k = 0; k < 4; k++) parts.push(leaf([0.222 - k * 0.034, 0.024 - k * 0.002, s * 0.052], [0.172 - k * 0.034, 0.012, s * 0.046], [[0.05, 0.05], [0.052, 0.052], [0.044, 0.044]].map((q) => q.map((v) => v * (1 - k * 0.12))), [0, 0, 1], 0.003, (j) => mix(horn, belly, 0.25 + 0.2 * j)));
  }
  return finish(parts);
}
