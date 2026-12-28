import { World } from './game/world.js';
import { Bot } from './game/bot.js';
import { Rng } from './core/rng.js';
import { HEROES, PERM_MAX, permCost } from './data/heroes.js';
import { Renderer } from './view/renderer.js';
import { feedback } from './view/feedback.js';
import { Sound } from './platform/sound.js';
import { Haptics } from './platform/haptics.js';
import { Store } from './platform/store.js';
import { Stick } from './platform/stick.js';
import * as S from './ui/screens.js';
import { t } from './i18n/i18n.js';

/** 画面の流れ：home → play ⇄ choose / pause → result。進めるのは play のときだけ */
const $ = (s) => document.querySelector(s), ui = $('#ui'), STEP = 1 / 60;
const store = new Store(), sound = new Sound(), haptics = new Haptics(), view = new Renderer($('#sea'));
const stick = new Stick($('#sea'), (e) => view.at(e));
let mode = 'boot', world = new World(), layer = null, acc = 0, last = 0, outro = 0, saveAt = 0;
const react = feedback({ fx: view.fx, sound, haptics, world: () => world });
const on = (type, a, b) => react[type]?.(a, b);

function show(next, html = '') {
  mode = next; layer = null; ui.innerHTML = html;
  stick.release(); stick.enabled = next === 'play'; $('#pause').hidden = next !== 'play';
}
/** いまの画面の上に、設定などを重ねる */
function cover(html) { layer = ui.innerHTML; ui.innerHTML = html; }
function applySet() { const s = store.d.set; sound.on.bgm = s.bgm; sound.on.se = s.se; haptics.on = s.vib; }

function goHome() { world = new World({ hero: store.d.hero, viewH: view.H }); view.fx.reset(); sound.bgm('deep'); show('home', S.home(store.d)); }
function dive(saved) {
  world = (saved && World.restore(saved, { viewH: view.H, on })) || new World({ hero: store.d.hero, perm: store.d.perm, viewH: view.H, on });
  view.fx.reset(); store.d.run = null; store.save(); acc = 0; outro = 0; saveAt = world.T + 5;
  sound.bgm('battle'); show('play');
  if (world.offers) openChoose(); else if (!saved) react.start();
}
function openChoose() { show('choose', S.choose(world)); chooseAt = performance.now(); }
let chooseAt = 0;
/** 途中の状態を残す（アプリが閉じられても続きから遊べる） */
function keep() { if (!world.ended && (mode === 'play' || mode === 'choose' || mode === 'pause')) { store.d.run = world.snapshot(); store.save(); } }
function pause() { if (mode !== 'play' || world.ended) return; keep(); show('pause', S.pause(world)); }
function finish() {
  const r = world.ended, d = store.d, fresh = r.score > d.best;
  d.coin += r.coins; d.runs++; d.kills += r.kills; if (r.won) d.wins++;
  d.deep = Math.max(d.deep, Math.round(r.deepest));
  if (fresh) d.best = r.score;
  d.run = null; store.save(); sound.bgm('deep');
  show('result', S.result(r, world, d, fresh));
}

const ACT = {
  dive: () => dive(), resume: () => dive(store.d.run), home: goHome, pause,
  back: () => { acc = 0; show('play'); },
  quit: () => { keep(); goHome(); },
  giveup: () => cover(S.ask(t('ここで終わって、コインを受け取る？'), t('終わる'), 'end')),
  end: () => { show('play'); world.finish(false); },
  take: (k) => { if (performance.now() - chooseAt < 250) return; world.choose(Number(k)); acc = 0; show('play'); },
  settings: () => cover(S.settings(store.d)),
  close: () => { ui.innerHTML = layer ?? ''; layer = null; },
  set: (k, el) => { const s = store.d.set; s[k] = !s[k]; el.setAttribute('aria-checked', s[k]); applySet(); store.save(); if (k === 'vib') haptics.medium(); },
  hero: (k) => {
    const d = store.d;
    if (!d.own[k]) { if (d.coin < HEROES[k].cost) return sound.play('no'); d.coin -= HEROES[k].cost; d.own[k] = 1; sound.play('up'); haptics.success(); }
    d.hero = k; store.save(); goHome();
  },
  perm: (k) => {
    const d = store.d, c = permCost(d.perm[k]);
    if (d.perm[k] >= PERM_MAX || d.coin < c) return sound.play('no');
    d.coin -= c; d.perm[k]++; store.save(); sound.play('coin'); haptics.light(); goHome();
  },
};
$('#app').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  sound.resume(); if (!['hero', 'perm', 'take'].includes(b.dataset.act)) sound.play('ui');
  ACT[b.dataset.act](b.dataset.k, b);
});
$('#sea').addEventListener('pointerdown', () => sound.resume());

function tick(dt) {
  if (mode !== 'play') return;
  if (world.ended) { outro += dt; if (outro > 1.4) finish(); return; }
  acc = Math.min(acc + dt, 0.1);
  while (acc >= STEP && !world.offers && !world.ended) { world.step(STEP, stick.value); acc -= STEP; }
  if (world.offers) { keep(); openChoose(); } else if (world.T > saveAt) { saveAt = world.T + 5; keep(); }
}
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  tick(dt); sound.tick();
  view.draw(world, mode === 'pause' ? 0 : dt, { stick: stick.p, hint: mode === 'play' && !stick.used && !world.ended, bare: mode === 'home' });
}
const resize = () => { view.resize(); world.viewH = view.H; };
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { last = performance.now(); acc = 0; if (document.hidden) { if (mode === 'choose') keep(); pause(); sound.suspend(); } else sound.resume(); });
addEventListener('pagehide', keep);

await Promise.all([store.load(), view.sprites.load()]);
applySet(); resize(); goHome(); requestAnimationFrame((n) => { last = n; frame(n); });

/** 確認用（dev/ の道具と、?perf の計測が使う） */
globalThis.__ds = {
  get mode() { return mode; }, get world() { return world; }, view, store, stick, dive,
  /** 自動プレイで sec 秒の所まで早送りする */
  auto(sec, skill = 0.7, seed = 7) { const b = new Bot(skill, new Rng(seed)); while (world.T < sec && !world.ended) { if (world.offers) world.choose(b.pick(world)); else world.step(STEP, b.steer(world, STEP)); } return { T: world.T, lv: world.lv, foes: world.foes.length, ended: world.ended }; },
};
