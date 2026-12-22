import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildObject, disposeObject } from '../tanks/tankBuilder.js';

/** 管理者ツールの内装の試し見。ゲームと同じ形をゆっくり回す（ドラッグで向き、ホイール・ピンチで寄る）。canvas は1つを付け直して使う */
export class DecorPreview {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.canvas = this.renderer.domElement;
    this.canvas.className = 'ad-swim-canvas';
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdbe9f3);
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(3, 6, 4);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8fa4b0, 1.8), sun);
    this.camera = new THREE.PerspectiveCamera(32, 16 / 10, 0.01, 100);
    this.controls = new OrbitControls(this.camera, this.canvas);
    Object.assign(this.controls, { enableDamping: true, autoRotate: true, autoRotateSpeed: 2 });
    this.controls.addEventListener('start', () => (this.controls.autoRotate = false)); // 触ったら自動の回転を止める
    this.obj = null;
    this.key = '';
    this.raf = 0;
    new ResizeObserver(() => this._resize()).observe(this.canvas);
  }

  show(def, skin) {
    const key = `${def.id}|${skin ?? ''}`;
    if (key === this.key) return;
    this.key = key;
    if (this.obj) {
      this.scene.remove(this.obj);
      disposeObject(this.obj);
    }
    this.obj = buildObject(def, { skin });
    this.scene.add(this.obj);
    const ball = new THREE.Box3().setFromObject(this.obj).getBoundingSphere(new THREE.Sphere());
    this.controls.target.copy(ball.center);
    this.camera.position.copy(ball.center).addScaledVector(new THREE.Vector3(0.6, 0.45, 1).normalize(), ball.radius / Math.sin(THREE.MathUtils.degToRad(16)));
    this.controls.autoRotate = true;
    this.controls.update();
  }

  mount(el) {
    el.append(this.canvas);
    this._resize();
    this.raf ||= requestAnimationFrame(() => this._loop());
  }

  _resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _loop() {
    this.raf = 0;
    if (!this.canvas.isConnected) return; // 画面から外れたら止める
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(() => this._loop());
  }
}
