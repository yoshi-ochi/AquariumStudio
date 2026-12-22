import { BASEMENT, floorLevel, isWing, isSlugFloor, wingFloor } from '../building/blueprint.js';
import { slugFloor } from '../building/slugHall.js';
import { FloorPlan, CELL } from './floorPlan.js';
import { TankManager } from '../tanks/tankManager.js';

/**
 * 見上げ型の水槽（def.lookUp）：底が下の階の天井になり、下の階から見上げると中が見える。
 *   ・置けるのは、真下の階（同じ棟）に解放済みの部屋がある所だけ。1階・地下・下が屋外や壁の所には置けない
 *   ・下の階の天井は、水槽の足もとの形に抜いて縁を付ける（room.js の _ceilingMesh）。上の階の床は抜かない（水槽の底で隠れる）
 *   ・下の階では、天井が出ているとき（天井の下から見ているとき）だけ水槽を出す。見下ろす表示では部屋を隠すので出さない
 *   ・あとから真下の部屋が無くなった（別の間取りに変えたなど）ときは、下の階には出さず、水槽はそのまま残す
 */

/** 真下の階の番号。無ければ null */
export function belowFloor(floor) {
  if (floor === BASEMENT || floorLevel(floor) <= 0) return null;
  const i = floorLevel(floor) - 1;
  return isWing(floor) ? wingFloor(i) : isSlugFloor(floor) ? slugFloor(i) : i;
}

export class SkyTanks {
  constructor({ room, manager, getUnlocked }) {
    Object.assign(this, { room, manager, getUnlocked });
    this.cache = null;
    manager.sky = this;
    room.skyHoles = (plan) => this.holes(plan);
  }

  /** 階 floor の床の区画。間取り・解放したエリアが変わるまで使い回す */
  _plan(floor) {
    if (this.room.plan?.floor === floor) return this.room.plan;
    const c = this.cache;
    const unlocked = this.getUnlocked();
    if (c?.plan.floor === floor && c.base === this.room.plan && c.unlocked === unlocked && c.n === unlocked.size) return c.plan;
    const plan = new FloorPlan(floor, unlocked);
    this.cache = { plan, base: this.room.plan, unlocked, n: unlocked.size };
    return plan;
  }

  /** 階 floor の (x, z) に置いたとき、真下に部屋（天井）があるか */
  fits(def, rotY, x, z, floor, plan = null) {
    const below = belowFloor(floor);
    if (below === null) return false;
    const { hx, hz } = TankManager.footprintHalf(def, rotY);
    const p = plan ?? this._plan(below);
    return p.containsRect(x, z, hx, hz) && p.typeAt(x, z) !== CELL.OUT;
  }

  /** 物 o が、階 floor の天井から見える見上げ型の水槽か */
  shows(o, floor) {
    const def = this.manager.defOf(o);
    return !!def.lookUp && belowFloor(o.userData.floor) === floor && this.fits(def, o.rotation.y, o.position.x, o.position.z, o.userData.floor);
  }

  /** 天井に開ける穴 [x0, z0, x1, z1]（向きは90度ごと） */
  holes(plan) {
    const out = [];
    for (const o of this.manager.objects.values()) {
      const def = this.manager.defOf(o);
      if (!def.lookUp || belowFloor(o.userData.floor) !== plan.floor || !this.fits(def, o.rotation.y, o.position.x, o.position.z, o.userData.floor, plan)) continue;
      const { hx, hz } = TankManager.footprintHalf(def, o.rotation.y);
      out.push([o.position.x - hx, o.position.z - hz, o.position.x + hx, o.position.z + hz]);
    }
    return out;
  }
}

/** 長方形 a から b を除いた残り（0〜4枚） */
function cut(a, b) {
  const [x0, z0, x1, z1] = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  if (x0 >= x1 || z0 >= z1) return [a];
  return [[a[0], a[1], a[2], z0], [a[0], z1, a[2], a[3]], [a[0], z0, x0, z1], [x1, z0, a[2], z1]].filter((r) => r[2] - r[0] > 1e-5 && r[3] - r[1] > 1e-5);
}
/** 天井の1マス（長方形）から穴を除いた残り */
export const ceilingPieces = (rect, holes) => holes.reduce((list, h) => list.flatMap((r) => cut(r, h)), [rect]);

const LIP = 0.05; // 縁の高さ
const BAND = 0.07; // 縁の幅
const COVER = 0.03; // 水槽の下の枠を隠す内側への張り出し
/** 穴の縁：天井から LIP だけ下がった枠。quad(4点, 色) は、4点が見る側から反時計回り */
export function holeTrim(H, [x0, z0, x1, z1], quad) {
  const y = H - LIP;
  const [a, b, c, d] = [x0 - BAND, z0 - BAND, x1 + BAND, z1 + BAND];
  const [e, f, g, h] = [x0 + COVER, z0 + COVER, x1 - COVER, z1 - COVER];
  for (const [p, q, r, s] of [[a, b, c, f], [a, h, c, d], [a, f, e, h], [g, f, c, h]]) quad([[p, y, q], [r, y, q], [r, y, s], [p, y, s]], 0x39444d);
  const side = (p, q, r, s, color) => quad([[p, y, q], [r, y, s], [r, H, s], [p, H, q]], color);
  // 外側の面と、水槽のほうを向いた内側の面
  side(a, d, c, d, 0x4a5761), side(c, b, a, b, 0x4a5761), side(c, d, c, b, 0x4a5761), side(a, b, a, d, 0x4a5761);
  side(g, h, e, h, 0x2b343b), side(e, f, g, f, 0x2b343b), side(g, f, g, h, 0x2b343b), side(e, h, e, f, 0x2b343b);
}
