import { TAU, clamp, clampXZ, ease, randXZ, smooth, span, steer } from './lifeKit.js';
import { choose, initUrge, urge } from './lifeMind.js';
import { bedY, depthOf, floorY, joinShore } from './lifeShore.js';
import { RAFT, RAFT_NEED } from './semiData.js';
import { snackPose } from './lifeSnack.js';

// ---- ラッコ：仰向けで浮いて暮らし、底へ潜って餌をとり、水面へ戻って胸の上で食べる ----------------

/**
 * モデルは仰向け（+Y が腹、y=0 が水面）。泳ぐ・潜るときは体を半回転させてうつぶせになり、頭を前へ伸ばす（uPose.x）。
 * 状態：float 浮く（毛づくろいで体を回す）→ dive 潜る → forage 底で探す → rise 浮き上がる → eat 胸の上で食べる → float
 * 食べるときは、胸の上の石に貝を打ちつけて割り、口へ運ぶ（lifeSnack.js）。食べ終えると、体を1回まわして殻を落とす。
 * 浮いているあいだは仲間の近くに集まる（いかだ）。
 * 次の行動は欲求で選ぶ（下の think）：空腹なら潜る。餌は見つからないこともあり、満ちるまで続けて潜る。食べたあとは毛づくろい、疲れたら休む
 */
const go = (m, st, t) => Object.assign(m, { st, t, p: 0 });

function drift(m, ctx) {
  // 仲間の真ん中の近くへ（重ならないように間をあける）
  const mates = m.sh.members.filter((o) => o !== m && o.st !== 'dive' && o.st !== 'forage');
  const c = mates.length ? { x: mates.reduce((s, o) => s + o.x, 0) / mates.length, z: mates.reduce((s, o) => s + o.z, 0) / mates.length } : null;
  let p = randXZ(ctx, m, c, m.L * (0.8 + 0.5 * Math.sqrt(mates.length)));
  for (let i = 0; i < 6 && mates.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < m.L * 0.6); i++) p = randXZ(ctx, m, c, m.L * (1 + 0.5 * Math.sqrt(mates.length) + i * 0.4));
  Object.assign(m, { tx: p.x, tz: p.z });
}

/** 物や仲間に挟まれて進めない（lifeSkirt.js）：行き先を選び直す。水面ではその場に落ち着く */
function reaim(m, ctx) {
  const p = m.st === 'dive' || m.st === 'forage' ? randXZ(ctx, m, { x: m.x, z: m.z }, m.L * 1.5) : m;
  Object.assign(m, { tx: p.x, tz: p.z });
}

export function initRaft(m, ctx, sh) {
  m.reaim = reaim;
  m.S = RAFT[m.c.id] ?? RAFT.rakko;
  m.sh = sh;
  initUrge(m, RAFT_NEED);
  joinShore(m, ctx);
  (sh.members ??= []).push(m);
  m.pose = { a: 0, b: 0, amp: 0.01, ph: m.r() * TAU };
  m.low = m.fit?.low ?? m.L * 0.1;
  m.shoal = depthOf(ctx) < m.L * 0.45; // 潜れない浅さ
  const p = randXZ(ctx, m);
  Object.assign(m, { x: p.x, z: p.z, y: rest(m, ctx) });
  drift(m, ctx);
  go(m, 'float', span(m.r, m.S.float) * (0.2 + m.r()));
}

/** 浮く高さ。水が体の厚みより浅ければ底に寝る */
const rest = (m, ctx) => Math.max(ctx.box.surf, floorY(ctx) + m.low);

function pose(m, dt, a, amp, hz) {
  m.pose.a = ease(m.pose.a, a, 3, dt);
  if (m.st !== 'eat') m.pose.b = ease(m.pose.b, 0, 6, dt);
  m.pose.amp = ease(m.pose.amp, amp, 4, dt);
  m.pose.ph = (m.pose.ph + TAU * hz * dt) % TAU;
}

/** 水面に仰向けで浮く。v は進む速さ（体長/秒） */
function afloat(m, ctx, dt, time, v) {
  const dx = m.tx - m.x;
  const dz = m.tz - m.z;
  const far = Math.hypot(dx, dz);
  if (far > m.L * 0.3) steer(m, ctx, dt, m.tx, m.y, m.tz, v * m.L, { turn: 0.5 });
  else {
    m.v = ease(m.v, 0, 1, dt);
    m.yaw += Math.sin(time * 0.13 + m.ph) * 0.1 * dt;
  }
  m.y = ease(m.y, rest(m, ctx) + Math.sin(time * 1.5 + m.ph) * m.L * 0.008, 4, dt);
  m.pitch = ease(m.pitch, 0, 3, dt);
  pose(m, dt, 0, 0.012 + 0.05 * clamp(m.v / (0.25 * m.L), 0, 1), 0.9);
}

/** 次の行動（浮いているとき） */
function think(m, ctx) {
  const n = m.need;
  const mates = m.sh.members.filter((o) => o !== m && o.st === 'float');
  const alone = mates.length && Math.min(...mates.map((o) => Math.hypot(o.x - m.x, o.z - m.z))) > m.L * 2;
  const next = choose(m, [
    { st: 'rest', score: 0.15 + n.tired * 0.8 },
    { st: 'groom', score: n.fur * 0.8 },
    { st: 'gather', score: alone ? 0.4 : 0.05 },
    !m.shoal && { st: 'dive', score: n.hungry * 1.2 * (1 - 0.7 * n.tired) * (m.did === 'dive' ? 2.2 : 1) }, // 満ちるまで続けて潜る
  ]);
  if (next.st === 'dive') {
    // 見つからなかった所は避け、少し離れて探す
    const far = m.L * (m.got === false ? 2.6 : 1.2);
    const p = randXZ(ctx, m, { x: m.x + Math.cos(m.yaw) * m.L, z: m.z - Math.sin(m.yaw) * m.L }, far);
    Object.assign(m, { tx: p.x, tz: p.z, got: false });
    return go(m, 'dive', 12);
  }
  if (next.st === 'groom') {
    const k = m.r() < 0.5 ? 1 : 2;
    m.spin = { t: 0, n: m.r() < 0.5 ? k : -k, dur: 1.8 * k };
    n.fur = Math.max(0, n.fur - 0.3 * k);
    m.t = span(m.r, [1.5, 4]);
  } else if (next.st === 'gather') {
    drift(m, ctx);
    m.t = span(m.r, [8, 16]);
  } else m.t = span(m.r, m.S.float);
}

const DOING = { float: 'float', eat: 'eat' };

const ST = {
  float(m, ctx, dt, time) {
    afloat(m, ctx, dt, time, 0.18);
    // 毛づくろい：体を軸のまわりに1〜2回まわして、毛に空気を入れる
    if (m.spin) {
      m.spin.t += dt;
      const p = m.spin.t / m.spin.dur;
      m.roll = m.spin.n * TAU * smooth(p);
      if (m.snack && p > 0.45) m.snack = 0; // 裏返ったところで、殻と石が落ちる
      if (p >= 1) (m.spin = null), (m.roll = 0);
    } else m.roll = Math.sin(time * 0.6 + m.ph) * 0.07;
    if ((m.t -= dt) <= 0 && !m.spin) think(m, ctx);
  },
  dive(m, ctx, dt) {
    // うつぶせに返り、頭から潜る
    m.p += dt;
    m.roll = ease(m.roll, Math.PI, 4, dt);
    pose(m, dt, 1, 0.1, 1.1);
    if (m.p < 0.6) return;
    const y = bedY(ctx, m.tx, m.tz) + m.L * 0.14;
    const near = steer(m, ctx, dt, m.tx, Math.min(y, ctx.box.surf - m.L * 0.2), m.tz, m.S.dive * m.L, { turn: 1.6 });
    // 真下に近い急な角度で潜る
    const down = clamp((m.y - y) / (m.L * 0.8), 0, 1);
    m.pitch = ease(m.pitch, -0.95 * down, 4, dt);
    m.y -= m.S.dive * m.L * 0.5 * down * dt;
    if (near || (m.t -= dt) <= 0) go(m, 'forage', span(m.r, m.S.forage));
  },
  forage(m, ctx, dt) {
    m.roll = ease(m.roll, Math.PI, 4, dt);
    pose(m, dt, 1, 0.05, 0.9);
    const y = Math.min(bedY(ctx, m.x, m.z) + m.L * 0.16, ctx.box.surf - m.L * 0.2);
    if (steer(m, ctx, dt, m.tx, y, m.tz, m.S.dive * m.L * 0.45, { turn: 1.6 })) {
      const p = randXZ(ctx, m, { x: m.x, z: m.z }, m.L * 1.5);
      Object.assign(m, { tx: p.x, tz: p.z });
    }
    m.pitch = ease(m.pitch, -0.35, 3, dt); // 鼻先を底へ向けて探る
    // 餌を見つけるか、息が切れたら上がる
    if (m.r() < dt / m.S.find) m.got = true;
    if ((m.t -= dt) <= 0 || (m.got && (m.p += dt) > 1.5)) {
      drift(m, ctx);
      m.snack = m.got ? 1 : 0; // 貝と石を胸に抱えて上がる
      go(m, 'rise', 10);
    }
  },
  rise(m, ctx, dt) {
    const top = rest(m, ctx) - m.L * 0.04;
    steer(m, ctx, dt, m.tx, top, m.tz, m.S.dive * m.L, { turn: 1.4 });
    const up = clamp((top - m.y) / (m.L * 0.5), 0, 1);
    m.pitch = ease(m.pitch, 0.8 * up, 4, dt);
    m.y = Math.min(top, m.y + m.S.dive * m.L * 0.6 * up * dt);
    pose(m, dt, up > 0.2 ? 1 : 0, 0.1, 1.1);
    m.roll = ease(m.roll, up > 0.2 ? Math.PI : 0, 4, dt);
    if (up < 0.1 && Math.abs(m.roll) < 0.25) go(m, m.got ? 'eat' : 'float', m.got ? span(m.r, m.S.eat) : span(m.r, [2, 5]));
  },
  eat(m, ctx, dt, time) {
    afloat(m, ctx, dt, time, 0.05);
    m.roll = ease(m.roll, 0, 4, dt);
    // 貝を割っては、頭を寄せて食べる
    m.p += dt;
    const { lift, bow } = snackPose(m.p, m.ph);
    m.pose.a = ease(m.pose.a, -0.16 * bow, 14, dt);
    m.pose.b = ease(m.pose.b, lift, 40, dt);
    if ((m.t -= dt) > 0) return;
    m.need.hungry = Math.max(0, m.need.hungry - m.S.meal);
    m.spin = { t: 0, n: 1, dur: 1.8 };
    go(m, 'float', span(m.r, [2, 5]));
  },
};

export function raft(m, ctx, dt, time) {
  if (dt <= 0) return;
  urge(m, RAFT_NEED, DOING[m.st] ?? 'dive', dt);
  ST[m.st](m, ctx, dt, time);
  clampXZ(ctx.box, m, m.margin);
}
