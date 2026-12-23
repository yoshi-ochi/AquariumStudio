import { Unit, V, at, rgb, mix, bead, blob, disc } from './floraKit.js';
import { TAU, limb, perp, leaf, curvePts, bump } from './floraParts.js';
import { swayBy, lean } from './floraBrown.js';
import { foot, panel, SHAPES } from './seaweedSheets.js';

/**
 * 海藻の形の型のうち、軸や柄に何かが付くもの（S は高さ m、p は種ごとの値）。
 *   stems … 軸に葉・気胞・盾・らっぱ形などが付く   crown … 柄の先に冠や大きな浮き袋
 *   creep … はう茎から葉が立つ（イワヅタ）
 */
const BEAD = bead();
const BALL = blob(1);
const PEA = blob(0); // 数の多い袋は面を減らす
const UP = V(0, 1, 0);

export function stems(S, r, p) {
  const u = new Unit().shade(S * 0.55, 0.6);
  const sw = swayBy(S, S * (p.sway ?? 0.1), 1.5);
  const c0 = rgb(p.c);
  const c1 = rgb(p.c2 ?? p.c);
  const stem = p.stemC ? rgb(p.stemC) : mix(c0, [0, 0, 0], 0.3);
  const n = p.n ?? 3;
  const count = p.count ?? 18;
  const rad = S * (p.rad ?? 0.012) + 0.0006;
  const size = S * (p.size ?? 0.08);
  foot(u, r, rad * 1.6 + 0.003, stem, 5);
  for (let f = 0; f < n; f++) {
    const len = S * (n > 1 ? 0.65 + r() * 0.35 : 0.95);
    const m = at([(r() - 0.5) * 0.012, 0, (r() - 0.5) * 0.012], lean(n > 1 ? 0.08 + r() * (p.lean ?? 0.45) : 0.04, (f / n) * TAU + r()));
    const wob = r() * 6;
    const P = (t) => V(Math.sin(t * 5 + wob) * len * 0.035, len * t, Math.cos(t * 4 + wob) * len * 0.035).applyMatrix4(m);
    limb(u, [0, 0.25, 0.5, 0.75, 1].map(P), rad, rad * 0.55, 5, stem, { cap: 0.8, sway: sw });
    const axis = V(0, 1, 0).transformDirection(m);
    for (let k = 0; k < count; k++) {
      const t = (p.from ?? 0.12) + (0.98 - (p.from ?? 0.12)) * (k / count);
      const q = P(t);
      const out = perp(axis, k * (p.whorl ? TAU / p.whorl : 2.39996) + (p.whorl ? Math.floor(k / p.whorl) * 0.5 : 0));
      const at0 = p.whorl ? P((p.from ?? 0.12) + 0.86 * (Math.floor(k / p.whorl) / Math.ceil(count / p.whorl))) : q;
      const dir = out.clone().addScaledVector(axis, p.rise ?? 0.45).normalize();
      const col = mix(c0, c1, t);
      const sc = size * (p.taper ? 1.15 - t * 0.7 : 0.85 + r() * 0.3);
      const tipAt = at0.clone().addScaledVector(dir, sc);
      switch (p.item) {
        case 'leaf':
          leaf(u, at(at0, dir), sc, sc * (p.lw ?? 0.28), { segs: 3, mid: mix(col, [0, 0, 0], 0.2), edge: col, serrate: p.serrate ?? 0.3, bend: 0.25, sway: sw });
          break;
        case 'scale':
          bump(u, at0.clone().addScaledVector(out, rad * 0.6), dir, sc * 0.4, sc, col, sw);
          break;
        case 'rod':
          limb(u, [at0, tipAt], sc * 0.14, sc * 0.11, 4, col, { cap: 1, sway: sw });
          break;
        case 'tuft': {
          // 短い小枝の先に、細い毛の房（ケヤリの仲間）
          const neck = at0.clone().addScaledVector(dir, sc * 0.3);
          limb(u, [at0, neck], rad * 0.5, rad * 0.6, 3, stem, { cap: 0, sway: sw });
          const hairs = p.hairs ?? 9;
          for (let j = 0; j < hairs; j++) {
            const o = perp(dir, j * 2.39996);
            const hd = dir.clone().addScaledVector(o, 0.15 + 0.5 * Math.sqrt((j + 0.5) / hairs)).normalize();
            const w = perp(hd, j).multiplyScalar(sc * 0.035);
            u.tri(neck.clone().sub(w), neck.clone().addScaledVector(hd, sc * 0.75), neck.clone().add(w), c1, sw);
          }
          break;
        }
        case 'spine':
          u.tri(at0.clone().addScaledVector(axis, rad), tipAt, at0.clone().addScaledVector(axis, -rad), [col, c1, col], sw);
          break;
        case 'shield':
          limb(u, [at0, tipAt], rad * 0.4, rad * 0.4, 3, stem, { cap: 0, sway: sw });
          u.add(disc(sc * 0.75, 7, 1, (tt) => sc * 0.25 * tt * tt), col, at(tipAt, dir), sw);
          break;
        case 'trumpet':
          // 先の開いたらっぱ形の葉。縁にとげ
          limb(u, [at0, tipAt], rad * 0.35, sc * 0.42, 6, col, { cap: 0, sway: sw });
          u.add(disc(sc * 0.42, 6, 1, (tt) => sc * 0.04 * (1 - tt)), c1, at(tipAt, dir), sw);
          for (let j = 0; j < 6; j++) {
            const o = perp(dir, (j / 6) * TAU);
            bump(u, tipAt.clone().addScaledVector(o, sc * 0.4), o.clone().addScaledVector(dir, 0.5).normalize(), sc * 0.08, sc * 0.22, mix(c1, [1, 1, 0.7], 0.3), sw);
          }
          break;
        case 'sac':
          u.addFaces(PEA, (mid) => mix(c1, [1, 1, 1], Math.max(0, (mid.y - tipAt.y) / sc) * 0.5), at(tipAt, dir, [sc * 0.42, sc * 0.55, sc * 0.42]), sw);
          break;
        default:
          break;
      }
      // 気胞
      if (p.vesicle && k % p.vevery === 1) {
        const v = p.vesicle;
        const o2 = perp(axis, k * 2.39996 + 2);
        const vd = o2.clone().addScaledVector(axis, 0.5).normalize();
        const vc = rgb(p.vc ?? p.c2 ?? p.c);
        const vs = S * (p.vsize ?? 0.022);
        const from = q.clone().addScaledVector(vd, vs);
        if (v === 'round') u.add(PEA, vc, at(from, vd, vs), sw);
        else if (v === 'spindle') {
          u.add(BEAD, vc, at(from.clone().addScaledVector(vd, vs), vd, [vs * 0.7, vs * 2.2, vs * 0.7]), sw);
          leaf(u, at(from.clone().addScaledVector(vd, vs * 3), vd), vs * 2, vs * 0.8, { segs: 2, mid: vc, edge: vc, sway: sw });
        } else for (let j = 0; j < 3; j++) u.add(PEA, vc, at(from.clone().addScaledVector(vd, vs * 1.5 * j), vd, [vs * 0.7, vs * 0.85, vs * 0.7]), sw);
      }
    }
    if (p.topTuft) for (let k = 0; k < 14; k++) {
      const d = V(Math.cos(k * 2.4) * 0.6, 0.5 + r() * 0.6, Math.sin(k * 2.4) * 0.6).normalize();
      const top = P(1);
      u.tri(top, top.clone().addScaledVector(d, S * p.topTuft), top.clone().addScaledVector(perp(d, k), rad * 0.7), [rgb(p.topC), mix(rgb(p.topC), [1, 1, 1], 0.2), rgb(p.topC)], sw);
    }
  }
  return u;
}

export function crown(S, r, p) {
  const u = new Unit().shade(S * 0.5, 0.65);
  const sw = swayBy(S, S * (p.sway ?? 0.09), 1.6);
  const c0 = rgb(p.c);
  const c1 = rgb(p.c2 ?? p.c);
  const stem = p.stemC ? rgb(p.stemC) : mix(c0, [0, 0, 0], 0.2);
  const rad = S * (p.rad ?? 0.025) + 0.001;
  const sh = S * (p.stipe ?? 0.6);
  foot(u, r, rad * 1.4, stem, 7);
  const top = V(S * 0.02, sh, 0);
  limb(u, [V(), V(S * 0.015, sh * 0.5, 0), top], rad, rad * (p.topR ?? 0.8), 7, stem, { cap: 0, sway: sw });
  for (let k = 1; k <= (p.rings ?? 0); k++) {
    const y = sh * (0.08 + (k / p.rings) * 0.6);
    limb(u, [V(0.01 * S, y, 0), V(0.01 * S, y + rad * 0.5, 0)], rad * 1.4, rad * 1.4, 7, mix(stem, [1, 1, 1], 0.2), { cap: 0, sway: sw });
  }
  if (p.float) {
    u.add(BALL, c1, at(top.clone().setY(sh + S * p.float * 0.7), UP, [S * p.float * 0.8, S * p.float, S * p.float * 0.8]), sw);
    top.y += S * p.float * 1.5;
  }
  if (p.mesh) {
    // 糸が網のように組んだ杯形の冠
    const R = S * p.mesh;
    const node = (i, j) => {
      const a = (i / 12) * TAU + j * 0.26, t = j / 4;
      return top.clone().add(V(Math.cos(a) * R * Math.sin(t * 1.7), R * (1 - Math.cos(t * 1.7)) * 0.8, Math.sin(a) * R * Math.sin(t * 1.7)));
    };
    for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) {
      for (const [a, b] of [[node(i, j), node(i, j + 1)], [node(i, j + 1), node(i + 1, j + 1)], [node(i, j), node(i + 1, j + 1)]]) limb(u, [a, b], R * 0.025, R * 0.025, 3, mix(c0, c1, j / 4), { cap: 0, sway: sw });
    }
    return u;
  }
  const n = p.n ?? 14;
  const len = S * (p.len ?? 0.4);
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996;
    const col = mix(c0, c1, r());
    const droop = p.droop ?? 1.1;
    if (p.curlTip) {
      // 先が内側へ巻く葉のロゼット
      const out = V(Math.cos(a), 0, Math.sin(a));
      const tilt = 0.45 + (k / n) * 0.8;
      const dir = out.clone().multiplyScalar(Math.sin(tilt)).setY(Math.cos(tilt)).normalize();
      const end = top.clone().addScaledVector(dir, len);
      leaf(u, at(top, dir), len, len * (p.w ?? 0.16), { segs: 6, mid: mix(col, [0, 0, 0], 0.3), edge: col, serrate: 0.25, sway: sw });
      limb(u, curvePts(end, out.clone().multiplyScalar(-0.6).setY(0.8).normalize(), len * 0.18, out, 3), len * 0.025, len * 0.012, 3, c1, { cap: 1, sway: sw });
    } else {
      const tilt = (p.tilt ?? 0.9) * (0.5 + r() * 0.8);
      panel(u, at(top, lean(tilt, a)), len * (0.7 + r() * 0.3), len * (p.w ?? 0.08), { nx: 2, ny: 7, shape: SHAPES.strap, ruffle: len * 0.012, bend: droop * (0.6 + r() * 0.6), mid: mix(col, [0, 0, 0], 0.2), edge: col, sway: sw, phase: k });
    }
  }
  // ネコアシコンブ：葉の付け根が内へ巻いた耳
  if (p.paws) for (const s of [-1, 1]) {
    limb(u, Array.from({ length: 9 }, (_, i) => {
      const t = i / 8, a = t * TAU * 1.2, R = S * p.paws * (1 - t * 0.6);
      return top.clone().add(V(s * (rad + R - Math.cos(a) * R), Math.sin(a) * R, 0));
    }), S * 0.03, S * 0.012, 5, c1, { cap: 1, sway: sw });
  }
  return u;
}

export function creep(S, r, p) {
  const u = new Unit().shade(S * 0.55, 0.65);
  const sw = swayBy(S, S * (p.sway ?? 0.1), 1.5);
  const c0 = rgb(p.c);
  const c1 = rgb(p.c2 ?? p.c);
  const stem = mix(c0, [0, 0, 0], 0.25);
  u.add(BEAD, stem, at([0, 0.002, 0], UP, [0.005, 0.0022, 0.005]));
  const n = p.n ?? 3;
  for (let f = 0; f < n; f++) {
    const h = S * (0.6 + r() * 0.4);
    const a = f * 2.39996;
    const base = V(Math.cos(a) * 0.009, 0, Math.sin(a) * 0.009);
    const m = at(base, lean(0.1 + r() * 0.35, a + r()));
    if (p.kind === 'blade') {
      panel(u, m, h, h * (p.w ?? 0.2), { nx: 2, ny: 12, shape: (t) => (t < 0.18 ? 0.22 : SHAPES.round(Math.max(0.06, (t - 0.12) / 0.9)) ** 0.35) * (1 + (p.teeth ?? 0.2) * ((Math.floor(t * 12) % 2) - 0.5)), bend: 0.15 + r() * 0.2, ruffle: h * 0.012, mid: mix(c0, [0, 0, 0], 0.15), edge: c1, sway: sw });
      continue;
    }
    const top = V(0, h, 0).applyMatrix4(m);
    limb(u, [base, top], S * 0.014 + 0.0004, S * 0.01 + 0.0003, 3, stem, { cap: 0.5, sway: sw });
    const count = p.count ?? 16;
    for (let k = 0; k < count; k++) {
      const t = 0.18 + 0.82 * (k / count);
      const out = perp(top.clone().sub(base).normalize(), k * 2.39996);
      const q = base.clone().lerp(top, t).addScaledVector(out, S * (p.off ?? 0.06));
      const col = mix(c0, c1, r());
      if (p.kind === 'disc') {
        const R = S * (p.R ?? 0.1);
        limb(u, [base.clone().lerp(top, t - 0.04), q], R * 0.14, R * 0.14, 3, stem, { cap: 0, sway: sw });
        u.add(disc(R, 7, 1, (tt) => R * 0.3 * tt * tt), col, at(q, out.clone().multiplyScalar(0.5).setY(1).normalize()), sw);
      } else u.add(PEA, col, at(q, out.clone().addScaledVector(UP, 0.4).normalize(), [S * (p.R ?? 0.055), S * (p.R ?? 0.055) * (p.long ?? 1), S * (p.R ?? 0.055)]), sw);
    }
  }
  return u;
}
