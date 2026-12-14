import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// センジュナマコ (Scotoplanes) の仮モデル。
// 前方 = +Z、体長 ≒ 2、足裏 = y -0.83。ジオメトリは全個体で共有する。

const LEG_PAIRS = 6;
const widthAt = (z) => 1 + 0.15 * Math.cos((z + 0.25) * 1.6); // 後方寄りがふくらむ

function makeBodyGeometry() {
  let g = new THREE.SphereGeometry(1, 28, 18);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i);
    const z = p.getZ(i);
    const w = widthAt(z);
    x *= 0.56 * w;
    y *= (y < 0 ? 0.4 : 0.54) * w;
    if (z > 0.5) y -= (z - 0.5) * 0.28; // 口側はやや下を向く
    const lump = 1 + Math.sin(x * 9 + z * 7) * Math.cos(y * 8 + z * 5) * 0.02;
    p.setXYZ(i, x * lump, y * lump, z);
  }
  g.computeVertexNormals();
  return g;
}

function makeTentacleGeometry() {
  // 口のまわりの触手 10 本を 1 メッシュに統合
  const parts = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const c = new THREE.ConeGeometry(0.04, 0.24, 5);
    c.translate(0, 0.12, 0);
    c.rotateX(0.5);
    c.rotateZ(a);
    c.translate(-Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0);
    parts.push(c);
  }
  return mergeGeometries(parts);
}

const bodyGeo = makeBodyGeometry();
// 管足: 太い円筒 + 丸い足先
const legGeo = mergeGeometries([
  new THREE.CylinderGeometry(0.115, 0.075, 0.5, 8, 1).translate(0, -0.25, 0),
  new THREE.SphereGeometry(0.078, 8, 6).translate(0, -0.5, 0),
]);

// 疣足: 根元が太く、前方へしなる鞭状（長さ 1、根元 = 原点）
function makePapillaGeometry() {
  const g = new THREE.CylinderGeometry(0.02, 0.085, 1, 7, 6).translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setZ(i, p.getZ(i) + y * y * 0.28);
  }
  g.computeVertexNormals();
  return g;
}
const papillaGeo = makePapillaGeometry();
const tentacleGeo = makeTentacleGeometry();

const VARIANTS = {
  normal: { body: 0xffc9d1, leg: 0xffdbe0, mouth: 0xe88fa0, glow: 0x6b4a50, glowI: 0.35 },
  large:  { body: 0xffe3dc, leg: 0xffeeea, mouth: 0xe9a0a6, glow: 0x6b5550, glowI: 0.35 },
  gold:   { body: 0xffd76a, leg: 0xffe59a, mouth: 0xe0a030, glow: 0x7a5200, glowI: 1.3 },
};
const matCache = {};
function materials(key) {
  if (matCache[key]) return matCache[key];
  const v = VARIANTS[key] ?? VARIANTS.normal;
  const mk = (color) => new THREE.MeshStandardMaterial({
    color, roughness: 0.35, metalness: 0, emissive: v.glow, emissiveIntensity: v.glowI,
  });
  return (matCache[key] = { body: mk(v.body), leg: mk(v.leg), mouth: mk(v.mouth) });
}

// 背中の疣足（長い2対 + 後方の短い1対）
const PAPILLAE = [
  { z: 0.55, len: 1.0, tilt: 0.55, splay: 0.35 },
  { z: 0.18, len: 0.75, tilt: 0.15, splay: 0.48 },
  { z: -0.68, len: 0.34, tilt: -0.55, splay: 0.3 },
];

export function createSeaPig(variant = 'normal') {
  const m = materials(variant);
  const root = new THREE.Group();

  const body = new THREE.Mesh(bodyGeo, m.body);
  root.add(body);

  const legs = [];
  for (let i = 0; i < LEG_PAIRS; i++) {
    const z = THREE.MathUtils.lerp(-0.72, 0.5, i / (LEG_PAIRS - 1));
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, m.leg);
      leg.position.set(side * 0.33 * widthAt(z), -0.25, z);
      leg.rotation.z = side * 0.28;
      leg.userData.phase = -i * 0.9 + (side > 0 ? Math.PI * 0.5 : 0);
      legs.push(leg);
      root.add(leg);
    }
  }

  const paps = [];
  PAPILLAE.forEach((d, k) => {
    for (const side of [-1, 1]) {
      const pap = new THREE.Mesh(papillaGeo, m.body);
      pap.position.set(side * 0.2, 0.44 * widthAt(d.z), d.z);
      pap.scale.set(1, d.len, 1);
      pap.rotation.set(d.tilt, 0, -side * d.splay);
      pap.userData = { tilt: d.tilt, phase: k * 1.7 + side };
      paps.push(pap);
      root.add(pap);
    }
  });

  const mouth = new THREE.Mesh(tentacleGeo, m.mouth);
  mouth.position.set(0, -0.3, 0.86);
  mouth.rotation.x = 0.95;
  root.add(mouth);

  return {
    root,
    // t: 時刻, gait: 歩行/遊泳の速さ (0 で静止)
    update(t, gait = 1) {
      const sw = 0.12 + 0.3 * Math.min(gait, 1.5);
      for (const leg of legs) leg.rotation.x = Math.sin(t * 2.2 * gait + leg.userData.phase) * sw;
      for (const pap of paps) pap.rotation.x = pap.userData.tilt + Math.sin(t * 0.9 + pap.userData.phase) * 0.09;
      mouth.scale.setScalar(1 + Math.sin(t * 3.1) * 0.14);
      body.scale.y = 1 + Math.sin(t * 1.3) * 0.03;
    },
  };
}
