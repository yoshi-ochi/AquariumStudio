import { TAU, clamp, wrap, span, smooth, settle } from './lifeKit.js';
import { threatOf } from './lifeEvade.js';
import { inWater, quarry } from './lifeFlee.js';

/**
 * 保護区のフィールドの狩り（lifeSocial.js の hunt から、ctx.schools があるときだけ呼ぶ。水槽の狩りは今までどおり）。
 * 獲物はインスタンス描画の群れ（school/schoolLife.js の preyOf）と、1匹ずつの魚。1回の狩り（bout）は群れ1つを相手に、着いてから 18〜32 秒続く。
 *   join   群れへ向かう（仲間は 0〜2.5 秒ずつ遅れて加わる）
 *   stalk  群れのまわりを回り、突っ込む番を待つ
 *   strike 向きを合わせながら加速し、群れの中の1点へ突っ込む。近づいたら狙いを固定する。1尾ずつ交互に、群れで狩る種はときどき2尾で
 *          （バショウカジキは交互に襲い、突進は約 7m/秒・最大でも 10m/秒ほど）
 *   pass   舵を切らずに惰性で群れを抜け、速さが落ちてから、今の向きに近いほうの回り方で大きな弧を描いて stalk に戻る
 *   home   狩りが終わり、ふだんの道へ泳いで戻る
 * 位置は「行動の位置 m.x ＋ ずれ m.ox」のまま、毎コマずれを置き直して、海の中をまっすぐ泳がせる（周回の道の動きを打ち消す）。
 * 保護している生き物なので、獲物の数は減らさない
 */
const BOUT = {
  first: [4, 12], // フィールドに入って最初の狩りまで（秒）
  rest: [0.6, 1.2], // 次の狩りまで（hunt の倍数）
  same: 2, // 同じ群れを同時に襲う狩り（種）の数の上限
  dur: [18, 32], // 最初の1尾が群れに着いてから（秒）
  reach: 30, // 群れに着くまでの上限（秒）
  late: 2.5, // 仲間が加わる遅れの最大（秒）
  max: 8, // 1つの狩りに加わる数の上限
  gap: [2.2, 4.8], // 突進と突進の間（秒）
  top: 9, // 突進の速さの上限（m/秒）
  strikeMax: 4.5, // 1回の突進の長さの上限（秒）
  rise: 0.8, // 突進で最高の速さに達するまで（秒）
  glide: 1.1, // 抜けたあと、惰性で速さが落ちる時定数（秒）
  homeMax: 40,
};

/** 獲物を選ぶ：群れ（インスタンス描画）を優先し、いなければ1匹ずつの魚（群れで泳ぐ種を優先） */
function pickTarget(m, ctx) {
  // シャチ・サメは、泳いでいるアザラシの仲間・ペンギンを追うことが多い（逃げ方は lifeFlee.js）
  const q = m.r() < 0.75 ? quarry(m, ctx, 40) : null;
  if (q) return q;
  const schools = ctx.schools().filter((s) => threatOf(s, m));
  if (schools.length) {
    // 近い群れほど選ばれやすい
    const w = schools.map((s) => 1 / (4 + Math.hypot(s.rx - m.rx, s.rz - m.rz)));
    let k = m.r() * w.reduce((a, b) => a + b, 0);
    return schools.find((_, i) => (k -= w[i]) <= 0) ?? schools[0];
  }
  const all = ctx.agents.filter((a) => a.prey && a.visible && threatOf(a, m));
  const flock = all.filter((a) => a.beh.school);
  const list = flock.length ? flock : all;
  return list.length ? list[Math.floor(m.r() * list.length)] : null;
}

/** 獲物の中心と広がり。1匹ずつの群れは、同じ群れの平均（1コマに1回） */
function aimAt(B, ctx, time) {
  if (B.at === time) return B.c;
  B.at = time;
  const t = B.target;
  if (t.school) return Object.assign(B.c, { x: t.rx, y: t.ry, z: t.rz, r: t.r, h: t.h, school: true });
  let [x, y, z, n] = [0, 0, 0, 0];
  for (const a of ctx.agents) if (a === t || (t.beh.school && a.sh === t.sh && a.visible)) (x += a.rx), (y += a.ry), (z += a.rz), n++;
  const r = t.L * Math.max(1, Math.cbrt(n));
  return Object.assign(B.c, { x: x / n, y: y / n, z: z / n, r, h: r * 0.5 });
}

/** 突っ込む相手：群れが割れていれば、その小群の1つ（H.part）。もう無くなっていれば、いちばん大きい群れ */
const partOf = (B, H, T) => B.target.parts?.find((p) => p.id === H.part) ?? T;

const active = (B, ctx, time) => B && time < B.end && (B.target.school ? ctx.schools().includes(B.target) : ctx.agents.includes(B.target) && (B.target.prey || inWater(B.target, ctx))); // 陸へ逃げられたら、あきらめる

/** 狩りに加わる：同じ種が始めたばかりの狩りがあればそれへ、なければ自分で始める */
function start(m, ctx, time) {
  const bouts = (ctx.bouts ??= []);
  for (let i = bouts.length - 1; i >= 0; i--) if (!active(bouts[i], ctx, time)) bouts.splice(i, 1);
  let B = bouts.find((b) => b.id === m.c.id && b.hunters.length < BOUT.max);
  if (!B) {
    if (bouts.some((b) => b.id === m.c.id)) return false;
    const target = pickTarget(m, ctx);
    if (!target || bouts.filter((b) => b.target === target).length >= BOUT.same) return false;
    B = { id: m.c.id, target, hunters: [], end: time + BOUT.reach, met: false, next: 0, c: { x: 0, y: 0, z: 0, r: 1, h: 1 }, at: -1 };
    bouts.push(B);
    // 仲間を呼ぶ：同じ種は、少しずつ遅れて加わる
    for (const a of ctx.agents) if (a !== m && a.c.id === m.c.id && a.beh.hunt > 0 && !a.hunt) a.huntT = Math.min(a.huntT, a.r() * BOUT.late);
  }
  B.hunters.push(m);
  const h = m.ryaw;
  const v = Math.max(m.v, m.cs * 0.5);
  m.hunt = { B, ph: 'join', t: 0, sp: v, vx: Math.cos(h) * v, vy: 0, vz: -Math.sin(h) * v, side: m.side, yaw: h, pitch: m.rpitch, wy: 0, wp: 0, tail: m.tail ?? 1, wide: 0.85 + m.r() * 0.5, lev: (m.r() - 0.5) * 1.6 };
  return true;
}

/** 突っ込む番を決める（狩りごとに1コマ1回）。群れへの向きがよい、近い個体から */
function callStrike(B, ctx, time, school) {
  if (B.turn === time || time < B.next) return;
  B.turn = time;
  const T = aimAt(B, ctx, time);
  const ready = B.hunters.filter((a) => a.hunt?.ph === 'stalk' && a.hunt.t > 2);
  if (!ready.length) return;
  const far = (a) => Math.hypot(a.rx - T.x, a.ry - T.y, a.rz - T.z);
  ready.sort((a, b) => far(a) - far(b));
  const r = ready[0].r;
  for (const a of ready.slice(0, school && r() < 0.35 ? 2 : 1)) {
    const q = r() * TAU;
    const k = Math.sqrt(r()) * (T.school ? 0.8 : 0.45);
    // 割れた群れは、いちばん近い小群を狙う
    const G = B.target.parts?.length ? B.target.parts.reduce((g, h) => (Math.hypot(h.x - a.rx, h.y - a.ry, h.z - a.rz) < Math.hypot(g.x - a.rx, g.y - a.ry, g.z - a.rz) ? h : g)) : T;
    Object.assign(a.hunt, { ph: 'strike', t: 0, part: G.id, ax: Math.cos(q) * G.r * k, az: Math.sin(q) * G.r * k, ay: (r() - 0.5) * G.h * 0.6, v0: Math.max(a.hunt.sp, a.cs), run: undefined, err: Math.PI, near: Infinity });
  }
  B.next = time + span(r, BOUT.gap);
}

/**
 * 進む向きを (dx, dy, dz) へ変え、速さを want へ近づける。体の向きは進む向きと同じ（横滑りしない。lifeTurn.js の swimBody）。
 * 曲がる速さはなめらかに立ち上がり、上限は体が大きい・速いほど小さい。大きく向きを変える間は速さを抑える
 */
function swim(m, H, dx, dy, dz, want, accel, dt, rate = 1, low = 0.45) {
  const max = clamp(H.sp / (m.L * 1.6), 0.7, clamp(2.4 - 0.14 * H.sp, 1, 2.2)) * rate;
  const ey = wrap(Math.atan2(-dz, dx) - H.yaw);
  const ep = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.7, 0.7) - H.pitch;
  const k = 1 - Math.exp(-dt * 5);
  H.wy += (clamp(ey * 2.8, -max, max) - H.wy) * k;
  H.wp += (clamp(ep * 2.5, -0.8, 0.8) - H.wp) * k;
  H.yaw = wrap(H.yaw + H.wy * dt);
  H.pitch = clamp(H.pitch + H.wp * dt, -0.8, 0.8);
  const go = want * clamp(1.15 - Math.abs(ey) * 0.5, low, 1);
  H.sp += clamp(go - H.sp, -accel * 0.5 * dt, accel * dt);
  H.err = Math.abs(ey);
  const h = Math.cos(H.pitch) * H.sp;
  Object.assign(H, { vx: Math.cos(H.yaw) * h, vy: Math.sin(H.pitch) * H.sp, vz: -Math.sin(H.yaw) * h });
}

/** 進みたい向き d（長さ約1）に、少し先で海の端・底・水面へ出てしまうぶんの内向きを足す */
function fence(m, H, box, d) {
  const s = 0.9;
  const over = (p, lo, hi) => (p < lo ? lo - p : p > hi ? hi - p : 0) / (m.L * 1.5);
  const e = m.margin + m.L;
  d[0] += over(m.rx + H.vx * s, box.cx - box.hx + e, box.cx + box.hx - e);
  d[1] += over(m.ry + H.vy * s, box.y0 + m.L * 0.6, box.y1 - m.L * 0.35);
  d[2] += over(m.rz + H.vz * s, (box.cz ?? 0) - box.hz + e, (box.cz ?? 0) + box.hz - e);
  return d;
}

/** 尾を振る速さ（巡航が1）。加速中は強く、惰性で抜ける間は弱く */
const beatTail = (H, want, dt) => (H.tail += (want - H.tail) * (1 - Math.exp(-dt * 6)));

/** ずれを置き直す：前のコマの描画の位置から、海に対する速さ (vx, vy, vz) で進む（social がこのあと ovx×dt を足す） */
function place(m, H) {
  Object.assign(m, { ox: m.rx - (m.ax ?? 0) - m.x, oy: m.ry - (m.ay ?? 0) - m.y, oz: m.rz - (m.az ?? 0) - m.z, ovx: H.vx, ovy: H.vy, ovz: H.vz });
}

function leave(m, time) {
  const H = m.hunt;
  const i = H.B.hunters.indexOf(m);
  if (i >= 0) H.B.hunters.splice(i, 1);
  Object.assign(H, { ph: 'home', t: 0 });
  H.B.end = Math.min(H.B.end, time + 6); // 1尾がやめたら、ほかもまもなくやめる
}

export function boutHunt(m, ctx, dt, time) {
  if (!m.hunt) {
    if (!m.firstHunt) (m.firstHunt = true), (m.huntT = span(m.r, BOUT.first));
    m.huntT -= dt;
    settle(m, dt);
    if (m.huntT > 0 || m.ev) return; // 跳躍・息つぎのあいだは狩りを始めない
    if (!start(m, ctx, time)) return void (m.huntT = span(m.r, [3, 8]));
  }
  const H = m.hunt;
  const { B } = H;
  H.t += dt;
  m.evT = Math.max(m.evT ?? 0, 4); // 狩りのあいだは、ふだんの跳躍・息つぎを起こさない
  if (H.ph !== 'home' && H.ph !== 'strike' && H.ph !== 'pass' && !active(B, ctx, time)) leave(m, time);
  const burst = Math.max(m.cs * 2, Math.min(BOUT.top, m.cs * Math.max(2.5, m.beh.burst ?? 2.5)));
  if (H.ph === 'home') {
    // 道の少し先へ。近づいたら、ずれを元へ戻すいつもの動きに任せる
    const lead = m.L * 1.5;
    const dx = m.x + Math.cos(m.yaw) * lead - m.rx;
    const dy = m.y - m.ry;
    const dz = m.z - Math.sin(m.yaw) * lead - m.rz;
    swim(m, H, dx, dy, dz, m.cs * (1 + Math.min(1, Math.hypot(dx, dz) / (m.L * 5))), m.cs * 1.5, dt);
    beatTail(H, (H.sp / m.cs) ** 0.8, dt);
    place(m, H);
    if (Math.hypot(m.ox, m.oy, m.oz) < m.L * 1.2 || H.t > BOUT.homeMax) {
      // 海に対する速さを、道に対する速さへ直して引き継ぐ
      m.ovx -= Math.cos(m.yaw) * m.v;
      m.ovz += Math.sin(m.yaw) * m.v;
      m.hunt = null;
      m.huntT = span(m.r, BOUT.rest) * m.beh.hunt;
    }
    return;
  }
  const T = aimAt(B, ctx, time);
  const { box } = ctx;
  if (H.ph === 'strike') {
    const G = partOf(B, H, T);
    const dx = G.x + H.ax - m.rx;
    const dy = G.y + H.ay - m.ry;
    const dz = G.z + H.az - m.rz;
    const d = Math.hypot(dx, dy, dz);
    H.near = Math.min(H.near, d);
    // まず巡る速さのまま群れへ向き直り、向きが合ってから、なめらかに（S字）加速してまっすぐ突っ込む
    if (H.run !== undefined || (H.t > 0.1 && H.err < 0.45)) H.run = (H.run ?? 0) + dt;
    const want = H.v0 + (burst - H.v0) * smooth((H.run ?? 0) / BOUT.rise);
    swim(m, H, ...fence(m, H, box, [dx / d, dy / d, dz / d]), want, burst * 1.6, dt, H.run ? 1 : 1.7, 0.85);
    beatTail(H, H.run ? 3.2 : 1.6, dt);
    // 近づいたら狙いを固定して、そのまま抜ける。通り過ぎたとき・長すぎるときも
    if (d < H.sp * 0.3 + m.L * 0.4 || d > H.near + m.L || H.t > BOUT.strikeMax) Object.assign(H, { ph: 'pass', t: 0, hx: Math.cos(H.yaw + H.wy * 0.2), hz: -Math.sin(H.yaw + H.wy * 0.2) }); // 曲がりが収まる先の向き
    return place(m, H);
  }
  const ox = m.rx - T.x;
  const oz = m.rz - T.z;
  const r = Math.hypot(ox, oz) || 1e-6;
  const D = (T.r * 1.5 + m.L * 2.2) * H.wide;
  if (H.ph === 'pass') {
    // 惰性：入った向きのまま、体を水平に戻しながら減速する
    const slow = m.cs * 1.4;
    H.glide = slow + (Math.max(slow, H.sp) - slow) * Math.exp(-dt / BOUT.glide);
    swim(m, H, ...fence(m, H, box, [H.hx, H.pitch * 0.3, H.hz]), H.glide, burst * 2, dt, 0.6);
    beatTail(H, 0.5, dt);
    if ((H.t > 0.7 && r > T.r + m.L * 0.8 && H.sp < m.cs * 2.2) || H.t > 3) Object.assign(H, { ph: 'stalk', t: 0, side: ox * H.vz - oz * H.vx >= 0 ? 1 : -1 });
    return place(m, H);
  }
  // 群れのまわりを大きく回る：円に沿う向きに、円からのずれを戻す向きを足す。遠いほど群れへ向かう
  const back = clamp((D - r) / (m.L * 2.5), -1.8, 1);
  const deep = T.y + H.lev * T.h;
  const far = r > D * 2;
  const d = [(-oz / r) * H.side + (ox / r) * back, clamp((deep - m.ry) / (m.L * 4), -0.6, 0.6), (ox / r) * H.side + (oz / r) * back];
  swim(m, H, ...fence(m, H, box, d), m.cs * (far ? 2.2 : 1.35), m.cs * 1.5, dt);
  beatTail(H, (H.sp / m.cs) ** 0.8, dt);
  place(m, H);
  if (H.ph === 'join' && !far) {
    Object.assign(H, { ph: 'stalk', t: 1 });
    if (!B.met) Object.assign(B, { met: true, end: time + span(m.r, BOUT.dur), next: time + 1 });
  }
  callStrike(B, ctx, time, !!m.beh.school);
}

/**
 * 群れ（schoolSim.js）に伝える捕食者の一覧。[x, y, z, vx, vy, vz, 体長]
 * 突っ込んでくる個体を先に、あとは狩りの最中・通り過ぎるだけの個体の順で max 尾まで
 */
export function threatsOf(ctx, max = 8) {
  const out = [];
  for (const m of ctx?.agents ?? []) {
    if (!(m.beh.hunt > 0) || !m.visible || !m.c.form) continue;
    const H = m.hunt?.B ? m.hunt : null;
    const on = H && H.ph !== 'home';
    const strike = H?.ph === 'strike' || H?.ph === 'pass';
    const v = H ? [H.vx, H.vy, H.vz] : [Math.cos(m.ryaw) * m.v, 0, -Math.sin(m.ryaw) * m.v];
    out.push({ k: strike ? 0 : on ? 1 : 2, p: [m.rx, m.ry, m.rz, ...v, m.L] });
  }
  return out.sort((a, b) => a.k - b.k).slice(0, max).map((o) => o.p);
}
