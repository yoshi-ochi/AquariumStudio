import { TAU, clamp, wrap, smooth, bell, env, span, ease, layerY, keepInside, sprintFactor, kickFactor, tailOf, solidPush } from './lifeKit.js';
import { FORMS } from './creatureForms.js';
import { leapPlan, leapStep, leapWall } from './lifeLeap.js';
import { fitRect } from '../tanks/polyInside.js';
import { joinFlock, stepFlock } from './lifeFlock.js';
import { FLOCK } from './flockData.js';
import { turnTable, pathSlow } from './lifeTurn.js';
import { hillLift } from './swimZones.js';
import { lidAhead } from './lifeShore.js';
import { laneCost, lanePos, pickLane } from './lanePath.js';
import { initWill, stepWill, willDone, willEvent } from './lifeWill.js';
import { surfaceStep } from './lifeSurface.js';

// ---- 周回（外洋性・群れ） ------------------------------------------------

/**
 * 周回の道。shrink（0〜1）を小さくすると、輪を左右に短くし、中心も水槽の中でずらす（岩をよける道の候補。奥行きは縮めず、端の曲がりをきつくしない）。
 * トンネル水槽の回り込む区画（swimZones.js）では、輪を大きめにして通路の横まで届かせ、アーチの上は道ごと持ち上げる（P.hill）
 */
function newPath(m, ctx, shrink = 1) {
  const { box } = ctx;
  const r = m.r;
  const hill = m.fit?.hill;
  const wide = hill ? 0.78 : 0.55;
  let ax = Math.max(0.01, (box.hx - m.margin) * (wide + r() * (1 - wide)) * shrink);
  let az = Math.max(0.01, (box.hz - m.margin) * (wide + r() * (1 - wide)));
  // 自由形：道（周回の範囲の長方形）が輪郭に収まる中心と大きさを選ぶ
  let cx;
  let cz = box.cz;
  if (box.poly) {
    const f = fitRect(box.poly, ax, az, m.margin + box.pad, r);
    ({ cx, cz } = f);
    ax = Math.max(0.01, ax * f.s);
    az = Math.max(0.01, az * f.s);
  } else if (shrink < 1 && !box.round) {
    cx = box.cx + (r() * 2 - 1) * Math.max(0, box.hx - m.margin - ax);
    cz = (box.cz ?? 0) + (r() * 2 - 1) * Math.max(0, box.hz - m.margin - az);
  }
  const cy = layerY(ctx, m);
  const room = Math.min(cy - box.y0, box.y1 - cy);
  return { hill, cx, cz, ax, az, R: (ax + az) / 2, p1: r() * TAU, p2: r() * TAU, p3: r() * TAU, dir: r() < 0.5 ? 1 : -1, cy, ay: Math.max(0, Math.min((box.y1 - box.y0) * 0.12, room - m.L * 0.1)), phi: 0, last: -1, v: 0, sprintT: m.beh.every * r() };
}

function pathPos(P, phi, cx, out) {
  if (P.lane) return lanePos(P, phi, out);
  out.x = (P.cx ?? cx) + Math.cos(phi + P.p1) * P.ax;
  out.z = (P.cz ?? 0) + Math.sin(phi + P.p1 + Math.sin(phi * 0.5 + P.p2) * 0.4) * P.az;
  out.y = P.cy + Math.sin(phi * 1.7 + P.p3) * P.ay;
  if (P.hill) out.y = hillLift(P.hill, out.x, out.y, out.z);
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

/** 道を選び直す生き物か */
const picky = (m, ctx) => !!FORMS[m.c.form] || ctx.anchors?.land?.length > 0;

/**
 * 魚の周回の道は、岩・硬いサンゴ・流木を通らないものを選ぶ（水面まで届く岩は、ずらしても越えても抜けられないため）。
 * 候補は、岩の外側を大きく回る輪と、小さめにして中心をずらした輪を交互に作り、通る度合いがいちばん小さいものにする。
 * 魚以外（ウミガメ・クジラなど）は、陸・流氷の置き物がある水槽だけ（岩だけなら今までどおり）
 */
function clearPath(m, ctx, spread) {
  const lane = pickLane(m, ctx); // 体のわりに狭い水槽の、単独で周回する大きな種（lanePath.js）
  if (lane) return Object.assign(lane, { hill: undefined, phi: 0, last: -1, v: 0, sprintT: m.beh.every * m.r() });
  const solids = ctx.anchors?.solids;
  let best = newPath(m, ctx);
  if (!solids?.length || !picky(m, ctx)) return best;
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
    if (P.lane) {
      P.clear = !solids?.length || laneCost(P, m, solids) === 0;
      if (P.clear) return;
    } else if (!solids?.length || !picky(m, ctx) || !pathCost(P, ctx, solids, m, spread * (P.sq ?? 1))) return;
    const { phi, last, v } = P;
    Object.assign(P, { sq: 1 }, clearPath(m, ctx, spread), { phi, last, v, sig: ctx.sig, moved: ctx.sig });
  }
  if (P.moved === ctx.sig && m.x !== undefined) m.rejoin = { x: m.x, y: m.y, z: m.z };
}

/**
 * 気分が変わったとき、泳ぐ高さ layer の別の道へ移る（lifeWill.js）。今の位置と向きから無理なく入れる道だけ。見つからなければ今の道のまま。
 * 移るあいだは、前の道とのずれを、泳いで追いつける時間をかけて0にする
 */
function reroute(m, ctx, layer) {
  const P = m.path;
  if (m.rejoin || P.last < 0) return;
  const solids = ctx.anchors?.solids ?? [];
  const lane = ctx.lanes?.find((o) => o.m === m);
  const old = lane?.P;
  const { margin } = m;
  m.layer = layer;
  let best = null;
  for (let i = 0; i < 3; i++) {
    const Q = clearPath(m, ctx, 0);
    if (Q.lane && !Q.clear) continue;
    for (const dir of [1, -1]) for (let k = 0; k < 40; k++) {
      const phi = (k / 40) * TAU;
      pathPos(Q, phi, ctx.box.cx, A);
      pathPos(Q, phi + 0.02 * dir, ctx.box.cx, N);
      const d = Math.hypot(A.x - m.x, A.z - m.z) / m.L;
      const off = Math.abs(wrap(Math.atan2(-(N.z - A.z), N.x - A.x) - m.yaw));
      const c = d + off * 1.6;
      if (off < 0.9 && c < 2.6 && !(c >= best?.c) && !solidPush(solids, (A.x + m.x) / 2, (A.y + m.y) / 2, (A.z + m.z) / 2, m.L * 0.3)) best = { Q, phi, dir, c, far: Math.hypot(d * m.L, A.y - m.y) };
    }
  }
  if (lane) lane.P = best?.Q ?? old;
  if (!best) return void (m.margin = margin);
  const { last, v, sprintT } = P;
  Object.assign(P, { sq: 1, lane: undefined, clear: undefined }, best.Q, { phi: best.phi, dir: best.dir, last, v, sprintT, sig: P.sig });
  m.rejoin = { x: m.x, y: m.y, z: m.z, T: Math.max(3, (best.far / m.cs) * 3) };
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
  if (!m.will) initWill(m);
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
    if (m.whale && (m.rejoin || m.hunt)) return null; // 道の高さへ戻りきってから・狩りを終えてから、次の行動へ
    if (!m.will && (m.evT -= dt) > 0) return null;
    let type = m.will ? willEvent(m, dt) : m.evWant ?? m.evs[Math.floor(m.r() * m.evs.length)];
    if (type === 'breathe' && m.whale) type = 'surface'; // 保護区：潮を吹き、背を丸めて潜る
    if (!type) return null;
    if (type === m.evWant || !m.will) m.evWant = null;
    m.ev = { type, t: 0, dur: span(m.r, (EVENTS[type] ?? EVENTS.breathe)[0]) };
  }
  const ev = m.ev;
  if (ev.type === 'leap' || ev.type === 'surface') return ev; // 進め方は cruise() の stepLeap・surfaceStep
  ev.t += dt;
  const p = ev.t / ev.dur;
  if (p >= 1) {
    m.evT = span(m.r, EVENTS[ev.type][1]);
    m.ev = null;
    if (m.will) willDone(m, ev.type);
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
  const ext = F ? Math.min(0.8, (F.S * FLOCK.rear) / P.R) : m.beh.school ? Math.abs(m.off[0]) / P.R : 0;
  P.w = (v / P.R) * pathSlow(P, m, v / P.R, ext, dt);
  P.v = P.w * P.R;
  P.phi += dt * P.w * P.dir;
}

export function cruise(m, ctx, dt, time) {
  const P = m.path;
  if (m.will && dt > 0) stepWill(m, dt, (_, layer) => reroute(m, ctx, layer));
  let ev = cruiseEvent(m, ctx, dt);
  const leap = ev?.type === 'leap' ? ev : null;
  const rise = ev?.type === 'surface' ? ev : null;
  if (leap || rise) ev = null;
  else if (m.wall !== undefined) leapWall(m, 1, dt); // 跳躍のあいだ狭めた、ガラスから離す幅を戻す
  let speedMul = (ev?.speed ?? rise?.speed ?? 1) * (m.will?.k ?? 1);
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
  if (leap && !(leap.plan ??= lidAhead(m, ctx, hx / hl, hz / hl, 4) ? null : leapPlan(m, ctx, (p, o) => pathPos(P, p, ctx.box.cx, o), phi, y, hl, A.x, A.z))) {
    m.ev = null;
    m.evT = span(m.r, [0.3, 0.9]);
    m.evTry = ((m.evTry ?? 0) + 1) % 20;
    if (m.evTry) m.evWant = 'leap';
  } else if (leap) ({ y, pitch, v, tail, roll } = leapStep(m, ctx, leap, dt, y, pitch, hx / hl, hz / hl, hl, EVENTS.leap[1]));
  else if (m.lphi) {
    // 跳んだあとは少しゆっくり泳いで群れの位置へ戻る
    const back = 0.35 * P.w * dt;
    m.lphi -= Math.sign(m.lphi) * Math.min(Math.abs(m.lphi), back);
  }
  if (rise) {
    // 流氷の下では水面へ上がらない（上がりかけなら、やめて道へ戻る）
    if (ctx.anchors?.land?.length) m.lid = ease(m.lid ?? 1, lidAhead(m, ctx, hx / hl, hz / hl, 1.5) ? 0 : 1, 2.5, dt);
    const s = surfaceStep(m, ctx, rise, dt, y, P.v);
    if (m.cy) m.cy = ease(m.cy, 0, 0.8, dt); // すれ違いで下がっていたぶんを戻す（lifeContact.js の yieldY）
    const open = m.lid ?? 1;
    y += (s.y - y) * open;
    pitch += (s.pitch - pitch) * open;
    rise.speed = 1 + (s.speed - 1) * open;
    tail = s.tail;
    m.kick = s.end ? 1 : s.kick;
    m.archT = s.end ? 0 : s.arch * open;
    if (s.end) {
      // 潜り終えたら、ふだんの道の高さへ、急がずに下りる（上の rejoin）
      (m.ev = null), (m.evT = span(m.r, EVENTS.breathe[1])), m.will && willDone(m, 'breathe');
      m.rejoin = { x: m.x, y, z: m.z, T: clamp((1.5 * Math.abs(y - A.y)) / Math.max(P.v * 0.6, 0.05), 2, 40) };
      y = A.y + u * k;
    }
  }
  if (ev) {
    if (ev.y !== undefined) {
      // 流氷の下では水面へ上がらない
      if (ctx.anchors?.land?.length) ev.w *= m.lid = ease(m.lid ?? 1, lidAhead(m, ctx, hx / hl, hz / hl, 1.5) ? 0 : 1, 2.5, dt);
      y += (ev.y - y) * ev.w;
    }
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
  if (m.rejoin) pitch += rejoin(m, dt, y);
  else m.y = y;
  m.pitch = pitch;
  m.roll = roll;
  m.v = v;
  m.kickTail = P.kickTail;
  m.tail = tailOf(m, v) * tail;
  keepInside(m, ctx);
}

/** 道を選び直したあと、前の位置からのずれを0にする（T 秒。無ければ約1秒）。上下に移る体の傾きを返す */
function rejoin(m, dt, y) {
  const J = m.rejoin;
  if (J.dx === undefined) Object.assign(J, { dx: J.x - m.x, dy: J.y - y, dz: J.z - m.z, k: 1 });
  const k0 = J.k;
  if (J.T) J.k = 1 - smooth((J.t = (J.t ?? 0) + dt / J.T));
  else J.k = ease(J.k, 0, 3, dt);
  m.x += J.dx * J.k;
  m.y = y + J.dy * J.k;
  m.z += J.dz * J.k;
  if (J.k < 0.01) m.rejoin = null;
  return J.T && dt > 0 ? clamp(Math.atan2((J.dy * (J.k - k0)) / dt, m.cs), -0.4, 0.4) : 0;
}
