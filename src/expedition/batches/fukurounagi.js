import { mix, smooth } from '../creatureKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { Faces, line } from '../creatureZone.js';
import { eyeRings } from '../creatureCephKit.js';
import { FIN } from '../finTag.js';
import { V, bead, crest, fang, gaper, hide, orb, pack, rays, slices } from './gape70.js';

/**
 * フクロウナギ（Eurypharynx pelecanoides）。参照なし型（2026-12-23、第70弾）。数値の表と出典は docs/model/batches/70.md。
 * 全長1、+X が頭。s は吻の先からの距離。口角は s=0.25（あごは全長の約 1/4）で、下あごを約40°下げた姿。
 */
const CORNER = 0.25;
const yo = (s) => 0.034 * Math.sin((s - 0.42) * 6.6) * smooth(0.42, 0.72, s); // 尾のゆるい曲がり
const UP = slices([
  [0, 0.043, 0.034, 0.008], [0.01, 0.054, 0.032, 0.0195], [0.035, 0.061, 0.027, 0.0265], [0.07, 0.059, 0.019, 0.031], [0.12, 0.054, 0.005, 0.039], [0.18, 0.049, -0.013, 0.048], [CORNER, 0.043, -0.034, 0.052],
  [0.3, 0.036, -0.021, 0.04], [0.36, 0.026, -0.008, 0.024], [0.42, 0.018, -0.002, 0.0145], [0.55, 0.0125, 0, 0.0088], [0.7, 0.0085, 0, 0.006], [0.85, 0.005, 0, 0.0038], [0.955, 0.0026, 0, 0.0022],
], { yo });
const LO = slices([
  [0, -0.166, -0.158, 0.009], [0.01, -0.182, -0.158, 0.027], [0.035, -0.221, -0.151, 0.049], [0.07, -0.248, -0.137, 0.065], [0.12, -0.262, -0.113, 0.074], [0.18, -0.25, -0.079, 0.071], [CORNER, -0.2, -0.034, 0.052],
  [0.3, -0.132, 0, 0], [0.36, -0.058, 0, 0], [0.42, -0.0215, 0, 0], [0.55, -0.0125, 0, 0], [0.7, -0.0085, 0, 0], [0.85, -0.005, 0, 0], [0.955, -0.0026, 0, 0],
], { yo, shift: (s) => 0.03 * smooth(CORNER, 0, s) });
const FOLD = 9; // のどのひだの間隔（度）

export function fukurounagi() {
  const parts = [];
  const fins = [];
  const pouch = (t) => smooth(0.38, 0.22, t);
  const skin = (t, deg, h) => {
    if (deg > 90) { // 袋：ひだの山は淡く、谷は暗い
      const ridge = Math.floor((deg - 90) / FOLD) % 2 ? 1 : 0;
      return mix(hide(0x171519, 0x37323a, 0.4, h), hide(0x221e25, 0x524b57, ridge, h * 0.5 + 0.25), pouch(t));
    }
    return hide(0x161418, 0x423c46, 0.28 + 0.34 * smooth(60, 5, deg) + 0.1 * Math.sin(t * 60), h);
  };
  const g = gaper({
    up: UP, lo: LO, corner: CORNER, ts: [0, 0.004, 0.012, 0.03, 0.055, 0.085, 0.12, 0.16, 0.205, CORNER, 0.28, 0.315, 0.36, 0.42, 0.5, 0.6, 0.7, 0.8, 0.88, 0.955],
    A: [0, 22, 45, 68, 90], B: Array.from({ length: 11 }, (_, i) => 90 + i * FOLD), skin,
    mouth: (k, h) => mix(mix(0x4a3c44, 0x1a1418, smooth(0, 0.9, k)), 0x0c090b, h * 0.35),
    lip: (up, h) => mix(0x5a525c, 0x37313a, h), throat: [0.17, -0.03, 0], thick: [0.88, 0.93], p: 0.88,
    wrinkle: (t, deg) => (deg > 90.1 && deg < 179 ? 0.045 * Math.cos(((deg - 90) / FOLD) * Math.PI) * pouch(t) : 0),
  });
  parts.push(g.geo);

  const f = new Faces();
  // 歯：ごく小さい粒の列
  for (const side of [1, -1]) for (const high of [true, false]) for (let i = 0; i < 10; i++) {
    const p = g.rim(high, 0.008 + i * 0.021, side, 0.4);
    fang(f, p, p.clone().add(V(-0.001, high ? -0.0035 : 0.0035, 0)), 0.0013, V(0, 0, 0), () => 0x9c948e, 3);
  }
  for (const side of [1, -1]) {
    const e = g.on(0.0135, 56, side, 0.0004, 0.002);
    parts.push(eyeRings(e.p, e.n, [[0.0062, -0.001, 0x4b454f], [0.0048, 0.0016, 0x8b98a2], [0.0029, 0.0022, 0x08090b]], { k: 8, glint: 0.0009 }));
    parts.push(line(g.S, [[0.318, 106], [0.324, 114], [0.324, 122], [0.317, 130]], [0.002, 0.005, 0.005, 0.002], { hex: 0x070608, side, lift: 0.0016 })); // えら穴
    // 上あごの骨のすじ：吻から口角までの稜線
    parts.push(line(g.S, [0.03, 0.07, 0.115, 0.16, 0.205, 0.245].map((t) => [t, 74]), [0.002, 0.004, 0.0046, 0.0046, 0.004, 0.002], { hex: 0x575060, side, lift: 0.0014 }));
    for (let i = 0; i < 14; i++) { // 側線：盛り上がった小さな管の集まり
      const q = g.on(0.33 + i * 0.038, 84, side, 0.0006, 0.004);
      bead(f, q.p, 0.0024 - i * 0.00007, 0x8a8290, 1.6);
    }
    const base = [[0.332, 82], [0.337, 90], [0.336, 98]].map(([t, d]) => g.on(t, d, side, -0.002).p.toArray());
    const tips = base.map(([x, y, z], i) => [x - 0.024, y + (1 - i) * 0.011, z + side * 0.011]);
    fins.push([rays(base, tips, 6, (i) => (i % 2 ? 0x2c272e : 0x544c57)), FIN.PAIRED, base]);
  }
  parts.push(f.build(true));

  const ray = (i) => (i % 2 ? 0x2a252c : 0x4f4752);
  const [db, dt] = crest(g.S, 0, [[0.29, 0.004, 0.004], [0.34, 0.012, 0.01], [0.42, 0.016, 0.012], [0.54, 0.0155, 0.012], [0.66, 0.013, 0.012], [0.78, 0.01, 0.01], [0.89, 0.007, 0.008]]);
  fins.push([rays(db, dt, 34, ray, { notch: 0.8 }), FIN.DORSAL, db]);
  const [ab, at] = crest(g.S, 180, [[0.415, 0.006, 0.004], [0.46, 0.014, 0.011], [0.54, 0.0155, 0.012], [0.66, 0.013, 0.012], [0.78, 0.01, 0.01], [0.89, 0.007, 0.008]]);
  fins.push([rays(ab, at, 28, ray, { notch: 0.8 }), FIN.ANAL, ab]);

  // 尾の先の発光器：葉の形にふくらみ、まわりに短い糸
  const y = yo(0.965);
  const tip = V(-0.475, y, 0);
  const o = new Faces();
  orb(o, tip, 0.0085, 0x6e3f52, 2.7);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + hash3(i, 1, 2);
    const p = tip.clone().add(V(0.012 - i * 0.004, Math.sin(a) * 0.006, Math.cos(a) * 0.006));
    fang(o, p, p.clone().add(V(-0.015, Math.sin(a) * 0.013, Math.cos(a) * 0.013)), 0.0014, V(0, 0, 0), () => 0xa8687e, 3);
  }
  parts.push(o.build(true));
  const l = new Faces();
  orb(l, tip, 0.0115, 0x4a1a30, 2.3);
  orb(l, tip, 0.017, 0x180810, 1.9);
  const glow = l.build(true);
  glow.userData.glow = true;
  parts.push(glow);
  return { parts: pack(parts, fins), mode: 0 };
}
