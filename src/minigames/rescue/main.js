import * as THREE from 'three';
import '@fontsource/m-plus-rounded-1c/800.css';
import './style.css';
import * as MG from '../bridge.js';
import { mgDay } from '../minigameData.js';
import { t, fmt } from '../../i18n/i18n.js';
import * as D from './data.js';
import { RescueSim } from './sim.js';
import { bestX } from './guide.js';
import { createWorld } from './world.js';
import { View } from './view.js';
import { Effects, Floaters } from './fx.js';
import { short } from './labels.js';
import { createDrag } from './drag.js';
import { RescueSfx } from './sfx.js';

const $ = (id) => document.getElementById(id);
const BEST = 'mg-rescue-best3'; // 作り直して点の大きさが変わったので、前の試作の記録は使わない
const isTouch = matchMedia('(pointer: coarse)').matches;

const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 1, 170);
const world = createWorld(scene);
const view = new View(scene);
const fx = new Effects(scene);
const floats = new Floaters($('floats'), camera);
const drag = createDrag($('zone'), () => (D.EDGE * 3.6) / Math.min(innerWidth, 520));
const sfx = new RescueSfx();

let sim = new RescueSim(1);
let state = 'title'; // title | playing | paused | result
let T = 0;
let lastTick = 0;
let shake = 0;
let freeze = 0; // 大物を倒した瞬間、ほんの少し止める
let kick = 0; // 加速のときに広がる画角
let learn = 0; // 案内の段階：0 動かす → 1 青に当たる → 2 赤をよける → 3 終わり
let ratio = Math.min(devicePixelRatio, isTouch ? 1.5 : 2);
const eye = new THREE.Vector3();
const look = new THREE.Vector3();

function resize() {
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

/** 船の後ろ上から、進む先を見る。加速すると画角が広がる */
let camX = 0;
function follow(dt) {
  const tall = camera.aspect < 0.9;
  camX += (sim.x * 0.62 - camX) * (1 - Math.exp(-dt * 9));
  shake = Math.max(0, shake - dt * 2.6);
  const s = shake * shake * 0.6;
  camera.position.copy(eye.set(camX + Math.sin(T * 71) * s, (tall ? 11.5 : 11) + Math.sin(T * 83) * s, tall ? 13 : 9.5));
  camera.lookAt(look.set(camX, 0, tall ? -9 : -11));
  view.tagSize = tall ? 3.5 : 2.4;
  kick += ((sim.dash > 0 ? 9 : 0) - kick) * (1 - Math.exp(-dt * 7));
  camera.fov = (tall ? 62 : 48) + kick;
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
  drag.reset();
  learn = 0;
  moved = 0;
  $('banner').className = '';
  camX = 0;
  lastTick = 0;
  show('playing');
}
function pause(on) {
  if (on && state === 'playing') { drag.reset(); sfx.hold(true); show('paused'); }
  else if (!on && state === 'paused') { sfx.hold(false); show('playing'); }
}
function finish() {
  sfx.end();
  const s = sim.stats;
  let best = 0;
  try { best = Number(localStorage.getItem(BEST)) || 0; } catch { /* 保存できない環境 */ }
  const score = Math.floor(sim.power);
  const isBest = score > best;
  try { if (isBest) localStorage.setItem(BEST, score); } catch { /* 同上 */ }
  $('r-score').textContent = fmt(score);
  $('r-best').textContent = isBest ? t('自己ベスト更新！') : t('自己ベスト {0}', [fmt(best)]);
  $('r-level').textContent = `Lv ${sim.level + 1}`;
  $('r-freed').textContent = fmt(s.freed);
  $('r-boss').textContent = `${s.boss} / ${D.AREAS.length}`;
  show('result');
  MG.finish(score, { ...s, level: sim.level });
}

const BITS = { foe: ['#ff8a7a', '#8b93a8', '#ffd0c0'], bit: ['#5fd6a0', '#dff3ff', '#ff6b3d'], gate: ['#7fd0ff', '#ffffff', '#ffe05c'], pet: ['#ff8fb8', '#ffffff', '#7fe9ff'], bad: ['#ee3b34', '#ffb0a8', '#5a2030'] };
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

/** 起きたことを、音・かけら・文字にする */
function react(e) {
  sfx.play(e.type, e, sim.combo);
  switch (e.type) {
    case 'hit': {
      const bit = e.kind === 'bit';
      if (!e.good) {
        view.hurt = 1;
        shake = 1;
        fx.burst(e.x, 0.6, e.z, 22, BITS.bad, 8);
        floats.add(`−${short(-e.diff)}`, sim.x, 0, 'bad');
        buzz(50);
        break;
      }
      fx.burst(e.x, 0.6, e.z, bit ? 5 : 24, BITS[e.kind], bit ? 4 : 9);
      view.pop = Math.max(view.pop, bit ? 0.25 : 0.7);
      if (bit) break;
      floats.add(e.mul ? `×${e.mul}` : `+${short(e.diff)}`, sim.x, 0, e.kind === 'pet' ? 'love' : 'good');
      fx.ring(sim.x, 0, e.kind === 'foe' ? 3.6 : 6, e.kind === 'pet' ? '#ff8fb8' : '#ffffff');
      if (e.kind === 'pet') view.join({ id: e.id });
      if (e.kind === 'foe') { shake = Math.max(shake, 0.55); freeze = 0.035; }
      buzz(12);
      if (learn === 1) learn = 2;
      break;
    }
    case 'level':
      view.pop = 1;
      banner(t('レベルアップ！'), 'rush');
      fx.burst(sim.x, 1, 0, 40, BITS.gate, 10);
      fx.ring(sim.x, 0, 8, '#ffe05c');
      buzz(25);
      break;
    case 'boss':
      fx.burst(0, 1, e.z, 90, e.good ? [...BITS.gate, ...BITS.bit] : BITS.bad, 15);
      fx.ring(0, e.z, 12, '#ffffff');
      floats.add(`${e.good ? '+' : '−'}${short(Math.abs(e.diff))}`, sim.x, 0, e.good ? 'good' : 'bad');
      if (!e.good) view.hurt = 1;
      shake = 1.4;
      freeze = 0.12;
      buzz(60);
      break;
    case 'sail': banner(D.AREAS[e.area].name); world.setArea(e.area); break;
    case 'end': finish(); break;
    default:
  }
}

/** はじめの数秒だけ、そのときすることを1つずつ大きく出す */
let moved = 0;
function teach() {
  const next = sim.things.find((o) => !o.gone && o.type === 'foe' && o.z < 0);
  if (learn === 0 && (moved += Math.abs(sim.vx) / 60) > 1.6) learn = 1;
  if (learn < 2 && sim.stats.foes > 0) learn = 2;
  if (learn === 2 && (!next || sim.good(next))) learn = 3;
  if (D.TIME - sim.time > 9) learn = 3;
  text('hint', [t('指で左右に動かそう'), t('青は当たる！'), t('赤はよける！'), ''][learn]);
  $('teach').className = ['move', 'blue', 'red', 'hidden'][learn];
}

const shown = {};
/** 変わったときだけ書き直す */
const text = (id, v) => { if (shown[id] !== v) $(id).textContent = shown[id] = v; };
function hud() {
  const sec = Math.ceil(sim.time);
  text('time', `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
  $('time').classList.toggle('hurry', sec <= 10);
  if (sec <= 10 && sec !== lastTick && sec > 0) { lastTick = sec; sfx.tick(); }
  text('lv', `Lv ${sim.level + 1}`);
  const lo = D.LEVELS[sim.level];
  const hi = D.LEVELS[sim.level + 1];
  // 桁で伸びるので、対数で見せる
  const k = hi ? Math.log(Math.max(1, sim.power) / Math.max(5, lo)) / Math.log(hi / Math.max(5, lo)) : 1;
  $('lv-bar').style.transform = `scaleX(${Math.max(0, Math.min(1, k))})`;
  $('rush').classList.toggle('on', sim.dash > 0);
  teach();
}

function tick(real) {
  // 当てた瞬間だけ、進みをゆるめる
  freeze = Math.max(0, freeze - real);
  const dt = freeze > 0 ? real * 0.15 : real;
  T += dt;
  if (state === 'playing') {
    sim.step(dt, drag.read());
    for (const e of sim.events.splice(0)) react(e);
    hud();
    sfx.music(sim.dash > 0, sim.area);
  }
  world.tick(dt, sim.travel);
  view.tick(sim, dt, T);
  fx.tick(sim, dt);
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
    get sim() { return sim; }, get state() { return state; }, renderer, camera,
    /** 自動で n 秒進める（描画は1コマごとに行わない） */
    play(sec) {
      const read = drag.read;
      drag.read = () => { const d = bestX(sim) - sim.want; return { dx: Math.sign(d) * Math.min(Math.abs(d), 0.23) }; };
      for (let i = 0; i < sec * 60 && state === 'playing'; i++) tick(1 / 60);
      drag.read = read;
      renderer.render(scene, camera);
      return { time: sim.time, power: Math.floor(sim.power), level: sim.level, area: sim.area, x: sim.x };
    },
  };
}
