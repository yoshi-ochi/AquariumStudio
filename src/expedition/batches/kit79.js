import { mix } from '../creatureKit.js';
import { V, Faces, hash3, TAU } from '../creatureJellyKit.js';

/** 第79弾（ヒトデ・ウニ・ナマコ）で共有する部品：なめらかな斑の値、とげ・いぼ、腕の生えた盤 */

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const cell = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
/** なめらかにつながる乱数（0〜1）。面ごとの乱数だけで塗ると細かい市松に見えるので、斑はこれで決める */
export function noise(x, y, z) {
  const [i, j, k] = [x, y, z].map(Math.floor);
  const [a, b, c] = [x - i, y - j, z - k].map(ease);
  const f = (q, r) => lerp(cell(i, j + q, k + r), cell(i + 1, j + q, k + r), a);
  return lerp(lerp(f(0, 0), f(1, 0), b), lerp(f(0, 1), f(1, 1), b), c);
}

/** 向き d に直角な2方向 */
export function across(d, hint = V(0.31, 0.2, 0.93)) {
  const a = hint.clone().addScaledVector(d, -hint.dot(d)).normalize();
  return [a, d.clone().cross(a)];
}

/**
 * とげ・いぼ・管足：点列 pts を太さ rs でつなぐ n 角の管。最後の太さが 0 なら先をとがらせ、そうでなければふたをする。根元はふさがない（体に埋める）。
 * hex(段, 面)
 */
export function peg(f, pts, rs, hex, n = 3, turn = 0) {
  const last = pts.length - 1;
  const [a, b] = across(pts[last].clone().sub(pts[0]).normalize());
  const ring = pts.map((p, k) => Array.from({ length: n }, (_, i) => { const w = turn + (i / n) * TAU; return p.clone().addScaledVector(a, Math.cos(w) * rs[k]).addScaledVector(b, Math.sin(w) * rs[k]); }));
  for (let k = 0; k < last; k++) for (let i = 0; i < n; i++) {
    const [p, q, r, s] = [ring[k][i], ring[k][(i + 1) % n], ring[k + 1][i], ring[k + 1][(i + 1) % n]];
    const out = p.clone().add(q).multiplyScalar(0.5).sub(pts[k]);
    f.tri(p, q, r, hex(k, i), out);
    if (rs[k + 1] > 0) f.tri(q, s, r, hex(k, i), out);
  }
  if (rs[last] > 0) for (let i = 1; i < n - 1; i++) f.tri(ring[last][0], ring[last][i], ring[last][i + 1], hex(last, i), pts[last].clone().sub(pts[last - 1]));
}

/**
 * 腕の生えた盤（ヒトデ）を1枚の面で張る。隣の腕とは、腕のあいだの線の上の点を共有するので継ぎ目が出ない。
 *   n 腕の数、arms[i] = { R 腕の先までの長さ, bend 曲がり（ラジアン。腕の先での向きのずれ）, wave 逆への曲がり, lift 先の持ち上げ }
 *   W(s, t) 腕の半幅、T(s, t) 幅の広い高さから背まで、C(s, t) 幅の広い高さ、K(t) 腹の平らさ（1 で底が y=0、先で 0）。s は中心からの距離、t は腕の付け根 0 → 先 1
 *   inner 盤の分割、ts 腕の分割（0 は含めない）、top・bot 背と腹の分割
 *   hex({ i, s, t, u, up, m, h })。u は腕を横切る位置 -1〜1
 * 返り値の at(i, s, u, lift, up) は面の上の点と外向き
 */
export function star(f, { n, arms, W, T, C, K = () => 1, inner, ts, top = 8, bot = 4, hex }) {
  const tan = Math.tan(Math.PI / n);
  let [lo, hi] = [0, 0.5];
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (m * tan < W(m, 0)) lo = m; else hi = m; }
  const s0 = hi;
  const axis = arms.map((a, i) => { // 腕の芯の線（付け根から先へ、少しずつ向きを変える）
    const N = 60;
    const pts = [[0, 0, 0]];
    for (let k = 1; k <= N; k++) {
      const t = (k - 0.5) / N;
      const g = (a.bend ?? 0) * t * t + (a.wave ?? 0) * Math.sin(t * Math.PI) * t;
      const [x, z] = pts[k - 1];
      pts.push([x + Math.cos(g) / N, z + Math.sin(g) / N, g]);
    }
    return (t) => { const q = Math.min(N, Math.max(0, t * N)); const k = Math.min(N - 1, Math.floor(q)); return pts[k].map((v, j) => lerp(v, pts[k + 1][j], q - k)); };
  });
  const tOf = (i, s) => Math.min(1, Math.max(0, (s - s0) / (arms[i].R - s0)));
  const point = (i, s, u, up) => {
    const t = tOf(i, s);
    const w = Math.max(1e-4, W(s, t));
    const z = u * (s < s0 ? s * tan : w);
    const r = Math.min(1, Math.abs(z / w));
    const c = C(s, t);
    const y = (up ? c + T(s, t) * Math.sqrt(1 - r * r) : c - c * K(t) * (1 - r ** 3)) + (arms[i].lift ?? 0) * t * t;
    let [x, q] = [s, z];
    if (s > s0) { const [ax, az, g] = axis[i](t); const L = arms[i].R - s0; x = s0 + ax * L - Math.sin(g) * z; q = az * L + Math.cos(g) * z; }
    const a = (i / n) * TAU;
    return V(x * Math.cos(a) - q * Math.sin(a), y, x * Math.sin(a) + q * Math.cos(a));
  };
  const core = (i, s) => { const p = point(i, s, 0, true); const t = tOf(i, s); return p.setY(p.y - T(s, t)); };
  const at = (i, s, u, lift = 0, up = true) => {
    const e = 0.004;
    const p = point(i, s, u, up);
    const d = point(i, s + e, u, up).sub(point(i, Math.max(1e-4, s - e), u, up)).cross(point(i, s, Math.min(1, u + 0.05), up).sub(point(i, s, Math.max(-1, u - 0.05), up))).normalize();
    if (d.dot(s < s0 ? V(0, up ? 1 : -1, 0) : p.clone().sub(core(i, s)).add(V(0, up ? 0.01 : -0.01, 0))) < 0) d.negate();
    return { p: p.addScaledVector(d, lift), n: d };
  };
  for (let i = 0; i < n; i++) {
    const ss = [...Array.from({ length: inner + 1 }, (_, k) => (s0 * k) / inner), ...ts.map((t) => s0 + (arms[i].R - s0) * t)];
    for (const up of [true, false]) {
      const m = up ? top : bot;
      const us = Array.from({ length: m + 1 }, (_, k) => Math.sin((k / m - 0.5) * Math.PI));
      const P = ss.map((s) => us.map((u) => point(i, s, u, up)));
      const face = (a, b, c, s, u) => {
        const g = a.clone().add(b).add(c).divideScalar(3);
        const out = s < s0 ? V(0, up ? 1 : -1, 0) : g.clone().sub(core(i, s)).add(V(0, up ? 0.004 : -0.004, 0));
        f.tri(a, b, c, hex({ i, s, t: tOf(i, s), u, up, m: g, h: hash3(g.x, g.y, g.z + 3) }), out);
      };
      for (let j = 0; j < ss.length - 1; j++) for (let k = 0; k < m; k++) {
        const [a, b, c, d] = [P[j][k], P[j][k + 1], P[j + 1][k], P[j + 1][k + 1]];
        const [s, u] = [(ss[j] + ss[j + 1]) / 2, (us[k] + us[k + 1]) / 2];
        if (j === 0) face(a, c, d, s, u); // 中心は扇
        else if (k < m / 2) face(a, b, d, s, u), face(a, d, c, s, u);
        else face(a, b, c, s, u), face(b, d, c, s, u);
      }
    }
  }
  return { at, s0 };
}

export { V, Faces, hash3, TAU, mix, lerp };
