import { clamp, ease, turnTo, span, smooth, randXZ, clampXZ, keepInside, steer, solidPush, solidTop } from './lifeKit.js';
import { flowYaw } from './lifeFlow.js';
import { initCruise } from './lifeCruise.js';
import { STATION } from './stationData.js';

/**
 * 定位（渓流魚）：流れに頭を向けて同じ場所にとどまり、流れてくる餌へ飛び出しては定位点へ戻る。数値と出典は stationData.js。
 *   定位点 … 1匹ずつ決まった場所（なわばり）。岩のすぐ下流・横（流れのゆるい所）を好み、順位の高い個体（番号の小さい個体）が
 *            上流側の良い場所を先に取る。間隔は体長 × terr、混んだ水槽では詰める
 *   定位   … 流れに押されて少し下がり、ひと蹴りで戻る。左右・上下に小さく揺れる。尾びれは流れの速さぶん振り続ける
 *   採餌   … feed 秒ごとに、横・斜め上（ときどき水面）へ体長 × reach まで飛び出し、流されながら向きを戻して下流側から定位点へ戻る
 *   追い払い … 定位点を離れた下位の個体がなわばりへ入ると、短く追って戻る。追われた個体は自分の定位点へ急いで戻る
 *   場所替え … 下位の個体ほど、ときどき定位点を選び直す
 *   アユ（graze）… 石・底の藻を、体を横倒しにしてこすり取る。なわばりを持てない数の個体は群れで周回する（群れアユ）
 *   群れで定位（shoal。オイカワ・カワムツ）… 群れの中心のまわりに詰めて並び、追い払わず、群れごと場所を替える
 * 流れの向きは lifeFlow.js（水槽ごとに決まっている向きと水槽の形から）。座標は水槽ローカル
 */
const lower = (m, o) => o.rank > m.rank || o.L < m.L * 0.9;
const yRange = (m, ctx) => {
  const { y0, y1 } = ctx.box;
  const [a, b] = m.beh.layer;
  const lo = Math.min(y1 - m.L * 0.1, y0 + Math.max(m.L * 0.22, (y1 - y0) * a));
  return [lo, Math.max(lo, Math.min(y1 - m.L * 0.12, y0 + (y1 - y0) * b))];
};

/** 定位点を選ぶ：岩のすぐ下流・横、上流側、ほかの個体の定位点から離れた所の点数が高い */
function focal(m, ctx, C = null, R = 0) {
  const { box, anchors } = ctx;
  const solids = anchors?.solids;
  const rocks = C ? [] : (anchors?.rocks ?? []);
  const [lo, hi] = yRange(m, ctx);
  const pad = m.L * 0.4;
  let best = null;
  let top = -Infinity;
  for (let i = 0; i < STATION.tries; i++) {
    let p;
    let y = lo + m.r() * (hi - lo);
    let s = m.r() * 0.3;
    let lee = false; // 岩の下流（渦の列）
    if (rocks.length && m.r() < STATION.rockBias) {
      const a = rocks[Math.floor(m.r() * rocks.length)];
      const yaw = flowYaw(ctx, a.x, a.z);
      const back = (a.r + m.L * span(m.r, [0.4, 0.9])) * (m.r() < 0.8 ? 1 : -0.4);
      const lat = (m.r() * 2 - 1) * (a.r + m.L * 0.4);
      p = { x: a.x - Math.cos(yaw) * back + Math.sin(yaw) * lat, z: a.z + Math.sin(yaw) * back + Math.cos(yaw) * lat };
      clampXZ(box, p, m.margin);
      y = clamp(a.y0 + a.h * span(m.r, [0.2, 1]), lo, hi);
      s += STATION.shelter;
      lee = back > 0;
    } else p = randXZ(ctx, m, C, R);
    if (C) y = clamp(C.y + (m.r() * 2 - 1) * R * 0.4, lo, hi);
    if (solids?.length && solidPush(solids, p.x, y, p.z, pad)) continue;
    if (!box.round && !C) {
      const yaw = flowYaw(ctx, p.x, p.z);
      s += ((((p.x - box.cx) * Math.cos(yaw) - p.z * Math.sin(yaw)) / Math.max(box.hx, box.hz)) * STATION.upBias) / (1 + m.rank * 0.5);
    }
    for (const o of ctx.stations) {
      if (o === m || !o.F) continue;
      const gap = Math.max(m.gap, o.gap);
      const d = Math.hypot(o.F.x - p.x, (o.F.y - y) * STATION.vert, o.F.z - p.z);
      if (d < gap) s -= (1 - d / gap) * 6;
    }
    if (s > top) (top = s), (best = { x: p.x, y, z: p.z, lee });
  }
  return best ?? { ...randXZ(ctx, m, C, R), y: (lo + hi) / 2 };
}

/** 群れで定位する種：群れの中心（共有）のまわりに並ぶ */
function shoalFocal(m, ctx) {
  const sh = m.sh;
  sh.shoal ??= focal(m, ctx);
  return focal(m, ctx, sh.shoal, Math.max(m.L * 1.2, m.L * STATION.shoalSpread * Math.cbrt(sh.n)));
}

const pick = (m, ctx) => (m.beh.shoal && m.sh ? shoalFocal(m, ctx) : focal(m, ctx));

export function initStation(m, ctx, sh, index = 0) {
  const { box } = ctx;
  const beh = m.beh;
  const area = 4 * box.hx * box.hz * (box.round ? Math.PI / 4 : 1);
  const n = sh?.n ?? 1;
  m.sh = sh;
  const terr = m.L * (beh.terr ?? 4);
  // アユ：なわばりを持てない数の個体は群れで周回する（群れアユ）。混みすぎると、なわばりをやめて全部が群れる
  if (beh.school && sh && (area / n < STATION.crowd * m.L * m.L || index >= Math.max(1, Math.floor(area / (terr * terr))))) {
    if (!sh.floats) (sh.floats = true), (sh.n = Math.max(1, n - index)); // 群れの大きさは群れアユの数
    m.mode = 'cruise';
    return initCruise(m, ctx, sh);
  }
  m.rank = index;
  m.gap = beh.shoal ? m.L * STATION.shoalGap : clamp(Math.sqrt(area / n) * 0.8, m.L * STATION.minGap, terr);
  (ctx.stations ??= []).push(m);
  m.F = pick(m, ctx);
  Object.assign(m, m.F);
  m.yaw = flowYaw(ctx, m.x, m.z);
  m.st = 'hold';
  m.t = span(m.r, [0.2, 1]) * feedGap(m);
  m.hq = m.r();
  m.hp = span(m.r, STATION.slipPeriod);
  m.lookT = m.r() * STATION.look;
  m.moveT = span(m.r, STATION.shift) * (0.3 + 0.7 * m.r());
  // 尾びれの速さ：定位中も流れの速さぶん泳いでいる（Bainbridge の式から、巡航に対する比）
  m.holdTail = clamp(((beh.flow ?? 1) + 1) / (beh.cruise + 1), 0.4, 2);
}

/** 岩の配置が変わった：定位点が岩の中になったら選び直す */
export function restation(m, ctx) {
  const solids = ctx.anchors?.solids;
  if (!m.F || !solids?.length || !solidPush(solids, m.F.x, m.F.y, m.F.z, m.L * 0.3)) return;
  if (m.sh?.shoal) m.sh.shoal = null;
  m.F = pick(m, ctx);
  if (m.st === 'hold') m.st = 'back';
}

const feedGap = (m) => (m.beh.feed ?? 10) * Math.min(2, 1 + STATION.rankFeed * m.rank);
const go = (m, st, T, dur = 4) => Object.assign(m, { st, T, t: dur });

/** 餌へ飛び出す先（横・斜め上。ときどき水面）。アユは石・底の藻へ */
function foray(m, ctx) {
  const { box, anchors } = ctx;
  const solids = anchors?.solids;
  const F = m.F;
  const yaw = flowYaw(ctx, F.x, F.z);
  const reach = m.L * (m.beh.reach ?? 2);
  for (let i = 0; i < 4; i++) {
    const side = (m.r() < 0.5 ? -1 : 1) * span(m.r, [0.3, 1]) * reach;
    const up = span(m.r, [-0.1, 0.6]) * reach;
    const p = { x: F.x + Math.cos(yaw) * up + Math.sin(yaw) * side, z: F.z - Math.sin(yaw) * up + Math.cos(yaw) * side };
    clampXZ(box, p, m.margin);
    let y;
    if (m.beh.graze) {
      const s = solids?.length ? solidTop(solids, p.x, p.z, 0) : -Infinity;
      y = Math.min(box.y1 - m.L * 0.2, Math.max(box.y0 + m.L * 0.06, s + m.L * 0.08));
    } else {
      const rise = m.r() < STATION.rise;
      y = rise ? box.y1 - m.L * 0.08 : clamp(F.y + span(m.r, [-0.2, 0.7]) * reach, box.y0 + m.L * 0.25, box.y1 - m.L * 0.15);
      if (solids?.length && solidPush(solids, p.x, y, p.z, m.L * 0.3)) continue;
    }
    return go(m, m.beh.graze ? 'graze' : 'dart', { x: p.x, y, z: p.z }, 3);
  }
  m.t = feedGap(m) * 0.5;
}

/** なわばりへ入ってきた下位の個体を追う（定位点を離れている個体だけ。群れアユも追い払う） */
function watch(m, ctx) {
  if (m.beh.shoal) return;
  const R = m.gap * STATION.guard;
  for (const o of m.beh.graze ? ctx.agents : ctx.stations) {
    if (o === m || o.c.id !== m.c.id || !o.visible) continue;
    const floater = o.mode !== 'station';
    if (!floater && (o.st === 'hold' || o.st === 'chase' || !lower(m, o))) continue;
    if (Math.hypot(o.rx - m.F.x, (o.ry - m.F.y) * STATION.vert, o.rz - m.F.z) > R || m.r() > STATION.chaseP) continue;
    m.foe = o;
    go(m, 'chase', null, STATION.chaseT);
    if (floater) {
      // 群れアユは体当たりをよけてから群れへ戻る（lifeSocial.js のずれ）
      const d = Math.hypot(o.rx - m.x, o.rz - m.z) || 1;
      o.ovx += ((o.rx - m.x) / d) * o.cs * 2;
      o.ovz += ((o.rz - m.z) / d) * o.cs * 2;
    } else if (o.st !== 'back') (o.st = 'back'), (o.T = null), (o.t = 4), (o.hurry = 1.6);
    return;
  }
}

/** 定位：流れに押されて下がり、ひと蹴りで戻る。左右・上下に小さく揺れる */
function hold(m, ctx, dt, time) {
  const F = m.F;
  const L = m.L;
  const yaw = flowYaw(ctx, F.x, F.z);
  m.hq = (m.hq + dt / m.hp) % 1;
  const kick = m.hq < 0.25;
  const along = L * STATION.slip * ((kick ? smooth(m.hq / 0.25) : 1 - (m.hq - 0.25) / 0.75) - 0.5);
  // 岩の下流では渦に合わせて体を大きく左右に振り、尾びれはゆっくり（カルマン歩容）
  const sway = STATION.sway * (F.lee ? STATION.lee : m.beh.shoal ? 1.6 : 1);
  const lat = L * sway * (Math.sin(time * 0.53 * m.tempo + m.ph) + 0.45 * Math.sin(time * 1.31 + m.ph * 2.3));
  // 定位点へ寄せる（離れていても巡航の速さまで）
  const dx = F.x + Math.cos(yaw) * along + Math.sin(yaw) * lat - m.x;
  const dy = F.y + L * STATION.bob * Math.sin(time * 0.7 + m.ph * 1.7) - m.y;
  const dz = F.z - Math.sin(yaw) * along + Math.cos(yaw) * lat - m.z;
  const k = Math.min(1 - Math.exp(-4 * dt), (m.cs * dt) / (Math.hypot(dx, dy, dz) || 1));
  m.x += dx * k;
  m.y += dy * k;
  m.z += dz * k;
  m.yaw = turnTo(m.yaw, yaw + 0.1 * Math.cos(time * 0.53 * m.tempo + m.ph), 2.5 * dt);
  m.pitch = ease(m.pitch, 0.04 * Math.sin(time * 0.9 + m.ph), 3, dt);
  m.roll = ease(m.roll, 0, 4, dt);
  m.v = 0;
  m.tail = m.holdTail * (kick ? 1.5 : 0.85) * (F.lee ? STATION.leeTail : 1);
  m.t -= dt;
  m.moveT -= dt;
  m.lookT -= dt;
  if (m.lookT <= 0) {
    m.lookT = STATION.look;
    watch(m, ctx);
    if (m.st !== 'hold') return;
  }
  if (m.t <= 0) return foray(m, ctx);
  // 場所替え：下位ほど頻繁（最上位は動かない）。群れで定位する種は、先頭が決めた新しい中心へ群れごと移る
  const shoal = m.beh.shoal && m.sh;
  if (shoal && m.rank > 0) {
    if (m.sh.moved === m.movedAt) return;
  } else {
    if (m.moveT > 0) return;
    m.moveT = span(m.r, STATION.shift) / (shoal ? 1 : Math.min(3, 0.4 + 0.4 * m.rank));
    if (shoal) (m.sh.shoal = null), (m.sh.moved = time);
    else if (m.rank === 0) return;
  }
  if (shoal) m.movedAt = m.sh.moved;
  m.F = pick(m, ctx);
  go(m, 'back', null, 8);
}

export function station(m, ctx, dt, time) {
  const F = m.F;
  const burst = Math.max(1.5, m.beh.burst ?? 4);
  m.t -= m.st === 'hold' ? 0 : dt;
  if (m.st === 'hold') hold(m, ctx, dt, time);
  else if (m.st === 'dart') {
    // 飛び出し：すばやく向きを変えて一気に寄る
    if (steer(m, ctx, dt, m.T.x, m.T.y, m.T.z, m.cs * burst * 0.8, { turn: m.turn * 4 }) || m.t <= 0) go(m, 'snap', m.T, span(m.r, STATION.snap));
  } else if (m.st === 'snap') {
    // 餌をくわえる：頭を少し上げ、流れに押されて下がり始める
    const yaw = flowYaw(ctx, m.x, m.z);
    m.v = ease(m.v, 0, 6, dt);
    m.pitch = ease(m.pitch, 0.3, 8, dt);
    m.x -= Math.cos(yaw) * m.L * 0.5 * dt;
    m.z += Math.sin(yaw) * m.L * 0.5 * dt;
    m.tail = 0.6;
    if (m.t <= 0) go(m, 'back', null, 6);
  } else if (m.st === 'graze') {
    // 藻を食む：石・底へ降り、体を横倒しにしてこすりながら少し進む
    if (!m.scr) {
      if (steer(m, ctx, dt, m.T.x, m.T.y, m.T.z, m.cs * 1.4, { turn: m.turn * 3 }) || m.t <= 0) (m.scr = (m.r() < 0.5 ? -1 : 1) * span(m.r, STATION.grazeRoll)), (m.t = span(m.r, STATION.grazeT)), (m.t0 = m.t);
    } else {
      const p = 1 - m.t / m.t0;
      m.roll = m.scr * Math.sin(Math.PI * clamp(p, 0, 1));
      m.pitch = ease(m.pitch, -0.25, 8, dt);
      m.x += Math.cos(m.yaw) * m.L * 1.2 * dt;
      m.z -= Math.sin(m.yaw) * m.L * 1.2 * dt;
      m.tail = 1.6;
      if (m.t <= 0) (m.scr = 0), go(m, 'back', null, 6);
    }
  } else if (m.st === 'chase') {
    const o = m.foe;
    const far = Math.hypot(m.x - F.x, m.z - F.z) > m.gap * STATION.chaseReach;
    if (!o || far || m.t <= 0 || steer(m, ctx, dt, o.rx, o.ry, o.rz, m.cs * burst, { turn: m.turn * 4 })) (m.foe = null), go(m, 'back', null, 6);
  } else {
    // 戻る：定位点の少し下流へ回り込み、下流側から流れに向かって定位点へ入る
    const yaw = flowYaw(ctx, F.x, F.z);
    const ahead = (m.x - F.x) * Math.cos(yaw) - (m.z - F.z) * Math.sin(yaw);
    const d = Math.hypot(m.x - F.x, m.y - F.y, m.z - F.z);
    const via = ahead > -m.L * 0.2 && d > m.L * 0.6 ? m.L * STATION.behind : 0;
    const sp = m.cs * (m.hurry ?? STATION.backSpeed) * (d < m.L ? 0.6 : 1);
    if (steer(m, ctx, dt, F.x - Math.cos(yaw) * via, F.y, F.z + Math.sin(yaw) * via, sp, { turn: m.turn * 2.5 }) ? !via : m.t <= 0) {
      m.st = 'hold';
      m.hurry = null;
      m.t = span(m.r, [0.5, 1.5]) * feedGap(m);
    }
  }
  if (m.st !== 'graze') m.roll = ease(m.roll, 0, 4, dt);
  keepInside(m, ctx);
}
