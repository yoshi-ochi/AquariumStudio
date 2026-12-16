import * as THREE from 'three';
import { TAP } from '../map/mapGesture.js';

/**
 * 一括移築の指の操作（groupMover.js から使う）。
 *   タップ：1本指で短く・ほとんど動かさなかったとき（地図の mapGesture.js と同じ基準）→ onTap(ray, 床の点)
 *   見本のドラッグ：1本指で見本の上から始めたとき → onGrab(床の点) が true を返したら、カメラを止めて onDrag(床の点)
 *   それ以外のドラッグ・2本指はカメラの操作（何もしない）
 */
export class GroupAim {
  constructor({ dom, camera, isActive, onTap, onGrab, onDrag, lockCamera }) {
    Object.assign(this, { dom, camera, isActive, onTap, onGrab, onDrag, lockCamera });
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.pts = new Map();
    this.tap = null;
    this.drag = null;
    dom.addEventListener('pointerdown', this._onDown);
    dom.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onCancel);
  }

  /** 画面の点の光線と、床（y=0）との交点 */
  _cast(e) {
    const r = this.dom.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
    return this.raycaster.ray.intersectPlane(this.plane, new THREE.Vector3());
  }

  _release() {
    if (!this.drag) return;
    this.drag = null;
    this.lockCamera(false);
  }

  _onDown = (e) => {
    if (!this.isActive()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.pts.set(e.pointerId, true);
    if (this.pts.size > 1) {
      // 2本目の指が触れたらカメラの操作（タップにも見本のドラッグにもしない）
      this.tap = null;
      return this._release();
    }
    this.tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), slop: e.pointerType === 'mouse' ? TAP.slop.mouse : TAP.slop.touch };
    const p = this._cast(e);
    if (p && this.onGrab(p)) {
      this.drag = { id: e.pointerId };
      this.lockCamera(true);
    }
  };

  _onMove = (e) => {
    if (!this.drag || this.drag.id !== e.pointerId) return;
    const p = this._cast(e);
    if (p) this.onDrag(p);
  };

  _onCancel = (e) => {
    this.pts.delete(e.pointerId);
    this.tap = null;
    this._release();
  };

  _onUp = (e) => {
    if (!this.pts.delete(e.pointerId)) return;
    const t = this.tap;
    const dragged = !!this.drag;
    this.tap = null;
    this._release();
    // 見本をつかんだ操作は、ほとんど動かさなくてもタップにしない（まとまりが指の位置へ跳ばないように）
    if (dragged || !t || t.id !== e.pointerId || e.target !== this.dom || !this.isActive()) return;
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > t.slop || performance.now() - t.t > TAP.ms) return;
    const p = this._cast(e);
    this.onTap(this.raycaster, p);
  };
}
