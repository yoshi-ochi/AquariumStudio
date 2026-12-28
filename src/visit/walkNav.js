import { WALKABLE } from '../room/floorPlan.js';
import { TankManager } from '../tanks/tankManager.js';
import { hiddenInWall } from '../room/embed.js';
import { inTunnelPass } from '../tanks/tunnelShape.js';

/** 観客の体の半径(m)。壁・水槽からこれだけ離れて歩く */
export const BODY_R = 0.28;

/**
 * 訪問中に館内を歩くときの、1フロア分の歩ける範囲。
 * 来館者の歩ける床（展示室・屋外）の上だけを動け、部屋の境は出入口（と自由に外した壁）だけ通れる。
 * 置いた物（水槽・オブジェ・階段。壁に埋め込んだ物を除く）は通り抜けない。ただしトンネル水槽は通路（アーチの内側）だけくぐれる。
 */
export class WalkNav {
  /** plan: FloorPlan、objects: その階の物（Object3D） */
  constructor(plan, objects, manager) {
    this.plan = plan;
    this.boxes = objects.filter((o) => !hiddenInWall(o) && !manager.defOf(o).walk).map((o) => {
      const { hx, hz } = TankManager.footprintHalf(manager.defOf(o), o.rotation.y);
      return { x: o.position.x, z: o.position.z, hx, hz, obj: o, def: manager.defOf(o) };
    });
    this._blocked = new Set();
    for (const b of this.boxes) {
      for (let j = 0; j < plan.GZ; j++) for (let i = 0; i < plan.GX; i++) {
        if (plan.rectOverlapsCell(b.x, b.z, b.hx, b.hz, i, j)) this._blocked.add(plan.idx(i, j));
      }
    }
  }

  walkable(i, j) {
    return WALKABLE(this.plan.at(i, j));
  }

  /** 歩ける床のマスが1つでもあるか */
  get empty() {
    const { plan } = this;
    for (let j = 0; j < plan.GZ; j++) for (let i = 0; i < plan.GX; i++) if (this.walkable(i, j)) return false;
    return true;
  }

  /** マス (i0,j0) から隣（斜めを含む）のマス (i1,j1) へ壁を越えずに行けるか */
  _reach(i0, j0, i1, j1) {
    if (i0 === i1 && j0 === j1) return true;
    if (!this.walkable(i1, j1)) return false;
    const p = this.plan;
    if (Math.abs(i1 - i0) + Math.abs(j1 - j0) === 1) return p.passable(i0, j0, i1, j1);
    if (Math.abs(i1 - i0) > 1 || Math.abs(j1 - j0) > 1) return false;
    // 斜め：どちらかの角回りで通れる
    const via = (a, b) => this.walkable(a, b) && p.passable(i0, j0, a, b) && p.passable(a, b, i1, j1);
    return via(i1, j0) || via(i0, j1);
  }

  /** 体の中心が (x,z) にいられるか（壁・床の外・物から BODY_R 離れているか） */
  ok(x, z) {
    const [i, j] = this.plan.cellOf(x, z);
    if (!this.walkable(i, j)) return false;
    const r = BODY_R;
    const d = r * 0.7;
    for (const [ox, oz] of [[r, 0], [-r, 0], [0, r], [0, -r], [d, d], [d, -d], [-d, d], [-d, -d]]) {
      const [a, b] = this.plan.cellOf(x + ox, z + oz);
      if (!this._reach(i, j, a, b)) return false;
    }
    for (const b of this.boxes) {
      if (Math.abs(x - b.x) < b.hx + r && Math.abs(z - b.z) < b.hz + r && !inTunnelPass(b.def, b.obj, x, z, r)) return false;
    }
    return true;
  }

  /** (x,z) から (dx,dz) だけ歩く。ぶつかる向きは壁に沿って滑らせる。動いた後の位置を返す */
  move(x, z, dx, dz) {
    // 1回で進む量は半マスまでに分ける（速く動いても壁を飛び越えない）
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (this.plan.cell * 0.4)));
    for (let k = 0; k < n; k++) {
      const sx = dx / n;
      const sz = dz / n;
      if (this.ok(x + sx, z + sz)) [x, z] = [x + sx, z + sz];
      else if (this.ok(x + sx, z)) x += sx;
      else if (this.ok(x, z + sz)) z += sz;
    }
    return [x, z];
  }

  /**
   * (x,z) にいちばん近い、立てる場所（マスの中心）。zone を渡すとそのエリアの中だけ探す。
   * 見つからなければ null
   */
  nearest(x, z, zoneIndex = null) {
    const p = this.plan;
    const [i0, j0] = p.cellOf(x, z);
    let best = null;
    let bestD = Infinity;
    for (let j = 0; j < p.GZ; j++) for (let i = 0; i < p.GX; i++) {
      if (!this.walkable(i, j) || this._blocked.has(p.idx(i, j))) continue;
      if (zoneIndex != null && p.zoneIds[p.idx(i, j)] !== zoneIndex) continue;
      const d = (i - i0) ** 2 + (j - j0) ** 2;
      if (d >= bestD) continue;
      const [cx, cz] = p.cellMin(i, j);
      const c = [cx + p.cell / 2, cz + p.cell / 2];
      if (!this.ok(c[0], c[1])) continue;
      best = c;
      bestD = d;
    }
    return best;
  }

  /** (x,z) から dist 以内にある階段（なければ null） */
  stairsNear(x, z, isStairs, dist = 0.9) {
    for (const b of this.boxes) {
      if (!isStairs(b.obj)) continue;
      if (Math.abs(x - b.x) < b.hx + dist && Math.abs(z - b.z) < b.hz + dist) return b.obj;
    }
    return null;
  }
}
