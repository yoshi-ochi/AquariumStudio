import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { bakeFacets } from '../../src/expedition/creatureFacet.js';

const DIRS = { left: [0, 0, -1], right: [0, 0, 1], front: [1, 0, 0], back: [-1, 0, 0], top: [0, 1, 0.0001], bottom: [0, -1, 0.0001], quarter: [1, 0.45, -1] };

/** 描画・視点・画面の点から面を探す所。色はゲームと同じ焼き込み（creatureFacet.js） */
export class View {
  constructor(box, model) {
    this.model = model;
    this.box = box;
    this.hidden = new Set();
    this.picked = null; // 選んだ組
    this.marked = new Map(); // 囲んだ面：部品 → 面番号の Set
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.el = this.renderer.domElement;
    box.prepend(this.el);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0f3d55');
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
    this.controls = new OrbitControls(this.camera, this.el);
    this.controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.ROTATE };
    this.controls.addEventListener('change', () => this.draw());
    const mat = (o) => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide, ...o });
    this.solid = new THREE.Mesh(new THREE.BufferGeometry(), mat());
    this.glass = new THREE.Mesh(new THREE.BufferGeometry(), mat({ transparent: true, opacity: 0.42, depthWrite: false }));
    this.wire = new THREE.Mesh(this.solid.geometry, new THREE.MeshBasicMaterial({ color: 0x20303a, wireframe: true, transparent: true, opacity: 0.22, depthWrite: false }));
    this.wire.visible = false;
    this.photo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    this.photo.renderOrder = 5;
    this.photo.visible = false;
    this.game = new THREE.Group(); // 「動かして見る」のときだけ、ゲームと同じ描き方のモデルを入れる
    this.scene.add(this.solid, this.glass, this.wire, this.photo, this.game);
    this.ray = new THREE.Raycaster();
    new ResizeObserver(() => this.resize()).observe(box);
    this.resize();
    this.look('left');
  }

  resize() {
    const [w, h] = [this.box.clientWidth, this.box.clientHeight];
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    const half = Math.max(0.36, (0.64 * h) / w); // 全長1の体が、縦長でも横長でも収まる
    Object.assign(this.camera, { left: (-half * w) / h, right: (half * w) / h, top: half, bottom: -half });
    this.camera.updateProjectionMatrix();
    this.draw();
  }

  look(name) {
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(...DIRS[name]).normalize().multiplyScalar(5);
    this.camera.zoom = 1;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.camera.updateMatrixWorld();
    this.draw();
  }

  /** 1px が何単位か */
  get unit() { return (this.camera.top - this.camera.bottom) / this.camera.zoom / this.box.clientHeight; }

  draw() {
    if (this.queued) return;
    this.queued = true;
    requestAnimationFrame(() => {
      this.queued = false;
      this.renderer.render(this.scene, this.camera);
    });
  }

  /** モデルから描く形を作り直す */
  update() {
    const c = new THREE.Color();
    for (const [mesh, clear] of [[this.solid, false], [this.glass, true]]) {
      const parts = this.model.parts.filter((p) => Boolean(p.clear) === clear && !this.hidden.has(p.g));
      const n = parts.reduce((s, p) => s + p.I.length, 0);
      const [P, Q, C] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3)];
      mesh.owner = [];
      let k = 0;
      for (const p of parts) {
        mesh.owner.push([k / 3, p]);
        for (let j = 0; j < p.I.length; j++, k++) {
          const v = p.I[j] * 3;
          const f = Math.floor(j / 3) * 3;
          for (let a = 0; a < 3; a++) {
            P[k * 3 + a] = p.P[v + a];
            Q[k * 3 + a] = p.Q[v + a];
          }
          c.setRGB(p.C[f] / 255, p.C[f + 1] / 255, p.C[f + 2] / 255, THREE.SRGBColorSpace).toArray(C, k * 3);
        }
      }
      const bake = new THREE.BufferGeometry();
      bake.setAttribute('position', new THREE.BufferAttribute(P, 3));
      bake.setAttribute('color', new THREE.BufferAttribute(C, 3));
      if (n) bakeFacets(bake, true, true); // 明るさはゲームと同じく、泳ぐ姿の形で決まる
      for (const [from, p] of mesh.owner) this.tint(C, from, p);
      const g = mesh.geometry;
      if (g.attributes.position?.count === n) {
        g.attributes.position.copyArray(Q).needsUpdate = true;
        g.attributes.color.copyArray(C).needsUpdate = true;
      } else {
        mesh.geometry = new THREE.BufferGeometry();
        mesh.geometry.setAttribute('position', new THREE.BufferAttribute(Q, 3));
        mesh.geometry.setAttribute('color', new THREE.BufferAttribute(C, 3));
        mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
        g.dispose();
      }
      if (clear && parts.length) mesh.material.opacity = parts[0].clear;
    }
    this.wire.geometry = this.solid.geometry;
    this.draw();
  }

  /** 選んだ組と、囲んだ面に色を重ねる */
  tint(C, from, p) {
    const on = this.picked === p.g;
    const set = this.marked.get(p);
    if (!on && !set) return;
    for (let t = 0; t < p.I.length / 3; t++) {
      const k = set?.has(t) ? 0.75 : on ? 0.2 : 0;
      const to = set?.has(t) ? [1, 0.45, 0.02] : [0.1, 0.75, 1];
      if (k) for (let j = 0; j < 9; j++) C[(from + t) * 9 + j] += (to[j % 3] - C[(from + t) * 9 + j]) * k;
    }
  }

  ndc(x, y) {
    const r = this.el.getBoundingClientRect();
    return new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
  }

  aim(x, y) {
    this.ray.setFromCamera(this.ndc(x, y), this.camera);
    return this.ray.ray;
  }

  /** 画面の点にある面。ok(部品) で絞る。{ part, tri, p } */
  pick(x, y, ok = () => true) {
    this.aim(x, y);
    for (const h of this.ray.intersectObjects([this.solid, this.glass], false)) {
      const own = h.object.owner.findLast(([from]) => from <= h.faceIndex);
      if (own && ok(own[1])) return { part: own[1], tri: h.faceIndex - own[0], p: h.point.toArray() };
    }
    return null;
  }

  /** 位置 → 画面の px（描画領域の左上から） */
  screen(p) {
    const v = new THREE.Vector3(...p).project(this.camera);
    return [((v.x + 1) / 2) * this.box.clientWidth, ((1 - v.y) / 2) * this.box.clientHeight];
  }

  /** 画面の動き（px）→ 視点に平行な面の上の動き */
  shift(dx, dy) {
    const e = this.camera.matrixWorld.elements;
    const k = this.unit;
    return [0, 1, 2].map((a) => e[a] * dx * k - e[4 + a] * dy * k);
  }

  get dir() { return this.camera.getWorldDirection(new THREE.Vector3()).toArray(); }
}
