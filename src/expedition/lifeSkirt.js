import { clamp, clampXZ, ease, insideXZ, smooth, solidPush } from './lifeKit.js';
import { shapePush } from './solidShape.js';

/**
 * ペンギン・アザラシ・ラッコのよけ方（水の中）。狭いすき間でも震えないよう、向きも位置も急に入れ替えない。座標は水槽ローカル。
 *   舵   … 行き先への向きを中心に、左右の向きを調べ、先が空いている向きへ舵を少しずつずらす（m.detour。lifeKit.js の steer が足す）。
 *          岩・陸・ガラス・ほかの生き物を同じように障害物とみなす。前に選んだ向きを優先するので、左右に迷わない
 *   押し … 頭・胴・尾の3点で、硬い物とほかの生き物からの押し出しをすべて足し合わせる。強さはめり込みに比例し（触れた瞬間は0）、
 *          速さとしてなめらかに加える。両側から挟まれれば釣り合って止まる。頭と尾で押しが違えば、すき間に沿う向きへ体が回る
 *   抜け … 進もうとしているのに進めないときは、ゆっくり後ろへ下がり、行き先を選び直す（m.reaim。各動きが決める）。続けて詰まるほど長く下がる
 */
export const SOFT = new Set(['diver', 'seal', 'raft', 'iguana']);

const SKIN = 0.1; // 体のまわりの余裕（体長の倍数）。ここへ入ると、ゆっくり押され始める
const PUSH = 6; // めり込みを戻す速さ（毎秒）。速く泳いでいるほど強くする（岩へ食い込まないように）
const RATE = 12; // 押しの立ち上がり（毎秒）
const VMAX = 0.9; // 押される速さの上限（体長/秒。泳ぐ速さのぶんを足す）
const WMAX = 1.6; // 押されて体が回る速さの上限（ラジアン/秒）
const FAN = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3];
const BACK = 0.4; // 抜けるために下がる速さ（体長/秒）
const THINK = 0.12; // 舵を考え直す間隔（秒）

const near = []; // 近くの硬い物・ほかの生き物（毎回使い回す）
const mates = [];
const F = { x: 0, z: 0 };
const T = [0, 0, 0];

/** 体の3点の位置（中心からのずれ、頭が +）と太さ */
function shapeOf(m) {
  const f = m.fit ?? {};
  const r = clamp(f.wide ?? m.L * 0.16, m.L * 0.1, m.L * 0.24);
  T[0] = Math.max(0, (f.fore ?? m.L * 0.5) - r);
  T[1] = 0;
  T[2] = Math.min(0, r - (f.aft ?? m.L * 0.5));
  return r;
}

const hardOf = (A) => (A ? (A.hard ??= A.ramp ? A.solids.concat(A.ramp) : A.solids) : []);

/** 近くの物を集める。小さな魚はよけない（向こうが逃げる） */
function gather(m, ctx, y, reach) {
  near.length = mates.length = 0;
  for (const s of hardOf(ctx.anchors)) if ((m.x - s.x) ** 2 + (y - s.y) ** 2 + (m.z - s.z) ** 2 < ((s.t === 'shape' ? s.br : s.r) + reach) ** 2) near.push(s);
  for (const o of ctx.agents ?? []) {
    if (o === m || o.air || !o.visible || o.L < m.L * 0.35) continue;
    const R = reach + o.L * 0.6;
    if (Math.abs(o.ry - y) < (m.L + o.L) * 0.16 && (o.rx - m.x) ** 2 + (o.rz - m.z) ** 2 < R * R) mates.push(o);
  }
}

/** 点 (x, z) から、ほかの生き物 o の体の軸までのずれを F に入れ、距離を返す */
function gapTo(o, x, z) {
  const ux = Math.cos(o.ryaw) * Math.cos(o.rpitch);
  const uz = -Math.sin(o.ryaw) * Math.cos(o.rpitch);
  const t = clamp((x - o.rx) * ux + (z - o.rz) * uz, -o.L * 0.36, o.L * 0.36);
  F.x = x - (o.rx + ux * t);
  F.z = z - (o.rz + uz * t);
  return Math.hypot(F.x, F.z);
}
const girth = (o) => clamp(o.fit?.wide ?? o.L * 0.14, o.L * 0.08, o.L * 0.24);

const S = { x: 0, z: 0 };
/** 押しを S に足す。同じ向きの押しは重ねない（流木は球が何個も重なっている）。逆向きの押しは打ち消し合う */
function add(x, z) {
  const l = Math.hypot(x, z);
  if (l < 1e-9) return;
  const k = Math.max(0, l - Math.max(0, (S.x * x + S.z * z) / l)) / l;
  S.x += x * k;
  S.z += z * k;
}
/** 点 (x, y, z) を太さ r の球として、硬い物とほかの生き物から押し出す向きの合計を S に入れる（縁で0、めり込むほど大きい） */
function pushAt(m, x, y, z, r) {
  S.x = S.z = 0;
  const skin = m.L * SKIN;
  for (const s of near) {
    let tx;
    let tz;
    if (s.t === 'shape') {
      const h = shapePush(s, x, y, z, r + skin);
      if (!h) continue;
      ({ tx, tz } = h);
    } else {
      const R = s.r + r + skin;
      const dy = y - s.y;
      if (Math.abs(dy) >= R) continue;
      const rr = Math.sqrt(R * R - dy * dy);
      const l = Math.hypot(x - s.x, z - s.z);
      if (l >= rr) continue;
      const ux = l > 1e-5 ? (x - s.x) / l : 1;
      const uz = l > 1e-5 ? (z - s.z) / l : 0;
      (tx = s.x + ux * rr), (tz = s.z + uz * rr);
    }
    const dx = tx - x;
    const dz = tz - z;
    const k = smooth(Math.hypot(dx, dz) / skin); // 縁で急に押し始めない
    add(dx * k, dz * k);
  }
  for (const o of mates) {
    const d = gapTo(o, x, z);
    const R = r + girth(o) + skin;
    if (d >= R || d < 1e-5) continue;
    const k = ((R - d) / d) * smooth((R - d) / skin) * 0.5; // 相手もよけるので半分
    add(F.x * k, F.z * k);
  }
}

/** 向き yaw へ進んだとき、どこまで空いているか（0〜1）。いま触れている物からは、離れていく向きなら空いているとみなす */
function clear(m, ctx, y, yaw, look, r, glass = true) {
  const d0 = solidPush(near, m.x, y, m.z, r)?.depth ?? 0;
  const ux = Math.cos(yaw);
  const uz = -Math.sin(yaw);
  for (let i = 1; i <= 4; i++) {
    const d = (look * i) / 4;
    const x = m.x + ux * d;
    const z = m.z + uz * d;
    if (glass && !insideXZ(ctx.box, x, z, m.margin * 0.6)) return (i - 1) / 4;
    const hit = solidPush(near, x, y, z, r);
    if (hit && hit.depth > d0 * (1 - i / 4)) return (i - 1) / 4;
    for (const o of mates) if (gapTo(o, x, z) < Math.min(r + girth(o), gapTo(o, m.x, m.z))) return (i - 1) / 4;
  }
  return 1;
}

/** 舵のずれ m.detour を決める：行き先の向きに近く、先が空いていて、前に選んだ向きから離れない所 */
function think(m, ctx, y, r) {
  const dx = m.aimX - m.x;
  const dz = m.aimZ - m.z;
  const far = Math.hypot(dx, dz);
  const look = Math.min(far, m.L * 0.9 + (m.v ?? 0) * 0.8);
  m.slowT = 1;
  if ((!near.length && !mates.length) || look < m.L * 0.3) return 0;
  const want = Math.atan2(-dz, dx);
  let best = 0;
  let cost = Infinity;
  for (const a of FAN) {
    const open = clear(m, ctx, y, want + a, look, r * 1.15);
    const c = (1 - open) * 3 + Math.abs(a) * 0.7 + Math.abs(a - (m.side2 ?? 0)) * 0.45;
    if (c < cost - 1e-6) (cost = c), (best = a);
  }
  // いま向いているすぐ先が物や仲間でふさがっているあいだは、曲がりきるまで速さを落とす（ガラスでは落とさない）
  m.slowT = 0.4 + 0.6 * clear(m, ctx, y, m.yaw, Math.min(look, m.L * 0.9), r, false);
  return best;
}

/** 進もうとしているのに進めていないか（2.5秒ごとに、泳いだはずの道のりの2割に届かない）。まだ分からなければ undefined */
function stuck(m, dt, touch, steering) {
  const P = (m.prog ??= { x: m.x, z: m.z, t: 0, way: 0, touch: 0 });
  P.t += dt;
  if (steering) P.way += (m.v ?? 0) * dt;
  if (touch) P.touch += dt;
  if (P.t < 2.5) return undefined;
  m.prog = null;
  return P.touch > 1 && P.way > m.L * 0.15 && Math.hypot(m.x - P.x, m.z - P.z) < Math.min(P.way * 0.2, m.L * 0.5);
}

/** 1フレームぶんよける（lifeSocial.js の social から）。跳ぶ・陸にいる・水ぎわへ寄るあいだは何もしない */
export function skirt(m, ctx, y, dt) {
  const K = (m.sk ??= { x: 0, z: 0, w: 0, t: m.r() * THINK });
  const off = m.air || m.pass || !m.visible;
  const r = shapeOf(m);
  const steering = !off && m.aimT === ctx.last;
  let fx = 0;
  let fz = 0;
  let fw = 0;
  const fast = (m.v ?? 0) / m.L;
  if (off) (m.side2 = 0), (m.slowT = 1);
  else {
    gather(m, ctx, y, m.L * 1.6 + (m.v ?? 0) * 0.8);
    const cp = Math.cos(m.pitch);
    const ux = Math.cos(m.yaw) * cp;
    const uz = -Math.sin(m.yaw) * cp;
    if (near.length || mates.length) {
      for (const t of T) {
        pushAt(m, m.x + ux * t, y + Math.sin(m.pitch) * t, m.z + uz * t, r);
        fx += S.x;
        fz += S.z;
        fw -= t * (ux * S.z - uz * S.x); // 頭と尾の押しの差で体が回る（yaw は +Y まわり）
      }
      const k = PUSH + 3 * fast;
      fx *= k / 2;
      fz *= k / 2;
      fw *= (k * 4) / (m.L * m.L);
    }
    if (K.back > 0) {
      // 狭い所から後ろへ下がって抜ける
      K.back -= dt;
      m.slowT = 0;
      fx -= ux * m.L * BACK;
      fz -= uz * m.L * BACK;
      if (K.back <= 0) m.reaim?.(m, ctx);
    } else if ((K.t -= dt) <= 0) (K.t = THINK), (m.side2 = steering ? think(m, ctx, y, r) : ((m.slowT = 1), 0));
  }
  const v = Math.hypot(fx, fz);
  const lim = Math.min(1, (m.L * (VMAX + fast * 1.2)) / Math.max(v, 1e-9));
  const rate = RATE + 5 * fast;
  K.x = ease(K.x, fx * lim, rate, dt);
  K.z = ease(K.z, fz * lim, rate, dt);
  K.w = ease(K.w, clamp(fw, -WMAX, WMAX), rate, dt);
  m.slow = ease(m.slow ?? 1, m.slowT ?? 1, m.slowT < (m.slow ?? 1) ? 8 : 2.5, dt);
  m.detour = ease(m.detour ?? 0, m.side2 ?? 0, 3, dt);
  if (off) return;
  m.x += K.x * dt;
  m.z += K.z * dt;
  m.yaw += K.w * dt;
  clampXZ(m.onLand ?? ctx.box, m, m.margin);
  if (K.back > 0) return void (m.prog = null);
  const s = stuck(m, dt, v > m.L * 0.02, steering);
  if (s === undefined) return;
  K.n = s ? Math.min(3, (K.n ?? 0) + 1) : 0;
  if (s) K.back = 1 + K.n * 0.7;
}
