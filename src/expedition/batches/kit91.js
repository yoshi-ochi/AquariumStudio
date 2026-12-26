import { mix, smooth } from '../creatureKit.js';
import { TAU, V, Faces, hash3, bellOf, skinBell, stripe, thread, hang, polar } from '../creatureJellyKit.js';
import { finish as finishJelly } from '../creatureSoftNettle.js';

/**
 * 第91弾（鉢クラゲ）の共通部品。傘の直径を1、+Y が上。傘・縞・触手は creatureJellyKit.js をそのまま使い、
 * ここには幕のひだ（curtain）・太い触手と口腕（limb）・縁弁（flaps）・いぼ（bump）・水管の網（net）を置く。
 */
export { mix, smooth, TAU, V, Faces, hash3, bellOf, skinBell, stripe, thread, hang, polar };
export const WHITE = 0xffffff;
export const GOLD = 2.39996;

/** 傘（内傘 → 外傘の順）。透ける部品は並べた順に描かれるので、縁弁はこのあとに足す */
export function bell(glass, B, In, { n = 32, ss, inSs = [0.35, 0.68, 1], hex, inHex }) {
  skinBell(glass, In, { n: 16, ss: inSs, down: true, hex: inHex });
  skinBell(glass, B, { n, ss, hex });
}

/** 縁弁 n 枚。rows：[下がり 0〜1, 半幅（1枚の幅が1）]。hex(枚, 段)。flare：下ほど外（＋）・内（−）へ寄せる割合 */
export function flaps(f, B, { n, drop, rows, hex, off = 0, flare = -0.03, vary = 0 }) {
  for (let i = 0; i < n; i++) {
    const D = drop * (1 - vary * hash3(i, 5, 9));
    const pt = (v, u) => { const p = B(((i + off + 0.5 + u) / n) * TAU, 1); return V(p.x * (1 + flare * v), p.y - D * v, p.z * (1 + flare * v)); };
    for (let k = 0; k < rows.length - 1; k++) {
      const [[v0, h0], [v1, h1]] = [rows[k], rows[k + 1]];
      const [a, b, c, d] = [pt(v0, -h0), pt(v0, h0), pt(v1, -h1), pt(v1, h1)];
      const o = V(a.x + b.x, 0, a.z + b.z);
      f.tri(a, b, c, hex(i, k), o);
      if (h1 > 0) f.tri(b, d, c, hex(i, k), o);
    }
  }
}

/** 傘の面に立つ、いぼ・粒・突起（k 角の錐）。long：放射方向への伸び。sink：裾を沈める深さ */
export function bump(f, B, a, s, { r, h, hex, k = 4, long = 1, spin = 0, sink = 0.003, dome = 0 }) {
  const o = B(a, s);
  const R = Math.max(0.03, Math.hypot(o.x, o.z));
  const e = 0.01;
  const ds = B(a, Math.min(1, s + e)).distanceTo(B(a, Math.max(0, s - e))) / (Math.min(1, s + e) - Math.max(0, s - e));
  const q = Array.from({ length: k }, (_, m) => { const g = (m / k) * TAU + spin; return B(a + (Math.cos(g) * r) / R, Math.min(1, Math.max(0.002, s + (Math.sin(g) * r * long) / ds)), -sink); });
  const top = B(a, s, h);
  const low = B(a, s, -h - sink);
  if (dome) { // 肩のある丸いいぼ：途中に輪を1つはさむ
    const mid = q.map((p) => p.clone().sub(o).multiplyScalar(dome).add(o).addScaledVector(top.clone().sub(o), 0.62));
    q.forEach((p, m) => { const n = (m + 1) % k; const c = (a1, b1, c1) => f.tri(a1, b1, c1, hex(m), a1.clone().add(b1).add(c1).divideScalar(3).sub(low)); c(p, q[n], mid[m]); c(q[n], mid[n], mid[m]); c(mid[m], mid[n], top); });
    return;
  }
  q.forEach((p, m) => { const p2 = q[(m + 1) % k]; f.tri(p, p2, top, typeof hex === 'function' ? hex(m) : hex, p.clone().add(p2).add(top).divideScalar(3).sub(low)); });
}

/** 芯の線の向き。ref：断面の角度 0 の向き（芯に直角な成分だけを使う） */
function frame(P, t, ref) {
  const p = P(t);
  const d = P(Math.min(1, t + 0.01)).sub(P(Math.max(0, t - 0.01))).normalize();
  const e1 = ref.clone().addScaledVector(d, -d.dot(ref)).normalize();
  return { p, d, e1, e2: d.clone().cross(e1) };
}

/** 幕：芯 P(t) から水平な向き dir(t) へ幅 w(t) で張り出し、外のふちが folds 回なめらかに波打つ。1区間4枚 */
export function curtain(f, P, { n, dir, w, wave = 0.55, folds = n / 4.6, ph = 0, ease = 1, hex }) {
  const q = Array.from({ length: n + 1 }, (_, k) => {
    const t = (k / n) ** ease;
    const { p, d, e1 } = frame(P, t, polar(dir(t), 1, 0));
    const s = d.clone().cross(e1);
    const g = (k / n) * folds * TAU + ph + 0.7 * Math.sin(k * 0.37 + ph);
    const W = w(t) * (0.96 + 0.08 * hash3(k, ph, 3));
    return [p.clone().addScaledVector(e1, 0.0005), p.clone().addScaledVector(e1, W * 0.55).addScaledVector(s, Math.sin(g - 0.5) * W * wave * 0.35), p.clone().addScaledVector(e1, W * (0.94 + 0.08 * Math.cos(g * 2))).addScaledVector(s, Math.sin(g) * W * wave)];
  });
  for (let k = 0; k < n; k++) for (let m = 0; m < 2; m++) {
    const [a, b, c, d] = [q[k][m], q[k][m + 1], q[k + 1][m], q[k + 1][m + 1]];
    const h = hex(k / n, m, k);
    if ((k + m) % 2) { f.tri(a, b, d, h); f.tri(a, d, c, hex(k / n, m, k + 0.5)); } else { f.tri(a, b, c, h); f.tri(b, d, c, hex(k / n, m, k + 0.5)); }
  }
}

/** 太い触手・口腕：芯 P のまわりの筒。w(t) 太さ、shape(角度, t, 列, 輪) 断面の倍率、hex(t, 列, 輪)。先は1点で閉じる */
export function limb(f, P, { n, sides = 4, w, hex, shape = null, ref = V(1, 0, 0), ph = 0, cap = false }) {
  const ring = (j) => {
    const t = j / n;
    const { p, e1, e2 } = frame(P, t, ref);
    return { p, q: Array.from({ length: sides }, (_, i) => { const a = (i / sides) * TAU + ph; const r = w(t) * (shape ? shape(a, t, i, j) : 1); return p.clone().addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r); }) };
  };
  const R = Array.from({ length: n + 1 }, (_, j) => ring(j));
  const put = (a, b, c, hx, o) => f.tri(a, b, c, hx, a.clone().add(b).add(c).divideScalar(3).sub(o));
  for (let j = 0; j < n; j++) for (let i = 0; i < sides; i++) {
    const k = (i + 1) % sides;
    const mid = R[j].p.clone().lerp(R[j + 1].p, 0.5);
    const [a, b, c, d] = [R[j].q[i], R[j].q[k], R[j + 1].q[i], R[j + 1].q[k]];
    if (j === n - 1 && !(w(1) > 1e-3)) { put(a, b, R[n].p, hex(j / n, i, j), mid); continue; }
    if ((i + j) % 2) { put(a, b, d, hex(j / n, i, j), mid); put(a, d, c, hex(j / n, i, j + 0.5), mid); } else { put(a, b, c, hex(j / n, i, j), mid); put(b, d, c, hex(j / n, i, j + 0.5), mid); }
  }
  if (w(1) > 1e-3) for (let i = 0; i < sides; i++) put(R[n].q[i], R[n].q[(i + 1) % sides], R[n].p.clone().add(P(1).sub(P(0.97)).normalize().multiplyScalar(w(1) * 0.7)), hex(1, i, n), R[n - 1].p);
  if (cap) for (let i = 0; i < sides; i++) put(R[0].q[i], R[0].q[(i + 1) % sides], R[0].p, hex(0, i, 0), R[1].p);
}

/** 口腕の面に散る小さな口のひだ（低い4角の錐を外へ向け、とげに見えないようにする）。from〜to：芯の範囲、arc：[中心の角度, 幅] */
export function tufts(f, P, { count, w, r, h, hex, seed = 0, from = 0.05, to = 0.98, arc = null }) {
  for (let i = 0; i < count; i++) {
    const t = from + (to - from) * ((i + hash3(i, seed, 1)) / count);
    const a = arc ? arc[0] + (hash3(i, seed, 2) - 0.5) * arc[1] : i * GOLD + seed;
    const { p, d, e1 } = frame(P, t, polar(a, 1, 0));
    const s = d.clone().cross(e1);
    const c = p.clone().addScaledVector(e1, w(t) * 0.8);
    const g = hash3(i, seed, 4) * TAU;
    const R = r * (0.7 + 0.6 * hash3(i, seed, 5));
    const q = [0, 1, 2, 3].map((m) => c.clone().addScaledVector(s, Math.cos(g + (m / 4) * TAU) * R).addScaledVector(d, Math.sin(g + (m / 4) * TAU) * R));
    const top = c.clone().addScaledVector(e1, h * (0.7 + 0.6 * hash3(i, seed, 6))).addScaledVector(d, h * 0.2);
    q.forEach((u, m) => { const v = q[(m + 1) % 4]; f.tri(u, v, top, hex(t, i, m), u.clone().add(v).add(top).divideScalar(3).sub(c).addScaledVector(e1, h * 0.2)); });
  }
}

/** 口柄・腕盤：[半径, 高さ] の表を回した柱。rib：ひと列おきのへこみ */
export function column(f, rows, { n = 16, rib = 0.14, hex }) {
  const at = (i, j) => polar((i / n) * TAU, rows[j][0] * (i % 2 ? 1 - rib : 1 + rib * 0.4), rows[j][1]);
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
    const o = polar(((i + 0.5) / n) * TAU, 1, rows[j + 1][0] > rows[j][0] ? 0.4 : -0.2);
    f.tri(a, b, c, hex(i, j), o);
    f.tri(b, d, c, hex(i, j + 0.5), o);
  }
}

/** 面に沿う網の目：levels [[s, 点の数]…] の点を、となりの段のいちばん近い点と結ぶ */
export function net(f, B, { levels, w, hex, lift = 0.004, jit = 0.5, seed = 0 }) {
  const rows = levels.map(([s, n], j) => Array.from({ length: n }, (_, i) => [((i + 0.5 * (j % 2) + (hash3(i, j, seed) - 0.5) * jit) / n) * TAU, s + (j && j < levels.length - 1 ? (hash3(j, i, seed + 3) - 0.5) * 0.4 * (levels[j][0] - levels[j - 1][0]) : 0)]));
  const gap = (a, b) => Math.abs(((a - b + Math.PI * 5) % TAU) - Math.PI);
  const near = (p, row) => row.reduce((m, q, i) => (gap(p[0], q[0]) < gap(p[0], row[m][0]) ? i : m), 0);
  for (let j = 0; j < rows.length - 1; j++) {
    const set = new Set();
    rows[j].forEach((p, i) => set.add(`${i},${near(p, rows[j + 1])}`));
    rows[j + 1].forEach((p, i) => set.add(`${near(p, rows[j])},${i}`));
    let e = 0;
    for (const key of set) {
      const [i, k] = key.split(',').map(Number);
      const [p, q] = [rows[j][i], rows[j + 1][k]];
      const d = ((q[0] - p[0] + Math.PI * 5) % TAU) - Math.PI;
      stripe(f, B, { ss: q[1] - p[1] > 0.13 ? [p[1], (p[1] + q[1]) / 2, q[1]] : [p[1], q[1]], ang: (s) => p[0] + (d * (s - p[1])) / (q[1] - p[1]), half: (s) => w * (1.15 - 0.5 * s), lift: lift + (e++ % 97) * 0.00002, hex: () => hex(p[1], i, j) });
    }
  }
}

/** 傘ごしに見える4つの生殖腺：中心側が開いた馬蹄の、ひだのある帯。R 中心からの距離、r 馬蹄の半径 */
export function gonads(f, { R, r, y, w, open = 1.7, n = 14, hex, amp = 0.012, tilt = 0.2, off = TAU / 8 }) {
  for (let k = 0; k < 4; k++) {
    const a0 = (k / 4) * TAU + off;
    const at = (i, e) => { const a = a0 + ((i / n) - 0.5) * (TAU - open); const q = r + e * w * (0.8 + 0.4 * hash3(i, k, 3)) + (i % 2 ? amp : -amp) * 0.5; return V(Math.cos(a0) * R + Math.cos(a) * q, y + (i % 2 ? amp : -amp) - tilt * e * w, Math.sin(a0) * R + Math.sin(a) * q); };
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [at(i, -0.5), at(i + 1, -0.5), at(i, 0.5), at(i + 1, 0.5)];
      f.tri(a, b, c, hex(i, k), V(0, 1, 0));
      f.tri(b, d, c, hex(i + 0.5, k), V(0, 1, 0));
    }
  }
}

/** 口腕4本（旗口クラゲ）：幕を何枚からせんに重ねる。lens 長さ、w 付け根の幅、sheets 1本の幕の数 */
export function lace(f, { r0, y0, lens, w, n = 32, sheets = 2, turn = 6, wave = 0.55, taper = 0.85, sway = 0.055, freq = 5.6, spread = 0.07, pull = -1.2, hex }) {
  lens.forEach((L, k) => {
    const a = (k / 4) * TAU + 0.35;
    const P = hang(polar(a, r0, y0), L, { lean: V(-0.09 - 0.05 * (k % 2), 0, spread * (k - 1.5)), sway, freq, ph: k * 1.7, pull });
    const W = (t) => w * (0.55 + 0.45 * smooth(0, 0.1, t)) * (1 - taper * smooth(0.1, 1, t) ** 0.85);
    for (let m = 0; m < sheets; m++) curtain(f, P, { n, dir: (t) => a + (m / sheets) * TAU + t * turn, w: (t) => W(t) * (m ? 0.86 : 1), wave, ph: k * 2.1 + m * 1.3, ease: 1.2, hex: (t, c, i) => hex(t, c, i, k * 7 + m) });
  });
}

/** 組み立ての仕上げ。glow は光る面（省略可） */
export function done(glass, f, opacity, glow = null) {
  const out = finishJelly(glass, f, opacity);
  if (glow) { const g = glow.build(true); g.userData.glow = true; out.parts.push(g); }
  return out;
}
