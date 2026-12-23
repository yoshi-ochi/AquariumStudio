import * as THREE from 'three';
import { mix, smooth } from '../creatureKit.js';
import { V, dir, go, table, limb, leaf, spike, stalkEye, finish, legTag } from '../creatureArthro.js';
import { backbone, segBody, onSeg, walker, whip } from '../creatureLobsterKit.js';
import { cutPaint } from '../creaturePaint.js';
import { segments, claw, reach, joint, flap } from './kit75.js';

/**
 * イソギンチャクエビ Ancylocaris brevicarpalis（第75弾。参照なし型。旧 Periclimenes brevicarpalis）。雌の形。
 * 体長（額角の先 → 尾扇の端）を 1 とし、+X が頭、底が y = 0。
 *
 * | 項目 | 値 | 出典（推＝推定、△＝Gemini の調査だけ） |
 * | 体長 | 1.3〜2.5cm（4cm とする資料もある） | en.wikipedia |
 * | 頭胸甲長 | 抱卵した雌で 5.2〜7.0mm（体長の 1/4 ほど△） | Suzuki & Hayashi 1977（瀬戸臨海実験所報告 24） |
 * | 体色 | ほとんど透明。甲と尾の側に白い斑。雌のほうが大きく、白い斑が多い | en.wikipedia |
 * | 尾扇の眼状斑 | 橙に黒いふち。尾節と、左右2枚ずつの尾肢の後ろ半分に1つずつ（5つ） | en.wikipedia・Kemp 1922（Suzuki & Hayashi の引用） |
 * | 額角 | ほぼまっすぐ。上に 5〜7 歯（多くは6）、下に 1〜2 歯 | △ |
 * | はさみ脚（第2脚） | 左右ほぼ同じ大きさ。腕節はごく短い杯の形、掌は円筒、指は掌と同じか短い | △（種小名は「短い腕節」） |
 * | 脚の色 | 透明で、関節と指に青紫の帯 | △（青い模様とする資料もある） |
 * | 白い斑の位置 | 甲の背、第3腹節の背、側板 | △。大きさは推 |
 * | 体高・脚とはさみの長さ・触角・透けて見える内臓の色 | ― | 推 |
 */
const GLASS = 0xd6e8f0; const EDGE = 0xb4cfde; // この2色の面だけが透ける（glassOut）
const WHITE = 0xfbfcfa; const PURPLE = 0x6a3fa6; const ORANGE = 0xf08a2c; const BLACK = 0x1c1226; const GUT = 0xc99a78;

const PALM = [[0, -0.05, 0.05, 0.048], [0.07, -0.085, 0.085, 0.078], [0.14, -0.092, 0.092, 0.085], [0.46, -0.1, 0.1, 0.09], [0.54, -0.098, 0.03, 0.08], [0.62, -0.09, -0.01, 0.05], [0.84, -0.062, -0.012, 0.032], [1, -0.026, -0.008, 0.008]];
const DACT = [[-0.03, -0.045, 0.045, 0.055], [0.08, -0.042, 0.042, 0.046], [0.3, -0.032, 0.03, 0.03], [0.47, -0.024, -0.006, 0.008]];

/** 部品の三角形を、透ける色（GLASS・EDGE）とそれ以外に分ける。面の向きをそろえた後で使う（脚の印もそのまま写す） */
function glassOut(g) {
  const c = g.attributes.color;
  const keys = [GLASS, EDGE].map((h) => new THREE.Color(h));
  const pick = [[], []];
  for (let i = 0; i < c.count; i += 3) pick[keys.some((k) => Math.abs(k.r - c.getX(i)) + Math.abs(k.g - c.getY(i)) + Math.abs(k.b - c.getZ(i)) < 1e-4) ? 1 : 0].push(i, i + 1, i + 2);
  return pick.flatMap((idx, glass) => {
    if (!idx.length) return [];
    const out = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, new THREE.Float32BufferAttribute(idx.flatMap((i) => Array.from(a.array.subarray(i * a.itemSize, (i + 1) * a.itemSize))), a.itemSize));
    Object.assign(out.userData, g.userData, glass ? { clear: true, opacity: 0.4 } : {});
    return [out];
  });
}

export function isoginchakuebi(c, { solid }) {
  const B = backbone(0.42, -0.335, 0.175, (s) => -9 * smooth(0.22, 0.06, s) + 38 * smooth(-0.03, -0.17, s) - 14 * smooth(-0.22, -0.33, s));
  const abd = [0.13, 0.078, 0.01, -0.082, -0.14, -0.19, -0.33];
  const size = table([[-0.33, 0.021, 0.024, 0.021], [-0.19, 0.029, 0.036, 0.031], [-0.11, 0.041, 0.054, 0.044], [-0.036, 0.051, 0.07, 0.056], [0.044, 0.055, 0.068, 0.062], [0.13, 0.057, 0.066, 0.064]]);
  const shell = table([[0.133, 0.056, 0.064, 0.064], [0.19, 0.063, 0.07, 0.074], [0.26, 0.063, 0.068, 0.075], [0.33, 0.053, 0.055, 0.062], [0.385, 0.036, 0.036, 0.04], [0.42, 0.015, 0.017, 0.017]]);
  const st = [...[0.42, 0.4, 0.37, 0.33, 0.29, 0.25, 0.21, 0.17, 0.133].map((s) => [s, ...shell(s), 'c']), ...segments(abd, size)];
  let body = segBody(B, st, (k, i, s, tag) => (tag === 'edge' && k < 6 ? EDGE : GLASS), { N: 12, pow: 0.95 });
  // 白い鞍形の斑：甲の背、第3腹節の背（一番大きい）、第5〜6腹節の背
  const saddles = [[0.232, 0.066, 0.068], [-0.036, 0.052, 0.074], [-0.2, 0.026, 0.036]].map(([s, hx, hy]) => [B.place(s, size(Math.min(0.13, s))[1] * 0.95), hx, hy]);
  body = cutPaint(body, (p) => Math.max(...saddles.map(([m, hx, hy]) => 1 - ((p.x - m[0]) / hx) ** 2 - (Math.max(0, m[1] - p.y) / hy) ** 2)), WHITE, 1);
  const parts = [body];
  const tags = [];

  // 透けて見える中身：甲の中の内臓と、背に沿って尾へ通る消化管
  parts.push(limb([B.place(0.35, 0.004), B.place(0.29, 0.016), B.place(0.21, 0.016), B.place(0.15, 0.022)], [[0.012, 0.012], [0.03, 0.032], [0.032, 0.034], [0.008, 0.009]], (j) => mix(GUT, 0x8c5a48, 0.2 * j), { n: 6, steps: 5 }));
  parts.push(limb([0.16, 0.08, 0.0, -0.08, -0.16, -0.24, -0.32].map((s) => B.place(s, size(s)[1] * 0.52)), [0.0068, 0.004], () => mix(GUT, 0x8c5a48, 0.4), { n: 4, steps: 7 }));

  // 額角：上に6歯、下に1歯
  const R = (l, u = 0) => { const p = B.place(0.385, 0.036); return [p[0] + l, p[1] + 0.06 * l + u, 0]; };
  parts.push(limb([R(-0.05, -0.002), R(0.03), R(0.125, 0.002)], [[0.0075, 0.01], [0.005, 0.0125], [0.0008, 0.0012]], (j) => (j > 1 ? WHITE : EDGE), { n: 4, steps: 4 }));
  for (let m = 0; m < 6; m++) parts.push(spike(solid, R(-0.03 + m * 0.024, 0.0095 - m * 0.0009), [0.9, 1, 0], 0.0042, 0.015, m % 2 ? WHITE : EDGE));
  parts.push(spike(solid, R(0.075, -0.007), [0.9, -1, 0], 0.0038, 0.012, WHITE));

  for (const z of [-1, 1]) {
    // 側板：第1〜3節は丸く広く、白い斑がつく
    abd.slice(0, 5).forEach((a, q) => {
      const s = (a + abd[q + 1]) / 2;
      const [w, , low] = size(s);
      parts.push(flap(B, s, -0.012, w * 0.93, z, low + [0.012, 0.018, 0.016, 0.004, 0][q], [0.038, 0.046, 0.042, 0.03, 0.026][q], (j) => (j && q !== 3 ? WHITE : GLASS), 0.12));
    });
    parts.push(...stalkEye(solid, B.place(0.395, 0.006, z * 0.014), B.place(0.428, 0.02, z * 0.041), 0.0155, 0x241a2c, WHITE));

    // 第1触角・触角鱗片・第2触角
    const F0 = B.place(0.42, -0.004, z * 0.013);
    const F = [F0[0] + 0.062, F0[1] + 0.006, z * 0.02];
    parts.push(limb([F0, F], [0.0078, 0.0056], (j) => (j === 2 ? PURPLE : EDGE), { n: 4, steps: 4 }));
    for (const [dx, dy, dz] of [[0.13, 0.1, 0.05], [0.16, 0.03, 0.08]]) parts.push(limb([F, [F[0] + dx * 0.55, F[1] + dy * 0.4, F[2] + z * dz * 0.4], [F[0] + dx, F[1] + dy, F[2] + z * dz]], [0.0036, 0.003, 0.001], () => WHITE, { n: 3, steps: 4 }));
    parts.push(limb([B.place(0.4, -0.016, z * 0.026), B.place(0.45, -0.014, z * 0.038), B.place(0.51, -0.006, z * 0.036)], [[0.014, 0.004], [0.017, 0.004], [0.006, 0.002]], () => GLASS, { n: 4 }));
    const T = B.place(0.43, -0.026, z * 0.028);
    parts.push(limb([B.place(0.385, -0.022, z * 0.024), T], [0.009, 0.006], () => EDGE, { n: 4 }));
    parts.push(whip([T, [T[0] + 0.12, T[1] + 0.08, z * 0.08], [T[0] + 0.17, T[1] + 0.2, z * 0.2], [T[0] + 0.06, T[1] + 0.29, z * 0.34], [T[0] - 0.2, T[1] + 0.3, z * 0.42]], 0.0044, 0.0013, () => WHITE, { n: 3, steps: 12 }));

    // 第1脚：細く、先に小さなはさみ
    const P1 = reach(B.place(0.3, -0.06, z * 0.03), [[36, -22, 0.09], [22, 22, 0.075], [10, -18, 0.07], [6, -22, 0.03]], z);
    parts.push(limb(P1, [0.0066, 0.0058, 0.0052, 0.0052, 0.001], (j) => (j % 3 === 2 ? PURPLE : GLASS), { n: 4, steps: 10 }));
    // 第2脚（はさみ脚）：腕節はごく短い杯の形。関節・掌・指に紫の帯
    const A = reach(B.place(0.265, -0.062, z * 0.036), [[50, -12, 0.05], [42, 10, 0.105], [24, 16, 0.032]], z);
    const ring = (j, i, t) => (t > 0.74 ? PURPLE : GLASS);
    parts.push(joint(A[0], A[1], 0.0095, 0.0098, ring, 5), joint(A[1], A[2], 0.0095, 0.012, ring, 5), limb([A[2], A[3]], [0.0085, 0.0165], () => WHITE, { n: 6 }));
    parts.push(...claw(A[3], dir(2, 2, z), [0, 1, -z * 0.7], { len: 0.27, palm: PALM, dact: DACT, hinge: [0.5, 0.055], gape: 12, n: 6,
      hexFn: (d, t) => (d ? (t < 0.05 || t > 0.32 ? PURPLE : WHITE) : t < 0.05 ? EDGE : t < 0.12 || (t > 0.48 && t < 0.6) || t > 0.88 ? PURPLE : t > 0.6 ? WHITE : GLASS) }).parts);

    // 第3〜5脚：細い歩脚。関節に紫の帯
    [[0.23, 66, 1.0], [0.19, 94, 1.02], [0.155, 124, 1.0]].forEach(([s, yaw, k], q) => {
      const hip = B.place(s, -0.062, z * 0.036);
      const { parts: l } = walker(hip, [[yaw, 2, 0.026 * k], [yaw, 24, 0.115 * k], [yaw + 4, -24, 0.05 * k], [yaw + 6, 0, 0.12 * k], [yaw + 6, 0, 0.02 * k]], [0.0088, 0.0086, 0.0076, 0.0064, 0.005, 0.001], z,
        (m, t) => (m === 4 ? PURPLE : m === 0 ? EDGE : t > 0.74 && m < 3 ? PURPLE : m === 2 ? WHITE : GLASS), { n: 4, steps: 5 });
      parts.push(...l);
      for (const p of l) tags.push(legTag(p, q + (z > 0 ? 0 : 1), hip, 0.24 * k));
    });
    // 腹肢
    for (let q = 0; q < 5; q++) { const a = B.place((abd[q] + abd[q + 1]) / 2, -0.045 + q * 0.005, z * 0.016); parts.push(limb([a, go(a, [-0.35, -0.9, z * 0.15], 0.052 - q * 0.005)], [[0.003, 0.012], [0.0015, 0.006]], () => GLASS, { n: 4 })); }
  }

  // 尾扇：5枚それぞれの後ろ半分に、黒いふちの橙の眼状斑
  const fin = (a, b, w, wdir, spot) => {
    let g = leaf(a, b, [[w * 0.5, w * 0.5], [w * 0.85, w * 0.85], [w, w], [w * 0.98, w * 0.98], [w * 0.62, w * 0.62]], wdir, 0.006, (j) => (j === 3 ? WHITE : GLASS));
    const m = V(a).lerp(V(b), 0.63);
    const axis = V(b).sub(V(a)).normalize();
    const far = (p) => { const d = p.clone().sub(m); const l = d.dot(axis); return Math.hypot(l / 1.25, Math.sqrt(Math.max(0, d.lengthSq() - l * l))); };
    g = cutPaint(g, (p) => spot - far(p), BLACK, 1);
    return cutPaint(g, (p) => spot * 0.66 - far(p), ORANGE, 0);
  };
  const root = B.place(-0.325, 0.004);
  const back = (deg, z, l, up) => go(root, dir(180 - deg, up, z), l);
  parts.push(fin(root, back(0, 1, 0.165, 2), 0.027, [0, 0, 1], 0.019));
  for (const z of [-1, 1]) for (const [deg, l, w, up, tilt] of [[25, 0.175, 0.034, 0, 0.3], [54, 0.17, 0.036, -3, 0.5]]) {
    const a = [root[0] + 0.004, root[1] - 0.004, z * 0.014];
    const b = back(deg, z, l, up);
    const r = (deg * Math.PI) / 180;
    parts.push(fin(a, b, w, [-Math.sin(r), -tilt, -z * Math.cos(r)], 0.0225));
  }
  return finish(parts, tags).flatMap(glassOut);
}
