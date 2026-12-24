import * as THREE from 'three';
import '@fontsource/m-plus-rounded-1c/800.css';
import './style.css';
import * as MG from '../bridge.js';
import { mgDay } from '../minigameData.js';
import { t, fmt } from '../../i18n/i18n.js';
import * as D from './data.js';
import { RescueSim } from './sim.js';
import { nextGoal } from './guide.js';
import { createWorld, SEA_Y } from './world.js';
import { View } from './view.js';
import { Effects, Floaters } from './fx.js';
import { goalText, short } from './labels.js';
import { createStick } from './stick.js';
import { RescueSfx } from './sfx.js';

const $ = (id) => document.getElementById(id);
const BEST = 'mg-rescue-best2'; // 作り直して点の大きさが変わったので、前の試作の記録は使わない
const isTouch = matchMedia('(pointer: coarse)').matches;

const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 1, 120);
const world = createWorld(scene);
const view = new View(scene);
const fx = new Effects(scene);
const floats = new Floaters($('floats'), camera);
const stick = createStick($('zone'), $('stick'));
const sfx = new RescueSfx();

let sim = new RescueSim(1);
let state = 'title'; // title | playing | paused | result
let goal = null;
let think = 0;
let T = 0;
let lastTick = 0;
let shake = 0;
let freeze = 0; // 大物を倒した瞬間、ほんの少し止める
let fov = 42;
let ratio = Math.min(devicePixelRatio, isTouch ? 1.5 : 2);
const eye = new THREE.Vector3();
const look = new THREE.Vector3(0, 0, 1);

function resize() {
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

/** 潜水士を追う。進む先を広く見せ、速いほど画角を広げて勢いを出す */
function follow(dt) {
  const p = sim.p;
  const far = camera.aspect < 0.8 ? 29 : camera.aspect < 1.2 ? 25 : 21;
  const k = 1 - Math.exp(-dt * 7);
  const sail = sim.cruise > 0 ? 1 : 0;
  look.x += (p.x * 0.72 + p.vx * 0.12 - look.x) * k;
  look.z += (p.z - (sim.aboard ? 0.5 : 4) + p.vz * 0.26 - sail * 4 - look.z) * k;
  camera.position.copy(eye.set(look.x, far * 0.82, look.z + far * 0.57));
  camera.lookAt(look);
  shake = Math.max(0, shake - dt * 2.4);
  const s = shake * shake * 0.7 + sail * 0.05;
  camera.position.x += Math.sin(T * 71) * s;
  camera.position.y += Math.sin(T * 83) * s;
  const want = 41 + Math.min(1, Math.hypot(p.vx, p.vz) / 16) * 5 + (sim.rush > 0 ? 5 : 0) + sail * 9;
  fov += (want - fov) * (1 - Math.exp(-dt * 5));
  camera.fov = fov;
  camera.updateProjectionMatrix();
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
  sim = new RescueSim(seedOfDay());
  view.reset();
  fx.reset();
  floats.clear();
  world.setArea(0);
  shake = freeze = 0;
  banner(D.areaOf(0).name);
  stick.reset();
  think = 0;
  lastTick = 0;
  look.set(sim.p.x, 0, sim.p.z);
  show('playing');
}
function pause(on) {
  if (on && state === 'playing') { stick.reset(); sfx.hold(true); show('paused'); }
  else if (!on && state === 'paused') { sfx.hold(false); show('playing'); }
}
function finish() {
  sfx.end();
  const s = sim.stats;
  let best = 0;
  try { best = Number(localStorage.getItem(BEST)) || 0; } catch { /* 保存できない環境 */ }
  const isBest = sim.score > best;
  try { if (isBest) localStorage.setItem(BEST, sim.score); } catch { /* 同上 */ }
  $('r-score').textContent = fmt(sim.score);
  $('r-best').textContent = isBest ? t('自己ベスト更新！') : t('自己ベスト {0}', [fmt(best)]);
  $('r-freed').textContent = fmt(s.freed);
  $('r-stars').textContent = fmt(s.stars);
  $('r-trash').textContent = fmt(s.trash);
  $('r-areas').textContent = fmt(s.areas);
  $('r-combo').textContent = fmt(s.combo);
  show('result');
  MG.finish(sim.score, { ...s, lv: sim.lv });
}

const BITS = { star: ['#ff8a7a', '#8b93a8', '#ffd0c0'], trash: ['#5fd6a0', '#dff3ff', '#ff6b3d'], coin: ['#ffe05c', '#fff6c4', '#ffb52e'], love: ['#ff8fb8', '#ffffff', '#7fe9ff'] };
const buzz = (ms) => { try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms); } catch { /* 振動できない端末 */ } };
/** 大きな文字を、画面の中央に一瞬出す */
function banner(text, cls = '') {
  const el = $('banner');
  el.textContent = text;
  // 長い訳でも1行に収まる大きさにする
  const wide = [...text].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 1 : 0.62), 0);
  el.style.fontSize = `${Math.min(cls ? 50 : 38, (innerWidth * 0.86) / wide)}px`;
  el.className = '';
  void el.offsetWidth; // 同じ動きをもう一度始める
  el.className = `on ${cls}`;
}

/** 起きたことを、音・飛ぶ物・かけら・文字にする */
function react(e) {
  sfx.play(e.type, e, sim.combo);
  const p = sim.p;
  switch (e.type) {
    case 'cut': {
      const big = e.kind === 'big';
      fx.burst(e.x, SEA_Y + 0.4, e.z, big ? 34 : e.mine ? 7 : 3, BITS[e.kind === 'trash' ? 'trash' : 'star'], big ? 10 : 6);
      if (!e.mine) break;
      if (big) { shake = Math.max(shake, 0.8); freeze = 0.05; fx.ring(e.x, SEA_Y + 0.3, e.z, 5, '#ffffff'); buzz(18); floats.add(`+${short(e.pts)}`, e.x, e.z, 'big'); }
      else shake = Math.max(shake, 0.2);
      break;
    }
    case 'pick': for (let i = 0; i < Math.min(5, e.n); i++) fx.send('mat', { x: e.x, y: SEA_Y + 0.4, z: e.z }, null, i * 0.03); break;
    case 'send': fx.send('mat', { x: e.x, y: SEA_Y + 0.4, z: e.z }, { x: D.BENCH.x, y: 1.6, z: D.BENCH.z }); break;
    case 'give': for (let i = 0; i < Math.min(3, e.n); i++) fx.send('mat', { x: p.x, y: 1.8, z: p.z }, { x: D.BENCH.x, y: 1.7, z: D.BENCH.z }, i * 0.02); break;
    case 'make': fx.send('coin', { x: D.BENCH.x + 0.7, y: 1.4, z: D.BENCH.z }, { x: D.PILE.x + Math.random() * 2 - 1, y: 0.4, z: D.PILE.z }); break;
    case 'coin': fx.send('coin', { x: D.PILE.x + Math.random() * 2 - 1, y: 0.6, z: D.PILE.z }); break;
    case 'pay': fx.send('coin', { x: p.x, y: 1.2, z: p.z }, { x: e.x + Math.random() - 0.5, y: 0.1, z: e.z + 0.4 }); break;
    case 'up': {
      const u = D.UPGRADES.find((q) => q.id === e.id);
      view.pads.find((q) => q.u.id === e.id).pop = 1;
      view.pop = 1;
      fx.burst(e.x, 0.4, e.z, 22, BITS.coin, 7);
      fx.ring(e.x, 0.15, e.z, 4.5, '#ffe05c');
      floats.add(`${u.name} Lv ${e.lv + 1}`, p.x, p.z, 'big', 2.8);
      buzz(12);
      think = 0;
      break;
    }
    case 'freed':
      fx.burst(e.x, 0.2, e.z, 18, BITS.love, 7);
      fx.ring(e.x, SEA_Y + 0.4, e.z, 3.6, '#ff8fb8');
      floats.add(t('救出！'), e.x, e.z, 'love');
      think = 0;
      break;
    case 'release':
      view.release(e);
      fx.burst(e.x, 0.7, e.z, 12, BITS.love, 5);
      floats.add(`+${short(e.pts)}`, e.x, e.z, 'big', 2);
      break;
    case 'rush': banner(t('ラッシュ！'), 'rush'); shake = 0.7; fx.ring(e.x, SEA_Y + 0.4, e.z, 9, '#ffd23f'); buzz(30); break;
    case 'boss':
      banner(t('巨大漁網をほどいた！'), 'rush');
      fx.burst(e.x, 0.5, e.z, 90, [...BITS.trash, ...BITS.coin], 15);
      fx.ring(e.x, SEA_Y + 0.4, e.z, 11, '#ffffff');
      shake = 1.3;
      freeze = 0.14;
      buzz(60);
      break;
    case 'sail': banner(t('{0}へ、前進！', [D.areaOf(e.area).name])); world.setArea(e.area); shake = Math.max(shake, 0.6); think = 0; break;
    case 'end': finish(); break;
    default:
  }
}

const shown = {};
/** 変わったときだけ書き直す */
const text = (id, v) => { if (shown[id] !== v) $(id).textContent = shown[id] = v; };
function hud() {
  const sec = Math.ceil(sim.time);
  text('time', `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
  $('time').classList.toggle('hurry', sec <= 10);
  if (sec <= 10 && sec !== lastTick && sec > 0) { lastTick = sec; sfx.tick(); }
  text('score', short(sim.score));
  text('coins', short(sim.coins));
  text('load', `${sim.bag}/${sim.cap}`);
  $('load-chip').classList.toggle('full', sim.full);
  const hint = goal && (goal.why !== 'cut' || D.TIME - sim.time < 14) ? goalText(goal) : '';
  text('goal', hint);
  $('goal').classList.toggle('hidden', !hint);
  text('area', D.areaOf(sim.area).name);
  const k = sim.cruise > 0 ? 1 : sim.boss ? sim.boss.hp / sim.boss.max : Math.min(1, sim.go / sim.need);
  $('go-bar').style.transform = `scaleX(${Math.max(0, k)})`;
  $('go').classList.toggle('boss', Boolean(sim.boss));
  const c = $('combo');
  c.classList.toggle('on', sim.combo >= 5);
  if (sim.combo >= 5 && shown.combo !== sim.combo) {
    text('combo-n', String(sim.combo));
    c.style.transform = `scale(${1.25 + Math.min(0.35, sim.combo / 300)})`;
    shown.combo = sim.combo;
  } else c.style.transform = 'scale(1)';
  $('combo-bar').style.transform = `scaleX(${sim.rush > 0 ? sim.rush / D.RUSH.sec : (sim.combo % D.RUSH.need) / D.RUSH.need})`;
  $('rush').classList.toggle('on', sim.rush > 0 || sim.cruise > 0);
  c.classList.toggle('hot', sim.rush > 0);
}

function tick(real) {
  // 大物を倒した瞬間だけ、進みをゆるめる
  freeze = Math.max(0, freeze - real);
  const dt = freeze > 0 ? real * 0.12 : real;
  T += dt;
  if (state === 'playing') {
    sim.step(dt, stick.read());
    if ((think -= dt) <= 0) { goal = nextGoal(sim); think = 0.15; }
    for (const e of sim.events.splice(0)) react(e);
    hud();
    sfx.music(sim.rush > 0 || sim.cruise > 0, sim.area);
  }
  world.tick(dt, sim.travel, sim.cruise > 0 ? 1 : 0);
  view.tick(sim, dt, T, state === 'playing' ? goal : null);
  fx.tick(sim, dt, view.y);
  floats.tick(dt);
  follow(real);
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
    get sim() { return sim; }, get state() { return state; }, get goal() { return goal; }, renderer, camera, start,
    /** 案内のとおりに自動で n 秒進める（描画は1コマごとに行わない） */
    play(sec) {
      for (let i = 0; i < sec * 60 && state === 'playing'; i++) {
        const g = goal ?? { x: 0, z: 0 };
        const dx = g.x - sim.p.x;
        const dz = g.z - sim.p.z;
        const d = Math.hypot(dx, dz);
        const stop = g.why === 'boss' ? 3.5 : 0.2;
        const read = stick.read;
        stick.read = () => (d < stop ? { x: 0, z: 0 } : { x: dx / d, z: dz / d });
        tick(1 / 60);
        stick.read = read;
      }
      renderer.render(scene, camera);
      return { time: sim.time, score: sim.score, coins: sim.coins, area: sim.area, lv: { ...sim.lv }, goal: goal?.why };
    },
  };
}
