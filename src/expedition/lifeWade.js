import { TAU, clamp, clampXZ, ease, randXZ, smooth, span, turnTo, wrap, landFit } from './lifeKit.js';
import { claim, groundY, joinShore, spread } from './lifeShore.js';
import { WADER } from './semiData.js';
import { fly, initFly, mayFly } from './lifeFly.js';

// ---- 長い脚で立つ鳥：フラミンゴ・ハシビロコウ ------------------------------------------------

/**
 * 足が底に着く深さでは水の中を歩き、着かない深さでは体を水面に保つ（m.sunk）。フラミンゴは脚で漕いで泳ぐ。
 * フラミンゴ：feed 頭を逆さにして水をこす（ゆっくり歩く／足踏みしながら、くちばしを中心に回る）・stroll 歩く・rest 片脚で立って休む・
 *   march 群れがそろって同じ向きへ歩く。仲間の行動に合わせやすい（sh.mood）
 * 海鳥（S.march が無い種）：フラミンゴと同じ動きを使う。片脚立ち・足踏み・群れの行進はせず、姿勢 B は浮いているあいだだけ（ウミウは体を寝かせる）
 * 第56弾の鳥（birdLife.js）：陸でも食べる（S.dry）・ついばむ（S.peck）・跳ねて進む（S.hop）・泳がない（S.stand）
 * ハシビロコウ：still 何分も動かずに足もとを見つめる・strike 倒れ込むように捕る・step 数歩だけ動く
 */
const go = (m, st, t) => Object.assign(m, { st, t, p: 0 });

/** 姿勢 B の割合：フラミンゴは two（1 で両脚立ち）、海鳥は浮いているあいだだけ 1 */
const stance = (m, two) => (m.S.march ? two : +!!m.sunk);

/** 歩ける範囲：陸地のある水槽では陸も */
const around = (ctx) => (ctx.box.whole ? { box: ctx.box.whole } : ctx);

/** 足の高さ：底に着かない深さなら、体が水面に来る高さ */
export const footY = (m, ctx, x, z) => Math.max(groundY(ctx, x, z), ctx.box.surf - m.S.sink * m.L);

/** まっすぐ歩いて行けるか（高い段差を越えない） */
function walkable(m, ctx, x, z) {
  let y = m.y;
  for (let i = 1; i <= 8; i++) {
    const h = footY(m, ctx, m.x + ((x - m.x) * i) / 8, m.z + ((z - m.z) * i) / 8);
    if (Math.abs(h - y) > m.L * 0.14) return false;
    y = h;
  }
  return true;
}

/** 行き先 p までの道を、ほかの生き物の体がふさいでいるか */
function blocked(m, p) {
  const dx = p.x - m.x;
  const dz = p.z - m.z;
  const l2 = Math.max(1e-9, dx * dx + dz * dz);
  return m.shore.some((o) => {
    if (o === m || o.fly) return false;
    const t = clamp(((o.x - m.x) * dx + (o.z - m.z) * dz) / l2, 0, 1);
    const near = Math.hypot(m.x + dx * t - o.x, m.z + dz * t - o.z);
    return near < (m.L + o.L) * 0.32 && near < Math.hypot(m.x - o.x, m.z - o.z) * 0.95; // 離れていく向きなら通れる
  });
}

/** 行き先：仲間の近くで、重ならず、できれば足の着く所 */
function aim(m, ctx, radius) {
  const mates = m.sh.members.filter((o) => !o.fly);
  let best = null;
  for (let i = 0; i < 10; i++) {
    const p = randXZ(around(ctx), m, i < 7 ? { x: m.x, z: m.z } : null, radius * m.L);
    if (!walkable(m, ctx, p.x, p.z)) continue;
    const gap = Math.min(...mates.map((o) => (o === m ? 9 : Math.hypot((o.gx ?? o.x) - p.x, (o.gz ?? o.z) - p.z) / m.L)));
    const deep = footY(m, ctx, p.x, p.z) > groundY(ctx, p.x, p.z) + m.L * 0.02;
    const taken = m.shore.some((o) => o.sh !== m.sh && o.spot && Math.hypot(o.spot.x - p.x, o.spot.z - p.z) < (m.L + o.L) * 0.32); // 寝そべるアザラシなどの上へ行かない
    const stray = m.wing && mates.length > 1 && (m.wing.tags.has('g') || m.wing.tags.has('v')) ? Math.max(0, gap - 2.2) * 0.35 : 0; // 保護区の群れの鳥：仲間から離れない
    const cost = stray + (gap < 0.75 ? 2 : 0) + (taken ? 3 : 0) + (blocked(m, p) ? 2 : 0) + (deep ? 1 : 0) + Math.min(gap, 3) * 0.1 + m.r() * 0.3;
    if (!best || cost < best.cost) best = { ...p, cost };
  }
  (m.gx = best?.x ?? m.x), (m.gz = best?.z ?? m.z);
  claim(m, { x: m.gx, z: m.gz });
}

export function initWade(m, ctx, sh) {
  m.S = WADER[m.c.id] ?? WADER.flamingo;
  m.bird = m.S.still ? 'shoebill' : 'flamingo';
  m.sh = sh;
  m.margin = Math.min(m.margin, m.L * 0.32);
  m.pose = { a: 0, b: m.S.march ? 1 : 0, amp: 0, ph: m.r() * TAU };
  m.step = m.r() * TAU;
  // 足の着く所から始める
  let p = randXZ(around(ctx), m);
  for (let i = 0; i < 12 && (groundY(ctx, p.x, p.z) < ctx.box.surf - m.S.sink * m.L || groundY(ctx, p.x, p.z) > ctx.box.surf + m.L * 0.3); i++) p = randXZ(around(ctx), m);
  Object.assign(m, { x: p.x, z: p.z, gx: p.x, gz: p.z });
  m.y = footY(m, ctx, p.x, p.z);
  (sh.members ??= []).push(m);
  joinShore(m, ctx);
  claim(m, { x: p.x, z: p.z });
  if (ctx.box.whole) (m.onLand = ctx.box.whole), (m.fit = { ...m.fit, ...landFit(ctx.box.whole) });
  m.air = true; // 高さは自分で決める（岩の上・水面の上へ出る）
  if (m.bird === 'shoebill') go(m, 'still', span(m.r, m.S.still) * m.r());
  else choose(m, ctx), (m.t *= m.r());
  initFly(m, ctx); // 保護区のフィールドでは飛ぶ
}

/** 向きを err だけ直す。回る中心は、体の中心より少し後ろ（四つ足は腰を軸に、前足を横へ運んで回る） */
export function face(m, err, max, dt) {
  m.yw = ease(m.yw ?? 0, clamp(err * 2.2, -max, max), 5, dt);
  const p = (m.S.pivot ?? 0) * m.L;
  const yaw = m.yaw + m.yw * dt;
  m.x += (Math.cos(yaw) - Math.cos(m.yaw)) * p;
  m.z -= (Math.sin(yaw) - Math.sin(m.yaw)) * p;
  m.yaw = yaw;
}

/** 歩く・漕ぐ。着いたら true */
export function walkTo(m, dt, k = 1, turn = m.S.turn ?? 1.3) {
  const { S } = m;
  const dx = m.gx - m.x;
  const dz = m.gz - m.z;
  const d = Math.hypot(dx, dz);
  const there = d < m.L * (0.05 + (S.pivot ?? 0)); // 腰を軸に回ると体の中心も動くので、そのぶん手前で着いたとみなす（行き先の間近で向きが震えない）
  const want = Math.atan2(-dz, dx);
  // 向きは角速度をなめらかに変え、体の向いている方へだけ進む（大きくずれている間は、その場で足を踏み替えて向き直る）
  const err = there ? 0 : wrap(want - m.yaw);
  const off = Math.abs(err);
  face(m, err, turn, dt);
  const v = S.walk * m.L * k;
  m.v = ease(m.v, there ? 0 : v * Math.max(0, Math.cos(Math.min(off * 1.4, Math.PI / 2))), 4, dt);
  const s = Math.min(m.v * dt, d);
  m.x += Math.cos(m.yaw) * s;
  m.z -= Math.sin(m.yaw) * s;
  if (m.bump > 1) return (m.bump = 0), true; // 仲間に行く手をふさがれた：行き先を選び直す
  const on = clamp(m.v / Math.max(v, 1e-5), off > 0.1 ? 0.5 : 0, 1);
  const step = S.step * Math.min(1, 0.55 + 0.45 * k);
  m.step += (Math.PI * Math.max(m.v, off > 0.1 ? v * 0.5 : 0) * dt) / (step * m.L);
  m.pose.amp = ease(m.pose.amp, step * on, 6, dt);
  m.pose.ph = m.step;
  return there;
}

function choose(m, ctx) {
  const { S, sh } = m;
  const wet = ctx.box.surf - m.y > S.feedMin * m.L;
  // 半分ほどは、いま仲間がしていることに合わせる（群れの行動はそろいやすい）
  let st = sh.mood && m.r() < 0.5 ? sh.mood : null;
  if (!st) {
    const u = m.r();
    st = u < S.share.feed ? 'feed' : u < S.share.feed + S.share.stroll ? 'stroll' : 'rest';
  }
  if (st === 'feed' && !wet && !S.dry) st = m.r() < 0.7 ? 'stroll' : 'rest'; // 水が無い・浅すぎる所では食べない
  sh.mood = st;
  go(m, st, span(m.r, S[st]));
  if (st === 'feed') m.turnBill = S.stamp && m.r() < 0.45 ? (m.r() < 0.5 ? -1 : 1) : 0;
  if (st !== 'rest') aim(m, ctx, st === 'feed' ? 1.5 : 3);
}

const FLAMINGO = {
  stroll(m, ctx, dt) {
    m.pose.a = ease(m.pose.a, 0, 2, dt);
    m.pose.b = ease(m.pose.b, stance(m, 1), 3, dt);
    const there = walkTo(m, dt);
    if ((m.t -= dt) <= 0) choose(m, ctx);
    else if (there) aim(m, ctx, 3);
  },
  feed(m, ctx, dt) {
    m.pose.b = ease(m.pose.b, stance(m, 1), 3, dt);
    const sweep = 0.06 * Math.sin(m.step * 0.5 + m.ph); // 頭を左右に小さく振る
    const { peck } = m.S;
    // ついばむ鳥：下を向いて数回つつき、顔を上げて少し歩く
    const down = !peck ? 1 + sweep * 0.3 : Math.sin(m.t * 0.9 + m.ph) > -0.35 ? 0.82 + 0.18 * Math.sin(m.t * peck) : 0.1;
    m.pose.a = ease(m.pose.a, m.t > 1.2 ? down : 0, peck ? 5 : 1.8, dt);
    if (m.turnBill && m.pose.a > 0.8) {
      // くちばしを中心に、足踏みしながら回る（底の泥を巻き上げる）
      const R = m.L * 0.32;
      const bx = m.x + Math.cos(m.yaw) * R;
      const bz = m.z - Math.sin(m.yaw) * R;
      const yaw = m.yaw + m.turnBill * m.S.circle * dt;
      const nx = bx - Math.cos(yaw) * R;
      const nz = bz + Math.sin(yaw) * R;
      if (footY(m, ctx, nx, nz) - m.y < m.L * 0.1) (m.x = nx), (m.z = nz), (m.yaw = yaw);
      else m.turnBill *= -1;
      m.step += TAU * m.S.stamp * 0.5 * dt;
      m.pose.amp = ease(m.pose.amp, m.S.step * 0.4, 5, dt);
      m.pose.ph = m.step;
      (m.gx = m.x), (m.gz = m.z), (m.v = 0);
    } else if (walkTo(m, dt, 0.35)) aim(m, ctx, 1.5);
    if ((m.t -= dt) <= 0) choose(m, ctx);
  },
  rest(m, ctx, dt, time) {
    // 片脚を腹の下へたたんで眠る。足が着かない深さでは、両脚で静かに浮く
    m.pose.a = ease(m.pose.a, 0, 2, dt);
    m.v = ease(m.v, 0, 3, dt);
    if (m.yw) face(m, 0, 1, dt);
    m.pose.amp = ease(m.pose.amp, 0, 4, dt);
    m.pose.b = ease(m.pose.b, m.sunk ? 1 : stance(m, m.t > 1 ? 0 : 1), 1.6, dt);
    m.roll = ease(m.roll, Math.sin(time * 0.5 + m.ph) * 0.012, 2, dt);
    if ((m.t -= dt) <= 0) choose(m, ctx);
  },
  march(m, ctx, dt) {
    const M = m.sh.march;
    m.pose.a = ease(m.pose.a, -0.12, 2, dt); // 首を少し高く上げる
    m.pose.b = ease(m.pose.b, stance(m, 1), 3, dt);
    const there = walkTo(m, dt, 1.5);
    if ((m.t -= dt) <= 0) choose(m, ctx);
    else if (there && M?.legs !== m.leg) lineUp(m, ctx);
  },
};

/** 群れで歩く：同じ向きの目標へ、今の並びのまま進む */
function lineUp(m, ctx) {
  const M = m.sh.march;
  m.leg = M.legs;
  const q = { x: M.x + (m.x - M.cx) * 0.6, z: M.z + (m.z - M.cz) * 0.6 };
  clampXZ(around(ctx).box, q, m.margin);
  if (walkable(m, ctx, q.x, q.z)) (m.gx = q.x), (m.gz = q.z);
}

function marchClock(m, ctx, time) {
  const { sh, S } = m;
  const all = sh.members.filter((o) => !o.fly);
  if (all[0] !== m || all.length < 4) return;
  sh.marchAt ??= time + span(m.r, S.march) * 0.5;
  if (time > sh.marchAt) {
    sh.marchAt = time + span(m.r, S.march);
    sh.march = { legs: 0, until: time + span(m.r, [10, 18]), turnAt: 0 };
    for (const o of all) go(o, 'march', sh.march.until - time);
  }
  const M = sh.march;
  if (!M || time > M.until || time < M.turnAt) return;
  // 数秒ごとに、そろって向きを変える
  const p = randXZ(around(ctx), m);
  Object.assign(M, { x: p.x, z: p.z, cx: all.reduce((s, o) => s + o.x, 0) / all.length, cz: all.reduce((s, o) => s + o.z, 0) / all.length, legs: M.legs + 1, turnAt: time + span(m.r, [3, 6]) });
  for (const o of all) if (o.st === 'march') lineUp(o, ctx);
}

const SHOEBILL = {
  still(m, ctx, dt, time) {
    m.v = 0;
    m.pose.amp = ease(m.pose.amp, 0, 4, dt);
    m.pose.a = ease(m.pose.a, Math.sin(time * 0.05 + m.ph) < m.S.stare * 2 - 1 ? 1 : 0, 0.8, dt);
    m.pitch = ease(m.pitch, 0, 3, dt);
    if ((m.t -= dt) > 0) return;
    if (m.r() < m.S.strike && ctx.box.surf - m.y > m.L * 0.04) go(m, 'strike', 0);
    else aim(m, ctx, 1), go(m, 'step', 14);
  },
  step(m, ctx, dt) {
    m.pose.a = ease(m.pose.a, 0.25, 1, dt);
    if (walkTo(m, dt) || (m.t -= dt) <= 0) go(m, 'still', span(m.r, m.S.still));
  },
  strike(m, ctx, dt) {
    // 一瞬で前へ倒れ込み、ゆっくり起き上がる
    m.p += dt;
    const k = m.p < 0.25 ? smooth(m.p / 0.25) : 1 - smooth((m.p - 0.9) / 1.6);
    m.pitch = -0.42 * k;
    m.pose.a = 1 + 0.35 * k;
    if (m.p > 2.6) go(m, 'still', span(m.r, m.S.still));
  },
};

/** 行動の位置を、前のコマに描いた体の位置（ガラスで止められた所）へそろえる。ガラスに向かって歩き続けるなら行き先を選び直す */
function onBody(m, ctx, dt) {
  const dx = m.rx - m.ox - m.x;
  const dz = m.rz - m.oz - m.z;
  const d = Math.hypot(dx, dz);
  if (!m.legged) return void (m.legged = true); // 最初のコマは、まだ描いていない
  if (d < 1e-6 || Math.abs(footY(m, ctx, m.x + dx, m.z + dz) - footY(m, ctx, m.x, m.z)) > m.L * 0.1) return;
  (m.x += dx), (m.z += dz);
  if (d > m.v * dt * 0.5) m.edge = (m.edge ?? 0) + dt * 2;
  if (m.edge > 0.5) (m.edge = 0), aim(m, ctx, 3);
}

/** 曲がりながら歩くと行き先への線から外れるので、段差を踏み外す手前で止まる。続くようなら行き先を選び直す */
function stayOn(m, ctx, at, dt) {
  if (m.x === at.x && m.z === at.z) return;
  if (Math.abs(footY(m, ctx, m.x, m.z) - footY(m, ctx, at.x, at.z)) <= m.L * 0.1) return void (m.edge = Math.max(0, (m.edge ?? 0) - dt));
  (m.x = at.x), (m.z = at.z), (m.v = 0);
  if ((m.edge = (m.edge ?? 0) + dt) < 0.5) return;
  m.edge = 0;
  aim(m, ctx, 3);
}

export function wade(m, ctx, dt, time) {
  if (dt <= 0) return;
  if (m.fly) {
    fly(m, ctx, dt, time);
    if (!m.fly) m.bird === 'shoebill' ? go(m, 'still', span(m.r, m.S.still)) : choose(m, ctx); // 着いた
    return;
  }
  if (mayFly(m, ctx, dt, time)) return;
  if (m.S.march) marchClock(m, ctx, time);
  onBody(m, ctx, dt);
  const at = { x: m.x, z: m.z };
  (m.bird === 'shoebill' ? SHOEBILL : FLAMINGO)[m.st](m, ctx, dt, time);
  stayOn(m, ctx, at, dt);
  if (m.st !== 'rest') m.roll = ease(m.roll, 0, 3, dt);
  const { x, z } = m;
  spread(m, m.sh.members, 0.5, dt);
  clampXZ(around(ctx).box, m, m.margin);
  if (Math.abs(footY(m, ctx, m.x, m.z) - footY(m, ctx, x, z)) > m.L * 0.1) (m.x = x), (m.z = z); // 押されて段差を越えない
  const g = groundY(ctx, m.x, m.z);
  const y = Math.max(g, ctx.box.surf - m.S.sink * m.L);
  m.sunk = y > g + m.L * 0.02; // 足が底に着いていない
  const jump = m.S.hop && !m.sunk ? Math.abs(Math.sin(m.step)) * m.S.hop * m.L * clamp(m.v / (m.S.walk * m.L), 0, 1) : 0;
  m.y = ease(m.y, y + jump + (m.sunk ? Math.sin(time * 1.4 + m.ph) * m.L * 0.006 : 0), jump ? 16 : 7, dt);
  if (m.sunk && m.bird === 'flamingo' && m.st !== 'feed' && !m.S.stand) {
    // 浮いているあいだは脚で漕ぐ
    m.step += TAU * 0.5 * dt;
    m.pose.ph = m.step;
    m.pose.amp = Math.max(m.pose.amp, 0.1);
  }
}
