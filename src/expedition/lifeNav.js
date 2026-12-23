import { TAU, clamp, insideXZ, solidTop } from './lifeKit.js';
import { groundY } from './lifeShore.js';

/**
 * 陸と水を行き来する生き物の地図（ホッキョクグマ。lifeBear.js から）。水槽を細かいマス目に分け、体の幅が収まる所だけを使う。
 *   DRY 立てる足場（まわりも同じ高さ）  WET 泳げる・浅ければ歩ける水面
 * つながったマスのまとまりを patch（陸1つ・水面1つ）とし、陸と水のあいだの出入り口を gates に持つ。
 * 置き物が変わるまで覚えておく（ctx.sig）。座標は水槽ローカル、面積は体長の2乗の倍数
 */
export const DRY = 1;
export const WET = 2;
const FOOT = 0.17; // 足場のまわりで、高さが同じか確かめる半径（体長の倍数）
const SIDE = 0.2; // 泳ぐとき、陸や岩の側面から離す幅
const STEP = 0.14; // 歩いて越えられる段差
const WADE = 0.12; // これより浅い水は、陸と同じに歩く
const MAX = 2600; // マスの数の上限（大きな水槽では粗くする）
const REAR = 0.31; // 体の中心から後ろ足まで

const rangeOf = (ctx) => ctx.box.whole ?? ctx.box;

export function navOf(m, ctx) {
  if (ctx.navSig !== ctx.sig) (ctx.navSig = ctx.sig), (ctx.nav = new Map());
  const key = `${m.c.id}:${m.L.toFixed(3)}`;
  if (!ctx.nav.has(key)) ctx.nav.set(key, build(m, ctx));
  return ctx.nav.get(key);
}

function build(m, ctx) {
  const { L, margin } = m;
  const box = rangeOf(ctx);
  const { surf } = ctx.box;
  const sink = m.S.sink * L;
  const [w, d] = [box.hx * 2, box.hz * 2];
  const gap = Math.max(L * 0.15, Math.sqrt((w * d) / MAX));
  const nx = Math.max(1, Math.round(w / gap));
  const nz = Math.max(1, Math.round(d / gap));
  const N = { nx, nz, gap, x0: box.cx - box.hx + w / nx / 2, z0: (box.cz ?? 0) - box.hz + d / nz / 2, sx: w / nx, sz: d / nz, L, y: new Float32Array(nx * nz), kind: new Uint8Array(nx * nz), comp: new Int16Array(nx * nz).fill(-1), patches: [] };
  const foot = (x, z) => Math.max(groundY(ctx, x, z), surf - sink);
  for (let i = 0; i < nx * nz; i++) {
    const { x, z } = spotAt(N, i);
    if (!insideXZ(box, x, z, margin)) continue;
    const g = groundY(ctx, x, z);
    const y = foot(x, z);
    const dry = g >= surf - L * WADE;
    N.y[i] = y;
    let open = !(dry && solidTop(ctx.anchors?.chunks ?? [], x, z) > ctx.box.surf); // 氷のかたまりの上には乗らない
    for (let k = 0; k < 8 && open; k++) {
      const a = (k / 8) * TAU;
      const r = L * (dry ? FOOT : SIDE);
      const h = foot(x + Math.cos(a) * r, z + Math.sin(a) * r) - y;
      open = dry ? Math.abs(h) < L * STEP : h < L * STEP;
    }
    if (open) N.kind[i] = dry ? DRY : WET;
  }
  group(N);
  for (const p of N.patches) if (p.kind === DRY) gates(N, p, m, ctx);
  N.dry = N.patches.filter((p) => p.kind === DRY);
  return N;
}

/** マス i の中心 */
export const spotAt = (N, i) => ({ x: N.x0 + (i % N.nx) * N.sx, z: N.z0 + Math.floor(i / N.nx) * N.sz });
/** (x, z) のマスの番号。範囲の外なら -1 */
export function cellAt(N, x, z) {
  const i = Math.round((x - N.x0) / N.sx);
  const j = Math.round((z - N.z0) / N.sz);
  return i < 0 || j < 0 || i >= N.nx || j >= N.nz ? -1 : j * N.nx + i;
}

/** 隣のマス j へ、段差なしで行けるか */
const joined = (N, i, j) => N.kind[j] === N.kind[i] && Math.abs(N.y[i] - N.y[j]) < Math.max(N.L * 0.1, N.gap * 0.75);
function around(N, i, fn) {
  const x = i % N.nx;
  const z = (i - x) / N.nx;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    if ((!a && !b) || x + a < 0 || z + b < 0 || x + a >= N.nx || z + b >= N.nz) continue;
    fn(i + b * N.nx + a, a && b ? 1.414 : 1);
  }
}

/** つながったマスをまとめる */
function group(N) {
  for (let s = 0; s < N.kind.length; s++) {
    if (!N.kind[s] || N.comp[s] >= 0) continue;
    const id = N.patches.length;
    const cells = [s];
    N.comp[s] = id;
    for (let k = 0; k < cells.length; k++) around(N, cells[k], (j) => {
      if (N.comp[j] < 0 && joined(N, cells[k], j)) (N.comp[j] = id), cells.push(j);
    });
    const area = (cells.length * N.sx * N.sz) / N.L ** 2;
    // roomy 0 向きを変えるのがやっと 〜 1 歩き回れる。cap 体が重ならずに居られる頭数
    N.patches.push({ id, kind: N.kind[s], cells, area, roomy: clamp((area - 1) / 5, 0, 1), cap: Math.max(1, Math.round(area / 1.5)), gates: [] });
  }
}

/** 陸 p の出入り口 { x, y, z, ex, ez, wet, d, sup }：足場と、その先の水のマス。sup は上がったとき後ろ足まで陸に乗るか */
function gates(N, p, m, ctx) {
  const { L } = m;
  for (const i of p.cells) {
    const c = spotAt(N, i);
    const y = N.y[i];
    if (y > ctx.box.surf + m.S.climb * L) continue;
    let best = null;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU;
      const [ux, uz] = [Math.cos(a), Math.sin(a)];
      for (let d = N.gap; d < L * 1.35 && !(best && d >= best.d); d += N.gap * 0.5) {
        const [x, z] = [c.x + ux * d, c.z + uz * d];
        if (groundY(ctx, x, z) > y + L * STEP) break; // 高い所の向こう側へは出ない
        const j = cellAt(N, x, z);
        if (j < 0) break;
        if (N.kind[j] !== WET) continue;
        best = { x: c.x, y, z: c.z, ex: x, ez: z, wet: N.comp[j], d, sup: Math.abs(groundY(ctx, c.x + ux * L * REAR, c.z + uz * L * REAR) - y) < L * STEP };
        break;
      }
    }
    if (best) p.gates.push(best);
  }
  const near = p.gates.reduce((a, g) => Math.min(a, g.d), Infinity);
  for (const g of p.gates) g.edge = g.d < near + L * 0.25; // 水ぎわ（ここから水へ入る）
}

/** (x, z) にいちばん近い、使えるマス（kind・patch を絞れる）。無ければ -1 */
export function nearCell(N, x, z, kind = 0, patch = -1) {
  const at = cellAt(N, x, z);
  if (at >= 0 && N.kind[at] && (!kind || N.kind[at] === kind) && (patch < 0 || N.comp[at] === patch)) return at;
  let best = -1;
  let min = Infinity;
  for (let i = 0; i < N.kind.length; i++) {
    if (!N.kind[i] || (kind && N.kind[i] !== kind) || (patch >= 0 && N.comp[i] !== patch)) continue;
    const p = spotAt(N, i);
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < min) (min = d), (best = i);
  }
  return best;
}

/** 2点のあいだを、まっすぐ通れるか（同じまとまりのマスだけを通るか） */
function straight(N, a, b, comp) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (N.gap * 0.5));
  for (let i = 1; i < n; i++) {
    const c = cellAt(N, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n);
    if (c < 0 || N.comp[c] !== comp) return false;
  }
  return true;
}

/**
 * 今の位置から (x, z) までの道（通る点の列）。同じまとまりの中だけを通り、others（ほかの個体）のそばは遠回りする。行けなければ null
 */
export function route(N, m, x, z, comp, others = []) {
  const from = nearCell(N, m.x, m.z, 0, comp);
  const to = nearCell(N, x, z, 0, comp);
  if (from < 0 || to < 0) return null;
  const goal = spotAt(N, to);
  const near = others.map((o) => ({ x: o.x, z: o.z, r: (o.L + N.L) * 0.36 }));
  const cost = new Map([[from, 0]]);
  const back = new Map();
  const open = [from];
  const done = new Set();
  const ahead = (i) => {
    const p = spotAt(N, i);
    return Math.hypot(p.x - goal.x, p.z - goal.z);
  };
  while (open.length) {
    let k = 0;
    let min = Infinity;
    for (let i = 0; i < open.length; i++) {
      const f = cost.get(open[i]) + ahead(open[i]);
      if (f < min) (min = f), (k = i);
    }
    const [c] = open.splice(k, 1);
    if (c === to) break;
    done.add(c);
    around(N, c, (j, s) => {
      if (done.has(j) || N.comp[j] !== comp || !joined(N, c, j)) return;
      const p = spotAt(N, j);
      const g = cost.get(c) + s * N.gap + (near.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < o.r) ? N.L : 0);
      if (g >= (cost.get(j) ?? Infinity)) return;
      if (!cost.has(j)) open.push(j);
      cost.set(j, g);
      back.set(j, c);
    });
  }
  if (!cost.has(to)) return null;
  const cells = [];
  for (let c = to; c !== undefined; c = back.get(c)) cells.unshift(c);
  // 角を落とす：まっすぐ見通せる所まで飛ばす（ほかの個体をよけた曲がりは残す）
  const way = [];
  let a = { x: m.x, z: m.z };
  for (let i = 0; i < cells.length - 1; ) {
    let j = cells.length - 1;
    while (j > i + 1 && (!straight(N, a, spotAt(N, cells[j]), comp) || near.some((o) => between(o, a, spotAt(N, cells[j]))))) j--;
    a = spotAt(N, cells[j]);
    way.push(a);
    i = j;
  }
  return way.length ? way : [goal];
}

/** 線分 ab のそば（半径 o.r）に o がいるか */
export function between(o, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const t = clamp(((o.x - a.x) * dx + (o.z - a.z) * dz) / Math.max(1e-9, dx * dx + dz * dz), 0, 1);
  return Math.hypot(a.x + dx * t - o.x, a.z + dz * t - o.z) < o.r;
}
