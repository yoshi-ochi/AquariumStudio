import * as THREE from 'three';
import { clamp } from './lifeKit.js';
import { pickWalk } from './lifeRoam.js';

/**
 * 着底生物に乗って暮らす（ウミウシ）。乗る相手（tankData.js の slugs）が水槽にあれば、その上でほとんど動かずに食べ続ける。
 * 相手が無い・満員・体が大きすぎるときは、これまでどおり底を歩く（lifeRoam.js の walk）。
 * 乗る所の位置と向きは lifeAnchors.js の hosts（{ o, q, u, slugs, by }）。岩の側面や裏の着底生物にも、面に沿って乗る。
 */
const BIG = 1.6; // 台の単位（形を作ったときの体長）の、この倍率より長い体は乗れない
const CROWD = 4; // 1つに乗る数の上限（体長の短い種が、大きな着底生物に並ぶとき）
const CREEP = 0.06; // 前後に動く幅（体長の倍数）
const SWING = 0.16; // 首を振るように向きを変える幅（rad）

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** 乗る場所を選ぶ。空いている中で、乗っている数がいちばん少ない相手 */
function claim(m, ctx) {
  let best = null;
  for (const h of ctx.anchors.hosts) {
    if (!h.slugs.includes(m.c.id) || m.L > h.u * BIG) continue;
    const cap = h.cap ?? clamp(Math.floor((h.u * 1.05) / m.L), 1, CROWD);
    if (h.by.length >= cap || (h.cap > 1 && m.L > (h.u / cap) * 1.1)) continue;
    if (!best || h.by.length < best.by.length) best = h;
  }
  if (!best) return null;
  best.cap ??= clamp(Math.floor((best.u * 1.05) / m.L), 1, CROWD);
  best.by.push(m);
  return { h: best, x: ((best.by.length - 0.5) / best.cap - 0.5) * best.u };
}

/** 乗る相手を選び直す（水槽に入れたとき・置き物の配置が変わったとき） */
export function perch(m, ctx) {
  if (m.mode !== 'walk') return;
  const was = m.perch;
  m.perch = ctx.anchors.hosts?.length ? claim(m, ctx) : null;
  if (m.perch) {
    m.wallAt = m.perch.h.o; // 面に付いている印：ガラス・水面で動かさない（lifeMotion.js の zoneKeep）
    return;
  }
  if (!was) return;
  // 相手が無くなった：その場から底を歩く
  Object.assign(m, { wallAt: null, x: m.rx, z: m.rz, ox: 0, oy: 0, oz: 0, pitch: 0, roll: 0, v: 0 });
  pickWalk(m, ctx);
}

/** 底を歩く生き物が、着底生物の台を乗り越えるときの足もとの高さ（台の無い所は -Infinity）。壁や岩の裏に付いた物は除く */
export function hostTop(hosts, x, z) {
  let top = -Infinity;
  for (const h of hosts) {
    const d = Math.hypot(x - h.o.x, z - h.o.z) / (h.u * 1.4);
    if (d < 1 && _p.copy(UP).applyQuaternion(h.q).y > 0.7) top = Math.max(top, h.o.y - 0.35 * h.u * d * d);
  }
  return top;
}

export function stepPerch(m, dt) {
  const { h, x } = m.perch;
  m.grazeT = (m.grazeT ?? m.ph * 10) + dt * m.tempo;
  const T = m.grazeT;
  _p.set(x + Math.sin(T * 0.16) * m.L * CREEP, 0, 0).applyQuaternion(h.q).add(h.o);
  _q.setFromAxisAngle(UP, Math.sin(T * 0.23 + m.ph) * SWING).premultiply(h.q);
  _e.setFromQuaternion(_q, 'YZX');
  Object.assign(m, { px: _p.x, py: _p.y, pz: _p.z, rx: _p.x, ry: _p.y, rz: _p.z, x: _p.x, y: _p.y, z: _p.z });
  m.roll = _e.x;
  m.yaw = m.ryaw = _e.y;
  m.pitch = m.rpitch = _e.z;
  m.v = 0;
  m.tail = 0.3;
}
