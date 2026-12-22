import * as THREE from 'three';
import { SKINS, SKIN_KINDS, skinKey } from './decorData.js';
import { getDef } from '../tanks/tankData.js';
import { buildObject } from '../tanks/tankBuilder.js';
import { buildFixture } from '../room/lightFixture.js';

/**
 * デザイン（水槽台・説明プレート・天井照明）の見本モデル。ガチャの景品・持ち物・管理者ツールの絵に使う。
 * サムネイルの種類は 's'（配信は public/thumbs/s_<種類>_<id>.webp）、previews のキーは skin:種類:id。
 */
export const SKIN_SAMPLES = Object.entries(SKINS).flatMap(([kind, list]) => list.filter((s) => !s.free).map((s) => {
  const def = { id: `${kind}_${s.id}`, kind, skin: s.id, rev: 1 }; // rev：見本の形を変えたら上げる（画像を撮り直す合図）
  return Object.defineProperty(def, 'name', { value: `${SKIN_KINDS[kind]}：${s.name}` }); // 名前は画像の版に含めない
}));
export const sampleKey = (def) => skinKey(def.kind, def.skin);
export const sampleOf = (key) => SKIN_SAMPLES.find((d) => sampleKey(d) === key);

const BASE = { stand: 'stand60', plate: 'infoPlate' };

/** 天井の板に付けた照明。埋め込みの物は、板を起こして光る面を正面に見せる */
function lightSample(type) {
  const root = new THREE.Group();
  const f = buildFixture(type, new THREE.MeshStandardMaterial({ color: 0x3a4148, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }));
  const { rose, stem, shade, glow } = f.userData;
  const flat = type === 'downlight';
  const drop = 0.34; // 器具から天井まで
  const S = flat ? 0.62 : 0.3;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(S, 0.03, S), new THREE.MeshStandardMaterial({ color: flat ? 0x5a6a78 : 0xe4e8ea, roughness: 0.9 }));
  glow.material.color.set(0xfff0d0);
  stem.visible = shade.visible = !flat;
  if (flat) {
    rose.scale.set(1.9, 1, 1.9);
    rose.position.y = -0.003;
    glow.position.y = 0.018;
    glow.scale.setScalar(0.75);
    plate.position.y = 0.02;
    root.rotation.set(-1.95, 0, 0);
  } else {
    stem.position.y = 0;
    stem.scale.y = drop;
    rose.position.y = drop - 0.015;
    plate.position.y = drop + 0.015;
    // 白い器具や光が見えるよう、うしろに暗い壁
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.02), new THREE.MeshStandardMaterial({ color: 0x33475a, roughness: 0.9 }));
    wall.position.set(-0.08, -0.07, -0.24);
    root.add(wall);
  }
  root.add(f, plate);
  return new THREE.Group().add(root);
}

export function buildSkinSample({ kind, skin }) {
  return kind === 'light' ? lightSample(skin) : buildObject(getDef(BASE[kind]), { skin });
}
