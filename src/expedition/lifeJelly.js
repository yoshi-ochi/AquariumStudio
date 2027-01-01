import * as THREE from 'three';
import { TAU, clamp, ease, smooth, span } from './lifeKit.js';
import { initPos } from './lifeRoam.js';
import { tankStream } from './lifeStream.js';
import { keepJelly } from './lifeJellyKeep.js';

/**
 * 傘の拍動で泳ぐクラゲ。向きは上に限らず、横・斜め・下へも自由に傾く。
 *   拍動   傘をすぼめるあいだ、傘の向く方へ加速する。何拍か打つと休み、開いたまま水の流れ（lifeStream.js）に運ばれる
 *   舵     行きたい向きをときどき選び直し、ガラス・水面・底が近づくと離れる側へ、拍動に合わせてゆっくり傾く
 *   触手   先の向き T が、傘の回転と水の当たり方に遅れてついてくる。体との角度のぶん、シェーダーが弓なりに曲げる（creatureBuilder.js の uPose）
 * 姿勢は四元数 m.q（+Y が傘の頂）で持つ。水面に浮く種（afloat）・底で休む種・傘の膜で泳ぐタコ（sit・web）は lifeDrift.js のまま
 */
export const freeJelly = (c, beh) => c.form === 'jelly' && beh.mode === 'pulse' && beh.afloat == null && !beh.sit && !beh.web;

const SQUEEZE = 0.3; // 1拍のうち、傘をすぼめる割合（シェーダーと同じ）
const BEAT = 5 / TAU; // シェーダーの拍動の回数（uTime 1秒あたり）
const SINK = 0.09; // 水より少し重い：沈む加速（体長/秒²）。上向きに打って深さを保つので、上を向く時間が長めになる
const TAIL_MAX = 0.95; // 触手の先が体の軸からずれる角度の上限（rad）

const _a = new THREE.Vector3();
const _d = new THREE.Vector3();
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const _q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

/** 行きたい向きを選ぶ。上向きに少しかたよるが、横も下もある */
function pickHeading(m) {
  const y = clamp(m.r() * 2 - 0.75, -0.9, 1);
  const a = m.r() * TAU;
  const h = Math.sqrt(1 - y * y);
  m.want.set(Math.cos(a) * h, y, Math.sin(a) * h);
  m.wantT = span(m.r, [6, 16]) * m.slow;
}

export function initJelly(m, ctx) {
  initPos(m, ctx);
  m.slow = Math.max(1, Math.sqrt(m.L / 0.3)); // 大きい種ほどゆっくり
  Object.assign(m, { q: new THREE.Quaternion(), vel: new THREE.Vector3(), spin: new THREE.Vector3(), want: new THREE.Vector3(), trail: new THREE.Vector3(), flow: new THREE.Vector3(), pitch: 0, roll: 0, yaw: 0 });
  m.pp = m.r();
  m.Tp = clamp(0.9 + m.c.len * 3, 0.8, 3);
  m.beating = m.r() < 0.75;
  m.beatT = span(m.r, [3, 20]);
  pickHeading(m);
  m.q.setFromUnitVectors(UP, m.want).multiply(_q.setFromAxisAngle(UP, m.r() * TAU));
  m.trail.copy(m.want).negate();
}

/** 触手の長さ（m）。形は buildCreature が userData.jelly に入れる（lifeMotion.js が m.form に写す） */
const tailOfJelly = (m) => (m.form?.tail ?? 0.7) * m.L * (1 - 0.5 * (m.reel ?? 0));

/** 触手の先がガラス・底に当たらない傾きに収める：体の軸の x・y・z の成分の上限 */
function fitRoom(m, box, d) {
  const tail = Math.max(1e-4, tailOfJelly(m));
  const R = m.L * 0.5;
  const lim = (half) => clamp((half * 2 - R) / tail, 0.15, 1);
  const [lx, ly, lz] = [lim(box.hx), lim((box.y1 - box.y0) / 2), lim(box.hz)];
  for (let i = 0; i < 4; i++) {
    d.normalize();
    d.set(clamp(d.x, -lx, lx), clamp(d.y, -ly, ly), clamp(d.z, -lz, lz));
  }
  return d.normalize();
}

/** ガラス・水面・底・泳ぐ層の端が近いとき、離れる側へ向ける */
function shyAway(m, box, d) {
  const near = m.L * 1.1;
  const edge = (p, lo, hi, n = Math.min(near, (hi - lo) * 0.4)) => smooth((lo + n - p) / n) - smooth((p - hi + n) / n); // 狭い水槽では、両側の範囲が重ならない幅に
  const h = box.y1 - box.y0;
  const lo = box.y0 + h * m.beh.layer[0] * 0.6;
  const hi = box.y0 + h * m.beh.layer[1];
  const cz = box.cz ?? 0;
  d.x += edge(m.x, box.cx - box.hx, box.cx + box.hx) * 1.6;
  const ey = edge(m.y, lo, Math.max(hi, lo + m.L * 0.2));
  d.y += ey * (ey > 0 ? 1.6 : 1.1); // 水面の下では、真下より横へそれる
  d.z += edge(m.z, cz - box.hz, cz + box.hz) * 1.6;
  return d;
}

export function jelly(m, ctx, dt, time) {
  const { box } = ctx;
  // 拍動：何拍か打ち、開ききってから休む
  m.beatT -= dt;
  if (m.beatT <= 0) {
    m.beating = !m.beating;
    m.beatT = m.beating ? span(m.r, [8, 24]) * m.slow : span(m.r, [3, 9]) * m.slow;
  }
  const q0 = m.pp % 1;
  const step = (dt * m.tempo) / m.Tp;
  if (m.beating || q0 + step < 0.97) m.pp += step;
  const q = m.pp % 1;
  const squeeze = q < SQUEEZE ? Math.sin((q / SQUEEZE) * Math.PI) : 0;

  // 舵：拍動のあいだに大きく傾き、休む間は流れに揺られるだけ
  m.wantT -= dt;
  if (m.wantT <= 0) pickHeading(m);
  _a.copy(UP).applyQuaternion(m.q);
  fitRoom(m, box, shyAway(m, box, _d.copy(m.want)));
  _w.crossVectors(_a, _d);
  if (_a.dot(_d) < -0.95) _w.set(_a.z, 0, -_a.x).addScalar(0.05); // 真後ろへは、どちらかへ倒れて回る
  _w.multiplyScalar((m.beating ? 0.28 + 0.75 * squeeze : 0.1) / m.slow);
  const ph = time * 0.31 + m.ph;
  _w.x += (0.09 * Math.sin(ph) + 0.05 * Math.sin(ph * 2.3 + 1)) / m.slow;
  _w.z += (0.09 * Math.cos(ph * 0.83 + 2) + 0.05 * Math.sin(ph * 1.9 + 4)) / m.slow;
  _w.addScaledVector(_a, (0.07 * m.side) / m.slow);
  m.spin.lerp(_w, 1 - Math.exp(-1.6 * dt));
  const w = m.spin.length();
  if (w > 1e-6) m.q.premultiply(_q.setFromAxisAngle(_v.copy(m.spin).divideScalar(w), w * dt)).normalize();
  _a.copy(UP).applyQuaternion(m.q);

  // 水に対する速さ vel：すぼめるときに傘の向く方へ押され、あとは抵抗で落ちる。水そのものの動き flow を足して進む
  const push = (1.1 + 4 * m.beh.cruise) * (m.L / m.slow);
  m.vel.addScaledVector(_a, push * squeeze * dt).multiplyScalar(Math.exp((-0.9 / m.slow) * dt));
  m.vel.y -= (SINK * m.L * dt) / m.slow;
  tankStream(ctx, m.x, m.y, m.z, time, _v);
  m.flow.lerp(_v, 1 - Math.exp(-1.2 * dt));
  m.x += (m.vel.x + m.flow.x) * dt;
  m.y += (m.vel.y + m.flow.y) * dt;
  m.z += (m.vel.z + m.flow.z) * dt;

  // 触手の先：体の後ろへ戻ろうとしながら、進む向きと逆へ流される。長いほど遅れる
  _d.copy(_a).negate().addScaledVector(m.vel, -1.6 / m.L);
  _d.y -= 0.15;
  m.trail.lerp(_d.normalize(), 1 - Math.exp((-1.5 / (1 + 0.5 * (m.form?.tail ?? 0.7)) / m.slow) * dt)).normalize();
  const off = Math.acos(clamp(-m.trail.dot(_a), -1, 1));
  if (off > TAIL_MAX) m.trail.lerp(_d.copy(_a).negate(), 1 - TAIL_MAX / off).normalize();

  Object.assign(m, { tail: 1, v: 0, yaw: 0, pitch: 0, roll: 0 });
}

/** 姿勢・触手の曲がり・拍動の位相をモデルへ渡す（lifeMotion.js の stepMotion から。描く位置は先に keepJelly で収める） */
export function dressJelly(fish, m, ctx, dt) {
  const tail = m.form?.tail ?? 0.7;
  _v.copy(m.trail).applyQuaternion(_q.copy(m.q).invert());
  const h = Math.hypot(_v.x, _v.z);
  const off = Math.atan2(h, -_v.y); // 先の向きと体の軸のあいだの角度。弓なりの弧では、先の接線の向きは2倍
  keepJelly(m, ctx.box, dt, off); // _v・_q は使わない
  fish.position.set(m.rx, m.ry, m.rz);
  fish.quaternion.copy(m.q);
  const k = h > 1e-5 ? (2 * off) / (tail * (1 - m.reel)) / h : 0;
  const u = fish.userData.uni.uPose.value;
  if (fish.userData.uni.uJelly) fish.userData.uni.uJelly.value.w = m.reel;
  m.wave = ease(m.wave ?? 1, m.beating ? 1 : 0.7, 0.8, dt);
  u.set(_v.x * k, m.wave, _v.z * k, 0);
}

/** 拍動の位相のずれ（uTime は止まらずに進み、拍動は m.pp に合わせる） */
export const beatShift = (m) => (((m.pp - m.clock * BEAT) % 1) + 1) % 1;
