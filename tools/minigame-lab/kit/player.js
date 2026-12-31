import { Stage } from './stage.js';
import { makeEnv, preload, sound, store, clearCaches } from './env.js';
import { VERDICTS, getVerdict, setVerdict } from './verdict.js';

/** 1本を全画面で遊ぶ枠：説明 → プレイ → 結果。判定もここで付けられる */
const $ = (s) => document.querySelector(s);
const root = $('#play'), cv = $('#cv'), c = cv.getContext('2d');
let game = null, def = null, stage = null, raf = 0, last = 0, acc = 0, mode = 'off', view = { k: 1, W: 390, H: 760 };

function fit() {
  const box = $('#screen').getBoundingClientRect();
  if (!box.width) return;
  const H = Math.max(620, Math.min(844, 390 * box.height / box.width)), k = Math.min(box.width / 390, box.height / (stage?.H ?? H)), d = Math.min(2.5, devicePixelRatio || 1);
  view = { k, H, d };
  cv.style.width = `${390 * k}px`; cv.style.height = `${(stage?.H ?? H) * k}px`;
  cv.width = Math.round(390 * k * d); cv.height = Math.round((stage?.H ?? H) * k * d);
}
function paint() { c.setTransform(view.k * view.d, 0, 0, view.k * view.d, 0, 0); stage.draw(c); }
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (mode === 'title') { stage.t += dt * 0.6; paint(); return; }
  if (mode !== 'run') return;
  acc += dt;
  for (let i = 0; acc >= 1 / 60 && i < 6; i++) { stage.step(1 / 60); acc -= 1 / 60; }
  if (acc > 0.1) acc = 0;
  sound.tick(); paint();
  if (stage.done) result();
}
function newStage(seed) { stage = new Stage(def, makeEnv(view.H, seed)); fit(); }

export async function open(g) {
  game = g; mode = 'loading';
  root.hidden = false; document.body.classList.add('playing');
  $('#p-name').textContent = g.name;
  for (const p of ['#title', '#result']) $(p).hidden = true;
  $('#wait').hidden = false;
  try { def = (await g.load()).default; await Promise.race([preload(def.sprites), new Promise((r) => setTimeout(r, 6000))]); } catch (e) { $('#wait').textContent = `読み込めませんでした（${e.message}）`; throw e; }
  if (game !== g) return;
  $('#wait').hidden = true;
  stage = null; fit(); newStage(); title();
  cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame);
}
function title() {
  mode = 'title'; $('#result').hidden = true; $('#title').hidden = false;
  $('#t-name').textContent = def.name; $('#t-line').textContent = game.line;
  $('#t-how').innerHTML = def.how.map((h) => `<li>${h}</li>`).join('');
  const best = store.get(`best:${def.id}`, 0);
  $('#t-best').textContent = best ? `自己ベスト ${best.toLocaleString('ja-JP')}${def.unit ?? '点'}` : def.time ? `1回 ${def.time}秒` : game.kind === 'solo' ? '進み具合はこの端末に残ります' : '時間制限なし';
}
export function start(seed) {
  sound.resume(); sound.bgm(def.bgm ?? 'calm');
  if (mode !== 'title' || seed !== undefined || stage.t > 0) newStage(seed);
  $('#title').hidden = true; $('#result').hidden = true; acc = 0; last = performance.now(); mode = 'run';
}
function result() {
  mode = 'result';
  const score = Math.round(stage.score), key = `best:${def.id}`, old = store.get(key, 0), fresh = score > old;
  if (fresh) store.set(key, score);
  sound.bgm(null);
  $('#r-head').textContent = stage.info.head ?? ['おつかれさま', 'いい調子！', 'お見事！', '館長級！'][stage.stars] ?? 'おつかれさま';
  $('#r-score').innerHTML = `${score.toLocaleString('ja-JP')}<small>${def.unit ?? '点'}</small>`;
  $('#r-stars').innerHTML = (def.stars ?? []).map((v, i) => `<span class="${i < stage.stars ? 'on' : ''}">★<i>${v.toLocaleString('ja-JP')}</i></span>`).join('');
  $('#r-best').textContent = fresh ? '自己ベスト更新！' : `自己ベスト ${old.toLocaleString('ja-JP')}${def.unit ?? '点'}`;
  $('#r-note').textContent = stage.info.note ?? '';
  verdictRow($('#r-verdict'), game.id);
  $('#result').hidden = false;
}
export function verdictRow(el, id) {
  const now = getVerdict(id).v;
  el.innerHTML = VERDICTS.map((v) => `<button type="button" data-v="${v.key}" aria-pressed="${now === v.key}">${v.label}</button>`).join('');
  el.onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; setVerdict(id, { v: getVerdict(id).v === b.dataset.v ? '' : b.dataset.v }); verdictRow(el, id); };
}
export function close() {
  cancelAnimationFrame(raf); mode = 'off'; game = null; stage = null; sound.bgm(null); clearCaches();
  root.hidden = true; document.body.classList.remove('playing');
}

// ---- 入力
const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / view.k, (e.clientY - r.top) / view.k]; };
let pid = null;
cv.addEventListener('pointerdown', (e) => { if (mode !== 'run' || pid !== null) return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch { /* 合成のイベント */ } sound.resume(); stage.pointer('down', ...at(e)); e.preventDefault(); });
cv.addEventListener('pointermove', (e) => { if (e.pointerId === pid && mode === 'run') for (const v of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) stage.pointer('move', ...at(v)); });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, (e) => { if (e.pointerId !== pid) return; pid = null; if (stage && mode === 'run') stage.pointer('up', ...at(e)); });
for (const t of ['touchmove', 'gesturestart', 'contextmenu']) cv.addEventListener(t, (e) => e.preventDefault(), { passive: false });
addEventListener('resize', () => { if (mode !== 'off') { fit(); if (stage) paint(); } });
document.addEventListener('visibilitychange', () => { last = performance.now(); acc = 0; if (document.hidden) sound.ctx?.suspend(); else if (mode === 'run') sound.resume(); });
$('#t-start').onclick = () => start();
$('#r-again').onclick = () => { sound.play('ui'); start(); };
$('#p-sound').onclick = () => { sound.mute(!sound.muted); store.set('mute', sound.muted); label(); };
const label = () => { $('#p-sound').textContent = sound.muted ? '音なし' : '音あり'; };
sound.mute(store.get('mute', false)); label();

/** 早送りの間の空描き（ボタンの登録だけ行う） */
const blank = new Proxy({}, { get: (_, k) => (k === 'measureText' ? (t) => ({ width: String(t).length * 12 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
/** 確認用（dev/shot.mjs）：自動プレイで先へ進めて止める */
globalThis.__lab = {
  get mode() { return mode; }, get stage() { return stage; }, start,
  auto(sec, skill = 0.7) { mode = 'auto'; for (let i = 0; i < sec * 60 && !stage.done; i++) { if (i % 4 === 0) stage.draw(blank); if (!stage.over) stage.s.bot?.(skill, 1 / 60); stage.step(1 / 60); } paint(); return { t: stage.t, score: stage.score, done: stage.done }; },
  resume() { mode = 'run'; last = performance.now(); acc = 0; }, end() { result(); },
};
