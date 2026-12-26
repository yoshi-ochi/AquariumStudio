import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
export const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const ball = (r, sx = 1, sy = 1, sz = 1, d = 1) => ico(r, d).scale(sx, sy, sz);

/** 主人公：青い防寒着の飼育員。正面は +z */
export const heroGeo = () => solid([
  [cyl(0.34, 0.46, 0.85), '#1f7fe0', 0, 0.95], [cyl(0.47, 0.47, 0.13), '#ffffff', 0, 0.56], [cyl(0.4, 0.4, 0.1), '#ffd23f', 0, 0.86],
  [box(0.26, 0.46, 0.3), '#2b3550', -0.2, 0.25], [box(0.26, 0.46, 0.3), '#2b3550', 0.2, 0.25], [box(0.3, 0.16, 0.42), '#7a4a2c', -0.2, 0.08, 0.05], [box(0.3, 0.16, 0.42), '#7a4a2c', 0.2, 0.08, 0.05],
  [box(0.19, 0.56, 0.22), '#1f7fe0', -0.5, 1, 0.1, -0.5, 0, -0.3], [ball(0.14), '#ff8a3d', -0.6, 0.76, 0.24],
  [ball(0.4), '#ffd9b8', 0, 1.66, 0.03], [ball(0.46, 1, 0.8, 1), '#ff5a3c', 0, 1.86, -0.05], [cyl(0.45, 0.45, 0.16, 10), '#ffffff', 0, 1.76, -0.01], [ball(0.15), '#ffffff', 0, 2.28, -0.05],
  [ball(0.05, 1, 1.4, 1, 0), '#26303c', -0.14, 1.62, 0.4], [ball(0.05, 1, 1.4, 1, 0), '#26303c', 0.14, 1.62, 0.4],
]);
/** 右手とオノ（振る）。lv で刃が大きく、色が変わる */
export function axeGeo(lv) {
  const hex = ['#cfd8e3', '#8fe0ff', '#4fb8ff', '#ffd84d', '#ff9238', '#ff7fe0', '#b98aff'][Math.min(6, lv)];
  const s = 1 + Math.min(6, lv) * 0.16;
  return solid([
    [box(0.2, 0.22, 0.6), '#1f7fe0', 0, 0, 0.25], [ball(0.15), '#ff8a3d', 0, 0, 0.6],
    [cyl(0.055, 0.065, 1.5 * s, 6), '#9a6236', 0, 0.35 * s, 0.62], [box(0.12, 0.52 * s, 0.62 * s), hex, 0, 0.9 * s, 0.62 + 0.34 * s], [box(0.07, 0.68 * s, 0.14), '#ffffff', 0, 0.9 * s, 0.62 + 0.68 * s], [box(0.16, 0.3 * s, 0.22), '#5b6b80', 0, 0.9 * s, 0.55],
  ]);
}

/** ペンギン。kind：guest 客／hunter 狩り係（赤いマフラーとオノ）／carrier 運び係（黄色い帽子とかご） */
export function penguinGeo(kind) {
  const p = [
    [ball(0.5, 0.95, 1.25, 0.85), '#46649a', 0, 0.68], [ball(0.42, 0.88, 1.2, 0.6), '#ffffff', 0, 0.64, 0.2],
    [ball(0.36), '#46649a', 0, 1.36], [ball(0.27, 1.05, 0.9, 0.7), '#ffffff', 0, 1.33, 0.17], [cyl(0, 0.12, 0.3, 5), '#ffa02e', 0, 1.3, 0.46, Math.PI / 2],
    [ball(0.055, 1, 1.2, 1, 0), '#1b2436', -0.13, 1.42, 0.33], [ball(0.055, 1, 1.2, 1, 0), '#1b2436', 0.13, 1.42, 0.33],
    [ball(0.3, 0.22, 1.1, 0.6), '#46649a', -0.52, 0.75, 0, 0, 0, -0.35], [ball(0.3, 0.22, 1.1, 0.6), '#46649a', 0.52, 0.75, 0, 0, 0, 0.35],
    [box(0.24, 0.08, 0.36), '#ffa02e', -0.18, 0.04, 0.12], [box(0.24, 0.08, 0.36), '#ffa02e', 0.18, 0.04, 0.12],
  ];
  if (kind === 'hunter') p.push([new THREE.TorusGeometry(0.33, 0.1, 5, 12), '#ff4a3c', 0, 1.1, 0, Math.PI / 2], [box(0.14, 0.5, 0.08), '#ff4a3c', 0.18, 0.86, 0.36], [cyl(0.04, 0.04, 1.1, 5), '#9a6236', 0.62, 1.1, 0.25], [box(0.08, 0.36, 0.44), '#dfe8f2', 0.62, 1.5, 0.42]);
  if (kind === 'carrier') p.push([cyl(0.3, 0.38, 0.24, 10), '#ffd23f', 0, 1.68], [cyl(0.52, 0.52, 0.06, 12), '#ffd23f', 0, 1.58], [box(0.7, 0.4, 0.4), '#b9793f', 0, 0.8, -0.58]);
  return solid(p);
}

/** ホッキョクグマの体。雪に埋もれないよう、少し温かい白にする。正面は +z。boss は眉をつり上げ、牙と傷をつける */
export const bearGeo = (boss = false) => {
  const fur = '#fff3dc';
  const shade = '#ead9ba';
  const dark = '#1d2430';
  const p = [
    [ball(0.62, 0.95, 0.88, 1.2), fur, 0, 0.88, -0.28], [ball(0.54, 0.95, 0.92, 1), fur, 0, 0.95, 0.3], [ball(0.5, 0.9, 0.5, 1.4), shade, 0, 0.62, -0.05],
    [ball(0.42, 1, 0.92, 0.95), fur, 0, 1.3, 0.86], [ball(0.24, 1, 0.78, 1.15), '#fffaf0', 0, 1.18, 1.22], [ball(0.1, 1.25, 0.85, 0.8), dark, 0, 1.27, 1.46],
    [box(0.24, 0.05, 0.08), '#8c4a44', 0, 1.06, 1.4], [ball(0.14), fur, 0, 0.98, -1.02],
  ];
  for (const s of [-1, 1]) {
    p.push([ball(0.15, 1, 1, 0.6), fur, s * 0.31, 1.63, 0.76], [ball(0.085, 1, 1, 0.6), '#c9a58d', s * 0.31, 1.63, 0.84], [ball(0.07, 1, 1.25, 0.8), dark, s * 0.18, 1.41, 1.2]);
    p.push([cyl(0.2, 0.25, 0.68, 7), fur, s * 0.36, 0.36, 0.5, s * 0.12], [cyl(0.21, 0.27, 0.66, 7), fur, s * 0.38, 0.34, -0.6, s * -0.12]);
    for (const z of [0.62, -0.5]) {
      p.push([box(0.46, 0.18, 0.5), shade, s * 0.37, 0.1, z]);
      for (const x of [-0.13, 0, 0.13]) p.push([cyl(0, 0.045, 0.15, 4), dark, s * 0.37 + x, 0.08, z + 0.3, Math.PI / 2]);
    }
    if (boss) p.push([box(0.26, 0.08, 0.1), dark, s * 0.19, 1.55, 1.18, 0, 0, s * 0.5], [cyl(0.055, 0, 0.18, 4), '#ffffff', s * 0.1, 0.99, 1.38]);
  }
  if (boss) for (const y of [0, 0.13, 0.26]) p.push([box(0.05, 0.05, 0.42), '#d3263f', 0.5, 1.1 + y * 0.6, 0.1 - y, 0.5]);
  return solid(p);
};
/** 首に巻いたマフラー。白で作り、段階ごとの色をかける */
export const scarfGeo = () => solid([[new THREE.TorusGeometry(0.42, 0.13, 6, 12), '#ffffff', 0, 1.12, 0.6, 0.45], [box(0.2, 0.5, 0.1), '#e6e6e6', 0.3, 0.82, 0.9, -0.2, 0, 0.25], [box(0.26, 0.1, 0.12), '#ffffff', 0.36, 0.6, 0.95, -0.2, 0, 0.25]]);

export const itemGeo = {
  meat: () => solid([[box(0.62, 0.24, 0.4), '#ff5a4a'], [box(0.64, 0.1, 0.42), '#fff1ea', 0, 0.02], [box(0.1, 0.26, 0.42), '#ff9a86', -0.2]]),
  cooked: () => solid([[box(0.62, 0.24, 0.4), '#d9702a'], [box(0.64, 0.1, 0.42), '#ffc98a', 0, 0.02], [box(0.08, 0.26, 0.42), '#7d3a14', -0.18], [box(0.08, 0.26, 0.42), '#7d3a14', 0.14]]),
  bill: () => solid([[box(0.66, 0.13, 0.38), '#43c46b'], [box(0.14, 0.14, 0.4), '#e9ffe9'], [cyl(0.1, 0.1, 0.145, 8), '#ffd23f']]),
};

/** ストーブ：Lv が上がるほど、太く高くなる */
export function stoveGeo(lv) {
  const k = 1 + lv * 0.07;
  const p = [
    [cyl(1.45, 1.55, 0.3, 12), '#8d99a8', 0, 0.15], [cyl(1.02 * k, 1.16 * k, 1.7 * k, 10), '#49566a', 0, 0.3 + 0.85 * k], [cyl(1.12 * k, 1.12 * k, 0.16, 10), '#ffb02e', 0, 0.3 + 1.6 * k],
    [cyl(0.3 * k, 0.95 * k, 0.5, 10), '#5e6d84', 0, 0.55 + 1.7 * k], [cyl(0.26 * k, 0.28 * k, 1 * k, 8), '#39455a', 0, 1.1 + 1.9 * k], [cyl(0.36 * k, 0.36 * k, 0.16, 8), '#ffb02e', 0, 1.1 + 2.4 * k],
    [box(0.95, 0.85, 0.2), '#2a3344', 0, 0.95, 1.12 * k], [box(0.72, 0.6, 0.24), '#ffb347', 0, 0.95, 1.13 * k], [box(0.42, 0.36, 0.28), '#fff0a0', 0, 0.86, 1.13 * k],
  ];
  if (lv >= 2) for (const s of [-1, 1]) p.push([cyl(0.2, 0.2, 1.3 * k, 8), '#ff7a3d', s * 1.25 * k, 0.9, 0.1]);
  if (lv >= 4) p.push([new THREE.TorusGeometry(1.2 * k, 0.09, 5, 16), '#ffd84d', 0, 1.1, 0, Math.PI / 2]);
  return solid(p);
}

/** 売り場：屋根つきの台と焼き網。Lv が上がると屋根が豪華になる */
export function shopGeo(lv) {
  const roof = ['#ff6b4a', '#ff6b4a', '#2f8fe8', '#2f8fe8', '#8a5bf0', '#8a5bf0', '#ffb81f'][Math.min(6, lv)];
  const p = [[box(2.5, 0.95, 1.2), '#b9793f', 0, 0.48], [box(2.7, 0.14, 1.4), '#f3d7a6', 0, 1], [box(1.1, 0.12, 0.9), '#3a4252', 0.62, 1.1], [box(0.95, 0.06, 0.75), '#ff7a2f', 0.62, 1.17]];
  for (const x of [-1.2, 1.2]) p.push([cyl(0.06, 0.06, 2.1, 6), '#e9e2d3', x, 1.5, -0.55]);
  for (let i = 0; i < 6; i++) p.push([box(0.47, 0.1, 0.95), i % 2 ? '#ffffff' : roof, -1.18 + i * 0.47, 2.5, -0.35, 0.32]);
  return solid(p);
}

export const tentGeo = (hex) => solid([[cyl(0, 1.7, 2, 4), hex, 0, 1, 0, 0, Math.PI / 4], [cyl(0, 0.75, 1.1, 3), '#5b3a26', 0, 0.56, 0.8, 0, Math.PI / 6], [cyl(0.03, 0.03, 0.7, 4), '#ffffff', 0, 2.2], [box(0.4, 0.24, 0.03), '#ffd23f', 0.2, 2.4]]);
export const treeGeo = () => solid([[cyl(0.2, 0.28, 0.8, 6), '#7a5136', 0, 0.4], [cyl(0.1, 1.25, 1.5, 7), '#2f7f6d', 0, 1.4], [cyl(0.05, 0.95, 1.3, 7), '#3a9480', 0, 2.3], [cyl(0, 0.62, 1, 7), '#ffffff', 0, 3.1], [cyl(0.3, 0.98, 0.32, 7), '#f4fbff', 0, 2.05]]);
