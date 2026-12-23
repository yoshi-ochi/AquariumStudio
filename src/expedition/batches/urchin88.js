import { V, Faces, TAU, mix, noise, rng, sides, skin, pipe, done, clamp, lerp } from './kit88.js';
import { cutPaint } from '../creaturePaint.js';

/**
 * 第88弾：ウニの仲間2種（参照なし型）。数値の出どころは docs/model/batches/88.md。どちらも +X が前
 *   pipeuni      パイプウニ：楕円の殻、鉛筆のように太く丸い三角の断面のとげ（根元の白い輪と明暗の帯）、殻をうめる短い平たいとげ
 *   takonomakura タコノマクラ：前後に長い、角の丸い五角形の円盤。背の5枚の花びら模様、全面の短いとげ
 */
const polar = (a, r, y) => V(Math.cos(a) * r, y, Math.sin(a) * r);

export function pipeuni(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8819);
  const [A, B, H, Y] = [0.17, 0.148, 0.098, 0.15]; // 殻の半径（前後・左右・上下）と中心の高さ
  const dark = mix(body, 0x4a1410, 0.45);
  const at = (el, a) => V(Math.cos(el) * Math.cos(a) * A, Y + Math.sin(el) * H * (el < 0 ? 0.85 : 1), Math.cos(el) * Math.sin(a) * B);
  const out = (el, a) => { const p = at(el, a); return V(p.x / A ** 2, (p.y - Y) / H ** 2, p.z / B ** 2).normalize(); };
  const E = [-1.3, -0.85, -0.4, 0, 0.4, 0.8, 1.2, 1.45];
  skin(f, E.map((e, j) => Array.from({ length: 16 }, (_, i) => at(e, ((i + (j % 2) * 0.5) / 16) * TAU))), () => mix(dark, body, 0.6 * r()), { capA: true, capB: true });
  // 太いとげ：[仰角, 本数, 長さ, 太さ, ずれ]。横のものが長く、下のものは短く平たい（底で体を支える）
  const rows = [[1.02, 5, 0.215, 0.021, 0.2], [0.62, 9, 0.315, 0.026, 0], [0.22, 11, 0.355, 0.0275, 0.5], [-0.16, 10, 0.31, 0.026, 0.1], [-0.62, 8, 0.15, 0.021, 0.4]];
  for (const [j, [el, n, len, w, off]] of rows.entries()) for (let i = 0; i < n; i++) {
    const a = ((i + off + 0.28 * (r() - 0.5)) / n) * TAU;
    const e = el + 0.16 * (r() - 0.5);
    const p = at(e, a);
    const d = out(e, a).add(V((r() - 0.5) * 0.22, j === 4 ? -0.35 : j === 3 ? 0.02 : 0.1 * r(), (r() - 0.5) * 0.22)).normalize();
    let L = len * (0.88 + 0.22 * r());
    if (d.y < -0.05) L = Math.min(L, (p.y - w * 0.75) / -d.y);
    const W = w * (0.9 + 0.2 * r());
    const [e1, e2] = sides(d);
    const S = [[-0.01, 0.62], [0.045, 0.66], [0.15, 1], [0.52, 1.06], [0.66, 0.98], [0.84, 0.82], [1, 0.46]];
    const turn = r() * TAU;
    skin(t, S.map(([q, k]) => Array.from({ length: 6 }, (_, m) => { const b = (m / 6) * TAU; const R = W * k * (1 + 0.13 * Math.cos(3 * b)); return p.clone().addScaledVector(d, L * q).addScaledVector(e1, Math.cos(b + turn) * R).addScaledVector(e2, Math.sin(b + turn) * R); })), (k, m) => {
      const base = mix(body, m % 2 ? fin : belly, 0.45);
      if (k === 0) return dark;
      if (k === 1) return mix(belly, 0xf6e2cc, 0.8); // 根元の白い輪
      return k === 3 ? mix(base, 0xf0c8a4, 0.52) : k > 4 ? mix(base, 0xf0c8a4, 0.16) : mix(base, dark, k === 4 ? 0.28 : 0.08);
    }, { capB: true });
  }
  // 短いとげ：頭の平たい多角形の柱が、敷石のように殻をうめる
  for (let k = 0; k < 88; k++) {
    const s = 0.985 - (1.25 * (k + 0.5)) / 88;
    const [el, a] = [Math.asin(s), k * 2.39996];
    const o = out(el, a);
    const p = at(el, a);
    const [e1, e2] = sides(o);
    const w = 0.0145 + 0.004 * r();
    const h = 0.02 + 0.008 * r();
    const R = (q, y) => Array.from({ length: 4 }, (_, i) => { const b = (i / 4) * TAU + k; return p.clone().addScaledVector(o, y).addScaledVector(e1, Math.cos(b) * q).addScaledVector(e2, Math.sin(b) * q); });
    const hex = mix(mix(body, 0x5a2030, 0.4), belly, 0.45 * r());
    skin(f, [R(w * 0.6, 0), R(w, h)], () => mix(hex, dark, 0.4), {});
    const [a0, a1, a2, a3] = R(w, h);
    f.tri(a0, a2, a1, hex); f.tri(a0, a3, a2, hex);
  }
  return done([f, t]);
}

export function takonomakura(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const r = rng(8820);
  // 輪郭：前が少しとがる五角形。長さ1に対して幅は約 0.88
  const edge = (a) => 0.5 * (1 + 0.035 * Math.cos(a * 5)) / Math.sqrt(Math.cos(a) ** 2 + (Math.sin(a) / 0.885) ** 2) * (1 - 0.02 * Math.cos(a));
  const PET = [0, 1, 2, 3, 4].map((k) => (k / 5) * TAU); // 花びらの向き：前1枚と左右2対
  /** 花びら：中心から見た位置（q は中心 0 → ふち 1）。正なら花びらの中。前の1枚は先が開く */
  const petal = (q, a) => {
    let best = -1;
    PET.forEach((b, k) => { const d = Math.abs(((a - b + Math.PI * 3) % TAU) - Math.PI) * q; const s = (q - 0.05) / 0.63; if (s <= 0 || s >= 1) return; const w = 0.15 * (k === 0 ? Math.sin(Math.min(1.75, s * 2.1)) ** 0.8 : Math.sin(Math.PI * s ** 0.8) ** 0.72); best = Math.max(best, (w - d) / 0.15); });
    return best;
  };
  const high = (q, a) => { const p = Math.max(0, petal(q, a)); return 0.062 + 0.112 * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, q / 0.93))) ** 0.8 + 0.012 * Math.sqrt(p) - (q > 0.93 ? (q - 0.93) * 0.4 : 0); };
  const top = (q, a) => { const R = edge(a) * q; return polar(a, R, high(q, a)); };
  const low = (q, a) => { const R = edge(a) * q; const g = Math.abs(((a * 5) / TAU + 100.5) % 1 - 0.5) * 2; return polar(a, R, 0.014 + 0.022 * q ** 8 + 0.022 * Math.exp(-q * q * 60) + 0.004 * clamp(1 - g * 5) * (q < 0.8 ? 1 : 0)); };
  const n = 40;
  const g0 = new Faces();
  const ring = (fn, q, j = 0) => Array.from({ length: n }, (_, i) => fn(q, ((i + (j % 2) * 0.5) / n) * TAU));
  const Q = [1, 0.96, 0.86, 0.74, 0.62, 0.48, 0.34, 0.2, 0.08];
  const felt = () => mix(mix(body, 0x7a4e24, 0.35), belly, 0.08 + 0.12 * r());
  skin(g0, [...[0.12, 0.5, 0.86, 0.98].map((q) => ring(low, q)), ...Q.map((q, j) => ring(top, q, j))], (j, i) => (j < 3 ? mix(body, belly, 0.4 + 0.2 * r()) : felt()), { capB: true });
  const m = ring(low, 0.12);
  for (let i = 0; i < n; i++) g0.tri(V(0, 0.052, 0), m[i], m[(i + 1) % n], 0x3a2a1a);
  // 花びらを濃い茶で塗り、中の小さい花びら形を体の色に戻す（孔の並ぶ帯がふちどりに見える）
  const field = (k) => (p) => { if (p.y < 0.055) return -1; const a = Math.atan2(p.z, p.x); return petal(Math.hypot(p.x, p.z) / edge(a), a) - k; };
  const deep = mix(fin, 0x2e1c0e, 0.45);
  let g = cutPaint(g0.build(true), field(0.02), deep, 0);
  g = cutPaint(g, field(0.5), mix(body, fin, 0.45), 0);
  // とげ：全面をおおう短い毛のようなとげ。花びらの上は色が濃い
  const N = 760;
  for (let k = 0; k < N; k++) {
    const under = k >= 620;
    const s = under ? (k - 620 + 0.5) / 140 : (k + 0.5) / 620;
    const q = under ? 0.2 + 0.76 * Math.sqrt(s) : 0.05 + 0.94 * Math.sqrt(s);
    const a = k * 2.39996;
    const S = under ? low : top;
    const p = S(q, a);
    const o = S(q, a + 0.04).sub(S(q, a - 0.04)).cross(S(Math.min(1, q + 0.02), a).sub(S(q - 0.02, a))).normalize();
    if (under ? o.y > 0 : o.y < 0) o.negate();
    const w = petal(q, a);
    if (!under && q > 0.94) o.add(polar(a, 1.1, 0)).normalize();
    const d = o.clone().add(V((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9)).normalize();
    let L = (under ? 0.014 : 0.017 + 0.009 * r()) * (q > 0.94 ? 1.3 : 1);
    if (d.y < -0.05) L = Math.min(L, (p.y - 0.0005) / -d.y);
    const [e1, e2] = sides(d);
    const T = [0, 1, 2].map((i) => { const b = (i / 3) * TAU + k; return p.clone().addScaledVector(o, -0.002).addScaledVector(e1, Math.cos(b) * 0.0062).addScaledVector(e2, Math.sin(b) * 0.0062); });
    const hex = !under && w > 0.02 && w < 0.52 ? mix(deep, body, 0.35 * r()) : mix(mix(body, belly, 0.6 * r()), 0x5a3e20, 0.25 * r());
    [0, 1, 2].forEach((i) => t.tri(T[i], p.clone().addScaledVector(d, L), T[(i + 1) % 3], mix(hex, i ? belly : 0x3a2814, 0.18)));
  }
  const parts = done([t, { build: () => g }]);
  return parts;
}
