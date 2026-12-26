import { TAU, clamp, ease, smooth, span, wrap } from './lifeKit.js';
import { groundY } from './lifeShore.js';
import { face } from './lifeWade.js';

/** 両生類・爬虫類の体の動かし方（lifeHerp.js から）：跳ねる・しぐさ・足の高さ・脚とくねり */
export const STILL = 0.12; // 足が地面から離れているとみなす高さ（体長の倍数）

/** 泳ぐ高さの上限（足の高さ）。背中が水面のすぐ下に来る。ワニ（low）は背と目を出す */
export const topY = (m, ctx) => ctx.box.surf - m.tall * (m.act?.float ? m.S.low : 1);

/** 水面で息をつぐときの、足の高さと体の傾き（鼻先が水面に出る） */
export const GULP = 0.55;
export const gulpY = (m, ctx) => Math.max(groundY(ctx, m.x, m.z), ctx.box.surf - m.L * (0.5 * Math.sin(GULP) - 0.03));

/** 跳ねる：向きを決めてから、放物線で1跳びずつ */
export function hop(m, dt) {
  const H = m.S.hop;
  const dx = m.gx - m.x;
  const dz = m.gz - m.z;
  const d = Math.hypot(dx, dz);
  m.v = 0;
  if (m.hopT > 0) {
    m.hopT = Math.max(0, m.hopT - dt / 0.26);
    const s = (m.hopD * dt) / 0.26;
    m.v = m.hopD / 0.26;
    m.x += Math.cos(m.yaw) * s;
    m.z -= Math.sin(m.yaw) * s;
    m.up = 4 * m.hopT * (1 - m.hopT) * H.h * m.L * (m.hopD / (H.d * m.L));
    if (m.hopT <= 0) (m.up = 0), (m.gap = span(m.r, H.gap));
    return false;
  }
  if (m.bump > 1) return (m.bump = 0), true;
  if (d < m.L * 0.25) return true;
  const err = wrap(Math.atan2(-dz, dx) - m.yaw);
  if ((m.gap = (m.gap ?? 0) - dt) > 0) return false;
  face(m, err, m.S.turn, dt);
  if (Math.abs(err) < 0.25) (m.hopT = 1), (m.hopD = Math.min(d, H.d * m.L * (0.6 + 0.6 * m.r())));
  return false;
}

/** その場にいるあいだのしぐさ：首を左右へ・頭を上下に・尾を振る */
export function gesture(m, dt, time) {
  const look = m.st === 'look' ? 1 : m.act?.roam ? 0.6 : m.st === 'bask' ? 0.35 : 0.12;
  m.bend = ease(m.bend ?? 0, Math.sin(time * 0.55 * m.tempo + m.ph) * Math.sin(time * 0.23 + m.ph * 2) * 2.4 * look, 2, dt);
  if (m.act?.sign === 'bob' && m.st !== 'move') {
    // 頭を上下に振る：ときどき、続けて数回
    if ((m.bobT = (m.bobT ?? span(m.r, [4, 15])) - dt) < -2.2) m.bobT = span(m.r, [10, 28]);
    if (m.bobT < 0) return 0.1 + 0.09 * Math.sin(-m.bobT * 14);
    return m.st === 'bask' ? 0.09 : 0.05;
  }
  if (m.act?.sign === 'stand' && m.st === m.act.st) return m.S.rear ?? 1.1; // 後ろ足で立つ（足の高さは standLift）
  return m.st === 'look' ? 0.07 : 0;
}

/** 立ち上がったとき、後ろ足が床に着いたままになるように体を持ち上げる量（lifePose.js の sag。下げる向きが正） */
const HIND = 0.26; // 体の中心から後ろ足まで（体長の倍数）
export const standLift = (m, lean) => (m.S.rear ? -HIND * Math.sin(clamp(m.pitch - lean, 0, 1.4)) : 0);

/** 足の高さ：地面、または泳ぐ高さ */
export function height(m, ctx, dt) {
  if (m.altHold) return void (m.altHold = false);
  const { L, S } = m;
  const g = groundY(ctx, m.x, m.z);
  const top = topY(m, ctx);
  if (m.up > 0) {
    if (g > m.base) m.base = Math.min(g, m.base + 10 * L * dt); // 高い所へ跳び乗るときは、なめらかに上へ
    return void (m.y = m.base + m.up);
  }
  m.base = g;
  const room = Math.max(0, top - g);
  const want = g + room * m.altT;
  m.alt = room > 0 ? clamp((m.y - g) / room, 0, 1) : 0;
  if (m.y - g < L * STILL && want - g < L * STILL) (m.y = ease(m.y, g, g > m.y ? 14 : 9, dt)), (m.vy = 0);
  else if (m.y > ctx.box.surf) m.y = Math.max(g, m.y + (m.vy = Math.min(0, m.vy ?? 0) - 4 * dt) * dt); // 水の外では落ちる
  else {
    m.vy = ease(m.vy ?? 0, clamp(((want - m.y) / L) * 3, -1, 1) * Math.max(0.3, S.swim * 0.5) * L, 4, dt);
    m.y += m.vy * dt;
    if (m.y < g) (m.y = g), (m.vy = 0);
  }
}

/** 脚の踏み出しと体のくねりを、姿勢（uPose）へ */
export function finish(m, dt, S, low, quiet = false) {
  if (quiet) (m.pose.amp = ease(m.pose.amp, 0, 6, dt)), (m.yw = 0);
  // 水に浮いた足は踏み出さない。paddle のある種（水辺の哺乳類）は、進むあいだ脚で水をかき続ける（浮いて待つあいだは小さく）
  const paddle = low || !S.paddle ? 0 : S.paddle * (m.st === 'move' || m.st === 'rise' ? 1 : 0.35);
  if (!low && S.paddle) m.step += dt * (m.st === 'move' ? 0 : 3);
  if (!low || S.hop) m.pose.amp = ease(m.pose.amp, paddle, 6, dt);
  const wave = quiet && low ? 0 : low ? S.wave * clamp(m.pose.amp / S.step, 0, 1) : (S.swimWave ?? S.wave) * (m.st === 'move' || m.st === 'rise' ? 1 : 0.15);
  m.pose.a = ease(m.pose.a, wave, 4, dt);
  m.pose.ph = m.step;
  m.tail = 1;
}
