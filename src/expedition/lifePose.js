import * as THREE from 'three';
import { ease } from './lifeKit.js';
import { showSnack } from './lifeSnack.js';

/**
 * 半陸生の生き物の姿勢をモデルに反映する（lifeMotion.js の stepMotion から）。
 * 立った姿で作ってあるモデル（ペンギン）は、m.stand（1 立つ 〜 0 腹ばい）に合わせて、頭の先（+Y）が進む向き（+X）を向くよう前へ倒す。
 * 立つときの位置は足の裏、泳ぐときの位置は体の中心。体の傾き（m.roll）は、倒したあとも進む向きの軸のまわりに効く。
 */
const MID = 0.46; // 体の中心の高さ（体長の倍数）
const _z = new THREE.Vector3(0, 0, 1);
const _y = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _v = new THREE.Vector3();

export function applyPose(fish, m) {
  const u = fish.userData.uni;
  if (m.pose) u.uPose.value.set(m.pose.a, m.pose.b, m.pose.amp, m.pose.ph);
  if (m.snack !== undefined) showSnack(fish, m); // ラッコの貝と石
  if (m.feet && u.uFeet) u.uFeet.value.forEach((v, i) => v.fromArray(m.feet, i * 3)); // 四つ足の足のずれ（lifeStep.js）
  if (m.sag) fish.position.y -= m.sag * m.L; // 四つ足が腹ばいになる（足は床に残す。lifeBear.js）
  if (m.arch0 !== undefined) (u.uArch.value = m.arch0), (u.uKick.value = m.still ? 0.12 : 1);
  if (typeof m.spin === 'number') fish.quaternion.multiply(_q.setFromAxisAngle(_y, m.spin)); // ガラスの面の中での向き（lifeHerpWall.js）。ラッコの m.spin は毛づくろいの回転の予定（lifeRaft.js）で、数ではない
  if (m.stand === undefined || m.stand >= 1) return;
  const lie = 1 - m.stand;
  _q.setFromAxisAngle(_z, (-Math.PI / 2) * lie);
  _v.set(0, MID * m.L * lie, 0).applyQuaternion(_q).applyQuaternion(fish.quaternion);
  fish.quaternion.multiply(_q);
  fish.position.sub(_v);
}

/** 着底して休むあいだ尾を丸め込む魚（behaviorData.js の curl）。底に着いてからゆっくり丸め、泳ぎ出すときはすぐほどく */
export function curlTail(fish, m, dt) {
  const on = m.st === 'rest' && m.v < m.cs * 0.3;
  m.curl = m.curl === undefined ? +on : ease(m.curl, +on, on ? 1.2 : 4, dt);
  fish.userData.uni.uPose.value.x = m.curl > 0.995 ? 1 : m.curl < 0.005 ? 0 : m.curl;
}
