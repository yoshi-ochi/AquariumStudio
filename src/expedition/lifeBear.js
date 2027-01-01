import { clamp, clampXZ, ease, smooth, span, turnTo, wrap, landFit } from './lifeKit.js';
import { claim, glideY, groundY, joinShore } from './lifeShore.js';
import { DRY, WET, navOf, nearCell, route, spotAt } from './lifeNav.js';
import { above, bedOn, below, crowd, edgeOf, full, heading, inWay, openWater, others, pickLand, strollTo } from './lifeBearPlan.js';
import { choose, feel, initMind } from './lifeMind.js';
import { WADER } from './semiData.js';
import { stepFeet } from './lifeStep.js';
import { face, footY, walkTo } from './lifeWade.js';

// ---- ホッキョクグマ：陸で休み・歩き・においをかぎ、狭ければ泳いで別の陸へ移る ------------------

/**
 * 陸：rest 腹ばいで休む・look 立って見回す・sniff 頭を下げてにおいをかぐ・stroll 歩く・leave 水ぎわへ歩く → slip 前足から水へ入る
 * 水：swim 泳ぐ・float 漂う・land 上がる所へ泳ぐ → wait 先客が空けるのを待つ → mount 前足をかけて上がる
 * 何をするかは欲求の強さで選び（lifeMind.js）、行き先は lifeBearPlan.js が地図（lifeNav.js）から選ぶ。
 * 狭い陸では歩き回らない。先客のいる狭い陸へ向かうと、先客は場所をゆずって水へ入ることがある
 */
const LAND = new Set(['rest', 'look', 'sniff', 'stroll', 'leave']);
const DOING = { rest: 'rest', look: 'idle', sniff: 'idle', stroll: 'walk', leave: 'walk', slip: 'walk', mount: 'walk', swim: 'swim', land: 'swim', float: 'float', wait: 'float' };
const go = (m, st, t = 0) => Object.assign(m, { st, t, p: 0, ph0: 0, way: null, goalT: 0 });
export function initBear(m, ctx, sh) {
  m.S = WADER[m.c.id] ?? WADER.hokkyokuguma;
  m.sh = sh;
  m.margin = Math.min(m.margin, m.L * 0.32);
  m.pose = { a: 0, b: 0, amp: 0, ph: 0 };
  Object.assign(m, { step: 0, lie: 0, patch: null, air: true }); // 高さは自分で決める（氷の上・水面の上へ出る）
  joinShore(m, ctx);
  initMind(m);
  if (ctx.box.whole) (m.onLand = ctx.box.whole), (m.fit = { ...m.fit, ...landFit(ctx.box.whole) });
  const N = navOf(m, ctx);
  const free = N.dry.filter((p) => !full(m, N, p));
  const p = free[Math.floor(m.r() * free.length)];
  const cells = p?.cells ?? N.patches[0]?.cells;
  const at = cells ? spotAt(N, cells[Math.floor(m.r() * cells.length)]) : { x: ctx.box.cx, z: ctx.box.cz ?? 0 };
  Object.assign(m, at, { gx: at.x, gz: at.z, patch: p?.id ?? null });
  m.y = footY(m, ctx, m.x, m.z);
  claim(m, at);
  if (p) go(m, 'look', span(m.r, m.S.look) * m.r());
  else swim(m);
}

/** 置き物が変わった：今いる所から考え直す */
export function resetBear(m, ctx) {
  settle(m, ctx);
}
function settle(m, ctx) {
  const N = navOf(m, ctx);
  const dry = groundY(ctx, m.x, m.z) >= ctx.box.surf - m.L * 0.12;
  const i = dry ? nearCell(N, m.x, m.z, DRY) : -1;
  m.ask = null;
  if (i < 0) return void ((m.patch = null), swim(m));
  m.patch = N.comp[i];
  go(m, 'look', span(m.r, m.S.look));
}

// ---- 道をたどる -----------------------------------------------------------

/** 行き先を決める。行けなければ false */
function plan(m, N, x, z, comp) {
  m.way = route(N, m, x, z, comp, others(m).filter((o) => Math.abs(o.y - m.y) < m.L * 0.5));
  m.best = Infinity;
  m.goalT = 0;
  if (m.way) claim(m, { x, z });
  return !!m.way;
}

/** 道をたどる。着いたら true。4秒進めない・仲間にふさがれたときも、そこで終える（m.jam） */
function follow(m, dt, k = 1) {
  const p = m.way?.[0];
  if (!p) return true;
  (m.gx = p.x), (m.gz = p.z);
  const hit = m.bump > 1;
  const there = walkTo(m, dt, k, LAND.has(m.st) ? m.S.turn : m.S.veer);
  if (hit) return (m.jam = 1), (m.way = null), true;
  const d = Math.hypot(p.x - m.x, p.z - m.z);
  if (there || (m.way.length > 1 && d < m.L * 0.3)) {
    m.way.shift();
    m.best = Infinity;
    m.goalT = 0;
    return !m.way.length;
  }
  // 向き直っているあいだは待つ
  const turning = Math.abs(wrap(heading(m, p.x, p.z) - m.yaw)) > 0.6;
  if (d < m.best - m.L * 0.06) (m.best = d), (m.goalT = 0);
  else m.goalT += dt * (turning ? 0.4 : 1);
  if (m.goalT < 4) return false;
  return (m.jam = 1), (m.way = null), true;
}

function still(m, dt) {
  m.v = ease(m.v, 0, 3, dt);
  face(m, 0, 1, dt);
}
/** その場で向きを合わせる。合ったら true */
function align(m, yaw, dt, tol = 0.15) {
  const e = wrap(yaw - m.yaw);
  m.v = ease(m.v, 0, 3, dt);
  face(m, Math.abs(e) < tol ? 0 : e, m.S.turn, dt);
  return Math.abs(e) < tol;
}

// ---- 考える ---------------------------------------------------------------

/** 陸での次の行動 */
function think(m, ctx) {
  const N = navOf(m, ctx);
  const P = N.patches[m.patch];
  if (!P || P.kind !== DRY) return settle(m, ctx);
  const n = m.need;
  const { S } = m;
  const asked = others(m).some((o) => o.ask === m.patch); // 仲間が上がりたがっている
  const packed = crowd(m, N, P) + 1 > P.cap;
  const to = strollTo(m, N, P, !!ctx.schools);
  const exit = P.gates.length > 0;
  const pick = choose(m, [
    { st: 'rest', score: n.tired * 1.25 + 0.05 },
    { st: 'look', score: 0.2 + n.curious * 0.25 },
    { st: 'sniff', score: 0.12 + n.curious * 0.4 },
    to && !m.jam && { st: 'stroll', score: 0.15 + 0.6 * P.roomy + 0.15 * n.curious },
    exit && { st: 'leave', score: n.stay * 0.9 + (1 - P.roomy) * 0.15 * n.stay + (asked ? 0.3 + 0.7 * n.stay : 0) + (packed ? 0.6 : 0) + (m.jam ? 0.5 : 0) - n.tired * 0.35, why: asked ? 'yield' : packed || m.jam ? 'crowd' : P.roomy < 0.35 ? 'narrow' : 'bored' },
  ]);
  m.jam = 0;
  const st = pick?.st ?? 'look';
  if (st === 'stroll' && plan(m, N, to.x, to.z, m.patch)) return keepWay(m, 'stroll', 40);
  if (st === 'rest') {
    const bed = bedOn(m, N, P, ctx);
    if (bed.d < 0.2) m.way = null;
    else if (!plan(m, N, bed.x, bed.z, m.patch)) return go(m, 'look', span(m.r, S.look));
    keepWay(m, 'rest', span(m.r, S.rest) * (0.6 + n.tired * 0.6));
    return void (m.bed = bed.yaw);
  }
  if (st === 'leave') {
    const g = edgeOf(m, P);
    if (g && plan(m, N, g.x, g.z, m.patch)) return keepWay(m, 'leave', 40), void (m.gate = g);
    return go(m, 'look', span(m.r, S.look));
  }
  go(m, st === 'sniff' ? 'sniff' : 'look', span(m.r, st === 'sniff' ? S.sniff : S.look));
}
function keepWay(m, st, t) {
  const { way } = m;
  go(m, st, t);
  m.way = way;
}

/** 泳ぐ：laps 回、水面の遠い所へ向かってから、上がるか漂うかを決める */
function swim(m, laps = Math.floor(m.r() * 3)) {
  go(m, 'swim', 60);
  Object.assign(m, { laps, spot: null });
  claim(m, { x: m.x, z: m.z });
}
function nextLeg(m, N) {
  const comp = N.comp[nearCell(N, m.x, m.z, WET)];
  const best = N.patches[comp] && openWater(m, N, N.patches[comp]);
  return !!best && plan(m, N, best.x, best.z, comp);
}

function toLand(m, ctx, skip) {
  const N = navOf(m, ctx);
  const to = pickLand(m, N, skip);
  if (!to || !plan(m, N, to.g.ex, to.g.ez, to.g.wet)) return false;
  keepWay(m, 'land', 60);
  Object.assign(m, { gate: to.g, ask: to.p.id, why: to.p.id === m.last ? 'back' : 'cross' });
  return true;
}

/** 水の中での次の行動 */
function afloat(m, ctx) {
  m.jam = 0;
  if (m.need.wet > 0.35 + m.r() * 0.5 || m.need.tired > 0.7) if (toLand(m, ctx)) return;
  if (m.r() < 0.35) return go(m, 'float', span(m.r, m.S.float));
  swim(m, 1);
}

const ST = {
  rest(m, ctx, dt) {
    if (m.ph0 === 0) {
      if (follow(m, dt, 0.9)) (m.ph0 = 1), (m.p = 0);
    } else if (m.ph0 === 1) {
      if (align(m, m.bed, dt, 0.25) || (m.p += dt) > 7) m.ph0 = 2;
    } else {
      still(m, dt);
      if (m.sh.asks?.(m) && m.t > 6) m.t = span(m.r, [2, 6]); // 上がりたい仲間が来た
      m.t -= dt;
      m.lie = ease(m.lie, m.t > 0 ? 1 : 0, m.t > 0 ? 1.1 : 1.8, dt);
      m.pose.a = ease(m.pose.a, m.t > 1.5 ? m.S.doze : 0, 0.8, dt); // あごを下ろして休む
      if (m.t < 0 && m.lie < 0.06) think(m, ctx);
    }
  },
  look(m, ctx, dt, time) {
    still(m, dt);
    // 仲間がいればそちらを、いなければ左右をゆっくり見る
    const o = m.shore.find((q) => q !== m && Math.hypot(q.x - m.x, q.z - m.z) < m.L * 4);
    m.gaze = o && Math.sin(time * 0.23 + m.ph) > 0 ? clamp(wrap(heading(m, o.x, o.z) - m.yaw), -1, 1) * 0.55 : 0.5 * Math.sin(time * 0.7 + m.ph);
    m.pose.a = ease(m.pose.a, -0.15, 1.5, dt);
    m.need.curious = Math.max(0, m.need.curious - dt * 0.03);
    if ((m.t -= dt) <= 0) think(m, ctx);
  },
  sniff(m, ctx, dt, time) {
    still(m, dt);
    m.pose.a = ease(m.pose.a, m.t > 1.2 ? 0.92 + 0.08 * Math.sin(time * 2.1 + m.ph) : 0, 1.8, dt);
    m.gaze = 0.28 * Math.sin(time * 0.9 + m.ph);
    m.need.curious = Math.max(0, m.need.curious - dt * 0.08);
    if ((m.t -= dt) <= 0) think(m, ctx);
  },
  stroll(m, ctx, dt) {
    if (follow(m, dt) || (m.t -= dt) <= 0) think(m, ctx);
  },
  leave(m, ctx, dt) {
    const g = m.gate;
    if (m.ph0 === 0) {
      if (follow(m, dt)) (m.ph0 = 1), (m.p = 0);
      if (m.jam) return think(m, ctx);
      return;
    }
    m.pose.a = ease(m.pose.a, 0.7, 2, dt); // 水面をのぞき込む
    if ((m.p += dt) > 9) return (m.jam = 0), go(m, 'look', span(m.r, m.S.look));
    if (!align(m, heading(m, g.ex, g.ez), dt, 0.3) || m.p < 0.9) return;
    if (below(m, g)) return; // 下の仲間がどくまで待つ
    Object.assign(go(m, 'slip'), { from: { x: m.x, y: m.y, z: m.z }, last: m.patch });
  },
  slip(m, ctx, dt) {
    // 前足から水へ入り、胸で水を押して腰がついてくる
    const g = m.gate;
    const a = m.from;
    m.p = Math.min(1, m.p + dt / 1.7);
    const k = smooth(m.p);
    m.x = a.x + (g.ex - a.x) * k;
    m.z = a.z + (g.ez - a.z) * k;
    m.yaw = turnTo(m.yaw, heading({ x: a.x, z: a.z }, g.ex, g.ez), 1.2 * dt);
    m.pitch = -0.5 * Math.sin(Math.PI * clamp(m.p * 1.15, 0, 1));
    m.pose.a = ease(m.pose.a, 0, 3, dt);
    const y = a.y + (footY(m, ctx, g.ex, g.ez) - a.y) * smooth((m.p - 0.35) / 0.6);
    glideY(m, y, m.L * 1.4, dt);
    if (m.p < 1) return;
    m.patch = null;
    m.v = m.S.walk * m.L;
    swim(m);
  },
  swim(m, ctx, dt) {
    if (!m.way) {
      if (m.laps-- <= 0 || !nextLeg(m, navOf(m, ctx))) return m.laps < 0 ? afloat(m, ctx) : go(m, 'float', span(m.r, m.S.float));
    }
    if (follow(m, dt, m.S.swim / m.S.walk)) m.way = null;
    if ((m.t -= dt) <= 0) afloat(m, ctx);
  },
  float(m, ctx, dt, time) {
    still(m, dt);
    m.yaw += Math.sin(time * 0.25 + m.ph) * 0.05 * dt;
    m.gaze = 0.35 * Math.sin(time * 0.5 + m.ph);
    if (m.bump > 1) (m.bump = 0), (m.t = 0);
    if (inWay(m)) return swim(m, 1);
    if ((m.t -= dt) <= 0) afloat(m, ctx);
  },
  land(m, ctx, dt) {
    const g = m.gate;
    if (m.ph0 === 0) {
      if (follow(m, dt, m.S.swim / m.S.walk)) (m.ph0 = 1), (m.p = 0);
      if (m.jam) return (m.ask = null), afloat(m, ctx);
      return;
    }
    const N = navOf(m, ctx);
    if (N.patches[m.ask] && full(m, N, N.patches[m.ask])) return go(m, 'wait', span(m.r, m.S.wait));
    if ((m.p += dt) > 8 || inWay(m)) return (m.ask = null), swim(m, 1);
    if (!align(m, heading(m, g.x, g.z), dt, 0.45)) return;
    if (above(m, g)) return; // 上がり口の仲間がどくまで待つ
    Object.assign(go(m, 'mount'), { from: { x: m.x, y: m.y, z: m.z }, patch: m.ask, ask: null });
    claim(m, { x: g.x, z: g.z });
  },
  wait(m, ctx, dt) {
    // 水面で、先客の方を見て待つ。空かなければほかの陸へ
    if (inWay(m)) return (m.ask = null), swim(m, 1);
    const N = navOf(m, ctx);
    align(m, heading(m, m.gate.x, m.gate.z), dt, 0.3);
    if (!full(m, N, N.patches[m.ask])) return keepWay(m, 'land', 60), void (m.ph0 = plan(m, N, m.gate.ex, m.gate.ez, m.gate.wet) ? 0 : 1);
    if ((m.t -= dt) > 0) return;
    const skip = m.ask;
    m.ask = null;
    if (!toLand(m, ctx, skip)) swim(m, 1);
  },
  mount(m, ctx, dt) {
    // 前足を縁にかけ、胸を持ち上げてから、腰を引き上げる
    const g = m.gate;
    const a = m.from;
    m.p = Math.min(1, m.p + dt / 2.6);
    const k = smooth((m.p - 0.12) / 0.88);
    m.x = a.x + (g.x - a.x) * k;
    m.z = a.z + (g.z - a.z) * k;
    m.v = 0;
    m.yaw = turnTo(m.yaw, heading({ x: a.x, z: a.z }, g.x, g.z), 1.2 * dt);
    m.pitch = 0.55 * Math.sin(Math.PI * smooth(m.p * 1.05));
    glideY(m, a.y + (g.y - a.y) * smooth((m.p - 0.1) / 0.6), m.L * 0.9, dt);
    if (m.p < 1) return;
    m.shake = 1;
    think(m, ctx);
  },
};

/** 段差を踏み外す・壁へ入る動きは取り消す。続くようなら行き先を選び直す */
function stayOn(m, ctx, at, dt) {
  const y = footY(m, ctx, at.x, at.z);
  const h = footY(m, ctx, m.x, m.z) - y;
  const wet = !LAND.has(m.st);
  if ((wet ? h : Math.abs(h)) <= m.L * 0.1) return void (m.edge = Math.max(0, (m.edge ?? 0) - dt));
  (m.x = at.x), (m.z = at.z), (m.v = 0);
  if ((m.edge = (m.edge ?? 0) + dt) > 0.8 && m.way) (m.edge = 0), (m.jam = 1), (m.goalT = 9);
}

/** 行動の位置を、前のコマに描いた体の位置（ガラスや仲間に止められた所）へそろえる */
function onBody(m, ctx) {
  const dx = m.rx - m.ox - m.x;
  const dz = m.rz - m.oz - m.z;
  if (!m.drawn) return void (m.drawn = true); // 最初のコマは、まだ描いていない
  if (Math.hypot(dx, dz) < 1e-6 || Math.abs(footY(m, ctx, m.x + dx, m.z + dz) - footY(m, ctx, m.x, m.z)) > m.L * 0.1) return;
  (m.x += dx), (m.z += dz);
}

/** 縁にかけた前足：水から上がるあいだ、足先を縁の高さに置く */
function paws(m, dt) {
  const lift = clamp((m.gate.y - m.y) / m.L - Math.sin(m.pitch) * 0.13, 0, 0.22) * (1 - smooth((m.p - 0.8) / 0.2));
  for (const i of [0, 1]) {
    m.feet[i * 3] = ease(m.feet[i * 3], 0.12 * (1 - m.p), 8, dt);
    m.feet[i * 3 + 1] = ease(m.feet[i * 3 + 1], lift, 10, dt);
  }
}

export function bear(m, ctx, dt, time) {
  if (dt <= 0) return;
  const move = m.st === 'mount' || m.st === 'slip';
  if (!move) onBody(m, ctx);
  // 1段目：足場が無くなった（置き物を動かした・水位を変えた）
  const deep = (ctx.box.surf - footY(m, ctx, m.x, m.z)) / m.L;
  if (!move && (LAND.has(m.st) ? deep > 0.16 : deep < 0.1)) settle(m, ctx);
  m.sh.asks ??= (o) => o.shore.some((q) => q !== o && q.ask === o.patch && q.st === 'wait');
  feel(m, dt, DOING[m.st], navOf(m, ctx).patches[m.patch]?.roomy);
  const at = { x: m.x, z: m.z };
  m.gaze = 0;
  ST[m.st](m, ctx, dt, time);
  const jump = m.st === 'mount' || m.st === 'slip';
  if (m.st !== 'rest') m.lie = ease(m.lie, 0, 3, dt);
  if (m.st === 'stroll' || m.st === 'swim' || m.st === 'land') m.pose.a = ease(m.pose.a, 0, 2, dt);
  if (!jump && !move) stayOn(m, ctx, at, dt);
  clampXZ(m.onLand ?? ctx.box, m, m.margin);
  const g = groundY(ctx, m.x, m.z);
  const y = footY(m, ctx, m.x, m.z);
  m.sunk = jump || y > g + m.L * 0.02; // 足が底に着いていない
  if (!jump) {
    m.pitch = ease(m.pitch, 0, 4, dt);
    m.y = ease(m.y, y + (m.sunk ? Math.sin(time * 1.4 + m.ph) * m.L * 0.006 : 0), 7, dt);
  }
  // 上がったあと、体を左右に振って水を切る
  m.shake = Math.max(0, (m.shake ?? 0) - dt / 1.3);
  m.roll = m.shake > 0 && !m.sunk ? Math.sin(time * 26) * 0.11 * Math.sin(Math.PI * m.shake) : ease(m.roll, 0, 6, dt);
  stepFeet(m, dt, m.sunk);
  if (m.st === 'mount') paws(m, dt);
  m.sag = m.lie * m.S.lie;
  if (m.sag > 0.001) for (let i = 0; i < 4; i++) m.feet[i * 3 + 1] += m.sag; // 足を床に残したまま、体を下ろす（lifePose.js）
  m.bend = ease(m.bend ?? 0, clamp(-m.gw * 0.55 - m.gaze * 0.5, -0.32, 0.32), 3, dt); // 首が先に、曲がる側・見る側を向く
}
