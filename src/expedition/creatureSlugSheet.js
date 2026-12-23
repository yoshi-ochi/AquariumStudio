import { V } from './creatureSlugLoft.js';

/**
 * 薄い張り出しの部品（第9弾）：側足（体のわきから立ち上がる膜）と、体の上に載る盾。loft（creatureSlugLoft.js）の体 B に付ける。
 */

/**
 * 側足。体の面の線 v に沿って t[0]→t[1] に根元を置き、外へ reach(u) の長さで立ち上げる。左右の両方を作り、[左の面の点, 右の面の点] の関数を返す。
 * S = { t, v, n：前後の数, fs：根元 0 → ふち 1 の刻み, reach(u, s), th：真上からの開き [根元, ふち]（負＝背中へかぶさる。u の関数も可）,
 *       wave(u, s)：ふちの波, back：ふちを後ろへずらす量, hex(k, u, s, h)：k は fs の帯の番号 }
 */
export function fold(out, B, S) {
  const { t, v = 0.7, n = 14, fs = [0, 0.35, 0.7, 0.92, 1], reach, wave = () => 0, back = 0, hex } = S;
  const thAt = typeof S.th === 'function' ? S.th : () => S.th;
  const make = (s) => (u, f) => {
    const [a, b] = thAt(u, s);
    const r = reach(u, s);
    const d = Math.abs(b - a) < 1e-3 ? 1e-3 : b - a;
    const up = (Math.sin(a + d * f) - Math.sin(a)) / d;
    const side = (Math.cos(a) - Math.cos(a + d * f)) / d;
    const e = B.P(t[0] + (t[1] - t[0]) * u, s * v);
    return e.add(V(-back * r * f * f, Math.max(-e.y + 0.004, r * up + 0.5 * wave(u, s) * f * f), s * (r * side + wave(u, s) * f * f)));
  };
  const sides = [-1, 1].map((s) => {
    const at = make(s);
    for (let i = 0; i < n; i++) for (let k = 0; k < fs.length - 1; k++) {
      const [u0, u1] = [i / n, (i + 1) / n];
      const [a, b, c, d] = [at(u0, fs[k]), at(u0, fs[k + 1]), at(u1, fs[k]), at(u1, fs[k + 1])];
      if (b.distanceToSquared(d) > 1e-11) out.push([a, b, d, hex(k, (u0 + u1) / 2, s, 0)]);
      if (a.distanceToSquared(c) > 1e-11) out.push([a, d, c, hex(k, (u0 + u1) / 2, s, 1)]);
    }
    return at;
  });
  return sides;
}
/** 面の外と内の両方へ、わずかに浮かせる向き */
const normal = (at, u, f) => {
  const a = at(Math.min(1, u + 0.02), f).sub(at(Math.max(0, u - 0.02), f));
  const b = at(u, Math.min(1, f + 0.04)).sub(at(u, Math.max(0, f - 0.04)));
  return a.cross(b).normalize();
};
/** 側足の面に貼る線。pts = [[u, f, 太さ], …]。両面に貼る */
export function sheetLine(out, at, pts, hex, lift = 0.003) {
  for (const side of [-1, 1]) {
    const e = pts.map(([u, f, w], i) => {
      const n = normal(at, u, f).multiplyScalar(side * lift);
      const [p, q] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
      const d = at(q[0], q[1]).sub(at(p[0], p[1])).cross(n).normalize().multiplyScalar(w);
      const o = at(u, f).add(n);
      return [o.clone().add(d), o.clone().sub(d)];
    });
    for (let i = 0; i < e.length - 1; i++) out.push([e[i][0], e[i][1], e[i + 1][0], hex], [e[i][1], e[i + 1][1], e[i + 1][0], hex]);
  }
}
/** 側足の面に貼る斑（両面） */
export function sheetDot(out, at, u, f, r, hex, { sides = 5, lift = 0.003, sx = 1 } = {}) {
  const c = at(u, f);
  const n = normal(at, u, f);
  const x = V(1, 0, 0).addScaledVector(n, -n.x).normalize();
  const y = n.clone().cross(x);
  for (const side of [-1, 1]) {
    const o = c.clone().addScaledVector(n, side * lift);
    const ring = Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 6.2832 + u * 9; const k = r * (0.85 + 0.3 * Math.abs(Math.sin(i * 2.3 + u * 31))); return o.clone().addScaledVector(x, Math.cos(a) * k * sx).addScaledVector(y, Math.sin(a) * k); });
    for (let i = 1; i < sides - 1; i++) out.push([ring[0], ring[i], ring[i + 1], hex]);
  }
}

/**
 * 体の上に載る盾（頭楯など）。half(u)：u（前 0 → 後ろ 1）での半幅（loft の v）。lift(u)：面からの浮き。
 * hex(k, u, s, h)：k は中央 0 → ふち 3。ふちは体まで下ろす
 */
export function shield(out, B, { t, n = 8, half, lift, hex }) {
  const fs = [0, 0.45, 0.93, 1];
  const at = (u, f, s, low = false) => {
    const tt = t[0] + (t[1] - t[0]) * u;
    const v = s * half(u) * f;
    return B.P(tt, v).addScaledVector(B.N(tt, v), low ? -0.004 : lift(u));
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n];
      const quad = (p, q, r, w, k) => {
        if (p.distanceToSquared(q) > 1e-10) out.push([p, q, r, hex(k, (a + b) / 2, s, 0)]);
        if (r.distanceToSquared(w) > 1e-10) out.push([q, w, r, hex(k, (a + b) / 2, s, 1)]);
      };
      for (let k = 0; k < 3; k++) quad(at(a, fs[k], s), at(a, fs[k + 1], s), at(b, fs[k], s), at(b, fs[k + 1], s), k);
      quad(at(a, 1, s), at(a, 1, s, true), at(b, 1, s), at(b, 1, s, true), 3);
    }
    for (const u of [0, 1]) for (let k = 0; k < 3; k++) if (half(u) > 0.02) out.push([at(u, fs[k], s), at(u, fs[k + 1], s), at(u, fs[k], s, true), hex(3, u, s, 0)], [at(u, fs[k + 1], s), at(u, fs[k + 1], s, true), at(u, fs[k], s, true), hex(3, u, s, 1)]);
  }
  return at;
}
