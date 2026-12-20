import { TAU, clamp, clampXZ, ease, kickFactor, randXZ, smooth, span, sprintFactor, steer, turnTo, wrap } from './lifeKit.js';
import { claim, depthOf, farPoint, floorY, glideY, groundY, joinShore, landSpots, pickSpot, slopeAt, startPoint } from './lifeShore.js';
import { SEAL } from './semiData.js';

// ---- アザラシ：後ろ足を左右に振って泳ぎ、立って浮いて眠り、岩の上で寝そべる ------------------

/**
 * 状態：swim 泳ぐ（ときどき仰向け）→ breathe 鼻先を出して息つぎ → bottle 立って浮いて眠る（深い水槽）／sleep 水底で休む／
 *       toLand 岩へ向かう → mount 腹ばいで乗り上げる → ashore 寝そべる（頭と後ろ足を反らすバナナの姿勢）→ slip 滑り降りる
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

/** 物や仲間に挟まれて進めない（lifeSkirt.js）：行き先を選び直す */
function reaim(m, ctx) {
  if (m.st === 'toLand') m.t = 0;
  else if (m.st === 'sleep') m.p = 1; // その場で休む
  else aim(m, ctx);
}

export function initSeal(m, ctx, sh) {
  m.reaim = reaim;
  m.S = SEAL[m.c.id] ?? SEAL.gomafuazarashi;
  joinShore(m, ctx);
  m.low = m.fit?.low ?? m.L * 0.12;
  m.arch0 = 0;
  m.wall0 = m.margin;
  m.fits = { swim: m.fit, free: { ...m.fit, roof: undefined } };
  if (ctx.box.whole) Object.assign(m.fits.free = { ...m.fits.free }, { cx: 0, gx: ctx.box.whole.hx }); // 陸まで含めたガラスの内側
  const p = randXZ(ctx, m);
  Object.assign(m, { x: p.x, z: p.z, sh });
  if (depthOf(ctx) < m.L * SHALLOW) {
    m.y = floorY(ctx) + m.low;
    m.fit = m.fits.free;
    return go(m, 'strand', span(m.r, [4, 20]));
  }
  const spot = m.r() < m.S.ashore ? pickSpot(m, spots(m, ctx), 0.6) : null;
  if (spot) {
    claim(m, spot);
    Object.assign(m, { x: spot.x, y: spot.y + m.low, z: spot.z, air: true, onLand: ctx.box.whole, still: true, margin: m.L * 0.3, fit: m.fits.free });
    return go(m, 'ashore', span(m.r, m.S.land) * m.r());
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
  const all = landSpots(m, ctx, { climb: m.S.climb * m.L, deep: m.L * 0.25, flat: 0.34 });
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

/** 陸での身じろぎ：頭と後ろ足を反らせたり戻したりし、ときどき体を波打たせて少し進む */
function lounge(m, ctx, dt, time) {
  m.still = true;
  m.wait = (m.wait ?? span(m.r, [6, 20])) - dt;
  const moving = m.wait < 0;
  if (moving) {
    // 腹ばいのまま波打って進む（1回ごとに体を縮めて前へ）
    m.step = (m.step ?? 0) + dt * TAU * 1.6;
    const push = Math.max(0, Math.sin(m.step));
    const nx = m.x + Math.cos(m.yaw) * m.S.scoot * m.L * push * dt;
    const nz = m.z - Math.sin(m.yaw) * m.S.scoot * m.L * push * dt;
    const far = m.L * 0.35;
    const same = Math.abs(groundY(ctx, nx + Math.cos(m.yaw) * far, nz - Math.sin(m.yaw) * far) - groundY(ctx, m.x, m.z)) < m.L * 0.1;
    if (same) (m.x = nx), (m.z = nz);
    else m.yaw += 0.9 * dt; // 先が落ちている・登っているときは向きを変える
    m.arch0 = ease(m.arch0, 0.22 * Math.sin(m.step), 10, dt);
    if (m.wait < -2.5) m.wait = span(m.r, [8, 30]);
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
    steer(m, ctx, dt, m.tx, m.ty, m.tz, m.cs * f, { turn: Math.max(0.9, (m.v / m.L) * 1.6) });
    m.roll = ease(m.roll, m.over ? Math.PI : 0, 1.6, dt); // 仰向けで泳ぎ、底や周りを見上げるように探る
    m.fit = m.fits.swim;
    if ((m.t -= dt) > 0) return;
    const spot = m.r() < m.S.ashore ? pickSpot(m, spots(m, ctx), 0.6) : null;
    if (spot) {
      claim(m, spot);
      go(m, 'toLand', 20);
    } else go(m, 'breathe', span(m.r, m.S.breathe));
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
    const u = m.r();
    if (u < 0.35 && tiltMax(m, ctx) > 1.2) return go(m, 'bottle', span(m.r, m.S.bottle));
    if (u < 0.55) {
      const p = randXZ(ctx, m);
      Object.assign(m, { tx: p.x, tz: p.z });
      return go(m, 'sleep', span(m.r, m.S.sleep));
    }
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
  sink(m, ctx, dt) {
    // 頭を上にしたまま、しっぽの方から静かに沈んで、向きを変えて泳ぎ出す
    settle(m, dt);
    m.still = true;
    m.y = Math.max(floorY(ctx) + m.low + Math.max(0, Math.sin(m.pitch)) * m.L * 0.45, m.y - m.L * 0.22 * dt);
    m.pitch = ease(m.pitch, 0.1, 0.8, dt);
    if ((m.t -= dt) > 0) return;
    aim(m, ctx);
    go(m, 'swim', span(m.r, m.S.swim));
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
    if ((m.t -= dt) > 0) return;
    aim(m, ctx);
    go(m, 'breathe', span(m.r, m.S.breathe));
  },
  toLand(m, ctx, dt) {
    const s = m.spot;
    m.still = false;
    m.roll = ease(m.roll, 0, 3, dt);
    const far = Math.hypot(s.ex - m.x, s.ez - m.z);
    m.pass = far < m.L * 1.5; // 水ぎわの浅い坂には、よけずに寄る
    const near = steer(m, ctx, dt, s.ex, ctx.box.surf - m.L * 0.14, s.ez, m.cs, { turn: 1.8 });
    if (near || far < m.L * 0.35) Object.assign(go(m, 'mount', 0), { from: { x: m.x, y: m.y, z: m.z } });
    else if ((m.t -= dt) <= 0) {
      m.pass = false;
      claim(m, null);
      go(m, 'breathe', span(m.r, m.S.breathe));
    }
  },
  mount(m, ctx, dt) {
    slide(m, ctx, dt, m.from, { x: m.spot.x, y: m.spot.y + m.low, z: m.spot.z }, 2.4, 0.55);
    if (m.p < 1) return;
    m.wait = span(m.r, [6, 16]);
    go(m, 'ashore', span(m.r, m.S.land));
  },
  ashore(m, ctx, dt, time) {
    lounge(m, ctx, dt, time);
    if ((m.t -= dt) > 0) return;
    const want = Math.atan2(-(m.spot.ez - m.z), m.spot.ex - m.x);
    m.yaw = turnTo(m.yaw, want, 1.1 * dt);
    if (Math.abs(wrap(want - m.yaw)) < 0.15) Object.assign(go(m, 'slip', 0), { from: { x: m.x, y: m.y, z: m.z } });
  },
  slip(m, ctx, dt) {
    slide(m, ctx, dt, m.from, { x: m.spot.ex, y: Math.max(floorY(ctx) + m.low, ctx.box.surf - m.L * 0.3), z: m.spot.ez }, 1.5, -0.6);
    if (m.p < 1) return;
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
  ST[m.st](m, ctx, dt, time);
  clampXZ(m.onLand ?? ctx.box, m, m.margin);
}
