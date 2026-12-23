import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// オオイトヒキイワシ (Bathypterois grallator) のモデル。高得点の種なので金色にする。
// 長く伸びた腹びれ2本と尾びれの下の1本で、三脚のように海底に立つ。
// 前方 = +Z、体長 ≒ 1.9、足先 = y -0.83。ジオメトリと材質は全個体で共有する。

const BODY_Y = 0.42;
const FOOT_Y = -0.83;

/** 細長い体：断面の半径を頭→尾で変えた回転体（+Z が頭） */
function bodyGeometry() {
  const prof = [[0, -0.86], [0.035, -0.84], [0.045, -0.6], [0.085, -0.2], [0.115, 0.2], [0.125, 0.5], [0.11, 0.7], [0.07, 0.84], [0, 0.88]];
  return new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), 14)
    .rotateX(Math.PI / 2).scale(0.85, 1.1, 1).translate(0, BODY_Y, 0);
}

/** 横から見た輪郭 [z, y] の平たいひれ */
function finGeometry(pts) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  return new THREE.ShapeGeometry(s).rotateY(-Math.PI / 2);
}

/** 細い棒（根元 = 原点、下へ長さ1） */
const rod = (r0, r1) => new THREE.CylinderGeometry(r0, r1, 1, 6).translate(0, -0.5, 0);

/** 胸びれ：触角のように広げる細い軟条の束（根元 = 原点、+Y へ扇形） */
function pectoralGeometry() {
  return mergeGeometries([-0.5, -0.25, 0, 0.25, 0.5].map((a, i) =>
    new THREE.CylinderGeometry(0.004, 0.012, 0.62 - Math.abs(i - 2) * 0.06, 5).translate(0, 0.3, 0).rotateX(a)));
}

const GEO = {
  body: bodyGeometry(),
  fins: mergeGeometries([
    finGeometry([[0.2, 0.53], [0.02, 0.86], [-0.08, 0.8], [-0.12, 0.5]]),                                   // 背びれ
    finGeometry([[-0.18, 0.34], [-0.34, 0.1], [-0.42, 0.14], [-0.4, 0.37]]),                                // 尻びれ
    finGeometry([[-0.8, 0.46], [-1.12, 0.74], [-1.0, 0.42], [-1.1, 0.12], [-0.8, 0.38]]),                   // 尾びれ
  ]),
  eyes: mergeGeometries([-1, 1].map((s) => new THREE.SphereGeometry(0.024, 8, 6).translate(s * 0.075, BODY_Y + 0.05, 0.72))),
  stilt: rod(0.018, 0.01),
  pectoral: pectoralGeometry(),
};
const gold = (color, opt = {}) => new THREE.MeshStandardMaterial({
  color, roughness: 0.3, metalness: 0, emissive: 0x8a5600, emissiveIntensity: 1.5, ...opt,
});
const MAT = {
  body: gold(0xffbe2e),
  fin: gold(0xffd25a, { side: THREE.DoubleSide }),
  eye: new THREE.MeshStandardMaterial({ color: 0x14181c, roughness: 0.2 }),
};

// 三脚の足：付け根と、立つときの傾き（a = 前後、b = 左右）、泳ぐときの傾き
const STILTS = [
  { x: 0.06, y: 0.33, z: 0.25, a: -0.22, b: 0.24, swim: 1.3 },
  { x: -0.06, y: 0.33, z: 0.25, a: -0.22, b: -0.24, swim: 1.3 },
  { x: 0, y: 0.36, z: -0.86, a: 0.2, b: 0, swim: 1.35 },
];

export function createTripodFish() {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(GEO.body, MAT.body), new THREE.Mesh(GEO.fins, MAT.fin), new THREE.Mesh(GEO.eyes, MAT.eye));

  const stilts = STILTS.map((d) => {
    const m = new THREE.Mesh(GEO.stilt, MAT.fin);
    m.position.set(d.x, d.y, d.z);
    m.scale.y = (d.y - FOOT_Y) / (Math.cos(d.a) * Math.cos(d.b)); // 足先がちょうど海底に付く長さ
    root.add(m);
    return m;
  });
  const pecs = [1, -1].map((side) => {
    const m = new THREE.Mesh(GEO.pectoral, MAT.fin);
    m.position.set(side * 0.09, BODY_Y + 0.04, 0.42);
    root.add(m);
    return m;
  });

  let swim = 0, last = null;                            // 0 = 立つ、1 = 泳ぐ
  return {
    root,
    // gait: 1 未満 = 海底に立つ / 1 以上 = 泳ぐ
    update(t, gait = 1) {
      const dt = last === null ? 0 : Math.min(0.1, Math.max(0, t - last));
      last = t;
      swim += ((gait >= 1 ? 1 : 0) - swim) * Math.min(1, dt * 5);
      STILTS.forEach((d, i) => {
        stilts[i].rotation.x = THREE.MathUtils.lerp(d.a, d.swim + Math.sin(t * 7 + i) * 0.08, swim);
        stilts[i].rotation.z = d.b * (1 - swim * 0.8);
      });
      pecs.forEach((m, i) => {
        const side = i ? -1 : 1;
        m.rotation.x = THREE.MathUtils.lerp(0.45 + Math.sin(t * 0.8 + i) * 0.08, -1.2, swim);
        m.rotation.z = -side * THREE.MathUtils.lerp(0.75, 0.25, swim);
      });
    },
  };
}
