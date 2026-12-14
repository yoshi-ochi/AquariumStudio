import { TAU, wrap, clamp, ease, turnTo } from './lifeKit.js';

/**
 * 水槽の水の流れ。保存するデータは増やさず、水槽ごとに決まっている向き（ctx.current。チンアナゴ・クマノミが頭を向ける向き）と
 * 水槽の形から、その場所で「上流へ頭を向ける向き（yaw）」を決める。渓流魚の定位（lifeStation.js）が使う。
 *   四角・自由形 … 長い辺に沿って流れる（渓流水槽は端から端へ水を流す）。どちら向きかは ctx.current に近い方
 *   円柱         … 壁に沿って回る流れ。回る向きは ctx.current で決まり、中心ではまっすぐな流れに近づく
 * 水槽の見た目で「水の流れ」を ON にした水槽（tanks/tankFlow.js）は、その向きの上流（ctx.flowYaw。tankLife.js が入れる）にそろえる。
 * 向きの決まりは lifeKit.js と同じ：前 = (cos yaw, -sin yaw)
 */
export function flowYaw(ctx, x, z) {
  if (ctx.flowYaw != null) return ctx.flowYaw;
  const { box } = ctx;
  const cur = ctx.current ?? 0;
  if (box.round) {
    const dx = x - box.cx;
    const r = Math.hypot(dx, z);
    const R = Math.max(0.01, Math.min(box.hx, box.hz));
    const dir = Math.sin(cur * 3) >= 0 ? 1 : -1;
    // 接線の向き（上から見て dir=1 が反時計回り）
    const tan = Math.atan2(-dx * dir, -z * dir);
    const w = Math.min(1, r / (R * 0.35));
    return cur + wrap(tan - cur) * w;
  }
  if (box.hx >= box.hz) return Math.cos(cur) >= 0 ? 0 : Math.PI;
  return Math.sin(cur) >= 0 ? TAU / 4 : -TAU / 4;
}

/**
 * 流れの中を動く（渓流魚）。地面に対する動き g（m/秒）を決めると、水に対して泳ぐ向きは w = g ＋ 流れの速さ U × 上流の向き。
 * 頭は w の向き：横へは頭を上流に向けたまま体を少し振って流れに乗り、下流へは泳ぎをゆるめて流されて下がる。
 * 下流への速さが U を超えるときだけ下流へ向き直る。尾びれの速さは水に対する速さ |w| で決まる。
 * m.gx・gy・gz は地面に対する今の速さ（なめらかに変える。rate が加減速の速さ）
 */
export function drift(m, ctx, dt, gx, gy, gz, U, rate = 5) {
  const yaw = flowYaw(ctx, m.x, m.z);
  const ux = Math.cos(yaw);
  const uz = -Math.sin(yaw);
  const a = 1 - Math.exp(-dt * rate);
  m.gx += (gx - m.gx) * a;
  m.gy += (gy - m.gy) * a;
  m.gz += (gz - m.gz) * a;
  m.x += m.gx * dt;
  m.y += m.gy * dt;
  m.z += m.gz * dt;
  const wx = m.gx + ux * U;
  const wz = m.gz + uz * U;
  const wh = Math.hypot(wx, wz);
  // 岩をよけて舵を切っているあいだ（lifeAvoid.js）は、向きをそちらに任せる
  if (wh > U * 0.15 && !(m.dodgeT > 0)) m.yaw = turnTo(m.yaw, Math.atan2(-wz, wx), m.turn * 3 * dt);
  m.pitch = ease(m.pitch, clamp(Math.atan2(m.gy, Math.max(wh, U * 0.5, 1e-4)), -0.45, 0.45), 5, dt);
  m.v = Math.hypot(m.gx, m.gz);
  m.tail = clamp((Math.hypot(wh, m.gy) / m.cs) ** 0.8, 0.15, 3);
}

/**
 * 流れの中を目標へ動く。speed は地面に対する速さ（m/秒。近づくと落とす）、down は下流へ動く速さの上限
 * （U より小さければ、頭を上流に向けたまま流されて下がる）。着いたら true
 */
export function ferry(m, ctx, dt, tx, ty, tz, speed, U, down = U * 0.8) {
  const dx = tx - m.x;
  const dy = ty - m.y;
  const dz = tz - m.z;
  const near = Math.hypot(dx, dy, dz) || 1e-9;
  const s = (speed * clamp(near / (m.L * 0.8), 0.2, 1)) / near;
  let gx = dx * s;
  let gz = dz * s;
  const yaw = flowYaw(ctx, m.x, m.z);
  const ux = Math.cos(yaw);
  const uz = -Math.sin(yaw);
  const along = gx * ux + gz * uz;
  if (along < -down) (gx += ux * (-down - along)), (gz += uz * (-down - along));
  m.aimX = tx;
  m.aimZ = tz;
  m.aimT = ctx.last;
  drift(m, ctx, dt, gx, dy * s, gz, U);
  return near < Math.max(m.L * 0.3, 0.004);
}
