import { TankManager } from './tankManager.js';
import { CATEGORY } from './tankData.js';
import { t } from '../i18n/i18n.js';

/**
 * 一括移築の計算：選んだ物を、互いの位置関係を保ったまま別の場所・別の階へ移す。
 * 物はそのまま（uid・中身・生き物・設定を保つ）で、階と位置と向きだけを変える。
 */

const TAU = Math.PI * 2;
const EPS = 0.005; // 縁が触れるだけなら重なりにしない（m）
const norm = (a) => ((a % TAU) + TAU) % TAU;

/** 移築できない物なら理由を返す（壁に埋めた物・壁掛け・水槽を埋め込んである「壁」・吹き抜けの大水槽） */
export function cannotMove(manager, o) {
  const def = manager.defOf(o);
  if (def.partWall && [...manager.objects.values()].some((x) => x.userData.embed?.key?.startsWith(`wall:${o.userData.uid}:`))) return t('水槽を埋め込んだ壁は、水槽を壁から外してから選んでください');
  if (def.atrium) return t('吹き抜けの大水槽は移せません');
  if (o.userData.embed || def.wallMount) return t('壁に埋め込んだ物は、壁から外してから選んでください');
  return '';
}

/** 選んだ物に、水槽台の上の水槽を足した「一緒に移る物」 */
export function expandGroup(manager, picked) {
  const set = new Set(picked);
  for (const o of picked) for (const r of manager.getRiders(o)) set.add(r);
  return [...set];
}

/** 足もとの外接矩形の中心からの相対位置。y は床からの高さ（上の階の表示で下げた分を戻す） */
export function groupLayout(manager, group) {
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const o of group) {
    const { hx, hz } = TankManager.footprintHalf(manager.defOf(o), o.rotation.y);
    x0 = Math.min(x0, o.position.x - hx);
    x1 = Math.max(x1, o.position.x + hx);
    z0 = Math.min(z0, o.position.z - hz);
    z1 = Math.max(z1, o.position.z + hz);
  }
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  return group.map((o) => ({ obj: o, def: manager.defOf(o), dx: o.position.x - cx, dz: o.position.z - cz, rotY: o.rotation.y, y: o.position.y + (o.userData.drop ?? 0) }));
}

/** まとまりの中心を (x, z) に置き、90° × turns だけ回したときの各物の位置と向き */
export function placeLayout(layout, x, z, turns = 0) {
  const a = (((turns % 4) + 4) % 4) * (Math.PI / 2);
  const c = Math.cos(a);
  const s = Math.sin(a);
  // 回す向きは水槽の回転（rotation.y）と同じ。hallInteraction の rotate と同じ式
  return layout.map((l) => ({ ...l, x: x + l.dx * c + l.dz * s, z: z - l.dx * s + l.dz * c, rotY: norm(l.rotY + a) }));
}

/**
 * 置けるかを1つずつ調べる。返り値は slots と同じ順の理由（'' は置ける）。
 *   wall：床の外・壁や部屋の境をまたぐ・その階には置けない（fits が false）
 *   overlap：移さない物と重なる（置いてある水槽台の上へ水槽を載せるのはよい）
 */
export function checkSlots({ manager, floor, slots, fits }) {
  const moving = new Set(slots.map((s) => s.obj));
  const others = [...manager.objects.values()].filter((o) => o.userData.floor === floor && !moving.has(o));
  return slots.map((s) => {
    if (!fits(s.def, s.rotY, s.x, s.z)) return 'wall';
    const a = TankManager.footprintHalf(s.def, s.rotY);
    for (const o of others) {
      const od = manager.defOf(o);
      const b = TankManager.footprintHalf(od, o.rotation.y);
      if (Math.abs(o.position.x - s.x) >= a.hx + b.hx - EPS || Math.abs(o.position.z - s.z) >= a.hz + b.hz - EPS) continue;
      if (s.def.category === CATEGORY.TANK && od.supportsTanks && TankManager.isOnStand(o, s.x, s.z)) continue;
      return 'overlap';
    }
    return '';
  });
}

/** 移す（物はそのまま。階・位置・向きを変え、両方の階の高さ（水槽台の上か）を数え直す） */
export function applyMove(manager, slots, floor) {
  const from = new Set(slots.map((s) => s.obj.userData.floor));
  for (const s of slots) {
    const o = s.obj;
    o.position.y += o.userData.drop ?? 0; // 上の階の表示で下げていた分を戻してから移す
    o.userData.drop = 0;
    o.userData.floor = floor;
    o.position.x = s.x;
    o.position.z = s.z;
    o.rotation.y = s.rotY;
  }
  for (const f of from) manager.refreshElevations(f);
  manager.refreshElevations(floor);
  manager.setFloor(manager.currentFloor); // 見える階・下げる高さを合わせ直す
}
