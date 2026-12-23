import { FloorPlan } from '../room/floorPlan.js';
import { CELL_SIZE, FLOOR_COUNT, GRID_X, GRID_Z, GRID_Z0, LAYOUT, SERVICE_WIDTH, SLUG_RECT, WING_RECT, ZONES, ZONE_TYPE, getZone, onPoolSite } from './blueprint.js';

/**
 * 外観に使う1階の配置（すべて解放した各階の表示と同じ FloorPlan）。
 *   withYard：棟の区画に、その周りのバックヤードの帯（管理通路）を足した範囲（外観の壁はその外に付ける）
 *   groundRuns：地面（舗装）を敷くマスを1行ずつまとめた範囲。本館・別館・プール・売店・食堂・ウミウシ館をすべて覆い、海獣広場など屋外のエリアは除く
 *   ringSplit：管理通路のマスを、本館の外壁に入れるもの（main）と、プールのまわりの平屋の帯（band）に分ける
 * どれも間取りごとに1回だけ数える。
 */
const SERVICE = 100; // floorPlan.js の管理通路の印
const NEAR = 2; // 帯の幅（SERVICE_WIDTH・WING_YARD）
const cache = new Map();

function plan() {
  let c = cache.get(LAYOUT.id);
  if (!c) cache.set(LAYOUT.id, (c = { plan: new FloorPlan(0, new Set(ZONES.map((z) => z.id))) }));
  return c;
}

/** すべて解放した1階 */
export const sitePlan = () => plan().plan;

/** 外観でガラスと屋根を付ける、回廊の脇の通路（外側の帯まで）。dolphinPool.js の外殻と同じ範囲 */
export function legRects() {
  const mid = LAYOUT.poolCenter.x / CELL_SIZE + GRID_X / 2;
  return LAYOUT.corridorLegs.map((r) => ((r[0] + r[2] + 1) / 2 < mid ? [r[0] - SERVICE_WIDTH, r[1], r[2], r[3]] : [r[0], r[1], r[2] + SERVICE_WIDTH, r[3]]));
}

const gap = (r, i, j) => Math.max(r[0] - i, i - r[2], r[1] - j, j - r[3], 0);
/** 区画までの近さ（同じ gap なら縦横の離れの合計で比べる。角のマスを両方の棟が取らないように） */
const near = (r, i, j) => gap(r, i, j) * 100 + Math.max(r[0] - i, i - r[2], 0) + Math.max(r[1] - j, j - r[3], 0);

/** rect に、NEAR マス以内の管理通路のマスを足した外接矩形。ほかの棟（others）により近いマスはそちらに任せる */
export function withYard(rect, others = []) {
  const p = plan().plan;
  let [x0, z0, x1, z1] = rect;
  for (let j = rect[1] - NEAR; j <= rect[3] + NEAR; j++) for (let i = rect[0] - NEAR; i <= rect[2] + NEAR; i++) {
    if (p._zoneAt(i, j) !== SERVICE) continue;
    const d = near(rect, i, j);
    if (others.some((o) => o && near(o, i, j) < d)) continue;
    x0 = Math.min(x0, i); z0 = Math.min(z0, j); x1 = Math.max(x1, i); z1 = Math.max(z1, j);
  }
  return [x0, z0, x1, z1];
}

/** 本館の裏・脇に建つ棟の、周りのバックヤードを含めた範囲 */
export function annexRects() {
  const c = plan();
  if (c.annex) return c.annex;
  const store = getZone('store')?.rects[0];
  const diner = getZone('diner')?.rects[0];
  c.annex = {
    wing: WING_RECT && withYard(WING_RECT),
    slug: SLUG_RECT && withYard(SLUG_RECT, [store, diner]),
    store: store && withYard(store, [SLUG_RECT, diner]),
    diner: diner && withYard(diner, [SLUG_RECT, store]),
  };
  return c.annex;
}

/**
 * 管理通路のマス（1階・2階）を分ける。別館・ウミウシ館・売店・食堂の分（annexRects）は除く。
 *   band：1階のプールの区画と敷地の中（観客席の外の角・回廊の内側）と、回廊の脇の通路・プールバックヤードから2マス以内。平屋（脇の通路と同じ高さ）にする
 *   main：それ以外。本館の外壁の内側に入れる
 */
export function ringSplit() {
  const c = plan();
  if (c.split) return c.split;
  const annex = Object.values(annexRects()).filter(Boolean);
  const pool = getZone('pool')?.rects ?? [];
  const pass = [...legRects(), ...(getZone('poolyard')?.rects ?? [])];
  const all = new Set(ZONES.map((z) => z.id));
  const main = new Set();
  const band = new Set();
  for (let f = 0; f < FLOOR_COUNT; f++) {
    const p = f === 0 ? c.plan : new FloorPlan(f, all);
    for (let j = 0; j < GRID_Z; j++) for (let i = 0; i < GRID_X; i++) {
      if (p._zoneAt(i, j) !== SERVICE || annex.some((r) => gap(r, i, j) === 0)) continue;
      const k = j * GRID_X + i;
      if (f === 0 && (onPoolSite(i, j) || pool.some((r) => gap(r, i, j) === 0) || pass.some((r) => gap(r, i, j) <= NEAR))) band.add(k);
      else main.add(k);
    }
  }
  for (const k of main) band.delete(k);
  c.split = { main, band };
  return c.split;
}

/** 地面を敷くマスの行ごとのまとまり [[i0, i1, j], …]（敷地の外周に margin マスの余白） */
export function groundRuns(margin = 4) {
  const c = plan();
  if (c.runs) return c.runs;
  const p = c.plan;
  const outdoor = ZONES.filter((z) => z.type === ZONE_TYPE.OUTDOOR);
  const isOut = (i, j) => !onPoolSite(i, j) && outdoor.some((z) => z.rects.some((r) => gap(r, i, j) === 0));
  const site = new Uint8Array(GRID_X * GRID_Z);
  const mark = ([x0, z0, x1, z1]) => {
    for (let j = Math.max(0, z0); j <= Math.min(GRID_Z - 1, z1); j++) for (let i = Math.max(0, x0); i <= Math.min(GRID_X - 1, x1); i++) site[j * GRID_X + i] = 1;
  };
  for (let j = 0; j < GRID_Z; j++) for (let i = 0; i < GRID_X; i++) if (p.at(i, j) || onPoolSite(i, j)) site[j * GRID_X + i] = 1;
  for (const r of [...(getZone('pool')?.rects ?? []), WING_RECT, SLUG_RECT].filter(Boolean)) mark(r);
  // 余白をとる（margin マス広げる）
  const grown = new Uint8Array(site.length);
  for (let j = 0; j < GRID_Z; j++) for (let i = 0; i < GRID_X; i++) {
    if (!site[j * GRID_X + i]) continue;
    for (let b = Math.max(0, j - margin); b <= Math.min(GRID_Z - 1, j + margin); b++) for (let a = Math.max(0, i - margin); a <= Math.min(GRID_X - 1, i + margin); a++) grown[b * GRID_X + a] = 1;
  }
  const runs = [];
  for (let j = 0; j < GRID_Z; j++) {
    for (let i = 0; i < GRID_X; i++) {
      if (!grown[j * GRID_X + i] || isOut(i, j)) continue;
      let e = i;
      while (e + 1 < GRID_X && grown[j * GRID_X + e + 1] && !isOut(e + 1, j)) e++;
      runs.push([i, e, j]);
      i = e;
    }
  }
  c.runs = runs;
  return runs;
}

/** マスの範囲 → ワールド座標の中心と幅・奥行き */
export const rectWorld = ([x0, z0, x1, z1]) => ({
  w: (x1 - x0 + 1) * CELL_SIZE,
  d: (z1 - z0 + 1) * CELL_SIZE,
  x: ((x0 + x1 + 1) / 2 - GRID_X / 2) * CELL_SIZE,
  z: ((z0 + z1 + 1) / 2 - GRID_Z0) * CELL_SIZE,
});
