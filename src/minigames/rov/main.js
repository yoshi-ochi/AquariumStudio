import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createWorld, heightAt, FIELD_RADIUS } from './world.js';
import { createROV, ARM_REST, AIM_DOWN } from './rov.js';
import { CreatureManager } from './creatures.js';
import { Sfx } from './audio.js';
import { createTouchControls, enterFullscreen, isTouch } from './touch.js';
import * as MG from '../bridge.js';
import { t as tr } from '../../i18n/i18n.js';

// ---------- 調整値 ----------
const GAME_TIME = 60;
const THRUST = 22, DRAG = 2.6, BRAKE = 3.2, YAW_ACC = 13, YAW_DRAG = 6.5; // 最高速 ≒ 8.5 m/s、離して ≒ 0.6 s で停止
const ALT_MIN = 0.9, ALT_MAX = 14, ALT_START = 1.9, ALT_RATE = 4.5;
const ARM_REACH = 3.6, ARM_BONUS = 1.5;
const COMBO_WINDOW = 5;
const BASE_DEPTH = 6500;
const RADAR_RANGE = 45;
const MAX_MARKS = 12;
const RANKS = [
  [3500, 'S', tr('伝説の採集。研究室が埋まります。')],
  [2400, 'A', tr('見事な操縦。主任パイロット級。')],
  [1200, 'B', tr('上々の成果。次はコンボを狙おう。')],
  [0, 'C', tr('まずは群れを探して、アームで丁寧に。')],
];

const $ = (id) => document.getElementById(id);
const ui = {
  hud: $('hud'), title: $('title'), result: $('result'), pause: $('pause'),
  time: $('time'), score: $('score'), count: $('count'), depth: $('depth'), hdg: $('hdg'), alt: $('alt'),
  combo: $('combo'), toasts: $('toasts'), warn: $('warn'),
  suck: $('tool-suck'), arm: $('tool-arm'), radar: $('radar').getContext('2d'),
  tSuck: $('t-suck'), tArm: $('t-arm'),
};

// ---------- シーン ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouch ? 1.25 : 1.5)); // 内蔵GPU・スマホでも60fpsを保つため上限を抑える
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x00060f);
scene.fog = new THREE.FogExp2(0x00060f, 0.038);
scene.add(new THREE.HemisphereLight(0x2a5688, 0x03060c, 0.9));

const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 160);
const world = createWorld(scene);
const rovObj = createROV();
scene.add(rovObj.group);
const creatures = new CreatureManager(scene);
const sfx = new Sfx();

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- 照準マーカー（常に手前に描く・depthWrite 無効） ----------
const markMat = (color, opacity) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
});
const suckMarks = new THREE.InstancedMesh(new THREE.RingGeometry(0.86, 1, 32), markMat(0x66ccff, 0.55), MAX_MARKS);
suckMarks.frustumCulled = false;
suckMarks.renderOrder = 10;
suckMarks.count = 0;
const lockMark = new THREE.Mesh(
  mergeGeometries([0, 1, 2, 3].map((i) => new THREE.RingGeometry(0.8, 1, 6, 1, i * Math.PI / 2 + 0.3, 0.95))),
  markMat(0xffd76a, 0.95),
);
lockMark.frustumCulled = false;
lockMark.renderOrder = 11;
lockMark.visible = false;
scene.add(suckMarks, lockMark);

// ---------- 状態 ----------
let state = 'title'; // title | playing | paused | result
let time = 0, remaining = GAME_TIME, score = 0, count = 0;
let combo = 0, maxCombo = 0, lastCatch = -99, lastTick = 0, pingAt = 0;
let stats = { suction: 0, arm: 0, rare: 0 };
let camMode = 'chase'; // chase | fpv
let wheelAlt = 0;

const rov = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, yawVel: 0, pitch: 0, roll: 0, alt: ALT_START };
const arm = { phase: 'idle', t: 0, target: null, dist: 0, cd: 0 };
const ctl = { f: 0, s: 0, v: 0, turn: 0 };
const fwd = new THREE.Vector3(), aim = new THREE.Vector3(), armAim = new THREE.Vector3(), nozPos = new THREE.Vector3();
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), camLook = new THREE.Vector3();
const m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), s1 = new THREE.Vector3();
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const IDENTITY = new THREE.Quaternion();
const inCone = [];
let lockTarget = null;

function placeROV() {
  rov.alt = ALT_START;
  rov.pos.set(0, heightAt(0, 0) + ALT_START, 0);
  rov.vel.set(0, 0, 0);
  rov.yaw = rov.yawVel = rov.pitch = rov.roll = 0;
}

// ---------- 入力（キーボード / マウス / ゲームパッド） ----------
const KEYMAP = {
  KeyW: 'fwd', ArrowUp: 'fwd', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'tl', ArrowLeft: 'tl', KeyD: 'tr', ArrowRight: 'tr',
  KeyQ: 'sl', KeyE: 'sr', Space: 'up', ShiftLeft: 'down', ShiftRight: 'down', KeyC: 'down',
  KeyJ: 'suck', KeyK: 'armK',
};
const input = {};
const clearInput = () => { for (const k in input) input[k] = false; };
const key = (k) => (input[k] ? 1 : 0);

window.addEventListener('keydown', (e) => {
  const k = KEYMAP[e.code];
  if (k) {
    input[k] = true;
    e.preventDefault();
    if (k === 'armK' && !e.repeat) tryGrab();
    return;
  }
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  else if (e.code === 'KeyV') toggleCam();
  else if (e.code === 'KeyM') toast(sfx.toggleMute() ? 'SOUND OFF' : 'SOUND ON');
  else if (e.code === 'Enter') {
    if (state === 'title' || state === 'result') startGame();
    else if (state === 'paused') togglePause();
  }
});
window.addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) input[k] = false; });
window.addEventListener('blur', () => { clearInput(); if (state === 'playing') togglePause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'playing') togglePause(); });
// マウスのみ（タッチのタップで吸引が誤発動しないよう pointerType で区別）
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || state !== 'playing') return;
  if (e.button === 0) input.suckM = true;
  else if (e.button === 2) { input.armM = true; tryGrab(); }
});
window.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse') return;
  if (e.button === 0) input.suckM = false;
  else if (e.button === 2) input.armM = false;
});
window.addEventListener('wheel', (e) => {
  if (state !== 'playing') return;
  wheelAlt -= (e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY) * 0.005; // 1ノッチ ≒ 0.5 m
}, { passive: true });
window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('gamepadconnected', () => toast(tr('GAMEPAD 接続')));
$('btn-start').addEventListener('click', startGame);
$('btn-retry').addEventListener('click', startGame);
MG.hideWhenHosted('#btn-retry');
$('btn-resume').addEventListener('click', () => togglePause());

const touch = createTouchControls({ grab: () => tryGrab(), pause: () => togglePause(), cam: () => toggleCam() });

// 標準マッピング: 左スティック=移動 / 右スティック=旋回・高度 / RT・X=吸引 / A・RB=アーム / Y=視点 / Start=ポーズ
const pad = { f: 0, s: 0, v: 0, turn: 0, suck: false, arm: false, prev: [] };
const dz = (v = 0) => (Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85);
let padBlocked = false;
function pollPad() {
  pad.f = pad.s = pad.v = pad.turn = 0;
  pad.suck = pad.arm = false;
  if (padBlocked) return;
  let gps = [];
  try { gps = navigator.getGamepads ? navigator.getGamepads() : []; } catch { padBlocked = true; return; } // 埋め込み枠で禁止されている場合
  let gp = null;
  for (const g of gps) if (g && g.connected) { gp = g; break; }
  if (!gp) return;
  const a = gp.axes, btn = (i) => !!gp.buttons[i]?.pressed;
  const edge = (i) => btn(i) && !pad.prev[i];
  pad.s = dz(a[0]); pad.f = -dz(a[1]); pad.turn = -dz(a[2]); pad.v = -dz(a[3]);
  if (btn(12)) pad.v = 1;
  if (btn(13)) pad.v = -1;
  pad.suck = (gp.buttons[7]?.value ?? 0) > 0.25 || btn(2);
  pad.arm = btn(0) || btn(5);
  if (edge(0) || edge(5)) {
    if (state === 'playing') tryGrab();
    else if (state === 'title' || state === 'result') startGame();
  }
  if (edge(9)) { if (state === 'playing' || state === 'paused') togglePause(); else startGame(); }
  if (edge(3)) toggleCam();
  for (let i = 0; i < gp.buttons.length; i++) pad.prev[i] = btn(i);
}

// ---------- 進行 ----------
function startGame() {
  if (!MG.begin()) return;
  sfx.init();
  if (!MG.embedded) enterFullscreen();
  clearInput();
  touch.reset?.();
  placeROV();
  creatures.reset(rov.pos);
  remaining = GAME_TIME; score = 0; count = 0; combo = 0; maxCombo = 0; lastCatch = -99; wheelAlt = 0;
  stats = { suction: 0, arm: 0, rare: 0 };
  arm.phase = 'idle'; arm.target = null; arm.cd = 0;
  rovObj.setArmLength(ARM_REST);
  rovObj.state.clawClosed = false;
  ui.toasts.textContent = '';
  ui.score.textContent = '0'; ui.count.textContent = '0';
  ui.title.classList.add('hidden'); ui.result.classList.add('hidden'); ui.pause.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  state = 'playing';
  snapCamera();
}

// ベストスコア: 保存できない環境（埋め込み枠など）ではこのセッション内だけ保持
let sessionBest = 0;
function saveBest(s) {
  let stored = 0;
  try { stored = Number(localStorage.getItem('deep-rov-best')) || 0; } catch { /* 保存不可 */ }
  const best = Math.max(s, stored, sessionBest);
  sessionBest = best;
  try { localStorage.setItem('deep-rov-best', String(best)); } catch { /* 保存不可 */ }
  return best;
}

function endGame() {
  state = 'result';
  clearInput();
  touch.reset?.();
  sfx.setSuction(false);
  sfx.end();
  const best = saveBest(score);
  MG.finish(score, { count, combo: maxCombo });
  const [, rank, comment] = RANKS.find(([min]) => score >= min);
  $('rank').textContent = rank;
  $('r-score').textContent = score.toLocaleString();
  $('r-comment').textContent = comment;
  $('r-count').textContent = count;
  $('r-combo').textContent = maxCombo;
  $('r-suck').textContent = stats.suction;
  $('r-arm').textContent = stats.arm;
  $('r-rare').textContent = stats.rare;
  $('r-best').textContent = best.toLocaleString();
  ui.result.classList.remove('hidden');
}

function togglePause() {
  if (state === 'playing') {
    state = 'paused';
    clearInput();
    touch.reset?.();
    sfx.setSuction(false);
    ui.pause.classList.remove('hidden');
  } else if (state === 'paused') {
    state = 'playing';
    ui.pause.classList.add('hidden');
  }
}

function toggleCam() {
  if (state !== 'playing' && state !== 'paused') return;
  camMode = camMode === 'chase' ? 'fpv' : 'chase';
  camera.fov = camMode === 'fpv' ? 72 : 62;
  camera.updateProjectionMatrix();
  if (camMode === 'chase') snapCamera();
  toast(camMode === 'fpv' ? tr('視点: 機体カメラ') : tr('視点: 後方追従'));
}

function toast(text, rare = false) {
  const el = document.createElement('div');
  el.className = rare ? 'toast rare' : 'toast';
  el.textContent = text;
  ui.toasts.prepend(el);
  while (ui.toasts.children.length > 4) ui.toasts.lastChild.remove();
  setTimeout(() => el.remove(), 1500);
}

function onCatch(c, method) {
  combo = time - lastCatch < COMBO_WINDOW ? combo + 1 : 1;
  lastCatch = time;
  maxCombo = Math.max(maxCombo, combo);
  const mult = (method === 'arm' ? ARM_BONUS : 1) * (1 + 0.2 * (Math.min(combo, 6) - 1));
  const pts = Math.round((c.sp.points * mult) / 10) * 10;
  score += pts; count++; stats[method]++;
  if (c.sp.rare) stats.rare++;
  ui.score.textContent = score.toLocaleString();
  ui.count.textContent = count;
  toast(`+${pts} ${c.sp.name}${method === 'arm' ? tr(' [アーム]') : ''}`, !!c.sp.rare);
  sfx.catch(combo, c.sp.rare);
}

// ---------- ROV ----------
const clamp1 = (v) => Math.max(-1, Math.min(1, v));

function updateROV(dt) {
  const play = state === 'playing';
  ctl.f = play ? clamp1(key('fwd') - key('back') + pad.f + touch.f) : 0;
  ctl.s = play ? clamp1(key('sr') - key('sl') + pad.s) : 0;
  ctl.v = play ? clamp1(key('up') - key('down') + pad.v + touch.v) : 0;
  ctl.turn = play ? clamp1(key('tl') - key('tr') + pad.turn + touch.turn) : 0;

  rov.yawVel = (rov.yawVel + ctl.turn * YAW_ACC * dt) * Math.exp(-YAW_DRAG * dt);
  rov.yaw += rov.yawVel * dt;
  const sin = Math.sin(rov.yaw), cos = Math.cos(rov.yaw);
  fwd.set(sin, 0, cos); // 右方向は (-cos, 0, sin)

  rov.vel.x += (sin * ctl.f - cos * ctl.s) * THRUST * dt;
  rov.vel.z += (cos * ctl.f + sin * ctl.s) * THRUST * dt;

  // 高度保持: 入力で目標高度を変え、手を離すとその高さで海底をなぞる
  if (play) rov.alt = THREE.MathUtils.clamp(rov.alt + ctl.v * ALT_RATE * dt + wheelAlt, ALT_MIN, ALT_MAX);
  wheelAlt = 0;
  const gHere = heightAt(rov.pos.x, rov.pos.z);
  const gAhead = heightAt(rov.pos.x + rov.vel.x * 0.6, rov.pos.z + rov.vel.z * 0.6);
  const ay = (Math.max(gHere, gAhead) + rov.alt - rov.pos.y) * 10 - rov.vel.y * 4;
  rov.vel.y += THREE.MathUtils.clamp(ay, -20, 20) * dt;

  // テザー限界: 外周で内向きに引き戻す
  const r = Math.hypot(rov.pos.x, rov.pos.z);
  const over = r - FIELD_RADIUS;
  if (over > 0) {
    rov.vel.x -= (rov.pos.x / r) * over * 6 * dt;
    rov.vel.z -= (rov.pos.z / r) * over * 6 * dt;
  }
  ui.warn.classList.toggle('hidden', !(play && over > -4));

  rov.vel.multiplyScalar(Math.exp(-DRAG * dt));
  if (ctl.f === 0 && ctl.s === 0) {          // 入力なしで自動ブレーキ（水平のみ）
    const b = Math.exp(-BRAKE * dt);
    rov.vel.x *= b; rov.vel.z *= b;
  }
  rov.pos.addScaledVector(rov.vel, dt);

  const ground = heightAt(rov.pos.x, rov.pos.z);
  if (rov.pos.y < ground + 0.85) { rov.pos.y = ground + 0.85; if (rov.vel.y < 0) rov.vel.y = 0; }

  const k = Math.min(1, dt * 5);
  rov.pitch += ((ctl.f * 0.07 - rov.vel.y * 0.015) - rov.pitch) * k;
  rov.roll += ((-rov.yawVel * 0.12 + ctl.s * 0.08) - rov.roll) * k;
  const bob = Math.sin(time * 1.3) * 0.04;
  rovObj.group.position.set(rov.pos.x, rov.pos.y + bob, rov.pos.z);
  rovObj.group.rotation.set(rov.pitch, rov.yaw, rov.roll, 'YXZ');
  rovObj.group.updateMatrixWorld();

  rovObj.nozzle.getWorldPosition(nozPos);
  rovObj.nozzle.getWorldDirection(aim);
  armAim.set(fwd.x * Math.cos(AIM_DOWN), -Math.sin(AIM_DOWN), fwd.z * Math.cos(AIM_DOWN));
}

// ---------- アーム ----------
function tryGrab() {
  if (state !== 'playing' || arm.phase !== 'idle' || arm.cd > 0) return;
  rovObj.armBase.getWorldPosition(v1);
  const c = creatures.findTarget(v1, armAim, ARM_REACH);
  arm.phase = 'extend'; arm.t = 0; arm.target = c;
  arm.dist = c ? v1.distanceTo(c.pos) : ARM_REACH * 0.8;
  if (c) c.state = 'grabbed';
  rovObj.state.clawClosed = false;
  sfx.grab();
}

function updateArm(dt) {
  arm.cd -= dt;
  const base = rovObj.armBase;
  if (arm.phase === 'idle') {
    base.quaternion.slerp(IDENTITY, Math.min(1, dt * 10));
    return;
  }
  arm.t += dt;
  if (arm.phase === 'extend') {
    const k = Math.min(1, arm.t / 0.12);
    if (arm.target) {
      base.lookAt(arm.target.pos);
      arm.dist = base.getWorldPosition(v1).distanceTo(arm.target.pos);
    }
    rovObj.setArmLength(THREE.MathUtils.lerp(ARM_REST, Math.max(arm.dist - 0.15, ARM_REST), k));
    if (k >= 1) { arm.phase = 'retract'; arm.t = 0; rovObj.state.clawClosed = true; }
  } else {
    const k = Math.min(1, arm.t / 0.3);
    rovObj.setArmLength(THREE.MathUtils.lerp(Math.max(arm.dist - 0.15, ARM_REST), ARM_REST, k));
    if (arm.target) {
      rovObj.claw.getWorldPosition(v1);
      arm.target.pos.copy(v1).addScaledVector(fwd, 0.25);
    }
    if (k >= 1) {
      if (arm.target) { creatures.collect(arm.target, base); onCatch(arm.target, 'arm'); }
      else sfx.miss();
      arm.phase = 'idle'; arm.target = null; arm.cd = 0.25;
      rovObj.state.clawClosed = false;
    }
  }
}

// ---------- カメラ ----------
function camGoal(out) {
  out.set(rov.pos.x - fwd.x * 5.6, rov.pos.y + 5, rov.pos.z - fwd.z * 5.6);
  out.y = Math.max(out.y, heightAt(out.x, out.z) + 0.7);
  return out;
}
const lookGoal = (out) => out.set(rov.pos.x + fwd.x * 6, rov.pos.y - 1.6, rov.pos.z + fwd.z * 6);
function snapCamera() {
  fwd.set(Math.sin(rov.yaw), 0, Math.cos(rov.yaw));
  camera.position.copy(camGoal(v1));
  lookGoal(camLook);
}
function updateCamera(dt) {
  if (state === 'title') {       // タイトル中は ROV の周りをゆっくり旋回
    const a = time * 0.15 + 2.6;
    camera.position.set(rov.pos.x + Math.sin(a) * 8, rov.pos.y + 2.6, rov.pos.z + Math.cos(a) * 8);
    camera.lookAt(rov.pos.x, rov.pos.y, rov.pos.z + 3);
    return;
  }
  if (camMode === 'fpv') {       // 機体前面のカメラドームから
    camera.position.copy(rovObj.group.localToWorld(v1.set(0, 0.3, 1.12)));
    camera.lookAt(rovObj.group.localToWorld(v2.set(0, -1.6, 7)));
    return;
  }
  camera.position.lerp(camGoal(v1), 1 - Math.exp(-5 * dt));
  camLook.lerp(lookGoal(v2), 1 - Math.exp(-8 * dt));
  camera.lookAt(camLook);
}

// ---------- 照準マーカー ----------
function updateMarkers(sucking, dt) {
  const play = state === 'playing';
  rovObj.armBase.getWorldPosition(v1);
  lockTarget = play && arm.phase === 'idle' ? creatures.findTarget(v1, armAim, ARM_REACH) : null;

  // 吸引範囲内の個体: 水色リング
  let n = 0;
  if (play) {
    creatures.inCone(nozPos, aim, rovObj.SUCK_RANGE, inCone, MAX_MARKS);
    const pulse = sucking ? 0.85 + Math.sin(time * 20) * 0.08 : 1;
    for (const c of inCone) {
      if (c === lockTarget) continue;
      m4.compose(c.pos, camera.quaternion, s1.setScalar((c.sp.size * 1.7 + 0.15) * pulse));
      suckMarks.setMatrixAt(n++, m4);
    }
  }
  suckMarks.count = n;
  suckMarks.instanceMatrix.needsUpdate = true;
  suckMarks.material.opacity = sucking ? 0.8 : 0.45;

  // 追従視点で前方至近に獲物がいれば機体を透かす
  let near = !!lockTarget;
  for (const c of inCone) if (!near && c.pos.distanceToSquared(rov.pos) < 30) near = true;
  rovObj.setGhost(play && camMode === 'chase' && near ? 0.28 : 1, dt);

  // アームの掴み対象: 金色ブラケット
  lockMark.visible = !!lockTarget;
  if (lockTarget) {
    lockMark.position.copy(lockTarget.pos);
    lockMark.quaternion.copy(camera.quaternion).multiply(q1.setFromAxisAngle(Z_AXIS, time * 1.5));
    lockMark.scale.setScalar((lockTarget.sp.size * 1.9 + 0.2) * (1 + Math.sin(time * 8) * 0.06));
  }
}

// ---------- レーダー ----------
function drawRadar() {
  const g = ui.radar, C = 80, R = 74, s = R / RADAR_RANGE;
  g.clearRect(0, 0, 160, 160);
  g.strokeStyle = 'rgba(159,232,255,0.25)';
  g.lineWidth = 1;
  for (const k of [1 / 3, 2 / 3]) { g.beginPath(); g.arc(C, C, R * k, 0, 6.283); g.stroke(); }
  g.beginPath(); g.moveTo(C, C - R); g.lineTo(C, C + R); g.moveTo(C - R, C); g.lineTo(C + R, C); g.stroke();

  const sw = time * 2.2;        // スイープ線
  g.strokeStyle = 'rgba(159,232,255,0.5)';
  g.beginPath(); g.moveTo(C, C); g.lineTo(C + Math.sin(sw) * R, C - Math.cos(sw) * R); g.stroke();

  const sin = fwd.x, cos = fwd.z;
  for (const c of creatures.list) {
    if (c.state !== 'free') continue;
    const dx = c.pos.x - rov.pos.x, dz = c.pos.z - rov.pos.z;
    const f = dx * sin + dz * cos, r = -dx * cos + dz * sin;
    if (f * f + r * r > RADAR_RANGE * RADAR_RANGE) continue;
    const big = c.sp.rare || c.sp.size > 0.6;
    g.fillStyle = c.sp.rare ? '#ffd76a' : '#ff9db0';
    g.beginPath(); g.arc(C + r * s, C - f * s, big ? 3.2 : 2.2, 0, 6.283); g.fill();
  }
  g.fillStyle = '#9fe8ff';      // 自機
  g.beginPath(); g.moveTo(C, C - 7); g.lineTo(C - 4.5, C + 5); g.lineTo(C + 4.5, C + 5); g.closePath(); g.fill();
}

// ---------- メインループ ----------
placeROV();
creatures.reset(rov.pos);
const clock = new THREE.Clock();
let hudTime = '', hudDepth = '', hudHdg = '', hudAlt = '';

function tick(dt) {
  pollPad();
  if (state === 'paused') {     // 停止中は描画のみ
    updateCamera(0);
    renderer.render(scene, camera);
    return;
  }
  time += dt;
  const play = state === 'playing';

  updateROV(dt);
  const sucking = play && !!(input.suck || input.suckM || pad.suck || touch.suck);
  rovObj.update(dt, time, ctl, sucking);
  updateArm(dt);

  if (sucking) {
    for (const c of creatures.applySuction(nozPos, aim, rovObj.SUCK_RANGE, dt)) {
      creatures.collect(c, rovObj.nozzle);
      onCatch(c, 'suction');
    }
  }
  creatures.update(dt, time, rov.pos);
  updateCamera(dt);
  updateMarkers(sucking, dt);
  // アームボタン長押し中は、掴める個体が来た瞬間に自動で掴む
  if (play && lockTarget && (input.armK || input.armM || pad.arm || touch.arm)) tryGrab();
  world.update(dt, time, camera.position);

  if (play) {
    remaining -= dt;
    sfx.setSuction(sucking);
    if (time > pingAt) { sfx.ping(); pingAt = time + 4; }

    const tt = Math.max(0, remaining).toFixed(1);
    if (tt !== hudTime) ui.time.textContent = hudTime = tt;
    ui.time.classList.toggle('low', remaining <= 10);
    if (remaining <= 5 && Math.ceil(remaining) !== lastTick) { lastTick = Math.ceil(remaining); sfx.tick(); }

    const dd = `DEPTH ${(BASE_DEPTH - rov.pos.y).toFixed(1)} m`;
    if (dd !== hudDepth) ui.depth.textContent = hudDepth = dd;
    const al = `ALT ${(rov.pos.y - heightAt(rov.pos.x, rov.pos.z)).toFixed(1)} m`;
    if (al !== hudAlt) ui.alt.textContent = hudAlt = al;
    const deg = ((Math.round((-rov.yaw * 180) / Math.PI) % 360) + 360) % 360;
    const hh = `HDG ${String(deg).padStart(3, '0')}`;
    if (hh !== hudHdg) ui.hdg.textContent = hudHdg = hh;

    const comboOn = combo > 1 && time - lastCatch < COMBO_WINDOW;
    ui.combo.classList.toggle('on', comboOn);
    if (comboOn) ui.combo.textContent = `COMBO ×${combo}`;

    ui.suck.classList.toggle('on', sucking);
    ui.arm.classList.toggle('lock', !!lockTarget);
    ui.tArm.classList.toggle('lock', !!lockTarget);
    ui.tSuck.classList.toggle('lock', inCone.length > 0);
    ui.arm.classList.toggle('on', arm.phase !== 'idle');
    drawRadar();

    if (remaining <= 0) endGame();
  }

  renderer.render(scene, camera);
}
renderer.setAnimationLoop(() => tick(Math.min(clock.getDelta(), 0.05)));

if (import.meta.env.DEV) {
  window.__game = {
    rov, creatures, input, arm, pad, touch, renderer, scene, camera, tryGrab, togglePause, toggleCam,
    step: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) tick(dt); },
    get state() { return state; }, get score() { return score; }, get lockTarget() { return lockTarget; },
    get marks() { return suckMarks.count; }, set remaining(v) { remaining = v; },
  };
}
