import { clamp, cross, lerp, mix, norm, rand } from './kit.js';

const TAU = Math.PI * 2;

/** 面の上に置く丸（面の丸みに沿う） */
function dot({ m, at, H, O }, t, v, r, hex, side, lift) {
  const n = r < 0.008 ? 5 : r < 0.014 ? 6 : 8;
  const hh = H(t);
  const rim = (i) => { const a = (i / n) * TAU + 0.5; const k = r * (0.92 + rand(Math.round(t * 91) + i, Math.round(v * 37)) * 0.16); return at(clamp(t + (Math.cos(a) * k) / O.L), clamp(v + (Math.sin(a) * k) / hh, 0.01, 0.99), side, lift); };
  const mid = at(t, v, side, lift * 1.5);
  for (let i = 0; i < n; i++) m.out([mid[0], mid[1], 0], mid, rim(i), rim(i + 1), hex);
}

/** 面に沿う線。taper：両端を細くする */
function line({ m, at, H, O }, pts, wd, hexOf, side, taper = false) {
  const fine = pts.flatMap((p, i) => { const e = pts[i + 1]; if (!e) return [p]; const n = Math.max(1, Math.ceil(Math.hypot((e[0] - p[0]) * O.L, (e[1] - p[1]) * H(p[0])) / 0.05)); return Array.from({ length: n }, (_, k) => [lerp(p[0], e[0], k / n), lerp(p[1], e[1], k / n)]); });
  const N = fine.length;
  const edge = (j, sg) => {
    const [a, b] = [fine[Math.max(0, j - 1)], fine[Math.min(N - 1, j + 1)]];
    const [t, v] = fine[j];
    const k = H(t);
    const [x, y] = [(b[0] - a[0]) * O.L, (b[1] - a[1]) * k];
    const l = Math.hypot(x, y) || 1;
    const w = wd * (taper ? 0.35 + 0.65 * Math.sin((Math.PI * j) / (N - 1)) : 1) * 0.5 * sg;
    return at(clamp(t - ((y / l) * w) / O.L, 0.003, 0.997), clamp(v + ((x / l) * w) / k, 0.005, 0.995), side, 0.0032);
  };
  for (let j = 0; j < N - 1; j++) {
    if (fine[j][0] < 0 || fine[j + 1][0] > 1 || Math.min(fine[j][1], fine[j + 1][1]) < -0.05 || Math.max(fine[j][1], fine[j + 1][1]) > 1.05) continue;
    const [a, b, c, d] = [edge(j, 1), edge(j, -1), edge(j + 1, 1), edge(j + 1, -1)];
    const o = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2, 0];
    const hex = typeof hexOf === 'function' ? hexOf(fine[j]) : hexOf;
    m.out(o, a, b, c, hex);
    m.out(o, b, d, c, hex);
  }
}

/** 目：白目の縁 → 虹彩 → 瞳を、低く丸い1つの山にする。光は小さく */
function eye(m, o, n0, r, iris, pupil, pk, sides = 12) {
  const d = norm(n0);
  const u = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d));
  const v = cross(d, u);
  const at = (x, y, h) => o.map((w, q) => w + u[q] * x + v[q] * y + d[q] * h);
  const ring = (R, h) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * TAU; return at(Math.cos(a) * R, Math.sin(a) * R, h); });
  const rings = [ring(r, -r * 0.2), ring(r * 0.86, r * 0.16), ring(r * pk, r * 0.27)];
  const cols = [mix(iris, 0x101010, 0.55), iris];
  for (let j = 0; j < 2; j++) for (let i = 0; i < sides; i++) {
    const [a, b, c, e] = [rings[j][i], rings[j][(i + 1) % sides], rings[j + 1][i], rings[j + 1][(i + 1) % sides]];
    const hex = j ? mix(iris, 0x000000, i < sides / 2 ? 0 : 0.12) : cols[0];
    m.tri(a, b, e, hex);
    m.tri(a, e, c, hex);
  }
  const top = at(0, 0, r * 0.36);
  for (let i = 0; i < sides; i++) m.tri(top, rings[2][i], rings[2][(i + 1) % sides], pupil);
  const s = r * 0.13;
  const [x, y] = [r * 0.18 * Math.sign(d[2] || 1), r * 0.24];
  m.tri(at(x - s, y - s * 0.6, r * 0.4), at(x + s, y - s * 0.6, r * 0.4), at(x, y + s, r * 0.4), 0xf4f6f8);
}

export const fishFace = {
  /** 体の上の細かい模様と、えらぶた・側線 */
  marks(F) {
    const { O, S, m, H, hexAt, sides, flat, small, at } = F;
    const lines = (S.l ?? []).map(([p, w, hex]) => [p, w, hex]);
    for (const [t, v, r, wd, hex, a0 = 0, a1 = TAU] of S.r ?? []) {
      const n = Math.max(8, Math.round((Math.abs(a1 - a0) * Math.max(0.1, r)) / 0.045));
      lines.push([Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [t + (Math.cos(a) * r) / O.L, v - (Math.sin(a) * r) / H(clamp(t, 0.1, 0.9))]; }), wd, hex]);
    }
    const dark = (k) => ([t, v]) => mix(hexAt(t, v), 0x000000, k);
    const pec = Math.max(0, ...O.fins.filter((f) => f.k === 'P').flatMap((f) => f.base.map((p) => p[0])), ...O.plates.filter((p) => p.k === 'P').flatMap((p) => p.a.map((q) => q[0])));
    const tg = clamp(pec ? (O.x0 - pec) / O.L - 0.008 : 0.27, 0.13, 0.36);
    F.tg = tg;
    if (!flat && S.gill !== 0 && !S.o) {
      if (S.shark) for (let i = 0; i < 5; i++) lines.push([[[tg - 0.076 + i * 0.019, 0.36], [tg - 0.071 + i * 0.019, 0.52], [tg - 0.076 + i * 0.019, 0.68]], 0.005, dark(0.42), true]);
      else {
        lines.push([[[tg - 0.035, 0.17], [tg - 0.006, 0.32], [tg + 0.004, 0.52], [tg - 0.012, 0.7], [tg - 0.055, 0.87]], 0.0055, dark(0.3), true]);
        lines.push([[[tg - 0.07, 0.36], [tg - 0.066, 0.56], [tg - 0.088, 0.72]], 0.0035, dark(0.16), true]);
      }
    }
    for (const side of sides) {
      for (const [p, w, hex, taper] of lines) line(F, p, w, hex, side, taper);
      for (const [t, v, r, hex] of small) dot(F, t, v, r, hex, side, 0.0036);
      (S.d ?? []).forEach(([n, r, hex, t0 = 0.1, t1 = 0.95, v0 = 0.08, v1 = 0.7], g) => {
        for (let i = 0; i < n; i++) dot(F, lerp(t0, t1, (i + 0.5 + (rand(i, g) - 0.5) * 0.7) / n), lerp(v0, v1, (i * 0.618 + 0.3) % 1), r * (0.75 + rand(i, g + 9) * 0.5), hex, side, 0.0036);
      });
    }
    // 糸・ひげ・とげ：3つの角の細い錐。先へ細る
    for (const [t, v, d, wd, hex] of S.x ?? []) for (const side of d[2] ? [1, -1] : [1]) {
      const o = at(t, v, d[2] ? side : 0);
      const tip = [o[0] + d[0], o[1] + d[1], o[2] + side * d[2]];
      const len = Math.hypot(...d);
      if (len < 0.07) { m.cone(o, tip, wd * 0.8, hex, 4); continue; }
      const sag = len * 0.08 * (d[1] < 0 ? -1 : 1);
      const mid = [0.35, 0.7].map((u) => o.map((q, i) => lerp(q, tip[i], u) + (i === 1 ? sag * Math.sin(u * Math.PI) : 0)));
      m.tube([o, ...mid, tip], [wd * 0.75, wd * 0.6, wd * 0.4, wd * 0.12], hex, { n: 3, cap0: false });
    }
    if (S.yolk) { const [t, r, hex] = S.yolk; const o = at(t, 1, 0); m.ball([o[0], o[1] - r * 0.35, 0], [r * 1.5, r, r * 0.85], hex, { n: 10, m: 7 }); }
    if (S.lamp) { const [t, v, d, r, hex] = S.lamp; const o = at(t, v, 0); m.ball([o[0] + d[0], o[1] + d[1], 0], [r, r, r], hex, { n: 7, m: 5 }); }
  },

  /** 目・口・シュモクザメの頭の板 */
  head(F) {
    const { O, S, R, m, H, X, at, normal, hexAt, sides, flat, cs, tg } = F;
    if (S.hammer) {
      const [span, chord, hex] = S.hammer;
      const y = at(0.05, 0.5)[1];
      // 板の断面：前の縁は丸く、後ろの縁は薄い。前の縁は中央がわずかにくぼむ
      const row = (u) => {
        const x = X(0) - chord * 0.5 * u ** 1.8 + (u < 0.18 ? -0.006 : 0);
        const [k, th] = [chord * (1 - u * 0.12), 0.022 * (1 - u * 0.35)];
        return [[x, y], [x - k * 0.12, y + th * 0.7], [x - k * 0.45, y + th], [x - k * 0.8, y + th * 0.5], [x - k, y], [x - k * 0.8, y - th * 0.45], [x - k * 0.45, y - th * 0.8], [x - k * 0.12, y - th * 0.6]].map((p) => [...p, span * u]);
      };
      for (const side of [1, -1]) {
        m.loft([0, 0.12, 0.28, 0.45, 0.62, 0.78, 0.92, 1].map((u) => row(u).map((p) => [p[0], p[1], p[2] * side])), (j, i) => (i > 3 ? cs?.at(-1) ?? 0xe8e4da : hex));
        eye(m, [X(0) - chord * 0.72, y, side * (span + 0.001)], [0.1, 0.05, side], 0.0085, S.iris ?? 0x9a968c, 0x0a0c10, 0.55, 8);
      }
      return;
    }
    if (!O.eye) return;
    const eyes = !flat ? [O.eye] : S.eyes === 'pair' ? [O.eye, [O.eye[0], 1 - O.eye[1]]] : S.eyes ?? [O.eye];
    for (const [t, v] of eyes) {
      const cap = Math.min(H(t) * 0.24, flat ? 1 : Math.max(0.006, tg * O.L * 0.17));
      const r = S.er ?? Math.min(cap, Math.max(0.0045, O.eye[2] * (S.o ? 1 : R.eye)));
      for (const side of sides) {
        const n = normal(t, v, side);
        const o = at(t, v, side);
        eye(m, o.map((p, i) => p + n[i] * r * 0.12), n, r, S.iris ?? O.eye[3] ?? 0xb8a878, S.pupil ?? 0x0a0c10, S.pk ?? 0.56, r > 0.014 ? 12 : 9);
      }
    }
    if (flat) return;
    // 口：吻端から目の下へ向かう切れ目
    const [a, b] = O.mouth && !S.mouth ? O.mouth : [[0.004, S.mouth ?? 0.6], [Math.min(0.085, O.eye[0] * 0.7), (S.mouth ?? 0.6) + 0.06]];
    const [p, q] = a[0] < b[0] ? [a, b] : [b, a];
    if (q[0] - p[0] > 0.008) for (const side of sides) line(F, [[Math.max(0.004, p[0]), p[1]], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.012], q], 0.0055, mix(hexAt(0.04, 0.6), 0x1a0c0a, 0.68), side, true);
  },
};
