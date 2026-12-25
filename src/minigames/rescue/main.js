import * as THREE from 'three';
import '@fontsource/m-plus-rounded-1c/800.css';
import './style.css';
import * as MG from '../bridge.js';
import { mgDay } from '../minigameData.js';
import { t, fmt } from '../../i18n/i18n.js';
import * as D from './data.js';
import { CampSim } from './sim.js';
import { nextGoal } from './guide.js';
import { createWorld } from './world.js';
import { View } from './view.js';
import { Effects, Floaters } from './fx.js';
import { KillFx } from './kill.js';
import { short, goalText } from './labels.js';
import { createStick } from './stick.js';
import { CampSfx } from './sfx.js';

const $ = (id) => document.getElementById(id);
const BEST = 'mg-rescue-best4'; // 作り直して点の大きさが変わったので、前の試作の記録は使わない
const isTouch = matchMedia('(pointer: coarse)').matches;

const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, 1, 1, 120);
const world = createWorld(scene);
const view = new View(scene);
const fx = new Effects(scene);
const kills = new KillFx(scene, fx);
const floats = new Floaters($('floats'), camera);
const stick = createStick($('zone'), $('stick'));
const sfx = new CampSfx();

let sim = new CampSim(1);
let state = 'title'; // title | playing | paused | result
let goal = null;
let T = 0;
let lastTick = 0;
let shake = 0;
let freeze = 0; // 大物を倒した瞬間、ほんの少し止める
let punch = 0; // 倒した瞬間の寄り
let combo = 0;
let comboT = 0;
let ratio = Math.min(devicePixelRatio, isTouch ? 1.5 : 2);
const eye = new THREE.Vector3();
const at = new THREE.Vector3(0, 0, 1);

function resize() {
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

/** 斜め上から主人公を追う。暖かい所が広がるほど、少しずつ引く */
function follow(dt) {
  const tall = camera.aspect < 0.9;
  const p = sim.p;
  const k = 1 - Math.exp(-dt * 6);
  at.x += (p.x * (tall ? 0.72 : 0.6) - at.x) * k;
  at.z += (p.z - 0.8 - at.z) * k;
  view.far = (view.far ?? 0) + ((sim.area * 0.35) - (view.far ?? 0)) * (1 - Math.exp(-dt * 2));
  punch = Math.max(0, punch - dt * 5);
  const d = ((tall ? 25 : 19.5) + view.far) * (1 - punch * 0.05);
  shake = Math.max(0, shake - dt * 2.8);
  const s = shake * shake * 0.5;
  camera.position.copy(eye.set(at.x + Math.sin(T * 71) * s, d * 0.8 + Math.sin(T * 83) * s, at.z + d * 0.6));
  camera.lookAt(at.x, 0, at.z);
}

// ---------- 進行 ----------
const seedOfDay = () => [...mgDay()].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
function show(next) {
  state = next;
  for (const id of ['title', 'pause', 'result']) $(id).classList.toggle('hidden', id !== next && !(id === 'pause' && next === 'paused'));
  $('hud').classList.toggle('hidden', next === 'title' || next === 'result');
}
function start() {
  if (state === 'playing' || !MG.begin()) return;
  sfx.init();
  sim = new CampSim(seedOfDay());
  world.reset();
  view.reset();
  fx.reset();
  kills.reset();
  floats.clear();
  stick.reset();
  shake = freeze = punch = combo = lastTick = 0;
  $('banner').className = $('combo').className = '';
  show('playing');
}
function pause(on) {
  if (on && state === 'playing') { stick.reset(); sfx.hold(true); show('paused'); }
  else if (!on && state === 'paused') { sfx.hold(false); show('playing'); }
}
function finish() {
  sfx.end();
  stick.reset();
  const s = sim.stats;
  let best = 0;
  try { best = Number(localStorage.getItem(BEST)) || 0; } catch { /* 保存できない環境 */ }
  const score = Math.floor(sim.earned);
  const isBest = score > best;
  try { if (isBest) localStorage.setItem(BEST, score); } catch { /* 同上 */ }
  $('r-score').textContent = fmt(score);
  $('r-best').textContent = isBest ? t('自己ベスト更新！') : t('自己ベスト {0}', [fmt(best)]);
  $('r-served').textContent = fmt(s.served);
  $('r-crabs').textContent = fmt(s.crabs);
  $('r-boss').textContent = `${s.boss} / ${D.RAIDS.length}`;
  show('result');
  MG.finish(score, { ...s });
}

const buzz = (ms) => { try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms); } catch { /* 振動できない端末 */ } };
/** 大きな文字を、画面の中央に一瞬出す */
function banner(text, cls = '') {
  const el = $('banner');
  el.textContent = text;
  // 長い訳でも1行に収まる大きさにする
  const wide = [...text].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 1 : 0.62), 0);
  el.style.fontSize = `${Math.min(cls ? 42 : 34, (innerWidth * 0.86) / wide)}px`;
  el.className = '';
  void el.offsetWidth; // 同じ動きをもう一度始める
  el.className = `on ${cls}`;
}

const PARTY = ['#ffe05c', '#ffffff', '#3ecb72', '#ff8a3d'];
const fan = (n, max, fn) => { for (let i = 0; i < Math.min(max, n); i++) fn(i * 0.025); };
/** 起きたことを、音・かけら・文字にする */
function react(e) {
  if (e.type === 'kill' && e.mine) { combo++; comboT = 1.2; }
  sfx.play(e.type, e, combo);
  const p = sim.p;
  const back = { x: p.x, y: 1.6, z: p.z };
  const shop = { x: D.SHOP.x - 0.6, y: 1.4, z: D.SHOP.z };
  switch (e.type) {
    case 'hit': fx.burst(e.x, e.boss ? 1.8 : 0.7, e.z, e.boss ? 5 : 3, ['#ffffff', '#ffd0c0'], 5); if (e.boss) shake = Math.max(shake, 0.35); break;
    case 'swing':
      if (!e.spin) break;
      fx.ring(p.x, p.z, e.reach * 1.25, '#ffffff');
      shake = Math.max(shake, 0.45);
      punch = Math.max(punch, 0.6);
      break;
    case 'kill':
      kills.kill(e, p);
      if (!e.mine) break;
      if (e.big) { freeze = 0.07; punch = 1; buzz(30); }
      shake = Math.max(shake, e.big ? 0.95 : 0.4);
      showCombo();
      break;
    case 'pick': fan(e.n, 6, (d) => fx.send('meat', { x: e.x, y: 0.4, z: e.z }, null, d)); break;
    case 'give': fan(e.n, 4, (d) => fx.send('meat', back, shop, d)); break;
    case 'bring': fan(e.n, 6, (d) => fx.send('meat', { x: e.x, y: 1.4, z: e.z }, shop, d)); break;
    case 'serve':
      view.leave(e);
      fx.send('cooked', shop, { x: e.x, y: 1.2, z: e.z });
      fan(3, 3, (d) => fx.send('bill', { x: e.x, y: 1, z: e.z }, { x: D.CASH.x, y: 0.6, z: D.CASH.z }, d + 0.1));
      floats.add(`+${short(e.coin)}`, D.CASH.x, D.CASH.z, 'coin', 1.8);
      break;
    case 'cash': fan(e.n, 4, (d) => fx.send('bill', { x: D.CASH.x, y: 0.7, z: D.CASH.z }, null, d)); break;
    case 'pay': fan(e.n, 3, (d) => fx.send('bill', back, { x: e.x, y: 0.1, z: e.z }, d)); break;
    case 'up':
      view.pop = 1;
      fx.burst(e.x, 0.8, e.z, 34, PARTY, 9);
      fx.ring(e.x, e.z, 5, '#ffe05c');
      buzz(20);
      if (e.id === 'stove') {
        world.flash();
        shake = 1;
        fx.ring(D.STOVE.x, D.STOVE.z, sim.warm + 2, '#ffb347');
        fx.burst(D.STOVE.x, 3, D.STOVE.z, 50, ['#ffb347', '#ff7a2f', '#fff0a0'], 12);
        banner(t('雪がとけて広がった！'), 'rush');
      } else floats.add(`${D.PADS[e.id].name} Lv ${e.lv + 1}`, e.x, e.z, 'up', 2.4);
      break;
    case 'raid': banner(t('巨大ガニが来た！'), 'danger'); shake = 1; buzz(60); break;
    case 'bossdown':
      kills.boss(e, p);
      fan(24, 24, (d) => fx.send('bill', { x: e.x, y: 1.5, z: e.z }, { x: D.CASH.x, y: 0.6, z: D.CASH.z }, d));
      banner(t('巨大ガニをたおした！'), 'rush');
      shake = 1.7;
      punch = 2;
      freeze = 0.3;
      buzz(80);
      break;
    case 'smash':
      fx.burst(e.x, 1.2, e.z, 50, ['#5a2030', '#ffb347', '#8b93a8'], 11);
      banner(t('コインを持っていかれた…'), 'danger');
      shake = 1.3;
      buzz(60);
      break;
    case 'end': finish(); break;
    default:
  }
}

/** 連続で倒した数。多いほど大きく、熱い色になる */
function showCombo() {
  if (combo < 3) return;
  const el = $('combo');
  el.textContent = t('{0}連続！', [combo]);
  el.style.setProperty('--s', Math.min(1.6, 0.8 + combo * 0.016));
  el.className = '';
  void el.offsetWidth;
  el.className = `on ${combo >= 30 ? 'max' : combo >= 12 ? 'hot' : ''}`;
}

const shown = {};
/** 変わったときだけ書き直す */
const text = (id, v) => { if (shown[id] !== v) $(id).textContent = shown[id] = v; };
function hud() {
  const sec = Math.ceil(sim.time);
  text('time', `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
  $('time').classList.toggle('hurry', sec <= 10);
  if (sec <= 10 && sec !== lastTick && sec > 0) { lastTick = sec; sfx.tick(); }
  text('coins', short(sim.coins));
  text('meat', `${sim.bag}/${sim.cap}`);
  $('meat').parentElement.classList.toggle('full', sim.full);
  text('hint', goalText(goal));
  $('teach').classList.toggle('move', D.TIME - sim.time < 6 && sim.stats.crabs === 0);
}

function tick(real) {
  // 大物を倒した瞬間だけ、進みをゆるめる
  freeze = Math.max(0, freeze - real);
  const dt = freeze > 0 ? real * 0.15 : real;
  T += dt;
  if (state === 'playing') {
    if (combo && (comboT -= dt) < 0) { combo = 0; $('combo').className = ''; }
    sim.step(dt, stick.read());
    for (const e of sim.events.splice(0)) react(e);
    goal = nextGoal(sim);
    hud();
    sfx.music(Boolean(sim.boss), sim.area);
  }
  world.tick(sim, dt, T);
  view.tick(sim, dt, T, state === 'playing' ? goal : null);
  fx.tick(sim, dt);
  kills.tick(dt, camera.rotation.x);
  follow(real);
  floats.tick(dt);
}

// ---------- 画面の更新（重い端末では、描画の細かさを下げる） ----------
const clock = new THREE.Clock();
let slow = 0;
renderer.setAnimationLoop(() => {
  const raw = clock.getDelta();
  if (state === 'paused') return;
  slow = raw > 1 / 38 && raw < 0.2 ? slow + 1 : Math.max(0, slow - 2);
  if (slow > 90 && ratio > 1) { ratio = Math.max(1, ratio - 0.25); slow = 0; resize(); }
  tick(Math.min(raw, 0.05));
  renderer.render(scene, camera);
});

$('btn-start').addEventListener('click', start);
$('btn-retry').addEventListener('click', start);
$('btn-pause').addEventListener('click', () => pause(true));
$('btn-resume').addEventListener('click', () => pause(false));
addEventListener('blur', () => pause(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
addEventListener('pagehide', () => MG.quit());
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') pause(state === 'playing');
  else if (e.code === 'KeyM') sfx.toggleMute();
});
MG.hideWhenHosted('#btn-retry');
show('title');

if (import.meta.env.DEV) {
  window.__rescue = {
    get sim() { return sim; }, get state() { return state; }, get goal() { return goal; }, renderer, camera,
    /** 案内どおりに自動で n 秒進める（描画は1コマごとに行わない） */
    play(sec) {
      const read = stick.read;
      stick.read = () => {
        const g = nextGoal(sim);
        const d = Math.hypot(g.x - sim.p.x, g.z - sim.p.z);
        return d < (g.why === 'boss' ? 3 : g.why === 'hunt' ? 1.2 : 0.3) ? { x: 0, z: 0 } : { x: (g.x - sim.p.x) / d, z: (g.z - sim.p.z) / d };
      };
      for (let i = 0; i < sec * 60 && state === 'playing'; i++) tick(1 / 60);
      stick.read = read;
      renderer.render(scene, camera);
      return { time: sim.time, coins: sim.coins, earned: sim.earned, lv: { ...sim.lv }, goal: goal?.why };
    },
  };
}
