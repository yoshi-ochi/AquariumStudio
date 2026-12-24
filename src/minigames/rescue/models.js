import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import DATA from './models.json';

const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** 本編のモデルから焼き出した形（tools/minigame-bake/rescue.mjs）。全長1・頭が +x・陰影は色に焼き込み済み */
export function creatureGeo(id) {
  const d = DATA[id];
  const g = new THREE.BufferGeometry();
  const p = new Int16Array(bytes(d.p).buffer);
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p, (v) => v / 16384), 3));
  g.setAttribute('color', new THREE.BufferAttribute(bytes(d.c), 3, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.i).buffer), 1));
  return g;
}

/** 体の動かし方：wing 左右のひれを打つ（カメ・エイ）、sway 尾を振る（サメ）、scull 背びれと尻びれを横へ振る（マンボウ） */
const SWIM = {
  wing: 'transformed.y += sin(uT * 4.0 - abs(position.z) * 3.0) * pow(abs(position.z), 1.4) * 0.55;',
  sway: 'transformed.z += sin(uT * 4.0 + position.x * 5.0) * pow(0.5 - position.x, 2.0) * 0.16;',
  scull: 'transformed.z += sin(uT * 4.5) * position.y * abs(position.y) * 0.9;',
};
const STYLE = { aoumigame: 'wing', manta: 'wing', mola: 'scull', jinbei: 'sway' };

const geos = new Map();
/** 生き物1頭。uni.value を進めると泳ぐ */
export function makeCreature(id, len) {
  if (!geos.has(id)) geos.set(id, creatureGeo(id));
  const uT = { value: Math.random() * 9 };
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT;
    sh.vertexShader = `uniform float uT;\n${sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${SWIM[STYLE[id]]}`)}`;
  };
  mat.customProgramCacheKey = () => `rescue-${STYLE[id]}`;
  const mesh = new THREE.Mesh(geos.get(id), mat);
  mesh.scale.setScalar(len);
  if (id === 'mola') mesh.rotation.x = 1.05; // 上から見ると薄いので、横になって浮く姿にする
  const root = new THREE.Group();
  root.add(mesh);
  root.userData = { uT, mat };
  return root;
}

const c = new THREE.Color();
/** 単色の部品。[形, 色, x, y, z, 回転x, 回転y, 回転z] を1つのメッシュの形にまとめる */
export function solid(parts) {
  return mergeGeometries(parts.map(([geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0]) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    c.set(hex);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }));
}
export const flat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);

/** 人（suit：服、cap：帽子か髪） */
export const person = (suit, cap, skin = '#f3c79f') => solid([
  [cyl(0.24, 0.32, 0.7), suit, 0, 0.75], [box(0.2, 0.42, 0.24), '#2c3a4a', -0.15, 0.21], [box(0.2, 0.42, 0.24), '#2c3a4a', 0.15, 0.21],
  [box(0.14, 0.5, 0.16), suit, -0.38, 0.8, 0.02, 0, 0, -0.25], [box(0.14, 0.5, 0.16), suit, 0.38, 0.8, 0.02, 0, 0, 0.25],
  [ico(0.27, 1), skin, 0, 1.32], [new THREE.SphereGeometry(0.3, 8, 4, 0, 6.29, 0, 1.4), cap, 0, 1.36, -0.02],
]);

export const diver = () => solid([
  [cyl(0.3, 0.36, 0.8), '#ff7a2f', 0, 0.86], [cyl(0.37, 0.37, 0.12), '#1d2b3a', 0, 0.6], [box(0.22, 0.46, 0.26), '#1d2b3a', -0.17, 0.23], [box(0.22, 0.46, 0.26), '#1d2b3a', 0.17, 0.23],
  [box(0.26, 0.06, 0.6), '#ffd23f', -0.17, 0.03, 0.14], [box(0.26, 0.06, 0.6), '#ffd23f', 0.17, 0.03, 0.14],
  [box(0.15, 0.55, 0.17), '#ff7a2f', -0.45, 0.88, 0.05, 0, 0, -0.3], [box(0.15, 0.55, 0.17), '#ff7a2f', 0.45, 0.88, 0.05, 0, 0, 0.3],
  [ico(0.32, 1), '#1d2b3a', 0, 1.5], [box(0.46, 0.24, 0.14), '#8fe6ff', 0, 1.52, 0.27], [box(0.52, 0.3, 0.08), '#ffd23f', 0, 1.52, 0.22],
]);

export const itemGeo = {
  mat: () => solid([[box(0.52, 0.26, 0.42), '#21b8a6'], [box(0.54, 0.07, 0.44), '#0d7f78'], [box(0.12, 0.28, 0.44), '#ffb347']]),
  kit: () => solid([[box(0.52, 0.26, 0.42), '#ffffff'], [box(0.3, 0.29, 0.1), '#2fbf5b'], [box(0.1, 0.29, 0.3), '#2fbf5b']]),
  coin: () => solid([[cyl(0.24, 0.24, 0.09, 12), '#ffc928'], [cyl(0.16, 0.16, 0.1, 12), '#ffe27a']]),
};

/** 丸まった漁網と浮き */
export const trashGeo = () => solid([
  [ico(0.5), '#3d8f6a', 0, 0.34], [ico(0.34), '#2f6f8f', 0.42, 0.24, 0.18], [new THREE.TorusGeometry(0.52, 0.07, 4, 8), '#8fd19e', 0, 0.3, 0, 1.2],
  [new THREE.TorusGeometry(0.42, 0.06, 4, 8), '#bfe6c4', 0.1, 0.4, 0, 0.3, 0.8], [ico(0.2, 1), '#ff6b3d', -0.42, 0.42, 0.25], [cyl(0.12, 0.12, 0.42), '#dff3ff', 0.25, 0.62, -0.25, 0.9, 0.4],
]);

export const jellyGeo = () => solid([
  [new THREE.SphereGeometry(0.62, 10, 5, 0, 6.29, 0, 1.6), '#ff9ed8', 0, 0.9], [cyl(0.6, 0.5, 0.1, 10), '#ffd0ee', 0, 0.86],
  ...[0, 1, 2, 3, 4, 5].map((i) => [box(0.07, 0.8, 0.07), '#ffc2e8', Math.cos(i * 1.05) * 0.36, 0.45, Math.sin(i * 1.05) * 0.36]),
]);
export { box, cyl, ico };
