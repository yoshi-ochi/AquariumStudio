import { TAU, clamp, clampXZ, ease, kickFactor, randXZ, smooth, solidPush, span, sprintFactor, steer, turnTo, wrap, landFit } from './lifeKit.js';
import { choose, initUrge, urge } from './lifeMind.js';
import { claim, depthOf, farPoint, floorY, glideY, groundY, joinShore, landSpots, pickSpot, slopeAt, startPoint } from './lifeShore.js';
import { SEAL, SEAL_NEED } from './semiData.js';
import { HERD } from './herdData.js';
import { threatOf } from './lifeEvade.js';
import { awayFrom, bearNear, lurking, quarry, seaThreat } from './lifeFlee.js';

// ---- アザラシ：後ろ足を左右に振って泳ぎ、立って浮いて眠り、岩の上で寝そべる ------------------

/**
 * 状態：swim 泳ぐ（ときどき仰向け）→ breathe 鼻先を出して息つぎ → bottle 立って浮いて眠る（深い水槽）／sleep 水底で休む／
 *       toLand 岩へ向かう → mount 腹ばいで乗り上げる → ashore 寝そべる（頭と後ろ足を反らすバナナの姿勢）→ slip 滑り降りる
 * 次の行動は欲求で選ぶ（lifeMind.js の choose。下の think）。1段目：息が足りなければ、ほかをやめて水面へ。2段目：疲れ・陸へ上がりたさ・好奇心。
 * 陸では、飽きるか、上がりたい仲間に場所をゆずるとき水へ戻り、次は別の陸を先に選ぶ。
 * 浅い水槽（水深が体長の3割より浅い）では、底に寝そべる（strand）。アザラシの前足は体を支えられないので、陸では立たず、腹ばいのまま波打って進む。
 */
const SHALLOW = 0.3;

const go = (m, st, t) => Object.assign(m, { st, t, p: 0 });
const yIn = (m, ctx, k) => {
  const lo = floorY(ctx) + m.low * 1.3;
  return lo + Math.max(0, ctx.box.surf - m.L * 0.14 - lo) * k;
};

function aim(m, ctx) {
  const p = farPoint(m, ctx, 3, () => yIn(m, ctx, span(m.r, m.beh.layer)));
  Object.assign(m, { tx: p.x, tz: p.z, ty: p.y, tt: 0, over: m.r() < m.S.belly });
}

/** 底を見て回る：仰向けになって、低い所を泳ぐ */
function peer(m, ctx) {
  const p = farPoint(m, ctx, 3, () => yIn(m, ctx, m.r() * 0.15));
  Object.assign(m, { tx: p.x, tz: p.z, ty: p.y, tt: 0, over: m.r() < 0.6 });
}

/** いましていること（欲求の増減の表 SEAL_NEED の列） */
const DOING = { ashore: 'land', mount: 'land', bottle: 'rest', sleep: 'sleep', breathe: 'up' };

/** 上がる陸：前に居た所から離れた陸を先に選ぶ。空きが無ければ、いちばん飽きている先客に、ゆずってもらう */
function haul(m, ctx) {
  const all = spots(m, ctx);
  if (ctx.schools) return herdSpot(m, all, false);
  const far = m.was ? all.filter((s) => Math.hypot(s.x - m.was.x, s.z - m.was.z) > m.L * 1.2) : all;
  const spot = pickSpot(m, far, 0.6) ?? pickSpot(m, all, 0.6);
  if (!spot && all.length && m.need.dry > 0.6) {
    const o = m.shore.filter((s) => s !== m && s.st === 'ashore' && s.need?.stay > 0.35).sort((a, b) => b.need.stay - a.need.stay)[0];
    if (o) o.ask = true;
  }
  return spot;
}

/**
 * 保護区：同じ種の仲間のそばに上がる（間隔は種ごと。herdData.js）。ほかの種とは体が触れない間をあける。
 * hurry なら、逃げ込むので近さだけで選ぶ
 */
function herdSpot(m, all, hurry) {
  const gap = HERD[m.c.id] ?? HERD.loose;
  const near = (o, s) => Math.hypot(o.spot.x - s.x, o.spot.z - s.z) / ((m.L + o.L) / 2);
  const up = m.shore.filter((o) => o !== m && o.spot);
  const mates = up.filter((o) => o.sh === m.sh);
  let best = null;
  for (const s of all) {
    if (up.some((o) => near(o, s) < (o.sh === m.sh && !hurry ? gap : 0.45))) continue;
    const swim = Math.hypot(s.ex - m.x, s.ez - m.z) / m.L;
    const mate = mates.length ? Math.min(...mates.map((o) => near(o, s))) - gap : 0;
    const cost = hurry ? swim * (0.9 + 0.2 * m.r()) : mate * 1.5 + swim * 0.12 + m.r() * 0.8;
    if (!best || cost < best.cost) best = { s, cost };
  }
  return best?.s ?? null;
}

/** 水の中で捕食者に気づいた（lifeFlee.js）：近くの氷・岸へ急いで上がる。空きが無ければ遠ざかる */
const WET = new Set(['swim', 'breathe', 'bottle', 'sink', 'sleep', 'toLand']);
function flee(m, ctx, time) {
  const T = seaThreat(m, ctx, time);
  if (!T) return;
  m.rush = time + 3;
  if (m.st === 'toLand') return;
  const spot = herdSpot(m, spots(m, ctx), true);
  if (spot) {
    claim(m, spot);
    return go(m, 'toLand', 20);
  }
  if (m.st === 'swim' && m.tt < 1.2) return;
  const p = awayFrom(m, ctx, T.p, m.L * 5);
  Object.assign(m, { tx: p.x, tz: p.z, ty: yIn(m, ctx, m.r()), tt: 0, over: false });
  if (m.st !== 'swim') go(m, 'swim', span(m.r, m.S.swim) * 0.5);
}

/** 足場 s と水ぎわのあいだに、陸の仲間が寝ているか（上がるときは、いるあいだ水ぎわで待つ） */
const taken = (m, s) => m.shore.some((o) => o !== m && o.air && [0, 0.5, 1].some((k) => Math.hypot(s.ex + (s.x - s.ex) * k - o.rx, s.ez + (s.z - s.ez) * k - o.rz) < (m.L + o.L) * 0.24));

/** 水へ降りる所：体の近くの足場のうち、降りる先に仲間がいないもの */
function wayOut(m, ctx) {
  const way = (s) => ({ ex: s.ex, ez: s.ez, x: m.x, z: m.z });
  if (!taken(m, way(m.spot))) return m.spot;
  const list = spots(m, ctx).filter((s) => Math.hypot(s.ex - m.x, s.ez - m.z) < m.L * 1.8 && !taken(m, way(s)));
  return list.sort((a, b) => Math.hypot(a.ex - m.x, a.ez - m.z) - Math.hypot(b.ex - m.x, b.ez - m.z))[0];
}

/** いちばん近い魚の群れ（3回に1回） */
function shoal(m, ctx) {
  if (m.r() > 0.35) return null;
  const far = (s) => Math.hypot(s.rx - m.rx, s.rz - m.rz);
  return ctx.schools().filter((s) => threatOf(s, m)).sort((a, b) => far(a) - far(b))[0] ?? null;
}

/** 次の行動 */
function think(m, ctx) {
  const n = m.need;
  if (n.air > 0.8) return go(m, 'breathe', span(m.r, m.S.breathe));
  // アシカの仲間（保護区）：泳いでいるペンギンを見つけると、追いかける。ときどき魚の群れにも突っ込む
  if (ctx.schools && m.beh.hunt > 0 && !(m.chaseAt > m.now) && (m.prize = quarry(m, ctx, 16) ?? shoal(m, ctx))) return go(m, 'chase', span(m.r, [6, 11]));
  const spot = n.dry > 0.25 ? haul(m, ctx) : null;
  const next = choose(m, [
    spot && { st: 'toLand', score: (n.dry * 0.85 + n.tired * 0.15) * m.S.haul },
    { st: 'bottle', score: tiltMax(m, ctx) > 1.2 ? n.tired * 0.95 : 0 },
    { st: 'sleep', score: n.tired * 0.85 * (1 - n.air) },
    { st: 'look', score: n.curious * 0.6 },
    { st: 'swim', score: 0.3 + 0.25 * (1 - n.tired) },
  ]);
  m.nap = false;
  if (next.st === 'toLand') {
    claim(m, spot);
    return go(m, 'toLand', 20);
  }
  if (next.st === 'bottle') {
    m.nap = true; // 顔を出してから、立ったまま眠る
    return go(m, 'breathe', span(m.r, m.S.breathe) * 0.5);
  }
  if (next.st === 'sleep') {
    const p = randXZ(ctx, m);
    Object.assign(m, { tx: p.x, tz: p.z, tt: 0 });
    return go(m, 'sleep', span(m.r, m.S.sleep));
  }
  if (next.st === 'look') n.curious = 0;
  (next.st === 'look' ? peer : aim)(m, ctx);
  return go(m, 'swim', span(m.r, m.S.swim) * 0.85);
}

/** 物や仲間に挟まれて進めない（lifeSkirt.js）：行き先を選び直す */
function reaim(m, ctx) {
  if (m.st === 'toLand') m.t = 0;
  else if (m.st === 'sleep') m.p = 1; // その場で休む
  else aim(m, ctx);
}

export function initSeal(m, ctx, sh) {
  m.reaim = reaim;
  m.S = m.c.seal ?? SEAL[m.c.id] ?? SEAL.gomafuazarashi;
  initUrge(m, SEAL_NEED);
  joinShore(m, ctx);
  m.low = m.fit?.low ?? m.L * 0.12;
  m.arch0 = 0;
  m.wall0 = m.margin;
  m.fits = { swim: m.fit, free: { ...m.fit, roof: undefined } };
  if (ctx.box.whole) Object.assign(m.fits.free = { ...m.fits.free }, landFit(ctx.box.whole)); // 陸まで含めたガラスの内側
  const p = randXZ(ctx, m);
  Object.assign(m, { x: p.x, z: p.z, sh });
  if (depthOf(ctx) < m.L * SHALLOW) {
    m.y = floorY(ctx) + m.low;
    m.fit = m.fits.free;
    return go(m, 'strand', span(m.r, [4, 20]));
  }
  (sh.members ??= []).push(m);
  const spot = ctx.schools ? (m.r() < 0.65 ? herdSpot(m, spots(m, ctx), false) : null) : m.r() < 0.45 ? pickSpot(m, spots(m, ctx), 0.6) : null;
  if (spot) {
    claim(m, spot);
    Object.assign(m, { x: spot.x, y: spot.y + m.low, z: spot.z, air: true, onLand: ctx.box.whole, still: true, margin: m.L * 0.3, fit: m.fits.free });
    return go(m, 'ashore', 0);
  }
  Object.assign(m, startPoint(m, ctx, () => yIn(m, ctx, m.r())));
  aim(m, ctx);
  return go(m, 'swim', span(m.r, m.S.swim) * m.r());
}

export function resetSeal(m, ctx) {
  if (!m.spot) return;
  claim(m, null);
  Object.assign(m, { air: false, onLand: null, still: false, fit: m.fits.swim, margin: m.wall0 });
  aim(m, ctx);
  go(m, 'swim', span(m.r, m.S.swim));
}

const spots = (m, ctx) => {
  // 保護区では、水ぎわの帯だけを細かく調べる（詰めて寝られるように）
  const all = landSpots(m, ctx, { climb: m.S.climb * m.L, deep: m.L * 0.25, flat: 0.34, strip: ctx.schools ? m.L * 2.4 : undefined });
  return all.filter((s) => s.d < Math.max(m.L * 1.4, Math.min(m.L * 2.2, all.near * 1.3))); // 水ぎわに近い足場だけ
};

/** 頭を a だけ起こしたとき、鼻先が水面から少し出る、体の中心の高さ */
const noseUp = (m, ctx, a) => ctx.box.surf + m.L * 0.05 - m.L * 0.5 * Math.sin(a);
/** 水深に収まる、体を起こせる角度の上限 */
const tiltMax = (m, ctx) => Math.asin(clamp((depthOf(ctx) * 0.92) / m.L, 0, 0.985));

function settle(m, dt) {
  m.v = ease(m.v, 0, 2, dt);
  m.x += Math.cos(m.yaw) * m.v * dt;
  m.z -= Math.sin(m.yaw) * m.v * dt;
  m.tail = 0.2;
}

/** 腹ばいで進める向き（体長の0.7倍先まで平らで、置き物も仲間もない）。いまの向きに近いほうから探す。無ければ null */
function clearWay(m, ctx) {
  const y = groundY(ctx, m.x, m.z);
  for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3]) {
    const yaw = m.yaw + a;
    const ok = [0.35, 0.7].every((k) => {
      const x = m.x + Math.cos(yaw) * m.L * k;
      const z = m.z - Math.sin(yaw) * m.L * k;
      return Math.abs(groundY(ctx, x, z) - y) < m.L * 0.1 && !solidPush(ctx.anchors?.solids ?? [], x, m.y, z, m.L * 0.1) && !m.shore.some((o) => o !== m && Math.hypot(o.x - x, o.z - z) < (m.L + o.L) * 0.3);
    });
    if (ok) return { yaw };
  }
  return null;
}

/** 陸での身じろぎ：頭と後ろ足を反らせたり戻したりし、ときどき体を波打たせて少し進む */
function lounge(m, ctx, dt, time) {
  m.still = true;
  m.wait = (m.wait ?? span(m.r, [6, 20])) - dt;
  const moving = m.wait < 0;
  if (moving) {
    // 腹ばいのまま波打って進む（1回ごとに体を縮めて前へ）
    if (!m.crawl) m.crawl = clearWay(m, ctx);
    if (!m.crawl) {
      // どちらへも進めない狭い陸：その場で回らずに寝そべり、早く飽きる
      m.wait = span(m.r, [10, 30]);
      m.need.stay = Math.min(1, m.need.stay + 0.12);
      return;
    }
    m.yaw = turnTo(m.yaw, m.crawl.yaw, 0.5 * dt);
    m.step = (m.step ?? 0) + dt * TAU * 1.6;
    const push = Math.max(0, Math.sin(m.step));
    const nx = m.x + Math.cos(m.yaw) * m.S.scoot * m.L * push * dt;
    const nz = m.z - Math.sin(m.yaw) * m.S.scoot * m.L * push * dt;
    const far = m.L * 0.35;
    const same = Math.abs(groundY(ctx, nx + Math.cos(m.yaw) * far, nz - Math.sin(m.yaw) * far) - groundY(ctx, m.x, m.z)) < m.L * 0.1;
    if (same) (m.x = nx), (m.z = nz);
    else m.wait = -9; // 先が落ちている・登っている：ここで止まる
    m.arch0 = ease(m.arch0, 0.22 * Math.sin(m.step), 10, dt);
    if (m.wait < -3.5) (m.wait = span(m.r, [8, 30])), (m.crawl = null);
  } else {
    // バナナの姿勢：頭と後ろ足を冷たい面から離して反らす
    const k = smooth((Math.sin(time * 0.16 + m.ph) - 0.05) / 0.5);
    m.arch0 = ease(m.arch0, -0.42 * k - 0.04, 1.5, dt);
  }
  m.roll = ease(m.roll, Math.sin(time * 0.07 + m.ph * 2) > 0.7 ? 0.5 : 0, 1.2, dt); // ときどき横倒しに近く傾く
  m.pitch = ease(m.pitch, clamp(slopeAt(ctx, m, m.L * 0.25), -0.3, 0.3), 4, dt);
  glideY(m, groundY(ctx, m.x, m.z) + m.low, m.L, dt);
  m.tail = 0.15;
}

const ST = {
  strand: (m, ctx, dt, time) => lounge(m, ctx, dt, time),
  swim(m, ctx, dt) {
    m.still = false;
    m.arch0 = ease(m.arch0, 0, 4, dt);
    const f = sprintFactor(m, m.beh, dt, m.r) * kickFactor(m, m.beh, dt, 3.2); // 数回振っては滑る
    m.tt += dt;
    if (Math.hypot(m.tx - m.x, m.tz - m.z) < Math.min(m.L * 0.9, Math.max(ctx.box.hx, ctx.box.hz) * 0.35) || m.tt > 14) aim(m, ctx);
    steer(m, ctx, dt, m.tx, m.ty, m.tz, m.cs * (m.hurry ? 2 : f), { turn: Math.max(0.9, (m.v / m.L) * 1.6) });
    m.roll = ease(m.roll, m.over ? Math.PI : 0, 1.6, dt); // 仰向けで泳ぎ、底や周りを見上げるように探る
    m.fit = m.fits.swim;
    if ((m.t -= dt) <= 0 || m.need.air >= 1) think(m, ctx);
  },
  breathe(m, ctx, dt, time) {
    // 頭を斜めに起こして鼻先を出す。終わると、立ったまま眠るか、底へ沈んで休むか、また泳ぐ
    const a = Math.min(0.75, tiltMax(m, ctx));
    const y = noseUp(m, ctx, a);
    m.roll = ease(m.roll, 0, 2.5, dt);
    if (m.p === 0) {
      steer(m, ctx, dt, m.tx, y, m.tz, m.cs * 0.8);
      if (Math.abs(m.y - y) < m.L * 0.2) m.p = 1;
      m.fit = m.y > ctx.box.surf - m.L * 0.4 ? m.fits.free : m.fits.swim;
      if (Math.hypot(m.tx - m.x, m.tz - m.z) < m.L * 0.6) aim(m, ctx);
      return;
    }
    m.fit = m.fits.free;
    settle(m, dt);
    m.still = true;
    m.pitch = ease(m.pitch, a, 2, dt);
    m.y = ease(m.y, y + Math.sin(time * 1.4 + m.ph) * m.L * 0.01, 2.5, dt);
    if ((m.t -= dt) > 0) return;
    if (m.nap && tiltMax(m, ctx) > 1.2) return go(m, 'bottle', span(m.r, m.S.bottle));
    return go(m, 'sink', 2.2);
  },
  bottle(m, ctx, dt, time) {
    const a = Math.min(1.42, tiltMax(m, ctx));
    settle(m, dt);
    m.still = true;
    m.fit = m.fits.free;
    m.pitch = ease(m.pitch, a, 1.2, dt);
    m.yaw += Math.sin(time * 0.11 + m.ph) * 0.12 * dt;
    m.y = ease(m.y, noseUp(m, ctx, a) + Math.sin(time * 0.9 + m.ph) * m.L * 0.018, 1.8, dt);
    if ((m.t -= dt) <= 0) go(m, 'sink', 2.6);
  },
  chase(m, ctx, dt) {
    // 追いかける：相手が陸へ逃げるか、疲れるまで
    const q = m.prize;
    m.still = false;
    m.fit = m.fits.swim;
    m.arch0 = ease(m.arch0, 0, 4, dt);
    m.roll = ease(m.roll, 0, 3, dt);
    steer(m, ctx, dt, q.rx, Math.min(q.ry, ctx.box.surf - m.L * 0.14), q.rz, m.cs * 1.5, { turn: Math.max(1.8, (m.v / m.L) * 1.6) });
    if ((m.t -= dt) > 0 && !q.air && !q.onLand && q.visible !== false) return;
    m.prize = null;
    m.chaseAt = m.now + span(m.r, [40, 90]);
    aim(m, ctx);
    go(m, 'breathe', span(m.r, m.S.breathe));
  },
  sink(m, ctx, dt) {
    // 頭を上にしたまま、しっぽの方から静かに沈んで、向きを変えて泳ぎ出す
    settle(m, dt);
    m.still = true;
    m.y = Math.max(floorY(ctx) + m.low + Math.max(0, Math.sin(m.pitch)) * m.L * 0.45, m.y - m.L * 0.22 * dt);
    m.pitch = ease(m.pitch, 0.1, 0.8, dt);
    if ((m.t -= dt) > 0) return;
    aim(m, ctx);
    think(m, ctx);
  },
  sleep(m, ctx, dt) {
    const y = floorY(ctx) + m.low;
    m.roll = ease(m.roll, 0, 2, dt);
    m.fit = m.fits.swim;
    if (m.p === 0) {
      m.still = false;
      if (steer(m, ctx, dt, m.tx, y + m.L * 0.05, m.tz, m.cs * 0.6) || (m.tt += dt) > 20) m.p = 1;
      return;
    }
    settle(m, dt);
    m.still = true;
    m.pitch = ease(m.pitch, 0, 2, dt);
    m.y = ease(m.y, y, 1.5, dt);
    if ((m.t -= dt) > 0 && m.need.air < 1) return;
    aim(m, ctx);
    go(m, 'breathe', span(m.r, m.S.breathe));
  },
  toLand(m, ctx, dt) {
    const s = m.spot;
    m.still = false;
    m.roll = ease(m.roll, 0, 3, dt);
    const far = Math.hypot(s.ex - m.x, s.ez - m.z);
    m.pass = far < m.L * 1.5; // 水ぎわの浅い坂には、よけずに寄る
    const near = steer(m, ctx, dt, s.ex, ctx.box.surf - m.L * 0.14, s.ez, m.cs * (m.hurry ? 2 : 1), { turn: m.hurry ? 2.6 : 1.8 });
    const up = m.y > ctx.box.surf - m.L * 0.6; // 深い所から、氷を突き抜けて上がらない
    if ((near || (far < m.L * 0.35 && up)) && !taken(m, s)) Object.assign(go(m, 'mount', 0), { from: { x: m.x, y: m.y, z: m.z } });
    else if ((m.t -= dt) <= 0) {
      m.pass = false;
      claim(m, null);
      go(m, 'breathe', span(m.r, m.S.breathe));
    }
  },
  mount(m, ctx, dt) {
    slide(m, ctx, dt, m.from, { x: m.spot.x, y: m.spot.y + m.low, z: m.spot.z }, m.hurry || m.fast ? 1.3 : 2.4, 0.55);
    if (m.p < 1) return;
    Object.assign(m, { wait: span(m.r, [6, 16]), crawl: null, ask: false });
    go(m, 'ashore', 0);
  },
  ashore(m, ctx, dt, time) {
    const { need } = m;
    const bear = bearNear(m, ctx); // 熊が寄って来た：水へ
    if (bear) (m.fast = true), (need.stay = 1);
    if (m.p === 0) {
      lounge(m, ctx, dt, time);
      if (!bear && need.stay >= 1 && lurking(m, ctx, m.spot.ex, m.spot.ez)) need.stay = 0.7; // 水に捕食者がいる間は、陸にとどまる
      if (bear) return void ((m.p = 1), (m.t = 0), (m.ask = false), (m.why = 'bear'));
      if (m.ask || (need.stay >= 1 && need.tired < 0.3)) (m.p = 1), (m.t = 0), (m.ask = false), (m.why = need.stay >= 1 ? 'bored' : 'yield');
      return;
    }
    // 降りる先が空いている水ぎわの方を向いてから、滑り降りる
    if (m.p === 1) {
      const s = wayOut(m, ctx);
      if (!s && (m.t += dt) < 20) return lounge(m, ctx, dt, time);
      if (s) claim(m, s);
      m.p = 2;
    }
    m.arch0 = ease(m.arch0, 0.1 * Math.sin(time * 9), 6, dt);
    m.roll = ease(m.roll, 0, 3, dt);
    glideY(m, groundY(ctx, m.x, m.z) + m.low, m.L, dt);
    const want = Math.atan2(-(m.spot.ez - m.z), m.spot.ex - m.x);
    m.yaw = turnTo(m.yaw, want, (m.fast ? 2.6 : 1.1) * dt);
    if (Math.abs(wrap(want - m.yaw)) < 0.15) Object.assign(go(m, 'slip', 0), { from: { x: m.x, y: m.y, z: m.z } });
  },
  slip(m, ctx, dt) {
    slide(m, ctx, dt, m.from, { x: m.spot.ex, y: Math.max(floorY(ctx) + m.low, ctx.box.surf - m.L * 0.3), z: m.spot.ez }, m.fast ? 0.9 : 1.5, -0.6);
    if (m.p < 1) return;
    m.was = { x: m.spot.x, z: m.spot.z };
    m.fast = false;
    claim(m, null);
    Object.assign(m, { air: false, onLand: null, still: false, margin: m.wall0, fit: m.fits.swim, v: m.cs * 0.6 });
    aim(m, ctx);
    go(m, 'swim', span(m.r, m.S.swim));
  },
};

/** 腹ばいで岩へ乗り上げる・滑り降りる。波打つ動きで進む */
function slide(m, ctx, dt, a, b, dur, lean) {
  m.p = Math.min(1, m.p + dt / dur);
  const k = smooth(m.p);
  Object.assign(m, { air: true, pass: false, onLand: ctx.box.whole, still: true, margin: m.L * 0.3, fit: m.fits.free });
  m.x = a.x + (b.x - a.x) * k;
  m.z = a.z + (b.z - a.z) * k;
  const line = a.y + (b.y - a.y) * smooth(lean > 0 ? m.p * 1.35 : m.p * 1.1 - 0.1);
  // 胸が縁にかかる前に体を持ち上げる（少し先の高さも見る）
  const ahead = groundY(ctx, m.x + Math.cos(m.yaw) * m.L * 0.3, m.z - Math.sin(m.yaw) * m.L * 0.3);
  const lip = lean > 0 ? Math.max(groundY(ctx, m.x, m.z), Math.min(ahead, b.y)) : groundY(ctx, m.x, m.z);
  glideY(m, Math.max(line, lip + m.low * 0.8), m.L * 1.6, dt);
  m.yaw = turnTo(m.yaw, Math.atan2(-(b.z - a.z), b.x - a.x), 3 * dt);
  m.pitch = ease(m.pitch, lean * Math.sin(Math.PI * Math.min(1, m.p * 1.1)), 6, dt);
  m.roll = ease(m.roll, 0, 4, dt);
  m.arch0 = 0.16 * Math.sin(m.p * dur * TAU * 1.1) * Math.sin(Math.PI * m.p);
}

export function seal(m, ctx, dt, time) {
  if (dt <= 0) return;
  urge(m, SEAL_NEED, DOING[m.st] ?? 'swim', dt * (m.S.slow ?? 1));
  m.now = time;
  if (WET.has(m.st)) flee(m, ctx, time);
  m.hurry = (m.rush ?? 0) > time;
  ST[m.st](m, ctx, dt, time);
  clampXZ(m.onLand ?? ctx.box, m, m.margin);
}
