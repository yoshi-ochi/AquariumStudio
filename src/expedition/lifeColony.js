import { TAU, clamp, insideXZ, span, turnTo, wrap } from './lifeKit.js';
import { claim, groundY, pickSpot } from './lifeShore.js';
import { COLONY_TIME as T, colonyData } from './herdData.js';
import { bearNear, lurking } from './lifeFlee.js';

/**
 * ペンギンの群れ（保護区の広い陸だけ。lifeDiver.js の陸での動きの代わり）。同じ種は1つの群れになり、みんなで次をくり返す。
 *   stand 集まって立つ（コウテイペンギンは、ときどきぴったり寄り合う huddle）→ march 別の場所へ1列で歩く／tosea 1列で水ぎわへ →
 *   brink 水ぎわに集まってためらう → 1羽が飛び込むと次々に続く（飛び込みは lifeDiver.js）
 * 列は、先頭の1羽が道（route）を進み、k 番目は k×間隔だけ後ろの点を追う。海から上がった個体は、群れの立っている所まで歩いて加わる。
 * 陸では群れの中の場所（rank 番目の点）を受け持つ。m.out の間は群れを離れて海へ向かう（lifeDiver.js の ashore に任せる）
 */
const WIDE = 7; // 陸の奥行き・幅が体長のこの倍数より狭ければ、群れの動きはしない

/** 群れの中の k 番目の立つ所（ひまわりの種の並び）。中心 (0,0) */
const seat = (k, gap) => {
  const r = gap * 0.56 * Math.sqrt(k + 0.4);
  return [Math.cos(k * 2.39996 + 0.6) * r, Math.sin(k * 2.39996 + 0.6) * r];
};
const radius = (n, gap) => gap * 0.56 * Math.sqrt(n + 1);

/** 陸の点の足場がそろっているか（半径 r の中に段差・置き物がない） */
function level(ctx, x, z, r, L, y0 = groundY(ctx, x, z)) {
  const { land, whole } = ctx.box;
  if (x < land.x0 + r || !insideXZ(whole, x, z, r + 0.3)) return false;
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const d = r * Math.sqrt(i / 8);
    if (Math.abs(groundY(ctx, x + Math.cos(a) * d, z + Math.sin(a) * d) - y0) > 0.1 + L * 0.12 + d * 0.22) return false;
  }
  return true;
}

/** a から b へ、段差なしに歩いて行ける道（少し曲がる）。無ければ null */
function routeTo(ctx, a, b, L, r) {
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  if (d < 1e-3) return null;
  const [nx, nz] = [-(b.z - a.z) / d, (b.x - a.x) / d];
  const n = Math.max(4, Math.ceil(d / (L * 0.5)));
  for (const k of [r() - 0.5, r() - 0.5, 0.15, -0.15, 0, 0.45, -0.45, 0.8, -0.8]) {
    const pts = [];
    let y = groundY(ctx, a.x, a.z);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const off = Math.sin(Math.PI * u) * k * 0.45 * d;
      const p = { x: a.x + (b.x - a.x) * u + nx * off, z: a.z + (b.z - a.z) * u + nz * off };
      const g = groundY(ctx, p.x, p.z);
      if (Math.abs(g - y) > L * 0.3 || g < ctx.box.surf || !insideXZ(ctx.box.whole, p.x, p.z, L * 0.4)) break;
      y = g;
      pts.push(p);
    }
    if (pts.length <= n) continue;
    let s = 0;
    pts.forEach((p, i) => (p.s = i ? (s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z)) : 0));
    return { pts, len: s };
  }
  return null;
}
function at({ pts, len }, s) {
  const q = clamp(s, 0, len);
  let i = 1;
  while (i < pts.length - 1 && pts[i].s < q) i++;
  const [a, b] = [pts[i - 1], pts[i]];
  const k = (q - a.s) / Math.max(1e-6, b.s - a.s);
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
}

/** 立つ場所を選ぶ：平らで、ほかの種の群れ・寝ている生き物から離れた所。巣のある所（land.nests）を好む。from から min〜max m */
function camp(m, ctx, C, from, [min, max]) {
  const { land } = ctx.box;
  const r = radius(C.size, C.gap);
  let best = null;
  for (let i = 0; i < 40; i++) {
    const nest = land.nests?.length && m.r() < 0.35 ? land.nests[Math.floor(m.r() * land.nests.length)] : null;
    const p = nest ? { x: nest[0] + (m.r() - 0.5) * nest[2], z: nest[1] + (m.r() - 0.5) * nest[2] } : { x: land.x0 + r + m.r() * (land.x1 - land.x0 - r * 2), z: (m.r() * 2 - 1) * (land.hz - r) };
    const d = from ? Math.hypot(p.x - from.x, p.z - from.z) : 0;
    if (from && (d < min || d > max)) continue;
    if (!level(ctx, p.x, p.z, r, m.L)) continue;
    const room = Math.min(...ctx.colonies.filter((o) => o !== C && o.home).map((o) => Math.hypot(o.home.x - p.x, o.home.z - p.z) - radius(o.size, o.gap) - r), 6);
    const lying = Math.min(...m.shore.filter((o) => o.sh !== m.sh && o.air).map((o) => Math.hypot(o.x - p.x, o.z - p.z) - r - o.L), 4);
    const cost = Math.max(0, 2.5 - room) * 3 + Math.max(0, 1 - lying) * 2 + (p.x - land.x0) * 0.06 + m.r() * 1.5 - (nest ? 0.8 : 0);
    if (!best || cost < best.cost) best = { ...p, cost };
  }
  return best;
}

/** この個体の群れ（種ごとに1つ）。陸が狭い・水から上がれる所がなければ null */
export function colonyOf(m, ctx, sh, edges) {
  if (sh.colony !== undefined) return sh.colony;
  const { land, whole, surf } = ctx.box;
  sh.colony = null;
  if (!ctx.waterAt || !land || !whole || Math.min(land.x1 - land.x0, land.hz * 2) < m.L * WIDE || land.y > surf + m.S.climb * m.L || !edges.length) return null;
  const D = colonyData(m.c);
  const C = { D, gap: D.gap * m.L, size: Math.max(1, sh.n ?? 6), ph: 'stand', t: span(m.r, T.first), file: [], s: 0, face: m.r() * TAU, home: null, at: -1 };
  (ctx.colonies ??= []).push(C);
  C.home = camp(m, ctx, C, null, [0, 0]);
  return (sh.colony = C.home ? C : null);
}

/** 初めから群れの中に立たせる。(x, z) を返す */
export function seatFirst(m, C) {
  C.seated = (C.seated ?? -1) + 1;
  m.rank = C.seated;
  const [x, z] = seat(m.rank, C.gap);
  return { x: C.home.x + x, z: C.home.z + z };
}
/** 群れの中の場所を、置き場として取る（水ぎわの足場ではないので、d は無限大） */
export const campSpot = (x, y, z) => ({ x, y, z, ex: x, ez: z, d: Infinity });

const inCamp = (o) => o.st === 'ashore' && !o.out;
/** 内側の場所から順に、いちばん近い個体に割り当てる */
function seatAll(C, list) {
  const rest = [...list];
  for (let k = 0; rest.length; k++) {
    const [x, z] = seat(k, C.gap);
    rest.sort((a, b) => Math.hypot(a.x - C.home.x - x, a.z - C.home.z - z) - Math.hypot(b.x - C.home.x - x, b.z - C.home.z - z));
    rest.shift().rank = k;
  }
}

/** 列を作って歩き出す */
function setOut(C, list, route, to) {
  // 行き先に近い個体から順に並ぶ
  list.sort((a, b) => Math.hypot(a.x - to.x, a.z - to.z) - Math.hypot(b.x - to.x, b.z - to.z));
  Object.assign(C, { file: list, route, s: 0, t: 0, dest: to });
  list.forEach((o, i) => (o.file = i));
}

/** 群れ全体を進める（1コマに1回、陸にいる最初の個体から） */
function stepColony(m, ctx, C, dt, time, edges) {
  if (C.at === time) return;
  C.at = time;
  const here = m.sh.members.filter(inCamp);
  const pace = m.S.walk * m.L * 0.85;
  if (C.ph === 'stand') {
    const bear = here.length && bearNear(m, ctx, C.home.x, C.home.z); // 熊が来たら、みんなで離れる
    if ((C.t -= dt) > 0 && !(bear && C.t < 60)) return;
    C.t = span(m.r, T.stand) + (bear ? 60 : 0);
    C.face += (m.r() - 0.5) * 1.5;
    const q = bear ? 1 : m.r();
    if (C.D.huddle && here.length > 3 && !C.tight && q < 0.4) return void Object.assign(C, { tight: true, gap: C.D.huddle * m.L, t: span(m.r, T.huddle) }, seatAll({ ...C, gap: C.D.huddle * m.L }, here));
    if (C.tight) (C.tight = false), (C.gap = C.D.gap * m.L);
    if (q < 0.72 && here.length) {
      // 海へ：水ぎわの足場を1つ選び、その手前に集まる
      const list = q < 0.56 ? here : here.filter((_, i) => i % 2);
      const r = radius(list.length, C.D.gap * 0.7 * m.L);
      for (let i = 0; i < 8 && list.length; i++) {
        const e = edges[Math.floor(m.r() * edges.length)];
        const d = Math.hypot(e.x - e.ex, e.z - e.ez) || 1;
        const to = { x: e.x + ((e.x - e.ex) / d) * (r + m.L * 0.3), z: e.z + ((e.z - e.ez) / d) * (r + m.L * 0.3) };
        const first = list.reduce((a, b) => (Math.hypot(b.x - to.x, b.z - to.z) < Math.hypot(a.x - to.x, a.z - to.z) ? b : a));
        const route = routeTo(ctx, first, to, m.L, m.r);
        if (!route || !level(ctx, to.x, to.z, r * 0.6, m.L)) continue;
        setOut(C, list, route, to);
        return void Object.assign(C, { ph: 'tosea', edge: e });
      }
    }
    const to = here.length ? camp(m, ctx, C, C.home, [Math.max(3, m.L * 5), 18]) : null;
    const first = to && here.reduce((a, b) => (Math.hypot(b.x - to.x, b.z - to.z) < Math.hypot(a.x - to.x, a.z - to.z) ? b : a));
    const route = to && routeTo(ctx, first, to, m.L, m.r);
    if (!route) return void seatAll(C, here);
    setOut(C, here, route, to);
    C.home = to;
    C.ph = 'march';
    C.file.forEach((o, i) => (o.rank = i));
    return;
  }
  C.t += dt;
  C.file = C.file.filter(inCamp);
  const lead = C.file[0];
  if (!lead) return void Object.assign(C, { ph: 'stand', t: span(m.r, T.stand) * 0.5 });
  const gap = C.D.file * m.L;
  if (C.ph === 'brink') {
    if (C.t < C.wait) return;
    // 水ぎわに捕食者がいる間は飛び込まない。長くいれば、あきらめて戻る
    if (lurking(lead, ctx, C.edge.ex, C.edge.ez)) {
      if (C.t > 45) C.file.forEach((o) => (o.file = null)), Object.assign(C, { ph: 'stand', t: span(m.r, T.stand), file: [] });
      return;
    }
    // 1羽が飛び込むと、水ぎわに近い個体から次々に続く
    let t = 0;
    C.file.sort((a, b) => Math.hypot(a.x - C.edge.ex, a.z - C.edge.ez) - Math.hypot(b.x - C.edge.ex, b.z - C.edge.ez));
    for (const o of C.file) {
      const near = edges.filter((s) => Math.hypot(s.x - C.edge.x, s.z - C.edge.z) < m.L * 2 + C.gap * Math.sqrt(C.file.length));
      const s = pickSpot(o, near, 0.3) ?? C.edge;
      o.out = true;
      claim(o, s);
      Object.assign(o, { gx: s.x, gz: s.z, wait: 9, t, file: null, heard: Infinity });
      t += span(m.r, T.follow);
    }
    return void Object.assign(C, { ph: 'stand', t: span(m.r, T.stand), file: [] });
  }
  // 列：先頭が道の点に追いついている間だけ進める
  const p = at(C.route, C.s);
  if (C.s >= C.route.len || Math.hypot(lead.x - p.x, lead.z - p.z) < m.L * 0.7) C.s += pace * dt;
  const end = C.route.len + gap * (C.file.length - 1);
  if (C.s < end && C.t < (end / pace) * 2.5 + 20) return;
  if (C.ph === 'tosea') return void Object.assign(C, { ph: 'brink', t: 0, wait: span(m.r, T.brink) + 2 });
  C.file.forEach((o) => (o.file = null));
  seatAll(C, m.sh.members.filter(inCamp));
  Object.assign(C, { ph: 'stand', t: span(m.r, T.stand), file: [] });
}

/**
 * 陸の1羽を進める。行き先と歩く速さの倍率 { x, z, k } を返す。立っている間は向きも決める（yaw）。群れを離れている間は null
 */
export function colonyStep(m, ctx, dt, time, edges) {
  const C = m.sh.colony;
  if (!C || m.out) return null;
  stepColony(m, ctx, C, dt, time, edges);
  if (m.out) return null;
  const inFile = C.file.includes(m) ? C.file.indexOf(m) : -1;
  if (inFile >= 0 && C.ph !== 'brink') {
    const s = C.s - inFile * C.D.file * m.L;
    if (s < 0) {
      // 自分の番を待つ：行き先の方を向いて立つ
      const p = at(C.route, 0.5);
      return { x: m.x, z: m.z, k: 1, yaw: s > -m.L * 2 ? Math.atan2(-(p.z - m.z), p.x - m.x) : undefined };
    }
    if (s < C.route.len) {
      const p = at(C.route, s + m.L * 0.15);
      const d = Math.hypot(p.x - m.x, p.z - m.z) / m.L;
      return { ...p, k: clamp(0.3 + d * 1.6, 0.3, 1.45), yaw: undefined };
    }
  }
  const sea = inFile >= 0 && (C.ph === 'tosea' || C.ph === 'brink');
  const base = sea ? C.dest : C.home;
  if (!sea && (m.rank === undefined || m.sh.members.some((o) => o !== m && inCamp(o) && o.rank === m.rank && o.file == null))) {
    // 空いている、いちばん内側の場所
    const used = new Set(m.sh.members.filter((o) => o !== m && inCamp(o)).map((o) => o.rank));
    for (m.rank = 0; used.has(m.rank); m.rank++);
  }
  const [x, z] = seat(sea ? inFile : m.rank, sea ? C.D.gap * 0.7 * m.L : C.gap);
  // 向き：群れはおおむね同じ方を向き、1羽ずつときどき変える。水ぎわでは海を見る
  m.glance = (m.glance ?? 0) - dt;
  if (m.glance < 0) (m.glance = span(m.r, [5, 24])), (m.turn = (m.r() + m.r() - 1) * (sea ? 0.7 : C.tight ? 0.5 : 1.9));
  const face = sea ? Math.atan2(-(C.edge.ez - m.z), C.edge.ex - m.x) : C.tight ? Math.atan2(z, -x) : C.face;
  return { x: base.x + x, z: base.z + z, k: 1, yaw: face + (m.turn ?? 0), loose: true };
}

/** 立ったまま、足踏みして向きを変える。変えている間は true */
export function shuffleTo(m, yaw, dt) {
  const e = wrap(yaw - m.yaw);
  if (Math.abs(e) < 0.12) return false;
  m.yaw = turnTo(m.yaw, yaw, 0.9 * dt);
  m.step += 7 * dt;
  Object.assign(m.pose, { amp: m.S.step * 0.35, ph: m.step });
  m.roll += (Math.sin(m.step) * m.S.rock * 0.4 - m.roll) * Math.min(1, 8 * dt);
  return true;
}
