import { curve, hash3 } from './creatureHerpKit.js';
import { V, Faces } from './creatureZone.js';

/**
 * 鉢クラゲ（アカクラゲ・パシフィックシーネットル・アマクサクラゲ・エチゼンクラゲ）の共通部品。傘の直径を1、+Y を上とする。
 * 傘は透ける部品（userData.clear）、縞・生殖腺・口腕・触手は不透明な部品に分けて作る。不透明な側が奥行きを書くので、重なりの順が狂わない。
 */
export const TAU = Math.PI * 2;
export const polar = (a, r, y) => V(Math.cos(a) * r, y, Math.sin(a) * r);
const cen = (q) => q[0].clone().add(q[1]).add(q[2]).divideScalar(3);

/** 傘の面。rows：[頂からの位置 s（0〜1）, 半径, 高さ] → B(角度, s, 持ち上げ) */
export function bellOf(rows) {
  const r = curve(rows.map(([s, v]) => [s, v]));
  const y = curve(rows.map(([s, , v]) => [s, v]));
  return (a, s, lift = 0) => {
    if (!lift) return polar(a, r(s), y(s));
    const e = 0.01;
    const [dr, dy] = [r(Math.min(1, s + e)) - r(Math.max(0, s - e)), y(Math.min(1, s + e)) - y(Math.max(0, s - e))];
    const m = Math.hypot(dr, dy) || 1;
    return polar(a, r(s) - (dy / m) * lift, y(s) + (dr / m) * lift);
  };
}

/** 傘の面を n 列、ss の輪で張る。hex(a, s, 列, 段)。頂は扇で閉じる。turn を付けると輪ごとに半列ずらす（格子に見えない） */
export function skinBell(f, B, { n, ss, hex, down = false }) {
  const pt = (i, j) => B(((i + (j % 2) * 0.5) / n) * TAU, ss[j]);
  const top = B(0, 0);
  const put = (q, j, i) => { const g = cen(q); const o = V(g.x, 0.12 + 0.2 * (1 - ss[j]), g.z); f.tri(...q, hex(Math.atan2(g.z, g.x), (ss[j] + ss[Math.min(ss.length - 1, j + 1)]) / 2, i, j), down ? o.negate() : o); };
  for (let i = 0; i < n; i++) put([top, pt(i, 0), pt(i + 1, 0)], 0, i);
  for (let j = 0; j < ss.length - 1; j++) for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [pt(i, j), pt(i + 1, j), pt(i, j + 1), pt(i + 1, j + 1)];
    for (const q of j % 2 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]]) put(q, j, i);
  }
}

/** 縁弁：傘の縁から下がる、先の丸い小さな垂れ n 枚。off は1枚の幅を単位にしたずれ */
export function lappets(f, B, { n, drop, tuck = 0.012, hex, off = 0, gap = 0.1 }) {
  for (let i = 0; i < n; i++) {
    const at = (u, k) => { const a = ((i + off + u) / n) * TAU; const p = B(a, 1); return V(p.x * (1 - tuck * k * 2), p.y - drop * k, p.z * (1 - tuck * k * 2)); };
    const [a, b, c, d, e] = [at(0, 0), at(1, 0), at(gap + 0.08, 0.68), at(0.92 - gap, 0.68), at(0.5, 1)];
    const o = V(a.x + b.x, 0, a.z + b.z);
    f.tri(a, b, c, hex(i, 0), o);
    f.tri(b, d, c, hex(i, 1), o);
    f.tri(c, d, e, hex(i, 2), o);
  }
}

/** 傘に沿う細い帯（縞・放射管）。ang(s)：帯の中心の角度、half(s)：半幅（弧の長さ） */
export function stripe(f, B, { ss, ang, half, lift = 0.004, hex }) {
  const pair = ss.map((s) => { const p = B(ang(s), s); const w = half(s) / Math.max(0.03, Math.hypot(p.x, p.z)); return [B(ang(s) - w, s, lift), B(ang(s) + w, s, lift)]; });
  for (let k = 0; k < pair.length - 1; k++) {
    const [a, b] = pair[k];
    const [c, d] = pair[k + 1];
    const o = V(a.x, 0.3, a.z).multiplyScalar(lift < 0 ? -1 : 1);
    f.tri(a, b, c, hex(ss[k], k), o);
    f.tri(b, d, c, hex(ss[k], k + 0.5), o);
  }
}

/** 芯の線 P(t) に沿う向き：t での中心・接線・直交する2方向 */
function frame(P, t) {
  const p = P(t);
  const d = P(Math.min(1, t + 0.01)).sub(P(Math.max(0, t - 0.01))).normalize();
  const e1 = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
  return { p, d, e1, e2: d.clone().cross(e1) };
}

/** 触手・付属器：細い帯。面の向きを少しずつねじって、どこから見ても消えないようにする */
export function thread(f, P, { n, w, hex, twist = 5, ph = 0 }) {
  const q = Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    const { p, e1, e2 } = frame(P, t);
    const a = ph + twist * t;
    const h = e1.multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)).multiplyScalar(w(t));
    return [p.clone().sub(h), p.clone().add(h)];
  });
  for (let k = 0; k < n; k++) {
    const [a, b] = q[k];
    const [c, d] = q[k + 1];
    f.tri(a, b, c, hex(k / n, k));
    if (k < n - 1 || w(1) > 1e-4) f.tri(b, d, c, hex(k / n, k + 0.5));
  }
}

/**
 * ひだのある膜（口腕の翼）。芯の線 P(t) から dir(t)（芯のまわりの角度）の向きへ幅 w(t) で張り出し、外のふちが波打つ。
 * 内・中・外の3列。wave：ふちの波の大きさ（幅に対する割合）。hex(t, 列, k)
 */
export function frill(f, P, { n, dir, w, wave = 0.42, hex, ph = 0, ease = 1 }) {
  const q = Array.from({ length: n + 1 }, (_, k) => {
    const t = (k / n) ** ease;
    const { p, d, e1, e2 } = frame(P, t);
    const a = dir(t);
    const u = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
    const s = d.clone().cross(u);
    const z = Math.sin(k * 2.2 + ph * 1.3); // 折り目が等間隔のぎざぎざにならないよう、波の山を面の刻みからずらす
    const h = hash3(k, ph, 3);
    const W = w(t);
    return [p, p.clone().addScaledVector(u, W * 0.52).addScaledVector(s, z * W * wave * 0.3), p.clone().addScaledVector(u, W * (0.93 + 0.12 * h)).addScaledVector(s, z * W * wave * (0.7 + 0.5 * h)).addScaledVector(d, -W * (0.12 + 0.12 * h))];
  });
  for (let k = 0; k < n; k++) for (let m = 0; m < 2; m++) {
    const [a, b, c, d] = [q[k][m], q[k][m + 1], q[k + 1][m], q[k + 1][m + 1]];
    for (const [i, t] of (k + m) % 2 ? [[0, [a, b, d]], [1, [a, d, c]]] : [[0, [a, b, c]], [1, [b, d, c]]]) f.tri(...t, hex(k / n, m, k + i * 0.5));
  }
}

/** 水の流れになびく下がり線：始点 o から長さ len だけ垂れる。lean：流れで寄る量、sway：うねりの大きさ */
export function hang(o, len, { lean = V(-0.12, 0, 0.04), sway = 0.03, freq = 5, ph = 0, pull = 0 } = {}) {
  return (t) => V(
    o.x * (1 - pull * t) + lean.x * len * t ** 1.8 + Math.sin(t * freq + ph) * sway * Math.min(1, t * 3),
    o.y - len * t,
    o.z * (1 - pull * t) + lean.z * len * t ** 1.8 + Math.cos(t * freq * 0.83 + ph * 1.7) * sway * Math.min(1, t * 3),
  );
}

export { V, Faces, hash3 };
