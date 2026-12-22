import { TankManager } from './tankManager.js';
import { CATEGORY, getDef } from './tankData.js';
import { parseCustomId, customDef, registerCustom } from './customTanks.js';
import { floorAt } from './tankClip.js';
import { localBoxes, planLayout } from './renovateLayout.js';
import { tunnelDims } from './tunnelShape.js';
import { normalizeLook } from './tankLook.js';
import { t } from '../i18n/i18n.js';

/**
 * 改修工事：建造した水槽（customTanks.js の cx_…）の寸法を変える。
 *   四角・見上げ型＝幅・奥行・高さ、円形＝直径・高さ、自由形＝高さだけ（輪郭は変えない）、円窓＝半径・奥行、
 *   トンネル＝幅・長さ・高さ・通路の半径、十字トンネルはドームの半径も。既製のトンネル水槽（STOCK）も改修できる。
 *   費用＝差額（新しい建造費が上がった分だけ。下がっても返さない）＋工事費（新しい建造費の15%）。工期なし（建造と同じく即時）。
 * 水槽は作り直すが uid・位置・向き・見た目・生き物・掃除・名前・水位はそのまま。水槽内の物は renovateLayout.js で収める。
 * セーブには新しい寸法の定義 ID が残るだけなので、セーブの形は変わらない。
 */
export const WORK_RATE = 0.15;
const SHIFT_MAX = 1.0; // ぶつかるときに、収まる位置を探す範囲（m）
/** 改修できる既製品と、同じ形になる建造の寸法。改修すると建造の水槽（cx_…）に変わる */
const STOCK = { tunnel: { shape: 'tunnel', w: 400, h: 300, d: 500, r: 112 } };

/** 改修できない水槽なら理由 */
export function cannotRenovate(manager, tank) {
  const def = manager.defOf(tank);
  if (def.category !== CATEGORY.TANK || !canRenovate(def)) return t('改修できるのは建造した水槽とトンネル水槽だけです');
  if (tank.userData.embed) return t('壁に埋め込んだ水槽は、壁から外してから改修してください');
  return '';
}

const specOfId = (id) => (STOCK[id] ? { ...STOCK[id] } : parseCustomId(id));
export const specOf = (tank) => specOfId(tank.userData.defId);
/** 改修できる水槽の定義か */
export const canRenovate = (def) => !!specOfId(def.id);

/** 費用の内訳（コイン）。既製品は建造より安いので、工事費は買値に差額を足した額から決める（fromId は今の水槽の定義） */
export function renovationCost(oldSpec, newSpec, fromId = null) {
  const before = customDef(oldSpec).price;
  const after = customDef(newSpec).price;
  const diff = Math.max(0, after - before);
  const base = STOCK[fromId] ? getDef(fromId).price + diff : after;
  const work = Math.round((base * WORK_RATE) / 100) * 100;
  return { before, after, diff, work, total: diff + work };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const isChanged = (oldSpec, newSpec) => !same(oldSpec, newSpec);

/** 足もとが重なるか */
function overlaps(manager, a, defA, rotA, b) {
  const p = TankManager.footprintHalf(defA, rotA);
  const q = TankManager.footprintHalf(manager.defOf(b), b.rotation.y);
  return Math.abs(b.position.x - a.x) < p.hx + q.hx - 0.005 && Math.abs(b.position.z - a.z) < p.hz + q.hz - 0.005;
}

/**
 * 新しい寸法で置ける位置。今の位置で置ければそのまま、ぶつかれば 1m 以内の近い位置（水槽台の上なら動かさない）。
 * 置けなければ null。判定は1つずつの移設と同じ fits（床の外・壁・部屋の境）と、ほかの物との重なり
 * （改修の前から重なっていた物は数えない。載っている水槽台は除く）
 */
export function fitSpot({ manager, tank, def, fits }) {
  const rot = tank.rotation.y;
  const oldDef = manager.defOf(tank);
  const here = { x: tank.position.x, z: tank.position.z };
  const others = [...manager.objects.values()].filter((o) => o !== tank && o.userData.floor === tank.userData.floor);
  const stands = others.filter((o) => manager.defOf(o).supportsTanks && TankManager.isOnStand(o, here.x, here.z));
  const before = new Set(others.filter((o) => overlaps(manager, here, oldDef, rot, o)));
  const ok = (p) => fits(def, rot, p.x, p.z) && !others.some((o) => !before.has(o) && !stands.includes(o) && overlaps(manager, p, def, rot, o)) && stands.every((s) => TankManager.isOnStand(s, p.x, p.z));
  if (ok(here)) return { ...here, moved: 0 };
  if (stands.length) return null;
  for (let r = 0.05; r <= SHIFT_MAX + 1e-6; r += 0.05) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const p = { x: here.x + Math.round(Math.cos(a) * r * 100) / 100, z: here.z + Math.round(Math.sin(a) * r * 100) / 100 };
      if (ok(p)) return { ...p, moved: r };
    }
  }
  return null;
}

/** 水槽内の形（planLayout の from・to）。新しい形は今の形から寸法の差で見積もる（ガラスの厚みの差は数mm） */
function shapeOf(spec, I, def) {
  return { shape: spec.shape, halfW: I.halfW, halfD: I.halfD, radius: I.radius ?? I.halfW, height: def.size.h, tunnel: I.tunnel };
}
/** 新しい形の床の高さの見積もり（floorAt に渡す）：通路の半径・円窓の円は新しい寸法で決まる */
function nextFloor(newSpec, I, dy) {
  const def = customDef(newSpec);
  const { r, straightH } = def.bore ? tunnelDims(def) : {};
  const R = def.size.w / 2;
  return {
    floorY: I.floorY + dy,
    tunnel: def.bore && { r: r + 0.005, straightH, cross: newSpec.shape === 'cross', dome: def.bore.R ? def.bore.R + 0.005 : 0 },
    disc: I.disc && { r: R - (I.disc.cy - I.disc.r), cy: R },
  };
}
function nextShape(oldSpec, newSpec, I) {
  const def = customDef(newSpec);
  const old = customDef(oldSpec);
  const dw = (def.size.w - old.size.w) / 2;
  const dd = (def.size.d - old.size.d) / 2;
  // 底（砂の上面）の高さ：標準の砂は高さの7%（円形は台座も）。砂の厚さを選んでいれば変わらない
  return { shape: newSpec.shape, halfW: I.halfW + dw, halfD: I.halfD + dd, radius: (I.radius ?? I.halfW) * (def.size.w / old.size.w), height: def.size.h };
}

/** 底（砂の上面）の高さの変化の見積もり。標準の砂は高さの7%（円形は台座も変わる）。砂の厚さを選んでいれば変わらない */
function floorDelta(oldSpec, newSpec, look) {
  const h0 = customDef(oldSpec).size.h;
  const h1 = customDef(newSpec).size.h;
  const base = (h) => (newSpec.shape === 'cylinder' ? Math.min(0.08, h * 0.07) : 0);
  if (!['box', 'cylinder', 'poly'].includes(newSpec.shape)) return 0; // 砂の厚さを選べない形
  const s = normalizeLook(look).sand;
  return base(h1) - base(h0) + (s.on && s.depth == null ? (h1 - h0) * 0.07 : 0);
}

/** 改修の見積もり：外す物（水槽内の物の番号）と、その代金 */
export function previewLayout(manager, tank, newSpec, cached = null) {
  const dy = floorDelta(specOf(tank), newSpec, tank.userData.look);
  const oldSpec = specOf(tank);
  const I = tank.userData.interior;
  const items = manager.interiorItems(tank);
  const boxes = cached ?? localBoxes(items, manager.contentsOf(tank)); // スライダーを動かす間は、開いたときに測った箱を使う
  const pos = items.map((it) => it.position);
  const next = nextFloor(newSpec, I, dy);
  const to = { ...nextShape(oldSpec, newSpec, I), tunnel: next.tunnel, floorAt: (x, z) => floorAt(next, x, z) };
  const plan = planLayout({ pos, boxes, from: shapeOf(oldSpec, I, manager.defOf(tank)), to, floorAt: (x, z) => floorAt(I, x, z) });
  const refund = [...plan.dropped].reduce((s, i) => s + (getDef(items[i].userData.defId)?.price ?? 0), 0);
  return { items, boxes, plan, refund };
}

/**
 * 改修する。返り値は作り直した水槽と、外した物の代金（呼び出し側で返す）。
 * 古い水槽の物の大きさを先に測ってから作り直し、作り直した水槽の実際の内側と底の高さで収め直す
 */
export function applyRenovation({ manager, tank, newSpec, spot }) {
  const oldSpec = specOf(tank);
  const oldI = { ...tank.userData.interior };
  const oldDef = manager.defOf(tank);
  const items = manager.interiorItems(tank);
  const boxes = localBoxes(items, manager.contentsOf(tank));
  const dump = manager.dumpInterior(tank);
  const rec = manager.serialize().find((r) => r.uid === tank.userData.uid);
  const def = registerCustom(newSpec);
  manager.remove(tank);
  const fresh = manager.add(def.id, { ...rec, x: spot.x, z: spot.z, contents: [] });
  const I = fresh.userData.interior;
  const to = { ...shapeOf(newSpec, I, def), floorAt: (x, z) => floorAt(I, x, z) };
  const plan = planLayout({ pos: dump, boxes, from: shapeOf(oldSpec, oldI, oldDef), to, floorAt: (x, z) => floorAt(oldI, x, z) });
  let refund = 0;
  dump.forEach((d, i) => {
    if (plan.dropped.has(i)) return (refund += getDef(d.defId)?.price ?? 0);
    const [sx, sz] = plan.shift[i];
    manager.createInterior(fresh, d.defId, { ...d, x: d.x + sx, z: d.z + sz, y: d.y + plan.dy[i] });
  });
  manager.refreshElevations(fresh.userData.floor);
  manager.setFloor(manager.currentFloor);
  return { tank: fresh, refund, dropped: plan.dropped.size, kept: dump.length - plan.dropped.size };
}
