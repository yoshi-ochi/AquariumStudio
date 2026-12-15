import { clamp, ease, wrap } from './lifeKit.js';

/**
 * 水の流れを ON にした水槽（tanks/tankFlow.js）で、うろつく・休む魚が流れに頭を向ける（渓流魚が上流を向いて定位するように）。
 * 行動の計算（位置・向き）は変えず、描く向きだけを上流へ寄せる。止まっている・ゆっくりの時ほど強く、
 * 速く泳いでいる時は少しだけ。対象は体形を持つ魚（当たり判定 m.body がある）。渓流魚の定位は lifeStation.js（lifeFlow.js）。
 */
const MODES = new Set(['wander', 'rest']);

export function faceFlow(fish, m, flow, dt) {
  if (!m.body || m.partner || !MODES.has(m.mode) || !m.visible) return;
  const up = (flow.dir * Math.PI) / 180 + Math.PI; // 上流を向く向き（yaw）
  const slow = 1 - clamp(m.v / Math.max(1e-4, m.cs * 1.2), 0, 1);
  const want = flow.strength * (0.15 + 0.8 * slow ** 1.5);
  m.flowW = ease(m.flowW ?? 0, want, 2, dt);
  fish.rotation.y = m.ryaw + wrap(up - m.ryaw) * m.flowW;
}
