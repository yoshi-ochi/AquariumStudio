import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MATERIALS, RENDER_ORDER } from './materials.js';
import { waterSurfaceMesh } from '../water/waterSurface.js';
import { tunnelDims, tunnelShape, tunnelSides } from './tunnelShape.js';

/**
 * 十字トンネル：奥行（z）と幅（x）の2本の通路が中央で交わる水槽。R があれば、交わる所をドーム状にくり抜く。
 * ドームは通路のアーチと同じ高さ straightH を中心にした半球で、その下は同じ半径の円筒。
 * アーチとドームの境は z = zc（= √(R² − r²)）の平面の上の半円になるので、面をぴったり切り分けられる。
 */
const SAND = 0.18;

/** 高さ top での、中心線から通路の縁までの幅（頂より上なら 0） */
function edgeAt(r, straightH, top) {
  if (top <= straightH) return r;
  const k = top - straightH;
  return k >= r ? 0 : Math.sqrt(r * r - k * k);
}

/** 通路の内角の輪郭：(…, e) から (e, …) まで。e＝通路の縁、eR＝ドームの縁（無ければ 0） */
function innerCorner(e, eR, n = 14) {
  if (eR * eR <= 2 * e * e + 1e-9) return [[e, e]];
  const a = Math.asin(e / eR);
  return Array.from({ length: n + 1 }, (_, i) => {
    const q = a + ((Math.PI / 2 - 2 * a) * i) / n;
    return [eR * Math.cos(q), eR * Math.sin(q)];
  });
}

/** 右手前（x > 0, z > 0）の隅の区画の輪郭 [[x, z], …]。ほかの隅は符号を変えて使う */
export function cornerPoly(hw, hd, e, eR) {
  return [[e, hd], [hw, hd], [hw, e], ...innerCorner(e, eR)].filter(([x, z], i, a) => i === 0 || Math.hypot(x - a[i - 1][0], z - a[i - 1][1]) > 1e-4);
}
export const QUADS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const quadShapes = (hw, hd, e, eR) => QUADS.map(([sx, sz]) => new THREE.Shape(cornerPoly(hw, hd, e, eR).map(([x, z]) => new THREE.Vector2(sx * x, -sz * z))));

/** 位置と法線だけの、索引なしの形にそろえる（つなげるため） */
function plain(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.deleteAttribute('uv');
  return g;
}
const join = (list) => mergeGeometries(list.map(plain));

/** (u, v) の格子の面 */
function grid(nu, nv, at) {
  const pos = [];
  const idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...at(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j;
    idx.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** 通路とドームの面（高さ top より下だけ）。hw・hd は通路の端まで */
function boreGeometry(hw, hd, r, R, straightH, top) {
  const zc = R ? Math.sqrt(R * R - r * r) : 0;
  const low = Math.min(straightH, top);
  const rise = top - straightH;
  const parts = [];
  for (const [len, swap] of [[hd, false], [hw, true]]) {
    for (const end of [-1, 1]) {
      const put = (u, y, v) => (swap ? [v * end, y, u] : [u, y, v * end]);
      for (const side of [-1, 1]) {
        const w0 = R ? zc : r;
        parts.push(grid(1, 1, (a, b) => put(side * r, low * b, w0 + (len - w0) * a)));
        if (rise <= 0) continue;
        // アーチの片側（壁の上端から頂まで。水面で切る）
        const end1 = rise >= r ? Math.PI / 2 : Math.asin(rise / r);
        parts.push(grid(1, 18, (a, b) => {
          const q = end1 * b;
          const u = r * Math.cos(q);
          const v0 = R ? zc : u;
          return put(side * u, straightH + r * Math.sin(q), v0 + (len - v0) * a);
        }));
      }
    }
  }
  if (R) {
    const a0 = Math.asin(r / R);
    for (let k = 0; k < 4; k++) {
      const base = (k * Math.PI) / 2;
      const arc = (a) => base + a0 + (Math.PI / 2 - 2 * a0) * a;
      parts.push(grid(14, 1, (a, b) => [R * Math.cos(arc(a)), low * b, R * Math.sin(arc(a))]));
      if (rise <= 0) continue;
      const min = rise >= R ? 0 : Math.sqrt(R * R - rise * rise);
      // 球の面：真上から見て、通路のアーチとの境（|x|・|z| ≤ zc の四角）の内側
      parts.push(grid(32, 16, (a, b) => {
        const q = base + (Math.PI / 2) * a;
        const max = Math.min(R, zc / Math.max(Math.abs(Math.cos(q)), Math.abs(Math.sin(q)), 1e-6));
        const p = min + (Math.max(min, max) - min) * b;
        return [p * Math.cos(q), straightH + Math.sqrt(Math.max(0, R * R - p * p)), p * Math.sin(q)];
      }));
    }
  }
  return join(parts);
}

/** 水面（XZ 平面、高さ 0） */
function surfaceGeometry(hw, hd, r, R, straightH, top) {
  const e = edgeAt(r, straightH, top);
  const eR = R ? edgeAt(R, straightH, top) : 0;
  if (e < 0.005 && eR < 0.005) return plain(new THREE.PlaneGeometry(hw * 2, hd * 2).rotateX(-Math.PI / 2));
  return plain(new THREE.ShapeGeometry(quadShapes(hw, hd, Math.max(0.002, e), eR)).rotateX(-Math.PI / 2));
}

/** 通路の口が開いた外側の面（幅 w・高さ top） */
const faceGeometry = (w, r, straightH, top) => new THREE.ShapeGeometry(top > straightH + r + 0.02 ? tunnelShape(w, top, r, straightH) : tunnelSides(w, r, straightH, top), 24);

/** 外側の4面 */
function facesGeometry(hw, hd, r, straightH, top) {
  const out = [];
  for (const s of [-1, 1]) {
    out.push(faceGeometry(hw * 2, r, straightH, top).translate(0, 0, s * hd));
    out.push(faceGeometry(hd * 2, r, straightH, top).rotateY(Math.PI / 2).translate(s * hw, 0, 0));
  }
  return out;
}

/** 通路の床：十字と円を合わせた1枚の輪郭 */
function walkShape(hw, hd, r, R) {
  const pts = [];
  const inner = innerCorner(r, R);
  for (let k = 0; k < 4; k++) {
    const rot = ([x, z]) => [[x, z], [-z, x], [-x, -z], [z, -x]][k];
    const len = k % 2 ? [hd, hw] : [hw, hd];
    pts.push(rot([len[0], r]), ...inner.map(rot), rot([r, len[1]]));
  }
  return new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
}

export function buildCrossTank(g, def) {
  const { w, h, d } = def.size;
  const { r, straightH } = tunnelDims(def);
  const { R } = def.bore;
  const add = (geo, material, order = 0) => {
    const m = new THREE.Mesh(geo, material);
    if (order) m.renderOrder = order;
    else m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  // 水（水位を変えたら作り直す。waterLevel.js）
  const [ww, wd, wr, wR] = [w / 2 - 0.02, d / 2 - 0.02, r + 0.01, R ? R + 0.01 : 0];
  const top = h * 0.93;
  const remake = (y) => join([...facesGeometry(ww, wd, wr, straightH, y), boreGeometry(ww, wd, wr, wR, straightH, y), surfaceGeometry(ww, wd, wr, wR, straightH, y).translate(0, y, 0)]);
  add(remake(top), MATERIALS.water, RENDER_ORDER.WATER).userData.water = { y0: 0, h0: top, remake };
  const surf = waterSurfaceMesh(surfaceGeometry(ww, wd, wr, wR, straightH, top));
  surf.position.y = top + 0.001;
  surf.userData.waterSurface = { remake: (y) => surfaceGeometry(ww, wd, wr, wR, straightH, y) };
  g.add(surf);
  g.userData.waterSpan = { hi: h - 0.08, def: top };

  // ガラス：外側の4面と、通路・ドーム
  add(join(facesGeometry(w / 2, d / 2, r, straightH, h)), MATERIALS.glass, RENDER_ORDER.GLASS);
  add(boreGeometry(w / 2, d / 2, r, R, straightH, h), MATERIALS.glass, RENDER_ORDER.GLASS).userData.tunnelGlass = true;

  // 通路の床と、四隅の砂地
  const slab = (shapes, depth, material) => add(new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: false }).rotateX(-Math.PI / 2), material);
  slab(walkShape(w / 2, d / 2, r, R), 0.04, MATERIALS.walkway);
  slab(quadShapes(ww, wd, wr, wR), SAND, MATERIALS.sand);

  // フレーム（四隅の柱と上辺）
  const p = 0.1;
  const bar = (x, y, z, sx, sy, sz) => {
    const m = add(new THREE.BoxGeometry(sx, sy, sz), MATERIALS.frame);
    m.position.set(x, y, z);
    m.userData.rim = true; // フレームなしで非表示にする
  };
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) bar(s * (w / 2 - p / 2), h / 2, k * (d / 2 - p / 2), p, h, p);
    bar(0, h - 0.04, s * (d / 2 - p / 2), w, 0.08, p);
    bar(s * (w / 2 - p / 2), h - 0.04, 0, p, 0.08, d - p * 2);
  }
  g.userData.interior = { shape: 'box', floorY: SAND, halfW: ww, halfD: wd, waterTop: top, tunnel: { r: r + 0.005, straightH, cross: true, dome: R ? R + 0.005 : 0 } };
}
