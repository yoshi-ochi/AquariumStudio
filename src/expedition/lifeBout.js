import { TAU, clamp, wrap, span, settle } from './lifeKit.js';
import { threatOf } from './lifeEvade.js';

/**
 * 保護区のフィールドの狩り（lifeSocial.js の hunt から、ctx.schools があるときだけ呼ぶ。水槽の狩りは今までどおり）。
 * 獲物はインスタンス描画の群れ（school/schoolLife.js の preyOf）と、1匹ずつの魚。1回の狩り（bout）は群れ1つを相手に、着いてから 18〜32 秒続く。
 *   join   群れへ向かう（仲間は 0〜2.5 秒ずつ遅れて加わる）
 *   stalk  群れの斜め下を回り、突っ込む番を待つ（下から囲むので、群れは水面へ追い上げられてナブラになる）
 *   strike 群れの中の1点をねらって加速し、すり抜ける。1尾ずつ交互に、群れで狩る種は 1〜3 尾で同時に
 *          （バショウカジキは交互に襲い、突進は約 7m/秒・最大でも 10m/秒ほど）
 *   home   狩りが終わり、ふだんの道へ泳いで戻る
 * 位置は「行動の位置 m.x ＋ ずれ m.ox」のまま、毎コマずれを置き直して、海の中をまっすぐ泳がせる（周回の道の動きを打ち消す）。
 * 保護している生き物なので、獲物の数は減らさない
 */
const BOUT = {
  first: [4, 12], // フィールドに入って最初の狩りまで（秒）
  rest: [0.6, 1.2], // 次の狩りまで（hunt の倍数）
  dur: [18, 32], // 最初の1尾が群れに着いてから（秒）
  reach: 30, // 群れに着くまでの上限（秒）
  late: 2.5, // 仲間が加わる遅れの最大（秒）
  max: 8, // 1つの狩りに加わる数の上限
  gap: [0.7, 2.2], // 突進と突進の間（秒）
  top: 9, // 突進の速さの上限（m/秒）
  strikeMax: 4, // 1回の突進の長さの上限（秒）
  homeMax: 40,
};

/** 獲物を選ぶ：群れ（インスタンス描画）を優先し、いなければ1匹ずつの魚（群れで泳ぐ種を優先） */
function pickTarget(m, ctx) {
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
  if (t.school) return Object.assign(B.c, { x: t.rx, y: t.ry, z: t.rz, r: t.r, h: t.h, ring: true });
  let [x, y, z, n] = [0, 0, 0, 0];
  for (const a of ctx.agents) if (a === t || (t.beh.school && a.sh === t.sh && a.visible)) (x += a.rx), (y += a.ry), (z += a.rz), n++;
  const r = t.L * Math.max(1, Math.cbrt(n));
  return Object.assign(B.c, { x: x / n, y: y / n, z: z / n, r, h: r * 0.5 });
}

const active = (B, ctx, time) => B && time < B.end && (B.target.school ? ctx.schools().includes(B.target) : ctx.agents.includes(B.target));

/** 狩りに加わる：同じ種が始めたばかりの狩りがあればそれへ、なければ自分で始める */
function start(m, ctx, time) {
  const bouts = (ctx.bouts ??= []);
  for (let i = bouts.length - 1; i >= 0; i--) if (!active(bouts[i], ctx, time)) bouts.splice(i, 1);
  let B = bouts.find((b) => b.id === m.c.id && b.hunters.length < BOUT.max);
  if (!B) {
    if (bouts.some((b) => b.id === m.c.id)) return false;
    const target = pickTarget(m, ctx);
    if (!target) return false;
    B = { id: m.c.id, target, hunters: [], end: time + BOUT.reach, met: false, next: 0, c: { x: 0, y: 0, z: 0, r: 1, h: 1 }, at: -1 };
    bouts.push(B);
    // 仲間を呼ぶ：同じ種は、少しずつ遅れて加わる
    for (const a of ctx.agents) if (a !== m && a.c.id === m.c.id && a.beh.hunt > 0 && !a.hunt) a.huntT = Math.min(a.huntT, a.r() * BOUT.late);
  }
  B.hunters.push(m);
  const h = m.ryaw;
  const v = Math.max(m.v, m.cs * 0.5);
  m.hunt = { B, ph: 'join', t: 0, sp: v, vx: Math.cos(h) * v, vy: 0, vz: -Math.sin(h) * v, side: m.side, pitch: m.rpitch };
  return true;
}

/** 突っ込む番を決める（狩りごとに1コマ1回）。群れへの向きがよい、近い個体から */
function callStrike(B, ctx, time, school) {
  if (B.turn === time || time < B.next) return;
  B.turn = time;
  const T = aimAt(B, ctx, time);
  const ready = B.hunters.filter((a) => a.hunt?.ph === 'stalk' && a.hunt.t > 0.8);
  if (!ready.length) return;
  const far = (a) => Math.hypot(a.rx - T.x, a.ry - T.y, a.rz - T.z);
  ready.sort((a, b) => far(a) - far(b));
  const r = ready[0].r;
  for (const a of ready.slice(0, school ? 1 + Math.floor(r() * 3) : 1)) {
    const q = r() * TAU;
    const k = T.ring ? 0.4 + 0.6 * r() : Math.sqrt(r()) * 0.45; // 大きな群れは輪になって回るので、真ん中の空きではなく魚のいる所をねらう
    Object.assign(a.hunt, { ph: 'strike', t: 0, ax: Math.cos(q) * T.r * k, az: Math.sin(q) * T.r * k, ay: (r() - 0.5) * T.h * 0.6, near: Infinity });
  }
  B.next = time + span(r, BOUT.gap);
}

/** 進む向きを (dx, dy, dz) へ、曲がれる速さの範囲で変え、速さを want へ近づける */
function swim(m, H, dx, dy, dz, want, accel, dt) {
  const R = m.L * 1.1; // 曲がる円の半径の下限
  const max = clamp(H.sp / R, 0.8, 4) * dt;
  const yaw0 = Math.atan2(-H.vz, H.vx);
  const yaw = yaw0 + clamp(wrap(Math.atan2(-dz, dx) - yaw0), -max, max);
  const p0 = Math.atan2(H.vy, Math.hypot(H.vx, H.vz));
  const pit = clamp(p0 + clamp(Math.atan2(dy, Math.hypot(dx, dz)) - p0, -max, max), -1.1, 1.1);
  H.sp += clamp(want - H.sp, -accel * 0.5 * dt, accel * dt);
  const h = Math.cos(pit) * H.sp;
  Object.assign(H, { vx: Math.cos(yaw) * h, vy: Math.sin(pit) * H.sp, vz: -Math.sin(yaw) * h, pitch: pit });
}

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
  if (H.ph !== 'home' && H.ph !== 'strike' && !active(B, ctx, time)) leave(m, time);
  const burst = Math.max(m.cs * 2, Math.min(BOUT.top, m.cs * Math.max(2.5, m.beh.burst ?? 2.5)));
  if (H.ph === 'home') {
    // 道の少し先へ。近づいたら、ずれを元へ戻すいつもの動きに任せる
    const lead = m.L * 1.5;
    const dx = m.x + Math.cos(m.yaw) * lead - m.rx;
    const dy = m.y - m.ry;
    const dz = m.z - Math.sin(m.yaw) * lead - m.rz;
    swim(m, H, dx, dy, dz, m.cs * 2, m.cs * 2, dt);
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
    const dx = T.x + H.ax - m.rx;
    const dy = T.y + H.ay - m.ry;
    const dz = T.z + H.az - m.rz;
    const d = Math.hypot(dx, dy, dz);
    // ねらった所を過ぎたら、舵を切らずにまっすぐ群れを抜ける
    if (d < m.L * 0.5 || d > H.near + m.L * 0.5) H.through ??= H.t;
    H.near = Math.min(H.near, d);
    if (H.through === undefined) swim(m, H, dx, dy, dz, burst, burst * 2.5, dt);
    else swim(m, H, H.vx, H.vy * 0.9, H.vz, burst * 0.8, burst, dt);
    const out = H.through !== undefined && d > T.r + m.L;
    if (out || H.t > BOUT.strikeMax) Object.assign(H, { ph: 'stalk', t: 0, through: undefined, side: -H.side });
    return place(m, H);
  }
  // 斜め下を回る。向かう先は、今いる向きから少し先の円の上（1尾ずつ向きをずらす）
  const D = T.r * 1.5 + m.L * 1.4;
  const a = Math.atan2(m.rz - T.z, m.rx - T.x) + H.side * 0.8;
  const gx = clamp(T.x + Math.cos(a) * D, box.cx - box.hx + m.margin, box.cx + box.hx - m.margin);
  const gz = clamp(T.z + Math.sin(a) * D, -box.hz + m.margin, box.hz - m.margin);
  const gy = clamp(T.y - T.h - m.L * 0.8, box.y0 + m.L * 0.3, box.y1 - m.L * 0.2);
  const far = Math.hypot(gx - m.rx, gz - m.rz) > D * 2;
  swim(m, H, gx - m.rx, gy - m.ry, gz - m.rz, m.cs * (far ? 2.2 : 1.5), m.cs * 2, dt);
  place(m, H);
  if (H.ph === 'join' && !far) {
    Object.assign(H, { ph: 'stalk', t: 0 });
    if (!B.met) Object.assign(B, { met: true, end: time + span(m.r, BOUT.dur), next: time + 1 });
  }
  callStrike(B, ctx, time, !!m.beh.school);
}

/**
 * 群れ（schoolSim.js）に伝える捕食者の一覧。[x, y, z, vx, vy, vz, 気づく距離, 間近の距離, 追い上げるか, 体長]
 * 突っ込んでくる個体を先に、あとは狩りの最中・通り過ぎるだけの個体の順で max 尾まで
 */
export function threatsOf(ctx, max = 8) {
  const out = [];
  for (const m of ctx?.agents ?? []) {
    if (!(m.beh.hunt > 0) || !m.visible || !m.c.form) continue;
    const H = m.hunt?.B ? m.hunt : null;
    const on = H && H.ph !== 'home';
    const strike = H?.ph === 'strike';
    const v = H ? [H.vx, H.vy, H.vz] : [Math.cos(m.ryaw) * m.v, 0, -Math.sin(m.ryaw) * m.v];
    const sp = Math.hypot(...v);
    out.push({ k: strike ? 0 : on ? 1 : 2, p: [m.rx, m.ry, m.rz, ...v, m.L * 0.6 + sp * (strike ? 0.35 : 0.15), m.L * 0.35, on ? 1 : 0, m.L] });
  }
  return out.sort((a, b) => a.k - b.k).slice(0, max).map((o) => o.p);
}
