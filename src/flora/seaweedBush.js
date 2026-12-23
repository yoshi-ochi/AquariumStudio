import { Unit, V, at, rgb, mix, bead } from './floraKit.js';
import { TAU, limb, fork, perp, bump } from './floraParts.js';
import { swayBy, lean } from './floraBrown.js';
import { foot } from './seaweedSheets.js';

/**
 * 海藻の形の型のうち、枝でできたもの（S は高さ m、p は種ごとの値）。
 *   bush    … 円柱の枝が二又に分かれ続ける（毛・輪・とげ・ふくらみ・かぎ）
 *   threads … 糸・紐の房（粘る紐、数珠の糸、絡んだ綿のような塊）
 *   plume   … 軸の左右や周りに小枝が並ぶ羽状の枝
 * 太さは高さに対する割合（下限つき）。
 */
const BEAD = bead();
const UP = V(0, 1, 0);

export function bush(S, r, p) {
  const u = new Unit().shade(S * 0.55, 0.58);
  const sw = swayBy(S, S * (p.sway ?? 0.07), 1.5);
  const c0 = rgb(p.c);
  const c1 = rgb(p.c2 ?? p.c);
  const depth = p.depth ?? 3;
  const rad = S * (p.rad ?? 0.022) + 0.0006;
  const seg = p.seg ?? 5;
  const n = p.n ?? 2;
  foot(u, r, rad * 1.2 + 0.002, c0, 4);
  const visit = (pts, r0, r1, d, last) => {
    const col = mix(c0, c1, d / (depth + 0.5));
    const a = pts[0], b = pts[pts.length - 1];
    const dir = b.clone().sub(a);
    const len = dir.length();
    dir.normalize();
    const path = p.curl ? Array.from({ length: 5 }, (_, i) => a.clone().addScaledVector(dir, (len * i) / 4).addScaledVector(perp(dir, i * 2.4 + d), rad * p.curl * (i % 4 ? 1 : 0))) : pts;
    if (p.fat) {
      // ふくらんだ中空の枝：中ほどが太く、節でくびれる
      const mid = a.clone().addScaledVector(dir, len * 0.5);
      limb(u, [a, mid], r0 * 0.45, r0 * p.fat, seg, col, { cap: 0, sway: sw });
      limb(u, [mid, b], r0 * p.fat, r0 * (last ? 0.5 : 0.45), seg, col, { cap: last ? 1.4 : 0, sway: sw });
    } else limb(u, path, r0, last ? r1 * (p.point ?? 1) : r1, seg, col, { cap: last ? p.cap ?? 0.9 : 0, sway: sw });
    const P = (t) => a.clone().addScaledVector(dir, len * t);
    for (let k = 0; k < (p.hair ?? 0); k++) {
      const q = P((k + 0.5) / p.hair);
      const out = perp(dir, k * 2.39996 + d).addScaledVector(dir, 0.35).normalize();
      const tip = q.clone().addScaledVector(out, S * (p.hairLen ?? 0.05));
      const side = perp(out, k).multiplyScalar(r0 * (p.hairW ?? 0.35));
      const hc = p.hairC ? rgb(p.hairC) : c1;
      u.tri(q.clone().add(side), tip, q.clone().sub(side), [col, hc, col], sw);
    }
    for (let k = 1; k <= (p.ring ?? 0); k++) {
      const q = P(k / (p.ring + 1));
      limb(u, [q.clone().addScaledVector(dir, -r0 * 0.35), q.clone().addScaledVector(dir, r0 * 0.35)], r0 * 1.35, r0 * 1.35, seg, rgb(p.ringC), { cap: 0, sway: sw });
    }
    for (let k = 0; k < (p.spike ?? 0); k++) {
      const out = perp(dir, k * 2.39996 + d * 1.7);
      bump(u, P((k + 0.7) / (p.spike + 0.6)).addScaledVector(out, r0 * 0.7), out.addScaledVector(dir, 0.3).normalize(), r0 * 0.55, S * (p.spikeLen ?? 0.035), mix(col, c1, 0.6), sw);
    }
    if (p.hook && last) {
      const s = perp(dir, d * 3 + a.x * 500);
      limb(u, [b, b.clone().addScaledVector(dir, len * 0.22).addScaledVector(s, len * 0.12), b.clone().addScaledVector(dir, len * 0.2).addScaledVector(s, len * 0.32), b.clone().addScaledVector(dir, len * 0.02).addScaledVector(s, len * 0.34)], r1 * 1.25, r1 * 0.6, 4, c1, { cap: 1, sway: sw });
    }
    if (p.knob && last) u.add(BEAD, c1, at(b, dir, r1 * p.knob), sw);
  };
  const step = S / depth / 0.95 + S * 0.02;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + r();
    const lx = n > 1 ? (p.spread ?? 0.45) : 0.1;
    fork(r, V(Math.cos(a) * rad, 0, Math.sin(a) * rad), V(Math.cos(a) * lx, 1, Math.sin(a) * lx).normalize(), step * 0.6 * (0.85 + r() * 0.3), rad, depth - 1 + (p.more ?? 0), visit, { open: p.open ?? 0.55, up: p.up ?? 0.3, shrink: p.shrink ?? 0.85, thin: p.thin ?? 0.82, three: p.three ?? 0.1 });
  }
  return u;
}

export function threads(S, r, p) {
  const u = new Unit().shade(S * 0.55, 0.65);
  const sw = swayBy(S, S * (p.sway ?? 0.14), 1.4);
  const c0 = rgb(p.c);
  const c1 = rgb(p.c2 ?? p.c);
  const n = p.n ?? 14;
  const rad = S * (p.rad ?? 0.008) + 0.0004;
  u.add(BEAD, c0, at([0, 0.002, 0], UP, rad * 3 + 0.002));
  for (let k = 0; k < n; k++) {
    const h = S * (0.55 + r() * 0.45);
    const a = k * 2.39996 + r();
    const out = (p.spread ?? 0.3) * (0.15 + r());
    const ph = r() * 6;
    const N = p.pts ?? 6;
    const pts = Array.from({ length: N }, (_, i) => {
      const t = i / (N - 1);
      const w = (p.wave ?? 0.06) * S * t;
      const coil = p.coil ? p.coil * S : 0;
      return V(
        Math.cos(a) * out * h * t + Math.sin(t * (p.freq ?? 7) + ph) * w + Math.cos(t * 22 + ph) * coil,
        h * t * (1 - (p.droop ?? 0) * t),
        Math.sin(a) * out * h * t + Math.cos(t * (p.freq ?? 7) + ph) * w + Math.sin(t * 22 + ph) * coil,
      );
    });
    const col = mix(c0, c1, r());
    if (p.beads) {
      for (let i = 1; i < N; i++) u.add(BEAD, i % 2 ? col : mix(col, c1, 0.5), at(pts[i].clone().add(pts[i - 1]).multiplyScalar(0.5), pts[i].clone().sub(pts[i - 1]), [rad * 1.5, pts[i].distanceTo(pts[i - 1]) * 0.55, rad * 1.5]), sw);
    } else limb(u, pts, rad, rad * (p.thin ?? 0.6), 3, col, { cap: 1, sway: sw });
    // 細い側枝
    for (let q = 0; q < (p.twig ?? 0); q++) {
      const i = 1 + Math.floor(r() * (N - 2));
      const dir = V(r() - 0.5, r() * 0.8, r() - 0.5).normalize();
      const end = pts[i].clone().addScaledVector(dir, S * (p.twigLen ?? 0.14));
      u.tri(pts[i].clone().addScaledVector(perp(dir, 0), rad), end, pts[i].clone().addScaledVector(perp(dir, 0), -rad), [col, c1, col], sw);
    }
  }
  // 絡み合った綿のような塊
  for (let k = 0; k < (p.tangle ?? 0); k++) {
    const q = V(r() - 0.5, r() * 0.9, r() - 0.5);
    q.multiplyScalar(S * 1.1).setY(Math.abs(q.y) * S + S * 0.08);
    if (Math.hypot(q.x, q.z) > S * 0.55) continue;
    const d = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(S * 0.16);
    const w = perp(d.clone().normalize(), r() * 6).multiplyScalar(rad * 1.3);
    u.tri(q.clone().add(w), q.clone().add(d), q.clone().sub(w), [c0, c1, c0], sw);
    u.tri(q.clone().add(w), q.clone().sub(d), q.clone().sub(w), [c0, mix(c0, c1, 0.5), c0], sw);
  }
  return u;
}

export function plume(S, r, p) {
  const u = new Unit().shade(S * 0.55, 0.6);
  const sw = swayBy(S, S * (p.sway ?? 0.1), 1.5);
  const c0 = rgb(p.c);
  const c1 = rgb(p.c2 ?? p.c);
  const stem = p.stemC ? rgb(p.stemC) : mix(c0, [0, 0, 0], 0.2);
  const n = p.n ?? 4;
  const count = p.count ?? 12;
  const axis = S * (p.axis ?? 0.01) + 0.0005;
  foot(u, r, axis * 1.5 + 0.002, stem, 4);
  for (let f = 0; f < n; f++) {
    const len = S * (0.6 + r() * 0.4);
    const m = at([(r() - 0.5) * 0.01, 0, (r() - 0.5) * 0.01], lean(n > 1 ? 0.12 + r() * (p.lean ?? 0.55) : 0.06, (f / n) * TAU + r()));
    const bend = (p.bend ?? 0.2) * r();
    const P = (t) => V(0, len * t, bend * t * t * len).applyMatrix4(m);
    limb(u, [0, 0.33, 0.66, 1].map(P), axis, axis * 0.45, 3, stem, { cap: 1, sway: sw });
    const front = V(0, 0, 1).transformDirection(m);
    for (let k = 0; k < count; k++) {
      const t = (p.from ?? 0.12) + (0.96 - (p.from ?? 0.12)) * (k / count);
      // 下から上へ短くなる三角の輪郭（round：先のほうまで長い）
      const l = len * (p.len ?? 0.24) * (p.round ? Math.sin(Math.PI * Math.min(0.9, t * 0.85 + 0.08)) : 1.08 - t);
      const ang = p.angle ?? 0.9;
      const sides = p.around ? [1] : p.comb ? [Math.floor(k / 3) % 2 ? 1 : -1] : [-1, 1];
      for (const s of sides) {
        const a = P(t);
        const out = p.around ? perp(V(0, 1, 0).transformDirection(m), k * 2.39996) : V(s, 0, 0).transformDirection(m);
        const dir = out.clone().multiplyScalar(Math.sin(ang)).addScaledVector(V(0, 1, 0).transformDirection(m), Math.cos(ang)).normalize();
        const end = a.clone().addScaledVector(dir, l).addScaledVector(V(0, 1, 0).transformDirection(m), l * (p.curl ?? 0));
        const w = len * (p.w ?? 0.012) + 0.0003;
        const side = V().crossVectors(dir, front).normalize().multiplyScalar(w);
        const col = mix(c0, c1, t);
        const mid = a.clone().lerp(end, 0.5).addScaledVector(V(0, 1, 0).transformDirection(m), -l * (p.curl ?? 0) * 0.2);
        u.tri(a, mid.clone().add(side), mid.clone().sub(side), col, sw);
        u.tri(mid.clone().add(side), end, mid.clone().sub(side), [col, c1, col], sw);
        // 小枝にさらに細かい枝
        for (let q = 1; q <= (p.sub ?? 0); q++) {
          const b = a.clone().lerp(end, q / (p.sub + 1));
          for (const z of [-1, 1]) {
            const e = b.clone().addScaledVector(dir, l * 0.14).addScaledVector(side.clone().normalize(), z * l * 0.18);
            u.tri(b.clone().addScaledVector(dir, -w), e, b.clone().addScaledVector(dir, w), [col, c1, col], sw);
          }
        }
      }
    }
  }
  return u;
}

