import { Unit, V, at, rgb, mix, bead, blob } from './floraKit.js';
import { TAU, limb, perp } from './floraParts.js';
import { swayBy } from './floraBrown.js';
import { foot } from './seaweedSheets.js';
import { noise3 } from '../tanks/rockNoise.js';

/**
 * 海藻の形の型のうち、丸いもの・節のあるもの・膜（S は高さ m、p は種ごとの値）。
 *   bubbles … 球・棍棒形の袋      lump  … 中空の塊・穴だらけの塊・こぶ
 *   chain   … 節や袋が数珠状に連なる   crust … 岩に貼りつく膜
 */
const BEAD = bead();
const BALL = blob(1);
const FINE = blob(2);
const PEA = blob(0); // 数の多い袋・節は面を減らす
const UP = V(0, 1, 0);

export function bubbles(S, r, p) {
  const u = new Unit().shade(S * 0.7, 0.7);
  const sw = swayBy(S, S * (p.sway ?? 0), 1.5);
  const c0 = rgb(p.c);
  const c1 = rgb(p.c2 ?? p.c);
  const n = p.n ?? 3;
  const gloss = (col, q) => mix(col, [1, 1, 1], Math.max(0, q) ** 4 * (p.gloss ?? 0.45));
  const ball = (c, R, sq, col) => u.addFaces(p.smooth ? FINE : BALL, (mid) => gloss(col, mid.clone().sub(c).normalize().dot(V(0.45, 0.8, 0.4).normalize())), at(c, UP, [R, R * sq, R]), sw);
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996;
    const d = k ? S * (p.spread ?? 0.45) * Math.sqrt(k / n) : 0;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const col = mix(c0, c1, r());
    if (p.kind === 'club') {
      // 勾玉のように少し曲がる棍棒
      const h = S * (0.55 + r() * 0.45);
      const out = V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(h * 0.28);
      const pts = [V(x * 0.25, 0, z * 0.25), V(x * 0.3, h * 0.4, z * 0.3).addScaledVector(out, 0.25), V(x * 0.35, h * 0.75, z * 0.35).addScaledVector(out, 0.7), V(x * 0.4, h * 0.92, z * 0.4).addScaledVector(out, 1.15)];
      limb(u, pts.slice(0, 3), S * 0.035, S * 0.11, 7, col, { cap: 0, sway: sw });
      limb(u, pts.slice(2), S * 0.11, S * 0.07, 7, mix(col, [1, 1, 1], 0.2), { cap: 1.2, sway: sw });
    } else if (p.kind === 'stalk') {
      const h = S * (0.45 + r() * 0.55);
      const R = S * (p.R ?? 0.22);
      const top = V(x, h - R, z);
      limb(u, [V(x * 0.3, 0, z * 0.3), top], S * 0.03, S * 0.03, 4, c1, { cap: 0 });
      ball(top, R, 1, col);
      // 表面の細かな網目
      for (let i = 0; i < 14; i++) {
        const t = Math.acos(1 - (2 * (i + 0.5)) / 14), ph = i * 2.39996;
        const nv = V(Math.sin(t) * Math.cos(ph), Math.cos(t), Math.sin(t) * Math.sin(ph));
        u.add(BEAD, c1, at(top.clone().addScaledVector(nv, R * 0.97), nv, [R * 0.12, R * 0.07, R * 0.12]));
      }
    } else {
      const R = S * (p.R ?? 0.42) * (k ? 0.5 + r() * 0.35 : 1);
      ball(V(x, R * 0.9, z), R, p.sq ?? 1, col);
      u.add(BEAD, c1, at([x, 0.002, z], UP, R * 0.3));
    }
  }
  return u;
}

export function lump(S, r, p) {
  const u = new Unit().shade(S * 0.7, 0.6);
  const c0 = rgb(p.c);
  const c1 = rgb(p.c2 ?? p.c);
  const R = S * (p.R ?? 0.65);
  const parts = p.n ?? 1;
  const g = blob(p.detail ?? 3);
  for (let k = 0; k < parts; k++) {
    const a = k * 2.39996;
    const d = k ? R * 0.75 : 0;
    const kr = k ? 0.45 + r() * 0.3 : 1;
    const pos = g.attributes.position;
    const seed = 3 + k * 7 + Math.floor(r() * 50);
    const v = [V(), V(), V()];
    for (let i = 0; i < pos.count; i += 3) {
      const mid = V();
      for (let j = 0; j < 3; j++) {
        v[j].fromBufferAttribute(pos, i + j).normalize();
        mid.add(v[j]);
      }
      mid.normalize();
      if (mid.y < -0.35) continue;
      // 穴あき：ノイズの大きい所の面を抜く
      if (p.holes && noise3(mid.x * p.freq, mid.y * p.freq, mid.z * p.freq, seed) > 0.5 - p.holes) continue;
      const q = v.map((n) => {
        const w = 1 + noise3(n.x * (p.wf ?? 2.5), n.y * (p.wf ?? 2.5), n.z * (p.wf ?? 2.5), seed) * (p.wrinkle ?? 0.25);
        return V(Math.cos(a) * d + n.x * R * kr * w, Math.max(0, n.y * (p.tall ?? 0.75) + 0.32) * R * kr * w, Math.sin(a) * d + n.z * R * kr * w);
      });
      const col = p.facet ? mix(c0, c1, r()) : mix(c0, c1, Math.max(0, mid.y));
      u.tri(q[0], q[1], q[2], col);
      if (p.facet && r() < p.facet) {
        const m = q[0].clone().add(q[1]).add(q[2]).multiplyScalar(1 / 3).addScaledVector(mid, R * 0.02);
        u.tri(q[0].clone().lerp(m, 0.55), q[1].clone().lerp(m, 0.55), q[2].clone().lerp(m, 0.55), mix(col, [1, 1, 1], 0.3));
      }
    }
  }
  g.dispose();
  for (let k = 0; k < (p.knobs ?? 0); k++) {
    const t = Math.acos(1 - (1.15 * (k + 0.5)) / p.knobs), ph = k * 2.39996;
    const n = V(Math.sin(t) * Math.cos(ph), Math.cos(t), Math.sin(t) * Math.sin(ph));
    const from = V(n.x * R * 0.7, (n.y * 0.6 + 0.25) * R, n.z * R * 0.7);
    limb(u, [from, from.clone().addScaledVector(n, R * (0.35 + r() * 0.3))], R * 0.16, R * 0.12, 5, c1, { cap: 0.8 });
  }
  return u;
}

export function chain(S, r, p) {
  const u = new Unit().shade(S * 0.55, 0.62);
  const sw = swayBy(S, S * (p.sway ?? 0.08), 1.5);
  const c0 = rgb(p.c);
  const c1 = rgb(p.c2 ?? p.c);
  const depth = p.depth ?? 2;
  const links = p.links ?? 3;
  const L = S / ((depth + 1) * links);
  const R = L * (p.fat ?? 0.42);
  foot(u, r, R * 0.6 + 0.002, c0, 4);
  const grow = (from, dir, d, f) => {
    let q = from;
    for (let k = 0; k < links; k++) {
      const nd = dir.clone().add(V((r() - 0.5) * 0.3, 0.12, (r() - 0.5) * 0.3)).normalize();
      const len = L * (0.85 + r() * 0.3);
      const end = q.clone().addScaledVector(nd, len);
      const col = mix(c0, c1, (d * links + k) / ((depth + 1) * links));
      const w = R * (p.irregular ? 0.5 + r() : 1);
      const at_ = (t) => q.clone().addScaledVector(nd, len * t);
      if (p.kind === 'bead') {
        u.addFaces(PEA, (m) => mix(col, [1, 1, 1], Math.max(0, m.y - at_(0.5).y) / R * 0.35), at(at_(0.55), nd, [w, len * 0.48, w]), sw);
        limb(u, [q, at_(0.15)], w * 0.25, w * 0.25, 4, c0, { cap: 0, sway: sw });
      } else {
        // くびれのある管。joint の色で節の輪を見せる
        limb(u, [at_(0), at_(0.18)], w * (p.neck ?? 0.55), w, p.seg ?? 6, col, { cap: 0, sway: sw });
        limb(u, [at_(0.18), at_(0.84)], w, w, p.seg ?? 6, col, { cap: 0, sway: sw });
        limb(u, [at_(0.84), at_(1)], w, w * (p.neck ?? 0.55), p.seg ?? 6, p.joint ? rgb(p.joint) : col, { cap: k === links - 1 && d === depth ? 1.6 : 0, sway: sw });
      }
      q = end;
      dir = nd;
    }
    if (d >= depth) return;
    const spin = r() * TAU;
    for (const s of [0, 1]) grow(q, dir.clone().addScaledVector(perp(dir, spin + s * Math.PI), p.open ?? 0.55).normalize(), d + 1, f);
  };
  for (let f = 0; f < (p.n ?? 2); f++) {
    const a = f * 2.39996;
    grow(V(Math.cos(a) * R, 0, Math.sin(a) * R), V(Math.cos(a) * (p.spread ?? 0.35), 1, Math.sin(a) * (p.spread ?? 0.35)).normalize(), 0, f);
  }
  return u;
}

export function crust(S, r, p) {
  const u = new Unit();
  const c0 = rgb(p.c);
  const c1 = rgb(p.c2 ?? p.c);
  const R = S * (p.R ?? 1.6);
  const ph = r() * 6;
  const rings = p.rings ?? 4;
  const seg = 18;
  const P = (i, j) => {
    const a = (i / seg) * TAU;
    const t = j / rings;
    const rr = R * t * (1 + 0.28 * Math.sin(a * 3 + ph) * t + 0.12 * Math.sin(a * 7 + ph * 2) * t);
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    const y = 0.0015 + S * (p.thick ?? 0.12) * (1 - t * t) + noise3(x * 240, 0.5, z * 240, 7) * S * (p.wrinkle ?? 0.1);
    return V(x, Math.max(0.001, y), z);
  };
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const col = mix(c0, c1, j === rings - 1 ? 1 : noise3(i * 0.9, j * 1.3, ph, 5) + 0.3);
    u.tri(P(i, j), P(i, j + 1), P(i + 1, j + 1), col);
    if (j) u.tri(P(i, j), P(i + 1, j + 1), P(i + 1, j), col);
  }
  return u;
}
