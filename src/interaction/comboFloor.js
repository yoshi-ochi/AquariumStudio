import * as THREE from 'three';
import { ringOf } from '../tanks/shapeRegions.js';

/**
 * 館内の床に、重ねた図形の輪郭と領域を描く（水槽建造の「図形を重ねる」）。
 * 水槽の見本の上にも出すため、どれも transparent にして水やガラスより後に描き、奥行きの判定はしない
 */
const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
const M = 0.01; // cm → m
const Y = 0.03;
const LINE = 2.5; // 輪郭の線の幅の半分（cm）

/** 輪郭に沿った帯（1px の線は、細かい画面では見えにくい） */
function ribbon(ring) {
  const pos = [];
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length];
    const l = Math.hypot(bx - ax, bz - az) || 1;
    const [ux, uz] = [((bx - ax) / l) * LINE, ((bz - az) / l) * LINE];
    const p = [[ax - ux - uz, az - uz + ux], [bx + ux - uz, bz + uz + ux], [bx + ux + uz, bz + uz - ux], [ax - ux + uz, az - uz - ux]];
    for (const k of [0, 1, 2, 0, 2, 3]) pos.push(p[k][0] * M, Y, p[k][1] * M);
  });
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}

export class ComboFloor {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.on = flat(0x1583e0, 0.55);
    this.off = flat(0xffffff, 0.35);
    this.line = flat(0x0a4a7a, 1);
    this.lineOn = flat(0xff7a00, 1);
    scene.add(this.group);
  }

  clear() {
    for (const m of [...this.group.children]) {
      this.group.remove(m);
      m.geometry.dispose();
    }
    this.group.visible = false;
  }

  show(combo) {
    this.clear();
    const add = (geometry, material, order) => {
      const m = new THREE.Mesh(geometry, material);
      m.renderOrder = order;
      m.raycast = () => {};
      this.group.add(m);
    };
    const path = (ring) => ring.map(([x, z]) => new THREE.Vector2(x * M, -z * M)); // 寝かせると z = -y
    for (const on of [false, true]) {
      const shapes = combo.regions.filter((r) => r.on === on && (on || r.ids.length)).map((r) => {
        const s = new THREE.Shape(path(r.outer));
        s.holes = r.holes.map((h) => new THREE.Path(path(h)));
        return s;
      });
      if (shapes.length) add(new THREE.ShapeGeometry(shapes).rotateX(-Math.PI / 2).translate(0, Y, 0), on ? this.on : this.off, 997);
    }
    for (const s of combo.shapes) {
      if (!s.w || !s.d) continue;
      const active = s === combo.active;
      add(ribbon(ringOf(s)), active ? this.lineOn : this.line, active ? 999 : 998);
    }
    this.group.visible = true;
  }
}
