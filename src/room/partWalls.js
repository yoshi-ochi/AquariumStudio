import * as THREE from 'three';
import { zoneAt } from '../building/blueprint.js';
import { partWallGeometry, paintWall, wallMaterial, cleanWall } from '../tanks/partWallShape.js';
import { findRunByKey, hallRuns, inPartWall, partWallRuns, placeEmbedded } from './embed.js';
import { mergeHoles } from './room.js';
import { mainWallLook } from './wallLook.js';

/**
 * 館内に置いた「壁」（tankData.js の partWall）を、部屋の壁と同じに見せる。
 *   ・見た目：その壁だけの色と壁材（userData.wall）。無ければ、置いてある部屋の壁でいちばん多い見た目
 *   ・埋め込んだ水槽の穴を開ける（穴は room.holes。キーは embed.js の `wall:<uid>:f`）
 *   ・引いて見るときは部屋の境の壁と同じ高さで切り（room.cutPlane）、視線をさえぎるときは低くする（room.updateOcclusion）
 */
const GRIP = 0.1; // 真上から見た壁は細いので、切り口はこの分(m)外側までつかめる
const SETTLE = 200; // 動かし終えたと見なすまで（ミリ秒）。動かす間は、部屋の壁の作り直しをしない

export class PartWalls {
  constructor({ room, manager, getSettings, onMoved }) {
    Object.assign(this, { room, manager, getSettings, onMoved });
    this.items = new Map(); // 物の id → { mesh, mat, shape（形のもと）, caps }
    this.sign = this.ids = '';
    this.movedAt = 0;
    room.onRebuilt = () => this.sync();
  }

  _walls() {
    const floor = this.room.plan?.floor;
    return [...this.manager.objects.values()].filter((o) => o.userData.floor === floor && this.manager.defOf(o).partWall);
  }

  /** 今の見た目 { color, type, own }。own はその壁だけの指定があるか */
  lookOf(o) {
    if (o.userData.wall) return { ...o.userData.wall, own: true };
    const zone = zoneAt(o.userData.floor, o.position.x, o.position.z)?.id;
    return { ...cleanWall(mainWallLook(this.getSettings(), this.room.plan, zone)), own: false };
  }

  /** 詳細パネルの操作（tanks/partWallUi.js） */
  edit(o, action, value) {
    const { color, type } = this.lookOf(o);
    if (action === 'pwall-reset') delete o.userData.wall;
    else if (action === 'look-color-pwall') o.userData.wall = cleanWall({ color: value, type });
    else o.userData.wall = cleanWall({ color, type: action.slice('pwall-type-'.length) });
    this.sync();
  }

  /** 毎コマ：壁を置いた・動かした・撤去したら合わせ直す。埋め込んだ水槽は壁についていき、動かし終えたら部屋の壁の穴も直す（onMoved） */
  update() {
    const walls = this._walls();
    const ids = `${this.room.plan?.floor}/${walls.map((o) => o.id)}`;
    const sign = `${ids}/${walls.map((o) => `${o.position.x},${o.position.z},${o.rotation.y}`).join(';')}`;
    if (sign !== this.sign) {
      const tanks = this.manager.embeddedObjects().filter((o) => inPartWall(o.userData.embed));
      if (tanks.length) {
        this._follow(tanks);
        this.movedAt = ids === this.ids ? performance.now() : 1; // 撤去したときはすぐに直す
      }
      this.sign = sign;
      this.ids = ids;
      this.sync();
    }
    if (!this.movedAt || performance.now() - this.movedAt < SETTLE) return;
    this.movedAt = 0;
    this.onMoved();
  }

  _follow(tanks) {
    const runs = hallRuns(this.room.plan, this.manager);
    for (const tank of tanks) {
      const e = tank.userData.embed;
      const run = findRunByKey(runs, e.key, e.along);
      if (run) placeEmbedded(tank, this.manager.defOf(tank), run, e);
    }
  }

  /** 形（穴）・見た目・さえぎりの判定を、今の置き方に合わせる */
  sync() {
    const walls = this._walls();
    const ids = new Set(walls.map((o) => o.id));
    for (const [id, it] of this.items) {
      if (ids.has(id)) continue;
      it.mat.dispose();
      this.items.delete(id);
    }
    this.room.partWalls = walls.map((o) => this._sync(o));
  }

  _sync(o) {
    const def = this.manager.defOf(o);
    const { w, h, d } = def.size;
    let it = this.items.get(o.id);
    if (!it) {
      const mesh = o.getObjectByName('partWall');
      for (const c of [...mesh.children]) { // 前に見た階の、断面のふた
        mesh.remove(c);
        c.geometry.dispose();
      }
      const mat = wallMaterial();
      mat.clippingPlanes = [this.room.cutPlane];
      mesh.material = mat;
      // 切って見えない所は、タップしても当たらない（奥の水槽を選べる）
      mesh.raycast = (ray, hits) => {
        const own = [];
        THREE.Mesh.prototype.raycast.call(mesh, ray, own);
        hits.push(...own.filter((p) => p.point.y <= this.room.cutPlane.constant));
      };
      this.items.set(o.id, (it = { mesh, mat, shape: null, caps: [] }));
    }
    const look = this.lookOf(o);
    const map = it.mat.map;
    paintWall(it.mat, look);
    if (!map !== !it.mat.map) it.mat.needsUpdate = true;

    const [run] = partWallRuns(o, def);
    const rects = [];
    for (const k of this.room.holes) {
      if (k.key !== run.key) continue;
      const r = { x0: Math.max(-w / 2 + 0.01, k.along - k.width / 2), x1: Math.min(w / 2 - 0.01, k.along + k.width / 2), y0: Math.max(0.005, k.bottom), y1: Math.min(h - 0.01, k.top) };
      if (r.x1 - r.x0 > 0.02 && r.y1 - r.y0 > 0.02) rects.push(r);
    }
    const shape = JSON.stringify(rects);
    if (shape !== it.shape) {
      it.shape = shape;
      it.mesh.geometry.dispose();
      it.mesh.geometry = partWallGeometry(def.size, mergeHoles(rects));
      this._caps(it, def.size, rects);
    }
    const base = run.base;
    it.mesh.userData.wall = { axis: run.axis, line: run.line - ((run.normal[0] + run.normal[1]) * d) / 2, from: base - w / 2, to: base + w / 2, H: h, key: run.key, normal: run.normal };
    return it.mesh;
  }

  /** 切った高さの断面のふた。穴の所は、切る高さが穴にかかる間は出さない */
  _caps(it, { w, d }, rects) {
    for (const c of it.caps) {
      it.mesh.remove(c);
      c.geometry.dispose();
    }
    const xs = [...new Set([-w / 2, w / 2, ...rects.flatMap((r) => [r.x0, r.x1])])].sort((a, b) => a - b);
    it.caps = xs.slice(1).map((x1, i) => {
      const x0 = xs[i];
      const c = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, d).rotateX(-Math.PI / 2), it.mat);
      c.position.x = (x0 + x1) / 2;
      c.userData.gaps = rects.filter((r) => r.x0 < c.position.x && r.x1 > c.position.x);
      c.visible = false;
      c.receiveShadow = true;
      // 切り口もつかめる（真上から見る編集では、ここしか当たらない）
      c.raycast = (ray, hits) => {
        if (!c.visible) return;
        const up = new THREE.Vector3(0, 1, 0);
        const point = ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(up, c.getWorldPosition(new THREE.Vector3())), new THREE.Vector3());
        if (!point) return;
        const q = c.worldToLocal(point.clone());
        const distance = ray.ray.origin.distanceTo(point);
        if (Math.abs(q.x) <= (x1 - x0) / 2 && Math.abs(q.z) <= d / 2 + GRIP && distance >= ray.near && distance <= ray.far) hits.push({ distance, point, object: c });
      };
      it.mesh.add(c);
      return c;
    });
  }

  /** 毎コマ：切る高さに断面のふたを合わせる */
  updateCaps() {
    const cut = this.room.cutPlane.constant;
    for (const { mesh, caps } of this.items.values()) {
      const { H } = mesh.userData.wall;
      const y = (cut - 0.002) / mesh.scale.y;
      for (const c of caps) {
        c.visible = y < H && !c.userData.gaps.some((g) => y > g.y0 && y < g.y1);
        c.position.y = y;
      }
    }
  }
}
