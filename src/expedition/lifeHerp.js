import { TAU, clamp, clampXZ, ease, smooth, solidPush, span, wrap, landFit } from './lifeKit.js';
import { claim, glideY, groundY, joinShore, slopeAt } from './lifeShore.js';
import { WET, navOf } from './lifeNav.js';
import { face, walkTo } from './lifeWade.js';
import { initUrge, urge } from './lifeMind.js';
import { herpOf } from './herpData.js';
import { decide, patchOf, placeFor, roamTo, startAt, swimmable, wayTo } from './lifeHerpPlan.js';
import { GULP, STILL, finish, gesture, gulpY, height, hop, standLift, topY } from './lifeHerpBody.js';
import { onWall, startWall, wallNear } from './lifeHerpWall.js';

/**
 * 両生類・爬虫類の動き。行動の選び方は lifeHerpPlan.js、値は herpData.js、地図は lifeNav.js（ホッキョクグマと同じ）。
 *   move   行き先まで歩く・跳ねる・泳ぐ（m.way の点を順にたどる）
 *   mount 水から陸へ上がる・slip 陸から水へ入る・sink 底へ沈む
 *   rise → gulp → sink 水面へ息をつぎに上がる
 *   snap   餌に食いつく
 *   up・cling・down ガラスを登る（lifeHerpWall.js）
 *   ほかは herpData.js の行動の名前（lie 休む・hide 物かげ・bask 日光浴・look 見回す・float 浮く など）で、その場でじっとしている
 * 高さは自分で決める（m.air）。m.alt は、底（0）から泳ぐ高さの上限（1）までの割合
 */
const go = (m, st, t = 0) => Object.assign(m, { st, t, p: 0 });

export function initHerp(m, ctx, sh) {
  const S = herpOf(m.c);
  m.S = { sink: Infinity, ...S, walk: m.beh.cruise };
  m.tall = m.fit?.tall ?? m.L * 0.12;
  m.margin = Math.min(m.margin, m.L * 0.32);
  m.pose = { a: 0, b: 0, amp: 0, ph: 0 };
  Object.assign(m, { step: m.r() * TAU, alt: 0, altT: 0, spin: S.side ? Math.PI / 2 : 0, bend: 0, sh, air: true, act: null, way: null });
  initUrge(m, S.need);
  joinShore(m, ctx);
  if (ctx.box.whole) (m.onLand = ctx.box.whole), (m.fit = { ...m.fit, ...landFit(ctx.box.whole) });
  const at = startAt(m, navOf(m, ctx));
  if (at) Object.assign(m, { x: at.x, z: at.z, yaw: at.yaw });
  else clampXZ(ctx.box.whole ?? ctx.box, m, m.margin);
  m.y = groundY(ctx, m.x, m.z);
  claim(m, { x: m.x, z: m.z });
  m.act = m.S.acts[0].wall || m.S.acts[0].roam ? m.S.acts[1] : m.S.acts[0];
  go(m, 'lie', span(m.r, [1, 14]));
}

/** 置き物が変わった：今の行き先をやめ、その場から選び直す */
export function resetHerp(m, ctx) {
  Object.assign(m, { way: null, leg: null, wallAt: null, spin: m.S.side ? Math.PI / 2 : 0, pitch: 0, goal: null, hopT: 0, up: 0 });
  const hit = solidPush(ctx.anchors.solids, m.x, m.y + m.L * 0.05, m.z, m.L * 0.1);
  if (hit && groundY(ctx, m.x, m.z) > m.y + m.L * 0.3) (m.x = hit.tx), (m.z = hit.tz); // 岩が重なって置かれた
  clampXZ(m.onLand ?? ctx.box, m, m.margin);
  go(m, 'lie', m.r());
}

/** 次の行動を選んで始める */
function next(m, ctx) {
  const N = navOf(m, ctx);
  const P = patchOf(m, N);
  if (!P) return go(m, 'lie', 10);
  const wet = P.kind === WET;
  if (wet && m.need.air >= 0.95) return go(m, 'rise');
  if (m.goal) {
    // 出入り口を通り終えた：決めてあった行動へ
    const a = m.goal;
    m.goal = null;
    return begin(m, ctx, N, P, a);
  }
  const o = decide(m, ctx, N, P);
  if (!o) return (m.act = m.S.acts.find((a) => !a.at || (a.at === 'water') === wet) ?? m.S.acts[0]), go(m, 'lie', span(m.r, [5, 15]));
  m.last = P.id;
  if (!o.gate) return begin(m, ctx, N, P, o.a, o);
  // 陸と水の出入り口まで行く
  const g = o.gate;
  m.act = o.a;
  m.goal = o.a;
  m.gate = g;
  m.then = wet ? 'mount' : 'slip';
  m.altT = wet && swimmable(m, ctx) ? 1 : 0;
  travel(m, wayTo(m, N, P, wet ? g.ex : g.x, wet ? g.ez : g.z));
}

function begin(m, ctx, N, P, a, o = {}) {
  m.act = a;
  m.then = 'do';
  m.dur = span(m.r, a.t);
  m.altT = a.float ? 1 : a.swim ? 0.25 + 0.7 * m.r() : 0;
  if (!a.swim && m.y - groundY(ctx, m.x, m.z) > m.L * STILL) return (m.goal = a), go(m, 'sink');
  if (a.wall) {
    const wall = o.wall ?? wallNear(m, ctx, N, P);
    if (!wall) return go(m, 'lie', m.dur * 0.3);
    m.wallNext = wall;
    m.then = 'wall';
    return travel(m, wayTo(m, N, P, wall.x, wall.z));
  }
  const spot = o.spot ?? (a.roam ? roamTo(m, ctx, N, P, a) : placeFor(m, ctx, N, P, a));
  if (!spot || Math.hypot(spot.x - m.x, spot.z - m.z) < m.L * 0.3) return perform(m);
  travel(m, wayTo(m, N, P, spot.x, spot.z));
}

function travel(m, way) {
  m.way = way ?? [];
  m.left = m.L * span(m.r, m.act.leg ?? [2, 6]);
  const end = m.way[m.way.length - 1];
  claim(m, end ? { x: end.x, z: end.z } : { x: m.x, z: m.z });
  go(m, 'move');
}

/** 着いた：決めてあった行動を始める */
function perform(m) {
  const a = m.act;
  claim(m, { x: m.x, z: m.z });
  if (!a.roam) return go(m, a.st, m.dur);
  // 少し進んでは止まる。止まったとき、ときどき食いつく
  m.wag = a.sign === 'wag' ? 1.6 : 0;
  go(m, a.st, span(m.r, a.pause ?? [1.5, 5]) + m.wag);
  m.bite = m.r() < (a.snap ?? 0);
}

/** 道をたどる。着いたら true */
function follow(m, ctx, dt) {
  const w = m.way;
  if (!w?.length) return true;
  const hit = m.bump > 1 && !(m.hopT > 0);
  m.gx = w[0].x;
  m.gz = w[0].z;
  const { S } = m;
  const swim = !S.hop && m.y - groundY(ctx, m.x, m.z) > m.L * STILL;
  let there;
  if (S.hop && !swim) there = hop(m, dt);
  else if (swim) {
    const step = m.step;
    there = walkTo(m, dt, (S.swim || S.walk) / S.walk, S.turn * 1.4);
    m.step = step + TAU * (S.beat ?? 1) * dt * clamp(m.v / ((S.swim || S.walk) * m.L), 0.35, 1);
  } else {
    // 走っては止まる種（dash）は、少し進むたびに一瞬止まる
    if (S.dash && (m.gap = (m.gap ?? 0) - dt) < -span(m.r, [0.3, 1.2])) m.gap = span(m.r, S.dash);
    there = walkTo(m, dt, S.dash ? (m.gap > 0 ? 1.6 : 0.02) : 1);
    if (S.dash && m.gap <= 0) m.pose.amp *= Math.exp(-8 * dt);
  }
  // 歩き回るときは、遠い行き先でも少し進んだら1度止まる
  m.left -= m.v * dt;
  if (hit || (m.left <= 0 && m.act.roam && m.then === 'do' && !swim && !(m.hopT > 0))) return (m.way = []), true;
  if (there) w.shift();
  return !w.length;
}

/** 陸へ上がる・水へ入る */
function startPass(m, ctx, st) {
  const g = m.gate;
  const b = st === 'mount' ? { x: g.x, y: groundY(ctx, g.x, g.z), z: g.z } : { x: g.ex, y: Math.max(groundY(ctx, g.ex, g.ez), topY(m, ctx)), z: g.ez };
  const far = Math.hypot(b.x - m.x, b.z - m.z) + Math.abs(b.y - m.y);
  go(m, st);
  m.leg = { a: { x: m.x, y: m.y, z: m.z }, b, T: clamp(far / (m.L * Math.max(m.S.swim * 0.6, m.S.walk, 0.15)), 0.9, 9) };
  claim(m, { x: g.x, z: g.z });
}
function pass(m, ctx, dt) {
  const { a, b, T } = m.leg;
  const err = wrap(Math.atan2(-(b.z - a.z), b.x - a.x) - m.yaw);
  face(m, err, m.S.turn * 1.5, dt);
  if (Math.abs(err) < 0.7) m.p += dt / T;
  const q = Math.min(1, m.p);
  const up = b.y > a.y;
  // 段が急なほど、上がるときは先に上へ・下りるときは先に前へ（角に体が入らない）
  const steep = clamp(Math.abs(b.y - a.y) / (Math.hypot(b.x - a.x, b.z - a.z) + 1e-6), 0, 1.4);
  const k = 0.25 + 0.2 * steep;
  const h = smooth(up ? (q - k) / (1 - k) : q / (1 - k));
  const v = smooth(up ? q / (1 - k * 0.6) : (q - k * 0.6) / (1 - k * 0.6));
  m.x = a.x + (b.x - a.x) * h;
  m.z = a.z + (b.z - a.z) * h;
  const y = Math.max(a.y + (b.y - a.y) * v, Math.min(groundY(ctx, m.x, m.z), Math.max(a.y, b.y)));
  m.y += clamp(y - m.y, -4 * m.L * dt, 4 * m.L * dt);
  m.pitch = ease(m.pitch, (up ? 1 : -1) * 0.8 * steep * Math.sin(Math.PI * q), 6, dt);
  m.step += (Math.PI * dt * 0.6) / Math.max(0.05, m.S.step * 4);
  m.pose.amp = ease(m.pose.amp, m.S.hop ? 0 : m.S.step, 5, dt);
  return q >= 1;
}

export function herp(m, ctx, dt, time) {
  if (dt <= 0) return;
  const { S, L } = m;
  // 範囲の端で戻されたずれは、行動の位置に取り込む（見えている所と、足もとの高さを測る所をそろえる）
  if (m.ox || m.oz) (m.x += m.ox), (m.z += m.oz), (m.ox = m.oz = m.ovx = m.ovz = 0);
  const a = m.act;
  urge(m, S.need, m.st === 'move' && !a?.roam ? 'move' : a?.st, dt);
  m.t -= dt;
  if (a?.roam) m.dur -= dt;
  let pitch = 0;
  let quiet = true; // 脚と体のくねりを止める
  let tail = 0;
  const ground = groundY(ctx, m.x, m.z);
  const aloft = m.y - ground > L * STILL;

  if (m.wallAt) {
    m.bend = ease(m.bend, 0, 3, dt);
    m.pose.ph = m.step;
    m.pose.a = ease(m.pose.a, m.v > L * 0.05 ? S.wave : 0, 5, dt);
    if (onWall(m, ctx, dt)) next(m, ctx);
    return;
  }
  switch (m.st) {
    case 'move':
      quiet = false;
      m.bend = ease(m.bend, clamp(-(m.yw ?? 0) * 1.1, -2, 2), 4, dt);
      if (follow(m, ctx, dt)) {
        if (m.then === 'mount' || m.then === 'slip') startPass(m, ctx, m.then);
        else if (m.then === 'wall') startWall(m, m.wallNext, m.dur);
        else perform(m);
      } else if (a.swim && a.roam && m.dur <= 0) next(m, ctx);
      else if (m.need.air >= 1 && !m.goal && ground < ctx.box.surf - L * 0.12) go(m, 'rise');
      break;
    case 'mount':
    case 'slip':
      quiet = false;
      if (!pass(m, ctx, dt)) return void finish(m, dt, S, true);
      m.altT = m.st === 'slip' && m.goal?.swim ? 1 : 0;
      m.leg = null;
      if (m.st === 'mount') m.need.air = 0;
      next(m, ctx);
      break;
    case 'rise': {
      quiet = false;
      const y = gulpY(m, ctx);
      pitch = GULP;
      m.step += TAU * (S.beat ?? 1) * dt;
      glideY(m, y, Math.max(S.swim, 0.3) * L * 0.9, dt);
      m.altHold = true;
      if (Math.abs(m.y - y) < L * 0.02 && m.pitch > GULP * 0.85) go(m, 'gulp', span(m.r, [1, 2.5]));
      break;
    }
    case 'gulp':
      pitch = GULP;
      m.altHold = true;
      glideY(m, gulpY(m, ctx), L * 0.3, dt);
      if (m.t <= 0) (m.need.air = 0), (m.altT = 0), go(m, 'sink');
      break;
    case 'sink':
      // 体を水平に近い姿勢にして、漂いながら底へ
      m.altT = 0;
      pitch = aloft ? -0.12 : 0;
      if (!aloft) next(m, ctx);
      break;
    case 'snap': {
      // 食いつく：体を前へ出して戻す
      const d = Math.sin(Math.PI * clamp(1 - m.t / 0.36, 0, 1)) * 0.07 * L;
      m.x += Math.cos(m.yaw) * (d - m.p);
      m.z -= Math.sin(m.yaw) * (d - m.p);
      m.p = d;
      pitch = -0.1;
      if (m.t <= 0) after(m, ctx);
      break;
    }
    default: {
      // その場でじっとしている
      m.v = 0;
      pitch = gesture(m, dt, time);
      if (m.wag > 0 && m.bite) (m.wag -= dt), (tail = 0.05);
      if (!a?.roam && a?.snap && !aloft && m.r() < a.snap * dt) return void go(m, 'snap', 0.36), void (m.dur = Math.max(4, m.t));
      if (m.need.air >= 1 && ground < ctx.box.surf - L * 0.12) return void go(m, 'rise');
      if (m.bump > 1 && !a?.float) (m.bump = 0), next(m, ctx);
      else if (m.t <= 0) {
        if (a?.roam && m.bite) (m.bite = false), go(m, 'snap', 0.36);
        else after(m, ctx);
      }
    }
  }
  height(m, ctx, dt);
  // 地面では傾きに沿い、泳ぐときは上下の動きに沿って体を傾ける
  const low = m.y - groundY(ctx, m.x, m.z) < L * STILL;
  const lean = low ? clamp(slopeAt(ctx, m, L * 0.18), -0.7, 0.7) : a?.float && S.tilt ? S.tilt : m.st === 'move' ? clamp((m.vy ?? 0) / Math.max(m.v, L * 0.15), -0.6, 0.6) * 0.8 : 0;
  m.pitch = ease(m.pitch, m.st === 'rise' || m.st === 'gulp' ? pitch : lean + pitch, 5, dt);
  m.sag = low ? standLift(m, lean) : 0;
  m.roll = 0;
  m.pose.b = S.tuck ? ease(m.pose.b, low ? 0 : a?.float ? 0.35 : 1, 4, dt) : ease(m.pose.b, tail, 6, dt); // カワウソ：潜って泳ぐあいだは脚をたたむ（mammalSwim.js）
  finish(m, dt, S, low, quiet);
}

/** 歩き回る行動の、次の1区切り。時間が来ていれば次の行動へ */
function after(m, ctx) {
  const a = m.act;
  if (!a?.roam && m.st === 'snap') return go(m, a.st, m.dur);
  if (!a?.roam || m.dur <= 0) return next(m, ctx);
  const N = navOf(m, ctx);
  const P = patchOf(m, N);
  const p = P && roamTo(m, ctx, N, P, a);
  if (!p) return next(m, ctx);
  if (a.swim && !a.float) m.altT = clamp(m.alt + (m.r() - 0.5) * 0.9, 0.15, 1);
  travel(m, wayTo(m, N, P, p.x, p.z));
}
