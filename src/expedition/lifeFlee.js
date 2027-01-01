import { clamp, insideXZ } from './lifeKit.js';

/**
 * 陸と水を行き来する生き物・鳥が、捕食者から逃げる（保護区だけ）。魚・イルカ・クジラの逃避は lifeEvade.js。
 *   シャチ・大きなサメ → アザラシの仲間・ペンギン：氷や岸へ急いで上がり、捕食者が近くにいる間は水へ入らない
 *   アシカの仲間 → ペンギン：追われると、水面を跳ねて陸へ逃げ込む
 *   ホッキョクグマ → 陸のアザラシの仲間：寄って来ると、水へ滑り込む。鳥は飛び立つ
 *   ワシ・ハヤブサ・シロフクロウ → ほかの鳥：低く近づくと、群れごと飛び立つ
 * 保護している生き物なので、追いつかれても食べられず、数は減らない。
 * 気づく距離は、実際の値が種・状況で大きく違うので、フィールドの広さに合わせて決めた【未】
 */
const ORCA = new Set(['shachi']);
const SHARK = new Set(['hohojirozame', 'itachizame', 'oomejirozame', 'shark']);
const SEALION = new Set(['ashika', 'todo', 'minamiottosei', 'otaria']);
const BEAR = new Set(['hokkyokuguma']);
const RAPTOR = new Set(['oowashi', 'hakutouwashi', 'hayabusa', 'shirofukurou', 'washimimizuku']);

const LOOK = 0.25; // まわりを見る間隔（秒）
const REACH = { orca: [9, 15], shark: [5, 9], sealion: [2.5, 7], bear: [3.2, 4.5], raptor: [5, 5] }; // 気づく距離（m）[ふだん, 襲っているとき]

/** この種を、水の中で襲う捕食者の種類（無ければ null） */
function hunterOf(p, m) {
  const { id } = p.c;
  if (ORCA.has(id)) return 'orca';
  if (SHARK.has(id) && p.L > m.L * 1.6) return 'shark';
  return m.mode === 'diver' && SEALION.has(id) ? 'sealion' : null;
}
const attacking = (p) => p.st === 'chase' || !!(p.hunt && p.hunt.ph !== 'home' && p.hunt.ph !== 'back');
/** 水の中にいるか（陸・空にいる間は、水の捕食者に襲われない） */
export const inWater = (m, ctx) => !m.air && !m.onLand && !m.fly && m.ry < ctx.box.surf + m.L * 0.3;

/** 水の中の捕食者 { p, d, on }。on は襲いかかっている。0.25秒ごとに見る */
export function seaThreat(m, ctx, time) {
  if (!ctx.schools) return null;
  if (time < (m.lookAt ?? 0)) return m.threat;
  m.lookAt = time + LOOK * (0.8 + 0.4 * m.r());
  m.threat = null;
  let best = 1;
  for (const p of ctx.agents) {
    const kind = p !== m && p.visible && hunterOf(p, m);
    if (!kind || !inWater(p, ctx)) continue;
    const on = attacking(p);
    const d = Math.hypot(p.rx - m.rx, p.ry - m.ry, p.rz - m.rz);
    const q = d / REACH[kind][+on];
    if (q < best) (best = q), (m.threat = { p, d, on });
  }
  return m.threat;
}

/** (x, z) の水に、捕食者が近くにいるか（陸から水へ入る前に確かめる） */
export const lurking = (m, ctx, x, z) => !!ctx.schools && ctx.agents.some((p) => p !== m && p.visible && hunterOf(p, m) && inWater(p, ctx) && Math.hypot(p.rx - x, p.rz - z) < (SEALION.has(p.c.id) ? 4 : 9));

/** 陸で近づいてくるホッキョクグマ（無ければ null）。歩いているときは遠くから気づく */
export function bearNear(m, ctx, x = m.rx, z = m.rz) {
  if (!ctx.schools) return null;
  let best = null;
  for (const p of ctx.agents) {
    if (!BEAR.has(p.c.id)) continue;
    const d = Math.hypot(p.rx - x, p.rz - z);
    if (d < REACH.bear[+(p.v > p.L * 0.1)] + (m.L + p.L) * 0.3 && !(best?.d < d)) best = { p, d };
  }
  return best;
}

/** 歩く・浮いている鳥が、すぐ飛び立つほど近い捕食者か（ワシの仲間は、低く飛んでいるとき・そばに降りたとき） */
export function birdAlarm(m, ctx, time) {
  if (time < (m.lookAt ?? 0)) return false;
  m.lookAt = time + LOOK * (0.8 + 0.4 * m.r());
  if (bearNear(m, ctx)) return true;
  if (RAPTOR.has(m.c.id)) return false;
  return ctx.agents.some((p) => RAPTOR.has(p.c.id) && p.L > m.L * 0.9 && Math.hypot(p.rx - m.rx, (p.ry - m.ry) * 1.2, p.rz - m.rz) < REACH.raptor[0]);
}

/** 捕食者 p から離れる水の中の点。岸から margin だけ内側 */
export function awayFrom(m, ctx, p, far) {
  const a = Math.atan2(m.rz - p.rz, m.rx - p.rx);
  let best = null;
  for (const k of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
    const x = m.x + Math.cos(a + k) * far;
    const z = m.z + Math.sin(a + k) * far;
    const ok = insideXZ(ctx.box, x, z, m.margin);
    const c = Math.abs(k) + (ok ? 0 : 3);
    if (!best || c < best.c) best = { x, z, c };
  }
  const cz = ctx.box.cz ?? 0;
  return { x: clamp(best.x, ctx.box.cx - ctx.box.hx + m.margin, ctx.box.cx + ctx.box.hx - m.margin), z: clamp(best.z, cz - ctx.box.hz + m.margin, cz + ctx.box.hz - m.margin) };
}

/** 追いかける相手：アシカの仲間にとってのペンギン、シャチ・サメにとってのアザラシの仲間とペンギン。水の中にいて、いちばん近いもの */
export function quarry(m, ctx, reach) {
  let best = null;
  let near = reach;
  for (const a of ctx.agents) {
    if (a === m || !a.visible || (a.mode !== 'diver' && a.mode !== 'seal') || !hunterOf(m, a) || a.c.id === m.c.id || !inWater(a, ctx)) continue;
    const d = Math.hypot(a.rx - m.rx, a.ry - m.ry, a.rz - m.rz);
    if (d < near) (near = d), (best = a);
  }
  return best;
}

/** 熊が歩く行き先の候補 (x, z) の好み：寝ているアザラシの仲間に近いほど小さい（lifeBearPlan.js の strollTo） */
export function scent(m, x, z) {
  let near = Infinity;
  for (const o of m.shore) if (o.mode === 'seal' && o.air) near = Math.min(near, Math.hypot(o.x - x, o.z - z) / m.L);
  return near < 12 ? near * 0.3 - 3.6 : 0;
}
