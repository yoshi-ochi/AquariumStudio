import { mix, smooth } from '../creatureKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { shell } from '../creatureReliefKit.js';
import { Faces, line, strip, zoned } from '../creatureZone.js';
import { FIN } from '../finTag.js';
import { V, crest, fang, hide, pack, rays } from './gape70.js';
import { byHeight, lamp, thread } from './deep71.js';

/**
 * オオクチホシエソ（Malacosteus niger）。参照なし型（2026-12-23、第71弾）。数値の表と出典は docs/model/batches/71.md。
 * 全長1、+X が頭。s は吻の先からの距離。下あごは骨の枠だけで、口の底に膜が無い（枠のあいだから向こうが見える）。
 */
const B = shell({
  top: [[0, 0.014], [0.005, 0.026], [0.018, 0.041], [0.045, 0.054], [0.09, 0.061], [0.14, 0.063], [0.24, 0.065], [0.36, 0.063], [0.5, 0.055], [0.64, 0.042], [0.76, 0.026], [0.84, 0.0175], [0.88, 0.0165]],
  bot: [[0, 0.002], [0.005, -0.006], [0.018, -0.011], [0.045, -0.014], [0.09, -0.019], [0.14, -0.026], [0.175, -0.037], [0.21, -0.055], [0.25, -0.066], [0.36, -0.068], [0.5, -0.059], [0.64, -0.044], [0.76, -0.026], [0.84, -0.0165], [0.88, -0.0155]],
  wid: [[0, 0.01], [0.005, 0.02], [0.018, 0.031], [0.045, 0.04], [0.09, 0.045], [0.14, 0.046], [0.24, 0.045], [0.36, 0.042], [0.5, 0.036], [0.64, 0.027], [0.76, 0.0145], [0.84, 0.0075], [0.88, 0.003]],
});
const { S } = B;
const Y = byHeight(B);
const X = (s) => 0.5 - s;

/** 下あごの骨の芯（k は 0 あごの関節 → 1 先端）。関節は頭の後ろの端、先は吻の下へ大きく開く */
const JAW = [[0.196, -0.036, 0.0425], [0.145, -0.085, 0.044], [0.09, -0.131, 0.036], [0.04, -0.169, 0.02], [0.008, -0.186, 0.0026]];
const jawAt = (k, side) => { const q = k * (JAW.length - 1); const i = Math.min(JAW.length - 2, Math.floor(q)); const [a, b] = [JAW[i], JAW[i + 1]]; const m = a.map((v, j) => v + (b[j] - v) * (q - i)); return V(X(m[0]), m[1], side * m[2]); };

export function ookuchihoshieso() {
  const parts = [];
  const fins = [];
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    const c = hide(0x121113, 0x403d45, 0.24 + 0.34 * smooth(80, 8, deg) + 0.1 * Math.sin(s * 40 + deg * 0.04), h);
    return s < 0.2 ? mix(c, mix(0x4a2528, 0x2a1416, h), smooth(112, 138, deg)) : c; // 口の天井
  };
  parts.push(zoned(S, [0, 0.004, 0.012, 0.026, 0.045, 0.07, 0.1, 0.13, 0.16, 0.185, 0.21, 0.24, 0.285, 0.34, 0.4, 0.46, 0.52, 0.58, 0.64, 0.7, 0.76, 0.82, 0.88].map(X), [{ n: 10, to: () => 180, hex: skin }]));

  const f = new Faces();
  const glow = new Faces();
  const tooth = (i, tip) => (tip ? 0xf0f2f1 : [0xb4b8ba, 0xdadcdc, 0xc6caca, 0xe2e4e4][i]);
  const bone = (k, i) => mix(0x2a272d, 0x5a5560, 0.25 + 0.5 * hash3(k, i, 2));
  for (const side of [1, -1]) {
    // 下あごの骨：縦に平たい棒。左右が先端で合わさる
    parts.push(thread(JAW.map((_, i) => jawAt(i / 4, side).toArray()), [[0.0125, 0.0048], [0.0118, 0.0046], [0.0108, 0.0044], [0.0105, 0.0046], [0.0115, 0.0055]], 12, bone, 6));
    // 上あごの骨：吻の先から関節まで、頭の下の縁に沿う
    parts.push(thread([[0.004, -0.001, 0.008], [0.03, -0.01, 0.03], [0.08, -0.018, 0.0425], [0.14, -0.027, 0.0455], [0.198, -0.04, 0.043]].map(([s, y, z]) => [X(s), y, side * z]), [[0.005, 0.004], [0.0062, 0.0042], [0.0062, 0.0042], [0.007, 0.0044], [0.0085, 0.0046]], 9, bone, 5));
    // 下あごの歯：1本の大きな牙と、その後ろの小さい歯の組が5つ
    const d = V(0.13, 0.98, 0);
    const bite = (k, l) => { const p = jawAt(k, side).add(V(0.005, 0.0085, 0)); fang(f, p, p.clone().addScaledVector(d, l).add(V(-l * 0.2, 0, -side * l * 0.12)), 0.0012 + l * 0.055, V(l * 0.12, 0, 0), tooth, 3); };
    [[0.955, 0.05], [0.8, 0.036], [0.63, 0.03], [0.46, 0.024], [0.3, 0.018]].forEach(([k, l]) => { bite(k, l); for (const j of [1, 2, 3]) bite(k - 0.036 * j, l * (0.42 - j * 0.05)); });
    for (const [s, l] of [[0.006, 0.024], [0.018, 0.034], [0.034, 0.016], [0.05, 0.02], [0.068, 0.012], [0.086, 0.014], [0.112, 0.01]]) { // 上あごの歯
      const q = Y.on(s, B.belly(s) + 0.004, side, 0.001).p.add(V(0, -0.004, 0));
      fang(f, q, q.clone().add(V(-l * 0.22, -l, -side * l * 0.1)), 0.0012 + l * 0.05, V(l * 0.1, 0, 0), tooth, 3);
    }

    // 目：大きく、やや前を向く
    const e = Y.on(0.062, 0.029, side, 0.0006);
    e.n.add(V(0.35, 0, 0)).normalize();
    parts.push(eyeRings(e.p, e.n, [[0.0255, -0.005, 0x1f1c21], [0.0222, 0.0036, 0x3f464f], [0.0172, 0.006, 0x66717b], [0.0118, 0.0074, 0x0a0a0c]], { k: 12, glint: 0.003 }));
    // 赤い発光器：目の下の、しずく形の大きな器官。緑の発光器：目の後ろの卵形
    const drop = [[0.05, 0.0012], [0.058, 0.0052], [0.07, 0.0076], [0.083, 0.0076], [0.094, 0.0052], [0.103, 0.0012]];
    const mid = (s) => -0.0035 - 0.012 * (s - 0.05) + 0.9 * (s - 0.076) ** 2 * 8;
    const patch = (k, hex, lift, to) => {
      const g = strip(S, drop.map(([s, w]) => Y.uv(s, mid(s) + w * k)), drop.map(([s, w]) => Y.uv(s, mid(s) - w * k)), { hex, side, lift, k: 2 });
      if (!to) return parts.push(g);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i += 3) to.tri(...[0, 1, 2].map((j) => V(p.getX(i + j), p.getY(i + j), p.getZ(i + j))), hex);
      return 0;
    };
    patch(1.25, 0x1a0c0e, 0.0036);
    patch(1, 0xc8281e, 0.005);
    patch(0.92, 0x8a1408, 0.0062, glow);
    const po = Y.on(0.114, 0.022, side, 0.0005);
    parts.push(eyeRings(po.p, po.n, [[0.0118, 0, 0x101410], [0.0094, 0.0026, 0x2f9a54], [0.006, 0.0038, 0x7be08e]], { k: 9, stretch: 1.25 }));
    const pg = Y.on(0.114, 0.022, side, 0.0062);
    lamp(glow, pg, 0.0098, 0.0076, 0x146a2c);
    lamp(glow, Y.on(0.092, 0.006, side, 0.004), 0.003, 0.003, 0x7a1a10); // 目と赤い発光器のあいだの小さな点

    // 青い発光器：腹側の2列と、頭と体に散る細かい点
    const dot = (s, y, r, hex) => { lamp(f, Y.on(s, y, side, 0.0012), r, r, 0x55659c); lamp(glow, Y.on(s, y, side, 0.002), r, r, hex); };
    for (let i = 0; i < 21; i++) { const s = 0.262 + i * 0.0272; dot(s, B.belly(s) * 0.86, 0.0036 - i * 0.00005, 0x3a4f9c); }
    for (let i = 0; i < 13; i++) { const s = 0.275 + i * 0.03; dot(s, B.belly(s) * 0.5, 0.0033, 0x33478e); }
    for (let i = 0; i < 12; i++) { const s = 0.17 + i * 0.054; dot(s, B.back(s) * (0.72 * hash3(i, 3, 1) - 0.1), 0.0017, 0x2a3a72); }
    parts.push(line(S, [[0.182, 0.04], [0.196, 0.012], [0.2, -0.016], [0.206, -0.036]].map(([s, y]) => Y.uv(s, y)), [0.001, 0.0036, 0.004, 0.0016], { hex: 0x070608, side, lift: 0.0014 })); // えらぶたの縁

    const ray = (i) => (i % 2 ? 0x29262d : 0x625d69);
    const base = [[0.252, -0.03], [0.257, -0.038], [0.26, -0.046]].map(([s, y]) => Y.on(s, y, side, -0.002).p.toArray());
    const tips = [[0.135, -0.03, 0.05], [0.12, -0.056, 0.046], [0.088, -0.07, 0.04]].map(([x, y, z], i) => [base[i][0] - x, base[i][1] + y, base[i][2] + side * z]);
    fins.push([rays(base, tips, 4, ray, { notch: 0.8, out: V(0.5, 0, side) }), FIN.PAIRED, base]);
    const pb = [[0.478, -0.046], [0.486, -0.05], [0.494, -0.053]].map(([s, y]) => Y.on(s, y, side, -0.002).p.toArray());
    const pt = [[0.085, -0.064, 0.034], [0.088, -0.082, 0.028], [0.074, -0.088, 0.02]].map(([x, y, z], i) => [pb[i][0] - x, pb[i][1] + y, pb[i][2] + side * z]);
    fins.push([rays(pb, pt, 6, ray, { notch: 0.84, out: V(-0.6, 0.8, 0) }), FIN.PELVIC, pb]);
  }
  // 口の底に膜は無く、先端とのどを1本の筋肉がつなぐ
  parts.push(thread([[X(0.014), -0.182, 0], [X(0.09), -0.142, 0], [X(0.18), -0.094, 0], [X(0.255), -0.058, 0]], [0.0042, 0.0036, 0.0046, 0.0085], 8, (k, i) => mix(0x5a2a2c, 0x8a4a48, 0.3 + 0.5 * hash3(k, i, 4)), 5));
  const g = glow.build(true);
  g.userData.glow = true;
  parts.push(f.build(true), g);

  const ray = (i) => (i % 2 ? 0x29262d : 0x67626e);
  const Q = (s, deg) => S(X(s), deg, 1);
  const [db, dt] = crest(Q, 0, [[0.645, 0.044, 0.022], [0.68, 0.086, 0.05], [0.74, 0.076, 0.056], [0.835, 0.034, 0.036]]);
  fins.push([rays(db, dt, 18, ray, { notch: 0.86 }), FIN.DORSAL, db]);
  const [ab, at] = crest(Q, 180, [[0.64, 0.044, 0.022], [0.676, 0.09, 0.052], [0.74, 0.078, 0.058], [0.84, 0.034, 0.036]]);
  fins.push([rays(ab, at, 20, ray, { notch: 0.86 }), FIN.ANAL, ab]);
  const cb = [[X(0.873), 0.016, 0], [X(0.88), 0.0005, 0], [X(0.873), -0.015, 0]];
  const ct = [[-0.476, 0.066, 0], [-0.47, 0.046, 0], [-0.436, 0.018, 0], [-0.426, -0.002, 0], [-0.446, -0.028, 0], [-0.494, -0.066, 0], [-0.5, -0.09, 0]];
  fins.push([rays(cb, ct, 17, ray, { notch: 0.94 }), FIN.CAUDAL, cb]);
  return { parts: pack(parts, fins), mode: 0 };
}
