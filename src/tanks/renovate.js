import { TankManager } from './tankManager.js';
import { CATEGORY, getDef } from './tankData.js';
import { parseCustomId, customDef, registerCustom } from './customTanks.js';
import { floorAt } from './tankClip.js';
import { localBoxes, planLayout } from './renovateLayout.js';
import { normalizeLook } from './tankLook.js';
import { t } from '../i18n/i18n.js';

/**
 * 改修工事：建造した水槽（customTanks.js の cx_…）の寸法を変える。
 *   四角＝幅・奥行・高さ、円形＝直径・高さ、自由形＝高さだけ（輪郭は変えない）。
 *   費用＝差額（新しい建造費が上がった分だけ。下がっても返さない）＋工事費（新しい建造費の15%）。工期なし（建造と同じく即時）。
 * 水槽は作り直すが uid・位置・向き・見た目・生き物・掃除・名前・水位はそのまま。水槽内の物は renovateLayout.js で収める。
 * セーブには新しい寸法の定義 ID が残るだけなので、セーブの形は変わらない。
 */
export const WORK_RATE = 0.15;
const SHIFT_MAX = 1.0; // ぶつかるときに、収まる位置を探す範囲（m）

/** 改修できない水槽なら理由 */
export function cannotRenovate(manager, tank) {
  const def = manager.defOf(tank);
  if (def.category !== CATEGORY.TANK || !def.custom || !parseCustomId(def.id)) return t('改修できるのは建造した水槽だけです');
  if (tank.userData.embed) return t('壁に埋め込んだ水槽は、壁から外してから改修してください');
  return '';
}

export const specOf = (tank) => parseCustomId(tank.userData.defId);

/** 費用の内訳（コイン） */
export function renovationCost(oldSpec, newSpec) {
  const before = customDef(oldSpec).price;
  const after = customDef(newSpec).price;
  const diff = Math.max(0, after - before);
  const work = Math.round((after * WORK_RATE) / 100) * 100;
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
  return { shape: spec.shape, halfW: I.halfW, halfD: I.halfD, radius: I.radius ?? I.halfW, height: def.size.h };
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
  const plan = planLayout({ pos, boxes, from: shapeOf(oldSpec, I, manager.defOf(tank)), to: { ...nextShape(oldSpec, newSpec, I), dy }, floorAt: (x) => floorAt(I, x) });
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
  const dyAt = (x0, x1) => floorAt(I, x1) - floorAt(oldI, x0);
  const to = { shape: newSpec.shape, halfW: I.halfW, halfD: I.halfD, radius: I.radius ?? I.halfW, height: def.size.h, dy: I.floorY - oldI.floorY };
  const plan = planLayout({ pos: dump, boxes, from: shapeOf(oldSpec, oldI, oldDef), to, floorAt: (x) => floorAt(oldI, x) });
  let refund = 0;
  dump.forEach((d, i) => {
    if (plan.dropped.has(i)) return (refund += getDef(d.defId)?.price ?? 0);
    const [sx, sz] = plan.shift[i];
    manager.createInterior(fresh, d.defId, { ...d, x: d.x + sx, z: d.z + sz, y: d.y + dyAt(d.x, d.x + sx) });
  });
  manager.refreshElevations(fresh.userData.floor);
  manager.setFloor(manager.currentFloor);
  return { tank: fresh, refund, dropped: plan.dropped.size, kept: dump.length - plan.dropped.size };
}
