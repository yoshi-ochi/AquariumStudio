import { TAU, wrap } from './lifeKit.js';

/**
 * 水槽の水の流れ。保存するデータは増やさず、水槽ごとに決まっている向き（ctx.current。チンアナゴ・クマノミが頭を向ける向き）と
 * 水槽の形から、その場所で「上流へ頭を向ける向き（yaw）」を決める。渓流魚の定位（lifeStation.js）が使う。
 *   四角・自由形 … 長い辺に沿って流れる（渓流水槽は端から端へ水を流す）。どちら向きかは ctx.current に近い方
 *   円柱         … 壁に沿って回る流れ。回る向きは ctx.current で決まり、中心ではまっすぐな流れに近づく
 * 向きの決まりは lifeKit.js と同じ：前 = (cos yaw, -sin yaw)
 */
export function flowYaw(ctx, x, z) {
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
