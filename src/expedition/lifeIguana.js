import { clamp, clampXZ, ease, randXZ, smooth, span, steer, turnTo, wrap } from './lifeKit.js';
import { claim, depthOf, farPoint, floorY, glideY, groundY, joinShore, landSpots, pickSpot, slopeAt, startPoint, stepOnto } from './lifeShore.js';

// ---- ウミイグアナ：ふだんは地面や岩の上で4本あしで立って休み、ときどき歩く・泳ぐ --------------

/**
 * 状態：rest 立って休む → walk 歩く／swim あしを体側にたたみ、尾と胴をくねらせて泳ぐ → settle 底へ降りて立つ
 *       陸のある水槽・水面から出た岩があるとき：toLand 泳いで向かう → mount 上がる → ashore 日光浴 → slip 水へ戻る
 * 姿勢 m.pose.a は 0（陸で立つ）→ 1（泳ぐ）。陸にいる割合と時間は、水槽で一通り見えるように決めた値（実測ではない）。
 */
const SHALLOW = 0.45; // 水深が体長のこの倍より浅いと泳がない
const WALK = 0.12; // 歩く速さ（体長/秒）

const go = (m, st, t) => Object.assign(m, { st, t, p: 0 });
const yIn = (m, ctx) => {
  const lo = floorY(ctx) + m.L * 0.12;
  return lo + Math.max(0, ctx.box.surf - m.L * 0.2 - lo) * span(m.r, m.beh.layer);
};
const spots = (m, ctx) => landSpots(m, ctx, { climb: m.L * 0.5, deep: m.L * 0.25, flat: 0.3 });

function aim(m, ctx) {
  const p = farPoint(m, ctx, 3, () => yIn(m, ctx));
  Object.assign(m, { tx: p.x, tz: p.z, ty: p.y, tt: 0 });
}

/** 近くの、段差の小さい所へ歩いて行く */
function stroll(m, ctx) {
  const p = randXZ(ctx, m, { x: m.x, z: m.z }, m.L * 3);
  Object.assign(m, { gx: p.x, gz: p.z });
  go(m, 'walk', 20);
}

/** 物や仲間に挟まれて進めない：行き先を選び直す */
function reaim(m, ctx) {
  if (m.st === 'walk' || m.st === 'settle') go(m, 'rest', span(m.r, [2, 6]));
  else if (m.st === 'toLand') m.t = 0;
  else aim(m, ctx);
}

export function initIguana(m, ctx) {
  Object.assign(m, { reaim, pose: { a: 0, b: 0, amp: 0, ph: 0 }, arch0: 0, still: true, tail: 0 });
  joinShore(m, ctx);
  m.fits = { swim: m.fit, land: m.fit && { ...m.fit, roof: undefined } };
  if (ctx.box.whole && m.fits.land) Object.assign(m.fits.land, { cx: 0, gx: ctx.box.whole.hx });
  m.wall0 = m.margin;
  const spot = m.r() < 0.5 ? pickSpot(m, spots(m, ctx), 0.6) : null;
  if (spot) {
    claim(m, spot);
    Object.assign(m, { x: spot.x, y: spot.y, z: spot.z, air: true, onLand: ctx.box.whole, fit: m.fits.land });
    return go(m, 'ashore', span(m.r, [20, 70]) * m.r());
  }
  const p = startPoint(m, ctx, () => floorY(ctx) + m.L * 0.2);
  Object.assign(m, { x: p.x, z: p.z, y: groundY(ctx, p.x, p.z) });
  return go(m, 'rest', span(m.r, [5, 30]) * m.r());
}

export function resetIguana(m, ctx) {
  if (!m.spot) return;
  claim(m, null);
  Object.assign(m, { air: false, onLand: null, fit: m.fits.swim, margin: m.wall0 });
  aim(m, ctx);
  go(m, 'swim', span(m.r, [10, 25]));
}

/** 底の近くでは頭や尾が砂へ刺さらないよう、上下の傾きを抑える */
function keepLevel(m, ctx) {
  const lim = Math.asin(clamp((m.y - groundY(ctx, m.x, m.z)) / (m.L * 0.55), 0, 0.8));
  m.pitch = clamp(m.pitch, -lim, lim);
}

/** 立っている・歩いているときの体 */
function onFeet(m, ctx, dt) {
  m.pose.a = ease(m.pose.a, 0, 3, dt);
  m.pitch = ease(m.pitch, clamp(slopeAt(ctx, m, m.L * 0.25), -0.35, 0.35), 4, dt);
  m.roll = ease(m.roll, 0, 4, dt);
  m.still = true;
  m.tail = 0;
}

const ST = {
  rest(m, ctx, dt) {
    onFeet(m, ctx, dt);
    m.v = 0;
    stepOnto(m, ctx, dt);
    if ((m.t -= dt) > 0) return;
    const u = m.r();
    const deep = depthOf(ctx) > m.L * SHALLOW;
    const spot = deep && u > 0.75 ? pickSpot(m, spots(m, ctx), 0.6) : null;
    if (spot) return (claim(m, spot), go(m, 'toLand', 20));
    if (deep && u > 0.55) return (aim(m, ctx), go(m, 'swim', span(m.r, [10, 25])));
    return u > 0.2 ? stroll(m, ctx) : go(m, 'rest', span(m.r, [8, 30]));
  },
  walk(m, ctx, dt) {
    onFeet(m, ctx, dt);
    const dx = m.gx - m.x;
    const dz = m.gz - m.z;
    const d = Math.hypot(dx, dz);
    const want = Math.atan2(-dz, dx);
    m.yaw = turnTo(m.yaw, want, 1.2 * dt);
    m.v = ease(m.v, Math.abs(wrap(want - m.yaw)) > 0.6 ? 0 : WALK * m.L, 3, dt);
    const s = Math.min(m.v * dt, d);
    const x = m.x + Math.cos(m.yaw) * s;
    const z = m.z - Math.sin(m.yaw) * s;
    const tall = Math.abs(groundY(ctx, x + Math.cos(m.yaw) * m.L * 0.35, z - Math.sin(m.yaw) * m.L * 0.35) - m.y) > m.L * 0.3;
    if (!tall) Object.assign(m, { x, z });
    stepOnto(m, ctx, dt);
    if (tall || d < m.L * 0.15 || (m.t -= dt) <= 0) go(m, 'rest', span(m.r, [6, 25]));
  },
  swim(m, ctx, dt) {
    m.still = false;
    m.pose.a = ease(m.pose.a, 1, 2.5, dt);
    m.roll = ease(m.roll, 0, 3, dt);
    m.tt += dt;
    if (Math.hypot(m.tx - m.x, m.tz - m.z) < Math.min(m.L * 0.9, Math.max(ctx.box.hx, ctx.box.hz) * 0.35) || m.tt > 12) aim(m, ctx);
    steer(m, ctx, dt, m.tx, m.ty, m.tz, m.cs, { turn: 1.4 });
    keepLevel(m, ctx);
    if ((m.t -= dt) > 0) return;
    const spot = m.r() < 0.5 ? pickSpot(m, spots(m, ctx), 0.6) : null;
    if (spot) return (claim(m, spot), go(m, 'toLand', 20));
    const p = randXZ(ctx, m, { x: m.x, z: m.z }, m.L * 2.5);
    Object.assign(m, { gx: p.x, gz: p.z });
    go(m, 'settle', 12);
  },
  settle(m, ctx, dt) {
    m.still = false;
    const y = groundY(ctx, m.gx, m.gz);
    steer(m, ctx, dt, m.gx, y, m.gz, m.cs * 0.7, { turn: 1.4 });
    keepLevel(m, ctx);
    const h = m.y - groundY(ctx, m.x, m.z);
    m.pose.a = ease(m.pose.a, smooth(h / (m.L * 0.35)), 4, dt); // 地面が近づくと、あしを下ろす
    if (h < m.L * 0.04 || (m.t -= dt) <= 0) go(m, 'rest', span(m.r, [10, 40]));
  },
  toLand(m, ctx, dt) {
    const s = m.spot;
    m.still = false;
    m.pose.a = ease(m.pose.a, 1, 2.5, dt);
    const far = Math.hypot(s.ex - m.x, s.ez - m.z);
    m.pass = far < m.L * 1.5; // 水ぎわの浅い坂には、よけずに寄る
    const near = steer(m, ctx, dt, s.ex, ctx.box.surf - m.L * 0.14, s.ez, m.cs, { turn: 1.8 });
    if (near || far < m.L * 0.35) Object.assign(go(m, 'mount', 0), { from: { x: m.x, y: m.y, z: m.z } });
    else if ((m.t -= dt) <= 0) {
      m.pass = false;
      claim(m, null);
      aim(m, ctx);
      go(m, 'swim', span(m.r, [8, 18]));
    }
  },
  mount(m, ctx, dt) {
    climb(m, ctx, dt, m.from, m.spot, 0);
    if (m.p >= 1) go(m, 'ashore', span(m.r, [30, 90]));
  },
  ashore(m, ctx, dt) {
    onFeet(m, ctx, dt);
    m.v = 0;
    stepOnto(m, ctx, dt);
    if ((m.t -= dt) > 0) return;
    const want = Math.atan2(-(m.spot.ez - m.z), m.spot.ex - m.x);
    m.yaw = turnTo(m.yaw, want, 1.1 * dt);
    if (Math.abs(wrap(want - m.yaw)) < 0.15) Object.assign(go(m, 'slip', 0), { from: { x: m.x, y: m.y, z: m.z } });
  },
  slip(m, ctx, dt) {
    const to = { x: m.spot.ex, z: m.spot.ez };
    clampXZ(ctx.box, to, m.wall0); // 泳ぎ出す所は水槽の内側（戻ったあとにガラスの余白へ押し戻されないように）
    climb(m, ctx, dt, m.from, { ...to, y: Math.max(floorY(ctx) + m.L * 0.1, ctx.box.surf - m.L * 0.3) }, 1);
    if (m.p < 1) return;
    claim(m, null);
    Object.assign(m, { air: false, onLand: null, still: false, margin: m.wall0, fit: m.fits.swim, v: m.cs * 0.6 });
    aim(m, ctx);
    go(m, 'swim', span(m.r, [10, 25]));
  },
};

/** 岩へ上がる・水へ降りる。pose は移った先の姿勢（0 陸・1 泳ぐ） */
function climb(m, ctx, dt, a, b, pose) {
  m.p = Math.min(1, m.p + dt / 2.2);
  const k = smooth(m.p);
  Object.assign(m, { air: true, pass: false, onLand: ctx.box.whole, still: true, tail: 0, margin: m.L * 0.3, fit: m.fits.land });
  m.x = a.x + (b.x - a.x) * k;
  m.z = a.z + (b.z - a.z) * k;
  // 上がるときは縁の手前で体を持ち上げ、降りるときは縁を越えてから下げる。高さは速さを抑えて近づける（縁で跳ばないように）
  const line = a.y + (b.y - a.y) * smooth(pose ? m.p * 1.6 - 0.6 : m.p * 1.6);
  const ahead = groundY(ctx, m.x + Math.cos(m.yaw) * m.L * 0.4, m.z - Math.sin(m.yaw) * m.L * 0.4);
  const lip = pose ? groundY(ctx, m.x, m.z) : Math.max(groundY(ctx, m.x, m.z), Math.min(ahead, b.y));
  glideY(m, Math.max(line, lip), m.L * 1.6, dt);
  m.yaw = turnTo(m.yaw, Math.atan2(-(b.z - a.z), b.x - a.x), 3 * dt);
  m.pitch = ease(m.pitch, (pose ? -1 : 1) * 0.35 * Math.sin(Math.PI * m.p), 6, dt);
  m.pose.a = ease(m.pose.a, pose, 3, dt);
}

export function iguana(m, ctx, dt) {
  if (dt <= 0) return;
  ST[m.st](m, ctx, dt);
  clampXZ(m.onLand ?? ctx.box, m, m.margin);
}
