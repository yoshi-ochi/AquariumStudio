import { FLEE } from './shoalData.js';

/** 捕食者1尾（[x, y, z, vx, vy, vz, 体長]）：よける幅 R と、気にする距離。幅は体の大きさから決め、小さな群れが丸ごと散らないよう、群れの半径でも抑える */
export function threat(s, a) {
  const [vx, vy, vz] = [a[3] ?? 0, a[4] ?? 0, a[5] ?? 0];
  const sp = Math.hypot(vx, vy, vz);
  const size = a[6] ? a[6] * 0.45 + sp * 0.06 : Math.max(0.6, s.L * 4);
  const R = Math.min(size, s.R * 0.45) + s.L * 2.5;
  const fast = sp > s.cruise * FLEE.slow;
  const far = Math.max(R + sp * FLEE.ahead, fast ? R * FLEE.behind + sp * FLEE.ttc : 0);
  return { x: a[0], y: a[1], z: a[2], vx, vy, vz, sp, vv: sp * sp + 1e-3, R, fast, far2: far * far };
}

const out = new Float64Array(4);

/**
 * 1匹の逃げる向き [x, y, z, 危なさ 0〜1]（同じ配列を使い回す）。me は個体差（0〜1）
 *   ・道の近く：少し先までの通り道でいちばん近づく点から、横へよける。間近では四方へ散る
 *   ・まだ間に合う所：捕食者の真反対から、後ろの側へ 30 度回した向きへ逃げる。左右の魚が別々の側へ逃げて通り道が開き、
 *     通り過ぎた捕食者の後ろへ回り込んで閉じる（噴水）
 */
export function flee(threats, x, y, z, me) {
  let [tx, ty, tz, danger] = [0, 0, 0, 0];
  for (const P of threats) {
    const a = x - P.x, b = y - P.y, c = z - P.z;
    const d2 = a * a + b * b + c * c;
    if (d2 > P.far2) continue;
    const along = a * P.vx + b * P.vy + c * P.vz;
    const q = Math.min(FLEE.ahead, Math.max(-0.15, along / P.vv));
    const [e, f, g] = [a - q * P.vx, b - q * P.vy, c - q * P.vz];
    const m = Math.sqrt(e * e + f * f + g * g) + 1e-6;
    if (m < P.R) {
      const k = 1 - m / P.R;
      if (k > danger) danger = k;
      const w = (FLEE.dodge * k) / m;
      tx += e * w;
      ty += f * w;
      tz += g * w;
    }
    if (!P.fast) continue;
    const d = Math.sqrt(d2) + 1e-6;
    const cos = along / (d * P.sp);
    // 前にいれば届くまでの時間、通り過ぎたあとは近さで決める。気づく早さには個体差がある
    const k = cos > 0.05 ? 1 - Math.max(0, d - P.R * 0.5) / (cos * P.sp * FLEE.ttc * (0.75 + 0.5 * me)) : 1 - d / (P.R * FLEE.behind);
    if (k <= 0) continue;
    // 捕食者の進む向き v と、捕食者から見た自分の向き r の作る面の中で、v から離れる側へ回す
    const [ux, uy, uz] = [a / d, b / d, c / d];
    const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    let [sx, sy, sz] = [0, 0, 0];
    if (sin > 0.12) [sx, sy, sz] = [(ux * cos - P.vx / P.sp) / sin, (uy * cos - P.vy / P.sp) / sin, (uz * cos - P.vz / P.sp) / sin];
    else {
      // ほぼ正面：左右のどちらかへ（個体ごと）
      const h = Math.hypot(P.vx, P.vz) || 1;
      const side = me < 0.5 ? 1 : -1;
      [sx, sz] = [(-P.vz / h) * side, (P.vx / h) * side];
    }
    const w = FLEE.away * k;
    const [ca, sa] = [Math.cos(FLEE.angle) * w, Math.sin(FLEE.angle) * w];
    tx += ux * ca + sx * sa;
    ty += uy * ca + sy * sa;
    tz += uz * ca + sz * sa;
    if (k * 0.8 > danger) danger = k * 0.8;
  }
  out[0] = tx;
  out[1] = ty;
  out[2] = tz;
  out[3] = danger;
  return out;
}
