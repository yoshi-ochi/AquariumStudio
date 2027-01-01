import { clamp, clampXZ, ease, smooth } from './lifeKit.js';
import { groundY } from './lifeShore.js';
import { shove } from './lifeKeel.js';

/**
 * 生き物どうしの接触（tankLife.js の updateLife が、全部の生き物を動かしたあとに1回呼ぶ）。触れ合うところまでは近づくが、体は食い込まない。
 * 体は、頭から尾までの軸に太さ（横 w・上下 h）を持たせた形とみなす。立っている鳥・ペンギンは縦の棒になる。
 *   泳ぐもの   上下にすれ違う（横へは押されないので横滑りしない）。大きな生き物は、数秒先にぶつかる相手を見て早めに高さを変える
 *   歩く・浮く  水平に押し合って止まる。段差の向こうや水ぎわの外へは押し出さず、動けるほうが動く
 * 重い（長い）ほうはほとんど動かず、軽いほうがよける。穴・砂・海藻・宿主に入り込むのが本来の姿の生き物は除く
 */
export const CONTACT = {
  skin: 0.12, // 触れる手前で、ゆっくり離れ始める幅（太さの和に対する割合）
  rate: [16, 14], // 食い込みを戻す速さ（1/秒）。2つめは、近づく速さ（体長/秒）1あたりの足しぶん
  max: 1.6, // 押される速さの上限（体長/秒。泳ぐ速さのぶんを足す）
  soft: 0.35, // クラゲ（lifeJelly.js）が押される速さの上限（体長/秒）
  look: [0.8, 1.7, 2.8, 4.2], // 大きな生き物が先を見る時間（秒）
  quick: [0.15, 0.35, 0.6], // 速く泳ぐペンギン・アザラシなどが先を見る時間（秒）
  big: 0.6, // 先を見る体長（m）
  climb: 0.3, // 高さを変える速さの上限（体長/秒）
  hold: 0.92, // 歩く生き物の間がこれより詰まったら、さらに食い込む動きを取り消す（太さの和に対する割合）
  back: 0.12, // すれ違ったあと、もとの高さへ戻る速さ（1/秒）
};
const SKIP = new Set(['crevice', 'burrow', 'cling', 'host']);
const FLOOR = new Set(['walk', 'rest', 'wade', 'herp']);
const SWIM = new Set(['swim', 'toLand', 'leap']);
const FLY = new Set(['hop', 'dive', 'mount', 'slip']); // 跳び上がり・飛び込みの途中

/** 今の体の形。軸の中心 (x, y, z)・軸の向き (ux, uz)・軸の半分の長さ half・太さ w, h */
function shape(m) {
  const b = (m.hull ??= { m });
  const f = m.fit ?? {};
  const { L } = m;
  const st = m.stand ?? 0;
  const own = m.stand !== undefined; // 立つ・腹ばいを切り替える生き物（ペンギン）
  const cp = Math.cos(m.rpitch);
  const sp = Math.abs(Math.sin(m.rpitch));
  const fore = own ? L * 0.5 * (1 - st) : f.fore ?? L * 0.45;
  const aft = own ? L * 0.46 * (1 - st) : f.aft ?? L * 0.45;
  b.w = own ? L * 0.17 : clamp((f.wide ?? L * 0.12) * 0.9, L * 0.03, L * 0.55);
  const tall = own ? L * (0.15 + 0.31 * st) : clamp((f.tall ?? L * 0.24) * 0.42, L * 0.03, L * 0.6);
  b.h = tall * cp + ((fore + aft) / 2) * sp * 0.8;
  b.half = Math.max(0, ((fore + aft) / 2) * cp * 0.95 - b.w);
  b.ux = Math.cos(m.ryaw);
  b.uz = -Math.sin(m.ryaw);
  const c = ((fore - aft) / 2) * cp;
  b.x = m.rx + b.ux * c;
  b.z = m.rz + b.uz * c;
  b.y = m.ry + (own ? L * 0.46 * st : f.mid ?? 0);
  b.floor = FLOOR.has(m.mode) || (own && st > 0.5) || (m.mode === 'seal' && m.air);
  if (m.q) (b.half = 0), (b.w = b.h = L * 0.42), (b.x = m.rx), (b.z = m.rz), (b.y = m.ry); // 傾いて泳ぐクラゲ：傘だけを見る（触手は触れ合ってもすり抜ける）
  // 上下によけられるのは水の中を泳いでいるときだけ（海面に浮く種は横へだけ）
  b.free = !b.floor && m.beh.afloat == null && (!m.st || !(m.mode === 'diver' || m.mode === 'seal' || m.mode === 'raft') || SWIM.has(m.st));
  b.mass = L ** 3 * (FLY.has(m.st) || m.perch ? 1e6 : 1); // 跳んでいる途中は進路を変えられず、着底生物に乗ったウミウシ（lifePerch.js）は動かないので、相手がよける
  b.vy = 0; // 先を見て高さを変える速さ（このコマの合計）
  return b;
}

const G = { d: 0, nx: 0, nz: 0 };
/** 2本の軸の水平の距離 d と、b から a へ向かう向き n。t 秒後の位置で測る */
function gap(a, b, t = 0) {
  const ax = a.x + a.ux * (a.m.v ?? 0) * t;
  const az = a.z + a.uz * (a.m.v ?? 0) * t;
  const rx = ax - b.x - b.ux * (b.m.v ?? 0) * t;
  const rz = az - b.z - b.uz * (b.m.v ?? 0) * t;
  // 線分どうしの最も近い点（a は中心 + ua·s、b は中心 + ub·q）
  const c = a.ux * b.ux + a.uz * b.uz;
  const d1 = a.ux * rx + a.uz * rz;
  const d2 = b.ux * rx + b.uz * rz;
  const den = 1 - c * c;
  let s = den > 1e-6 ? clamp((c * d2 - d1) / den, -a.half, a.half) : clamp(-d1, -a.half, a.half);
  const q = clamp(c * s + d2, -b.half, b.half);
  s = clamp(c * q - d1, -a.half, a.half);
  const dx = rx + a.ux * s - b.ux * q;
  const dz = rz + a.uz * s - b.uz * q;
  G.d = Math.hypot(dx, dz);
  // 軸が交わっているときは、中心どうしの向きへ離す
  const l = G.d > 1e-4 ? G.d : Math.hypot(rx, rz);
  G.nx = l > 1e-4 ? (G.d > 1e-4 ? dx : rx) / l : a.uz;
  G.nz = l > 1e-4 ? (G.d > 1e-4 ? dz : rz) / l : -a.ux;
  return G.d;
}

/** 高さを変えられる余地（上・下） */
const above = (a, box) => (box.surf ?? box.y1) - a.h - a.y;
const below = (a, box) => a.y - a.h - (box.floor ?? box.y0);

/** a を上下に dy だけ動かす */
function lift(a, dy) {
  const { m } = a;
  a.y += dy;
  m.ry += dy;
  if (m.reaim) m.y += dy;
  else m.cy = (m.cy ?? 0) + dy;
}

/** (x, z) から (dx, dz) だけ動くと、足もとの高さが変わる（段差を越える）か */
const ledge = (ctx, m, x, z, dx, dz) => Math.abs(groundY(ctx, x + dx, z + dz) - groundY(ctx, x, z)) > m.L * 0.1;

/** a を水平に動かす。床の生き物は、段差の向こう・範囲の外へは動かない。動いた割合を返す */
function slide(a, ctx, dx, dz) {
  const { m } = a;
  const p = { x: m.rx + dx, z: m.rz + dz };
  clampXZ(m.onLand ?? ctx.box, p, Math.min(m.margin, m.L * 0.3));
  const mx = p.x - m.rx;
  const mz = p.z - m.rz;
  // 描く位置と行動の位置（ガラスぎわでは少しずれる）のどちらも、段差を越えない
  if (onStep(a) && (ledge(ctx, m, m.rx, m.rz, mx, mz) || ledge(ctx, m, m.x, m.z, mx, mz))) return 0;
  shove(m, mx, mz);
  a.x += mx;
  a.z += mz;
  return clamp((mx * dx + mz * dz) / Math.max(1e-12, dx * dx + dz * dz), 0, 1);
}
/** 足場の高さを確かめて動く生き物か（底を歩く魚・カニは岩にも乗る） */
const onStep = (a) => a.floor && !a.m.sunk && (a.m.mode === 'wade' || a.m.mode === 'herp' || a.m.mode === 'diver' || a.m.mode === 'seal');

/** 1組の食い込みを戻す */
function part(a, b, ctx, dt) {
  if ((FLY.has(a.m.st) && FLY.has(b.m.st)) || (a.m.perch && b.m.perch)) return;
  const W = a.w + b.w;
  const H = a.h + b.h;
  const dy = a.y - b.y;
  const e = Math.abs(dy);
  if (e >= H * (1 + CONTACT.skin)) return;
  const d = gap(a, b);
  if (d >= W * (1 + CONTACT.skin)) return;
  const n = Math.hypot(d / W, e / H);
  if (n >= 1 + CONTACT.skin) return;
  // 触れる手前はゆっくり、食い込んだら速く
  const fast = ((a.m.v ?? 0) + (b.m.v ?? 0)) / (a.m.L + b.m.L);
  const k = (1 - Math.exp(-(CONTACT.rate[0] + CONTACT.rate[1] * fast) * dt)) * (n < 1 ? 1 : 0.15 * smooth((1 + CONTACT.skin - n) / CONTACT.skin));
  const share = b.mass / (a.mass + b.mass); // a が動く割合
  const cap = (m) => (m.L * (m.q ? CONTACT.soft : CONTACT.max) + (m.v ?? 0) + Math.hypot(m.ovx, m.ovz)) * dt;
  let left = 1; // 上下で戻しきれなかった割合
  if (a.free || b.free) {
    const need = (H * Math.sqrt(Math.max(0, 1 - Math.min(1, d / W) ** 2)) - e) * k;
    if (need > 0) {
      const up = e > 1e-4 ? Math.sign(dy) : a.mass < b.mass || (a.mass === b.mass && a.m.side > 0) ? 1 : -1;
      const ra = Math.max(0, up > 0 ? above(a, ctx.box) : below(a, ctx.box));
      const rb = Math.max(0, up > 0 ? below(b, ctx.box) : above(b, ctx.box));
      const sa = a.free ? (b.free ? share : 1) : 0;
      let ya = Math.min(need * sa, ra, cap(a.m));
      let yb = Math.min(need * (1 - sa), rb, cap(b.m));
      if (a.free) ya = Math.min(need - yb, ra, cap(a.m));
      if (b.free) yb = Math.min(need - ya, rb, cap(b.m));
      if (a.free && ya > 0) lift(a, up * ya);
      if (b.free && yb > 0) lift(b, -up * yb);
      left = 1 - Math.min(1, (ya + yb) / need);
    } else left = 0;
    if (left < 0.4) return;
  }
  const need = (W * Math.sqrt(Math.max(0, 1 - Math.min(1, e / H) ** 2)) - d) * k * left;
  if (need <= 0) return;
  const { nx, nz } = G;
  const xa = Math.min(need * share, cap(a.m));
  const xb = Math.min(need * (1 - share), cap(b.m));
  const ga = slide(a, ctx, nx * xa, nz * xa);
  const gb = slide(b, ctx, -nx * xb, -nz * xb);
  if (ga < 0.5) slide(b, ctx, -nx * xa * (1 - ga), -nz * xa * (1 - ga)); // 片方が端で動けなければ、もう片方が下がる
  else if (gb < 0.5) slide(a, ctx, nx * xb * (1 - gb), nz * xb * (1 - gb));
  // 歩いて相手に向かっているほうは、行き先を選び直す（lifeWade.js・lifeDiver.js）
  if (n < 1) for (const [o, s] of [[a, -1], [b, 1]]) if (o.floor && (o.ux * nx + o.uz * nz) * s > 0.3) o.m.bump = (o.m.bump ?? 0) + dt * 2;
}

/** 大きな生き物：このまま進むと数秒先にぶつかる相手とは、いまから上下に分かれる */
function foresee(a, b, ctx, look) {
  const W = (a.w + b.w) * 1.1;
  const H = (a.h + b.h) * 1.15;
  const dy = a.y - b.y;
  if (Math.abs(dy) >= H) return;
  for (const t of look) {
    if (gap(a, b, t) >= W) continue;
    const need = (H - Math.abs(dy)) / t;
    let up = Math.abs(dy) > H * 0.05 ? Math.sign(dy) : (a.m.side >= b.m.side ? 1 : -1);
    const fits = (s) => Math.max(0, s > 0 ? above(a, ctx.box) : below(a, ctx.box)) + Math.max(0, s > 0 ? below(b, ctx.box) : above(b, ctx.box));
    if (fits(up) < H - Math.abs(dy) && fits(-up) > H + Math.abs(dy)) up = -up;
    const share = b.mass / (a.mass + b.mass);
    a.vy += up * need * share;
    b.vy -= up * need * (1 - share);
    return;
  }
}

/**
 * 歩く大きな生き物（ホッキョクグマ・フラミンゴなど）が、端や段差に挟まれて離れきれないとき、体の向きを変えると相手に食い込む。
 * 前のコマより深くなる動きは取り消し（向きも位置も前のコマのまま）、行き先を選び直させる
 */
function holdTurn() {
  for (const b of list) b.n = 9;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i];
    const b = list[j];
    if (a.m.mode !== 'wade' || b.m.mode !== 'wade') continue;
    const n = Math.hypot(gap(a, b) / (a.w + b.w), (a.y - b.y) / (a.h + b.h));
    (a.n = Math.min(a.n, n)), (b.n = Math.min(b.n, n));
  }
  for (const b of list) {
    const { m } = b;
    if (m.mode !== 'wade') continue;
    if (FLY.has(m.st)) {
      m.held = null; // 水から上がる・水へ入る途中
      continue;
    }
    const h = m.held;
    if (h && b.n < CONTACT.hold && b.n < h.n - 1e-5) {
      m.x += h.x - m.rx;
      m.z += h.z - m.rz;
      (m.rx = h.x), (m.rz = h.z), (m.yaw = m.ryaw = h.yaw), (m.v = 0), (m.yw = 0);
      b.f.rotation.y = h.yaw;
      m.bump = (m.bump ?? 0) + 0.05;
    } else m.held = Object.assign(h ?? {}, { x: m.rx, z: m.rz, yaw: m.ryaw, n: b.n });
  }
}

const list = [];
/** 全部の生き物の食い込みを戻し、描画の位置を直す。fishes は生き物のモデル（userData.motion） */
export function contact(fishes, ctx, dt) {
  if (dt <= 0) return;
  list.length = 0;
  for (const f of fishes) {
    const m = f.userData.motion;
    if (!m || !f.visible || !m.visible || m.fly || SKIP.has(m.mode) || (m.wallAt && !m.perch) || (m.air && m.mode === 'cruise')) continue;
    const b = shape(m);
    b.f = f;
    b.c = f.userData.ctx ?? ctx;
    (b.sx = m.rx), (b.sy = m.ry), (b.sz = m.rz);
    m.bump = Math.max(0, (m.bump ?? 0) - dt);
    list.push(b);
  }
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (a.m.pod && a.m.pod === b.m.pod) continue; // 寄り添って泳ぐ小群（lifePod.js が間隔を決める）
      const R = (a.m.L + b.m.L) * 0.62;
      const dx = Math.abs(a.x - b.x);
      const dz = Math.abs(a.z - b.z);
      if (a.m.L > CONTACT.big && b.m.L > CONTACT.big && a.free && b.free) {
        const far = R + ((a.m.v ?? 0) + (b.m.v ?? 0)) * 4.2;
        if (dx < far && dz < far) foresee(a, b, a.c, CONTACT.look);
      } else if (a.m.reaim && b.m.reaim && a.free && b.free && dx < R * 2 && dz < R * 2) foresee(a, b, a.c, CONTACT.quick);
      if (dx > R || dz > R || Math.abs(a.y - b.y) > R) continue;
      part(a, b, a.c, dt);
    }
  }
  // 込み合った陸や浅い水では、1組を離すと別の1組が重なるので、もう1度だけ見る
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (!a.m.reaim && a.m.mode !== 'wade') continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      const R = (a.m.L + b.m.L) * 0.62;
      if (Math.abs(a.x - b.x) < R && Math.abs(a.z - b.z) < R) part(a, b, a.c, dt);
    }
  }
  holdTurn();
  for (const b of list) {
    const { m, f } = b;
    // 高さをゆっくり変え、相手がいなくなったら、ゆっくりもとの高さへ戻る
    const lim = m.whale ? Math.min(m.L * CONTACT.climb, m.cs * 0.9) : m.L * CONTACT.climb; // 保護区のクジラ・イルカは大きいので、泳ぐ速さまで
    if (m.reaim) {
      m.cvy = ease(m.cvy ?? 0, b.free ? clamp(b.vy, -m.L * 1.2, m.L * 1.2) : 0, 10, dt);
      if (b.free) m.y += m.cvy * dt;
    } else if (b.free) m.cvy = ease(m.cvy ?? 0, b.vy ? clamp(b.vy, -lim, lim) : clamp(-(m.cy ?? 0) * CONTACT.back, -lim * 0.4, lim * 0.4), 2, dt);
    f.position.x += m.rx - b.sx;
    f.position.y += m.ry - b.sy;
    f.position.z += m.rz - b.sz;
  }
}

/** 上下によけているぶんの高さを足す（lifeSocial.js の social から）。水面と底の間に収める */
export function yieldY(m, box, y, dt) {
  if (!m.cy && !m.cvy) return y;
  m.cy = (m.cy ?? 0) + (m.cvy ?? 0) * dt;
  const f = m.fit;
  const lo = Math.min(y, box.y0 + (f?.tall ?? m.L * 0.2) * 0.4);
  const hi = Math.max(y, box.y1 - (f?.tall ?? m.L * 0.2) * 0.4);
  const q = clamp(y + m.cy, lo, hi);
  m.cy = q - y;
  return q;
}
