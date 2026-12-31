import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * 設備の部品をまとめ、同じ種類の設備どうしで形と材質を使い回す。
 * 研究室は1台で箱26個・繁殖水槽は7個あり、何百台も置いた館では部品だけで5千個を超えて、iPhone で起動の途中に落ちていた。
 * 不透明な部品は、色を頂点に焼き込んで粗さごとに1つにする。透明な部品（水）は1台ずつ濃さを変えるので、形だけを使い回す
 */
const cache = new Map(); // `${shape}|${w}|${h}|${d}` → [{ geometry, material, name, shadow, own }]
const share = (x) => ((x.userData.shared = true), x); // disposeObject で捨てない（tankBuilder.js）

function tint(geometry, color) {
  const n = geometry.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) color.toArray(a, i * 3);
  return geometry.setAttribute('color', new THREE.BufferAttribute(a, 3));
}

function pack(build, def) {
  const tmp = new THREE.Group();
  build(tmp, def);
  const solid = new Map(); // 粗さ → 形
  const parts = [];
  for (const m of tmp.children) {
    m.updateMatrix();
    const geometry = m.geometry.applyMatrix4(m.matrix);
    if (m.material.transparent) {
      parts.push({ geometry: share(geometry), material: m.material, name: m.name, shadow: m.castShadow, own: true });
      continue;
    }
    const k = m.material.roughness;
    if (!solid.has(k)) solid.set(k, []);
    solid.get(k).push(tint(geometry, m.material.color));
    m.material.dispose();
  }
  for (const [roughness, geos] of solid) {
    parts.push({ geometry: share(mergeGeometries(geos)), material: share(new THREE.MeshStandardMaterial({ vertexColors: true, roughness })), name: '', shadow: true });
  }
  return parts;
}

/** 設備の組み立て関数 build(g, def) を、部品をまとめて使い回す形に包む（材質は色・粗さだけの物に限る） */
export const packed = (build) => (g, def) => {
  const { w, h, d } = def.size;
  const key = `${def.shape}|${w}|${h}|${d}`;
  if (!cache.has(key)) cache.set(key, pack(build, def));
  for (const p of cache.get(key)) {
    const m = new THREE.Mesh(p.geometry, p.own ? p.material.clone() : p.material);
    m.name = p.name;
    m.castShadow = m.receiveShadow = p.shadow;
    g.add(m);
  }
};
