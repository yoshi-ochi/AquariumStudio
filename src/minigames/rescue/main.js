import * as THREE from 'three';
import '@fontsource/m-plus-rounded-1c/800.css';
import './style.css';
import * as MG from '../bridge.js';
import { mgDay } from '../minigameData.js';
import { t, fmt } from '../../i18n/i18n.js';
import * as D from './data.js';
import { RescueSim } from './sim.js';
import { nextGoal } from './guide.js';
import { createWorld } from './world.js';
import { View } from './view.js';
import { Effects, Floaters } from './fx.js';
import { goalText } from './labels.js';
import { createStick } from './stick.js';
import { RescueSfx } from './sfx.js';

const $ = (id) => document.getElementById(id);
const BEST = 'mg-rescue-best';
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

/** 潜水士を追う。縦長の画面では引いて、左右が見えるようにする */
function follow(dt) {
  const p = sim.p;
  const far = camera.aspect < 0.8 ? 30 : camera.aspect < 1.2 ? 25 : 20;
  const k = 1 - Math.exp(-dt * 6);
  look.x += (p.x * 0.8 - look.x) * k;
  look.z += (p.z - 0.8 - look.z) * k;
  camera.position.copy(eye.set(look.x, far * 0.84, look.z + far * 0.54));
  camera.lookAt(look);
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
  world.reset();
  stick.reset();
  think = 0;
  lastTick = 0;
  look.set(sim.p.x, 0, sim.p.z);
  show('playing');
}
function pause(on) {
  if (on && state === 'playing') { stick.reset(); show('paused'); }
  else if (!on && state === 'paused') { sfx.init(); show('playing'); }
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
  $('r-boss').textContent = s.boss ? '✓' : '—';
  show('result');
  MG.finish(sim.score, { ...s, lv: sim.lv });
}

/** 起きたことを、音・飛ぶ物・文字にする */
function react(e) {
  sfx.play(e.type, e);
  switch (e.type) {
    case 'cut': floats.add(`+${e.pts}`, e.x, e.z, 'pt'); break;
    case 'pick': fx.send(e.item, { x: e.x, y: 0.6, z: e.z }); break;
    case 'give': fx.send(e.item, { x: sim.p.x, y: 1.4, z: sim.p.z }, { x: e.x - 1, y: 1.5, z: e.z }); break;
    case 'treat': fx.send('kit', { x: e.fx, y: 1.4, z: e.fz }, { x: e.x, y: 0.5, z: e.z }); break;
    case 'coin': if (!e.auto) for (let i = 0; i < 2; i++) fx.send('coin', { x: e.x + Math.random() - 0.5, y: 0.6, z: e.z }, null, i * 0.04); break;
    case 'pay': fx.send('coin', { x: sim.p.x, y: 1.2, z: sim.p.z }, { x: e.x, y: 0.1, z: e.z + 0.4 }); break;
    case 'up':
      view.pads.find((p) => p.u.id === e.id).pop = 1;
      floats.add(e.id === 'gate' ? t('沖の海域が開いた！') : `${D.UPGRADES.find((u) => u.id === e.id).name} Lv ${e.lv + 1}`, e.x, e.z, 'big', 2.4);
      think = 0;
      break;
    case 'freed': floats.add(t('{0}を助けた！', [D.ANIMALS[e.kind].name]), e.x, e.z, 'big'); think = 0; break;
    case 'release':
      view.release(e);
      fx.visit(4);
      floats.add(`${t('海へ帰った！')} +${e.pts}`, e.x, e.z, 'big', 2.6);
      break;
    case 'boss': fx.visit(10); floats.add(`${t('巨大漁網をほどいた！')} +${fmt(e.pts)}`, sim.p.x, sim.p.z, 'big', 3); break;
    case 'sting': floats.add(t('しびれた！'), e.x, e.z, 'bad'); break;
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
  text('score', fmt(sim.score));
  text('coins', fmt(sim.coins));
  text('load', `${sim.stack.length}/${sim.cap}`);
  if (goal) text('goal', goalText(goal));
  const near = sim.lv.gate && sim.boss.alive && sim.p.z < -27;
  $('boss').classList.toggle('hidden', !near);
  if (near) $('boss-bar').style.width = `${(sim.boss.hp / sim.boss.max) * 100}%`;
}

function tick(dt) {
  T += dt;
  if (state === 'playing') {
    sim.step(dt, stick.read());
    if ((think -= dt) <= 0) { goal = nextGoal(sim); think = 0.3; }
    for (const e of sim.events.splice(0)) react(e);
    hud();
  }
  world.tick(dt, sim.lv.gate);
  view.tick(sim, dt, T, state === 'playing' ? goal : null);
  fx.tick(sim, dt);
  floats.tick(dt);
  follow(dt);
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
        const stop = g.why === 'boss' ? 4.2 : g.why === 'cut' || g.why === 'free' ? 1.4 : 0.4;
        const read = stick.read;
        stick.read = () => (d < stop ? { x: 0, z: 0 } : { x: dx / d, z: dz / d });
        tick(1 / 60);
        stick.read = read;
      }
      renderer.render(scene, camera);
      return { time: sim.time, score: sim.score, coins: sim.coins, lv: { ...sim.lv }, goal: goal?.why };
    },
  };
}
