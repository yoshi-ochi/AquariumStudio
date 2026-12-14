import { TAU, clamp, smooth, bell, env, span, ease, layerY, keepInside, sprintFactor, kickFactor, tailOf, solidPush } from './lifeKit.js';
import { FORMS } from './creatureForms.js';
import { planLeap, stepLeap, pathAhead, leapMargin } from './lifeLeap.js';
import { fitRect } from '../tanks/polyInside.js';
import { joinFlock, stepFlock } from './lifeFlock.js';
import { FLOCK } from './flockData.js';
import { turnTable, pathSlow } from './lifeTurn.js';

// ---- 周回（外洋性・群れ） ------------------------------------------------

/** 周回の道。shrink（0〜1）を小さくすると、輪を左右に短くし、中心も水槽の中でずらす（岩をよける道の候補。奥行きは縮めず、端の曲がりをきつくしない） */
function newPath(m, ctx, shrink = 1) {
  const { box } = ctx;
  const r = m.r;
  let ax = Math.max(0.01, (box.hx - m.margin) * (0.55 + r() * 0.45) * shrink);
  let az = Math.max(0.01, (box.hz - m.margin) * (0.55 + r() * 0.45));
  // 自由形：道（周回の範囲の長方形）が輪郭に収まる中心と大きさを選ぶ
  let cx;
  let cz;
  if (box.poly) {
    const f = fitRect(box.poly, ax, az, m.margin + box.pad, r);
    ({ cx, cz } = f);
    ax = Math.max(0.01, ax * f.s);
    az = Math.max(0.01, az * f.s);
  } else if (shrink < 1 && !box.round) {
    cx = box.cx + (r() * 2 - 1) * Math.max(0, box.hx - m.margin - ax);
    cz = (r() * 2 - 1) * Math.max(0, box.hz - m.margin - az);
  }
  const cy = layerY(ctx, m);
  const room = Math.min(cy - box.y0, box.y1 - cy);
  return { cx, cz, ax, az, R: (ax + az) / 2, p1: r() * TAU, p2: r() * TAU, p3: r() * TAU, dir: r() < 0.5 ? 1 : -1, cy, ay: Math.max(0, Math.min((box.y1 - box.y0) * 0.12, room - m.L * 0.1)), phi: 0, last: -1, v: 0, sprintT: m.beh.every * r() };
}

function pathPos(P, phi, cx, out) {
  out.x = (P.cx ?? cx) + Math.cos(phi + P.p1) * P.ax;
  out.z = (P.cz ?? 0) + Math.sin(phi + P.p1 + Math.sin(phi * 0.5 + P.p2) * 0.4) * P.az;
  out.y = P.cy + Math.sin(phi * 1.7 + P.p3) * P.ay;
  return out;
}

const EVENTS = {
  breathe: [[4, 7], [25, 60]],
  spin: [[4, 6], [30, 70]],
  bask: [[20, 40], [50, 120]],
  loop: [[4, 5], [30, 70]],
  stand: [[12, 25], [40, 90]],
  sleep: [[20, 45], [50, 120]],
  float: [[25, 50], [8, 20]],
  leap: [[1.4, 2.2], [35, 90]],
  glide: [[1.6, 2.8], [25, 60]],
};
/** 群れで泳ぐ魚も1匹ずつ起こす特別な行動 */
const SOLO_OK = new Set(['leap', 'glide']);

const A = { x: 0, y: 0, z: 0 };
const N = { x: 0, y: 0, z: 0 };

/**
 * 道が硬い物を通る度合い（小さいほどよい）。道の上（2周ぶんを48か所）で、体が中心線で入る所を重く、
 * 群れの左右の端（中心線から spread の7割）で入る所を軽く数える
 */
function pathCost(P, ctx, solids, m, spread) {
  const pad = m.L * 0.5;
  const w = spread * 0.7;
  let n = 0;
  for (let k = 0; k < 48; k++) {
    const phi = (k / 24) * TAU;
    pathPos(P, phi, ctx.box.cx, A);
    if (solidPush(solids, A.x, A.y, A.z, pad)) n += 4;
    if (!w) continue;
    pathPos(P, phi + 0.02, ctx.box.cx, N);
    const hl = Math.hypot(N.x - A.x, N.z - A.z) || 1;
    const sx = (-(N.z - A.z) / hl) * w;
    const sz = ((N.x - A.x) / hl) * w;
    if (solidPush(solids, A.x + sx, A.y, A.z + sz, pad)) n++;
    if (solidPush(solids, A.x - sx, A.y, A.z - sz, pad)) n++;
  }
  return n;
}

/**
 * 魚の周回の道は、岩・硬いサンゴ・流木を通らないものを選ぶ（水面まで届く岩は、ずらしても越えても抜けられないため）。
 * 候補は、岩の外側を大きく回る輪と、小さめにして中心をずらした輪を交互に作り、通る度合いがいちばん小さいものにする。
 * 魚以外（ウミガメ・クジラなど）は今までどおり
 */
function clearPath(m, ctx, spread) {
  const solids = ctx.anchors?.solids;
  let best = newPath(m, ctx);
  if (!solids?.length || !FORMS[m.c.form]) return best;
  let cost = pathCost(best, ctx, solids, m, spread);
  for (let i = 1; i <= 48 && cost > 0; i++) {
    const P = newPath(m, ctx, i % 3 ? 0.25 + 0.75 * m.r() : 1);
    // 小さな輪では群れを輪の大きさに合わせて詰める（P.sq：群れの広がりの倍率）
    P.sq = clamp((Math.min(P.ax, P.az) * 0.8) / (spread || 1), 0.4, 1);
    const c = pathCost(P, ctx, solids, m, spread * P.sq);
    if (c < cost) (best = P), (cost = c);
  }
  return best;
}

const spreadOf = (m, sh) => (m.beh.school && sh ? m.L * (m.beh.tight ? 0.45 : 0.9) * Math.cbrt(sh.n) : 0);

/**
 * 岩などの配置が変わったとき、今の道が硬い物を通るなら選び直す（群れは共有の道を1度だけ）。
 * 新しい道へはその場から滑らかに移る（m.rejoin：前の位置とのずれを少しずつ0にする）
 */
export function repath(m, ctx) {
  const P = m.path;
  if (P.sig !== ctx.sig) {
    P.sig = ctx.sig;
    const solids = ctx.anchors?.solids;
    const spread = spreadOf(m, m.sh);
    if (!solids?.length || !FORMS[m.c.form] || !pathCost(P, ctx, solids, m, spread * (P.sq ?? 1))) return;
    const { phi, last, v } = P;
    Object.assign(P, { sq: 1 }, clearPath(m, ctx, spread), { phi, last, v, sig: ctx.sig, moved: ctx.sig });
  }
  if (P.moved === ctx.sig && m.x !== undefined) m.rejoin = { x: m.x, y: m.y, z: m.z };
}

export function initCruise(m, ctx, sh) {
  const spread = spreadOf(m, sh);
  m.path = m.beh.school && sh ? (sh.path ??= clearPath(m, ctx, spread)) : clearPath(m, ctx, spread);
  m.off = [(m.r() * 2 - 1) * spread, (m.r() * 2 - 1) * spread * 0.4, (m.r() * 2 - 1) * spread];
  // 群れの中の位置は、近くの仲間との分離・整列・結合で変わり続ける（lifeFlock.js）
  if (spread && sh.n > 1) joinFlock(m, sh, spread, m.off);
  if (m.wall !== undefined) (m.margin = m.wall), (m.wall = undefined);
  m.evs = (m.beh.events ?? []).filter((e) => EVENTS[e] && (!m.beh.school || SOLO_OK.has(e)));
  m.evT = span(m.r, [8, 30]);
  m.ev = null;
}

/** 特別な行動をすぐに始める（トビウオが捕食者から滑空で逃げる）。始められたら true */
export function forceEvent(m, ctx, type) {
  if (m.mode !== 'cruise' || m.ev || !EVENTS[type]) return false;
  m.ev = { type, t: 0, dur: span(m.r, EVENTS[type][0]) };
  return true;
}

/**
 * 滑空（トビウオ）：水面直下で尾を速く振って加速し、胸びれを広げて水面すれすれを長く滑る（実物は数十秒・数百 m）。
 * 跳躍は lifeLeap.js
 */
function glideEvent(m, ctx, p) {
  const top = ctx.box.y1 + 0.03;
  const h = m.L * 0.8;
  const lift = smooth((p - 0.15) / 0.15) * smooth((0.95 - p) / 0.1);
  m.air = lift > 0.02;
  return { y: top + h * lift - m.L * 0.2 * (1 - lift), w: smooth(p / 0.15) * smooth((1 - p) / 0.05), speed: 1 + 3 * smooth(p / 0.2) * smooth((1 - p) / 0.15), pitch: lift > 0.5 ? 0.05 : p < 0.3 ? 0.3 : -0.3, tail: p < 0.3 ? 3 : lift > 0.5 ? 0.2 : 1 };
}

/** 周回中の特別な行動。速さの倍率と、姿勢・高さの上書きを返す */
function cruiseEvent(m, ctx, dt) {
  if (!m.evs.length) return null;
  if (!m.ev) {
    m.evT -= dt;
    if (m.evT > 0) return null;
    const type = m.evWant ?? m.evs[Math.floor(m.r() * m.evs.length)];
    m.evWant = null;
    m.ev = { type, t: 0, dur: span(m.r, EVENTS[type][0]) };
  }
  const ev = m.ev;
  if (ev.type === 'leap') return ev; // 進め方は cruise() の stepLeap
  ev.t += dt;
  const p = ev.t / ev.dur;
  if (p >= 1) {
    m.evT = span(m.r, EVENTS[ev.type][1]);
    m.ev = null;
    m.air = false;
    return null;
  }
  const { box } = ctx;
  const e = env(p);
  const maxP = Math.asin(clamp(((box.y1 - box.y0) * 0.8) / m.L, 0, 1));
  switch (ev.type) {
    case 'breathe':
    case 'spin': {
      const up = smooth(p / 0.35) * smooth((1 - p) / 0.35);
      return { y: box.y1 - m.L * 0.08, w: up, speed: 1, pitch: p < 0.5 ? 0.35 * bell(p * 2) : -0.35 * bell(p * 2 - 1), roll: ev.type === 'spin' ? TAU * 2 * smooth((p - 0.35) / 0.3) : 0 };
    }
    case 'bask':
      return { y: box.y1 - m.L * 0.2, w: e, speed: 1 - 0.85 * e, roll: 1.35 * e };
    case 'float':
      return { y: box.y1 - m.L * 0.05, w: e, speed: 1 - 0.85 * e, roll: Math.PI * e };
    case 'sleep':
      return { y: box.y0 + m.ground, w: e, speed: 1 - 0.95 * e };
    case 'stand':
      return { y: box.y1 - (m.L / 2) * Math.sin(Math.min(1.2, maxP)), w: e, speed: 1 - 0.9 * e, pitchSet: Math.min(1.2, maxP) * e };
    case 'loop':
      return { loop: TAU * smooth((p - 0.1) / 0.8), speed: 1 - 0.7 * e };
    case 'glide':
      return glideEvent(m, ctx, p);
    default:
      return null;
  }
}

function stepPath(P, m, dt, time, speedMul, cx) {
  if (P.last === time) return;
  P.last = time;
  const f = sprintFactor(P, m.beh, dt, m.r) * kickFactor(P, m.beh, dt, m.kickPeriod);
  const lap = TAU * P.R;
  const base = Math.min(m.cs * (1 + 0.1 * Math.sin(time * 0.23 + P.p2)), lap / 4); // 小さな水槽でも1周4秒以上
  const v = Math.min(base * f, lap / 1.5) * speedMul;
  // 急な曲がり角では、向きを変える速さが上限を超えないよう減速する（lifeTurn.js）。P.w は道の角度の進む速さ
  const key = P.ax * 31 + P.az * 17 + P.p1 * 7 + P.p2;
  if (P.tk !== key) (P.tk = key), (P.turns = turnTable((p, o) => pathPos(P, p, cx, o)));
  const F = m.sh?.flock;
  const ext = F ? Math.min(2.6, (F.S * FLOCK.rear) / P.R) : m.beh.school ? Math.abs(m.off[0]) / P.R : 0;
  P.w = (v / P.R) * pathSlow(P, m, v / P.R, ext, dt);
  P.v = P.w * P.R;
  P.phi += dt * P.w * P.dir;
}

export function cruise(m, ctx, dt, time) {
  const P = m.path;
  let ev = cruiseEvent(m, ctx, dt);
  const leap = ev?.type === 'leap' ? ev : null;
  if (leap) ev = null;
  else if (m.wall !== undefined) (m.margin = m.wall), (m.wall = undefined); // 跳躍のあいだ狭めた、ガラスから離す幅を戻す
  let speedMul = ev?.speed ?? 1;
  if (m.beh.hover) speedMul *= 0.55 + 0.45 * Math.sin(time * 0.07 + m.ph);
  stepPath(P, m, dt, time, speedMul, ctx.box.cx);
  // 群れの魚：群れの中の位置（前後は道に沿わせ、曲がり角では群れも曲がる）
  const fk = m.fk;
  const sq = P.sq ?? 1;
  if (fk) {
    // 輪が狭い・水が浅いときは、群れを詰めずに前後へ伸ばす（wide・tall は左右・上下に使える割合。span は前後の上限）
    const F = m.sh.flock;
    F.wide = clamp((Math.min(P.ax, P.az) * 0.8) / F.S, 0.3, 1);
    F.tall = clamp(((ctx.box.y1 - ctx.box.y0) * 0.45) / (F.S * FLOCK.flat), 0.25, 1);
    F.span = P.R * 2.2;
    stepFlock(F, dt, time, !!P.sprint);
  }
  // m.lphi：跳躍で群れより先へ出たぶん（道の角度）。群れの前後の位置も道の角度に直す（離れた小群も輪を1周はしない）
  const phi = P.phi + ((m.lphi ?? 0) + (fk ? clamp(fk.a / P.R, -2.6, 2.6) : 0)) * P.dir;
  pathPos(P, phi, ctx.box.cx, A);
  pathPos(P, phi + 0.02 * P.dir, ctx.box.cx, N);
  const hx = N.x - A.x;
  const hz = N.z - A.z;
  const hl = Math.hypot(hx, hz) || 1;
  // 群れの中の位置（進行方向に対する前後・左右・上下）。少し伸び縮みさせる
  const k = fk ? 1 : (1 + 0.15 * Math.sin(time * 0.5 + m.ph)) * sq;
  const f = fk ? 0 : m.off[0];
  const u = fk ? fk.u : m.off[1];
  const s = fk ? fk.b : m.off[2];
  m.x = A.x + ((hx / hl) * f - (hz / hl) * s) * k;
  m.z = A.z + ((hz / hl) * f + (hx / hl) * s) * k;
  let y = A.y + u * k;
  if (fk) {
    // 群れの上下の広がりは水の中に収める（はみ出したぶんは群れの中の位置へ戻す）
    const yc = clamp(y, Math.min(A.y, ctx.box.y0 + m.L * 0.15), Math.max(A.y, ctx.box.y1 - m.L * 0.1));
    if (yc !== y) (fk.u = (yc - A.y) / k), (fk.wu *= 0.5), (y = yc);
  }
  m.yaw = Math.atan2(-hz, hx);
  let pitch = clamp(Math.atan2(N.y - A.y, hl), -0.5, 0.5);
  let roll = 0;
  let v = P.v;
  let tail = 1;
  // 跳躍は、表層〜中層の上部にいて、まっすぐ跳べる余地があるときだけ始める（lifeLeap.js）。
  // だめなら、跳べる所へ来るまで少しずつ待つ（20回ほどであきらめて、ほかの行動も選び直す）
  if (leap && !(leap.plan ??= leapPlan(m, ctx, phi, y, hl))) {
    m.ev = null;
    m.evT = span(m.r, [0.3, 0.9]);
    m.evTry = ((m.evTry ?? 0) + 1) % 20;
    if (m.evTry) m.evWant = 'leap';
  } else if (leap) ({ y, pitch, v, tail } = leapStep(m, ctx, leap, dt, y, pitch, hx / hl, hz / hl, hl));
  else if (m.lphi) {
    // 跳んだあとは少しゆっくり泳いで群れの位置へ戻る
    const back = 0.35 * P.w * dt;
    m.lphi -= Math.sign(m.lphi) * Math.min(Math.abs(m.lphi), back);
  }
  if (ev) {
    if (ev.y !== undefined) y += (ev.y - y) * ev.w;
    if (ev.pitch) pitch += ev.pitch;
    if (ev.pitchSet !== undefined) pitch = Math.max(pitch, ev.pitchSet);
    if (ev.roll) roll = ev.roll;
    if (ev.loop) {
      // 後方宙返り：頭を上げながら縦の円を描く
      const R = m.L * 0.45;
      pitch = ev.loop;
      m.x += (hx / hl) * Math.sin(ev.loop) * R;
      m.z += (hz / hl) * Math.sin(ev.loop) * R;
      y += (1 - Math.cos(ev.loop)) * R;
    }
    tail = ev.tail ?? 1;
  }
  if (fk && !leap) {
    // 群れの中で横・上下へ動いているぶん、体をその向きへ少し向ける。前後の動きは尾びれの速さに出る
    const V = Math.max(P.v + fk.wa, m.cs * 0.3);
    m.yaw -= clamp(Math.atan2(fk.wb, V), -0.45, 0.45);
    pitch += clamp(fk.wu / V, -0.3, 0.3);
    v = Math.max(0, v + fk.wa);
  }
  if (m.rejoin) rejoin(m, dt, y);
  else m.y = y;
  m.pitch = pitch;
  m.roll = roll;
  m.v = v;
  m.kickTail = P.kickTail;
  m.tail = tailOf(m, v) * tail;
  keepInside(m, ctx);
}

/** 道を選び直したあと、前の位置からのずれを約1秒で0にする */
function rejoin(m, dt, y) {
  const J = m.rejoin;
  if (J.dx === undefined) Object.assign(J, { dx: J.x - m.x, dy: J.y - y, dz: J.z - m.z, k: 1 });
  J.k = ease(J.k, 0, 3, dt);
  m.x += J.dx * J.k;
  m.y = y + J.dy * J.k;
  m.z += J.dz * J.k;
  if (J.k < 0.01) m.rejoin = null;
}

/** 跳躍の計画（lifeLeap.js）。狩りで道から離れているあいだは跳ばない。A は道の上の今の位置（cruise が入れた） */
function leapPlan(m, ctx, phi, y, hl) {
  if (m.hunt || Math.hypot(m.ox ?? 0, m.oz ?? 0) > m.L * 0.3) return null;
  const P = m.path;
  const at = (p, o) => pathPos(P, p, ctx.box.cx, o);
  const ox = m.x - A.x;
  const oz = m.z - A.z;
  return planLeap(m, ctx, y, (P.w * hl) / 0.02, (s) => {
    const o = pathAhead(at, phi, P.dir, s);
    o.x += ox;
    o.z += oz;
    return o;
  });
}

/**
 * 跳躍を1フレーム進める（lifeLeap.js）。魚の水平の速さに合わせて、道を余分に進める。
 * 群れの魚は共有の道を動かせないので、自分だけ先へ出たぶんを m.lphi に持つ。
 * 水面を抜けてからは道を離れてまっすぐ進むので、位置と向きを上書きする
 */
function leapStep(m, ctx, ev, dt, y, pitch, dx, dz, hl) {
  const P = m.path;
  const J = hl / 0.02; // 道の角度1あたりの水平の長さ（m）
  const v0 = P.w * J; // 今の水平の速さ
  const st = stepLeap(m, ctx, ev, dt, { x: m.x, z: m.z, y, pitch, dx, dz, v: v0 });
  // 体が立っているあいだは、ガラスから離す幅を狭める（戻すのはゆっくり。急に押し戻さない）
  if (m.wall === undefined) (m.wall = m.margin), (m.wk = 1);
  const k = leapMargin(st.pitch);
  m.wk = k < m.wk ? k : ease(m.wk, k, 1.2, dt);
  m.margin = m.wall * m.wk;
  // 終わるときは、道の位置とのずれの残りを約1秒でならす（rejoin）
  if (st.done && st.yaw !== undefined) m.rejoin = { dx: st.x - m.x, dy: 0, dz: st.z - m.z, k: 1 };
  else if (st.yaw !== undefined) (m.x = st.x), (m.z = st.z), (m.yaw = st.yaw);
  const extra = ((st.vh + (st.adv ?? 0) - v0) / J) * dt;
  if (m.beh.school) m.lphi = (m.lphi ?? 0) + extra;
  else P.phi += extra * P.dir;
  if (st.done) {
    m.ev = null;
    m.evT = span(m.r, EVENTS.leap[1]);
    m.air = false;
  }
  return { y: st.y, pitch: st.pitch, v: st.vh, tail: st.tail };
}
