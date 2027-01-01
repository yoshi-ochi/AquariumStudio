import { TAU, clamp, clampXZ, ease, randXZ, smooth, span, sprintFactor, steer, turnTo, wrap, landFit } from './lifeKit.js';
import { choose, initUrge, urge } from './lifeMind.js';
import { arcY, bedY, claim, clearLine, depthOf, farPoint, floorY, glideY, groundY, joinShore, landPath, landSpots, pickSpot, spread, startPoint, stepOnto } from './lifeShore.js';
import { DIVER, DIVER_NEED } from './semiData.js';
import { awayFrom, seaThreat } from './lifeFlee.js';
import { campSpot, colonyOf, colonyStep, seatFirst, shuffleTo } from './lifeColony.js';

// ---- ペンギン：翼で「飛ぶ」ように泳ぎ、水面で休み、陸へ跳び上がって歩く --------------------

/**
 * 状態：swim 泳ぐ → float 水面に腹ばいで浮いて休む／leap 水面を跳ねながら進む／toLand 陸へ向かう → hop 跳び上がる → ashore 歩く・立つ → dive 飛び込む
 * 次の行動は欲求で選ぶ（下の decide）。陸では飽きるまで過ごし、仲間が減ると早く飽きる。冷えて疲れると陸へ、仲間の多い陸を好む。
 * 浅くて泳げない水槽（水深が体長の半分より浅い）では、底をよちよち歩く（walk）。
 * 1羽が飛び込むと、陸の仲間もつられて続く（sh.plunge）。
 */
const SHALLOW = 0.5;

const inLayer = (m, ctx, a, b) => {
  const lo = floorY(ctx) + m.L * 0.16;
  const hi = ctx.box.surf - m.L * 0.16;
  return hi > lo ? lo + (hi - lo) * span(m.r, [a, b]) : (lo + hi) / 2;
};

function aim(m, ctx, a = 0.1, b = 0.95) {
  // 水槽の反対側へ大きく回る（近くの点では、速さのわりに小回りになる）
  const p = farPoint(m, ctx, 4, () => inLayer(m, ctx, a, b));
  Object.assign(m, { tx: p.x, tz: p.z, ty: p.y, tt: 0 });
}

const go = (m, st, t) => Object.assign(m, { st, t, p: 0 });

/** 次の点へ向き直す、手前の距離。小さな水槽では、選んだ点がいつも近くて毎フレーム選び直すのを防ぐ */
const near = (m, ctx) => Math.min(m.L * 1.1, Math.max(ctx.box.hx, ctx.box.hz) * 0.35);

/** 物や仲間に挟まれて進めない（lifeSkirt.js）：行き先を選び直す */
function reaim(m, ctx) {
  if (m.st === 'walk') (m.gx = m.x), (m.gz = m.z);
  else if (m.st === 'toLand') m.t = 0;
  else aim(m, ctx);
}

export function initDiver(m, ctx, sh) {
  const S = DIVER[m.c.id] ?? DIVER.humboldt;
  const { box } = ctx;
  Object.assign(m, { S, reaim });
  initUrge(m, DIVER_NEED);
  joinShore(m, ctx);
  (sh.members ??= []).push(m);
  m.pose = { a: 0, b: 0, amp: 0, ph: m.r() * TAU };
  const L = m.L;
  m.fits = { swim: { ...m.fit, fore: L * 0.56, aft: L * 0.5, wide: L * 0.16, roof: L * 0.12 }, flat: { ...m.fit, fore: L * 0.56, aft: L * 0.5, wide: L * 0.16, roof: undefined }, land: { ...m.fit, fore: L * 0.2, aft: L * 0.2, wide: L * 0.16, roof: undefined } };
  // 陸では、水と陸を合わせた範囲のガラスの内側に収める
  if (box.whole) Object.assign(m.fits.land, landFit(box.whole));
  const wall = m.margin;
  m.margin = L * 0.22;
  m.wading = depthOf(ctx) < L * SHALLOW;
  // 小さな水槽で目まぐるしくならないよう、端から端まで2秒以上かける
  m.cs = Math.max(0.002, Math.min(m.cs, (box.hx + box.hz) / 2));
  const p = randXZ(ctx, m);
  Object.assign(m, { x: p.x, z: p.z, yaw0: m.yaw, step: 0 });
  if (m.wading) {
    m.fit = m.fits.land;
    m.stand = 1;
    m.y = floorY(ctx);
    go(m, 'walk', span(m.r, [1, 6]));
    return;
  }
  m.wall0 = wall;
  m.margin = wall;
  clampXZ(box, m, m.margin);
  m.stand = 0;
  m.fit = m.fits.swim;
  // 保護区の広い陸では、同じ種が1つの群れになって立つ（lifeColony.js）
  const C = colonyOf(m, ctx, sh, edges(m, ctx));
  const own = C && m.r() < 0.78 ? seatFirst(m, C) : null;
  const spot = C ? own && campSpot(own.x, groundY(ctx, own.x, own.z), own.z) : m.r() < 0.5 && pickSpot(m, spots(m, ctx));
  if (spot) {
    claim(m, spot);
    Object.assign(m, { x: spot.x, y: spot.y, z: spot.z, stand: 1, air: true, onLand: box.whole, fit: m.fits.land, margin: L * 0.22, gx: spot.x, gz: spot.z, wait: span(m.r, [1, 8]) });
    go(m, 'ashore', Infinity);
  } else {
    Object.assign(m, startPoint(m, ctx, () => inLayer(m, ctx, 0.2, 0.9)));
    aim(m, ctx);
    go(m, 'swim', span(m.r, S.swim) * m.r());
  }
}

/** 置き物が動いた：陸にいた・向かっていた個体は、その場から水へ戻る */
export function resetDiver(m, ctx) {
  if (m.wading || !m.spot) return;
  claim(m, null);
  Object.assign(m, { air: false, onLand: null, fit: m.fits.swim, margin: m.wall0 });
  aim(m, ctx);
  go(m, 'swim', span(m.r, m.S.swim));
}

/** 歩く。着いたら true。重心を左右の足へ乗せ替えるので、体が振り子のように揺れる。k は速さの倍率 */
function waddle(m, dt, gx, gz, k = 1) {
  const S = m.S;
  const dx = gx - m.x;
  const dz = gz - m.z;
  const d = Math.hypot(dx, dz);
  const there = d < m.L * 0.06;
  const want = Math.atan2(-dz, dx);
  if (!there) m.yaw = turnTo(m.yaw, want, 2.2 * dt);
  const off = there ? 0 : Math.abs(wrap(want - m.yaw));
  // 体の向いている方へだけ歩く。大きくずれている間は、その場で足踏みして向き直る
  m.v = ease(m.v, there ? 0 : S.walk * k * m.L * Math.max(0, Math.cos(Math.min(off * 1.4, Math.PI / 2))), 5, dt);
  const s = Math.min(m.v * dt, d);
  m.x += Math.cos(m.yaw) * s;
  m.z -= Math.sin(m.yaw) * s;
  if (m.bump > 1) (m.bump = 0), (m.gx = m.x), (m.gz = m.z); // 仲間に行く手をふさがれた：ここで立ち止まる
  const move = clamp(m.v / (S.walk * m.L), 0, 1);
  m.step += (Math.PI * Math.max(m.v, off > 0.1 ? S.walk * m.L * 0.5 : 0) * dt) / (S.step * m.L);
  m.roll = ease(m.roll, Math.sin(m.step) * S.rock * Math.max(move, off > 0.1 ? 0.5 : 0), 12, dt);
  m.pitch = ease(m.pitch, -0.06 * move, 4, dt);
  Object.assign(m.pose, { amp: S.step * Math.max(move, off > 0.1 ? 0.4 : 0), ph: m.step });
  return there;
}

/** 群れの中で、列を作って歩く・立つ（保護区。lifeColony.js）。群れの動きをしていなければ false */
function troop(m, ctx, dt, time) {
  const g = colonyStep(m, ctx, dt, time, edges(m, ctx));
  if (!g) return false;
  const d = Math.hypot(g.x - m.x, g.z - m.z);
  // 立っている間は、少し押されたくらいでは歩き直さない
  const still = m.rest ? d < m.L * 0.3 : d < m.L * 0.08;
  m.rest = still;
  if (still) {
    m.v = ease(m.v, 0, 5, dt);
    m.pitch = ease(m.pitch, 0, 4, dt);
    if (g.yaw === undefined || !shuffleTo(m, g.yaw, dt)) (m.pose.amp = ease(m.pose.amp, 0, 6, dt)), (m.roll = ease(m.roll, 0, 5, dt));
  } else waddle(m, dt, g.x, g.z, g.k);
  m.bump = 0;
  (m.gx = m.x), (m.gz = m.z);
  if (m.spot) (m.spot.x = g.x), (m.spot.z = g.z);
  m.stand = ease(m.stand, 1, 8, dt);
  m.pose.a = ease(m.pose.a, 0, 6, dt);
  return true;
}

/** 陸・浅い底で、立ち止まっては歩く */
function strut(m, ctx, dt, next) {
  if (waddle(m, dt, m.gx ?? m.x, m.gz ?? m.z)) {
    m.wait = (m.wait ?? 0) - dt;
    if (m.wait <= 0) {
      const p = next();
      if (p) (m.gx = p.x), (m.gz = p.z);
      m.wait = span(m.r, [2, 11]);
    }
  }
  m.stand = ease(m.stand, 1, 8, dt);
  m.pose.a = ease(m.pose.a, 0, 6, dt);
}

/** 水の中の体の使い方：翼を打つ・滑る、曲がるとき内側へ傾く */
function wings(m, dt, on, hz = 1) {
  const S = m.S;
  m.stand = ease(m.stand, 0, 6, dt);
  const P = m.pose;
  P.a = ease(P.a, 1, 6, dt);
  P.amp = ease(P.amp, S.beat * on, 5, dt);
  P.ph = (P.ph + TAU * S.flap * hz * dt) % TAU;
  const w = wrap(m.yaw - m.yaw0) / Math.max(dt, 1e-3);
  m.roll = ease(m.roll, clamp(-w * 0.4, -0.9, 0.9), 4, dt);
}

// 保護区の広い陸では、水ぎわの帯だけを細かく調べる（奥の居場所は lifeColony.js が決める）
const spots = (m, ctx) => landSpots(m, ctx, { climb: m.S.climb * m.L, deep: m.L * 0.35, strip: ctx.schools ? Math.max(m.L * 3, 1.2) : undefined });
/** 跳び上がる・飛び込むのは水ぎわの足場だけ（奥へは歩いて行く） */
const EDGE = 1.2;
/** 水ぎわまでの距離の上限。坂はなだらかなぶん、いちばん近い足場でも水ぎわから離れる */
const reach = (all) => Math.max(all.L * EDGE, Math.min(all.L * 2.2, all.near * 1.3));
const edges = (m, ctx) => {
  const all = spots(m, ctx);
  return all.filter((s) => s.d < reach(all));
};
const leapTime = (m, a, b) => 0.55 + (0.22 * Math.hypot(b.x - a.x, b.z - a.z) + 0.2 * Math.abs((b.y ?? a.y) - a.y)) / m.L;

/** 仲間のうち、陸にいる（on が false なら。true なら水にいる）割合 */
function away(m, on) {
  const mates = m.sh.members;
  if (mates.length < 2) return 0;
  let k = 0;
  for (const o of mates) if (o !== m && (o.st === 'ashore') !== on) k++;
  return k / (mates.length - 1);
}

const DOING = { ashore: 'land', hop: 'land', float: 'float', leap: 'leap' };

/** 次に何をするか */
function decide(m, ctx) {
  const { S, need: n } = m;
  const { box } = ctx;
  const spot = n.cold > 0.2 ? pickSpot(m, edges(m, ctx)) : null;
  const wide = S.leaps && Math.max(box.hx, box.hz) > m.L * 2.2 && depthOf(ctx) > m.L * 0.8;
  const next = choose(m, [
    spot && { st: 'land', score: n.cold * 0.85 + n.tired * 0.3 + away(m, false) * 0.25 },
    { st: 'float', score: 0.1 + n.tired * 0.75 },
    wide && { st: 'leap', score: n.play * 0.8 * (1 - 0.6 * n.tired) },
    { st: 'swim', score: 0.2 + 0.35 * (1 - n.tired) },
  ]);
  if (next.st === 'land') {
    claim(m, spot);
    return go(m, 'toLand', 14);
  }
  if (next.st === 'leap') {
    aim(m, ctx);
    const d = Math.hypot(m.tx - m.x, m.tz - m.z);
    if (d > m.L * 3 && clearLine(m, ctx, m.tx, box.surf - m.L * 0.2, m.tz)) return Object.assign(go(m, 'leap', 10), { run: 0, y1: m.y });
  }
  if (next.st === 'float') return go(m, 'float', span(m.r, S.float));
  aim(m, ctx);
  return go(m, 'swim', span(m.r, S.swim) * 0.7);
}

/** 水の中で捕食者に追われたら（保護区。lifeFlee.js）：いちばん近い岸へ、水面を跳ねながら逃げる。上がれる所が無ければ遠ざかる */
function flee(m, ctx, time) {
  const T = seaThreat(m, ctx, time);
  if (!T) return;
  m.rush = time + 3;
  if (m.spot) return; // もう陸へ向かっている
  const spot = pickSpot(m, edges(m, ctx), 0.3);
  if (!spot) {
    if (m.st === 'swim' && m.tt < 1) return;
    const p = awayFrom(m, ctx, T.p, m.L * 8);
    Object.assign(m, { tx: p.x, tz: p.z, ty: inLayer(m, ctx, 0.3, 0.95), tt: 0 });
    return m.st === 'swim' ? undefined : go(m, 'swim', span(m.r, m.S.swim) * 0.5);
  }
  claim(m, spot);
  const d = Math.hypot(spot.ex - m.x, spot.ez - m.z);
  if (m.S.leaps && m.st !== 'leap' && d > m.L * 6 && clearLine(m, ctx, spot.ex, ctx.box.surf - m.L * 0.2, spot.ez)) return Object.assign(go(m, 'leap', 12), { tx: spot.ex, tz: spot.ez, run: 0, y1: m.y });
  if (m.st === 'leap') return Object.assign(m, { tx: spot.ex, tz: spot.ez, t: 12 });
  go(m, 'toLand', 14);
}
const WET = new Set(['swim', 'float', 'leap', 'toLand']);

const ST = {
  walk(m, ctx, dt) {
    strut(m, ctx, dt, () => randXZ(ctx, m, { x: m.x, z: m.z }, m.L * 3));
    m.y = floorY(ctx);
  },
  swim(m, ctx, dt) {
    const f = sprintFactor(m, m.beh, dt, m.r);
    m.darted = false;
    m.glide = (m.glide ?? 0) - dt;
    if (m.glide < -span(m.r, [3, 9])) m.glide = span(m.r, [0.5, 1.3]); // ときどき翼を止めて滑る
    const slide = m.glide > 0 && f < 1.2;
    // 着く手前で次の点へ向き直し、止まらずに回り続ける
    m.tt += dt;
    if (Math.hypot(m.tx - m.x, m.tz - m.z) < near(m, ctx) || m.tt > 9) aim(m, ctx);
    const R = clamp(Math.min(ctx.box.hx, ctx.box.hz) * 0.5, m.L * 0.35, m.L * 1.2); // 曲がりの半径
    steer(m, ctx, dt, m.tx, m.ty, m.tz, m.cs * (m.hurry ? 2 : f * (slide ? 0.75 : 1)), { turn: Math.max(1.2, m.v / R) });
    wings(m, dt, slide ? 0.08 : 1, 0.7 + 0.3 * f);
    m.fit = m.fits.swim;
    if ((m.t -= dt) <= 0) decide(m, ctx);
  },
  float(m, ctx, dt, time) {
    const top = ctx.box.surf - m.L * 0.085; // 体の中心。羽の空気で浮き、背と頭だけが水面から出る
    if (m.p === 0) {
      // 浮き上がる
      if (steer(m, ctx, dt, m.tx, top, m.tz, m.cs * 0.6) || m.y > top - m.L * 0.12) m.p = 1;
      wings(m, dt, 0.4, 0.6);
      m.fit = m.y > ctx.box.surf - m.L * 0.25 ? m.fits.flat : m.fits.swim;
      return;
    }
    m.fit = m.fits.flat;
    m.yaw += Math.sin(time * 0.3 + m.ph) * 0.25 * dt;
    m.v = ease(m.v, m.cs * 0.06, 2, dt);
    m.x += Math.cos(m.yaw) * m.v * dt;
    m.z -= Math.sin(m.yaw) * m.v * dt;
    spread(m, m.sh.members.filter((o) => o.st === 'float'), 0.75, dt * 2);
    m.y = ease(m.y, top + Math.sin(time * 1.7 + m.ph) * m.L * 0.008, 3, dt);
    m.pitch = ease(m.pitch, 0.14, 3, dt);
    wings(m, dt, 0.1, 0.3);
    // 羽づくろい：体を左右へ倒して、腹や脇をくちばしで整える
    m.roll = ease(m.roll, Math.sin(time * 0.5 + m.ph) > 0.75 ? 0.7 : Math.sin(time * 1.3 + m.ph) * 0.06, 2, dt);
    if ((m.t -= dt) <= 0) {
      aim(m, ctx, 0.05, 0.5);
      go(m, 'swim', span(m.r, m.S.swim));
    }
  },
  leap(m, ctx, dt) {
    // 速く泳ぎながら、息つぎのために水面を低く跳び越える。1回に体長の約4倍進み、空中は3割。跳び出す角度は約32°
    const { surf } = ctx.box;
    const { L } = m;
    const v = m.cs * (m.hurry ? 2.2 : 1.5);
    steer(m, ctx, dt, m.tx, m.y, m.tz, v, { turn: 1.2 });
    m.run += m.v * dt;
    const q = (m.run / (L * 4)) % 1;
    const up = 0.3;
    const u = q < up ? q / up : (q - up) / (1 - up);
    const y = q < up ? surf + L * 0.19 * 4 * u * (1 - u) : surf - L * 0.4 * Math.sin(Math.PI * u);
    const k = smooth(m.run / (L * 1.2));
    const was = m.y1;
    m.y1 = y;
    glideY(m, ease(m.y, y, 4 + 20 * k, dt), L * 4.5, dt);
    m.pitch = ease(m.pitch, clamp(Math.atan2((y - was) / Math.max(dt, 1e-3), Math.max(m.v, 1e-3)), -0.8, 0.8), 14, dt);
    m.air = m.y > surf - L * 0.12;
    m.fit = m.fits.flat;
    wings(m, dt, q < up ? 0.05 : 1, 1.2);
    if (Math.hypot(m.tx - m.x, m.tz - m.z) < L * 1.2 || (m.t -= dt) <= 0) {
      if (m.y > surf) return; // 空中では終えない
      m.air = false;
      if (m.spot) return void go(m, 'toLand', 14); // 岸へ逃げてきた
      aim(m, ctx, 0.2, 0.7);
      go(m, 'swim', span(m.r, m.S.swim) * 0.5);
    }
  },
  toLand(m, ctx, dt) {
    const s = m.spot;
    const far = Math.hypot(s.ex - m.x, s.ez - m.z);
    m.pass = far < m.L * 1.5; // 水ぎわの浅い坂には、よけずに寄る
    const near = steer(m, ctx, dt, s.ex, Math.max(bedY(ctx, s.ex, s.ez) + m.L * 0.16, ctx.box.surf - m.L * 0.45), s.ez, m.cs * (m.hurry ? 2.2 : 1.15), { turn: Math.max(2, (m.v / m.L) * 2) });
    wings(m, dt, 1, 1.15);
    m.fit = m.fits.swim;
    if (near || far < m.L * 0.4) Object.assign(go(m, 'hop', 0), { from: { x: m.x, y: m.y, z: m.z }, dur: leapTime(m, m, s) });
    else if ((m.t -= dt) <= 0) {
      m.pass = false;
      claim(m, null);
      go(m, 'float', span(m.r, m.S.float));
    }
  },
  hop(m, ctx, dt) {
    // 水の中で勢いをつけ、弧を描いて足から降りる
    const s = m.spot;
    const a = m.from;
    m.p = Math.min(1, m.p + dt / m.dur);
    m.air = true;
    m.pass = false;
    m.onLand = ctx.box.whole;
    m.margin = m.L * 0.22;
    m.fit = m.fits.land;
    m.x = a.x + (s.x - a.x) * m.p;
    m.z = a.z + (s.z - a.z) * m.p;
    m.y = arcY(a.y, s.y, m.L * 0.22, m.p);
    m.yaw = turnTo(m.yaw, Math.atan2(-(s.z - a.z), s.x - a.x), 8 * dt);
    m.pitch = 0.9 * (1 - smooth(m.p / 0.8));
    m.stand = smooth((m.p - 0.3) / 0.6);
    m.pose.a = 1 - m.stand;
    m.pose.amp = ease(m.pose.amp, 0.1, 8, dt);
    m.roll = ease(m.roll, 0, 8, dt);
    if (m.p >= 1) {
      Object.assign(m, { stand: 1, v: 0, gx: s.x, gz: s.z, wait: span(m.r, [1.5, 5]) });
      m.did = 'land';
      (m.out = false), (m.rest = false), (m.rank = undefined);
      if (m.sh.colony) claim(m, campSpot(s.x, s.y, s.z));
      go(m, 'ashore', Infinity);
    }
  },
  ashore(m, ctx, dt, time) {
    if (troop(m, ctx, dt, time)) {
      stepOnto(m, ctx, dt);
      return void (m.air = true);
    }
    const all = spots(m, ctx);
    strut(m, ctx, dt, () => {
      // 近くの空いた足場へ（あいだに段差や水が無い、続いた所だけ。並べた陸のブロックは渡って行ける）
      const near = all.filter((s) => Math.hypot(s.x - m.x, s.z - m.z) < Math.max(m.L * 0.7, all.gap * 1.6) && landPath(m, ctx, s.x, s.z));
      const s = near.length > 1 ? pickSpot(m, near) : null;
      if (s) claim(m, s);
      else m.need.stay = Math.min(1, m.need.stay + 0.06); // 歩く所が無い狭い陸では、早く飽きる
      return s;
    });
    stepOnto(m, ctx, dt);
    m.air = true;
    // 仲間が飛び込むと、つられて続く
    if (m.sh.plunge > (m.heard ?? 0)) {
      m.heard = m.sh.plunge;
      if (time - m.sh.plunge < 2 && m.r() < 0.7) m.t = Math.min(m.t, span(m.r, [0.6, 5]));
    }
    if (m.t === Infinity && (m.need.stay >= 1 || m.bump > 1.5)) m.t = 0;
    if ((m.t -= dt) > 0) return;
    // 奥にいたら水ぎわまで歩き、水の方を向いてから飛び込む
    if (m.spot.d >= reach(all)) {
      const e = edges(m, ctx).filter((s) => landPath(m, ctx, s.x, s.z)).sort((p, q) => Math.hypot(p.x - m.x, p.z - m.z) - Math.hypot(q.x - m.x, q.z - m.z))[0];
      if (e) claim(m, e);
      else (m.t = Infinity), (m.need.stay = 0.4);
      (m.gx = m.spot.x), (m.gz = m.spot.z), (m.wait = 9);
      return;
    }
    const s = m.spot;
    if (Math.hypot(s.x - m.x, s.z - m.z) > m.L * 0.1 && m.t > -15) return void ((m.gx = s.x), (m.gz = s.z), (m.wait = 9));
    const want = Math.atan2(-(s.ez - m.z), s.ex - m.x);
    (m.gx = m.x), (m.gz = m.z), (m.wait = 1);
    m.yaw = turnTo(m.yaw, want, 3 * dt);
    m.pose.amp = m.S.step * 0.5;
    m.step += 9 * dt;
    m.pose.ph = m.step;
    if (Math.abs(wrap(want - m.yaw)) > 0.1) return;
    m.sh.plunge = time;
    m.heard = time;
    Object.assign(go(m, 'dive', 0), { from: { x: m.x, y: m.y, z: m.z }, dur: leapTime(m, m, { x: s.ex, z: s.ez }) });
  },
  dive(m, ctx, dt) {
    // 体を前へ倒し、頭から水へ
    const s = m.spot;
    const a = m.from;
    const to = Math.max(floorY(ctx) + m.L * 0.2, ctx.box.surf - m.L * 0.35);
    m.p = Math.min(1, m.p + dt / m.dur);
    m.x = a.x + (s.ex - a.x) * m.p;
    m.z = a.z + (s.ez - a.z) * m.p;
    m.y = arcY(a.y, to, m.L * 0.16, m.p);
    m.stand = 1 - smooth(m.p / 0.55);
    m.pose.a = 1 - m.stand;
    m.pose.amp = ease(m.pose.amp, 0.05, 8, dt);
    m.pitch = -0.75 * smooth(m.p / 0.6);
    m.roll = ease(m.roll, 0, 8, dt);
    if (m.p < 1) return;
    claim(m, null);
    Object.assign(m, { air: false, onLand: null, margin: m.wall0, fit: m.fits.swim, stand: 0, v: m.cs });
    aim(m, ctx, 0.05, 0.5);
    go(m, 'swim', span(m.r, m.S.swim));
  },
};

export function diver(m, ctx, dt, time) {
  if (dt <= 0) return;
  const st = DOING[m.st] ?? 'swim';
  urge(m, DIVER_NEED, st, dt);
  if (m.st === 'ashore') m.need.stay = Math.min(1, m.need.stay + (dt / DIVER_NEED.stay.land) * away(m, true) * 0.8); // 仲間が水にいると、自分も行きたくなる
  if (WET.has(m.st)) flee(m, ctx, time);
  m.hurry = (m.rush ?? 0) > time;
  ST[m.st](m, ctx, dt, time);
  m.yaw0 = m.yaw;
  clampXZ(m.onLand ?? ctx.box, m, m.margin);
}
