import { clamp, clampXZ, randXZ, TAU } from './lifeKit.js';

/**
 * 海面に浮かんで漂う（アオミノウミウシ）。腹を水面に出し、流されるままゆっくり動く。
 * 同じ水槽にギンカクラゲ・カツオノエボシがいれば、その触手のきわに頭を寄せてくっつき、一緒に流される（どちらもアオミノの餌）。
 * 1匹のクラゲに付く数は、まわりの長さとウミウシの体長で決まる。余った個体はひとりで漂う。
 */
const CROWD = 4; // ギンカクラゲ1匹に付く数の上限
const SIDE = 3; // カツオノエボシの片側に付く数の上限
const HEAD = 0.48; // 体の中心から口まで（体長の倍数）
const NIBBLE = 0.03; // 触手をかじって前後に動く幅（体長の倍数）
const SWING = 0.1; // 向きを揺らす幅（rad）

/**
 * クラゲごとの付く場所。h はクラゲ、L はウミウシの体長。{ x, z, yaw } はクラゲのローカル（m。yaw は頭の向き）。
 * 寸法は creatureSoftJelly.js の形（全長1）から
 */
const HOSTS = {
  // 円盤を囲む青い外套のふち（半径 0.21）を、まわりから囲む
  ginkakurage(h, L) {
    const r = h.L * 0.21 + L * HEAD;
    const n = clamp(Math.floor((TAU * r) / (L * 1.1)), 1, CROWD);
    return Array.from({ length: n }, (_, i) => {
      const a = ((n === 4 ? [0, 2, 1, 3][i] : i) / n) * TAU; // 4か所のときは、向かい合う側から埋める
      return { x: Math.cos(a) * r, z: -Math.sin(a) * r, yaw: a + Math.PI };
    });
  },
  // 浮き袋の後ろ寄り、個虫の房と触手が下がる所（x -0.22〜0.08、水面での浮き袋の半幅 0.065）の左右
  katsuonoeboshi(h, L) {
    const span = h.L * 0.3;
    const n = clamp(Math.floor(span / (L * 1.1)) + 1, 1, SIDE);
    const z = h.L * 0.065 + L * HEAD;
    return Array.from({ length: n * 2 }, (_, i) => {
      const s = i % 2 ? -1 : 1;
      const k = n === 1 ? 0.5 : (i >> 1) / (n - 1);
      return { x: h.L * 0.08 - span * k, z: s * z, yaw: (s * Math.PI) / 2 };
    });
  },
};
const slotsOf = (h) => HOSTS[h.c.id] ?? HOSTS[h.c.base];

/** 付くクラゲを選ぶ（付いている数がいちばん少ないもの）。生き物を入れ替えると作り直されるので、最初の1回だけでよい */
function cling(m, ctx) {
  let best = null;
  for (const h of ctx.agents ?? []) {
    if (!slotsOf(h) || !h.visible) continue;
    h.guests ??= [];
    h.slots ??= slotsOf(h)(h, m.L);
    if (h.guests.length < h.slots.length && (!best || h.guests.length < best.guests.length)) best = h;
  }
  if (!best) return null;
  const slot = best.slots[best.guests.length];
  best.guests.push(m);
  best.margin = Math.max(best.margin, Math.hypot(slot.x, slot.z) + m.L / 2); // 付いた個体ごとガラスの内に収める
  return { h: best, ...slot };
}

const surfY = (m, ctx) => Math.max(ctx.box.y0, (ctx.box.surf ?? ctx.box.y1 + 0.03) - m.beh.afloat * m.L);

export function initFloat(m, ctx) {
  const p = randXZ(ctx, m);
  const q = randXZ(ctx, m);
  Object.assign(m, { x: p.x, z: p.z, y: surfY(m, ctx), tx: q.x, tz: q.z, bob: m.r() * 100 });
}

/** ひとりで漂う */
export function float(m, ctx, dt) {
  m.bob += dt * m.tempo;
  const d = Math.hypot(m.tx - m.x, m.tz - m.z);
  if (d < m.L * 0.3) {
    const p = randXZ(ctx, m);
    Object.assign(m, { tx: p.x, tz: p.z });
  } else {
    const s = Math.min(d, m.cs * dt);
    m.x += ((m.tx - m.x) / d) * s;
    m.z += ((m.tz - m.z) / d) * s;
  }
  clampXZ(ctx.box, m, m.margin);
  m.y = surfY(m, ctx) + m.L * 0.012 * Math.sin(m.bob * 1.3);
  m.yaw += 0.06 * m.side * dt;
  m.pitch = 0.04 * Math.sin(m.bob * 0.9);
  m.roll = 0.05 * Math.sin(m.bob * 0.7 + 1);
  m.tail = 0.3;
}

/** クラゲに付いているとき、位置と向きを決めて true を返す（付いていなければ false）。クラゲの描画位置に付いて動く */
export function rideJelly(m, ctx, dt) {
  if (m.ride === undefined) {
    m.ride = cling(m, ctx);
    if (m.ride) m.wallAt = m.ride.h; // 付いている印：ガラス・ほかの生き物に押されない（クラゲのほうが受ける）
  }
  if (!m.ride) return false;
  const { h, x, z, yaw } = m.ride;
  m.bob += dt * m.tempo;
  const c = Math.cos(h.ryaw);
  const s = Math.sin(h.ryaw);
  const a = h.ryaw + yaw;
  const bite = m.L * NIBBLE * Math.sin(m.bob * 0.8);
  Object.assign(m, { px: m.rx, py: m.ry, pz: m.rz });
  m.x = m.rx = h.rx + x * c + z * s + Math.cos(a) * bite;
  m.z = m.rz = h.rz - x * s + z * c - Math.sin(a) * bite;
  // クラゲと同じ波で上下する（浅い水槽でクラゲが底につかえて高くなっても、水面からは離れない）
  const wave = clamp(h.ry + (h.beh.afloat ?? 0) * h.L - (ctx.box.surf ?? 0), -0.01 * h.L, 0.01 * h.L);
  m.y = m.ry = surfY(m, ctx) + wave;
  m.yaw = m.ryaw = a + SWING * Math.sin(m.bob * 0.35);
  m.pitch = m.rpitch = 0.03 * Math.sin(m.bob * 0.9);
  m.roll = 0.04 * Math.sin(m.bob * 0.7 + 1);
  m.tail = 0.4;
  m.v = 0;
  return true;
}
