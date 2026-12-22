import { TAU, clamp, wrap, ease } from './lifeKit.js';
import { TURN } from './turnData.js';
import { PANIC } from './flockData.js';

/**
 * 魚の旋回の見た目（体形を持つ魚。数値と出典は turnData.js）。行動ごとの動き（lifeMotion.js の mode）が決めた向きに、
 * 描画の向きと体の曲がりを追いつかせる（硬骨魚は水平の旋回でほとんど傾かないので、傾きは付けない）。
 *   向き     角速度をなめらかに立ち上げて止める（一定の速さで急に回り始めない）。上限は体の大きさで決まる
 *   曲がり   頭が先に向きを変え、体は道の曲がりに沿って C 字に曲がる（尾が旋回の内側に残る。シェーダーの uBend）
 * 周回の道（lifeCruise.js）は、急な曲がり角で向きを変える速さが上限を超えないよう、手前で減速し、抜けてから加速する
 */

/** この個体の、ふだんの旋回の角速度の上限（ラジアン/秒）。小さい魚ほど速く回れる */
export const turnRate = (m) => clamp(m.turn * TURN.rate, TURN.rateMin, TURN.rateMax);

/** 描画の向き m.ryaw を want へ追いつかせ、体の曲がり m.bend を決める。sp は描画の速さ（m/秒）、cap は角速度の上限（lifeKeel.js の曲がれる半径） */
export function turnBody(m, want, sp, dt, cap = Infinity) {
  const W = Math.min(cap, turnRate(m) * (1 + PANIC.turn * (m.panic ?? 0))); // 驚いているあいだは速く向きを変える（lifePanic.js）
  // 目標の向きが続けて回っているぶんは先回りし（遅れて外を向かない）、急に変わったぶんはなめらかに追う
  const step = wrap(want - (m.wantYaw ?? want));
  m.wantYaw = want;
  const ff = Math.abs(step) < W * dt * 1.5 ? step / dt : 0;
  const des = clamp(ff + wrap(want - m.ryaw) * TURN.pull, -W, W);
  m.wy = (m.wy ?? 0) + (des - (m.wy ?? 0)) * (1 - Math.exp(-dt / TURN.lag));
  m.ryaw += m.wy * dt;
  // 道の曲がり（角速度÷速さ）を体長あたりに直したぶんだけ体を曲げる。遅いほど小回りで、強く曲がる
  const k = (-m.wy * m.L) / Math.max(sp, m.cs * TURN.slow, 1e-4);
  m.bend = ease(m.bend ?? 0, clamp(k * TURN.bend, -TURN.bendMax, TURN.bendMax), TURN.bendRate, dt);
}

/** 泳ぐ向きが先に決まっているとき（保護区の狩り。lifeBout.js）：体を進む向き H.yaw に合わせ、角速度 H.wy ぶんだけ曲げる（横滑りさせない） */
export function swimBody(m, H, dt) {
  Object.assign(m, { ryaw: H.yaw, wantYaw: H.yaw, wy: H.wy, rpitch: H.pitch, tail: H.tail });
  const k = (-H.wy * m.L) / Math.max(H.sp, m.cs * TURN.slow, 1e-4);
  m.bend = ease(m.bend ?? 0, clamp(k * TURN.bend, -TURN.bendMax, TURN.bendMax), TURN.bendRate, dt);
}

/** 跳躍（lifeLeap.js）が決めた上下の弓なり m.archT と尾の振り幅の倍率 m.kick に、描画の値（シェーダーの uArch・uKick）を追いつかせる */
export function flexBody(m, dt) {
  m.arch = ease(m.arch ?? 0, m.archT ?? 0, TURN.archRate, dt);
  m.kickR = ease(m.kickR ?? 1, m.kick, TURN.kickRate, dt);
}

const N = 160; // 曲がりの表の点の数（道の2周ぶん。z の揺れが2周で1巡する）
const H = (TAU * 2) / N;
const Q0 = { x: 0, y: 0, z: 0 };
const Q1 = { x: 0, y: 0, z: 0 };

/** 道 at(角度, 出力) の曲がりの表（道の角度1あたりの向きの変化）。道の形が変わったときだけ作り直す */
export function turnTable(at) {
  const T = new Float32Array(N);
  let a0 = 0;
  at(-2 * H, Q0);
  for (let i = -1; i < N; i++) {
    at(i * H, Q1);
    const a = Math.atan2(-(Q1.z - Q0.z), Q1.x - Q0.x);
    if (i >= 0) T[i] = Math.abs(wrap(a - a0)) / H;
    a0 = a;
    Q0.x = Q1.x;
    Q0.z = Q1.z;
  }
  return T;
}

/**
 * 周回の道の曲がり角での減速（速さの倍率）。P.turns は曲がりの表、w は減速しないときの道の角度の速さ、
 * ext は群れが道に沿って前後に広がる幅（道の角度）。群れのいる範囲と少し先で、向きを変える速さ w×曲がり が
 * 上限を超える所では減速する（手前で早めに落とし、抜けたらゆっくり戻す。直線ではもとの速さ）
 */
export function pathSlow(P, m, w, ext, dt) {
  const i0 = Math.round(P.phi / H);
  const back = Math.ceil(ext / H) + 1;
  const fore = back + Math.ceil(TURN.lead / H);
  let t = 0;
  for (let i = -back; i <= fore; i++) t = Math.max(t, P.turns[(((i0 + i * P.dir) % N) + N) % N]);
  const lim = clamp((turnRate(m) * TURN.path) / Math.max(w * t, 1e-6), TURN.pathMin, 1);
  P.q = ease(P.q ?? 1, lim, lim < (P.q ?? 1) ? TURN.brake : TURN.accel, dt);
  return P.q;
}
