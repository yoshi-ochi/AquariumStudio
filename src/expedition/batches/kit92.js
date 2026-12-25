import * as THREE from 'three';
import { mix, smooth } from '../creatureKit.js';
import { TAU, V, Faces, hash3, bellOf, skinBell, stripe, thread, hang, frill, polar } from '../creatureJellyKit.js';

/**
 * 第92弾（クシクラゲ・ヒドロクラゲ・立方クラゲ・管クラゲ）の共通部品。寸法は体長（クラゲは傘の直径）を1、+Y が上。
 * 透ける面は Faces を分けて glass に、管・触手・くし板は不透明の f に、くし板のきらめきは glow に入れる。
 */
export { TAU, V, Faces, hash3, bellOf, skinBell, stripe, thread, hang, frill, polar, mix, smooth };
export const WHITE = 0xffffff;

/** 決まったシードの乱数（0〜1） */
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** 0〜1 を n 等分した列 */
export const steps = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/**
 * 格子の面。P(u, v) → 点。u を角度（x→z の向き）、v を上から下へ取ると、面は外を向く（flip で内向き）。
 * loop：u の端をつなぐ。hex(u, v, i, j, 三角形の番号)
 */
export function sheet(f, P, us, vs, hex, { flip = false, loop = false } = {}) {
  const n = us.length - 1;
  const q = vs.map((v) => us.map((u) => P(u, v)));
  if (loop) for (const r of q) r[n] = r[0];
  const put = (a, b, c, h) => (flip ? f.tri(a, c, b, h) : f.tri(a, b, c, h));
  for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < n; i++) {
    const [a, b, p, d] = [q[j][i], q[j][i + 1], q[j + 1][i], q[j + 1][i + 1]];
    const [u, v] = [(us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2];
    if ((i + j) % 2) { put(a, b, p, hex(u, v, i, j, 0)); put(b, d, p, hex(u, v, i, j, 1)); } else { put(a, b, d, hex(u, v, i, j, 0)); put(a, d, p, hex(u, v, i, j, 1)); }
  }
}

/** 一周する面（傘・袋）。S(角度, s)。s=0 が1点に集まる形でよい */
export const round = (f, S, n, ss, hex, flip = false) => sheet(f, S, steps(n, 0, TAU), ss, hex, { flip, loop: true });

/** 面 S(a, s) の外向きの法線 */
export function normal(S, a, s) {
  const e = 0.004;
  const s0 = Math.min(1 - e, Math.max(e, s));
  return S(a + e, s0).sub(S(a - e, s0)).cross(S(a, s0 + e).sub(S(a, s0 - e))).normalize();
}

/** 面に沿う細い帯（水管）。path(t) → [a, s] */
export function rail(f, S, path, { n, w, hex, lift = 0.003, flip = false }) {
  const q = steps(n).map((t) => {
    const [a, s] = path(t);
    const o = normal(S, a, s);
    const d = S(...path(Math.min(1, t + 0.02))).sub(S(...path(Math.max(0, t - 0.02)))).normalize();
    const e = d.clone().cross(o).normalize().multiplyScalar(typeof w === 'function' ? w(t) : w);
    const p = S(a, s).addScaledVector(o, lift);
    return [p.clone().add(e), p.clone().sub(e)];
  });
  for (let k = 0; k < n; k++) {
    const [[a, b], [p, d]] = [q[k], q[k + 1]];
    if (flip) { f.tri(a, p, b, hex(k / n, k)); f.tri(b, p, d, hex(k / n, k + 0.5)); } else { f.tri(a, b, p, hex(k / n, k)); f.tri(b, d, p, hex(k / n, k + 0.5)); }
  }
}

const HUES = [0xff5a6a, 0xffa040, 0xf6ec50, 0x50e87a, 0x38c8f0, 0x5a78ff, 0xc060f0];
/** 虹色（オビクラゲと同じ並び） */
export const rainbow = (u) => { const k = (((u % 1) + 1) % 1) * HUES.length; const i = Math.floor(k); return mix(HUES[i], HUES[(i + 1) % HUES.length], k - i); };

/** くし板の列：面 S の path(t) に沿って n 枚。上の縁は体につき、下の縁（毛の先）が少し浮く。同じ所に光の面を重ねる */
export function combRow(f, glow, S, path, { n, w, h, u0 = 0, turns = 2, seed = 0, lift = 0.004, pale = 0.36 }) {
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const [a, s] = path(t);
    const p = S(a, s);
    const o = normal(S, a, s);
    const d = S(...path(Math.min(1, t + 0.015))).sub(S(...path(Math.max(0, t - 0.015)))).normalize();
    const e = d.clone().cross(o).normalize().multiplyScalar(w(t));
    const at = (x, y, l) => p.clone().addScaledVector(e, x).addScaledVector(d, y * h).addScaledVector(o, l);
    const q = [at(1, -0.5, lift), at(-1, -0.5, lift), at(0.86, 0.5, lift + h * 0.4), at(-0.86, 0.5, lift + h * 0.4)];
    const hue = rainbow(u0 + t * turns);
    const hex = mix(hue, 0xdce6ee, pale + 0.2 * hash3(k, seed, 1)); // 影の面で色が濃くなりすぎないよう、灰みの白を混ぜる
    f.tri(q[0], q[1], q[2], hex);
    f.tri(q[1], q[3], q[2], mix(hex, WHITE, 0.16));
    const g = q.map((x) => x.clone().addScaledVector(o, 0.002));
    const lit = mix(hue, 0x000000, 0.7);
    glow.tri(g[0], g[1], g[2], lit);
    glow.tri(g[1], g[3], g[2], lit);
  }
}

/**
 * 芯の線 P(t) に沿う管。r(t) 半径、flat：第2の向きのつぶれ、ref：幅の向き（第1の向き）の手がかり。
 * 端は1点に閉じる。hex(t, 角度の番号, 輪の番号, 三角形の番号)
 */
export function pipe(f, P, r, { n, m = 6, flat = 1, ref = null, hex, ts = null, wob = null }) {
  const T = ts ?? steps(n);
  let e1 = null;
  const rings = T.map((t, k) => {
    const p = P(t);
    const d = P(Math.min(1, t + 0.01)).sub(P(Math.max(0, t - 0.01))).normalize();
    const base = ref ? (typeof ref === 'function' ? ref(t) : ref) : e1 ?? (Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0));
    e1 = base.clone().addScaledVector(d, -d.dot(base)).normalize();
    const e2 = d.clone().cross(e1);
    return Array.from({ length: m }, (_, i) => { const a = (i / m) * TAU; const R = r(t) * (wob ? wob(t, a, k) : 1); return p.clone().addScaledVector(e1, Math.cos(a) * R).addScaledVector(e2, Math.sin(a) * R * (typeof flat === 'function' ? flat(t) : flat)); });
  });
  const [A, Z] = [P(T[0]), P(T.at(-1))];
  const N = rings.length - 1;
  for (let i = 0; i < m; i++) {
    const e = (i + 1) % m;
    f.tri(A, rings[0][e], rings[0][i], hex(0, i, 0, 2));
    f.tri(Z, rings[N][i], rings[N][e], hex(1, i, N, 2));
    for (let k = 0; k < N; k++) {
      const [a, b, p, d] = [rings[k][i], rings[k][e], rings[k + 1][i], rings[k + 1][e]];
      const t = (T[k] + T[k + 1]) / 2;
      if ((i + k) % 2) { f.tri(a, b, p, hex(t, i, k, 0)); f.tri(b, d, p, hex(t, i, k, 1)); } else { f.tri(a, b, d, hex(t, i, k, 0)); f.tri(a, d, p, hex(t, i, k, 1)); }
    }
  }
}

/** 小さな塊（20面）。s：軸ごとの倍率 */
export function blob(f, p, r, hex, s = [1, 1, 1], turn = 0) {
  const g = new THREE.IcosahedronGeometry(r, 0).rotateY(turn).scale(...s).translate(p.x, p.y, p.z);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i += 3) f.tri(...[0, 1, 2].map((k) => V(a.getX(i + k), a.getY(i + k), a.getZ(i + k))), typeof hex === 'function' ? hex(i / 3) : hex);
  g.dispose();
}

/** 点のような粒（4面）。数の多い眼点・吸盤に使う */
export function bead(f, p, r, hex, turn = 0) {
  const q = [0, 1, 2].map((i) => V(p.x + Math.cos(turn + (i / 3) * TAU) * r, p.y - r * 0.45, p.z + Math.sin(turn + (i / 3) * TAU) * r));
  const t = V(p.x, p.y + r * 1.1, p.z);
  for (let i = 0; i < 3; i++) f.tri(t, q[(i + 1) % 3], q[i], hex);
  f.tri(q[0], q[1], q[2], hex);
}

/** 面 S の上の平たい斑・いぼ（m 角）。dome を付けると中央が盛り上がる */
export function dot(f, S, a, s, r, hex, { m = 5, lift = 0.003, dome = 0, turn = 0 } = {}) {
  const p = S(a, s);
  const o = normal(S, a, s);
  const e1 = V(0, 1, 0).addScaledVector(o, -o.y).normalize();
  const e2 = o.clone().cross(e1);
  const rim = Array.from({ length: m }, (_, i) => { const t = turn + (i / m) * TAU; return p.clone().addScaledVector(e1, Math.cos(t) * r).addScaledVector(e2, Math.sin(t) * r).addScaledVector(o, lift); });
  const c = p.clone().addScaledVector(o, lift + dome);
  for (let i = 0; i < m; i++) f.tri(c, rim[i], rim[(i + 1) % m], hex);
}

/** 縁をめぐる輪の帯（環状管・縁の輪） */
export function hoop(f, P, n, hex) {
  const q = steps(n, 0, TAU).map((a) => P(a));
  q[n] = q[0];
  for (let i = 0; i < n; i++) { const [[a, b], [p, d]] = [q[i], q[i + 1]]; f.tri(a, p, b, hex(i)); f.tri(b, p, d, hex(i + 0.5)); }
}

/** まとめ：透ける部品・不透明の部品・光る部品。y：上下のずらし（mode 2 は y が高いほど大きくすぼむ） */
export function pack(glass, f, { opacity = 0.3, glow = null, y = 0, mode = 2 } = {}) {
  const parts = [f.build(true)];
  if (glass) {
    const g = glass.build(true);
    g.userData.clear = true;
    g.userData.opacity = opacity;
    parts.push(g);
  }
  if (glow) { const l = glow.build(true); l.userData.glow = true; parts.push(l); }
  for (const p of parts) { if (!p.userData.glow) p.userData.photo = true; p.translate(0, y, 0); }
  return { parts, mode };
}
