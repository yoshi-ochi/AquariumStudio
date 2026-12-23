import { Faces, V } from './creatureZone.js';
import { hash3 } from './creatureHerpKit.js';
import { dot } from './creatureCephKit.js';

/** タコ・イカの腕と皮膚の模様（マダコ・ミズダコ・スルメイカ・コウイカ） */

const D = Math.PI / 180;

/** なめらかな乱数（0〜1）。位置を q で割った格子の値を補間する。まだら模様に使う */
export function blotch(p, q) {
  const g = [p.x / q, p.y / q, p.z / q];
  const i = g.map(Math.floor);
  const f = g.map((v, k) => { const t = v - i[k]; return t * t * (3 - 2 * t); });
  let s = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) s += hash3(i[0] + a, i[1] + b, i[2] + c + 0.37) * (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (c ? f[2] : 1 - f[2]);
  return s;
}

/**
 * 腕。芯の点 P[]・太さ r[]・口側（吸盤の側）の向き oral[] から、口側が平たい筒を張り、吸盤を2列に並べる。
 * skin(p, side, j)：side は 0 背側 → 1 口側。cups：{ from, to, n, size, hex, k, rows }（from・to は芯に沿った割合、size は腕の太さに対する半径）
 */
export function arm(f, cupF, { P, r, oral, skin, flat = 1, cups = null, half = [0, 62, 130] }) {
  const degs = [...half, ...half.map((d) => 360 - d).reverse().filter((d) => d !== 360)];
  const secs = P.map((p, j) => {
    const t = P[Math.min(P.length - 1, j + 1)].clone().sub(P[Math.max(0, j - 1)]).normalize();
    const o = oral[j].clone().addScaledVector(t, -oral[j].dot(t)).normalize();
    const s = t.clone().cross(o);
    return { p, o, s, r: r[j], ring: degs.map((d) => p.clone().addScaledVector(o, -Math.cos(d * D) * r[j] * flat * (Math.cos(d * D) < 0 ? 0.82 : 1)).addScaledVector(s, Math.sin(d * D) * r[j])) };
  });
  const n = degs.length;
  for (let j = 0; j < secs.length - 1; j++) for (let i = 0; i < n; i++) {
    const m = (i + 1) % n;
    const [a, b, c, d] = [secs[j].ring[i], secs[j].ring[m], secs[j + 1].ring[i], secs[j + 1].ring[m]];
    const mid = secs[j].p.clone().add(secs[j + 1].p).multiplyScalar(0.5);
    const lo = (degs[i] + (m ? degs[m] : 360)) / 2;
    const side = 1 - Math.abs(180 - lo) / 180;
    for (const q of (i + j) % 2 ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]]) {
      const g = q[0].clone().add(q[1]).add(q[2]).divideScalar(3);
      f.tri(...q, skin(g, side, j), g.clone().sub(mid));
    }
  }
  if (cups) for (let k = 0; k < cups.n; k++) {
    const u = (cups.from + ((cups.to - cups.from) * k) / (cups.n - 1)) * (secs.length - 1);
    const i = Math.min(secs.length - 2, Math.floor(u));
    const w = u - i;
    const L = (key) => secs[i][key].clone().lerp(secs[i + 1][key], w);
    const [p, o, s] = [L('p'), L('o').normalize(), L('s').normalize()];
    const R = secs[i].r + (secs[i + 1].r - secs[i].r) * w;
    for (const e of cups.rows ?? [-0.42, 0.42]) {
      const q = p.clone().addScaledVector(o, R * 0.74 * flat).addScaledVector(s, (e + (k % 2 ? 0.05 : -0.05)) * R);
      dot(cupF, q, o, R * cups.size, cups.hex, { k: cups.k ?? 4, h: R * 0.14 });
    }
  }
  return secs;
}

/** 輪（同じ点数の閉じた点列）をつなぐ。skin(p, j, i)。端はふさぐ */
export function rings(f, R, skin, { start = true, end = true } = {}) {
  const n = R[0].length;
  const mid = R.map((q) => q.reduce((m, p) => m.add(p), V(0, 0, 0)).divideScalar(n));
  const put = (q, c, j, i) => { const g = q[0].clone().add(q[1]).add(q[2]).divideScalar(3); f.tri(...q, skin(g, j, i), g.clone().sub(c)); };
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) {
    const m = (i + 1) % n;
    const [a, b, c, d] = [R[j][i], R[j][m], R[j + 1][i], R[j + 1][m]];
    const o = mid[j].clone().add(mid[j + 1]).multiplyScalar(0.5);
    for (const q of (i + j) % 2 ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]]) put(q, o, j, i);
  }
  for (const [on, j, k] of [[start, 0, 1], [end, R.length - 1, R.length - 2]]) if (on) for (let i = 0; i < n; i++) put([mid[j], R[j][i], R[j][(i + 1) % n]], mid[k], j, i);
}

/** 皮膚の突起：p から n の向きへ立つ、平たい（flat < 1）円すい */
export function papilla(f, p, n, r, h, hex, { k = 4, flat = 1, long = V(1, 0, 0), tip = hex } = {}) {
  const e1 = long.clone().addScaledVector(n, -long.dot(n)).normalize();
  const e2 = n.clone().cross(e1);
  const top = p.clone().addScaledVector(n, h);
  const q = Array.from({ length: k }, (_, i) => { const a = ((i + 0.5) / k) * Math.PI * 2; return p.clone().addScaledVector(n, -h * 0.15).addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r * flat); });
  q.forEach((v, i) => f.tri(v, q[(i + 1) % k], top, i % 2 ? hex : tip, v.clone().add(q[(i + 1) % k]).multiplyScalar(0.5).sub(p)));
}

export const lerpV = (a, b, t) => a.clone().lerp(b, t);
export { V, D, Faces };
