import { behaviorOf, groundOf } from './behaviorData.js';
import { BATCH_BEH } from './batches/life.js';
import { TAU, clamp, clampXZ } from './lifeKit.js';
import { initCruise, cruise, repath } from './lifeCruise.js';
import { homeOf, pickWander, initWander, wander, restSpot, initRest, rest, initWalk, walk } from './lifeRoam.js';
import { den, initCrevice, crevice, initBurrow, burrow, holdPoint, initCling, cling } from './lifeHide.js';
import { initPulse, pulse, initVertical, vertical } from './lifeDrift.js';
import { initHost, host, rehost } from './lifeHost.js';
import { initSocial, followPartner, social } from './lifeSocial.js';
import { flexBody } from './lifeTurn.js';
import { PANIC } from './flockData.js';
import { initStation, station, restation } from './lifeStation.js';
import { swimParams } from './swimStyles.js';
import { zoneKeep } from './swimZones.js';
import { initDiver, diver, resetDiver } from './lifeDiver.js';
import { initSeal, seal, resetSeal } from './lifeSeal.js';
import { initRaft, raft } from './lifeRaft.js';
import { rideSwell } from './lifeSwell.js';
import { initWade, wade } from './lifeWade.js';
import { dressWings, flyPlace } from './lifeFlyPose.js';
import { initBear, bear, resetBear } from './lifeBear.js';
import { initHerp, herp, resetHerp } from './lifeHerp.js';
import { applyPose, curlTail } from './lifePose.js';
import { perch, stepPerch } from './lifePerch.js';
import { initFloat, float, rideJelly } from './lifeFloat.js';
import { freeJelly, initJelly, jelly, dressJelly, beatShift } from './lifeJelly.js';
/**
 * 水槽内の生き物の動きの入口。行動の種類（behaviorData.js の mode）ごとに状態を持って毎フレーム進める。
 * 座標は水槽ローカル。向きは yaw（水平の向き）・pitch（頭の上下）・roll（体軸まわりの傾き）。
 *   lifeCruise.js 周回（外洋性・群れ・呼吸や宙返り）  lifeRoam.js 泳いでは止まる・底で休む・海底を歩く
 *   lifeHide.js 岩穴・砂の巣穴・海藻に掴まる          lifeDrift.js 拍動で漂う・縦の姿勢
 *   lifeHost.js 宿主（イソギンチャク代わりのサンゴ）の周りで暮らす（クマノミ）
 *   lifeSocial.js 生き物どうし：つがいの並走・捕食者の狩り・獲物の逃避と再集合
 *   lifeJelly.js クラゲ：自由な向きで拍動し、水の流れ（lifeStream.js）に運ばれる（体の収め方は lifeJellyKeep.js）
 *   lifePerch.js 着底生物に乗って暮らす（ウミウシ。乗る相手が水槽にあるとき）
 *   lifeFloat.js 海面に浮かんで漂い、浮くクラゲにくっつく（アオミノウミウシ）
 *   半陸生：lifeDiver.js ペンギン  lifeSeal.js アザラシ  lifeRaft.js ラッコ  lifeWade.js フラミンゴ・ハシビロコウ  lifeBear.js ホッキョクグマ
 *           lifeHerp.js 両生類・爬虫類（ウミガメは周回）
 *     （陸・水ぎわは lifeShore.js、姿勢は lifePose.js、値は semiData.js）
 *   lifeStation.js 流れに頭を向けて定位する（渓流魚）  lifeFlock.js 群れの中の位置取り（分離・整列・結合、分裂と合流）
 */

const MODES = {
  cruise: [initCruise, cruise],
  wander: [initWander, wander],
  rest: [initRest, rest],
  crevice: [initCrevice, crevice],
  burrow: [initBurrow, burrow],
  cling: [initCling, cling],
  pulse: [initPulse, pulse],
  vertical: [initVertical, vertical],
  walk: [initWalk, walk],
  host: [initHost, host],
  station: [initStation, station],
  diver: [initDiver, diver],
  seal: [initSeal, seal],
  raft: [initRaft, raft],
  wade: [initWade, wade],
  bear: [initBear, bear],
  herp: [initHerp, herp],
  float: [initFloat, float],
  jelly: [initJelly, jelly],
};
/** 体のつくり（姿勢）が要る動き方。違う体の種に指定されたら（管理者の上書き）うろつく動きにする */
const NEEDS = { diver: 'penguin', raft: 'otter', wade: ['wader', 'bear'], herp: ['newt', 'axolotl', 'urodele', 'salamander', 'frog', 'lizard', 'tortoise', 'croc', 'capybara', 'beaver', 'platypus', 'smallotter', 'beast', 'pondturtle', 'seakrait'] };

/** ホッキョクグマは、接触の決まり（lifeContact.js）は歩く鳥（wade）と同じで、動きだけ別に持つ。クラゲは漂う生き物（pulse）のうち、向きを自由に変える種 */
const moveOf = (m) => MODES[m.mode === 'wade' && m.c.kind === 'bear' ? 'bear' : m.mode === 'pulse' && freeJelly(m.c, m.beh) ? 'jelly' : m.mode];

/**
 * 1匹の動きを作る。L は水槽内での体長（m）、sh は同じ水槽の同じ種で共有する状態（群れ・コロニー）、
 * index はその種の中での番号。ctx = { box, anchors, current }
 */
export function createMotion(c, L, ctx, r, sh, index) {
  const beh = behaviorOf(c);
  const { box } = ctx;
  const m = {
    c,
    beh,
    L,
    r,
    mode: MODES[beh.mode] && (c.ownLife || BATCH_BEH[c.id]?.[0] === beh.mode || [NEEDS[beh.mode] ?? c.kind].flat().includes(c.kind)) ? beh.mode : 'wander',
    cs: Math.max(0.002, beh.cruise * L),
    x: 0,
    y: 0,
    z: 0,
    yaw: r() * TAU,
    pitch: 0,
    roll: 0,
    v: 0,
    clock: r() * 10,
    tempo: 0.85 + r() * 0.3,
    tail: 1,
    ph: r() * TAU,
    visible: true,
    sprintT: beh.every ? beh.every * r() : Infinity,
    kickP: r(),
    kickPeriod: clamp(0.4 * (c.len / 0.05) ** 0.4, 0.35, 2.5),
    turn: clamp(1.2 / Math.sqrt(Math.max(c.len, 0.03) / 0.2), 0.5, 4),
    margin: sh?.fit?.margin ?? Math.min(L / 2, Math.min(box.hx, box.hz) * 0.9),
    fit: sh?.fit,
    ground: groundOf(c, beh) * L,
    sw: swimParams(c),
    gw: -1,
  };
  moveOf(m)[0](m, ctx, sh, index);
  if (box.poly) clampXZ(box, m, m.margin); // 自由形は原点が輪郭の外のことがある（最初のフレームの位置）
  m.sh = sh;
  initSocial(m, ctx, sh, index ?? 0);
  perch(m, ctx);
  return m;
}

/** 1フレーム進め、モデルに反映する */
export function stepMotion(fish, m, ctx, dt, time) {
  if (m.q) m.form ??= fish.userData.jelly;
  if (m.perch) stepPerch(m, dt);
  else if (m.mode !== 'float' || !rideJelly(m, ctx, dt)) {
    if (m.partner) followPartner(m, ctx, time);
    else moveOf(m)[1](m, ctx, dt, time);
    if (m.fly) flyPlace(m);
    else social(m, ctx, dt, time);
  }
  if (m.fit && !m.wallAt && !m.fly && !m.q) {
    const { rx, rz } = m;
    zoneKeep(m, ctx.box); // 体をガラスの内・水面の下・（トンネル水槽では）アーチの外に収める
    if (m.reaim && !m.air) (m.x += m.rx - rx), (m.z += m.rz - rz); // ガラスで止まった所から動く（見えない位置だけガラスへ食い込んでいかない。lifeSkirt.js）
  }
  fish.position.set(m.rx, m.ry, m.rz);
  fish.rotation.set(m.roll, m.ryaw, m.rpitch, 'YZX');
  if (m.q) dressJelly(fish, m, ctx, dt); // クラゲ：位置を収め直し、向きは四元数で渡す
  if (ctx.waterAt) rideSwell(fish, m, ctx, dt, time);
  fish.visible = m.visible;
  if (m.pose || m.arch0 !== undefined) applyPose(fish, m);
  if (m.wing) dressWings(fish, m); // 飛ぶ鳥（保護区）
  if (m.beh.curl) curlTail(fish, m, dt);
  // 胸びれで泳ぐ魚は止まっていても胸びれを漕ぎ続ける（idle）。速く泳ぐと尾びれ泳ぎに切り替わる（gait）
  m.clock += dt * m.tempo * Math.max(m.tail, m.sw.idle ?? 0);
  const u = fish.userData.uni;
  u.uTime.value = m.clock;
  if (m.q) u.uPose.value.w = beatShift(m);
  // 驚いているあいだ（lifePanic.js）は体のくねり・尾の振り幅（uKick）と旋回の体の曲がり（uBend）を大きくする
  const pk = m.panic ?? 0;
  if (u.uBend) u.uBend.value = (m.bend ?? 0) * (1 + PANIC.bend * pk);
  m.dv ??= u.uMode?.value > 0.5; // イルカ・クジラ・エイ：体を上下に振って泳ぐ（跳躍の体の使い方が違う。lifeLeap.js）
  if (u.uArch && m.kick !== undefined) {
    // 跳んだことのある個体だけ：体の弓なりと尾の振り幅
    flexBody(m, dt);
    u.uArch.value = m.arch;
    u.uKick.value = m.kickR * (1 + PANIC.kick * pk);
  } else if (u.uKick && (pk > 0 || u.uKick.value !== 1)) u.uKick.value = 1 + PANIC.kick * pk;
  if (m.sw.gait > 0) gaitShift(m, u);
}

/**
 * 胸びれ泳ぎ→体と尾びれの泳ぎへの切り替え。ブルーギルは約1.1体長/秒を超えると尾びれ泳ぎに移り（Gibb ら 1994）、
 * 胸びれの振れは頭打ちになる。gait の0.7〜1.3倍の速さで、胸びれを弱め、体のくねりと尾びれを強める
 */
function gaitShift(m, u) {
  const s = m.sw;
  const bl = (m.v + Math.hypot(m.ovx, m.ovz)) / Math.max(1e-4, m.L);
  const p = clamp((bl - s.gait * 0.7) / (s.gait * 0.6), 0, 1);
  const w = Math.round(p * p * (3 - 2 * p) * 20) / 20;
  if (w === m.gw) return;
  m.gw = w;
  u.uSwimC.value.x = s.pect * (1 - 0.7 * w);
  u.uSwimB.value.x = s.caudal + 0.05 * w;
  u.uSwimA.value.z = s.body + 0.035 * w;
}

/** 岩や海藻の配置が変わったとき、居場所に依存する個体を新しい場所へ移す */
export function reanchor(m, ctx) {
  if (m.mode === 'crevice') {
    m.den = den(m, ctx);
    if (m.st === 'den') m.st = 'back';
  } else if (m.mode === 'walk') {
    perch(m, ctx);
  } else if (m.mode === 'host') {
    rehost(m, ctx);
  } else if (m.mode === 'cruise') {
    repath(m, ctx);
  } else if (m.mode === 'station') {
    restation(m, ctx);
  } else if (m.mode === 'diver') {
    resetDiver(m, ctx);
  } else if (m.mode === 'seal') {
    resetSeal(m, ctx);
  } else if (m.mode === 'wade' && m.c.kind === 'bear') {
    resetBear(m, ctx);
  } else if (m.mode === 'herp') {
    resetHerp(m, ctx);
  } else if (m.mode === 'cling') {
    m.H2 = holdPoint(m, ctx);
    m.st = 'swim';
  } else if (m.mode === 'rest' && (m.beh.rock || m.beh.top)) {
    m.spot = restSpot(m, ctx);
    m.st = 'move';
  } else if (m.mode === 'wander' && (m.beh.coral || m.beh.rock)) {
    const L = m.lead ?? m;
    L.home = homeOf(L, ctx);
    pickWander(L, ctx);
  }
}
