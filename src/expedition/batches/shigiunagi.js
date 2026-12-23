import { mix, smooth } from '../creatureKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { shell } from '../creatureReliefKit.js';
import { Faces, line, zoned } from '../creatureZone.js';
import { FIN } from '../finTag.js';
import { V, pack, rays } from './gape70.js';
import { thread } from './deep71.js';

/**
 * シギウナギ（Nemichthys scolopaceus）の雌。参照なし型（2026-12-23、第71弾）。数値の表と出典は docs/model/batches/71.md。
 * 全長1、+X が頭。s は吻の先からの距離。実物の体高は全長の約1/75。そのままでは水槽で見えないので、体を約1.35倍に太らせてある。
 */
const X = (s) => 0.5 - s;
const yo = (s) => 0.034 * Math.sin((s - 0.13) * 7.4) * smooth(0.12, 0.42, s) * (1 - 0.35 * smooth(0.7, 1, s)); // 体のゆるい上下の曲がり
const H = [[0.066, 0.0042], [0.074, 0.0084], [0.088, 0.0125], [0.1, 0.0122], [0.116, 0.0092], [0.135, 0.0078], [0.17, 0.0084], [0.3, 0.009], [0.5, 0.0082], [0.7, 0.006], [0.85, 0.0036], [0.93, 0.0019], [1, 0.0011]];
const B = shell({ top: H, bot: H.map(([s, h]) => [s, -h]), wid: H.map(([s, h]) => [s, h * (s < 0.12 ? 0.74 : 0.66)]), bend: (q, s) => q.setY(q.y + yo(s)) });
const { S } = B;

export function shigiunagi() {
  const parts = [];
  const fins = [];
  const skin = (u, deg, h) => {
    const c = mix(mix(0x8d7460, 0x6d5646, smooth(20, 90, deg)), 0x2a1f1b, smooth(96, 150, deg)); // 背は茶色、腹は黒っぽい
    return mix(c, h > 0.5 ? 0xb59c86 : 0x1c1512, 0.3 * Math.abs(h - 0.5));
  };
  const us = [0.066, 0.07, 0.077, 0.087, 0.098, 0.108, 0.12, 0.135, ...Array.from({ length: 32 }, (_, i) => 0.155 + i * 0.0262), 0.985, 1];
  parts.push(zoned(S, us.map(X), [{ n: 6, to: () => 180, hex: skin }]));

  // くちばし：上下とも先が外へ反り、閉じない。内側に細かいかぎ形の歯
  const f = new Faces();
  const beak = (pts, r) => parts.push(thread(pts.map(([s, y]) => [X(s), y, 0]), r, 12, (k, i) => mix(i % 2 ? 0x6b5444 : 0x836a56, 0x3a2c25, smooth(0.5, 1, k)), 5));
  const up = [[0.08, 0.0036], [0.058, 0.0034], [0.036, 0.006], [0.017, 0.0126], [0.004, 0.0218], [0, 0.0262]];
  const lo = [[0.08, -0.0046], [0.058, -0.0062], [0.036, -0.0096], [0.018, -0.0148], [0.007, -0.0205], [0.004, -0.0236]];
  beak(up, [0.0062, 0.0038, 0.0029, 0.0023, 0.0017, 0.0011]);
  beak(lo, [0.0062, 0.0036, 0.0027, 0.0021, 0.0016, 0.0011]);
  const pick = (L, k) => { const q = k * (L.length - 1); const i = Math.min(L.length - 2, Math.floor(q)); return L[i].map((v, j) => v + (L[i + 1][j] - v) * (q - i)); };
  for (const [L, d] of [[up, -1], [lo, 1]]) for (let i = 0; i < 14; i++) {
    const [s, y] = pick(L, 0.2 + i * 0.055);
    for (const sg of [1, -1]) { const p = V(X(s), y + d * 0.0012, sg * 0.0008); f.tri(p.clone().add(V(0.0014, 0, 0)), p.clone().add(V(-0.0014, 0, 0)), p.clone().add(V(-0.0022, d * 0.0036, 0)), 0xd8cfc2, V(0, 0, sg)); }
  }
  parts.push(f.build(true));

  for (const side of [1, -1]) {
    const e = { p: S(X(0.0885), 78, side), n: V(0.12, 0.12, side).normalize() };
    parts.push(eyeRings(e.p, e.n, [[0.0104, -0.0028, 0x33271f], [0.0092, 0.0012, 0xa9a08e], [0.0062, 0.0022, 0x0b0a0b]], { k: 11, glint: 0.0017 }));
    const L = Array.from({ length: 34 }, (_, i) => 0.13 + i * 0.0245);
    parts.push(line(S, L.map((s) => [X(s), 88]), L.map((s) => 0.0021 * (1 - 0.6 * smooth(0.6, 0.95, s))), { hex: (i) => (i % 2 ? 0xa38b76 : 0x8a7360), side, lift: 0.0007 })); // 側線
    const base = [[0.127, 84], [0.1295, 96], [0.131, 108]].map(([s, d]) => S(X(s), d, side).toArray());
    const tips = [[0.027, 0.008], [0.032, -0.002], [0.026, -0.011]].map(([x, y], i) => [base[i][0] - x, base[i][1] + y, base[i][2] + side * 0.012]);
    fins.push([rays(base, tips, 11, (i) => (i % 2 ? 0x2a201c : 0x5d4a3e), { notch: 0.92 }), FIN.PAIRED, base]);
  }

  // 背びれ：頭のすぐ後ろから尾の先まで。前半はやわらかく高い条、後半は短い棘のような条。尻びれは黒く、尾へ向かって低くなる
  const keys = Array.from({ length: 27 }, (_, i) => 0.122 + i * 0.0332);
  const edge = (deg, from, h, lean) => { const ks = keys.filter((s) => s >= from); const b = ks.map((s) => S(X(s), deg, 1)); const d = deg ? -1 : 1; return [b.map((q) => [q.x, q.y - d * 0.0012, 0]), b.map((q, i) => [q.x - lean, q.y + d * h(ks[i]), 0])]; };
  const [db, dt] = edge(0, 0, (s) => 0.0148 * smooth(0.11, 0.17, s) * (1 - 0.56 * smooth(0.5, 0.6, s)) * (1 - 0.7 * smooth(0.72, 0.99, s)), 0.009);
  fins.push([rays(db, dt, 120, (i) => (i % 2 ? 0x5d4a3d : 0x9d8670), { notch: 0.88 }), FIN.DORSAL, db]);
  const [ab, at] = edge(180, 0.15, (s) => 0.0175 * smooth(0.13, 0.2, s) * (1 - 0.88 * smooth(0.42, 0.98, s)), 0.009);
  fins.push([rays(ab, at, 112, (i) => (i % 2 ? 0x17110f : 0x43342c), { notch: 0.9 }), FIN.ANAL, ab]);
  return { parts: pack(parts, fins), mode: 0 };
}
