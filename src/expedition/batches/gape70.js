import { mix } from '../creatureKit.js';
import { curve, finish, hash3 } from '../creatureHerpKit.js';
import { Faces, V, onSurf } from '../creatureZone.js';
import { tagFin } from '../finTag.js';

/**
 * 口を開けた深海魚の部品（第70弾）。体を上下2枚の殻で作り、口角より前では殻のふちが離れて上あごと下あごになる。
 * あごの内側には口の中の面を張り、ふちでつなぐので、どの向きから見ても中が空洞に見える。
 * 輪切りは「背（腹）の正中の点 a」と「殻のふちの点 r」で決めるので、垂直に近い口のように斜めに切った輪切りも置ける。
 *   up・lo：[t, ax, ay, rx, ry, w] の行（t は前 → 後ろの番号、w は半幅）。t が corner 以上のふちと幅は up の値を上下で使う
 */
const D = Math.PI / 180;
const spow = (v, p) => Math.sign(v) * Math.abs(v) ** p;

/** 点の格子に面を張る。面の向きは全体の多数決で out(m) の側へそろえる（となりどうしは必ずそろう） */
export function mesh(f, rows, hex, out) {
  const T = [];
  let sum = 0;
  const add = (a, b, c, j, i) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-16) return;
    const m = a.clone().add(b).add(c).divideScalar(3);
    sum += n.dot(out(m, j, i));
    T.push([a, b, c, hex(j, i, hash3(m.x, m.y, m.z), m)]);
  };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < rows[j].length - 1; i++) {
    const [a, b, c, d] = [rows[j][i], rows[j + 1][i], rows[j][i + 1], rows[j + 1][i + 1]];
    if ((i + j) % 2) add(a, b, c, j, i), add(c, b, d, j, i);
    else add(a, b, d, j, i), add(a, d, c, j, i);
  }
  for (const [a, b, c, h] of T) sum < 0 ? f.tri(a, c, b, h) : f.tri(a, b, c, h);
}

/**
 * 体と口の中を作る。ts：輪切りの t（corner を含める）、A：背 0° → ふち 90° の角度、B：ふち 90° → 腹 180° の角度。
 * skin(t, deg, h) 体の色、mouth(k, h) 口の中の色（k は 0 手前 → 1 奥）、lip(up, h) ふちの色、thick 口の中の面の縮み、throat のどの奥の点
 * wrinkle(t, deg) は面を外へふくらませる割合
 */
export function gaper({ up, lo, corner, ts, A, B, skin, mouth, lip, throat, thick = [0.62, 0.84], p = 1, wrinkle = null }) {
  const col = (rows, k) => curve(rows.map((r) => [r[0], r[k]]));
  const U = [1, 2, 3, 4, 5].map((k) => col(up, k));
  const L = [1, 2, 3, 4, 5].map((k) => col(lo, k));
  const at = (t, deg, side = 1, k = 1, kw = 1) => {
    const high = deg <= 90;
    const [ax, ay] = high ? [U[0](t), U[1](t)] : [L[0](t), L[1](t)];
    const E = high || t >= corner ? U : L;
    const [rx, ry, w] = [E[2](t), E[3](t), E[4](t)];
    const c = Math.abs(spow(Math.cos(deg * D), p)) * k * (1 + (wrinkle ? wrinkle(t, deg) : 0));
    return V(rx + (ax - rx) * c, ry + (ay - ry) * c, side * w * kw * spow(Math.max(0, Math.sin(deg * D)), p));
  };
  /** 体の面（onSurf・line・strip・oval に渡す） */
  const S = (t, deg, side = 1) => at(t, deg, side);
  const f = new Faces();
  const both = (list, high) => (high ? [...[...list].reverse().map((d) => [d, -1]), ...list.slice(1).map((d) => [d, 1])] : [...list.map((d) => [d, -1]), ...[...list].reverse().slice(1).map((d) => [d, 1])]);
  const lower = B.map((d) => (d === 90 ? 90.0001 : d));
  const jaw = ts.filter((t) => t <= corner);
  const last = ts[ts.length - 1];
  const throatV = V(...throat);
  for (const high of [true, false]) {
    const list = both(high ? A : lower, high);
    const axis = (t) => at(t, high ? 90 : 90.0001, 1).setZ(0);
    const rows = ts.map((t) => list.map(([d, s]) => at(t, d, s)));
    mesh(f, rows, (j, i, h) => skin((ts[j] + ts[j + 1]) / 2, (list[i][0] + list[i + 1][0]) / 2, h), (m, j) => m.clone().sub(axis(ts[j])));
    const cap = (row, t, dir) => { const o = axis(t); mesh(f, [row, row.map(() => o)], (j, i, h) => skin(t, (list[i][0] + list[i + 1][0]) / 2, h), () => dir); };
    cap(rows[0], ts[0], V(1, 0, 0));
    cap(rows[rows.length - 1], last, V(-1, 0, 0));
    // 口の中：同じ輪切りを縮めた面。ふち → 内のふち → 天井（床）→ のど
    const inner = jaw.map((t) => list.map(([d, s]) => at(t, d, s, thick[0], thick[1])));
    mesh(f, inner, (j, i, h) => mouth(j / jaw.length, h), (m, j) => axis(jaw[j]).sub(m).add(V(0, high ? -0.002 : 0.002, 0)));
    const o1 = axis(jaw[0]).add(V(-0.002, 0, 0));
    mesh(f, [inner[0], inner[0].map(() => o1)], (j, i, h) => mouth(0, h), () => V(-1, 0, 0));
    const n = list.length - 1;
    const loop = (R, o) => [...[...R].reverse().map((r) => r[0]), o, ...R.map((r) => r[n])];
    mesh(f, [loop(rows.slice(0, jaw.length), axis(jaw[0])), loop(inner, o1)], (j, i, h) => lip(high, h), () => V(0, high ? -1 : 1, 0));
    const end = inner[inner.length - 1];
    mesh(f, [end, end.map((q) => q.clone().lerp(throatV, 0.55)), end.map(() => throatV)], (j, i, h) => mouth(j ? 1 : 0.9, h), (m) => throatV.clone().sub(m).setX(0).add(V(0.02, 0, 0)));
  }
  /** あごのふちの、歯の付く点（inset 0 外のふち → 1 内のふち） */
  const rim = (high, t, side, inset = 0.5) => at(t, high ? 90 : 90.0001, side, 1, 1 - (1 - thick[1]) * inset);
  return { geo: f.build(true), S, rim, on: (t, deg, side = 1, lift = 0, eps = 0.01) => onSurf(S, t, deg, side, lift, eps) };
}

/** 牙：付け根から先へ1度曲がる、先のとがった細い円すい。bend は途中のずれ */
export function fang(f, p, q, r, bend, hex, n = 4) {
  const d = q.clone().sub(p).normalize();
  const a = V(0.31, 0.2, 0.93).addScaledVector(d, -V(0.31, 0.2, 0.93).dot(d)).normalize();
  const b = d.clone().cross(a);
  const ring = (o, k) => Array.from({ length: n }, (_, i) => o.clone().addScaledVector(a, Math.cos((i / n) * Math.PI * 2) * k).addScaledVector(b, Math.sin((i / n) * Math.PI * 2) * k));
  const mid = p.clone().lerp(q, 0.55).add(bend);
  const [R0, R1] = [ring(p.clone().addScaledVector(d, -r * 0.8), r), ring(mid, r * 0.62)];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const o = R0[i].clone().add(R0[j]).multiplyScalar(0.5).sub(p);
    f.tri(R0[i], R0[j], R1[i], hex(i, 0), o);
    f.tri(R1[i], R0[j], R1[j], hex(i, 0), o);
    f.tri(R1[i], R1[j], q, hex(i, 1), o);
  }
}

/** 条のある1段のひれ（段を分けると泳ぐときに離れる）。base・tips：点列、n 条の数、notch 膜のへこみ、hex(i) 半条ごとの色（偶数が条の側） */
export function rays(base, tips, n, hex, { notch = 0.9, out = V(0, 0, 1), sway = 0 } = {}) {
  const f = new Faces();
  const pick = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
  const C = Array.from({ length: n * 2 - 1 }, (_, i) => {
    const u = i / (n * 2 - 2);
    const a = pick(base, u);
    return [a, pick(tips, u).sub(a).multiplyScalar(i % 2 ? notch : 1).add(a).addScaledVector(out, i % 2 ? -sway : sway)];
  });
  for (let i = 0; i < C.length - 1; i++) {
    f.tri(C[i][0], C[i + 1][0], C[i][1], hex(i), out);
    f.tri(C[i + 1][0], C[i + 1][1], C[i][1], hex(i), out);
  }
  return f.build(true);
}

/** 小さな八面体（発光器・点）。sx は x 方向ののび */
export function bead(f, p, r, hex, sx = 1) {
  const O = [V(sx, 0, 0), V(0, 0, 1), V(-sx, 0, 0), V(0, 0, -1)];
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) {
    const [a, b] = [O[i], O[(i + 1) % 4]];
    f.tri(p.clone().addScaledVector(a, r), p.clone().addScaledVector(b, r), p.clone().add(V(0, s * r, 0)), hex, a.clone().add(b).add(V(0, s, 0)));
  }
}

/** 丸い光（低い緯線の球）。色を足して光らせる層に使う */
export function orb(f, p, r, hex, sx = 1) {
  const lat = [90, 45, 0, -45, -90];
  const at = (a, i) => p.clone().add(V(Math.cos(a * D) * Math.cos((i / 8) * Math.PI * 2) * r * sx, Math.sin(a * D) * r, Math.cos(a * D) * Math.sin((i / 8) * Math.PI * 2) * r));
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
    const [a, b, c, d] = [at(lat[j], i), at(lat[j], i + 1), at(lat[j + 1], i), at(lat[j + 1], i + 1)];
    f.tri(a, b, c, hex, a.clone().add(c).sub(p).sub(p));
    f.tri(b, d, c, hex, b.clone().add(c).sub(p).sub(p));
  }
}

/** まとめ：面を外向きにそろえ、ひれに部位の印を付け、色相を動かさない印を付ける。fins：[部品, 部位, 付け根の点列] */
export function pack(parts, fins = []) {
  const all = [...parts, ...fins.map(([g]) => g)];
  finish(all);
  fins.forEach(([g, kind, base]) => tagFin(g, kind, base));
  all.forEach((g) => { g.userData.photo = true; });
  return all;
}

/** 黒い皮膚：暗い色と淡い色のあいだを、位置のゆるい波と小さな乱れで行き来する */
export const hide = (dark, light, k, h) => mix(dark, light, Math.min(1, Math.max(0, k + (h - 0.5) * 0.28)));
export { V, D };

/**
 * 水平に泳ぐ細長い魚の輪切り。rows：[s, 背（腹）の高さ, ふちの高さ, 半幅]（s は吻の先からの距離）。
 * shift(s) は前後のずれ（＋で後ろ）、yo(s) は体の軸のゆるい上下の曲がり
 */
export const slices = (rows, { shift = () => 0, yo = () => 0 } = {}) => rows.map(([s, a, r, w]) => [s, 0.5 - s - shift(s), a + yo(s), 0.5 - s - shift(s), r + yo(s), w]);

/** 正中のひれの付け根と先の点列。keys：[s, 高さ, 後ろへの流れ]、deg は 0 背・180 腹 */
export const crest = (S, deg, keys, sink = 0.002) => {
  const up = deg < 90 ? 1 : -1;
  const at = keys.map(([s]) => S(s, deg, 1));
  return [at.map((q) => [q.x, q.y - up * sink, 0]), at.map((q, i) => [q.x - keys[i][2], q.y + up * keys[i][1], 0])];
};
