import * as THREE from 'three';
import { Kit } from './kit.js';
import { ENTRANCE } from './entrance.js';
import { REST } from './rest.js';
import { FUN } from './fun.js';
import { SPECIMEN } from './specimen.js';
import { BACKYARD } from './backyard.js';
import { DEEP } from './deep.js';
import { TROPIC } from './tropic.js';
import { WAFU } from './wafu.js';
import { POLAR } from './polar.js';
import { JUNGLE } from './jungle.js';
import { PORT } from './port.js';
import { PLANTS } from './plants.js';
import { WALLS } from './walls.js';

/** 家具・置き物の形 { 定義の id: (kit, size) => void }。定義は data.js */
export const FURNITURE = { ...ENTRANCE, ...REST, ...FUN, ...SPECIMEN, ...BACKYARD, ...DEEP, ...TROPIC, ...WAFU, ...POLAR, ...JUNGLE, ...PORT, ...PLANTS, ...WALLS };

const made = new Map(); // id → まとめた部品（形は1回だけ作り、置いた数だけ使い回す）
export function buildFurniture(g, def) {
  if (!made.has(def.id)) {
    const k = new Kit();
    FURNITURE[def.id](k, def.size);
    made.set(def.id, k.finish());
  }
  for (const { geo, material, shadow, order } of made.get(def.id)) {
    const m = new THREE.Mesh(geo, material);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    m.renderOrder = order;
    g.add(m);
  }
}
