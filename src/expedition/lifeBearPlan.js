import { TAU, wrap } from './lifeKit.js';
import { groundY } from './lifeShore.js';
import { WET, cellAt, nearCell, spotAt } from './lifeNav.js';
import { scent } from './lifeFlee.js';

/**
 * ホッキョクグマの行き先の選び方（lifeBear.js から）。地図（lifeNav.js）と、ほかの生き物の居場所を見て、
 * 歩く先・休む所と向き・水へ入る所・泳ぐ先・上がる陸を決める。体は動かさない
 */
export const others = (m) => m.shore.filter((o) => o !== m);
export const heading = (m, x, z) => Math.atan2(-(z - m.z), x - m.x);

/** 陸 p にいる・向かっているほかの生き物の数（小さい生き物は体の大きさの割合で数える） */
export function crowd(m, N, p) {
  let n = 0;
  for (const o of others(m)) if (o.patch === p.id || (o.patch === undefined && o.spot && N.comp[Math.max(0, cellAt(N, o.spot.x, o.spot.z))] === p.id)) n += Math.min(1, (o.L / m.L) ** 2);
  return n;
}
export const full = (m, N, p) => crowd(m, N, p) > p.cap - 0.6;

/** 歩く先：同じ陸で、体長の半分より遠く、なるべく前のほう。無ければ null（狭い陸では歩き回らない） */
export function strollTo(m, N, P, hunt = false) {
  let best = null;
  for (let i = 0; i < 16; i++) {
    const p = spotAt(N, P.cells[Math.floor(m.r() * P.cells.length)]);
    const d = Math.hypot(p.x - m.x, p.z - m.z) / m.L;
    if (d < 0.6 || d > 5) continue;
    const back = Math.abs(wrap(heading(m, p.x, p.z) - m.yaw)) / Math.PI;
    if (P.roomy < 0.35 && back > 0.6) continue; // 狭い所で真後ろへ回るだけの歩きはしない
    if (others(m).some((o) => Math.hypot((o.spot ?? o).x - p.x, (o.spot ?? o).z - p.z) < (m.L + o.L) * 0.45)) continue;
    const cost = back * 1.4 - Math.min(d, 3) * 0.35 + m.r() * 0.4 + (m.c.id === 'hokkyokuguma' && hunt ? scent(m, p.x, p.z) : 0);
    if (!best || cost < best.cost) best = { ...p, cost };
  }
  return best;
}

/** 腹ばいになる所と向き：頭から尾まで氷に乗り、仲間と重ならず、近くて回らずに済む所 */
export function bedOn(m, N, P, ctx) {
  const f = m.fit;
  let best = null;
  for (let i = 0; i < 40; i++) {
    const p = i ? spotAt(N, P.cells[Math.floor(m.r() * P.cells.length)]) : { x: m.x, z: m.z };
    const y = groundY(ctx, p.x, p.z);
    const d = Math.hypot(p.x - m.x, p.z - m.z) / m.L;
    const tight = others(m).some((o) => Math.hypot((o.spot ?? o).x - p.x, (o.spot ?? o).z - p.z) < (m.L + o.L) * 0.42);
    for (let k = 0; k < 8; k++) {
      const yaw = i ? (k / 8) * TAU : m.yaw + (k / 8) * TAU;
      let miss = 0;
      for (const t of [-0.4, -0.22, 0.2, 0.36]) {
        const x = p.x + Math.cos(yaw) * t * m.L;
        const z = p.z - Math.sin(yaw) * t * m.L;
        if (Math.abs(groundY(ctx, x, z) - y) > m.L * 0.1 || (f?.gx !== undefined && (Math.abs(x - f.cx) > f.gx || Math.abs(z - (f.cz ?? 0)) > f.gz))) miss++;
      }
      const cost = miss + (tight ? 3 : 0) + d * 0.3 + (Math.abs(wrap(yaw - m.yaw)) / Math.PI) * 0.7 + m.r() * 0.15;
      if (!best || cost < best.cost) best = { ...p, yaw, d, cost };
    }
  }
  return best;
}

/** 水へ入る所：近くて、向き直らずに済み、下に仲間がいない水ぎわ */
export function edgeOf(m, P) {
  const cost = (g) => (below(m, g) ? 3 : 0) + Math.hypot(g.x - m.x, g.z - m.z) / m.L + Math.abs(wrap(heading(m, g.ex, g.ez) - m.yaw)) * 0.4 + m.r() * 0.5;
  return P.gates.filter((e) => e.edge).map((e) => ({ e, c: cost(e) })).sort((a, b) => a.c - b.c)[0]?.e;
}

/** 泳ぐ先：遠くて、なるべく前のほう。体長の半分より近い所しか無ければ null */
export function openWater(m, N, P) {
  let best = null;
  for (let i = 0; i < 14; i++) {
    const p = spotAt(N, P.cells[Math.floor(m.r() * P.cells.length)]);
    const d = Math.hypot(p.x - m.x, p.z - m.z) / m.L;
    if (d < 0.5) continue;
    const cost = Math.abs(wrap(heading(m, p.x, p.z) - m.yaw)) * 0.5 - Math.min(d, 6) * 0.4 + m.r() * 0.5;
    if (!best || cost < best.cost) best = { ...p, cost };
  }
  return best;
}

/** 上がる陸を選ぶ：さっきまでいた陸とは別の、空いていて広い所を好む。先客のいる狭い陸を選ぶこともある（ゆずってもらう） */
export function pickLand(m, N, skip = -1) {
  const comp = N.comp[nearCell(N, m.x, m.z, WET)];
  let best = null;
  for (const p of N.dry) {
    const list = p.gates.filter((g) => g.wet === comp);
    if (!list.length || p.id === skip) continue;
    const cost = (g) => Math.hypot(g.ex - m.x, g.ez - m.z) / m.L + (g.sup ? 0 : 1.5) + (above(m, g) ? 4 : 0) + g.d / m.L + m.r() * 0.6;
    const g = list.map((e) => ({ e, c: cost(e) })).sort((a, b) => a.c - b.c)[0];
    const score = 1 + (p.id !== m.last ? 0.6 : 0) + p.roomy * 0.5 - (full(m, N, p) ? 0.55 : 0) - Math.min(1, g.c * 0.06) + m.r() * 0.4;
    if (!best || score > best.score) best = { p, g: g.e, score };
  }
  return best;
}
/** 出入り口 g の水の側に、ほかの生き物がいるか */
export const below = (m, g) => others(m).some((o) => Math.hypot(o.x - g.ex, o.z - g.ez) < (m.L + o.L) * 0.32);
/** 出入り口 g の陸の側に、ほかの生き物がいるか */
export const above = (m, g) => others(m).some((o) => Math.hypot(o.x - g.x, o.z - g.z) < (m.L + o.L) * 0.34);
/** 水ぎわの仲間が、自分のいる所へ入ろうとしているか（場所をあけて泳ぎ出す） */
export const inWay = (m) => others(m).some((o) => o.st === 'leave' && o.ph0 === 1 && o.gate && Math.hypot(m.x - o.gate.ex, m.z - o.gate.ez) < (m.L + o.L) * 0.4);
