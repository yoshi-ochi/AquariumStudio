/**
 * 光から生まれて泳ぎ出す生き物1匹（Day 2 以降のリールで使う）。
 * 生まれた場所で体の横をカメラへ向けて少し漂い、そのあと path(t) の道へ移って進む向きに泳ぐ。
 */
import * as THREE from 'three';
import { createBirth } from './reelBirth.js';
import { smooth, back } from './reelStage.js';

/**
 * @param {object} stage createStage の戻り値
 * @param {object} o
 * @param {string} o.id 生き物の id
 * @param {number} o.sc 大きさの倍率
 * @param {number} o.born 光が集まり始める秒
 * @param {number} [o.birth] 光が集まり始めてから姿が出来上がるまでの秒
 * @param {THREE.Vector3} o.at 生まれる場所
 * @param {(t: number) => THREE.Vector3} o.path 泳ぐ道
 * @param {number} o.face 漂う間に体の横を向けるカメラの向き
 * @param {number} [o.join] 姿が出来てから道に乗りきるまでの秒
 * @param {number} [o.n] 光の粒の数 @param {number} [o.spread] 光の散らばる半径 @param {number} [o.seed]
 * @param {number} [o.sway] 漂う幅 @param {number} [o.size] 光の粒の大きさ
 * @param {number} [o.roll] 体を傾ける角度（平たいエイの背中をカメラへ見せる）
 * @param {(t: number) => number} [o.pitch] 頭を上げ下げする角度を足す（立ち泳ぎ・逆立ち）
 * @param {(t: number) => number} [o.turn] 体の向きを道の向きから決めず、face からの角度で決める（その場で漂う種）
 */
export function createActor(stage, { id, sc, born, birth = 2.3, at, path, face, join = 2.2, n = 200, spread = 0.7, seed = 7, sway = 0.05, size = 0.05, roll = 0, pitch = null, turn: turnAt = null }) {
  const o = stage.addCreature(id);
  const fx = createBirth({ n, spread, seed, at, size });
  stage.scene.add(fx.group);
  const done = born + birth;
  const pos = (t) => {
    const A = at.clone().add(new THREE.Vector3(sway * Math.sin(1.4 * t + seed), 0.4 * sway * Math.sin(2.1 * t + seed), 0));
    const u = smooth(done + 0.3, done + 0.3 + join, t);
    return u <= 0 ? A : A.lerp(path(t), u);
  };
  function update(t) {
    const u = (t - born) / birth; // 0 光が集まり始める → 1 姿が出来上がる
    fx.update(u, t);
    const k = smooth(0.78, 1.05, u);
    o.visible = k > 0;
    if (!o.visible) return;
    const p = pos(t);
    const d = pos(t + 0.03).sub(p);
    o.position.copy(p);
    o.scale.setScalar(sc * Math.max(0.001, back(k)));
    const go = smooth(done + 0.3, done + 0.9, t);
    const head = Math.atan2(-d.z, d.x);
    const turn = turnAt ? turnAt(t) : Math.atan2(Math.sin(head - face), Math.cos(head - face));
    // 傾きは進む向きで左右を入れ替える（いつも背中がカメラ側を向く）
    o.rotation.set(roll * Math.cos(turn * go), face + turn * go, (turnAt ? 0 : go * Math.max(-0.7, Math.min(0.7, Math.atan2(d.y, Math.hypot(d.x, d.z))))) + (pitch ? pitch(t) : 0));
    o.userData.uni.uTime.value = t + seed;
  }
  return { o, born, done, at, pos, update };
}
