import * as THREE from 'three';
import { MATERIALS } from './materials.js';
import { STAGE_COLORS } from './landData.js';

/**
 * 海獣水槽にもとからある陸（tankBuilder.js の buildMammalTank。userData.poolLand）の仕上げを変える。
 * 岩場：もとのまま／ステージ：塗装した平らな床（岩は片付ける）／氷：雪をかぶった白い陸と青白い氷の塊
 */
const CACHE = new Map();
function material(key, opts) {
  if (!CACHE.has(key)) {
    const m = new THREE.MeshStandardMaterial(opts);
    m.userData.shared = true; // 水槽を消しても捨てない
    CACHE.set(key, m);
  }
  return CACHE.get(key);
}

const ICE = { roughness: 0.4, flatShading: true, emissive: 0x1d4a5e, emissiveIntensity: 0.3 };

function materialOf(part, { finish, c }) {
  if (finish === 'stage') return material(`stage${c}`, { color: STAGE_COLORS[c].hex, roughness: 0.5 });
  if (finish === 'ice') return part === 'deck' ? material('snow', { ...ICE, color: 0xe9f3f8 }) : material('ice', { ...ICE, color: 0xa9dcee });
  return MATERIALS.rock;
}

export function applyPoolLand(tank, land) {
  const L = tank.userData.interior?.land;
  if (!L) return;
  tank.getObjectByName('body').traverse((m) => {
    const part = m.userData.poolLand;
    if (!part) return;
    m.material = materialOf(part, land);
    if (part === 'boulder') m.visible = land.finish !== 'stage';
  });
  L.bare = land.finish === 'stage'; // 岩の当たり判定を外す（expedition/lifeAnchors.js）
}
