import * as THREE from 'three';
import { basis, blade, loft, mix, rod, wound } from '../creatureKit.js';
import { skin } from '../creatureSkin.js';
import { zoned } from '../creatureZone.js';
import { LIMB, reframe, setPose, tagLimb, turnXY } from '../creaturePose.js';

/**
 * 参照なし型のペンギンの組み立て（第84弾）。creatureSoftPenguin.js の組み立てと creatureSoftPenguinWild.js の straighten を、種の表を渡せる形に写した。
 * 立った高さが 1、y=0 が足の裏、+X が顔。姿勢 A が泳ぐ形。
 */
const DEG = Math.PI / 180;
const BLACK = 0x15171b;
export const step = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => +(a + i * d).toFixed(3));
export const rings = (...extra) => [...new Set([...step(0, 7, 0.5), ...step(7.25, 14, 0.25), ...step(14.5, 17, 0.5), 17.5, 18, 18.6, 19.2, 19.6, 20, ...extra])].sort((a, b) => a - b);
export const speck = (hex, k) => (u, deg, h) => (h > 0.8 ? mix(hex, 0xffffff, k) : h < 0.15 ? mix(hex, 0x000000, k * 1.6) : hex);
/** 立った高さを 1 にそろえる */
export const tall = (rows) => { const k = 1 / Math.max(...rows.map((r) => Math.max(r[1], r[3]))); return rows.map((r) => r.map((v) => v * k)); };

/** 泳ぐ姿勢：首（断面 neck から先）と尾（tail から後ろ）の背骨を、体の軸に沿ってまっすぐ伸ばす */
export function straighten(secs, neck, tail) {
  const frame = (u) => {
    const i = Math.min(secs.length - 2, Math.floor(u));
    const [bx, by, vx, vy] = secs[i].map((v, k) => v + (secs[i + 1][k] - v) * (u - i));
    return { x: (bx + vx) / 2, y: (by + vy) / 2, a: Math.atan2(vx - bx, by - vy), l: Math.hypot(vx - bx, vy - by) };
  };
  const chain = (from, to) => {
    const n = Math.round(Math.abs(to - from) * 8);
    const A = Array.from({ length: n + 1 }, (_, i) => frame(from + ((to - from) * i) / n));
    const B = [A[0]];
    for (let i = 1; i <= n; i++) {
      const [p, q] = [A[i - 1], A[i]];
      const a = A[0].a + (Math.PI / 2 - A[0].a) * Math.min(1, i / Math.min(24, n));
      const turn = (B[i - 1].a + a - p.a - q.a) / 2;
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      B.push({ x: B[i - 1].x + dx * Math.cos(turn) - dy * Math.sin(turn), y: B[i - 1].y + dx * Math.sin(turn) + dy * Math.cos(turn), a });
    }
    return { A, B, way: Math.sign(to - from) };
  };
  const chains = [chain(neck, secs.length - 1), chain(tail, 0)];
  const past = (p, f) => (p.x - f.x) * Math.cos(f.a) + (p.y - f.y) * Math.sin(f.a);
  return (p) => {
    const c = chains.find(({ A, way }) => past(p, A[0]) * way > 0);
    if (!c) return;
    let k = 0;
    let near = Infinity;
    c.A.forEach((f, i) => {
      const d = Math.abs(past(p, f)) * 10 + Math.max(0, Math.hypot(p.x - f.x, p.y - f.y) - f.l * 0.5);
      if (d < near) (near = d), (k = i);
    });
    const [f, g] = [c.A[k], c.B[k]];
    const [dx, dy, t] = [p.x - f.x, p.y - f.y, g.a - f.a];
    p.set(g.x + dx * Math.cos(t) - dy * Math.sin(t), g.y + dx * Math.sin(t) + dy * Math.cos(t), p.z);
  };
}

/** 翼：[付け根からの割合, 幅, 厚み] */
const FINE = [[0, 0.58, 0.012], [0.08, 0.8, 0.014], [0.18, 0.96, 0.014], [0.3, 1, 0.012], [0.44, 0.96, 0.011], [0.58, 0.88, 0.01], [0.72, 0.75, 0.009], [0.86, 0.55, 0.007], [0.95, 0.33, 0.006], [1, 0.14, 0.004]];

/** 水かきのある足：ふしょ・くさび形の足・3本の指のふくらみと爪 */
function foot(solid, x, z, s, F) {
  const L = F.size;
  const out = s * 0.3;
  const P = (dx, dz, y) => [x + dx, y, z + dz + dx * out];
  const ring = (dx, w, y, d) => [P(dx, -w, y), P(dx, w, y), P(dx, w + 0.002, d), P(dx, -w - 0.002, d)];
  const web = mix(F.hex, F.claw, 0.16);
  const parts = [loft([ring(-0.02, 0.014, 0.028, 0.004), ring(L * 0.5, 0.032, 0.016, 0.002), ring(L * 0.95, 0.047, 0.007, 0.001)], () => web)];
  parts.push(rod(solid, 0.03, 0.026, [x - 0.015, 0.08, z], [x - 0.012, 0.02, z], F.hex, 6));
  for (const [dz, l] of [[-0.036, 0.94], [0, 1.04], [0.036, 0.94]]) {
    parts.push(rod(solid, 0.0115, 0.0085, P(0, dz * 0.25, 0.02), P(L * l, dz, 0.0095), F.hex, 5));
    parts.push(solid(new THREE.ConeGeometry(0.0085, 0.034, 4), F.claw, basis(P(L * l + 0.012, dz * 1.08, 0.009), [1, -0.15, out + dz * 2])));
  }
  return parts;
}

/** P：sections・us・zones(背の色)・deco(S, solid)・flipper { u, span, wide, top, front, rear, under, tip }・feet { hex, claw, size, x }・swim [首, 尾] */
export function penguin(P, c, { solid }) {
  const back = c.colors.body;
  const sk = skin(P.sections, { sub: 2 });
  const S = (u, deg, side) => sk.at(u, side * deg * DEG).p;
  const parts = [zoned(S, P.us, P.zones(back)), ...P.deco(S, solid)];
  const core = parts.length;
  const stretch = straighten(P.sections, ...P.swim);
  const limbs = [];
  const F = P.flipper;
  const end = FINE.length - 1;
  for (const s of [-1, 1]) {
    const pts = FINE.map(([f]) => sk.at(F.u - F.span * f, s * (90 - f * 14) * DEG, f === 0 ? -0.012 : 0.012 + f * 0.05).p.toArray());
    const root = new THREE.Vector3(...pts[0]);
    const axis = new THREE.Vector3(...pts[end]).sub(root).normalize();
    const wide = new THREE.Vector3(0, 0, s).cross(axis).normalize(); // 体の前後（左は前、右は後ろを向く）
    const top = F.top ?? back;
    const spread = reframe(pts[0], axis.toArray(), [1, 0, 0], pts[0], [0, -0.35, s], [0, 1, 0]);
    const g = blade(pts, FINE.map((r) => r[1] * F.wide), FINE.map((r) => r[2]), wide.toArray(), (j, side, i) => (side === 0 ? (i === (s > 0 ? 0 : 1) ? F.front ?? top : top) : j >= end - 1 ? mix(F.under, BLACK, 0.7) : F.under));
    parts.push(g);
    if (F.rear !== undefined) { // 後ろのふちの白い線
      const edge = pts.slice(1, end).map((p, i) => new THREE.Vector3(...p).addScaledVector(wide, -FINE[i + 1][1] * F.wide * s).toArray());
      const h = blade(edge, edge.map(() => 0.0042), 0.0036, wide.toArray(), () => F.rear);
      parts.push(h);
      limbs.push([h, spread, LIMB.WING, root]);
    }
    limbs.push([g, spread, LIMB.WING, root]);
  }
  for (const s of [-1, 1]) for (const g of foot(solid, P.feet.x, s * 0.062, s, P.feet)) {
    parts.push(g);
    limbs.push([g, (p) => turnXY(p, P.feet.x - 0.015, 0.045, -80 * DEG), s < 0 ? LIMB.LEG_R : LIMB.LEG, null]);
  }
  wound(parts.filter((g) => !g.userData.wound));
  parts.forEach((g) => { g.userData.photo = true; });
  for (const g of parts.slice(0, core)) setPose(g, 'aPoseA', stretch);
  for (const [g, pose, kind, root] of limbs) {
    tagLimb(g, kind, root ? (p) => p.distanceTo(root) : () => 1);
    setPose(g, 'aPoseA', pose);
  }
  return parts;
}
