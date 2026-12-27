import * as THREE from 'three';
import { mulberry32 } from '../tanks/random.js';
import { buildLand } from '../tanks/landShape.js';
import { FLOE_FREE } from '../tanks/landData.js';
import { prismOf } from '../expedition/landSolid.js';
import { getCreature } from '../expedition/creatureData.js';
import { behaviorOf } from '../expedition/behaviorData.js';
import { waterNeed } from '../expedition/waterNeed.js';
import { WADER } from '../expedition/semiData.js';
import { buildProp } from './fieldProps.js';

/**
 * 浮島：陸の無い海域（外洋・海山・クジラの回廊・海溝の縁）に、陸で暮らす生き物がいるときだけ浮かべる。
 * 形は水槽の流氷と同じ板を大きくし、草地の色に塗る。足場（footing）と、泳ぐ人の当たり判定（solid）は動かない。
 * 上の面は、その海の高い波（有義波高）より少し上に出す。周回する魚の通り道を避けて、泳げる範囲の北西の隅に置く
 */
const AT = { x: -14, z: -14, w: 11 };
const UNIT = { w: 1, h: 0.2, d: 0.86 };
const GRASS = [new THREE.Color(0x7f9a4e), new THREE.Color(0x5f7f3c)];
const SOIL = [new THREE.Color(0x7a6446), new THREE.Color(0x41362a)];

/** 足場が要る種か（泳いで・浮いて暮らせない）：陸と水辺の両生類・爬虫類・四つ足、泳がない鳥 */
export function needsFooting(id) {
  const c = getCreature(id);
  if (!c) return false;
  const { mode } = behaviorOf(c);
  if (mode === 'wade') return !!(WADER[id]?.stand || WADER[id]?.still);
  return mode === 'herp' && waterNeed(id) !== 'water';
}

/** 浮島が要る区画か */
export const isleWanted = (f, ids) => !f.coast && !f.land && ids.some(needsFooting);

export function buildIsle(f, seed) {
  const rand = mulberry32(seed * 613 + 17);
  const { x, z, w } = AT;
  const rise = 0.3 + 0.6 * (f.sea.hs + (f.sea.swell?.hs ?? 0));
  const h = rise / FLOE_FREE;
  const [y0, y1] = [f.depth + rise - h, f.depth + rise];
  const group = new THREE.Group();
  buildLand(group, { land: 'floe', finish: 'ice', size: UNIT }, { seed: 23 });
  const land = group.children[0];
  const { outline } = land.userData.landShape;
  land.material.dispose();
  land.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  land.scale.set(w, h / UNIT.h, w);
  land.position.set(x, y0, z);
  // 上の面は草、横と下は土（下ほど暗い）
  const { position: p, normal, color } = land.geometry.attributes;
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const top = normal.getY(i) > 0.7 && p.getY(i) > UNIT.h * 0.8;
    c.lerpColors(...(top ? GRASS : SOIL), top ? rand() : 1 - (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / UNIT.h);
    for (let k = 0; k < 3; k++) color.setXYZ(i + k, c.r, c.g, c.b);
  }
  // 草の株と流木（ふちに寄せ、真ん中は生き物のために空ける）
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const props = [['tuft', 34, 0.7, 0.5], ['log', 2, 0.6, 0.3]].map(([kind, n, s0, s1]) => {
    const mesh = new THREE.InstancedMesh(buildProp(kind, rand, { color: 0x78a243 }), mat, n);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const r = w * (0.3 + 0.08 * rand());
      q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, rand() * Math.PI * 2);
      mesh.setMatrixAt(i, m4.compose(new THREE.Vector3(x + Math.cos(a) * r, y1 - 0.03, z + Math.sin(a) * r * UNIT.d), q, new THREE.Vector3().setScalar(s0 + s1 * rand())));
    }
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  });
  const pts = outline.map(([ox, oz]) => [x + ox * w, z + oz * w]);
  const d = w * UNIT.d;
  return {
    group,
    solid: { x, z, r: w * 0.42, top: y1, bottom: y0 },
    footing: {
      solids: [prismOf(pts, { x, z, y0, y1, floating: true })],
      land: [{ x, z, w: w * 0.9, d: d * 0.9, y0, h, r: d / 2, bx: x, bz: z, id: 'isle' }],
      chunks: [],
    },
    dispose() {
      group.removeFromParent();
      land.geometry.dispose();
      land.material.dispose();
      for (const m of props) {
        m.geometry.dispose();
        m.dispose();
      }
      mat.dispose();
    },
  };
}
