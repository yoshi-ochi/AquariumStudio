import { TAU, clamp, ease, insideXZ, randXZ, smooth, span, wrap } from './lifeKit.js';
import { claim, groundY } from './lifeShore.js';
import { buildCreature } from './creatureBuilder.js';
import { canFly, flyForm, hubOf } from './creatureBirdFly.js';
import { FLIGHT } from './birdFlight.js';
import { flyFloor } from './lifeFlyFloor.js';
import { bearNear, birdAlarm } from './lifeFlee.js';

/**
 * 飛ぶ鳥（保護区のフィールドだけ。水槽では飛ばない）。lifeWade.js の「歩く・浮く」と行き来する。
 *   up 離陸 → air 飛ぶ → down 着陸（→ 歩く・浮く）。飛び込む種は air → dive（翼をたたんで水へ）→ 浮く、または水面から離陸
 * 位置 m.x・m.y・m.z は、飛んでいる間は胴の中ほど（飛ぶ形の原点）。立つ形とは hubOf のぶんだけずらして差し替える。
 * 飛び方の型と翼開長は birdFlight.js。速さ・高さ・時間は、見渡せる広さに合わせて実際より縮めた値【未】
 */
const G = 9.8;
const AIR = { flap: [25, 60], glide: [35, 90], soar: [50, 140], skim: [60, 150], bound: [6, 18], hover: [20, 50], burst: [3, 6] };
const REST = { flap: [15, 40], glide: [12, 35], soar: [15, 40], skim: [10, 25], bound: [8, 24], hover: [10, 28], burst: [50, 130] };
/** 入ったとき、すでに空にいる割合 */
const ALOFT = { flap: 0.6, glide: 0.65, soar: 0.75, skim: 0.8, bound: 0.4, hover: 0.55, burst: 0 };

const timeOf = (m, table) => { const k = m.wing.tags.has('low') && m.wing.style !== 'burst' ? 0.3 : 1; return span(m.r, table[m.wing.style]) * (table === AIR ? k : 1 / k); };

/** 足の下の高さ（水面か、海の外側の陸も含めた地面の高いほう） */
const floorAt = (ctx, x, z) => Math.max(ctx.box.surf, ctx.heightAt?.(x, z) ?? -Infinity, insideXZ(ctx.box.whole ?? ctx.box, x, z, 0) ? groundY(ctx, x, z) : -Infinity);

/** 飛んでいる間の下限の高さの地図（区画に1つ。lifeFlyFloor.js） */
function airFloor(ctx) {
  const root = ctx.box.whole ?? ctx.box;
  return (root.air ??= flyFloor((x, z) => floorAt(ctx, x, z), ctx.box.surf));
}

/** 飛べる鳥の用意（lifeWade.js の initWade の終わり）。フィールドでなければ何もしない */
export function initFly(m, ctx) {
  if (!ctx.waterAt || !canFly(m.c.id)) return;
  const F = (m.wing = FLIGHT[m.c.id]);
  const w = F.span * (m.L / m.c.len); // 翼開長（m）
  const quick = F.style === 'glide' || F.style === 'soar' || F.style === 'skim' ? 1 : 1.12;
  m.fly = null;
  m.air0 = {
    v: clamp(4.2 + 2.6 * Math.sqrt(w), 4.6, 9) * quick,
    beat: clamp(3.3 * w ** -0.85, 1.7, 11) * (F.wing.arm < 0.4 && F.style === 'flap' ? 1.35 : 1),
    room: clamp(9 + 13 * w, 11, 34), // 飛び回る広さ（中心からの半径 m）
    high: F.style === 'burst' ? [0.8, 1.8] : F.style === 'skim' ? [0.7, 6] : F.style === 'soar' ? [6 + 2 * w, 11 + 3 * w] : [1.6 + 1.6 * w, 4 + 4.2 * w],
  };
  m.flyIn = timeOf(m, REST) * m.r();
  if (m.r() < ALOFT[F.style] * (F.tags.has('low') ? 0.25 : 1)) aloft(m, ctx);
}

/** 初めから空にいる */
function aloft(m, ctx) {
  const a = m.r() * TAU;
  const d = m.air0.room * (0.25 + 0.6 * m.r());
  start(m, 'air');
  (m.x = Math.cos(a) * d), (m.z = Math.sin(a) * d);
  m.yaw = m.r() * TAU;
  m.fly.alt = span(m.r, m.air0.high);
  m.y = airFloor(ctx)(m.x, m.z) + m.fly.alt;
  m.v = m.air0.v;
  m.fly.t *= 0.3 + 0.7 * m.r();
}

function start(m, st) {
  claim(m, null);
  m.st = 'fly';
  m.sunk = false;
  m.fly = { st, p: 0, t: timeOf(m, AIR), vy: 0, yw: 0, ph: m.r() * TAU, beat: 1, bout: 0, fold: st === 'up' ? 1 : 0, up: 0, alt: span(m.r, m.air0.high), turn: m.r() < 0.5 ? 1 : -1, look: 0 };
  waypoint(m);
}

/** 地上・水面にいる間：時間が来たら飛び立つ。群れの種は、1羽が飛ぶと続く */
export function mayFly(m, ctx, dt, time) {
  if (!m.wing) return false;
  const alarm = birdAlarm(m, ctx, time); // 捕食者が近い：すぐ飛び立ち、群れも続く
  if ((m.flyIn -= dt) > 0 && !alarm) return false;
  const hub = hubOf(m.c.id) ?? flightOf(m);
  start(m, 'up');
  // 飛び立つ向き：いまの向きに近く、行く手に崖のないほう
  const cost = (a) => Math.max(...[1.5, 3.5, 6].map((d) => floorAt(ctx, m.x + Math.cos(m.yaw + a) * d, m.z - Math.sin(m.yaw + a) * d) - m.y - d * 0.25), 0) + Math.abs(a) * 0.15;
  m.fly.out = m.yaw + [0, 0.7, -0.7, 1.5, -1.5, 2.3, -2.3, 3.1].reduce((a, b) => (cost(b) < cost(a) - 1e-6 ? b : a));
  m.x += Math.cos(m.yaw) * hub.x * m.L;
  m.z -= Math.sin(m.yaw) * hub.x * m.L;
  m.y += hub.y * m.L;
  m.pitch = hub.tilt;
  m.v = m.air0.v * 0.25;
  if (m.wing.tags.has('g') || m.wing.tags.has('v')) for (const o of m.sh.members) if (o !== m && !o.fly && (alarm || m.r() < 0.75)) o.flyIn = Math.min(o.flyIn, alarm ? 0.1 + m.r() * 0.9 : 0.2 + m.r() * 3);
  return true;
}

/** 形を先に作って、立つ形との位置の差を得る */
function flightOf(m) {
  m.wings ??= buildCreature(flyForm(m.c), m.tint);
  return hubOf(m.c.id);
}

/** 次の行き先。帆翔する鳥は、輪の中心 */
function waypoint(m) {
  const a = m.r() * TAU;
  const d = m.air0.room * Math.sqrt(m.r()) * (m.wing.style === 'soar' ? 0.6 : 1);
  m.fly.go = { x: Math.cos(a) * d, z: Math.sin(a) * d };
  m.fly.alt = span(m.r, m.air0.high);
}

/** 降りる所：陸を歩く鳥は足の着く岸・浅瀬、泳ぐ鳥は水面でもよい。無ければ null */
function landing(m, ctx) {
  const { surf } = ctx.box;
  const { S } = m;
  let best = null;
  const flock = m.wing.tags.has('g') || m.wing.tags.has('v');
  const down = flock ? m.sh.members.filter((o) => o !== m && o.spot) : []; // 降りている・降りる途中の仲間
  for (let i = 0; i < 14; i++) {
    // 群れの種は、まず仲間のそばを探す
    const by = i < 9 && down.length ? down[Math.floor(m.r() * down.length)] : null;
    const p = randXZ({ box: ctx.box.whole ?? ctx.box }, m, by?.spot, 0.3 + m.L * 5);
    const g = groundY(ctx, p.x, p.z);
    const float = surf - S.sink * m.L;
    if (g < float && (S.stand || S.still)) continue;
    if (g > surf + Math.max(0.5, m.L)) continue;
    const y = Math.max(g, float);
    if ([0.2, 0.4, 0.6, 0.8, 0.92].some((k) => floorAt(ctx, m.x + (p.x - m.x) * k, m.z + (p.z - m.z) * k) + 0.4 > m.y + (y + m.L * 0.5 - m.y) * k + 0.4 * k)) continue; // 途中に崖がある
    const near = Math.min(...m.shore.map((o) => (o.spot ? Math.hypot(o.spot.x - p.x, o.spot.z - p.z) / (m.L + o.L) : 9)), 9);
    if (near < 0.45) continue;
    const mate = Math.min(20, ...(flock ? down.map((o) => Math.hypot(o.spot.x - p.x, o.spot.z - p.z)) : m.sh.members.filter((o) => o !== m && !o.fly).map((o) => Math.hypot(o.x - p.x, o.z - p.z))));
    const cost = Math.hypot(p.x - m.x, p.z - m.z) * (flock ? 0.12 : 0.3) + mate * (flock ? 1 : 0.4) + m.r() * (flock ? 2.5 : 5) + (bearNear(m, ctx, p.x, p.z) ? 20 : 0);
    if (!best || cost < best.cost) best = { ...p, y, cost };
  }
  return best;
}

/** 群れの先頭：空にいるいちばん前の番号の仲間 */
function leadOf(m) {
  if (!m.wing.tags.has('g') && !m.wing.tags.has('v')) return null;
  const all = m.sh.members.filter((o) => o.fly?.st === 'air');
  const k = all.indexOf(m);
  if (k <= 0) return null;
  const n = Math.floor(k / 7) * 7; // 7羽ごとに1つの群れ
  return k === n ? null : { lead: all[n], k: k - n };
}

/** 向き want・上下の速さ vy・速さ v へ、旋回で体を傾けながら近づける */
function steer(m, dt, want, vy, v, sharp = 1) {
  const f = m.fly;
  m.v = ease(m.v, v, 1.6, dt);
  const most = clamp(((G * 1.1) / Math.max(m.v, 1.5)) * sharp, 0.5, 4);
  f.yw = ease(f.yw, clamp(wrap(want - m.yaw) * 1.8, -most, most), 3.5, dt);
  m.yaw += f.yw * dt;
  f.vy = ease(f.vy, clamp(vy, -m.v * 0.75, m.v * 0.7), 3, dt);
  m.x += Math.cos(m.yaw) * m.v * dt;
  m.z -= Math.sin(m.yaw) * m.v * dt;
  m.y += f.vy * dt;
  m.roll = ease(m.roll, -Math.atan((m.v * f.yw) / G) * 1.15, 5, dt);
  m.pitch = ease(m.pitch, Math.atan2(f.vy, Math.max(m.v, 0.5)) * 0.8 + 0.03, 4, dt);
}

/** 羽ばたき。on 羽ばたくか・k 振れの大きさ・rate 速さの倍率。滑空中は翼を軽く上げて止める */
function beat(m, dt, on, k = 1, rate = 1) {
  const f = m.fly;
  f.beat = ease(f.beat, on ? k : 0, on ? 6 : 3.5, dt);
  if (f.beat > 0.02) f.ph += TAU * m.air0.beat * rate * dt;
  f.hold = m.wing.style === 'soar' ? 0.14 : 0.06;
}

/** 飛び方ごとに、羽ばたく・滑る・翼をたたむを切り替える */
function wingwork(m, dt, climb) {
  const f = m.fly;
  const { style } = m.wing;
  let fold = 0;
  f.bout -= dt;
  if (style === 'bound') {
    if (f.bout <= 0) (f.on = !f.on), (f.bout = f.on ? 0.35 + 0.35 * m.r() : 0.22 + 0.16 * m.r());
    fold = f.on ? 0 : 0.95;
    f.vy += (f.on ? 1.7 : -2.6) * dt * 2;
    beat(m, dt, f.on);
  } else {
    if (f.bout <= 0) {
      f.on = !f.on;
      const [flap, glide] = { flap: [[5, 12], [0.6, 1.4]], hover: [[3, 7], [0.5, 1.2]], glide: [[1.6, 3.6], [2.5, 6]], soar: [[0.8, 2], [6, 16]], skim: [[0.6, 1.6], [6, 14]], burst: [[1, 2], [0.8, 1.6]] }[style];
      f.bout = span(m.r, f.on ? flap : glide);
    }
    beat(m, dt, f.on || climb > 1.4, climb > 1.4 ? 1.1 : 0.9);
  }
  f.fold = ease(f.fold, fold, style === 'bound' ? 16 : 5, dt);
}

const STATES = {
  /** 離陸：地面をけって羽ばたき、向いている方へ上がる。水面からは低く助走する */
  up(m, ctx, dt) {
    const f = m.fly;
    f.p += dt;
    const run = m.L > 0.5 ? 0.9 : 0.25; // 大きな鳥ほど、低いまま速さをつける
    const k = smooth(f.p / run);
    f.fold = ease(f.fold, 0, 12, dt);
    beat(m, dt, true, 1.35, 1.15);
    const out = Math.hypot(m.x, m.z) > m.air0.room * 0.8 ? Math.atan2(m.z, -m.x) : f.out ?? m.yaw;
    steer(m, dt, out, (0.5 + 2.4 * k) * Math.min(1, m.air0.v / 6), m.air0.v * (0.45 + 0.5 * k));
    if (m.y > floorAt(ctx, m.x, m.z) + Math.min(1.6 + m.L, f.alt)) (f.st = 'air'), (f.p = 0), waypoint(m);
  },

  air(m, ctx, dt, time) {
    const f = m.fly;
    const { style, tags } = m.wing;
    const { v, room, high } = m.air0;
    f.p += dt;
    const base = airFloor(ctx);
    const ground = Math.max(base(m.x, m.z), base(m.x + Math.cos(m.yaw) * m.v * 0.9, m.z - Math.sin(m.yaw) * m.v * 0.9));
    const mate = leadOf(m);
    let [want, alt, speed] = [m.yaw, f.alt, v];
    if (mate) {
      // 群れ：先頭の斜め後ろ（v は雁行、g はまとまって）
      const { lead, k } = mate;
      const side = k % 2 ? 1 : -1;
      const row = Math.ceil(k / 2);
      const w = m.wing.span * (m.L / m.c.len);
      const [back, wide] = tags.has('v') ? [row * (w * 0.75 + m.L * 0.5), side * row * w * 0.95] : [row * (w + 0.35) * (1.1 + 0.5 * Math.sin(m.ph)), side * (w + 0.3) * (0.9 + 0.8 * Math.abs(Math.sin(m.ph * 3 + k)))];
      const [cx, cz] = [Math.cos(lead.yaw), -Math.sin(lead.yaw)];
      const [tx, tz] = [lead.x - cx * back - cz * wide, lead.z - cz * back + cx * wide];
      const [dx, dz] = [tx - m.x, tz - m.z];
      const d = Math.hypot(dx, dz);
      const ahead = dx * cx + dz * cz; // ＋ なら遅れている
      const far = smooth(d / (4 + 2 * w));
      want = Math.atan2(-(dz + cz * v * (1.2 - far)), dx + cx * v * (1.2 - far));
      if (d < 0.6 * w + 0.3) want = lead.yaw;
      speed = clamp(lead.v + ahead * 0.6, v * 0.7, v * 1.35);
      alt = lead.y + (tags.has('v') ? 0 : 0.5 * w * Math.sin(m.ph * 5)) + 0.12 * Math.sin(time * 0.7 + m.ph) - ground;
    } else if (style === 'soar') {
      // 帆翔：中心のまわりを回る。ときどき中心を移す
      const r = 4 + 1.6 * m.wing.span;
      const a = Math.atan2(m.z - f.go.z, m.x - f.go.x);
      const d = Math.hypot(m.x - f.go.x, m.z - f.go.z);
      const lead = f.turn * clamp((r - d) / r, -1, 0.6) * 1.2;
      want = d > r * 2.5 ? Math.atan2(-(f.go.z - m.z), f.go.x - m.x) : -(a + f.turn * Math.PI / 2 - lead);
      if (f.p > 26) (f.p = 0), waypoint(m);
      speed = v * 0.8;
    } else {
      if (Math.hypot(f.go.x - m.x, f.go.z - m.z) < Math.max(1.5, m.v * 0.7) || f.p > 14) (f.p = 0), waypoint(m);
      want = Math.atan2(-(f.go.z - m.z), f.go.x - m.x);
      if (style === 'skim') alt = high[0] + (high[1] - high[0]) * (0.5 + 0.5 * Math.sin(time * 0.75 + m.ph)) ** 2; // 波すれすれから上がっては下りる
    }
    if (Math.hypot(m.x, m.z) > room * 1.15) want = Math.atan2(m.z, -m.x); // 広がりすぎない
    if (m.y < base(m.x, m.z) - 0.6) {
      // 崖の下から飛び立った：崖から離れながら上がる
      const [gx, gz] = [base(m.x + 2, m.z) - base(m.x - 2, m.z), base(m.x, m.z + 2) - base(m.x, m.z - 2)];
      if (Math.hypot(gx, gz) > 0.2) want = Math.atan2(gz, -gx);
      speed = v * 0.7;
    }
    if (f.hang > 0) return hover(m, dt, time);
    const climb = (Math.max(alt, 0.5 + m.L * 0.6) + ground - m.y) * 1.2;
    steer(m, dt, want, climb, speed);
    wingwork(m, dt, climb);
    const over = m.y - ctx.box.surf;
    const deep = (x, z) => insideXZ(ctx.box, x, z, 1) && ctx.box.surf - groundY(ctx, x, z) > m.L * 0.8 && floorAt(ctx, x, z) <= ctx.box.surf;
    const water = deep(m.x, m.z) && deep(m.x + Math.cos(m.yaw) * 2, m.z - Math.sin(m.yaw) * 2) && deep(m.x + Math.cos(m.yaw) * 4.5, m.z - Math.sin(m.yaw) * 4.5);
    if (style === 'hover' && (f.look -= dt) <= 0) {
      f.look = 5 + 8 * m.r();
      if (water && over > 0.8) f.hang = 1 + 1.4 * m.r();
    } else if (tags.has('dive') && style !== 'hover' && (f.look -= dt) <= 0) {
      f.look = 14 + 26 * m.r();
      if (water && over > 1.5 && f.t < AIR[style][1] * 0.8) (f.st = 'dive'), (f.p = 0);
    }
    if ((f.t -= dt) > 0) return;
    if ((f.spot = landing(m, ctx))) {
      (f.st = 'down'), (f.p = 0), claim(m, { x: f.spot.x, z: f.spot.z });
      // 群れの種は、1羽が降りると続く
      if (tags.has('g') || tags.has('v')) for (const o of m.sh.members) if (o.fly?.st === 'air' && m.r() < 0.75) o.fly.t = Math.min(o.fly.t, 1 + m.r() * 7);
    } else f.t = 5 + 5 * m.r();
  },

  /** 飛び込み：翼をたたんで水面へ落ちる。泳ぐ鳥はそのまま浮き、ほかは水面からすぐ飛び立つ */
  dive(m, ctx, dt) {
    const f = m.fly;
    f.p += dt;
    beat(m, dt, false);
    f.fold = ease(f.fold, 0.9, 7, dt);
    f.vy = Math.max(f.vy - 11 * dt, -13);
    m.v = ease(m.v, m.air0.v * 0.35, 1.5, dt);
    m.x += Math.cos(m.yaw) * m.v * dt;
    m.z -= Math.sin(m.yaw) * m.v * dt;
    m.y += f.vy * dt;
    m.roll = ease(m.roll, 0, 5, dt);
    m.pitch = ease(m.pitch, Math.atan2(f.vy, m.v), 6, dt);
    if (m.y > ctx.box.surf) return;
    if (m.S.stand) {
      Object.assign(f, { st: 'up', p: 0.1, vy: 1.5, t: Math.max(f.t, 6) });
      (m.pitch = 0.3), (m.y = ctx.box.surf + 0.02);
    } else touch(m, ctx, m.y), (m.flyIn = 2 + 5 * m.r()); // 獲物をのんだら、またすぐ飛ぶ
  },

  /** 着陸：行き先へ滑り降り、手前で体を起こして羽ばたき、速さを落とす */
  down(m, ctx, dt) {
    const f = m.fly;
    f.p += dt;
    const { spot } = f;
    const hub = hubOf(m.c.id) ?? { x: 0, y: 0.3, tilt: 0.3 };
    const [dx, dz] = [spot.x - m.x, spot.z - m.z];
    const d = Math.hypot(dx, dz);
    const y = spot.y + hub.y * m.L;
    const near = smooth(1 - d / Math.max(2.5, m.air0.v * 0.9));
    const lane = Math.abs(wrap(Math.atan2(-dz, dx) - m.yaw));
    const v = m.air0.v * (0.9 - 0.68 * near) * (lane > 1 ? 0.75 : 1);
    const drop = (y - m.y) / Math.max(0.35, d / Math.max(v, 0.5));
    steer(m, dt, Math.atan2(-dz, dx), Math.max(drop, floorAt(ctx, m.x, m.z) + 0.1 - m.y), v, 1.6);
    m.pitch = ease(m.pitch, lerpTilt(hub.tilt, near), 6, dt);
    beat(m, dt, near > 0.25 || drop > 0, 1.1, 1.05);
    f.fold = ease(f.fold, 0, 5, dt);
    if ((d < 0.08 + m.L * 0.25 && Math.abs(m.y - y) < 0.05 + m.L * 0.25) || f.p > 16) touch(m, ctx, m.y);
  },
};
const lerpTilt = (tilt, near) => -0.12 * (1 - near) + (tilt + 0.25) * near;

/** 停空飛翔：体を起こして速く羽ばたき、下を見る。そのあと飛び込む（飛び込まない種は、また飛ぶ） */
function hover(m, dt, time) {
  const f = m.fly;
  f.hang -= dt;
  m.v = ease(m.v, 0.25, 2.5, dt);
  m.x += Math.cos(m.yaw) * m.v * dt;
  m.z -= Math.sin(m.yaw) * m.v * dt;
  f.vy = ease(f.vy, Math.sin(time * 5 + m.ph) * 0.12, 4, dt);
  m.y += f.vy * dt;
  m.roll = ease(m.roll, 0, 4, dt);
  m.pitch = ease(m.pitch, 0.45, 4, dt);
  f.fold = ease(f.fold, 0, 6, dt);
  beat(m, dt, true, 1, 1.35);
  if (f.hang <= 0) (f.hang = 0), m.wing.tags.has('dive') && ((f.st = 'dive'), (f.p = 0));
}

/** 地面・水面に着いた：立つ形へ戻し、歩く・浮く動きへ */
function touch(m, ctx, y) {
  const hub = hubOf(m.c.id) ?? { x: 0, y: 0.3 };
  m.x -= Math.cos(m.yaw) * hub.x * m.L;
  m.z += Math.sin(m.yaw) * hub.x * m.L;
  const foot = Math.max(groundY(ctx, m.x, m.z), ctx.box.surf - m.S.sink * m.L);
  m.y = clamp(y - hub.y * m.L, foot, foot + m.L * 0.3);
  Object.assign(m, { fly: null, pitch: 0, roll: 0, v: 0, yw: 0, ox: 0, oz: 0, oy: 0, ovx: 0, ovz: 0, ovy: 0, gx: m.x, gz: m.z, flyIn: timeOf(m, REST), legged: false, held: null, bump: 0, edge: 0 });
  claim(m, { x: m.x, z: m.z });
}

/** 1コマ進める。描く位置もここで決める（水槽の範囲・ほかの生き物との接触は、飛んでいる間は見ない） */
export function fly(m, ctx, dt, time) {
  STATES[m.fly.st](m, ctx, dt, time);
  if (!m.fly) return;
  // 同じ種どうしは、翼が触れない間を空ける
  const gap = 0.8 * m.wing.span * (m.L / m.c.len) + 0.1;
  for (const o of m.sh.members) {
    if (o === m || !o.fly) continue;
    const [dx, dy, dz] = [m.x - o.x, m.y - o.y, m.z - o.z];
    const d = Math.hypot(dx, dy * 2, dz);
    if (d >= gap) continue;
    const k = (1.4 * dt * (gap - d)) / gap / Math.max(d, 0.05);
    (m.x += dx * k), (m.z += dz * k), (m.y += (dy || 0.05) * k);
  }
  const low = floorAt(ctx, m.x, m.z) + m.L * 0.12;
  if (m.fly.st !== 'dive' && m.y < low) (m.y = ease(m.y, low, 10, dt)), (m.fly.vy = Math.max(0, m.fly.vy));
}
