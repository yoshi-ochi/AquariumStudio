import { ease, span } from './lifeKit.js';
import { choose, initUrge, urge } from './lifeMind.js';
import { WILL } from './willData.js';

/**
 * 周回する海獣（イルカ・クジラ・海牛・アシカの仲間）とウミガメの行動の選び方（lifeCruise.js から）。
 *   1段目 息が足りなければ、ほかをやめて息つぎに上がる（流氷の下では、開いた水面へ出るまで待つ）
 *   2段目 疲れ・遊びたさ・好奇心の強さで気分を選ぶ：travel 泳ぎ回る・rest 休む・play 遊ぶ・explore 底の近くを見て回る
 * 気分が変わると、泳ぐ速さと高さ、周回の道を替える（同じ輪を回り続けない）。つがいの後ろの個体は、前の個体に付いて行く。
 */
export function initWill(m) {
  if ((m.c.form !== 'whale' && m.c.form !== 'turtle') || m.beh.school) return;
  const W = WILL[m.c.id] ?? WILL[m.c.base] ?? WILL[m.c.form];
  initUrge(m, W.need);
  m.will = { W, mood: 'travel', t: span(m.r, W.mood.travel.t) * m.r(), k: 1, gap: span(m.r, [4, 12]), posed: false };
}

/** 気分を進める。気分が変わるときは、泳ぐ高さを添えて reroute（道の選び直し）を呼ぶ */
export function stepWill(m, dt, reroute) {
  const w = m.will;
  const n = m.need;
  const M = w.W.mood[w.mood];
  urge(m, w.W.need, w.mood, dt);
  w.k = ease(w.k, M.speed, 0.5, dt);
  w.gap -= dt;
  if (w.mood === 'rest') {
    // 休むあいだは、突進も狩りもしない
    m.path.sprintT = Math.max(m.path.sprintT, 4);
    m.huntT = Math.max(m.huntT, 6);
  }
  if ((w.t -= dt) > 0 || m.ev || m.hunt) return;
  const next = choose(m, [
    { st: 'travel', score: 0.55 + 0.25 * (1 - n.tired) },
    { st: 'rest', score: n.tired * 1.1 },
    w.W.mood.play && m.evs.some((e) => TRICK.has(e)) && { st: 'play', score: n.play * (1 - 0.6 * n.tired) },
    { st: 'explore', score: n.curious * 0.8 },
  ]);
  w.mood = next.st;
  w.posed = false;
  w.gap = Math.max(w.gap, 7); // 道を替えて向きが落ち着いてから、休む姿勢に入る（その場で回らない）
  const { t, layer } = w.W.mood[w.mood];
  w.t = span(m.r, t);
  const [a, b] = m.beh.layer;
  reroute(m, layer.map((k) => a + (b - a) * k));
}

const TRICK = new Set(['leap', 'spin']);

/** 次に起こす行動の名前（無ければ null） */
export function willEvent(m, dt) {
  const w = m.will;
  const n = m.need;
  if (n.air >= 0.95 && m.evs.includes('breathe')) return 'breathe';
  if (m.evWant && (m.evT -= dt) <= 0) return m.evWant; // 合図された跳躍（イルカプールのショー）・跳べる所を待っている跳躍
  if (w.gap > 0) return null;
  const { ev } = w.W.mood[w.mood];
  if (ev && !w.posed && n.air < 0.4) {
    w.posed = true;
    return ev;
  }
  if (w.mood !== 'play' || n.play < 0.2) return null;
  const tricks = m.evs.filter((e) => TRICK.has(e));
  w.gap = span(m.r, [5, 12]); // 続けて何度か跳ぶ
  n.play -= 0.25;
  return tricks[Math.floor(m.r() * tricks.length)] ?? null;
}

/** 行動が終わった */
export function willDone(m, type) {
  if (type === 'breathe') m.need.air = (m.lid ?? 1) > 0.5 ? 0 : 0.75; // 流氷の下で上がれなければ、少しあとでもう一度
  else if (type === 'sleep') m.need.tired *= 0.3;
  m.will.gap = Math.max(m.will.gap, 3);
}
