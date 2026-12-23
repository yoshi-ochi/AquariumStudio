import { Faces, V, hash3, mix, noise, peg, TAU, smooth, settle, finish } from './kit87.js';
import { bivalve, lay, UP, sheet, tentacle } from './bivalve87.js';

/**
 * 第87弾：シャコガイ（オオシャコガイ・ヒレジャコ）。参照なし型。値と出典は docs/model/batches/87.md。
 * ちょうつがいを下にして立ち、波形のふちのあいだから、色のある外套膜を上へ広げる。左右の殻の山と谷はかみ合う。
 */
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

function clamUp(T) {
  const f = new Faces();
  const { N, u0, u1 } = T; // 肋の数と、肋のある範囲
  const fold = (u, side) => Math.cos(((u - u0) / (u1 - u0)) * N * TAU - Math.PI + (side > 0 ? 0 : Math.PI)); // 山 1・谷 -1。左右で半分ずれる
  const inFold = (u) => smooth(u0 - 0.09, u0 + 0.06, u) * smooth(1 - u1 - 0.09, 1 - u1 + 0.06, 1 - u);
  const M = bivalve({
    margin: (u, side) => { const [x, y] = T.margin(u); return [x, y * (1 + T.tooth * fold(u, side) * inFold(u))]; },
    beak: T.beak, theta: T.theta, gape: T.gape, thick: 0.035, round: 0.12, edge: 0.1,
    bump: (u, s, side) => [0, T.amp * fold(u, side) * inFold(u) * smooth(0, 0.7, s) * s],
    wave: () => 0,
  });
  for (const side of [1, -1]) M.shell(f, side, { nu: T.nu, ss: T.ss, inner: [1, 0.7, 0.3], hex: (u, s) => T.hex(u, s, side, fold(u, side) * inFold(u)), inHex: (u, s) => (s > 0.8 ? T.hex(u, 0.95, side, 0) : 0xd8d2c2) });
  // 外套膜：殻のふちの内側から立ち上がり、外へ折れてふちにかぶさる
  const us = steps(T.m0, T.m1, T.mu);
  const flat = bivalve({ margin: T.margin, beak: T.beak, theta: T.theta, gape: T.gape, round: 0.12, edge: 0.1 });
  const up = V(0, 1, 0);
  /** w：0 中央、±1 殻のふち、±1.3 殻の外へかぶさった先 */
  const at = (u, w) => {
    const a = Math.abs(w);
    const side = w < 0 ? -1 : 1;
    const e = smooth(T.m0 - 0.02, T.m0 + 0.08, u) * smooth(1 - T.m1 - 0.02, 1 - T.m1 + 0.08, 1 - u);
    const rim = M.point(u, 0.985, side, 0.012);
    const frill = T.ruffle * Math.sin(u * T.frill + side);
    if (a > 1) { const q = (a - 1) / 0.3; return rim.clone().add(V(0, (0.03 - T.drape * q ** 1.5 + frill * 0.3 * q) * e, side * (0.052 * q ** 0.7 + 0.3 * frill * q) * e)); }
    const mid = flat.point(u, 0.95, 1).lerp(flat.point(u, 0.95, -1), 0.5).add(V(0, T.puff * e - 0.02, 0));
    return mid.lerp(rim.clone().add(V(0, 0.03 * e, 0)), a ** 1.7).add(V(0, (T.puff * 1.2 * Math.sin(a * Math.PI) + frill * 0.5 * smooth(0.5, 1, a)) * e, 0)).setZ(mid.z + (rim.z - mid.z) * a);
  };
  const ws = [-1.3, -1.15, -1, -0.82, -0.62, -0.42, -0.2, 0, 0.2, 0.42, 0.62, 0.82, 1, 1.15, 1.3];
  sheet(f, us.map((u) => ws.map((w) => at(u, w))), (j, i, q) => T.skin((us[j] + us[j + 1]) / 2, (ws[i] + ws[i + 1]) / 2, q), () => up);
  T.spots?.forEach(([u, w, r, h], k) => { // 外套膜の斑
    const p = at(u, w);
    const n = at(u + 0.01, w).sub(at(u - 0.01, w)).cross(at(u, w + 0.04).sub(at(u, w - 0.04))).normalize();
    if (n.y < 0) n.negate();
    const x = V(1, 0, 0).addScaledVector(n, -n.x).normalize();
    const z = n.clone().cross(x);
    const R = Array.from({ length: 6 }, (_, i) => p.clone().addScaledVector(n, 0.003).addScaledVector(x, Math.cos(i * TAU / 6 + k) * r * 1.3).addScaledVector(z, Math.sin(i * TAU / 6 + k) * r));
    const c = p.clone().addScaledVector(n, 0.008);
    for (let i = 0; i < 6; i++) f.tri(c, R[i], R[(i + 1) % 6], h, n);
  });
  // 入水管：外套膜の中央の細長い穴（前寄り）
  const slit = steps(-1, 1, 8).map((t) => { const u = T.inU + T.inW * t; const p = at(u, 0).add(V(0, 0.008, 0)); return [p, T.inR * Math.sqrt(Math.max(0, 1 - t * t)) + 0.002]; });
  for (let i = 0; i < slit.length - 1; i++) {
    const [[a, r], [b, q]] = [slit[i], slit[i + 1]];
    const P = (p, z, y = 0) => p.clone().add(V(0, y, z));
    for (const s of [-1, 1]) {
      f.tri(P(a, 0, -0.01), P(b, 0, -0.01), P(b, s * q), 0x14161a, up); f.tri(P(a, 0, -0.01), P(b, s * q), P(a, s * r), 0x14161a, up);
      const w = 0.016; // ふちの盛り上がり
      f.tri(P(a, s * r), P(b, s * q), P(b, s * (q + w), 0.012), T.rim, up); f.tri(P(a, s * r), P(b, s * (q + w), 0.012), P(a, s * (r + w), 0.012), T.rim, up);
      f.tri(P(a, s * (r + w), 0.012), P(b, s * (q + w), 0.012), P(b, s * (q + w * 2.2), -0.012), T.rim, V(0, 0.5, s)); f.tri(P(a, s * (r + w), 0.012), P(b, s * (q + w * 2.2), -0.012), P(a, s * (r + w * 2.2), -0.012), T.rim, V(0, 0.5, s));
      if (T.guard) for (const t of [0.2, 0.7]) tentacle(f, P(a, s * (r + 0.004), 0.006).lerp(P(b, s * (q + 0.004), 0.006), t), V(0, 0.75, -s * 0.65).normalize(), 0.036, 0.006, T.rim, { seg: 2 });
    }
  }
  // 出水管：後ろ寄りの、短い筒
  const o = at(T.outU, 0).add(V(0, -0.012, 0));
  peg(f, [o, o.clone().add(V(0.004, 0.03, 0)), o.clone().add(V(0.01, 0.06, 0))], [0.052, 0.036, 0.03], (j) => (j >= 2 ? 0x16181c : j ? T.rim : T.skin(T.outU, 0.1, 0)), 9);
  return { f, M, at, fold: (u, side) => fold(u, side) * inFold(u) };
}

/** 肋の山の位置（u）。side ごとに半分ずれる */
const crests = (T, side) => { const out = []; for (let k = -1; k <= T.N; k++) { const u = T.u0 + ((k + (side > 0 ? 0.5 : 0)) / T.N) * (T.u1 - T.u0); if (u >= T.u0 - 0.03 && u <= T.u1 + 0.03) out.push(u); } return out; };

const boat = (rx, h, cx = 0) => (u) => { const t = -2.05 + 4.1 * u; return [cx + rx * Math.sin(t) * (1 + 0.03 * Math.cos(t * 2)), h * 0.42 + h * 0.58 * Math.cos(t)]; };

export function oojakogai(c) {
  const { body, belly, fin } = c.colors;
  const chalk = mix(body, 0xe8e2d0, 0.4);
  const olive = mix(belly, 0x7a6a34, 0.45);
  const blue = mix(fin, 0x2aa0b8, 0.4);
  const T = {
    N: 4, u0: 0.17, u1: 0.83, tooth: 0.12, amp: 0.08, theta: 1.05, gape: 0.3, beak: 0.02, margin: boat(0.5, 0.6), nu: 56,
    ss: [0, 0.14, 0.28, 0.42, 0.55, 0.67, 0.78, 0.88, 1],
    m0: 0.12, m1: 0.88, mu: 52, puff: 0.03, drape: 0.045, ruffle: 0.035, frill: 95, inU: 0.36, inW: 0.09, inR: 0.03, outU: 0.63, rim: mix(blue, 0x8ad8d0, 0.35), guard: false,
    hex: (u, s, side, k) => mix(mix(chalk, 0x9a9478, k < -0.3 ? 0.5 : 0.08), 0x8a9a70, 0.45 * noise(u * 9, s * 7, side + 3) * (1 - s * 0.4) + (Math.round(s * 9) % 2 ? 0.08 : 0)),
    skin: (u, w, k) => {
      const a = Math.abs(w);
      if (a > 1.15) return mix(blue, 0x7ae0d8, 0.4 * hash3(Math.floor(u * 60), w > 0, 2)); // ふちの青緑
      const n = noise(u * 22, w * 3 + 7, 2);
      return mix(mix(olive, 0x5a4218, 0.75 * smooth(0.35, 0.7, n)), 0xb0a050, a < 0.15 ? 0.35 : 0.1 * k);
    },
  };
  T.spots = Array.from({ length: 64 }, (_, i) => { const s = i % 2 ? 1 : -1; return [0.17 + 0.66 * hash3(i, 1, 4), s * (0.45 + 0.6 * hash3(i, 2, 4) ** 0.6), 0.008 + 0.006 * hash3(i, 3, 4), mix(blue, 0x8af0e0, 0.5 * hash3(i, 5, 4))]; });
  const { f } = clamUp(T);
  return finish(settle(lay([f.build(true)], UP), { len: 1, axis: 'x' }), []);
}

export function hirejako(c) {
  const { body, belly, fin } = c.colors;
  const lemon = mix(body, 0xf4e4bc, 0.4);
  const peach = 0xe8b078;
  const brown = mix(belly, 0x6a4420, 0.35);
  const teal = mix(fin, 0x40a8b0, 0.4);
  const T = {
    N: 5, u0: 0.15, u1: 0.85, tooth: 0.08, amp: 0.06, theta: 1.12, gape: 0.26, beak: 0, margin: boat(0.45, 0.56), nu: 36,
    ss: [0, 0.16, 0.32, 0.48, 0.62, 0.76, 0.88, 1],
    m0: 0.12, m1: 0.88, mu: 36, puff: 0.035, drape: 0.04, ruffle: 0.035, frill: 110, inU: 0.36, inW: 0.085, inR: 0.024, outU: 0.63, rim: 0xd8c890, guard: true,
    hex: (u, s, side, k) => mix(mix(lemon, peach, k < -0.2 ? 0.45 : 0.12), 0xfaf4e0, 0.3 * noise(u * 9, s * 7, side + 3)),
    skin: (u, w) => {
      const a = Math.abs(w);
      if (a > 1.15) return mix(teal, 0x90e0d0, 0.4 * hash3(Math.floor(u * 60), w > 0, 2));
      return mix(mix(brown, 0xb08848, 0.55 * smooth(0.4, 0.7, noise(u * 16, w * 3, 5))), teal, 0.35 * smooth(0.6, 1, a));
    },
  };
  T.spots = Array.from({ length: 52 }, (_, i) => { const s = i % 2 ? 1 : -1; return [0.17 + 0.66 * hash3(i, 1, 8), s * (0.25 + 0.75 * hash3(i, 2, 8)), 0.009 + 0.008 * hash3(i, 3, 8), i % 3 ? mix(teal, 0xb8e0c0, 0.35) : 0xe8c878]; });
  const { f, M } = clamUp(T);
  // ひれ状の板：肋の山に、上へ反った半円の板が段になって並ぶ
  for (const side of [1, -1]) crests(T, side).forEach((u, q) => {
    [0.42, 0.61, 0.79].forEach((s, k) => {
      const ends = Math.min(1, 0.55 + Math.min(u - 0.05, 0.95 - u) * 3);
      const L = (0.045 + 0.1 * s) * ends * (0.9 + 0.25 * hash3(q, k, side));
      const du = 0.056;
      const cols = steps(-1, 1, 5);
      const foot = cols.map((t) => M.at(u + du * t * 0.85, s - 0.02 * t * t, side, -0.004));
      const mid = M.at(u, s, side);
      const dirOut = mid.n.clone().addScaledVector(V(0, 1, 0), 0.12).normalize();
      const row = (h, wide) => cols.map((t, i) => foot[i].p.clone().addScaledVector(dirOut, L * h * (1 - 0.5 * Math.abs(t) ** 3)).add(V(0, L * 0.38 * h * h, 0)).addScaledVector(foot[i].p.clone().sub(mid.p), wide * h));
      const rows = [foot.map((e) => e.p), row(0.55, 0.1), row(1, 0.18)];
      const back = V(0, 1, 0).addScaledVector(mid.n, -0.4).normalize();
      const hex = (j) => mix(lemon, j ? 0xfdf6e4 : peach, j ? 0.6 : 0.35);
      sheet(f, rows, (j) => mix(hex(j), 0xffffff, 0.15), () => back);
      sheet(f, rows.map((r) => r.map((p) => p.clone().addScaledVector(back, -0.007))), hex, () => back.clone().negate());
    });
  });
  return finish(settle(lay([f.build(true)], UP), { len: 1, axis: 'x' }), []);
}
