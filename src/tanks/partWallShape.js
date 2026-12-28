import * as THREE from 'three';
import { getTexture } from '../room/textures.js';
import { WALL_TYPES } from '../room/roomData.js';

/**
 * 部屋を仕切る「壁」（tankData.js の partWall）の形。見た目と穴は館内で room/partWalls.js が合わせる。
 */
const DEFAULT = { color: '#eef0ec', type: 'plaster' };

/** 保存・訪問先から読んだ見た目を確かめる（知らない壁材・色でない値は標準にする） */
export const cleanWall = (w) => ({
  color: /^#[0-9a-f]{6}$/i.test(w?.color) ? w.color : DEFAULT.color,
  type: WALL_TYPES.some((k) => k.id === w?.type) ? w.type : DEFAULT.type,
});

/** 壁の材質。模様の画像は部屋と共有なので、物を消すときに一緒に捨てない（shared） */
export function wallMaterial(look = DEFAULT) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 });
  m.userData.shared = true;
  return paintWall(m, look);
}
export function paintWall(m, { color, type }) {
  m.color.set(color);
  m.map = getTexture(type);
  return m;
}

/** 厚みのある壁。outlines：穴の輪郭（壁の中心が x=0、床が y=0）。模様は1m単位 */
export function partWallGeometry({ w, h, d }, outlines = []) {
  const shape = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const pts of outlines) shape.holes.push(new THREE.Path(pts.map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
}

let plain = null; // 見本・サムネイル・置いた直後の材質
export function buildPartWall(g, def) {
  const m = new THREE.Mesh(partWallGeometry(def.size), (plain ??= wallMaterial()));
  m.name = 'partWall';
  m.castShadow = m.receiveShadow = true;
  g.add(m);
}
