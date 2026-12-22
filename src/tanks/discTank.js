import * as THREE from 'three';
import { MATERIALS, RENDER_ORDER } from './materials.js';
import { waterSurfaceMesh } from '../water/waterSurface.js';

/**
 * 円窓：横（正面）から見ると円形に見える水槽。寝かせた円筒（軸は奥行 z）で、クラゲの大水槽のように正面から全体を眺める。
 * 底は曲面なので砂は敷かない。壁に埋め込んだときは、四角い壁の穴の四隅を板でふさぐ（syncDiscPlate）
 */
const SEG = 72;

/** 水のある部分の断面：半径 r の円の、中心から k の高さより下 */
function segment(r, k) {
  const a = Math.asin(THREE.MathUtils.clamp(k / r, -0.999, 0.999));
  const s = new THREE.Shape();
  for (let i = 0; i <= SEG; i++) {
    const q = Math.PI - a + ((Math.PI + 2 * a) * i) / SEG;
    if (i) s.lineTo(r * Math.cos(q), r * Math.sin(q));
    else s.moveTo(r * Math.cos(q), r * Math.sin(q));
  }
  return s;
}

export function buildDiscTank(g, def) {
  const { w, d } = def.size;
  const R = w / 2;
  const t = THREE.MathUtils.clamp(R * 0.015, 0.005, 0.02);
  const ri = R - t; // 内側の半径
  const di = d - t * 2;
  const mesh = (geo, material, order = 0) => {
    const m = new THREE.Mesh(geo, material);
    if (order) m.renderOrder = order;
    else m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  // ガラス：正面・背面の円と、胴
  for (const s of [-1, 1]) mesh(new THREE.CircleGeometry(R, SEG), MATERIALS.glass, RENDER_ORDER.GLASS).position.set(0, R, s * (d / 2));
  mesh(new THREE.CylinderGeometry(R, R, d, SEG, 1, true).rotateX(Math.PI / 2), MATERIALS.glass, RENDER_ORDER.GLASS).position.y = R;

  // 水：水位を変えたら断面を作り直す（waterLevel.js）
  const top = R + R * 0.88;
  const remake = (y) => new THREE.ExtrudeGeometry(segment(ri, y - R), { depth: di, bevelEnabled: false }).translate(0, R, -di / 2);
  mesh(remake(top), MATERIALS.water, RENDER_ORDER.WATER).userData.water = { y0: t, h0: top - t, remake };
  const flat = (y) => new THREE.PlaneGeometry(2 * Math.sqrt(Math.max(1e-4, ri * ri - (y - R) ** 2)), di).rotateX(-Math.PI / 2);
  const surf = waterSurfaceMesh(flat(top));
  surf.position.y = top + 0.001;
  surf.userData.waterSurface = { remake: flat };
  g.add(surf);
  g.userData.waterSpan = { hi: R + R * 0.96, def: top };

  // 枠（正面・背面の輪）と、受け台（胴の下に沿う台）
  const ring = Math.max(0.012, R * 0.03);
  for (const s of [-1, 1]) {
    const m = mesh(new THREE.TorusGeometry(R - ring * 0.6, ring, 10, SEG), MATERIALS.frame);
    m.position.set(0, R, s * (d / 2 - ring * 0.5));
    m.userData.rim = true;
  }
  const a = R * 0.62;
  const cradle = new THREE.Shape([new THREE.Vector2(-a, 0), new THREE.Vector2(a, 0)]);
  for (let i = 0; i <= 20; i++) {
    const x = a - (2 * a * i) / 20;
    cradle.lineTo(x, R - Math.sqrt(R * R - x * x));
  }
  const len = Math.max(d * 0.5, d - 0.16);
  mesh(new THREE.ExtrudeGeometry(cradle, { depth: len, bevelEnabled: false }).translate(0, 0, -len / 2), MATERIALS.frame);

  // 壁に埋め込んだときだけ出す、四隅の板
  const hole = new THREE.Shape([[-R, 0], [R, 0], [R, w], [-R, w]].map(([x, y]) => new THREE.Vector2(x, y)));
  hole.holes.push(new THREE.Path().absarc(0, R, R - 0.002, 0, Math.PI * 2, true));
  const plate = mesh(new THREE.ExtrudeGeometry(hole, { depth: 0.02, bevelEnabled: false, curveSegments: SEG }), MATERIALS.trim);
  plate.name = 'disc-plate';
  plate.visible = false;

  g.userData.interior = { shape: 'box', floorY: t, halfW: ri, halfD: di / 2, waterTop: top, disc: { r: ri, cy: R } };
}

/** 円窓の四隅の板を、埋め込みの状態に合わせる（壁の面の位置に出す） */
export function syncDiscPlate(tank, def) {
  if (def.shape !== 'disc') return;
  const plate = tank.getObjectByName('body').getObjectByName('disc-plate');
  const e = tank.userData.embed;
  plate.visible = !!e;
  if (e) plate.position.z = def.size.d * (e.ratio - 0.5) - 0.021; // embed.js の placeEmbedded：前面が壁から d × (1 − ratio) 出る
}
