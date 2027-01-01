import { TAU, clamp } from './lifeKit.js';

/**
 * 漂う生き物（クラゲ。lifeJelly.js）を運ぶ、水槽の中の水の動き。クラゲ水槽（クライゼル）のような、壁に沿って回るゆるい流れ：
 *   縦の渦   上の層は下流へ、下の層は上流へ。両端で沈み、湧き上がる
 *   横の渦   上から見て回る弱い流れ。向きは1〜2分でゆっくり入れ替わる
 *   ゆらぎ   場所と時刻で変わる小さな乱れ
 * どれもガラス・水面・底では壁に向かう成分が 0 になる。向きは水槽ごと（ctx.current）か、水槽の見た目の「水の流れ」（ctx.flowYaw）に合わせる。
 * 結果は out（m/秒）に入れる
 */
export function tankStream(ctx, x, y, z, time, out) {
  const { box } = ctx;
  const cur = ctx.current ?? 0;
  const hy = Math.max(0.01, (box.y1 - box.y0) / 2);
  const u = clamp((x - box.cx) / box.hx, -1, 1);
  const v = clamp((y - box.y0) / hy - 1, -1, 1);
  const w = clamp((z - (box.cz ?? 0)) / box.hz, -1, 1);
  const S = clamp(0.13 * Math.min(box.hx, box.hz, hy), 0.012, 0.08) * (ctx.flowYaw != null ? 1.5 : 1);

  // 下流の向き。決まっていなければ長い辺に沿う
  const up = ctx.flowYaw ?? (box.hx >= box.hz ? (Math.cos(cur) >= 0 ? 0 : TAU / 2) : ((Math.sin(cur) >= 0 ? 1 : -1) * TAU) / 4);
  const ex = -Math.cos(up);
  const ez = Math.sin(up);
  const he = Math.abs(ex) * box.hx + Math.abs(ez) * box.hz;
  const p = clamp(((x - box.cx) * ex + (z - (box.cz ?? 0)) * ez) / he, -1, 1);
  const along = S * v * (1 - p * p);
  const rise = -S * p * (1 - v * v) * Math.min(1, hy / he + 0.25);

  const turn = 0.6 * S * Math.sin(time * 0.045 + cur);
  const [fu, fv, fw] = [1 - u * u, 1 - v * v, 1 - w * w];
  const n = 0.45 * S;
  out.x = along * ex * (Math.abs(ez) > 0.3 ? fu : 1) + turn * w * fu + n * fu * (Math.sin(3.1 * w + 2.3 * v + time * 0.23 + cur) + 0.6 * Math.sin(5.3 * v - time * 0.37));
  out.z = along * ez * (Math.abs(ex) > 0.3 ? fw : 1) - turn * u * fw * Math.min(1, box.hz / box.hx) + n * fw * (Math.sin(2.7 * u - 1.9 * v + time * 0.19) + 0.6 * Math.sin(4.9 * u + time * 0.41 + cur));
  out.y = rise + n * fv * (Math.sin(2.9 * u + 2.1 * w - time * 0.21) + 0.6 * Math.sin(5.1 * w + time * 0.33 + cur));
  return out;
}
