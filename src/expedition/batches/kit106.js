import { V, loft, feeler, ceras, rowsOf, eyes, finish, rnd } from '../creatureSlugLoft.js';
import { ridged } from '../creatureSlugMantleParts.js';
import { mixHex } from '../creatureSlugMantleChromo.js';

/**
 * 第106弾（ミノウミウシ・嚢舌類・頭楯類など）で共有する部品。体は断面の表（creatureSlugLoft.js の loft）から作る。
 * mino は creatureSlugMino.js の写しに、ミノの面の縦の線（cer.line）と平たいミノ（cer.make）を足したもの。
 */

/** 馬蹄形の束：足の側へ開く弧の上に並べる。shoes = [[x, 前後の幅, 本数, 倍率], …] */
function shoesOf(B, shoes, { v = [0.24, 0.72], th = [0.35, 1.35], lean = [0.45, 0.95], jit = 0.16 }, put) {
  shoes.forEach(([x, w, n, k = 1], i) => {
    const u = shoes.length > 1 ? i / (shoes.length - 1) : 0;
    for (const s of [-1, 1]) for (let j = 0; j < n; j++) {
      const f = n > 1 ? (j / (n - 1)) * 2 - 1 : 0;
      const e = rnd(i * 17 + j, s + 3) - 0.5;
      const d = Math.abs(f) ** 1.4;
      const [t, vv] = [B.T(x - w * f + e * 0.008), s * (v[0] + (v[1] - v[0]) * d + 0.1 * (j % 2))];
      const a = th[0] + (th[1] - th[0]) * d + e * jit;
      const l = lean[0] + (lean[1] - lean[0]) * u + (rnd(i * 7 + j, s + 9) - 0.5) * jit * 1.6 - 0.35 * -f * (w / 0.05) * 0.5;
      put(B.P(t, vv).addScaledVector(B.N(t, vv), -0.005), V(-Math.sin(l), Math.cos(a) * Math.cos(l), s * Math.sin(a) * Math.cos(l)), k * (1 - 0.35 * d) * (1 + e * jit), { i, j, s, f: d, u, r: rnd(i * 3 + j, s) });
    }
  });
}

/** ミノの外の面に、根元から先へ走る細い縦の線。to は面の向き、k は面の太さ（r に対する割合）の [根元, 中, 先] */
export function cerLine(out, base, dir, len, r, bend, to, hex, { u = [0.18, 0.5, 0.82], k = [0.8, 1.02, 0.72], w = 0.0024 } = {}) {
  const d = dir.clone().normalize();
  const n = to.clone().addScaledVector(d, -to.dot(d)).normalize();
  const q = n.clone().cross(d).multiplyScalar(w);
  const p = u.map((f, i) => { const o = base.clone().addScaledVector(d, len * f).addScaledVector(n, r * k[i] + 0.0012); return bend ? o.addScaledVector(bend, len * f * f) : o; });
  out.push([p[0].clone().add(q), p[0].clone().sub(q), p[1].clone().add(q), hex], [p[0].clone().sub(q), p[1].clone().sub(q), p[1].clone().add(q), hex], [p[1].clone().add(q), p[1].clone().sub(q), p[2], hex]);
}

/** ミノウミウシの形。項目は creatureSlugMino.js の先頭のとおり。足した項目：cer.line(q) → [[向き, 色], …]、cer.make(out, base, dir, len, q)（自分で形を作る） */
export function mino(S) {
  const out = [];
  const film = [];
  const x0 = S.x0 ?? 0.38;
  const B = loft(out, { x0, x1: S.x1 ?? -0.5, w: S.w, h: S.h, foot: S.foot ?? 1.15, n: S.n ?? 16, zc: S.zc, sec: S.sec, paint: S.paint, sole: S.sole });
  S.draw?.(B, out);
  const C = S.cer;
  const put = (base, dir, k, q) => {
    const len = C.len * k;
    if (C.make) { C.make(out, base, dir, len, q, film); return; }
    const bend = C.bend && V(C.bend[0], C.bend[1], -q.s * (C.bend[2] ?? 0));
    const r = C.r * (0.55 + 0.45 * k);
    ceras(out, base, dir, len, r, C.bands(q), { sides: C.sides ?? 4, bend: bend && bend.clone().multiplyScalar(len) });
    C.line?.(q).forEach(([to, hex]) => cerLine(out, base, dir, len, r, bend && bend.clone(), to, hex, C.lineAt));
  };
  if (S.rows) rowsOf(B, S.rows, S.place ?? {}, put);
  if (S.shoes) shoesOf(B, S.shoes, S.place ?? {}, put);
  const R = S.rhino;
  for (const s of [-1, 1]) {
    const at = B.P(B.T(R.x ?? x0 - 0.07), s * (R.v ?? 0.34)).add(V(0, -0.004, 0));
    const dir = V(R.fx ?? 0.25, 1, s * (R.out ?? 0.35)).normalize();
    if (R.kind === 'fold') ridged(out, at, dir, R.len, R.r, R.cols, { n: 6, sides: 5, stem: 0.26, taper: 0.55, ...R.fold });
    else {
      const p = (t, b = 0) => at.clone().addScaledVector(dir, R.len * t).add(V(-0.25 * R.len * b, 0, 0));
      feeler(out, [p(0), p(0.35, 0), p(0.7, 0.2), p(1, 0.5)], R.r, R.r * 0.42, R.cols, { sides: 5 });
    }
  }
  const O = S.oral;
  const mouth = (s, t) => { const [f, o, up] = [O.fwd ?? 0.6, O.out ?? 0.72, O.up ?? 0.12]; return V(x0 - 0.018, B.H(0.04) * 0.5, s * B.W(0.05) * 0.6).add(V(O.len * f * Math.sin(t * 1.5), O.len * (up * t + 0.1 * t * t), s * O.len * o * t * (0.7 + 0.3 * t))); };
  if (O) for (const s of [-1, 1]) {
    feeler(out, [mouth(s, 0), mouth(s, 0.33), mouth(s, 0.66), mouth(s, 1)], O.r, O.r * 0.4, O.cols, { sides: 5 });
    if (O.line) { // 上の面の線：根元から先の手前まで
      const us = [0.02, 0.25, 0.48, O.lineTo ?? 0.66];
      const p = us.map((u) => mouth(s, u).add(V(0, O.r * (1.16 - 0.6 * u) + 0.0012, 0)));
      const w = V(0.7, 0, -s * 0.7).multiplyScalar(O.r * 0.34);
      for (let i = 0; i < 3; i++) out.push([p[i].clone().add(w), p[i].clone().sub(w), p[i + 1].clone().add(w), O.line], [p[i].clone().sub(w), p[i + 1].clone().sub(w), p[i + 1].clone().add(w), O.line]);
    }
  }
  const K = S.corner;
  if (K) for (const s of [-1, 1]) {
    const at = V(x0 - 0.045, 0.012, s * B.W(0.08) * 0.9);
    feeler(out, [at, at.clone().add(V(0.012, 0, s * K.len * 0.55)), at.clone().add(V(-0.35 * K.len, 0, s * K.len))], K.r, K.r * 0.4, [[0, K.hex], [0.7, K.tip ?? K.hex]], { sides: 4 });
  }
  if (S.eye) eyes(B, S.eye[0], S.eye[1], 0.006);
  return finish(out, film, S.opacity ?? 0.3);
}

/** 前から後ろへ走る線：[始まり, 終わり]、中央からの割合 v（数か関数）、半幅 w */
export const line = (B, v, hex, w, [a, b], { n = 5, sub = 3, lift = 0.004 } = {}) => {
  const f = typeof v === 'function' ? v : () => v;
  B.streak(Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [t, f(t), i === 0 || i === n ? w * 0.25 : w]; }), hex, { sub, lift });
};
/** ばらばらの細かい点 */
export const flecks = (B, n, hexOf, r, { t = [0.03, 0.95], v = 0.9, seed = 1, ...o } = {}) => {
  for (let i = 0; i < n; i++) B.blob(t[0] + (t[1] - t[0]) * ((i * 0.618 + 0.13 * rnd(i, seed)) % 1), v * (rnd(i, seed + 1) * 2 - 1), r * (0.75 + 0.5 * rnd(i, seed + 2)), typeof hexOf === 'function' ? hexOf(i) : hexOf, { sides: 5, seed: i + seed, lift: 0.0028, ...o });
};
/** となりの面と少しだけ違う色 */
export const tone = (a, b) => (q) => mixHex(a, b, q.r);

export { V, mixHex, rnd, loft, feeler, ceras, rowsOf, eyes, finish, ridged };
