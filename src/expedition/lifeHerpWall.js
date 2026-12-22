import { clamp, clampXZ, ease, smooth, wrap } from './lifeKit.js';
import { groundY } from './lifeShore.js';
import { others } from './lifeBearPlan.js';
import { DRY, nearCell, spotAt } from './lifeNav.js';

/**
 * ガラスを登る（ヤモリ。lifeHerp.js から）。体を立てて腹をガラスに向け、面の中を好きな向きに歩く。
 * 面の中の向きは m.spin（0 上・±90° 横・180° 下。lifePose.js が、立てた体を面の中で回す）。
 *   up 床から面へ乗り移る → cling 登る・じっと張り付く → down 下りてきて床へ戻る
 */
const RISE = 0.5; // 面に乗ったときの、床から体の中心までの高さ（体長の倍数）

/** 登れるガラス { x, z, nx, nz, y, top }（x, z は床の、登り始める所。nx, nz はガラスの向き）。箱形の水槽で、ガラスの下が乾いているときだけ */
export function wallNear(m, ctx, N, P) {
  const f = m.fit;
  const { box } = ctx;
  if (f?.gx === undefined || f.g === undefined || box.whole || box.kind || !(box.lip > 0)) return null;
  const { L } = m;
  const list = [];
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const side = nx ? f.gz : f.gx;
    const along = clamp((nx ? m.z : m.x - f.cx) + (m.r() - 0.5) * L * 3, -side + L, side - L);
    if (side < L) continue;
    const wall = (nx ? f.gx : f.gz) + f.g; // ガラスの内面
    const x = nx ? f.cx + nx * (wall - L * RISE) : f.cx + along;
    const z = nx ? along : nz * (wall - L * RISE);
    // 地図はガラスから少し内側まで：いちばん近い足場まで歩き、残りはガラスへまっすぐ進む
    const c = nearCell(N, x, z, DRY);
    const s = c >= 0 && spotAt(N, c);
    // 陸とガラスのすき間（床が1段低い）からは登らない。先に登っている仲間のそばも避ける
    const flat = c >= 0 && Math.abs(N.y[c] - groundY(ctx, x, z)) < L * 0.15;
    const free = !others(m).some((o) => Math.hypot((o.wallAt ?? o.spot ?? o).x - x, (o.wallAt ?? o.spot ?? o).z - z) < L * 2.2);
    const near = s && flat && free && N.comp[c] === P.id && Math.hypot(s.x - x, s.z - z) < L * 1.5;
    const y = groundY(ctx, x, z);
    const top = Math.min(box.lip - L * 0.6, y + L * 9);
    const back = { x, z };
    clampXZ(box, back, m.margin); // 降りたあとに戻る、ふだんの範囲の中の点
    if (near && top > y + L * 1.2) list.push({ x, z, nx, nz, y, top, back, d: Math.hypot(x - m.x, z - m.z) + m.r() * L * 4 });
  }
  return list.sort((a, b) => a.d - b.d)[0] ?? null;
}

/** 面へ乗り移る（p 0→1）・床へ戻る（p 1→0）途中の位置と傾き。down は頭を下にして戻る */
function arc(m, W, p, down) {
  const q = smooth(p);
  const { L } = m;
  m.x = W.x + W.nx * L * RISE * q;
  m.z = W.z + W.nz * L * RISE * q;
  m.y = W.y + L * RISE * q;
  m.pitch = (down ? -1 : 1) * (Math.PI / 2) * q;
}

export function startWall(m, W, t) {
  Object.assign(m, { wallAt: W, st: 'up', p: 0, t, spin: 0, wv: null });
}

/** 面の中の次の点へ歩く（u 横・h 高さ）。着いたら true */
function crawl(m, W, dt) {
  const w = m.wv;
  const [sx, sz] = [-Math.sin(m.yaw), -Math.cos(m.yaw)]; // spin が正のとき進む横の向き
  const u = (m.x - W.x) * sx + (m.z - W.z) * sz;
  const du = w.u - u;
  const dh = w.h - m.y;
  const d = Math.hypot(du, dh);
  if (d < m.L * 0.06) return true;
  const err = wrap(Math.atan2(du, dh) - m.spin);
  m.spin += clamp(err * 4, -3, 3) * dt;
  m.v = ease(m.v, m.S.walk * m.L * Math.max(0, Math.cos(err)), 6, dt);
  const s = Math.min(d, m.v * dt);
  m.y += Math.cos(m.spin) * s;
  m.x += Math.sin(m.spin) * s * sx;
  m.z += Math.sin(m.spin) * s * sz;
  m.step += (Math.PI * Math.max(m.v, Math.abs(err) > 0.2 ? m.S.walk * m.L * 0.3 : 0) * dt) / (m.S.step * m.L);
  return false;
}

/** 1コマ進める。床へ戻ったら true */
export function onWall(m, ctx, dt) {
  const W = m.wallAt;
  const { L } = m;
  const T = 0.9 / Math.max(0.2, m.S.walk);
  const aim = Math.atan2(-W.nz, W.nx);
  if (m.st === 'up') {
    // ガラスへ向き直り、ガラスぎわまで進んでから乗る
    const err = wrap(aim - m.yaw);
    m.yaw += clamp(err * 5, -4, 4) * dt;
    if (Math.abs(err) < 0.06) {
      m.yaw = aim;
      if (m.p > 0 || walkOn(m, ctx, W, dt)) m.p += dt / T;
    }
    m.step += dt * 9;
    m.pose.amp = ease(m.pose.amp, m.S.step, 8, dt);
    if (m.p > 0) arc(m, W, Math.min(1, m.p), false);
    if (m.p >= 1) (m.st = 'cling'), (m.wv = point(m, W)), (m.gap = 0);
  } else if (m.st === 'cling') {
    m.t -= dt;
    m.pitch = Math.PI / 2;
    const go = m.wv && !crawl(m, W, dt);
    m.pose.amp = ease(m.pose.amp, go ? m.S.step : 0, 8, dt);
    if (!go) {
      m.v = 0;
      if (m.wv && !m.wv.end) (m.wv = null), (m.gap = 4 + m.r() * 14);
      if (!m.wv && (m.gap -= dt) <= 0) m.wv = m.t > 0 ? point(m, W) : { u: 0, h: W.y + L * RISE, end: true };
    }
    if (m.wv?.end && Math.abs(m.y - W.y - L * RISE) < L * 0.08 && Math.abs(wrap(m.spin - Math.PI)) < 0.12) {
      // 頭を下にして床へ：ガラスを背にした向きに読み替える（見た目は同じ）
      Object.assign(m, { st: 'down', p: 1, spin: 0, yaw: aim + Math.PI, wv: null });
      m.ryaw = m.yaw;
    } else if (m.wv?.end && Math.abs(m.y - W.y - L * RISE) < L * 0.08) m.spin += clamp(wrap(Math.PI - m.spin) * 4, -3, 3) * dt;
  } else {
    m.p = Math.max(0, m.p - dt / T);
    m.step += dt * 9;
    if (m.p > 0) arc(m, W, m.p, true);
    else {
      m.pitch = 0;
      if (walkOn(m, ctx, W.back, dt)) return (m.wallAt = null), true;
    }
  }
  return false;
}

/** ガラスぎわの床を、点 q までまっすぐ歩く。着いたら true */
function walkOn(m, ctx, q, dt) {
  const far = Math.hypot(q.x - m.x, q.z - m.z);
  const s = Math.min(1, (m.S.walk * m.L * dt) / Math.max(far, 1e-6));
  m.x += (q.x - m.x) * s;
  m.z += (q.z - m.z) * s;
  m.y = ease(m.y, groundY(ctx, m.x, m.z), 14, dt);
  return far < m.L * 0.02;
}

/** 面の中の次の点。上のほうを好む */
const point = (m, W) => ({ u: (m.r() - 0.5) * m.L * 1.6, h: W.y + m.L * RISE + (W.top - W.y - m.L * RISE) * (0.25 + 0.75 * m.r()) });
