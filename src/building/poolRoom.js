import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { POOL_CLEAR_R, POOL_SEAT } from './blueprint.js';

/**
 * イルカプールの側面と、客席の下の水中観覧の部屋。
 * - プールの壁：客席の下（南半分）はアクリル。正面（ステージ側＝北半分）と、回廊に向いた所はコンクリート。
 * - 部屋：客席の最前列の下（高さ ROOM_H・奥行 ROOM_D）。前面はガラス、天井・奥の壁・床を付ける。回廊に向いた所は作らない。
 * 角度 t は Three の円柱と同じ向き（x = sin t、z = cos t。t = 0 が南＝客席の中央）。
 */
export const ROOM_H = 2.6; // 部屋の天井＝客席の最前列の高さ
const ROOM_D = POOL_CLEAR_R - POOL_SEAT.r0; // 部屋の奥行き。奥は、客席の下の回廊の裏のバックヤードの手前まで
const N = 48; // 1周の分け方
const HALF = Math.PI / 2;

const concrete = () => new THREE.MeshStandardMaterial({ color: 0xd9dcd8, roughness: 0.9, side: THREE.DoubleSide });
// ガラスは両面から見えるように DoubleSide、奥の物を隠さないように depthWrite: false
const glass = (opacity) => new THREE.MeshStandardMaterial({ color: 0xbfe8f5, roughness: 0.05, metalness: 0.1, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

/** 楕円（rx, rz）の上の点 */
const on = (rx, rz, t, y) => [Math.sin(t) * rx, y, Math.cos(t) * rz];

/** 角度 t0〜t1 の縦の帯（楕円の上、高さ y0〜y1） */
function wallStrip(rx, rz, t0, t1, y0, y1) {
  const v = [...on(rx, rz, t0, y0), ...on(rx, rz, t1, y0), ...on(rx, rz, t1, y1), ...on(rx, rz, t0, y1)];
  return quad(v);
}

/** 角度 t0〜t1 の水平の帯（内側の楕円から外側の楕円まで、高さ y） */
function flatStrip(inner, outer, t0, t1, y) {
  const v = [...on(inner.x, inner.z, t0, y), ...on(inner.x, inner.z, t1, y), ...on(outer.x, outer.z, t1, y), ...on(outer.x, outer.z, t0, y)];
  return quad(v);
}

function quad(v) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

/**
 * pool：プールの楕円 { x, z }（壁の高さ wallH）。seat：客席の最前列の楕円 { x, z }。
 * skip(t)：回廊の向きなら true（ガラスにしない・部屋を作らない）
 */
export function buildPoolSides({ pool, wallH, seat, skip = () => false }) {
  const g = new THREE.Group();
  const parts = { concrete: [], acrylic: [], front: [], ceil: [], back: [], floor: [] };
  const back = { x: seat.x + ROOM_D * (seat.x / seat.z), z: seat.z + ROOM_D };
  for (let i = 0; i < N; i++) {
    const t0 = -Math.PI + (i / N) * Math.PI * 2;
    const t1 = t0 + (Math.PI * 2) / N;
    const mid = (t0 + t1) / 2;
    const south = Math.abs(mid) < HALF; // 客席の下
    const open = south && !skip(mid);
    parts[open ? 'acrylic' : 'concrete'].push(wallStrip(pool.x, pool.z, t0, t1, 0, wallH));
    if (!open || Math.abs(mid) > HALF - 0.08) continue;
    parts.front.push(wallStrip(seat.x, seat.z, t0, t1, 0, ROOM_H));
    parts.ceil.push(flatStrip(seat, back, t0, t1, ROOM_H));
    parts.back.push(wallStrip(back.x, back.z, t0, t1, 0, ROOM_H));
    parts.floor.push(flatStrip(seat, back, t0, t1, 0.04));
  }
  const mats = {
    concrete: concrete(),
    acrylic: glass(0.35),
    front: glass(0.25),
    ceil: new THREE.MeshStandardMaterial({ color: 0xeef2f4, roughness: 0.8, side: THREE.DoubleSide }),
    back: new THREE.MeshStandardMaterial({ color: 0x23506e, roughness: 0.8, side: THREE.DoubleSide }),
    // 床は地面のすぐ上。遠くから見ても地面と奥行きが競わないよう polygonOffset で手前に出す
    floor: new THREE.MeshStandardMaterial({ color: 0x9fb3bf, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
  for (const [k, list] of Object.entries(parts)) {
    if (!list.length) continue;
    const mesh = new THREE.Mesh(mergeGeometries(list), mats[k]);
    if (k === 'acrylic' || k === 'front') mesh.renderOrder = 3; // 透明な物は不透明な物のあとに描く
    g.add(mesh);
  }
  return g;
}
