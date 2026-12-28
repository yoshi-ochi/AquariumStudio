import { getZone, zoneAt, zoneHas } from '../building/blueprint.js';
import { CELL } from './floorPlan.js';
import { zoneLookOf } from './roomData.js';

/**
 * 壁1枚ごとの見た目（色・壁材）。「1枚」は、展示室に向いた面のまっすぐ続く所（折れ目・出入口・ほかの壁が突き当たる所で切れる）。
 *   面 = { axis, line, n, s, e }：axis 'x' なら z = 一定の壁。line は格子の線の番号、n は面の向き（±1）、s〜e は壁に沿ったマスの番号
 *   保存は roomSettings.wallLook = [{ f: 階, axis, line, n, s, e, color, type }]。線の上の範囲で持つので、
 *   間取りを変えて壁が分かれても、残った所の見た目は変わらない（格子を変えるときは room.walls と同じく移行が要る）
 */

const faceCache = new WeakMap(); // 間取り（FloorPlan）→ 面の一覧

/** 面の前のマス */
const front = (axis, line, n, s) => (axis === 'x' ? [s, n > 0 ? line : line - 1] : [n > 0 ? line : line - 1, s]);

/** ワールド座標 → 壁に沿ったマスの番号 */
export const alongCell = (plan, axis, along) => Math.floor(along / plan.cell + (axis === 'x' ? plan.GX / 2 : plan.Z0));

/** その階の、展示室に向いた壁の面 */
export function wallFaces(plan) {
  if (faceCache.has(plan)) return faceCache.get(plan);
  const lines = new Map(); // `${axis}:${line}:${n}` → 面のあるマスの番号
  const walls = new Set(); // 壁のある境目 `${axis}:${line}:${s}`
  for (const run of plan.runs()) {
    if (!['room', 'partition', 'exterior'].includes(run.kind)) continue;
    const [axis, l, dir] = run.key.split(':');
    const line = +l;
    const from = alongCell(plan, axis, run.from + plan.cell / 2);
    const to = alongCell(plan, axis, run.to - plan.cell / 2);
    for (let s = from; s <= to; s++) {
      walls.add(`${axis}:${line}:${s}`);
      for (const n of run.kind === 'room' ? [1, -1] : [+dir]) {
        if (plan.at(...front(axis, line, n, s)) !== CELL.FLOOR) continue;
        const key = `${axis}:${line}:${n}`;
        if (!lines.has(key)) lines.set(key, []);
        lines.get(key).push(s);
      }
    }
  }
  const out = [];
  for (const [key, cells] of lines) {
    const [axis, l, dir] = key.split(':');
    const [line, n] = [+l, +dir];
    const cross = axis === 'x' ? 'z' : 'x';
    const row = n > 0 ? line : line - 1; // 面の前の列。ここに突き当たる壁があれば、そこが折れ目
    let cur = null;
    for (const s of cells.sort((a, b) => a - b)) {
      if (cur && cur.e === s && !walls.has(`${cross}:${s}:${row}`)) cur.e = s + 1;
      else out.push((cur = { axis, line, n, s, e: s + 1 }));
    }
  }
  faceCache.set(plan, out);
  return out;
}

/** 部屋 zoneId に向いた壁の面 */
export function roomWallFaces(plan, zoneId) {
  const zone = getZone(zoneId);
  if (!zone || zone.floor !== plan.floor) return [];
  return wallFaces(plan).filter((w) => {
    for (let s = w.s; s < w.e; s++) if (zoneHas(zone, ...front(w.axis, w.line, w.n, s))) return true;
    return false;
  });
}

export const sameFace = (a, b) => !!a && !!b && ['axis', 'line', 'n', 's', 'e'].every((k) => a[k] === b[k]);

/** 部屋 zoneId の壁すべてを同じ見た目にする（look が null なら、壁ごとの指定を消して部屋・全館の設定に戻す） */
export function setRoomWalls(settings, plan, zoneId, look) {
  for (const w of roomWallFaces(plan, zoneId)) setWallLook(settings, plan.floor, w, look);
}

/** 部屋 zoneId の壁でいちばん長く使われている見た目 { color, type }（壁の無い部屋は部屋の設定） */
export function mainWallLook(settings, plan, zoneId) {
  const sum = new Map();
  for (const w of roomWallFaces(plan, zoneId)) {
    const { color, type } = wallLookOf(settings, plan, w);
    const key = `${color}|${type}`;
    sum.set(key, { color, type, n: (sum.get(key)?.n ?? 0) + w.e - w.s });
  }
  const top = [...sum.values()].sort((a, b) => b.n - a.n)[0];
  const look = zoneLookOf(settings, zoneId);
  return top ? { color: top.color, type: top.type } : { color: look.wall, type: look.wallType };
}

/** 面の両端のワールド座標 [[x0, z0], [x1, z1]] */
export function faceEnds(plan, w) {
  const at = (s) => (w.axis === 'x' ? plan.cellMin(s, w.line) : plan.cellMin(w.line, s));
  return [at(w.s), at(w.e)];
}

const onLine = (o, floor, w) => o.f === floor && o.axis === w.axis && o.line === w.line && o.n === w.n;

/** 壁のマス1つの指定（無ければ undefined） */
export const wallSpanAt = (spans, floor, w, s) => spans?.find((o) => onLine(o, floor, w) && s >= o.s && s < o.e);

/** 面の今の見た目 { color, type, own }。own はこの壁だけの指定があるか */
export function wallLookOf(settings, plan, w) {
  const own = wallSpanAt(settings.wallLook, plan.floor, w, w.s);
  if (own) return { color: own.color, type: own.type, own: true };
  const [i, j] = front(w.axis, w.line, w.n, w.s);
  const [x, z] = plan.cellMin(i, j);
  const look = zoneLookOf(settings, zoneAt(plan.floor, x + plan.cell / 2, z + plan.cell / 2)?.id);
  return { color: look.wall, type: look.wallType, own: false };
}

/** 面の見た目を決める。look が null なら、この壁だけの指定を消す */
export function setWallLook(settings, floor, w, look) {
  const out = [];
  for (const o of settings.wallLook ?? []) {
    if (!onLine(o, floor, w) || o.e <= w.s || o.s >= w.e) {
      out.push(o);
      continue;
    }
    // 重なる所だけ除き、はみ出した両側は残す
    if (o.s < w.s) out.push({ ...o, e: w.s });
    if (o.e > w.e) out.push({ ...o, s: w.e });
  }
  if (look) out.push({ f: floor, axis: w.axis, line: w.line, n: w.n, s: w.s, e: w.e, color: look.color, type: look.type });
  settings.wallLook = out;
}
