import { getDef } from './tankData.js';
import { applyClip, floorAt } from './tankClip.js';
import { buildLand } from './landShape.js';
import { FLOE_FREE } from './landData.js';

/**
 * 水槽に置いた陸・流氷（landData.js）の高さと位置。
 *   item.userData.land = { h（決めた高さ m。無ければ自動）, c（ステージの色の番号） } … 保存する
 *   item.userData.landH = 今の高さ（m）
 * 自動の高さ：上の面が水面から少し出る高さ。水位・底砂の厚さを変えると追いかける（syncLand）。
 * 流氷はいつも水面に浮かぶ（水が浅ければ底に着く）。高さが変わったら、上に載っている物も一緒に上げ下げする。
 */
export const isLand = (def) => def?.shape === 'land';
const MIN_H = 0.03;
const fixed = (def) => def.land === 'floe' || def.land === 'chunk';

/** 陸の上の面を、水面からどれだけ出すか */
const freeboard = (I) => Math.min(0.12, Math.max(0.02, (I.waterTop - I.floorY) * 0.12));

/** 底が y にあるときの高さ */
export function landHeight(def, land, I, y) {
  if (fixed(def)) return def.size.h;
  if (land.h) return Math.max(MIN_H, land.h);
  return Math.max(MIN_H + 0.02, I.waterTop + freeboard(I) - y);
}

/** 流氷の底の高さ */
const floatY = (def, I, x, z) => Math.max(floorAt(I, x, z), I.waterTop - def.size.h * (1 - FLOE_FREE));

/** 高さのスライダーの上限 */
export const maxLandHeight = (I, y) => Math.max(0.3, Math.ceil((I.waterTop - y + 0.6) * 20) / 20);

/** 置き場所・水位・設定に合わせて、高さと形を決め直す。形が変わったら true */
export function fitLand(item, tank, force = false) {
  const def = getDef(item.userData.defId);
  const I = tank.userData.interior;
  const land = (item.userData.land ??= {});
  if (def.land === 'floe') item.position.y = floatY(def, I, item.position.x, item.position.z);
  const h = landHeight(def, land, I, item.position.y);
  const water = I.dry ? null : I.waterTop - item.position.y;
  const same = Math.abs(h - (item.userData.landH ?? -1)) < 5e-4 && (fixed(def) || def.finish === 'ice' || Math.abs((water ?? -9) - (item.userData.landW ?? -9)) < 0.01);
  if (same && !force) return false;
  Object.assign(item.userData, { landH: h, landW: water });
  const body = item.getObjectByName('body');
  for (const m of [...body.children]) {
    body.remove(m);
    m.geometry.dispose();
    m.material.dispose();
  }
  buildLand(body, def, { seed: item.userData.seed, h, c: land.c ?? 0, water });
  if (tank.userData.clip) applyClip(body, tank.userData.clip);
  return true;
}

/** item の上の面（高さ top）に載っている物 */
function riders(item, top, items) {
  const { w, d } = getDef(item.userData.defId).size;
  const c = Math.cos(item.rotation.y);
  const s = Math.sin(item.rotation.y);
  return items.filter((o) => {
    if (o === item || Math.abs(o.position.y - top) > 0.03) return false;
    const dx = o.position.x - item.position.x;
    const dz = o.position.z - item.position.z;
    return Math.abs(dx * c - dz * s) <= w / 2 && Math.abs(dx * s + dz * c) <= d / 2;
  });
}

/** 高さを決め直し、載っている物（さらにその上も）を一緒に動かす */
export function refitLand(item, tank, items, force) {
  const old = item.position.y + (item.userData.landH ?? 0);
  const on = riders(item, old, items);
  fitLand(item, tank, force);
  const dy = item.position.y + item.userData.landH - old;
  if (Math.abs(dy) > 1e-4) for (const o of on) shift(o, dy, tank, items);
}

function shift(item, dy, tank, items) {
  const land = isLand(getDef(item.userData.defId));
  const on = land ? riders(item, item.position.y + item.userData.landH, items) : [];
  item.position.y += dy;
  if (land) return refitLand(item, tank, items);
  for (const o of on) shift(o, dy, tank, items);
}

/** 水位・底砂が変わったとき（waterLevel.js の applyWater）。下にある物から順に合わせる */
export function syncLand(tank) {
  const contents = tank.getObjectByName('contents');
  if (!contents) return;
  const items = contents.children.filter((c) => c.userData.interiorItem && !c.userData.ghost);
  const lands = items.filter((c) => isLand(getDef(c.userData.defId))).sort((a, b) => a.position.y - b.position.y);
  for (const item of lands) refitLand(item, tank, items);
}

/** 上から見て囲む箱の半分の大きさ [x, z] */
function halfOf(o) {
  const { w, d } = getDef(o.userData.defId).size;
  const c = Math.abs(Math.cos(o.rotation.y));
  const s = Math.abs(Math.sin(o.rotation.y));
  return [(w * c + d * s) / 2, (w * s + d * c) / 2];
}

/**
 * 置く中心：ほかの物の側面を指したら（n が横向き）、その面の外側へ自分の半分だけずらして隣に置く。
 * 体がガラスの内側に収まる大きさなら収め、収まらなければ真ん中へ（箱形の水槽だけ）。
 * 陸どうしは重ねて置ける（水槽の内側はガラスの厚みだけ狭く、3m の水槽に 2m と 1m を並べると数cm 重なる）。
 * 床に置くとき（stacked でない）、中心がほかの陸の中に入って見えなくなるなら、隣のいちばん近い所へ出す
 */
export function seatLand(obj, n, I, items, stacked) {
  const [hx, hz] = halfOf(obj);
  const p = obj.position;
  if (n && Math.abs(n.y) < 0.5) (p.x += n.x * hx), (p.z += n.z * hz);
  if (I.shape === 'cylinder' || I.poly) return;
  const fit = (v, half, h) => (h >= half ? 0 : Math.min(half - h, Math.max(h - half, v)));
  p.x = fit(p.x, I.halfW, hx);
  p.z = fit(p.z, I.halfD, hz);
  if (stacked) return;
  const others = items.filter((o) => isLand(getDef(o.userData.defId)) && !fixed(getDef(o.userData.defId)) && Math.abs(o.position.y - p.y) < 0.05).map((o) => ({ x: o.position.x, z: o.position.z, h: halfOf(o) }));
  const buried = (x, z) => others.find((o) => Math.abs(x - o.x) < o.h[0] - 2e-3 && Math.abs(z - o.z) < o.h[1] - 2e-3);
  const first = buried(p.x, p.z);
  if (!first) return;
  // ほかの陸との重なりの深さ（いちばん深い所）
  const overlap = (x, z) => others.reduce((m, o) => Math.max(m, Math.min(o.h[0] + hx - Math.abs(x - o.x), o.h[1] + hz - Math.abs(z - o.z))), 0);
  // 4方向へ、陸を1つずつ越えながらたどる。ガラスに当たる所では重ねる。近くて重なりの少ない所を選ぶ
  let best = null;
  for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let [x, z] = [p.x, p.z];
    for (let o = first, i = 0; o && i < 20; o = buried(x, z), i++) {
      if (ax) x = fit(o.x + ax * (o.h[0] + hx), I.halfW, hx);
      else z = fit(o.z + az * (o.h[1] + hz), I.halfD, hz);
    }
    if (buried(x, z)) continue;
    const cost = Math.hypot(x - p.x, z - p.z) + overlap(x, z) * 4;
    if (!best || cost < best.cost) best = { x, z, cost };
  }
  if (best) (p.x = best.x), (p.z = best.z);
}

const quarter = (a) => {
  const q = a / (Math.PI / 2);
  return Math.abs(q - Math.round(q)) < 0.02 ? Math.abs(Math.round(q)) % 2 : null; // 0：そのまま、1：縦横が入れ替わる
};

/** 陸どうし・ガラスの内側に、ぴったりそろえる（90°ごとの向きのときだけ）。obj.position を直す */
export function snapLand(obj, items, I) {
  const def = getDef(obj.userData.defId);
  if (fixed(def)) return;
  const q = quarter(obj.rotation.y);
  if (q === null || I.shape === 'cylinder' || I.poly) return;
  const { w, d } = def.size;
  const [hx, hz] = q ? [d / 2, w / 2] : [w / 2, d / 2];
  const tol = Math.min(0.08, w * 0.15);
  const p = obj.position;
  const best = { x: [tol, null], z: [tol, null] };
  const tryAt = (axis, v) => {
    const e = Math.abs(p[axis] - v);
    if (e < best[axis][0]) best[axis] = [e, v];
  };
  for (const s of [-1, 1]) {
    if (hx < I.halfW) tryAt('x', s * (I.halfW - hx));
    if (hz < I.halfD) tryAt('z', s * (I.halfD - hz));
  }
  for (const o of items) {
    const od = getDef(o.userData.defId);
    const oq = isLand(od) && !fixed(od) ? quarter(o.rotation.y) : null;
    if (oq === null) continue;
    const [ox, oz] = oq ? [od.size.d / 2, od.size.w / 2] : [od.size.w / 2, od.size.d / 2];
    if (Math.abs(p.z - o.position.z) < hz + oz + tol) for (const s of [-1, 1]) (tryAt('x', o.position.x + s * (ox + hx)), tryAt('x', o.position.x + s * (ox - hx)));
    if (Math.abs(p.x - o.position.x) < hx + ox + tol) for (const s of [-1, 1]) (tryAt('z', o.position.z + s * (oz + hz)), tryAt('z', o.position.z + s * (oz - hz)));
  }
  // 隣にそろえると、ガラスの外へ出るときはそろえない（少し重ねたままにする）
  if (best.x[1] !== null && (hx >= I.halfW || Math.abs(best.x[1]) <= I.halfW - hx + 1e-4)) p.x = best.x[1];
  if (best.z[1] !== null && (hz >= I.halfD || Math.abs(best.z[1]) <= I.halfD - hz + 1e-4)) p.z = best.z[1];
}
