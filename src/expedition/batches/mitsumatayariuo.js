import { body, mix, smooth, spine } from '../creatureKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { Faces, line } from '../creatureZone.js';
import { eyeRings } from '../creatureCephKit.js';
import { FIN } from '../finTag.js';
import { V, crest, fang, gaper, hide, orb, pack, rays, slices } from './gape70.js';

/**
 * ミツマタヤリウオ（Idiacanthus antrostomus）の雌。参照なし型（2026-12-23、第70弾）。数値の表と出典は docs/model/batches/70.md。
 * 全長1、+X が頭。s は吻の先からの距離。成魚の雌に胸びれは無い。
 */
const CORNER = 0.054;
const yo = (s) => 0.016 * Math.sin((s - 0.06) * 6.6) * smooth(0.06, 0.3, s); // 体のゆるい曲がり
const TRUNK = [[0.1, 0.026, 0.0152], [0.2, 0.0262, 0.0152], [0.4, 0.025, 0.0146], [0.6, 0.0212, 0.0125], [0.8, 0.0142, 0.0082], [0.9, 0.0092, 0.0052], [0.945, 0.0072, 0.003]];
const UP = slices([
  [0, 0.017, 0.011, 0.0045], [0.004, 0.0225, 0.01, 0.011], [0.014, 0.0285, 0.007, 0.0155], [0.03, 0.0325, 0.001, 0.018], [CORNER, 0.032, -0.01, 0.0186], [0.075, 0.029, -0.005, 0.0172],
  ...TRUNK.map(([s, h, w]) => [s, h, 0, w]),
], { yo });
const LO = slices([
  [0, -0.05, -0.043, 0.0045], [0.004, -0.0535, -0.0425, 0.011], [0.014, -0.0545, -0.0385, 0.0152], [0.03, -0.05, -0.0275, 0.0178], [CORNER, -0.0385, -0.01, 0.0186], [0.075, -0.031, 0, 0],
  ...TRUNK.map(([s, h]) => [s, -h, 0, 0]),
], { yo, shift: (s) => -0.004 * smooth(CORNER, 0, s) });

export function mitsumatayariuo() {
  const parts = [];
  const fins = [];
  const skin = (t, deg, h) => hide(0x141317, 0x3f3d48, 0.26 + 0.34 * smooth(70, 8, deg) + 0.1 * Math.sin(t * 46 + deg * 0.03), h);
  const g = gaper({
    up: UP, lo: LO, corner: CORNER, ts: [0, 0.0025, 0.007, 0.014, 0.022, 0.032, 0.043, CORNER, 0.066, 0.082, 0.105, 0.145, 0.195, 0.25, 0.31, 0.37, 0.43, 0.49, 0.55, 0.61, 0.67, 0.73, 0.79, 0.85, 0.9, 0.945],
    A: [0, 25, 48, 70, 90], B: [90, 112, 134, 157, 180], skin,
    mouth: (k, h) => mix(mix(0x3c2c32, 0x120e11, smooth(0, 0.8, k)), 0x0a0809, h * 0.4),
    lip: (up, h) => mix(0x45424e, 0x2a2830, h), throat: [0.4, -0.004, 0], thick: [0.74, 0.88],
  });
  parts.push(g.geo);

  // 牙：前の1対が長い
  const f = new Faces();
  const white = (i, tip) => (tip ? 0xf0f2f2 : [0xb8bcbe, 0xdadddd, 0xc9cdce, 0xe2e5e5][i]);
  const row = (high, list) => {
    for (const side of [1, -1]) list.forEach(([t, l]) => {
      const p = g.rim(high, t, side, 0.45);
      const d = V(-0.2, high ? -1 : 1, -side * 0.12).normalize();
      fang(f, p, p.clone().addScaledVector(d, l), 0.0009 + l * 0.06, V(l * 0.1, 0, 0), white, 3);
    });
  };
  row(true, [[0.003, 0.021], [0.009, 0.011], [0.0165, 0.017], [0.024, 0.0085], [0.031, 0.0115], [0.039, 0.007]]);
  row(false, [[0.002, 0.018], [0.0065, 0.025], [0.0135, 0.0125], [0.0205, 0.0185], [0.028, 0.0095], [0.036, 0.0115], [0.044, 0.006]]);

  // あごのひげ：頭より長い1本。先が細長くふくらんで光る
  const root = g.S(0.02, 180, 1);
  const B = [[root.x, root.y + 0.003, 0], [root.x + 0.004, root.y - 0.03, 0], [root.x - 0.008, root.y - 0.066, 0], [root.x - 0.036, root.y - 0.094, 0], [root.x - 0.07, root.y - 0.106, 0]];
  parts.push(body(spine(B, [0.0032, 0.0022, 0.0018, 0.0017, 0.002], 11), (j, i) => mix(0x2b2930, 0x56525e, 0.3 + 0.5 * hash3(j, i, 1)), 5));
  const tip = V(B[4][0] - 0.009, B[4][1] - 0.001, 0);
  orb(f, tip, 0.0052, 0x93a5a8, 2.3);
  for (const [a, l] of [[-0.75, 0.017], [0.1, 0.02], [0.8, 0.015]]) { // 先の短い糸
    const p = tip.clone().add(V(-0.009, 0, 0));
    fang(f, p, p.clone().add(V(-Math.cos(a) * l, Math.sin(a) * l, 0)), 0.0013, V(0, 0, 0), () => 0x7f8f94, 3);
  }

  const l = new Faces();
  orb(l, tip, 0.0085, 0x123a40, 1.9);
  // 発光器：腹側の列（正中の近く）と、体側の下寄りの列。面に沿う小さなひし形
  const spot = (t, deg, side, r, hex) => {
    const { p, n } = g.on(t, deg, side, 0.0008, 0.006);
    const u = V(1, 0, 0).addScaledVector(n, -n.x).normalize();
    const w = n.clone().cross(u);
    const c = [u, w, u.clone().negate(), w.clone().negate()].map((d) => p.clone().addScaledVector(d, r));
    l.tri(c[0], c[1], c[2], hex, n);
    l.tri(c[0], c[2], c[3], hex, n);
  };
  for (const side of [1, -1]) {
    for (let i = 0; i < 38; i++) spot(0.088 + i * 0.0218, 158, side, 0.0034 - i * 0.00003, 0x4a62a8);
    for (let i = 0; i < 27; i++) spot(0.096 + i * 0.0218, 124, side, 0.003, 0x3c5296);
    spot(0.0365, 72, side, 0.0038, 0x2f737c); // 目の後ろ下の発光器
    const e = g.on(0.0235, 50, side, 0.0004, 0.003);
    parts.push(eyeRings(e.p, e.n, [[0.0076, -0.0012, 0x3b3943], [0.0062, 0.0018, 0x8797a2], [0.0036, 0.0025, 0x08090b]], { k: 9, glint: 0.0011 }));
    parts.push(line(g.S, [[0.071, 66], [0.0765, 90], [0.077, 116], [0.071, 142]], [0.0012, 0.0032, 0.0032, 0.0012], { hex: 0x070709, side, lift: 0.0012, eps: 0.004 })); // えらぶたの縁
    const pb = [[0.425, 150], [0.4325, 157], [0.44, 163]].map(([t, d]) => g.on(t, d, side, -0.002, 0.006).p.toArray());
    const pt = pb.map(([x, y, z], i) => [x - 0.046 + i * 0.004, y - 0.03 - (2 - i) * 0.002, z + side * (0.012 - i * 0.004)]);
    fins.push([rays(pb, pt, 6, (i) => (i % 2 ? 0x25232a : 0x55515e), { notch: 0.8 }), FIN.PELVIC, pb]);
  }
  const glow = l.build(true);
  glow.userData.glow = true;
  parts.push(glow, f.build(true));

  const ray = (i) => (i % 2 ? 0x24222a : 0x5b5765);
  const [db, dt] = crest(g.S, 0, [[0.44, 0.009, 0.006], [0.48, 0.024, 0.012], [0.58, 0.03, 0.016], [0.7, 0.03, 0.017], [0.82, 0.026, 0.016], [0.925, 0.014, 0.012]]);
  fins.push([rays(db, dt, 58, ray, { notch: 0.82 }), FIN.DORSAL, db]);
  const [ab, at] = crest(g.S, 180, [[0.625, 0.009, 0.006], [0.655, 0.026, 0.013], [0.74, 0.03, 0.017], [0.84, 0.026, 0.016], [0.925, 0.014, 0.012]]);
  fins.push([rays(ab, at, 36, ray, { notch: 0.82 }), FIN.ANAL, ab]);
  const c = yo(0.945);
  const cb = [[-0.443, c + 0.0065, 0], [-0.445, c, 0], [-0.443, c - 0.0065, 0]];
  fins.push([rays(cb, [[-0.5, c + 0.028, 0], [-0.482, c + 0.012, 0], [-0.474, c, 0], [-0.482, c - 0.012, 0], [-0.5, c - 0.028, 0]], 11, ray, { notch: 0.92 }), FIN.CAUDAL, cb]);
  return { parts: pack(parts, fins), mode: 0 };
}
