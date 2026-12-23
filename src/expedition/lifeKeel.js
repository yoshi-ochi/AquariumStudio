import { clamp, ease, smooth, wrap } from './lifeKit.js';
import { turnBody } from './lifeTurn.js';
import { PANIC } from './flockData.js';

/**
 * 横滑りさせない泳ぎ（lifeSocial.js の social から）。周回・うろつく・並走する生き物に使う。
 * 行動が決めた位置（道・よけるずれ・狩りと逃避のずれを足したもの）は「目標」で、体はそこへ泳いで追いつく：
 *   向き   目標の速さ＋遅れを取り戻すぶんの向きへ、曲がれる半径の範囲で回る（大きな生き物ほど大回り。その場では回れない）
 *   位置   体の向いている方へだけ進む。横へは、胸びれで寄れるわずかな速さだけ
 * 目標が急に横へ飛んでも、体は弧を描いて向き直る。跳躍・宙返りのあいだは目標の位置をそのまま使い、ずれは少しずつ 0 にする
 */
export const KEEL = {
  gain: [2.6, 0.55], // 遅れを取り戻す強さ（1/秒）。小さい生き物・大きい生き物
  side: [0.1, 0.012], // 横へ寄れる速さ（体長/秒）
  radius: [0.08, 0.36], // 曲がれる最小の半径（体長の倍数）
  spin: [4, 0.02], // 止まったまま向きを変えられる速さ（ラジアン/秒）
  accel: [9, 1.4], // 速さの立ち上がり（1/秒）
  wall: 0.3, // ガラスまでこれより近づいたら、面に沿って曲がり始める（体長の倍数）
  leash: 2.5, // うろつく魚：行動の位置を体の方へ引き戻す強さ（1/秒）。体が遅れて岩の角を横切らないように
  over: 1.7, // 追いつくときの速さの上限（行動の速さに対する倍率）
  size: [0.25, 1.5], // 「小さい」「大きい」とみなす、水槽での体長（m）
};
const mix = (p, k) => p[0] + (p[1] - p[0]) * k;

/** 横滑りさせない生き物か（着底・流れへの定位・触手や傘で動くものは除く） */
export const keeled = (m) => !!m.partner || m.mode === 'cruise' || (m.mode === 'wander' && !!m.body);

/** ガラスが近いとき、外へ向かうぶんを減らして、面に沿う向きへ早めに曲げる（ガラスに当たってから横へ押されないように） */
function offGlass(m, dx, dz) {
  const f = m.fit;
  const ux = Math.abs(Math.cos(m.ryaw));
  const uz = Math.abs(Math.sin(m.ryaw));
  const half = (f.fore + f.aft) / 2;
  const near = Math.max(m.L * KEEL.wall, 1e-6);
  const px = m.rx - f.cx;
  const pz = m.rz - (f.cz ?? 0);
  const rx = f.gx - half * ux - f.wide * uz - Math.abs(px);
  const rz = f.gz - half * uz - f.wide * ux - Math.abs(pz);
  if (dx * px > 0 && rx < near) dx *= smooth(rx / near);
  if (dz * pz > 0 && rz < near) dz *= smooth(rz / near);
  return [dx, dz];
}

/** 目標 r（x, z）と、ずれが無いときの向き want から、描画の位置 m.rx, m.rz と向き m.ryaw を1コマ進める */
export function keel(m, r, want, dt) {
  // 水槽に入れた最初のコマは、行動の位置と向きから始める
  if (m.keel === undefined) Object.assign(m, { rx: r.x, rz: r.z, px: r.x, pz: r.z, ryaw: want, wantYaw: want });
  const K = (m.keel ??= { x: r.x, z: r.z, ux: Math.cos(want) * (m.v ?? 0), uz: -Math.sin(want) * (m.v ?? 0), v: m.v ?? 0, k: smooth((m.L - KEEL.size[0]) / (KEEL.size[1] - KEEL.size[0])) });
  const vx = (r.x - K.x) / dt;
  const vz = (r.z - K.z) / dt;
  const lagX = K.x - m.rx;
  const lagZ = K.z - m.rz;
  K.x = r.x;
  K.z = r.z;
  const ev = m.partner?.ev ?? m.ev;
  if (m.air || m.partner?.air || ev?.type === 'leap' || ev?.type === 'loop' || ev?.type === 'glide') {
    const d = Math.exp(-1.6 * dt);
    m.rx = r.x - lagX * d;
    m.rz = r.z - lagZ * d;
    (K.ux = vx), (K.uz = vz), (K.v = Math.hypot(vx, vz));
    return turnBody(m, want, K.v, dt);
  }
  const p = m.panic ?? 0;
  // 目標の速さ（1コマだけの飛びはならす）＋遅れを取り戻す速さ
  const jump = Math.hypot(vx, vz) > m.L * 25 ? 0 : 1;
  const rate = mix([14, 4], K.k) * (1 + p);
  K.ux = ease(K.ux, vx * jump, rate, dt);
  K.uz = ease(K.uz, vz * jump, rate, dt);
  const g = mix(KEEL.gain, K.k) * (1 + p);
  let dx = K.ux + lagX * g;
  let dz = K.uz + lagZ * g;
  const ov = Math.hypot(m.ovx, m.ovz);
  const top = (Math.max(m.v ?? 0, m.cs * 0.5) + ov) * KEEL.over;
  let sp = Math.hypot(dx, dz);
  if (sp > top) (dx *= top / sp), (dz *= top / sp), (sp = top);
  if (m.fit?.gx !== undefined) [dx, dz] = offGlass(m, dx, dz);
  // ほとんど動かないときは、行動の向きのまま
  const go = smooth((sp - m.cs * 0.12) / (m.cs * 0.25));
  const aim = go > 0 ? want + wrap(Math.atan2(-dz, dx) - want) * go : want;
  const err = wrap(aim - m.ryaw);
  const turn = Math.max(K.v, m.cs * 0.3) / (mix(KEEL.radius, K.k) * m.L) + mix(KEEL.spin, K.k);
  turnBody(m, aim, K.v, dt, turn * (1 + PANIC.turn * p));
  // 進む向きと体の向きがずれているあいだは減速し、曲がりきってから速さを戻す（大きな生き物は止まらず弧を描く）
  const slow = mix([0.12, 0.45], K.k);
  K.v = ease(K.v, sp * Math.max(slow, Math.cos(err)), mix(KEEL.accel, K.k) * (1 + p), dt);
  const fx = Math.cos(m.ryaw);
  const fz = -Math.sin(m.ryaw);
  const lim = m.L * mix(KEEL.side, K.k);
  const s = clamp(dz * fx - dx * fz, -lim, lim);
  m.rx += (fx * K.v - fz * s) * dt;
  m.rz += (fz * K.v + fx * s) * dt;
  if (m.mode !== 'wander' || m.partner) return;
  const q = 1 - Math.exp(-KEEL.leash * dt);
  const bx = (m.rx - r.x) * q;
  const bz = (m.rz - r.z) * q;
  (m.x += bx), (m.z += bz), (K.x += bx), (K.z += bz);
}

/** 体を (dx, dz) だけずらす（ほかの生き物に押された。lifeContact.js）。うろつく魚は行動の位置もずらす */
export function shove(m, dx, dz) {
  m.rx += dx;
  m.rz += dz;
  if (m.keel && m.mode === 'cruise') return;
  m.x += dx;
  m.z += dz;
  if (m.keel) (m.keel.x += dx), (m.keel.z += dz);
}
