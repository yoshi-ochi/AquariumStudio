import { TAU, clamp, ease, smooth, wrap } from './lifeKit.js';

/**
 * 四つ足の歩き方（ホッキョクグマ。lifeWade.js から）。足は床の1点に置いたまま体だけが動き、離れすぎる前に1本ずつ持ち上げて次の場所へ置く。
 * まっすぐ歩くときも、その場で向きを変えるときも同じ決まりで動くので、足の裏は滑らない：
 *   順番   左後ろ → 左前 → 右後ろ → 右前（ゆっくり歩くときの順。いつも2〜3本が床に着いている）
 *   置き場  次に浮くまでのまん中で、ちょうど肩・腰の真下に来る所。旋回では前足が曲がる側へ、後ろ足がその反対へ踏み替わる
 * 足のずれは m.feet（足ごとに 前・上・右。体長の倍数）に入れ、シェーダー（creatureBuilder.js の uFeet）が脚を付け根から動かす
 */
export const LEGS = [
  { x: 0.13, z: -0.108, at: 0.25 }, // 左前
  { x: 0.13, z: 0.108, at: 0.75 }, // 右前
  { x: -0.31, z: -0.107, at: 0 }, // 左後ろ
  { x: -0.31, z: 0.107, at: 0.5 }, // 右後ろ
];
const SWING = 0.27; // 1周のうち、足が浮いている割合
const STRIDE = 0.46; // 1周で進む距離（体長の倍数）
const ARC = 0.62; // その場で回るとき、1周で変わる向き（ラジアン）
const RATE = [0.45, 1.5]; // 1秒あたりの周の数（下限・上限）
const LIFT = 0.075; // 足を上げる高さ（体長の倍数）
const REACH = 0.23; // 足を置いたままにできる、付け根からのずれの上限（体長の倍数）
const SETTLE = 0.035; // 立ち止まるとき、これよりずれた足だけ置き直す（体長の倍数）

/** 体の位置 m.x, m.z・向き m.yaw が決まったあとに呼ぶ。swim は足の着かない深さで泳いでいるか */
export function stepFeet(m, dt, swim) {
  const { L } = m;
  if (!m.legs) Object.assign(m, { legs: LEGS.map(() => ({ x: 0, z: 0, on: false })), feet: new Float32Array(12), gait: m.r(), gx0: m.x, gz0: m.z, gyaw: m.yaw, gvx: 0, gvz: 0, gw: 0 });
  m.gvx = ease(m.gvx, (m.x - m.gx0) / dt, 8, dt);
  m.gvz = ease(m.gvz, (m.z - m.gz0) / dt, 8, dt);
  m.gw = ease(m.gw, wrap(m.yaw - m.gyaw) / dt, 8, dt);
  Object.assign(m, { gx0: m.x, gz0: m.z, gyaw: m.yaw });
  const v = Math.hypot(m.gvx, m.gvz);
  const c = Math.cos(m.yaw);
  const s = Math.sin(m.yaw);
  if (swim) return paddle(m, dt);
  // 立っていて足がそろっていれば、踏み替えない
  let off = 0;
  for (const [i, g] of LEGS.entries()) {
    const f = m.legs[i];
    if (!f.on) Object.assign(f, { on: true, up: false, x: m.x + (g.x * c + g.z * s) * L, z: m.z + (-g.x * s + g.z * c) * L });
    f.err = Math.hypot(f.x - m.x - (g.x * c + g.z * s) * L, f.z - m.z - (-g.x * s + g.z * c) * L) / L;
    off = Math.max(off, f.up ? 1 : f.err);
  }
  const walk = v > L * 0.015 || Math.abs(m.gw) > 0.04;
  const hz = clamp(Math.max(v / (STRIDE * L), Math.abs(m.gw) / ARC, off > REACH * 0.85 ? RATE[1] : 0), ...RATE);
  if (walk || off > SETTLE) m.gait = (m.gait + hz * dt) % 1;
  for (const [i, g] of LEGS.entries()) {
    const f = m.legs[i];
    const p = (m.gait - g.at + 1) % 1;
    let up = 0;
    if (p < SWING && (f.up || walk || f.err > SETTLE)) {
      if (!f.up) Object.assign(f, { up: true, x0: f.x, z0: f.z });
      const q = p / SWING;
      const t = ((1 - q) * SWING + (1 - SWING) / 2) / hz; // 次に着いている時間のまん中まで
      const yaw = m.yaw + clamp(m.gw * t, -0.45, 0.45);
      const [cc, ss] = [Math.cos(yaw), Math.sin(yaw)];
      const lead = Math.min(t, (REACH * L * 0.8) / Math.max(v, 1e-6));
      const tx = m.x + m.gvx * lead + (g.x * cc + g.z * ss) * L;
      const tz = m.z + m.gvz * lead + (-g.x * ss + g.z * cc) * L;
      const k = smooth(q);
      f.x = f.x0 + (tx - f.x0) * k;
      f.z = f.z0 + (tz - f.z0) * k;
      up = LIFT * Math.sin(Math.PI * q);
    } else f.up = false;
    // 体から見た足のずれ。押されて離れすぎた足だけは引き寄せる
    let dx = f.x - m.x - (g.x * c + g.z * s) * L;
    let dz = f.z - m.z - (-g.x * s + g.z * c) * L;
    const d = Math.hypot(dx, dz);
    if (d > REACH * L) {
      const k = (REACH * L) / d;
      f.x -= dx * (1 - k);
      f.z -= dz * (1 - k);
      (dx *= k), (dz *= k);
    }
    m.feet[i * 3] = (dx * c - dz * s) / L;
    m.feet[i * 3 + 1] = up;
    m.feet[i * 3 + 2] = (dx * s + dz * c) / L;
  }
}

/** 泳ぐ：大きな前足で交互に水をかく。後ろ足は伸ばして、向きを変えるときだけ動かす */
function paddle(m, dt) {
  m.gait = (m.gait + (0.45 + 0.35 * clamp(Math.hypot(m.gvx, m.gvz) / (m.L * 0.24), 0, 1)) * dt) % 1;
  for (let i = 0; i < 4; i++) {
    m.legs[i].on = false; // 次に足が着いたら、その場に置き直す
    const a = (m.gait - LEGS[i].at) * TAU;
    const k = i < 2 ? 1 : 0.3;
    const to = [Math.cos(a) * 0.13 * k - (i < 2 ? 0 : 0.08), (0.05 + 0.07 * Math.max(0, Math.sin(a))) * k, 0];
    for (let j = 0; j < 3; j++) m.feet[i * 3 + j] = ease(m.feet[i * 3 + j], to[j], 7, dt);
  }
}
