import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fbm, noise3 } from '../../src/decor/wood/noise.js';

/** 生成ツールごとの出力を、同じ条件（1つのジオメトリ・位置と面だけ）にそろえる道具 */

/** Object3D（またはジオメトリ）の中の網を、位置と面だけの1つのジオメトリにまとめる */
export function toGeometry(src) {
  const parts = [];
  const take = (geo, matrix) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', geo.getAttribute('position').clone());
    if (geo.index) g.setIndex(geo.index.clone());
    if (matrix) g.applyMatrix4(matrix);
    parts.push(g.index ? g : g.setIndex([...Array(g.getAttribute('position').count).keys()]));
  };
  if (src.isBufferGeometry) take(src);
  else {
    src.updateMatrixWorld(true);
    src.traverse((o) => o.isMesh && o.visible && o.geometry.getAttribute('position')?.count && take(o.geometry, o.matrixWorld));
  }
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return g;
}

/** 位置を関数で動かす（(v: Vector3, t) => void） */
export function mapPositions(geo, fn) {
  const pos = geo.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    fn(v, i);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  return geo;
}

/** 面の向きを裏返す（鏡写しにしたあと用） */
export function flipWinding(geo) {
  const idx = geo.index.array;
  for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  geo.index.needsUpdate = true;
  return geo;
}

/** 上下さかさま（根張り：樹冠を根に見立てる） */
export function upsideDown(geo) {
  geo.scale(1, -1, 1);
  return flipWinding(geo);
}

/** 縦に伸びた木を横に寝かせる（倒木） */
export const lieDown = (geo) => geo.rotateZ(-Math.PI / 2);

/** 縦に伸びた木を半円に曲げる（アーチ）。幹の根元と先が床に付く */
export function bendArch(geo) {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const H = max.y - min.y, R = H / Math.PI;
  return mapPositions(geo, (v) => {
    const th = ((v.y - min.y) / H) * Math.PI;
    const n = new THREE.Vector2(-Math.cos(th), Math.sin(th));
    v.set(n.x * (R + v.x), n.y * (R + v.x), v.z);
  });
}

/** らせん状にずらす（ねじれ） */
export function helix(geo, turns = 1.2, amp = 0.25) {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const H = max.y - min.y;
  return mapPositions(geo, (v) => {
    const t = (v.y - min.y) / H, a = t * turns * Math.PI * 2;
    v.x += Math.sin(a) * amp * H * t;
    v.z += Math.cos(a) * amp * H * t - amp * H * t;
  });
}

/** def.size の箱に収める（底を y=0・中心を原点に）。縦横比のゆがみは maxStretch 倍まで（太さがつぶれないよう小さめ） */
export function fitToSize(geo, { w, h, d }, maxStretch = 1.15) {
  geo.computeBoundingBox();
  const b = geo.boundingBox, s = new THREE.Vector3();
  b.getSize(s);
  const r = [w / s.x, h / s.y, d / s.z];
  const u = Math.min(...r);
  const k = r.map((x) => Math.min(x, u * maxStretch));
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  geo.scale(k[0], k[1], k[2]);
  return geo;
}

/**
 * 流木の仕上げ：ゆるいうねり＋細かい凹凸（位置だけで決めるので継ぎ目が割れない）と、
 * 白っぽく晒された上面・湿った下側の色ムラ（頂点色。テクスチャ画像は使わない）
 */
export function driftwoodFinish(geo, seed = 1, { warp = true } = {}) {
  geo.computeBoundingBox();
  const size = new THREE.Vector3();
  geo.boundingBox.getSize(size);
  const L = Math.max(size.x, size.y, size.z);
  if (warp) {
    mapPositions(geo, (v) => {
      const f = 2.2 / L, a = 0.035 * L;
      v.x += a * fbm(v.x * f, v.y * f, v.z * f, seed, 2);
      v.y += a * 0.6 * fbm(v.x * f, v.y * f, v.z * f, seed + 5, 2);
      v.z += a * fbm(v.x * f, v.y * f, v.z * f, seed + 9, 2);
      const b = 0.0025, g = 28;
      v.x += b * noise3(v.x * g, v.y * g, v.z * g, seed + 31);
      v.y += b * noise3(v.x * g, v.y * g, v.z * g, seed + 37);
      v.z += b * noise3(v.x * g, v.y * g, v.z * g, seed + 41);
    });
  }
  geo.computeVertexNormals();
  const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal');
  const col = new Float32Array(pos.count * 3);
  const light = new THREE.Color(0xc2a682), mid = new THREE.Color(0x80603f), dark = new THREE.Color(0x3a2618), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const blotch = fbm(x * 9, y * 9, z * 9, seed + 3, 3);
    const grain = noise3(x * 70, y * 14, z * 70, seed + 7) * 0.5 + noise3(x * 14, y * 70, z * 14, seed + 8) * 0.5;
    let f = 0.45 + 0.35 * nor.getY(i) + 0.45 * blotch + 0.12 * grain;
    f -= Math.max(0, 0.04 - y) * 8; // 底砂に近いところは湿って暗い
    f = THREE.MathUtils.clamp(f, 0, 1);
    if (f > 0.5) c.lerpColors(mid, light, (f - 0.5) * 2);
    else c.lerpColors(dark, mid, f * 2);
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** 頂点の重複をまとめて法線を付ける（継ぎ目の陰影の筋を消し、配信の頂点数も減らす） */
export function weld(geo) {
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  const g = mergeVertices(geo, 1e-5);
  g.computeVertexNormals();
  return g;
}

/** 三角形の数と、頂点データとして配信したときの大きさの目安（位置 Int16×3・面 Uint16×3、法線と色は端末で計算） */
export function stats(geo) {
  const verts = geo.getAttribute('position').count;
  const tris = (geo.index ? geo.index.count : verts) / 3;
  const bytes = verts * 6 + tris * 3 * (verts > 65535 ? 4 : 2);
  return { verts, tris, kb: bytes / 1024 };
}
