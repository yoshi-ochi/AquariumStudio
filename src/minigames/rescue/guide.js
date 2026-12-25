import * as D from './data.js';

/** 自動プレイ：いちばん近い列で、いちばん増える位置を返す（つり合いと画面の確認用） */
export function bestX(sim) {
  const ahead = sim.things.filter((o) => o.z < -0.5 && o.type !== 'boss');
  if (!ahead.length) return 0;
  const near = Math.max(...ahead.map((o) => o.z));
  let best = sim.x;
  let top = -Infinity;
  for (let x = -D.EDGE; x <= D.EDGE; x += 0.3) {
    let v = -Math.abs(x - sim.x) * 1e-4 * sim.power;
    for (const o of ahead) {
      if (o.z < near - 2.5) continue;
      const on = o.type === 'gate' ? x < 0 === o.x < 0 : Math.abs(o.x - x) < (o.type === 'bit' ? 0.7 : 1.6);
      if (on) v += sim.good(o) ? (o.mul ? sim.power : o.gain) : -o.loss * 2;
    }
    if (v > top) { top = v; best = x; }
  }
  return best;
}
