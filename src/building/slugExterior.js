import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CELL_SIZE, GRID_X, GRID_Z0, STORY_H, SLUG_RECT } from './blueprint.js';
import { t } from '../i18n/i18n.js';

/** ウミウシ館の外観：売店の北隣に建つ、薄紫のガラスの棟（階数ぶんの高さ）と看板 */
const MAT = {
  glass: new THREE.MeshStandardMaterial({ color: 0xd9b8e6, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
  frame: new THREE.MeshStandardMaterial({ color: 0xf6f2f6, roughness: 0.45 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x8a5a9c, roughness: 0.6 }),
};
Object.values(MAT).forEach((m) => (m.userData.shared = true));
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** 天面のない箱（上の階の床と同じ高さで重ならないように） */
export function openBox(w, h, d, x, y, z) {
  const g = box(w, h, d, x, y, z);
  g.setIndex([...g.index.array].filter((_, i) => i < 12 || i >= 18)); // BoxGeometry の面の順：+X, -X, +Y（天面）, …
  g.clearGroups();
  return g;
}

let signMap = null;
function sign() {
  if (signMap) return signMap;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const c = canvas.getContext('2d');
  c.fillStyle = '#5a2f6a';
  c.fillRect(0, 0, 512, 128);
  c.fillStyle = '#fff';
  c.font = '700 60px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(t('ウミウシ館'), 256, 68);
  signMap = new THREE.CanvasTexture(canvas);
  signMap.colorSpace = THREE.SRGBColorSpace;
  return signMap;
}

/** group にウミウシ館（floors 階ぶん）を足す。floors が 0 なら何もしない。roof：屋根（上の階を見ているときの下の階の外壁には付けない）。open：今の階にも部屋があるので天面を作らない */
export function slugHallShell(group, floors, roof = true, rect = SLUG_RECT, open = false) {
  if (!floors || !rect) return;
  const [x0, z0, x1, z1] = rect; // 周りのバックヤードまで含めた範囲（exterior.js が渡す）
  const w = (x1 - x0 + 1) * CELL_SIZE;
  const d = (z1 - z0 + 1) * CELL_SIZE;
  const x = (x0 - GRID_X / 2) * CELL_SIZE + w / 2;
  const z = (z0 - GRID_Z0) * CELL_SIZE + d / 2;
  const H = floors * STORY_H;
  const g = new THREE.Group();
  g.name = 'slug-hall';
  g.add(new THREE.Mesh((open ? openBox : box)(w, H, d, x, H / 2, z), MAT.glass));
  const postH = open ? H - 0.15 : H;
  const parts = [];
  for (let k = 1; k < floors; k++) parts.push(box(w + 0.4, 0.3, d + 0.4, x, k * STORY_H, z));
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(box(0.3, postH, 0.3, x + (sx * w) / 2, postH / 2, z + (sz * d) / 2));
  if (parts.length) g.add(new THREE.Mesh(mergeGeometries(parts), MAT.frame));
  // 丸みのある屋根（ウミウシの背のように低く盛り上げる）
  if (roof) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), MAT.roof);
    dome.scale.set(w * 0.56, 1.6, d * 0.56);
    dome.position.set(x, H, z);
    g.add(dome);
  }
  // 看板は海獣広場の側（+X の面）
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: sign() }));
  plate.rotation.y = Math.PI / 2;
  plate.position.set(x + w / 2 + 0.12, Math.min(H, STORY_H) - 0.9, z);
  g.add(plate);
  group.add(g);
}
