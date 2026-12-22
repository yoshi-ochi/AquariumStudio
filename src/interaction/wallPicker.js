import * as THREE from 'three';
import { faceEnds, roomWallFaces, sameFace } from '../room/wallLook.js';

const TAP_PX = 8;
const REACH = 1.5; // 壁からこの距離(m)までのタップで選ぶ
const STRIP_W = 0.2;
const GAP = 0.12; // 帯の端のすき間（どこで壁が切れるかを見せる）

/** 見た目を変える壁をタップで選ぶ。部屋の壁に沿って床に帯を出し、選んだ1枚の色を変える */
export class WallPicker {
  constructor({ sceneMgr, room, onPick }) {
    Object.assign(this, { sceneMgr, room, onPick });
    this.zone = null;
    this.faces = [];
    this.dom = sceneMgr.renderer.domElement;
    this.raycaster = new THREE.Raycaster();
    this.group = new THREE.Group();
    const mat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false });
    this.mats = { idle: mat(0x2b8fd6, 0.6), on: mat(0xffb020, 0.95) };
    this.geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    sceneMgr.scene.add(this.group);
    this.dom.addEventListener('pointerdown', (e) => (this.down = this.zone && e.isPrimary ? [e.clientX, e.clientY] : null));
    window.addEventListener('pointerup', (e) => {
      const d = this.down;
      this.down = null;
      if (this.zone && d && e.isPrimary && Math.hypot(e.clientX - d[0], e.clientY - d[1]) <= TAP_PX) this._tap(e);
    });
  }

  get enabled() {
    return !!this.zone;
  }

  /** zone の壁を選べるようにする（null でやめる）。selected は選んでいる面 */
  show(zone, selected = null) {
    this.zone = zone;
    this.group.clear();
    this.faces = zone ? roomWallFaces(this.room.plan, zone) : [];
    for (const w of this.faces) {
      const [a, b] = faceEnds(this.room.plan, w);
      const strip = new THREE.Mesh(this.geo, sameFace(w, selected) ? this.mats.on : this.mats.idle);
      const len = Math.max(0.1, Math.hypot(b[0] - a[0], b[1] - a[1]) - GAP * 2);
      const off = w.n * (STRIP_W / 2 + 0.04);
      const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (w.axis === 'x') (strip.position.set(x, 0.05, z + off), strip.scale.set(len, 1, STRIP_W));
      else (strip.position.set(x + off, 0.05, z), strip.scale.set(STRIP_W, 1, len));
      strip.renderOrder = 950;
      strip.raycast = () => {};
      this.group.add(strip);
    }
  }

  _tap(e) {
    const r = this.dom.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.sceneMgr.camera);
    // 壁の足もとのほか、壁の上の端を押したときも、その壁を選ぶ
    const top = Math.min(this.room.cutPlane.constant, this.room.ceilingHeight);
    const pts = [0, top].map((y) => this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3())).filter(Boolean);
    let best = null;
    for (const w of this.faces) {
      const [a, b] = faceEnds(this.room.plan, w);
      for (const p of pts) {
        const d = Math.hypot(p.x - THREE.MathUtils.clamp(p.x, a[0], b[0]), p.z - THREE.MathUtils.clamp(p.z, a[1], b[1]));
        if (d <= REACH && (!best || d < best.d)) best = { w, d };
      }
    }
    if (best) this.onPick(best.w);
  }
}
