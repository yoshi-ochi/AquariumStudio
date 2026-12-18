import { FLOCK, PANIC } from './flockData.js';

/**
 * 驚きの波（群れの中を伝わるパニック）。lifeFlock.js の stepFlock から呼ぶ。数値は flockData.js の PANIC。
 * 1秒に PANIC.hz 回、群れの座標の格子に「そのセルにいる魚の驚きの最大値」を入れ、1匹ずつの驚きを
 *   自分の危険度（lifeEvade.js が見た捕食者）・自分の前の値 × keep・隣り合う27セルの最大値 × spread
 * の最大にする。驚きは1回に1セルずつ隣へ広がり、伝わるたびに弱まって消える（捕食者に近い所から群れの外へ波が走る）。
 * 回数を決めて進めるので、波の速さはコマ数によらない。驚いている魚がいない群れでは何もしない（計算量は個体数に比例）
 */
const GA = 16;
const GU = 8;
const GB = 16;
const grid = new Float32Array(GA * GU * GB);
const cellOf = (v, c, n) => ((Math.floor(v / c) % n) + n) % n;

export function stepPanic(F, dt, cell) {
  const h = 1 / PANIC.hz;
  F.pt = (F.pt ?? 0) + dt;
  if (F.pt < h) return;
  let n = Math.min(3, Math.floor(F.pt / h));
  F.pt = Math.min(F.pt - n * h, h);
  const { list } = F;
  let hot = false;
  for (let i = 0; i < list.length && !hot; i++) hot = list[i].panic > 0 || list[i].danger > 0;
  if (!hot) return;
  const ca = cell * FLOCK.repLong;
  const cu = cell * FLOCK.repFlat;
  for (; n > 0; n--) {
    grid.fill(0);
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      const k = m.fk;
      k.ia = cellOf(k.a, ca, GA);
      k.iu = cellOf(k.u, cu, GU);
      k.ib = cellOf(k.b, cell, GB);
      const c = (k.ia * GU + k.iu) * GB + k.ib;
      if (m.panic > grid[c]) grid[c] = m.panic;
    }
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      const k = m.fk;
      let mx = 0;
      for (let x = -1; x <= 1; x++) {
        const a = ((k.ia + x + GA) % GA) * GU;
        for (let y = -1; y <= 1; y++) {
          const u = (a + ((k.iu + y + GU) % GU)) * GB;
          for (let z = -1; z <= 1; z++) {
            const g = grid[u + ((k.ib + z + GB) % GB)];
            if (g > mx) mx = g;
          }
        }
      }
      const p = Math.max(m.danger, m.panic * PANIC.keep, mx * PANIC.spread);
      m.panic = p < PANIC.floor ? 0 : p;
    }
  }
}
