import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** トンネル水槽の断面と、水位に合わせた水・水面の形 */

/** トンネル水槽のアーチの半径 r と、アーチの下の直線部の高さ straightH。特注（shapeSpecs.js）は def.bore の半径、既製は大きさから決まる */
export function tunnelDims({ size: { w, h }, bore }) {
  if (bore) return { r: bore.r, straightH: Math.min(0.9, h - bore.r - 0.5) };
  const r = Math.min(w * 0.28, h * 0.38);
  return { r, straightH: Math.min(0.9, h - r - 0.5) };
}

/**
 * 床に置いたトンネル水槽 o（def はその定義）の通路の中か。通路は水槽のローカル z 方向に抜けていて、
 * 中心線から横へ |x| < r - margin なら通れる（通路の向きの長さは問わない：入口の手前・つないだ隣のトンネルへ続く）。
 * 十字トンネルは、幅の方向の通路と、交わる所のドームの下も通れる
 */
export function inTunnelPass(def, o, x, z, margin = 0) {
  if ((def?.shape !== 'tunnel' && def?.shape !== 'cross') || o.position.y > 0.05) return false;
  const { r } = tunnelDims(def);
  const c = Math.cos(o.rotation.y);
  const s = Math.sin(o.rotation.y);
  const dx = x - o.position.x;
  const dz = z - o.position.z;
  const lx = dx * c - dz * s;
  if (Math.abs(lx) < r - margin) return true;
  if (def.shape !== 'cross') return false;
  const lz = dx * s + dz * c;
  return Math.abs(lz) < r - margin || Math.hypot(lx, lz) < def.bore.R - margin;
}

/**
 * 通路の天井の高さ（水槽ローカル x, z の真下が通路でなければ -Infinity）。
 * T は interior.tunnel：{ r, straightH, cross（十字）, dome（ドームの半径。無ければ 0） }
 */
export function boreTop(T, x, z = 0) {
  const over = (u, r) => (Math.abs(u) < r ? T.straightH + Math.sqrt(r * r - u * u) : -Infinity);
  const top = over(x, T.r);
  return T.cross ? Math.max(top, over(z, T.r), T.dome ? over(Math.hypot(x, z), T.dome) : -Infinity) : top;
}

/** 通路のいちばん高い所 */
export const boreCrown = (T) => T.straightH + Math.max(T.r, T.dome ?? 0);

/** (x, y, z) が通路の中か（pad だけ太らせる） */
export function inBore(T, x, y, z, pad = 0) {
  return y < boreTop(pad ? { ...T, r: T.r + pad, dome: T.dome ? T.dome + pad : 0 } : T, x, z);
}

/** 断面（幅 w・高さ topH）にアーチ状の穴をあけた Shape */
export function tunnelShape(w, topH, r, straightH) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, topH);
  s.lineTo(-w / 2, topH);
  s.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-r, 0);
  hole.lineTo(-r, straightH);
  hole.absarc(0, straightH, r, Math.PI, 0, true);
  hole.lineTo(r, 0);
  hole.closePath();
  s.holes.push(hole);
  return s;
}

/** 水面の高さ top でのアーチの外側の端（|x|）。アーチの頂より上なら 0（水面は全面） */
function archEdge(r, straightH, top) {
  if (top <= straightH) return r;
  const k = top - straightH;
  return k >= r ? 0 : Math.sqrt(r * r - k * k);
}

/**
 * トンネル水槽の水（幅 w・奥行 d、高さ top）。アーチ（半径 r・直線部 straightH）の頂より上なら穴付きの押し出し、
 * 低ければ通路の左右の2つの塊（アーチの曲面に沿う）
 */
export function tunnelWater(w, d, r, straightH, top) {
  const opts = { depth: d, bevelEnabled: false, curveSegments: 24 };
  if (top > straightH + r + 0.02) return new THREE.ExtrudeGeometry(tunnelShape(w, top, r, straightH), opts).translate(0, 0, -d / 2);
  return new THREE.ExtrudeGeometry(tunnelSides(w, r, straightH, top), opts).translate(0, 0, -d / 2);
}

/** アーチの頂より低い水位の断面：通路の左右の2つ */
export function tunnelSides(w, r, straightH, top) {
  return [-1, 1].map((sx) => {
    const pts = [[w / 2, 0], [r, 0], [r, Math.min(top, straightH)]];
    if (top > straightH) {
      const end = Math.asin(Math.min(1, (top - straightH) / r));
      for (let i = 1; i <= 12; i++) {
        const a = (end * i) / 12;
        pts.push([r * Math.cos(a), straightH + r * Math.sin(a)]);
      }
    }
    pts.push([w / 2, top]);
    return new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(sx * x, y)));
  });
}

/** トンネル水槽の水面（アーチの頂より低ければ通路の左右だけ）。XZ 平面に寝かせたもの */
export function tunnelSurface(w, d, r, straightH, top) {
  const e = archEdge(r, straightH, top);
  if (e < 0.005) return new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  const sw = Math.max(0.005, w / 2 - e);
  return mergeGeometries([-1, 1].map((sx) => new THREE.PlaneGeometry(sw, d).rotateX(-Math.PI / 2).translate(sx * (e + sw / 2), 0, 0)));
}
