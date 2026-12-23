import { mix, smooth } from '../creatureKit.js';
import { shell } from '../creatureReliefKit.js';
import { Faces, line, strip, zoned } from '../creatureZone.js';
import { FIN } from '../finTag.js';
import { V, fang, pack, rays } from './gape70.js';
import { byHeight, lamp, silver, tubeEye } from './deep71.js';

/**
 * テンガンムネエソ（Argyropelecus hemigymnus）。参照なし型（2026-12-23、第71弾）。数値の表と出典は docs/model/batches/71.md。
 * 全長1、+X が頭。s は吻の先からの距離。体の前半は手斧の刃のように高く薄く、後半（尾部）は体高の1/3ほどに細い。
 */
const P = 1.12; // 断面を少しひし形に寄せて、腹の縁をとがらせる
const B = shell({
  top: [[0, 0.112], [0.006, 0.128], [0.026, 0.145], [0.065, 0.157], [0.13, 0.168], [0.21, 0.185], [0.3, 0.2], [0.37, 0.204], [0.43, 0.194], [0.5, 0.162], [0.58, 0.13], [0.68, 0.106], [0.77, 0.092], [0.825, 0.09]],
  bot: [[0, 0.07], [0.006, 0.02], [0.02, -0.044], [0.05, -0.1], [0.1, -0.156], [0.17, -0.204], [0.24, -0.232], [0.31, -0.242], [0.37, -0.232], [0.415, -0.198], [0.447, -0.13], [0.472, -0.048], [0.502, 0.002], [0.55, 0.019], [0.64, 0.028], [0.77, 0.04], [0.825, 0.038]],
  wid: [[0, 0.018], [0.006, 0.027], [0.026, 0.043], [0.065, 0.055], [0.13, 0.063], [0.21, 0.065], [0.31, 0.06], [0.4, 0.049], [0.472, 0.036], [0.55, 0.027], [0.68, 0.018], [0.77, 0.012], [0.825, 0.005]],
  p: P,
});
const { S } = B;
const Y = byHeight(B, P);

export function tenganmuneeso() {
  const parts = [];
  const fins = [];
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    const back = smooth(44, 20, deg); // 背は暗い
    let c = silver(0x7a8d9c, 0xd6e1e7, 0.58 + 0.16 * Math.sin(s * 58) - 0.2 * smooth(140, 178, deg), h);
    if (s > 0.46) c = mix(c, 0x9aa6ac, 0.55 * smooth(0.46, 0.54, s)); // 尾部は銀が薄い
    return mix(c, mix(0x232b36, 0x3a4552, h), back);
  };
  parts.push(zoned(S, [0, 0.005, 0.015, 0.032, 0.056, 0.088, 0.125, 0.168, 0.214, 0.26, 0.305, 0.35, 0.39, 0.422, 0.448, 0.472, 0.5, 0.54, 0.59, 0.645, 0.705, 0.765, 0.825].map((s) => 0.5 - s), [{ n: 13, to: () => 180, hex: skin }]));

  const f = new Faces();
  const glow = new Faces();
  for (const side of [1, -1]) {
    // 上を向く筒形の目。頭の横にふくらみ、レンズだけが背の線より上に出る
    parts.push(tubeEye(V(0.388, 0.034, side * 0.024), V(0.02, 1, side * 0.1), 0.0445, 0.142, {
      side: (k, i) => mix(mix(0x8fa1ad, 0xc6d3da, k), 0x33404c, i % 2 ? 0.08 : 0.24), collar: 0x10141a, lens: [0x2c5f5c, 0x5fa890, 0xc4ecd2], foot: 0.62,
    }));
    // 口：ほぼ垂直に下がる口の線と、淡いくちびる（下あごが前の縁になる）
    const mouth = [[0.003, 0.108], [0.009, 0.09], [0.018, 0.062], [0.027, 0.032], [0.035, 0]];
    parts.push(line(S, mouth.map(([s, y]) => Y.uv(s, y)), [0.004, 0.011, 0.013, 0.01, 0.003], { hex: 0x1a1518, side, lift: 0.0022 }));
    parts.push(line(S, mouth.map(([s, y]) => Y.uv(s + 0.011, y + 0.004)), [0.002, 0.005, 0.006, 0.006, 0.003], { hex: 0x7d8c96, side, lift: 0.002 }));
    // えらぶたの縁と、前えらぶたの下を向く棘
    const gill = [[0.232, 0.08], [0.248, 0.03], [0.25, -0.03], [0.238, -0.09], [0.212, -0.14]];
    parts.push(line(S, gill.map(([s, y]) => Y.uv(s, y)), [0.002, 0.006, 0.007, 0.006, 0.002], { hex: 0x3d4a55, side, lift: 0.002 }));
    const q = Y.on(0.178, -0.135, side);
    fang(f, q.p, q.p.clone().add(V(-0.012, -0.052, side * 0.012)), 0.0052, V(0, 0, 0), (i, tip) => (tip ? 0xd9e2e6 : 0x9fb0ba), 4);
    // 発光器の上の暗い色素：尾部の正中
    for (const [s0, s1] of [[0.5, 0.545], [0.565, 0.655], [0.73, 0.785]]) {
      const mid = (s) => (B.back(s) * 0.36 + B.belly(s) * 0.64);
      const ss = [0, 1, 2, 3].map((k) => s0 + ((s1 - s0) * k) / 3);
      parts.push(strip(S, ss.map((s, k) => Y.uv(s, mid(s) + (k % 3 ? 0.013 : 0.004))), ss.map((s, k) => Y.uv(s, mid(s) - (k % 3 ? 0.011 : 0.004))), { hex: 0x3b4650, side, lift: 0.0016, k: 2 }));
    }
    // 発光器：黒い筒の下の端が光る。腹の縁に沿って群れに分かれて並ぶ
    const row = (n, s0, s1, up, u, v) => {
      for (let i = 0; i < n; i++) {
        const s = s0 + ((s1 - s0) * i) / Math.max(1, n - 1);
        const y = B.belly(s) + up;
        lamp(f, Y.on(s, y + v * 0.9, side, 0.0022), u * 1.25, v * 1.5, 0x242a3a);
        lamp(f, Y.on(s, y, side, 0.0032), u, v * 0.9, 0x8f9fd8);
        lamp(glow, Y.on(s, y, side, 0.0042), u, v * 0.9, 0x34489c);
      }
    };
    row(6, 0.07, 0.16, 0.056, 0.0052, 0.013); // えらの膜（BR 6）
    row(6, 0.098, 0.188, 0.026, 0.0056, 0.015); // のど（IP 6）
    row(12, 0.212, 0.402, 0.024, 0.0066, 0.02); // 腹の縁（PV 12）
    row(4, 0.502, 0.542, 0.014, 0.0044, 0.0095); // 尻びれの前（VAV 4）
    row(6, 0.57, 0.65, 0.011, 0.005, 0.009); // 尻びれの上（AC1 6）
    row(4, 0.735, 0.782, 0.009, 0.0042, 0.0074); // 尾柄の下（AC2 4）
    for (const [s, y] of [[0.272, 0.02], [0.28, -0.035], [0.29, -0.128], [0.312, -0.134], [0.334, -0.136], [0.356, -0.132], [0.378, -0.122], [0.4, -0.106]]) { // 腹の上の列（OA 2+6）
      lamp(f, Y.on(s, y + 0.008, side, 0.0022), 0.008, 0.014, 0x2a3142);
      lamp(f, Y.on(s, y, side, 0.0032), 0.0062, 0.0085, 0x8f9fd8);
      lamp(glow, Y.on(s, y, side, 0.0042), 0.0062, 0.0085, 0x34489c);
    }
    const o = Y.on(0.06, 0.12, side, 0.004); // 目の前の、レンズへ向く発光器
    lamp(f, o, 0.006, 0.008, 0x8f9fd8);

    // 胸びれ：体側の下寄りから後ろ下へ。腹びれ：腹の後ろの端
    const base = [[0.262, -0.07], [0.266, -0.082], [0.268, -0.094], [0.268, -0.106]].map(([s, y]) => Y.on(s, y, side, -0.002).p.toArray());
    const tips = [[0.162, 0.052], [0.17, 0.024], [0.152, -0.002], [0.112, -0.02]].map(([x, y], i) => [base[i][0] - x, base[i][1] + y, base[i][2] + side * (0.062 - i * 0.006)]);
    const ray = (i) => (i % 2 ? 0x8c9aa2 : 0xc2ccd0);
    fins.push([rays(base, tips, 10, ray, { notch: 0.92 }), FIN.PAIRED, base]);
    const pb = [[0.39, -0.196], [0.399, -0.19], [0.407, -0.182]].map(([s, y]) => Y.on(s, y, side, -0.002).p.toArray());
    const pt = [[0.024, -0.07], [0.05, -0.066], [0.062, -0.042]].map(([x, y], i) => [pb[i][0] - x, pb[i][1] + y, pb[i][2] + side * 0.02]);
    fins.push([rays(pb, pt, 6, ray, { notch: 0.9 }), FIN.PELVIC, pb]);
  }
  // 腹の後ろの端の棘（1本）
  const e = V(0.5 - 0.428, B.belly(0.428) + 0.012, 0);
  fang(f, e, e.clone().add(V(-0.052, -0.03, 0)), 0.0075, V(0, -0.003, 0), (i, tip) => (tip ? 0xe2eaee : 0xa9b8c0), 4);
  const g = glow.build(true);
  g.userData.glow = true;
  parts.push(f.build(true), g);

  // 背びれの前の板：伸びた神経棘（7本）が骨の板になったもの
  const plate = (sg) => [[0.372, 0], [0.386, 0.034], [0.404, 0.052], [0.424, 0.06], [0.444, 0.058], [0.452, 0]].map(([s, h]) => V(0.5 - s, B.back(s) - 0.006 + h, sg * (h ? 0.0018 : 0.004)));
  const k = new Faces();
  for (const sg of [1, -1]) { const R = plate(sg); const c = V(0.5 - 0.416, B.back(0.416) - 0.004, sg * 0.005); for (let i = 0; i < R.length - 1; i++) k.tri(c, R[i], R[i + 1], i % 2 ? 0x55636f : 0x84949e, V(0, 0, sg)); }
  parts.push(k.build(true));

  const ray = (i) => (i % 2 ? 0x7e8c94 : 0xc4ced2);
  const up = (list) => { const at = list.map(([s]) => [0.5 - s, B.back(s) - 0.003, 0]); return [at, at.map((q, i) => [q[0] - list[i][2], q[1] + list[i][1], 0])]; };
  const down = (list) => { const at = list.map(([s]) => [0.5 - s, B.belly(s) + 0.003, 0]); return [at, at.map((q, i) => [q[0] - list[i][2], q[1] - list[i][1], 0])]; };
  const [db, dt] = up([[0.46, 0.08, 0.034], [0.484, 0.1, 0.056], [0.514, 0.078, 0.064], [0.548, 0.042, 0.046]]);
  fins.push([rays(db, dt, 8, ray, { notch: 0.84 }), FIN.DORSAL, db]);
  const [fb, ft] = up([[0.59, 0.008, 0.012], [0.625, 0.022, 0.02], [0.665, 0.02, 0.024], [0.7, 0.006, 0.02]]);
  fins.push([rays(fb, ft, 5, () => 0x9aa8ae, { notch: 1 }), FIN.DORSAL, fb]);
  const [a1, u1] = down([[0.535, 0.054, 0.024], [0.558, 0.058, 0.032], [0.584, 0.046, 0.034]]);
  fins.push([rays(a1, u1, 6, ray, { notch: 0.84 }), FIN.ANAL, a1]);
  const [a2, u2] = down([[0.612, 0.042, 0.026], [0.634, 0.036, 0.028], [0.658, 0.025, 0.026]]);
  fins.push([rays(a2, u2, 5, ray, { notch: 0.84 }), FIN.ANAL, a2]);
  const cb = [[-0.318, 0.093, 0], [-0.325, 0.065, 0], [-0.318, 0.037, 0]];
  const ct = [[-0.49, 0.2, 0], [-0.5, 0.178, 0], [-0.452, 0.122, 0], [-0.418, 0.066, 0], [-0.452, 0.01, 0], [-0.5, -0.046, 0], [-0.49, -0.068, 0]];
  fins.push([rays(cb, ct, 19, ray, { notch: 0.95 }), FIN.CAUDAL, cb]);
  return { parts: pack(parts, fins), mode: 0 };
}
