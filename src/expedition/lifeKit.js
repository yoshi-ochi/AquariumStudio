/**
 * 水槽内の生き物の動き（lifeMotion.js）の共通部品：角度・緩急・水槽の範囲・目標へ泳ぐ。
 */
import { inPolyMargin, clampPoly } from '../tanks/polyInside.js';
import { shapeTop, shapePush } from './solidShape.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const wrap = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
export const ease = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
export const turnTo = (a, b, max) => a + clamp(wrap(b - a), -max, max);
export const smooth = (p) => {
  const q = clamp(p, 0, 1);
  return q * q * (3 - 2 * q);
};
export const bell = (p) => (p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p));
/** 出入りをなめらかにした 0→1→0 */
export const env = (p, k = 0.2) => smooth(p / k) * smooth((1 - p) / k);
export const span = (r, [a, b]) => a + r() * (b - a);

// ---- 水槽の範囲 ----------------------------------------------------------

export function insideXZ(box, x, z, margin) {
  if (box.poly) return inPolyMargin(box.poly, x, z, margin + box.pad);
  const u = (x - box.cx) / Math.max(0.005, box.hx - margin);
  const v = (z - (box.cz ?? 0)) / Math.max(0.005, box.hz - margin);
  return box.round ? u * u + v * v <= 1 : Math.abs(u) <= 1 && Math.abs(v) <= 1;
}

/** 陸へ上がった生き物の、体の収め方の上書き（陸まで含めた範囲 whole。保護区の海は、奥行きも水域と違う） */
export const landFit = (whole) => (whole.wide ? { cx: 0, gx: whole.hx, cz: 0, gz: whole.hz } : { cx: 0, gx: whole.hx });

export function clampXZ(box, p, margin) {
  if (box.poly) return void clampPoly(box.poly, p, margin + box.pad);
  const hx = Math.max(0.005, box.hx - margin);
  const hz = Math.max(0.005, box.hz - margin);
  let u = (p.x - box.cx) / hx;
  const cz = box.cz ?? 0;
  let v = (p.z - cz) / hz;
  if (box.round) {
    const d = Math.hypot(u, v);
    if (d > 1) (u /= d), (v /= d);
  } else (u = clamp(u, -1, 1)), (v = clamp(v, -1, 1));
  p.x = box.cx + u * hx;
  p.z = cz + v * hz;
}

/** 水平のランダムな位置。center があればその周り radius 以内 */
export function randXZ(ctx, m, center, radius) {
  const { box } = ctx;
  const r = m.r;
  for (let i = 0; i < 12; i++) {
    let x;
    let z;
    if (center) {
      const a = r() * TAU;
      const d = Math.sqrt(r()) * radius;
      x = center.x + Math.cos(a) * d;
      z = center.z + Math.sin(a) * d;
    } else {
      x = box.cx + (r() * 2 - 1) * (box.hx - m.margin);
      z = (box.cz ?? 0) + (r() * 2 - 1) * (box.hz - m.margin);
    }
    if (insideXZ(box, x, z, m.margin)) return { x, z };
  }
  const p = { x: center?.x ?? box.cx, z: center?.z ?? box.cz ?? 0 };
  clampXZ(box, p, m.margin);
  return p;
}

/** 泳ぐ高さ（layer は水底0〜水面1） */
export function layerY(ctx, m, layer = m.layer ?? m.beh.layer) {
  const { y0, y1 } = ctx.box;
  const pad = Math.min((y1 - y0) / 2, m.L * 0.15);
  return clamp(y0 + (y1 - y0) * span(m.r, layer), y0 + pad, y1 - pad);
}

/** 底の高さ。y0 は底から最大3cm 上なので、小さくて浮きが目立つ種（beh.sand）は砂の面 floor に立たせる（トンネルのアーチの上の区画は、底が floor より高いので y0 のまま） */
export const bedY = (ctx, m) => (m.beh.sand && ctx.box.y0 - ctx.box.floor < 0.05 ? ctx.box.floor : ctx.box.y0);
export const bottomY = (ctx, m) => bedY(ctx, m) + m.ground - (m.beh.bury ?? 0) * m.L * 0.06;

export function keepInside(m, ctx) {
  clampXZ(ctx.box, m, m.margin);
  m.y = clamp(m.y, bedY(ctx, m) - m.L, m.air ? Infinity : ctx.box.y1); // 跳躍・滑空中は水面より上へ出られる
}

/**
 * 当たり判定：位置 (x, z) の真上で、硬い物（lifeAnchors.js の solids）の上面の高さ。何も無ければ -Infinity。
 * pad は生き物の体の幅のぶん、物を太らせる量（m）
 */
export function solidTop(solids, x, z, pad = 0) {
  let top = -Infinity;
  for (const s of solids) {
    if (s.t === 'shape') top = Math.max(top, shapeTop(s, x, z, pad));
    else {
      const R = s.r + pad;
      const d2 = (x - s.x) ** 2 + (z - s.z) ** 2;
      if (d2 < R * R) top = Math.max(top, s.y + Math.sqrt(R * R - d2));
    }
  }
  return top;
}

/**
 * 当たり判定：位置 (x, y, z) が硬い物の中にあれば、水平に押し出す先と外向きの向きを返す（無ければ null）。
 * 上から越えるのではなく横へよけるために使う。輪郭（岩・サンゴ）も球（流木）も、その高さの断面の外へ押し出す
 */
export function solidPush(solids, x, y, z, pad = 0) {
  let best = null;
  for (const s of solids) {
    if (s.t === 'shape') {
      const hit = shapePush(s, x, y, z, pad);
      if (hit && !(best?.depth >= hit.depth)) best = hit;
      continue;
    }
    const R = s.r + pad;
    const dy = y - s.y;
    if (Math.abs(dy) >= R) continue;
    const r = Math.sqrt(R * R - dy * dy);
    let ux = (x - s.x) / r;
    let uz = (z - s.z) / r;
    let l = Math.hypot(ux, uz);
    if (l >= 1) continue;
    if (l < 1e-4) (ux = 1), (uz = 0), (l = 1);
    const depth = 1 - l;
    if (best && best.depth >= depth) continue;
    const nx = ux / l;
    const nz = uz / l;
    best = { depth, nx, nz, tx: s.x + nx * r * 1.02, tz: s.z + nz * r * 1.02 };
  }
  return best;
}

// ---- 速さの緩急 ----------------------------------------------------------

/** 突進（バースト）。o は個体または群れの共有状態。突進が始まったフレームで o.darted = true */
export function sprintFactor(o, beh, dt, r) {
  if (beh.burst <= 1 || !beh.every) return 1;
  if (o.sprint) {
    o.sprint.t += dt;
    const p = o.sprint.t / o.sprint.dur;
    if (p < 1) return 1 + (beh.burst - 1) * bell(p);
    o.sprint = null;
    o.sprintT = beh.every * (0.5 + r());
    return 1;
  }
  o.sprintT -= dt;
  if (o.sprintT <= 0) {
    o.sprint = { t: 0, dur: 0.6 + r() * 0.9 };
    o.darted = true;
  }
  return 1;
}

/** バースト＆コースト：蹴りで加速し、惰性で滑る。o.kickTail は尾の振りの速さ（滑走中はほぼ止める） */
export function kickFactor(o, beh, dt, period) {
  const k = beh.kick;
  if (!k) {
    o.kickTail = 1;
    return 1;
  }
  o.kickP = (o.kickP ?? 0) + dt / period;
  const q = o.kickP % 1;
  o.kickTail = q < 0.3 ? 1 + k * 0.8 : 1 - k * 0.85;
  const hi = 1 + 0.6 * k;
  const lo = 1 - 0.5 * k;
  return q < 0.3 ? lo + (hi - lo) * smooth(q / 0.3) : lo + (hi - lo) * Math.exp(-(q - 0.3) * 4);
}

export const tailOf = (m, v) => clamp((v / m.cs) ** 0.8, 0.15, 3) * (m.kickTail ?? 1);

/**
 * 向きを want へ向ける（半陸生の生き物の steer。上限は turn ラジアン/秒）。角速度をなめらかに変えるので、行き先や舵のずれが変わっても首を振らない
 */
export function headTo(m, ctx, want, turn, dt) {
  if (m.ywT === undefined || ctx.last - m.ywT > dt * 2.5) m.yw = 0; // しばらく舵を切っていなかった
  m.ywT = ctx.last;
  m.yw = ease(m.yw, clamp(wrap(want - m.yaw) * 4, -turn, turn), 8, dt);
  m.yaw += m.yw * dt;
}

/** 目標へ泳ぐ。着いたら true。side = 横歩き、rev = 後ろ向き（イカの噴射）、flat = 体を傾けずに直接向かう */
export function steer(m, ctx, dt, tx, ty, tz, speed, { turn = m.turn, side = false, rev = false, flat = false } = {}) {
  const dx = tx - m.x;
  const dy = ty - m.y;
  const dz = tz - m.z;
  const dh = Math.hypot(dx, dz);
  const near = Math.hypot(dh, dy);
  // 岩をよけて舵を切っているあいだ（lifeAvoid.js）は、向きをそちらに任せて速さを落とす。目標は先読みのために覚えておく
  const dodge = m.dodgeT > 0;
  m.aimX = tx;
  m.aimZ = tz;
  m.aimT = ctx.last;
  if (dodge) speed *= m.dodgeSlow ?? 1;
  if (m.reaim) speed *= m.slow ?? 1;
  if (dh > 1e-4 && !dodge) {
    const want = Math.atan2(-dz, dx) + (m.detour ?? 0); // 障害物をよける舵のずれ（lifeSkirt.js）
    let face = rev ? want + Math.PI : want;
    if (side) {
      const a = want + Math.PI / 2;
      const b = want - Math.PI / 2;
      face = Math.abs(wrap(a - m.yaw)) < Math.abs(wrap(b - m.yaw)) ? a : b;
    }
    if (m.reaim) headTo(m, ctx, face, turn, dt);
    else m.yaw = turnTo(m.yaw, face, turn * dt);
  }
  const tp = flat ? 0 : clamp(Math.atan2(dy, Math.max(dh, 1e-4)), -0.6, 0.6) * (rev ? -1 : 1);
  m.pitch = ease(m.pitch, tp, 3, dt);
  const slow = near < m.L * 0.6 ? Math.max(0.3, near / (m.L * 0.6)) : 1;
  m.v = ease(m.v, speed * slow, 3, dt);
  const step = Math.min(m.v * dt, near);
  if (side || rev || flat) {
    if (near > 1e-6) {
      m.x += (dx / near) * step;
      m.y += (dy / near) * step;
      m.z += (dz / near) * step;
    }
  } else {
    // 体の向きに進む（曲がりながら近づく）。向きが大きくずれている間は減速する
    const err = dh > 1e-4 ? Math.abs(wrap(Math.atan2(-dz, dx) + (m.detour ?? 0) - m.yaw)) : 0;
    const s = step * (err > 1.2 && !dodge ? 0.4 : 1);
    m.x += Math.cos(m.yaw) * s;
    m.z -= Math.sin(m.yaw) * s;
    m.y += clamp(dy, -s * 0.7, s * 0.7);
  }
  m.tail = tailOf(m, m.v);
  return near < Math.max(m.L * 0.35, 0.004);
}

/** ずれ（m.ox/oy/oz。lifeSocial.js）を元へ戻す（再集合）。k が大きいほど早く戻る */
export function settle(m, dt, k = 3) {
  const c = 2 * Math.sqrt(k);
  m.ovx += (-m.ox * k - m.ovx * c) * dt;
  m.ovy += (-m.oy * k - m.ovy * c) * dt;
  m.ovz += (-m.oz * k - m.ovz * c) * dt;
}

/** ずれの速さを目標の速さへ近づける */
export function push(m, vx, vy, vz, rate, dt) {
  const a = Math.min(1, rate * dt);
  m.ovx += (vx - m.ovx) * a;
  m.ovy += (vy - m.ovy) * a;
  m.ovz += (vz - m.ovz) * a;
}
