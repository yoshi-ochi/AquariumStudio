import * as THREE from 'three';

/**
 * 天井照明の器具「光る円筒」：乳白色のひだのある大きな円筒が、内側から照明の色に光る。
 * 大きさは照明ごとに直径 tubeD・高さ tubeH（m）で選ぶ（roomSettings.lights の各照明に保存）。
 * 光って見えるのは照明の計算をしない材質（MeshBasic）で、影も落とさない。器具の灯りは下向きのスポット1灯のまま。
 */
export const TUBE = { d: [0.4, 2.4, 1], h: [0.4, 3, 1.4] }; // [最小, 最大, 標準]

const clamp = (v, [lo, hi, def]) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : def));
/** 照明 l の円筒の直径・高さ（m） */
export const tubeSize = (l) => ({ d: clamp(l.tubeD, TUBE.d), h: clamp(l.tubeH, TUBE.h) });

const PLEATS = 36; // ひだの数
let unitGeo = null;

/** 直径1m・高さ1m（底が y=0）の、ひだのある筒。明るさは頂点色：ひだの山が明るく、上下の端は少し暗い */
function tubeGeometry() {
  if (unitGeo) return unitGeo;
  const g = new THREE.CylinderGeometry(0.5, 0.5, 1, PLEATS * 4, 8, true).translate(0, 0.5, 0);
  const p = g.attributes.position;
  const col = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const y = p.getY(i);
    const a = Math.atan2(z, x);
    const ridge = Math.cos(a * PLEATS); // 1 = 山、-1 = 谷
    const k = 1 + 0.035 * ridge;
    p.setXYZ(i, x * k, y, z * k);
    const edge = Math.min(1, Math.min(y, 1 - y) / 0.12); // 上下の端の 12% は縁の陰
    const b = (0.78 + 0.2 * (ridge * 0.5 + 0.5)) * (0.82 + 0.18 * edge);
    col.push(b, b, b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  unitGeo = g;
  return g;
}
const capGeo = new THREE.CircleGeometry(0.5, 48).rotateX(Math.PI / 2); // 下向きの底面（直径1m）

/** 器具の筒（shade）と、底の光る面（glow）。筒の底が器具の原点 */
export function tubeParts() {
  const shade = new THREE.Mesh(tubeGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  shade.userData.keepGeometry = true;
  const glow = new THREE.Mesh(capGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  glow.userData.keepGeometry = true;
  return { shade, glow };
}

/** 乳白色に照明の色を混ぜた、筒の色（白っぽく光る） */
const milk = new THREE.Color(0xf4fbff);
export function tintTube(shade, glow, color) {
  shade.material.color.set(color).lerp(milk, 0.15);
  glow.material.color.set(color).lerp(milk, 0.45);
}
