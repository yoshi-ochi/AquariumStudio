import { clampXZ, clamp, smooth } from './lifeKit.js';

/**
 * クジラ・イルカの小群（保護区だけ。lifeSocial.js から）。数頭が寄り添って、同じ向きに泳ぐ。
 * 先頭の1頭が周回の道を泳ぎ、ほかは先頭の斜め後ろの決まった場所（m.slot）に付く。場所はゆっくり前後・左右へ揺れる。
 * 息つぎ・跳躍は、先頭がしたことを少し遅れてなぞる（1頭ずつ順に、ほぼ同時に浮かぶ）。先頭の高さと姿勢を数秒ぶん覚えておく
 */
const ROWS = [[1, 0.28], [-1, 0.42], [0, 1.02], [2, 0.75], [-2, 0.95], [1, 1.35], [-1, 1.5]]; // [横（間隔の倍数）, 後ろ（体長の倍数）]
const KEEP = 4; // 先頭の動きを覚えておく時間（秒）

/** 小群に入る。size 頭ごとに1つの群れを作り、先に生まれた1頭が先頭になる */
export function joinPod(m, sh, index, { pod, gap }) {
  sh.pods ??= [];
  const k = index % pod;
  const g = Math.floor(index / pod);
  if (!k || !sh.pods[g]) return void (sh.pods[g] = m.pod = m);
  const lead = sh.pods[g];
  const [side, back] = ROWS[(k - 1) % ROWS.length];
  m.partner = m.pod = lead;
  lead.trace ??= [];
  m.slot = { side: side * gap * (0.92 + 0.16 * m.r()), back: back * (0.9 + 0.2 * m.r()), down: 0.03 + 0.1 * m.r(), lag: clamp((0.25 + 0.3 * k * m.r()) * Math.sqrt(m.L / 2), 0.15, 2.6), w: 0.05 + 0.05 * m.r() };
}

/** 先頭の今の姿勢を覚える（1コマに1回） */
function record(p, time) {
  const T = p.trace;
  const now = { t: time, y: p.ry, pitch: p.rpitch, roll: p.roll, tail: p.tail, kick: p.kick, archT: p.archT, air: !!p.air, ev: p.ev?.type ?? null, blow: p.blowN ?? 0, v: p.v };
  if (time <= 0 || (T.length && T[T.length - 1].t === time)) return now; // 始めの1コマは、まだ高さが決まっていない
  T.push(now);
  while (T[0].t < time - KEEP) T.shift();
  return now;
}

/** t 秒前の先頭（無ければ、いちばん古いもの） */
function past(T, t) {
  let i = T.length - 1;
  while (i > 0 && T[i].t > t) i--;
  return T[i];
}

/** 先頭に付いて泳ぐ */
export function followPod(m, ctx, time) {
  const p = m.partner;
  const s = m.slot;
  const now = record(p, time);
  const o = past(p.trace, time - s.lag) ?? now;
  const fx = Math.cos(p.ryaw);
  const fz = -Math.sin(p.ryaw);
  const side = (s.side + 0.1 * Math.sin(time * s.w * 2 + m.ph)) * m.L;
  const back = (s.back + 0.14 * Math.sin(time * s.w * 3 + m.ph * 2)) * m.L;
  m.x = p.rx - fz * side - fx * back;
  m.z = p.rz + fx * side - fz * back;
  // 水面での行動・跳躍のあいだは、先頭の高さをそのままなぞる。ふだんは少し下を泳ぐ
  const up = o.ev ? 1 : 0;
  m.podUp = (m.podUp ?? 0) + (up - (m.podUp ?? 0)) * 0.06;
  m.y = o.y - (s.down * m.L + Math.sin(time * 0.35 + m.ph) * m.L * 0.05) * (1 - smooth(m.podUp));
  m.yaw = p.ryaw + Math.sin(time * 0.5 + m.ph) * 0.05;
  Object.assign(m, { pitch: o.pitch, roll: o.roll, v: p.v + Math.hypot(p.ovx, p.ovz), tail: o.tail, kick: o.kick, archT: o.archT, visible: p.visible, air: o.air, rise: !!o.ev });
  // 先頭が噴いたら、自分も遅れて噴く（blowFx.js。tankLife.js が出す）
  if (o.blow > (m.blowSeen ?? o.blow)) m.blowN = (m.blowN ?? 0) + 1;
  m.blowSeen = o.blow;
  clampXZ(ctx.box, m, m.margin * (p.wall !== undefined ? p.wk : 1));
}
