import * as THREE from 'three';
import { QUALITY } from '../core/quality.js';
import { juveniles } from './juvenileShots.js';
import { buildCapsule, H } from './capsuleScene.js';
import { buildMotherScene } from './motherScene.js';
import { expecting } from './breedData.js';

/**
 * 選んだ育成カプセルの3D表示。描くのは常に1つで、見えていない間は止める。
 * 画面（breedView.js）の [data-cap3d] に canvas を入れる。描き直しで要素が替わっても、同じ canvas を移して使う。
 * できるまで、または3Dを使えない端末では、もとの絵（capsule.js）が見えたままになる。
 */
const FRAME_MS = 1000 / 30;

export class CapsuleStage {
  /** find：uid → { job, deep } */
  constructor(find) {
    this.find = find;
    this.yaw = 0;
    this.key = null;
    this._frame = this._frame.bind(this);
  }

  /** 画面を描き直したあとに呼ぶ */
  mount(root) {
    const slot = root.querySelector('[data-cap3d]');
    if (!slot) return this._release();
    this.slot = slot;
    if (this.uid !== slot.dataset.cap3d) this.yaw = 0;
    this.uid = slot.dataset.cap3d;
    if (this.failed) return;
    if (this.key && this.key === this._keyOf()) this._show();
    else this.wait = 2; // 形を作る間は止まるので、先に画面（絵）を出す
    if (!this.raf) this.raf = requestAnimationFrame(this._frame);
  }

  _keyOf() {
    const { job, deep } = this.find(this.uid);
    return job ? [this.uid, job.id, job.seed, job.stage, job.alive, deep].join(':') : null;
  }

  _show() {
    if (this.canvas.parentNode !== this.slot) this.slot.append(this.canvas);
    this.slot.classList.add('on');
  }

  /** 描画の仕組みは1回だけ作って使い回す */
  _init() {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.canvas = canvas;
    // 描画が切られたら絵に戻し、次に開いたときに作り直す
    canvas.addEventListener('webglcontextlost', () => {
      this._release();
      this.renderer = null;
    });
    this.scene = new THREE.Scene();
    const key = new THREE.DirectionalLight(0xffffff, 1.8);
    key.position.set(-2, 4, 3);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 2.2), key);
    this.camera = new THREE.PerspectiveCamera(26, 1, 0.5, 10);
    this.camera.position.set(0, 0.9, 3.34);
    this.camera.lookAt(0, H / 2 - 0.1, 0);
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    // 横になぞると回る（縦は一覧のスクロール）
    canvas.addEventListener('pointerdown', (e) => (this.drag = { id: e.pointerId, x: e.clientX, yaw: this.yaw }));
    addEventListener('pointermove', (e) => {
      if (this.drag?.id === e.pointerId) this.yaw = this.drag.yaw + (e.clientX - this.drag.x) * 0.012;
    });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => this.drag?.id === e.pointerId && (this.drag = null));
  }

  /** いまの段階の中身にそろえる。まだ作れない（幼体モデルの読み込み中）ときは false */
  _fill(key) {
    if (key === this.key) return true;
    const { job, deep } = this.find(this.uid);
    const J = job.stage === 2 ? juveniles() : null;
    if (job.stage === 2 && !J) return false;
    if (!this.renderer) this._init();
    this._clear();
    this.body = expecting(job) ? buildMotherScene(job, deep) : buildCapsule(job, deep, J);
    this.scene.add(this.body.still, this.body.turn);
    this.key = key;
    return true;
  }

  _clear() {
    if (!this.body) return;
    this.scene.remove(this.body.still, this.body.turn);
    this.body.dispose();
    this.body = null;
    this.key = null;
  }

  /** 閉じた・別の画面になった：中身を片付けて止める */
  _release() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.drag = null;
    this._clear();
    if (!this.canvas) return;
    this.canvas.remove();
    this.slot?.classList.remove('on');
    this.renderer.setSize(1, 1, false);
  }

  _frame(now) {
    this.raf = 0;
    const rect = this.slot.getBoundingClientRect();
    const key = this.slot.isConnected && rect.width ? this._keyOf() : null;
    if (!key) return this._release();
    this.raf = requestAnimationFrame(this._frame);
    if (now - (this.last ?? 0) < FRAME_MS - 4 || rect.bottom < 0 || rect.top > innerHeight) return;
    this.last = now;
    if (this.wait-- > 0) return;
    try {
      if (!this._fill(key)) return;
      this._draw(rect, now / 1000);
      this._show();
    } catch (err) {
      console.warn(err); // 3Dを出せないときは絵のまま
      this.failed = true;
      this._release();
    }
  }

  _draw(rect, time) {
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    const ratio = Math.min(devicePixelRatio || 1, QUALITY.low ? 1.5 : 2);
    if (this.canvas.width !== Math.floor(w * ratio) || this.canvas.height !== Math.floor(h * ratio)) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    this.body.turn.rotation.y = this.yaw;
    this.body.update(this.still.matches ? 0 : time);
    this.renderer.render(this.scene, this.camera);
  }
}
