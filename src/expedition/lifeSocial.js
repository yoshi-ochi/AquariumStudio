import { clamp, smooth, span, turnTo, wrap, clampXZ, ease, solidTop, solidPush, settle, push } from './lifeKit.js';
import { pickWalk, pickWander, restSpot } from './lifeRoam.js';
import { evade, threatOf } from './lifeEvade.js';
import { PANIC } from './flockData.js';
import { avoidFish, avoidPath, shiftAside } from './lifeAvoid.js';
import { SOFT, skirt } from './lifeSkirt.js';
import { turnBody, swimBody } from './lifeTurn.js';
import { keel, keeled } from './lifeKeel.js';
import { yieldY } from './lifeContact.js';
import { hostTop } from './lifePerch.js';
import { boutHunt } from './lifeBout.js';
import { followPod, joinPod } from './lifePod.js';
import { whaleOf } from './whaleData.js';

/**
 * 水槽の中の生き物どうしの関わり。行動ごとの動き（lifeMotion.js の mode）の上に「ずれ」を重ねて表す。
 *   並走   つがいで暮らす魚（チョウチョウウオ類）・イルカは、相手の横に並んで同じ向きに泳ぐ
 *   狩り   捕食者（hunt 秒ごと）が獲物の群れの中心へ突っ込み、すり抜けて元の泳ぎに戻る。群れで狩る魚は同じ獲物を少し遅れて追う
 *          （バショウカジキは6〜40尾で同じイワシの群れを交互に襲う。1回の突進で捕らえるのは2割強）
 *   逃避   獲物は捕食者の通り道から横へ逃げて群れが割れ、驚きが群れの中を波のように伝わる（lifeEvade.js・lifePanic.js）
 * 位置は m.x/y/z（行動の位置）＋ m.ox/oy/oz（ずれ）。描画の位置と向きは m.rx/ry/rz・m.ryaw・m.rpitch
 */
const REACT = new Set(['cruise', 'wander', 'host', 'burrow']);
const len = (x, y, z) => Math.hypot(x, y, z) || 1e-9;

export function initSocial(m, ctx, sh, index) {
  Object.assign(m, { ox: 0, oy: 0, oz: 0, ovx: 0, ovy: 0, ovz: 0, rx: m.x, ry: m.y, rz: m.z, ryaw: m.yaw, rpitch: m.pitch, px: m.x, py: m.y, pz: m.z });
  m.side = index % 2 ? 1 : -1;
  m.panic = 0; // 驚き（0〜1）。群れの中を波のように伝わる（lifePanic.js）
  m.danger = 0; // 自分が見た捕食者の危険度（0〜1。lifeEvade.js）
  m.prey = REACT.has(m.mode);
  m.huntT = m.beh.hunt > 0 ? span(m.r, [0.3, 1]) * m.beh.hunt : Infinity;
  (ctx.agents ??= []).push(m);
  // つがい：2匹ずつ組にし、後の個体が先の個体の横に並ぶ（先の個体が先に動く）
  // 保護区のクジラ・イルカは、数頭の小群で寄り添う（lifePod.js）
  m.whale = ctx.schools && m.mode === 'cruise' ? whaleOf(m.c) : null;
  if (m.whale?.breach && !m.evs.includes('leap')) m.evs = [...m.evs, 'leap'];
  if (m.whale && sh && !m.beh.school) joinPod(m, sh, index, m.whale);
  else if (m.beh.pair && sh) {
    sh.pairs ??= [];
    if (index % 2 === 1 && sh.pairs[index - 1]) m.partner = sh.pairs[index - 1];
    sh.pairs[index] = m;
  }
}

/** 相手（描画の位置・向き）の横に並ぶ（少し後ろ・体長の gap 倍の間隔）。逃避・狩り・呼吸・跳躍も一緒にする */
export function followPartner(m, ctx, time) {
  if (m.slot) return followPod(m, ctx, time);
  const p = m.partner;
  const gap = m.L * (m.beh.gap ?? 0.9) * (1 + 0.15 * Math.sin(time * 0.4 + m.ph));
  const fx = Math.cos(p.ryaw);
  const fz = -Math.sin(p.ryaw);
  m.x = p.rx + -fz * gap * m.side - fx * m.L * 0.25;
  m.z = p.rz + fx * gap * m.side - fz * m.L * 0.25;
  m.y = p.ry + Math.sin(time * 0.5 + m.ph) * m.L * 0.12;
  m.yaw = p.ryaw + Math.sin(time * 0.8 + m.ph) * 0.08;
  Object.assign(m, { pitch: p.rpitch, roll: p.roll, v: p.v + Math.hypot(p.ovx, p.ovz), tail: p.tail, kick: p.kick, archT: p.archT, visible: p.visible, air: p.air });
  // 跳躍で相手の体が立っているあいだは、相手と同じ割合でガラスから離す幅を狭める（空中でだけ枠を外すと、位置が飛ぶ）
  clampXZ(ctx.box, m, m.margin * (p.wall !== undefined ? p.wk : 1));
}

/** 群れの中心（同じ群れの個体の描画位置の平均）。1フレームに1回だけ計算する */
function center(t, ctx, time) {
  const sh = t.beh.school ? t.sh : null;
  if (!sh) return { x: t.rx, y: t.ry, z: t.rz };
  if (sh.cenT !== time) {
    let x = 0, y = 0, z = 0, n = 0;
    for (const a of ctx.agents) if (a.sh === sh && a.visible) (x += a.rx), (y += a.ry), (z += a.rz), n++;
    sh.cen = n ? { x: x / n, y: y / n, z: z / n } : { x: t.rx, y: t.ry, z: t.rz };
    sh.cenT = time;
  }
  return sh.cen;
}

function pickPrey(m, ctx) {
  const list = ctx.agents.filter((a) => a.prey && a.visible && threatOf(a, m));
  return list.length ? list[Math.floor(m.r() * list.length)] : null;
}

function hunt(m, ctx, dt, time) {
  const school = m.beh.school ? m.sh : null;
  if (!m.hunt) {
    m.huntT -= dt;
    settle(m, dt);
    if (m.huntT > 0 || m.ev?.type === 'leap') return; // 跳躍のあいだは狩りを始めない
    // 群れの狩りは最初の個体が獲物を決め、仲間は0〜1.5秒遅れて同じ群れへ向かう
    const fresh = school?.huntTarget && time - school.huntAt < 3 ? school.huntTarget : null;
    const target = fresh ?? pickPrey(m, ctx);
    m.huntT = span(m.r, [0.6, 1.4]) * m.beh.hunt;
    if (!target) return;
    if (school && !fresh) Object.assign(school, { huntTarget: target, huntAt: time });
    m.hunt = { target, t: -(fresh ? m.r() * 1.5 : 0), ph: 'chase' };
  }
  const H = m.hunt;
  H.t += dt;
  if (H.t < 0) return settle(m, dt);
  const speed = m.cs * Math.max(2, m.beh.burst ?? 2.5);
  if (H.ph === 'chase') {
    const T = center(H.target, ctx, time);
    const dx = T.x - m.rx + m.side * m.L * 0.15;
    const dy = T.y - m.ry;
    const dz = T.z - m.rz;
    const d = len(dx, dy, dz);
    push(m, (dx / d) * speed, (dy / d) * speed * 0.7, (dz / d) * speed, 3, dt);
    if (d < m.L * 0.35 || H.t > 7) Object.assign(H, { ph: 'pass', t: 0 });
  } else if (H.ph === 'pass') {
    // 群れの中をすり抜ける
    if (H.t > 0.5) Object.assign(H, { ph: 'back', t: 0 });
  } else {
    settle(m, dt, 1.5);
    if (H.t > 1 && Math.hypot(m.ox, m.oy, m.oz) < m.L * 0.1) m.hunt = null;
  }
}

/** 当たり判定を付けない動き方：岩穴にすむ・砂に潜る・海藻に掴まる（岩・海藻に入り込むのが本来の姿） */
const PASS = new Set(['crevice', 'burrow', 'cling']);

/** 底で休む・海底を歩く生き物は、岩の上に乗る（岩を越えて歩く）。泳ぐ生き物は横へよける（avoidSolids） */
const CLIMB = new Set(['rest', 'walk']);

/**
 * 当たり判定（泳ぐ生き物）：岩・硬いサンゴ・流木の中へ入りそうになったら、上へ持ち上げずに横へよける。
 *   ・体の少し先が硬い物に入るときは、ぶつかる前に向きを接線の側（今の向きに近い方）へ曲げる
 *   ・入ってしまったら、行動の位置を硬い物の外（同じ高さの断面の外）へ押し出す。押し出しはなめらかにする
 *   ・ふらふら泳ぐ魚の目的地が硬い物の向こうで、押し返されてばかりなら、目的地を選び直す
 */
function avoidSolids(m, ctx, y, dt) {
  const solids = ctx.anchors?.solids;
  const off = m.mode === 'cruise' || !!m.partner;
  // 岩を通らない道を選べた大きな生き物（lifeCruise.js の lanePath）は、道から離れていなければよけなくてよい
  const lane = m.path?.clear && !m.partner && Math.hypot(m.ox, m.oz) < m.L * 0.3 && Math.abs(m.cy ?? 0) < m.L * 0.2;
  if (!solids?.length || lane || !m.visible || m.air || m.pass || PASS.has(m.mode)) {
    if (off) (m.ax = ease(m.ax ?? 0, 0, 4, dt)), (m.az = ease(m.az ?? 0, 0, 4, dt)), m.ay && (m.ay = ease(m.ay, 0, 2, dt));
    return;
  }
  // 魚（体形を持つ生き物）は体全体の当たり判定と、早めに舵を切るよけ方（lifeAvoid.js）
  if (m.body) return off ? avoidPath(m, ctx, solids, y, dt) : avoidFish(m, ctx, solids, y, dt, repick);
  const pad = m.path?.lane ? Math.min(m.L * 0.25, (m.fit?.wide ?? m.L) * 0.9) : m.L * 0.25;
  if (off) {
    // 周回する魚・並走する魚は、決まった道筋の上を泳ぐ（位置は毎フレーム道筋から決まる）。
    // 道筋が硬い物を通るあいだだけ、よける向きのずれ（ax, az）を重ねて岩の外側を回り込む。早めに曲がり始めるよう少し広めに判定する
    const bx = m.x + m.ox;
    const bz = m.z + m.oz;
    const hit = solidPush(solids, bx, y, bz, pad + (m.path?.lane ? m.L * 0.1 : m.L * 0.5));
    shiftAside(m, ease(m.ax ?? 0, hit ? hit.tx - bx : 0, 6, dt), ease(m.az ?? 0, hit ? hit.tz - bz : 0, 6, dt), ctx.anchors.land?.length ? m.L * 2 * dt : Infinity);
    return;
  }
  // 先読み：体の少し先（体長＋速さ0.5秒ぶん）が硬い物の中なら、外向きの側へ曲がる
  const fx = Math.cos(m.yaw);
  const fz = -Math.sin(m.yaw);
  const look = m.L * 0.8 + (m.v ?? 0) * 0.5;
  const ahead = solidPush(solids, m.x + m.ox + fx * look, y, m.z + m.oz + fz * look, pad);
  if (ahead) {
    // 接線のうち、今の向きに近いほう
    const tx = -ahead.nz;
    const tz = ahead.nx;
    const s = tx * fx + tz * fz >= 0 ? 1 : -1;
    m.yaw = turnTo(m.yaw, Math.atan2(-(tz * s + ahead.nz * 0.4), tx * s + ahead.nx * 0.4), (2 + 4 * (1 - ahead.depth)) * dt);
  }
  const hit = solidPush(solids, m.x + m.ox, y, m.z + m.oz, pad);
  if (!hit) {
    m.blockT = Math.max(0, (m.blockT ?? 0) - dt);
    return;
  }
  const px = hit.tx - (m.x + m.ox);
  const pz = hit.tz - (m.z + m.oz);
  const k = Math.min(1, 10 * dt);
  m.x += px * k;
  m.z += pz * k;
  m.blockT = (m.blockT ?? 0) + dt;
  if (m.blockT > 1.2) {
    m.blockT = 0;
    repick(m, ctx);
  }
}

/** ふらふら泳ぐ魚の目的地が硬い物の向こうで進めないとき、目的地を選び直す */
function repick(m, ctx) {
  if (m.mode !== 'wander') return;
  const lead = m.lead ?? m;
  if (lead.st === 'go') pickWander(lead, ctx);
}

/**
 * 当たり判定（底の生き物）：岩・硬いサンゴ・流木の上面より上へ持ち上げる量。
 * 急に跳ね上がらないよう、上がるときは速く・下がるときはゆっくりならす
 */
function bodyLift(m, ctx, x, z, y, dt) {
  const A = ctx.anchors;
  const solids = A?.land?.length ? (A.climb ??= A.solids.filter((s) => !s.prism)) : A?.solids; // 陸・流氷には登らない（wallOff）
  let need = 0;
  if (solids?.length && m.visible && !m.air && !PASS.has(m.mode)) {
    const top = solidTop(solids, x, z, m.L * 0.2);
    if (top > -Infinity) need = Math.max(0, Math.min(ctx.box.y1, top + Math.max(m.ground, m.L * 0.1)) - y);
  }
  if (A?.hosts?.length) need = Math.max(need, hostTop(A.hosts, x, z) - y); // 着底生物の台を乗り越える
  m.lift = ease(m.lift ?? 0, need, need > (m.lift ?? 0) ? 12 : 2.5, dt);
  // 追いつく前でも、体が半分以上めり込まないようにする
  return Math.max(m.lift, need - m.L * 0.25);
}

/** 底の生き物が、陸のブロックの側面で止まって回り込む。押され続けたら行き先を選び直す（流氷の下は通れる） */
function wallOff(m, ctx, dt) {
  const A = ctx.anchors;
  if (!A?.land?.length || !m.visible) return;
  A.walls ??= A.solids.filter((s) => s.prism);
  const hit = solidPush(A.walls, m.x + m.ox, m.y + m.L * 0.1, m.z + m.oz, m.L * 0.25);
  if (!hit) return void (m.blockT = Math.max(0, (m.blockT ?? 0) - dt));
  const k = Math.min(1, 10 * dt);
  m.x += (hit.tx - (m.x + m.ox)) * k;
  m.z += (hit.tz - (m.z + m.oz)) * k;
  m.blockT = (m.blockT ?? 0) + dt;
  if (m.blockT < 1.2) return;
  m.blockT = 0;
  if (m.mode === 'walk') pickWalk(m, ctx);
  else if (m.st === 'move') m.spot = restSpot(m, ctx);
  else if (m.spot) (m.spot.x = m.x), (m.spot.z = m.z);
}

/** 行動の位置にずれを重ね、描画の位置・向きを決める */
export function social(m, ctx, dt, time) {
  if (dt <= 0) return;
  if (m.partner) settle(m, dt, 4); // つがいの後ろの個体は相手に合わせる
  else if (ctx.schools && m.mode === 'seal') settle(m, dt); // 保護区のアシカの仲間は、泳いでいる間だけ自分で追う（lifeSeal.js の chase）
  else if (m.beh.hunt > 0) (ctx.schools ? boutHunt : hunt)(m, ctx, dt, time); // 保護区のフィールドは、群れを囲んで襲う（lifeBout.js）
  else if (m.prey) evade(m, ctx, dt, time);
  m.ox += m.ovx * dt;
  m.oy += m.ovy * dt;
  m.oz += m.ovz * dt;
  // 水槽の外へ出ない（陸へ上がっているあいだは、陸まで含めた範囲 m.onLand）
  const box = m.onLand ?? ctx.box;
  const q = { x: m.x + m.ox, z: m.z + m.oz };
  if (!m.wallAt) clampXZ(box, q, m.margin); // ガラスを登るヤモリは、範囲の端より外（ガラスの面）にいる
  if (q.x !== m.x + m.ox) (m.ox = q.x - m.x), (m.ovx *= 0.3);
  if (q.z !== m.z + m.oz) (m.oz = q.z - m.z), (m.ovz *= 0.3);
  // ずれで水面より上へは出ない（跳躍・滑空は行動の位置 m.y が水面より上になる）
  let y = clamp(m.y + m.oy, Math.min(m.y, box.y0 + m.L * 0.2), Math.max(m.y, box.y1));
  if (y !== m.y + m.oy) (m.oy = y - m.y), (m.ovy *= 0.3);
  if (!m.reaim && !CLIMB.has(m.mode)) y = yieldY(m, box, y, dt); // ほかの生き物と上下にすれ違う（lifeContact.js）。岩をよける前に決める
  if (CLIMB.has(m.mode)) wallOff(m, ctx, dt);
  if (CLIMB.has(m.mode)) y += bodyLift(m, ctx, m.x + m.ox, m.z + m.oz, y, dt);
  else if (SOFT.has(m.mode)) skirt(m, ctx, y, dt); // ペンギン・アザラシ・ラッコ
  else avoidSolids(m, ctx, y, dt);
  if (!m.reaim && CLIMB.has(m.mode)) y = yieldY(m, box, y, dt);
  if (m.ay) y = Math.min(box.y1, y + m.ay); // 岩とガラスのすき間に入れない周回の魚は、岩の上を越える（lifeAvoid.js）
  m.px = m.rx;
  m.py = m.ry;
  m.pz = m.rz;
  // よけるずれ（周回・並走の魚）も水槽の中に収める
  const r = { x: m.x + m.ox + (m.ax ?? 0), z: m.z + m.oz + (m.az ?? 0) };
  if (m.ax || m.az) clampXZ(box, r, m.margin);
  m.ry = y;
  const swim = keeled(m) && m.hunt?.yaw === undefined; // 横滑りさせない（位置は keel が決める）
  if (!swim) (m.rx = r.x), (m.rz = r.z), (m.keel = null);
  if (m.hunt?.yaw !== undefined) return swimBody(m, m.hunt, dt); // 保護区の狩り：泳ぐ向きそのまま（lifeBout.js）
  // ずれが速いあいだは、その向きへ体を向ける（尾びれも速く振る）
  const ov = Math.hypot(m.ovx, m.ovz);
  const w = clamp(ov / Math.max(m.cs, 1e-4) / 1.5, 0, 1);
  if (swim) keel(m, r, m.yaw, dt);
  const vx = (m.rx - m.px) / dt;
  const vz = (m.rz - m.pz) / dt;
  // ペンギン・アザラシ・ラッコ：泳ぎながら押されて横へ動くぶん、体もその向きへ少し向ける
  const drift = m.reaim && !m.onLand && !m.partner ? clamp(wrap(Math.atan2(-vz, vx) - m.yaw), -0.9, 0.9) * smooth((Math.hypot(vx, vz) / Math.max(m.cs, 1e-4) - 0.15) / 0.35) : 0;
  if (m.reaim) m.veer = ease(m.veer ?? 0, Math.cos(wrap(Math.atan2(-vz, vx) - m.yaw)) > 0 ? drift : 0, 6, dt);
  const want = m.reaim ? m.yaw + m.veer : w > 0.05 && Math.hypot(vx, vz) > 1e-5 ? m.yaw + wrap(Math.atan2(-vz, vx) - m.yaw) * w : m.yaw;
  // 体形を持つ魚は、角速度をなめらかにし、体を曲げて旋回する（lifeTurn.js）
  if (swim);
  else if (m.body) turnBody(m, want, Math.hypot(vx, vz), dt);
  else m.ryaw = turnTo(m.ryaw, want, 9 * (1 + PANIC.turn * m.panic) * dt);
  m.rpitch = m.pitch + clamp(m.ovy / Math.max(ov + Math.abs(m.ovy), 1e-4), -1, 1) * 0.5 * w;
  if (w > 0.05) m.tail = Math.max(m.tail, clamp((ov / Math.max(m.cs, 1e-4)) ** 0.8, 0, 4));
  if (m.panic > 0) m.tail *= 1 + PANIC.tail * m.panic; // 驚いているあいだは尾を速く振る
}
