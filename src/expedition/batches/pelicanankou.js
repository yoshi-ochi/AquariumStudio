import { body, mix, smooth, spine } from '../creatureKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { Faces, line } from '../creatureZone.js';
import { eyeRings } from '../creatureCephKit.js';
import { FIN } from '../finTag.js';
import { V, fang, gaper, hide, orb, pack, rays } from './gape70.js';

/**
 * ペリカンアンコウ（Melanocetus johnsonii）の雌。参照なし型（2026-12-23、第70弾）。数値の表と出典は docs/model/batches/70.md。
 * 全長1、+X が頭。口は垂直に近いので、輪切りを斜めに置く（t は前 → 後ろの番号。5 が口角、10 が尾の付け根）。
 */
const CORNER = 5;
const UP = [
  [0, 0.378, 0.186, 0.388, 0.166, 0.045], [1, 0.338, 0.238, 0.38, 0.13, 0.1], [2, 0.262, 0.28, 0.35, 0.062, 0.142], [3, 0.172, 0.3, 0.305, -0.008, 0.172], [4, 0.085, 0.302, 0.255, -0.062, 0.192],
  [CORNER, 0.0, 0.288, 0.2, -0.1, 0.203], [6, -0.075, 0.253, 0.1, -0.07, 0.194], [7, -0.14, 0.2, 0.0, -0.035, 0.16], [8, -0.19, 0.145, -0.1, -0.012, 0.112], [9, -0.225, 0.1, -0.185, 0, 0.064], [10, -0.268, 0.072, -0.268, 0, 0.026],
];
const LO = [
  [0, 0.494, -0.004, 0.5, 0.02, 0.04], [1, 0.466, -0.082, 0.487, -0.018, 0.09], [2, 0.402, -0.17, 0.444, -0.066, 0.132], [3, 0.312, -0.238, 0.376, -0.104, 0.164], [4, 0.21, -0.282, 0.29, -0.12, 0.188],
  [CORNER, 0.1, -0.298, 0.2, -0.1, 0.203], [6, 0.0, -0.278, 0.1, -0.07, 0.194], [7, -0.09, -0.222, 0, -0.035, 0.16], [8, -0.165, -0.155, -0.1, -0.012, 0.112], [9, -0.215, -0.104, -0.185, 0, 0.064], [10, -0.268, -0.07, -0.268, 0, 0.026],
];

export function pelicanankou() {
  const parts = [];
  const fins = [];
  const skin = (t, deg, h) => hide(0x191517, 0x433b3d, 0.3 + 0.24 * Math.sin(t * 2.3 + deg * 0.05) * Math.cos(deg * 0.07 - t) + 0.22 * smooth(70, 10, deg) + 0.1 * smooth(130, 175, deg), h);
  const g = gaper({
    up: UP, lo: LO, corner: CORNER, ts: [0, 0.5, 1, 1.6, 2.2, 2.8, 3.4, 4, 4.5, 5, 5.6, 6.2, 6.8, 7.4, 8, 8.6, 9.2, 10],
    A: [0, 14, 28, 42, 56, 68, 79, 90], B: [90, 102, 115, 129, 143, 157, 169, 180], skin,
    mouth: (k, h) => mix(mix(0x3a2628, 0x140c0e, smooth(0, 0.8, k)), 0x0a0607, h * 0.4),
    lip: (up, h) => mix(0x4a4042, 0x2a2325, h),
    throat: [0.02, -0.05, 0], thick: [0.72, 0.88],
    wrinkle: (t, deg) => 0.014 * Math.sin(t * 4.1 + deg * 0.12) * Math.sin(deg * 0.09 - t * 1.7),
  });
  parts.push(g.geo);

  // 牙：長さがふぞろいの、内向きに倒れる透ける針。下あごの最長は標準体長の約 13%
  const t0 = new Faces();
  const glass = (i, tip) => (tip ? 0xf4f8fa : [0xb9c6cc, 0xdbe4e8, 0xc8d4d9, 0xe6edf0][i]);
  const row = (high, list) => {
    for (const side of [1, -1]) list.forEach(([t, l], i) => {
      const len = l * (0.88 + 0.24 * hash3(i, high ? 1 : 2, side + 2));
      const p = g.rim(high, t, side, 0.45);
      const dir = high ? V(0.32, -0.9, -side * 0.14) : V(-0.3, 0.95, -side * 0.16);
      fang(t0, p, p.clone().addScaledVector(dir.normalize(), len), 0.0045 + len * 0.045, V(high ? 0.004 : 0.008, 0, side * 0.004).multiplyScalar(len * 10), glass, 4);
    });
  };
  for (const side of [1, -1]) for (const [high, z, l] of [[false, 0.014, 0.07], [false, 0.031, 0.048], [true, 0.02, 0.058]]) { // 先端の歯
    const p = g.rim(high, 0, 1, 0).setZ(side * z).add(V(-0.004, 0, 0));
    fang(t0, p, p.clone().addScaledVector(high ? V(0.3, -0.95, 0) : V(-0.32, 0.94, 0), l), 0.007, V(0, 0, 0), glass, 4);
  }
  row(false, [[0.25, 0.06], [0.75, 0.102], [1.15, 0.05], [1.5, 0.092], [1.95, 0.042], [2.3, 0.074], [2.75, 0.036], [3.2, 0.052], [3.8, 0.03]]);
  row(true, [[0.2, 0.052], [0.6, 0.08], [1.0, 0.044], [1.45, 0.068], [1.9, 0.036], [2.35, 0.052], [2.9, 0.03], [3.5, 0.034]]);
  const teeth = t0.build(true);
  Object.assign(teeth.userData, { clear: true, opacity: 0.78 });
  parts.push(teeth);

  // 竿と擬餌：吻の上から立ち、前へしなる。球の前後に平たいとさか
  const R = g.S(1.15, 0, 1);
  const E = V(0.452, 0.418, 0);
  parts.push(body(spine([[R.x - 0.01, R.y - 0.012, 0], [R.x + 0.004, R.y + 0.07, 0], [R.x + 0.034, R.y + 0.135, 0], [E.x - 0.022, E.y - 0.008, 0]], [0.0135, 0.0092, 0.0078, 0.01], 8), (j, i) => mix(0x332c2e, 0x171315, 0.5 * hash3(j, i, 1)), 6));
  parts.push(body(spine([[E.x - 0.028, E.y - 0.012, 0], [E.x - 0.012, E.y - 0.004, 0], [E.x + 0.008, E.y + 0.004, 0], [E.x + 0.028, E.y + 0.008, 0]], [0.0085, 0.0235, 0.026, 0.009], 6), (j, i) => mix(j < 2 ? 0x2b2426 : 0x7fa6a8, 0x9fc4c2, 0.4 * hash3(j, i, 3)), 8));
  const f = new Faces();
  for (const [x, h] of [[0.02, 0.022], [-0.016, 0.018]]) for (const s of [1, -1]) f.tri(E.clone().add(V(x + 0.012, 0.012, 0)), E.clone().add(V(x - 0.012, 0.012, 0)), E.clone().add(V(x, 0.02 + h, 0)), 0x8fb4b2, V(0, 0, s));
  const l0 = new Faces();
  orb(l0, E.clone().add(V(0.005, 0.003, 0)), 0.036, 0x0b2c36);
  orb(l0, E.clone().add(V(0.008, 0.004, 0)), 0.028, 0x164e58);
  const glow = l0.build(true);
  glow.userData.glow = true;
  parts.push(glow);

  for (const side of [1, -1]) {
    const e = g.on(2.5, 47, side, 0.001);
    parts.push(eyeRings(e.p, e.n, [[0.0185, -0.004, 0x352d2f], [0.0145, 0.0032, 0x5d6f78], [0.009, 0.0045, 0x0a0b0d]], { k: 9, glint: 0.0024 }));
    const n = g.on(0.85, 40, side, 0.001);
    parts.push(eyeRings(n.p, n.n, [[0.008, -0.002, 0x443b3d], [0.0055, 0.0045, 0x2a2325], [0.003, 0.003, 0x0b0909]], { k: 6 })); // 鼻
    parts.push(line(g.S, [[7.0, 118], [7.14, 124], [7.2, 131], [7.12, 137]], [0.005, 0.012, 0.012, 0.005], { hex: 0x0b090a, side, lift: 0.002, eps: 0.03 })); // えら穴
    const base = [[6.75, 88], [6.88, 97], [6.92, 106], [6.86, 114]].map(([t, d]) => g.on(t, d, side, -0.005, 0.03).p.toArray());
    const tips = [[-0.052, 0.052, 0.045], [-0.09, 0.022, 0.058], [-0.092, -0.022, 0.058], [-0.058, -0.05, 0.04]].map(([x, y, z], i) => [base[i][0] + x, base[i][1] + y, base[i][2] + side * z]);
    fins.push([rays(base, tips, 14, (i) => (i % 2 ? 0x3c3436 : 0x5a5052), { notch: 0.86 }), FIN.PAIRED, base]);
    // 皮膚の小さな棘
    for (let i = 0; i < 34; i++) {
      const q = g.on(4.2 + 5.2 * hash3(i, 2.2, side + 2), 12 + 150 * hash3(i, 5.1, side + 2), side, 0, 0.03);
      const a = V(-0.0055, 0, 0);
      const b = V(0, 0.0045, 0);
      f.tri(q.p.clone().add(a), q.p.clone().add(b), q.p.clone().addScaledVector(q.n, 0.0065), 0x6a5f61, q.n);
      f.tri(q.p.clone().add(b), q.p.clone().sub(a), q.p.clone().addScaledVector(q.n, 0.0065), 0x574d4f, q.n);
    }
  }
  parts.push(f.build(true));

  const ray = (i) => (i % 2 ? 0x352e30 : 0x5e5456);
  const back = (deg, ts, d) => ts.map((t) => { const q = g.S(t, deg, 1); return [q.x, q.y + d, 0]; });
  const db = back(0, [6.3, 7, 7.8, 8.6, 9.3], -0.006);
  fins.push([rays(db, [[-0.148, 0.302, 0], [-0.21, 0.268, 0], [-0.262, 0.222, 0], [-0.292, 0.176, 0], [-0.302, 0.13, 0]], 14, ray, { notch: 0.84, sway: 0.003 }), FIN.DORSAL, db]);
  const ab = back(180, [8.5, 8.9, 9.3], 0.006);
  fins.push([rays(ab, [[-0.245, -0.205, 0], [-0.285, -0.19, 0], [-0.3, -0.135, 0]], 4, ray, { notch: 0.84, sway: 0.003 }), FIN.ANAL, ab]);
  const cb = [[-0.262, 0.066, 0], [-0.268, 0, 0], [-0.262, -0.064, 0]];
  fins.push([rays(cb, [[-0.428, 0.14, 0], [-0.482, 0.086, 0], [-0.5, 0.03, 0], [-0.5, -0.03, 0], [-0.482, -0.084, 0], [-0.428, -0.134, 0]], 8, ray, { notch: 0.93, sway: 0.003 }), FIN.CAUDAL, cb]);
  return { parts: pack(parts, fins), mode: 0 };
}
