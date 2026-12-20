/**
 * モデルエディター（開発用）。ドラッグで形をふくらませる・削る、囲んでヒレにする、目や口を動かす。
 *   ?id=<種のid>（既定 sakuradangouo）。保存すると src/expedition/edited/<id>.json に書き、ゲームがその形を使う。
 *   形の計算は model.js・brush.js・follow.js・fins.js・mesh.js、描画は view.js、ドラッグは drag.js、写真は photo.js。ここは画面の部品だけ
 */
import { Model, FIN_NAMES } from './model.js';
import { View } from './view.js';
import { mover } from './follow.js';
import { drawFin, erase, facesIn, toFin } from './fins.js';
import { photos } from './photo.js';
import { drags } from './drag.js';
import { player } from './play.js';

const $ = (id) => document.getElementById(id);
const id = new URLSearchParams(location.search).get('id') ?? 'sakuradangouo';
const DRAFT = `model-editor:draft:${id}`;
const BRUSH = new Set(['inflate', 'carve', 'grab', 'smooth', 'detail']);
const HINT = {
  inflate: '押したままなぞると、ふくらみます。ヒレの上では先へ伸びます。何もない所か右ボタンのドラッグで向きを変えられます',
  carve: '押したままなぞると、削れます。ヒレの上では縮みます',
  grab: 'つまんだ所を、ドラッグした向きへ引っぱります',
  smooth: 'でこぼこをならします（ほかの道具でも Shift を押すとならせます）',
  detail: 'なぞった所の面を細かく割ります。細かく直したい所だけに使ってください',
  lasso: 'ヒレにする所を、ドラッグで囲んでください（向きを変えるのは右ボタンのドラッグ）',
  part: '目・口・ヒレをドラッグすると動きます。クリックで選ぶと、大きさや向きを変えられます',
};
const model = new Model(id);
const view = new View($('me-canvas'), model);
const ui = { tool: 'inflate', poly: null, act: null, dirty: false, play: null };
const say = (t) => { $('me-msg').textContent = t; };

// ---- 読み込み・保存 ----
let base = ''; // 下書きのもとにした形の印
const stamp = (d) => d.parts.reduce((h, p) => { for (let i = 0; i < p.p.length; i += 3) h = (h * 31 + p.p.charCodeAt(i)) | 0; return h; }, d.parts.length).toString(36);
async function open() {
  $('me-name').textContent = model.def?.name ?? id;
  const res = await fetch(`/edited?id=${id}`);
  const saved = await res.json();
  if (!res.ok || !model.def) return say(saved?.error ?? '種が見つかりません');
  // 下書きは、もとにした形（コードか保存したもの）が今と同じときだけ続きから開く。変わっていたら脇によけて、今の形から始める
  base = stamp(saved ?? model.fromCode().data());
  let draft = JSON.parse(localStorage.getItem(DRAFT) ?? 'null');
  const stale = draft && draft.base !== base;
  if (stale) {
    localStorage.setItem(`${DRAFT}:old`, JSON.stringify(draft.data ?? draft));
    localStorage.removeItem(DRAFT);
    draft = null;
  }
  if (draft) model.load(draft.data);
  else if (saved) model.load(saved);
  else model.fromCode();
  photos(view, model.def.name, $);
  setTool('inflate');
  if (draft) say('前回の、保存していない続きを開きました');
  if (stale) say('もとの形が新しくなったので、新しい形から始めます');
  touch(Boolean(draft));
}

/** 形が変わったあと：下書きを残し、画面を合わせる */
function touch(dirty = true) {
  ui.dirty = dirty;
  if (dirty) {
    try {
      localStorage.setItem(DRAFT, JSON.stringify({ base, data: model.data() }));
    } catch {
      say('下書きを残せませんでした。「保存」を押してください');
    }
  }
  if (view.picked && !model.groups[view.picked]) view.picked = null;
  view.update();
  list();
  $('me-undo').disabled = !model.past.length;
  $('me-redo').disabled = !model.future.length;
  $('me-info').textContent = `三角形 ${model.tris.toLocaleString()} 枚${dirty ? '・未保存' : ''}`;
}

$('me-save').addEventListener('click', async () => {
  const res = await fetch(`/edited?id=${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(model.data()) }).catch(() => null);
  if (!res?.ok) return say(`保存できませんでした。${(await res?.json().catch(() => null))?.error ?? 'エディターのサーバーが止まっています'}`);
  localStorage.removeItem(DRAFT);
  base = stamp(model.data());
  touch(false);
  say('保存しました。ゲームと確認ツールは、開き直すとこの形になります');
});
$('me-reset').addEventListener('click', () => {
  model.mark();
  model.fromCode();
  clearMarks();
  touch();
  say('最初の形にしました（「元に戻す」で戻れます）');
});
$('me-export').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(model.data())], { type: 'application/json' }));
  a.download = `${id}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$('me-import').addEventListener('click', () => $('me-file').click());
$('me-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const was = ui.dirty;
  model.mark();
  try {
    const d = JSON.parse(await file.text());
    if (d?.v !== 1 || d.id !== id) throw new Error('別のデータ');
    model.load(d);
    clearMarks();
    touch();
  } catch {
    cancel(was);
    say('読み込めませんでした。このエディターで書き出したファイルを選んでください');
  }
});

/** mark のあとで失敗したとき、形を戻して印も消す */
function cancel(dirty) {
  model.undo();
  model.future = [];
  clearMarks();
  touch(dirty);
}

// ---- 部品の一覧 ----
function list() {
  const groups = Object.entries(model.groups).filter(([g]) => model.of(g).length);
  $('me-parts').replaceChildren(...groups.map(([g, { name }]) => {
    const li = document.createElement('li');
    li.classList.toggle('on', view.picked === g);
    li.classList.toggle('off', view.hidden.has(g));
    const b = Object.assign(document.createElement('button'), { className: 'name', textContent: name });
    b.addEventListener('click', () => choose(view.picked === g ? null : g));
    const e = Object.assign(document.createElement('button'), { className: 'eye', textContent: view.hidden.has(g) ? '出す' : '隠す', title: `${name}を${view.hidden.has(g) ? '出す' : '隠す'}` });
    e.addEventListener('click', () => {
      if (!view.hidden.delete(g)) view.hidden.add(g);
      view.update();
      list();
    });
    li.append(b, e);
    return li;
  }));
  const p = view.picked && model.groups[view.picked];
  const fixed = !p || model.of(view.picked)[0].role === 'body';
  $('me-picked').textContent = p ? p.name : '部品をクリックで選ぶ';
  for (const i of forms) i.disabled = fixed;
  $('me-del').disabled = fixed;
}
function choose(g) {
  view.picked = g;
  view.update();
  list();
}
$('me-del').addEventListener('click', () => {
  const g = view.picked;
  model.mark();
  const gone = new Set([g, model.sym ? model.groups[g].pair : null]);
  model.parts = model.parts.filter((p) => !gone.has(p.g));
  for (const k of gone) delete model.groups[k];
  for (const o of Object.values(model.groups)) if (gone.has(o.pair)) o.pair = null;
  view.picked = null;
  touch();
});

// 大きさ・向きのつまみ：動かし始めの形から作り直し、離したら真ん中へ戻す
const forms = [...document.querySelectorAll('[data-form]')];
let shaping = null;
for (const i of forms) {
  i.addEventListener('input', () => {
    if (!shaping) {
      model.mark();
      shaping = { g: view.picked, move: mover(model, view.picked) };
    }
    const v = Object.fromEntries(forms.map((f) => [f.dataset.form, Number(f.value)]));
    model.commit(shaping.move({ s: [v.x * v.all, v.y * v.all, v.z * v.all], a: (v.turn * Math.PI) / 180, axis: view.dir, out: v.out }));
    model.mirror(shaping.g);
    view.update();
  });
  i.addEventListener('change', () => {
    for (const f of forms) f.value = ['turn', 'out'].includes(f.dataset.form) ? 0 : 1;
    if (!shaping) return;
    shaping = null;
    touch();
  });
}

// ---- 道具・向き ----
function setTool(t) {
  ui.tool = t;
  for (const b of $('me-tools').children) b.setAttribute('aria-pressed', String(b.dataset.tool === t));
  const kind = BRUSH.has(t) ? 'brush' : t;
  for (const d of document.querySelectorAll('#me-opts > div')) d.hidden = d.dataset.for !== kind;
  if (t !== 'lasso') clearMarks();
  else if (model.mode === 'rest') setMode('swim');
  drag.ring(null);
  say(HINT[t]);
}
$('me-tools').addEventListener('click', (e) => e.target.dataset.tool && setTool(e.target.dataset.tool));

function setMode(m) {
  model.setMode(m);
  for (const b of $('me-mode').children) b.setAttribute('aria-pressed', String(b.dataset.mode === m));
  $('me-sym').disabled = m === 'rest'; // 休む姿は右へ丸まるので、左右対称にできない
  clearMarks();
  view.update();
  if (m === 'rest' && ui.tool === 'lasso') setTool('inflate');
  say(m === 'rest' ? '休む姿だけの直しです。泳ぐ姿は変わりません（左右対称は使えません）' : HINT[ui.tool]);
}
$('me-mode').addEventListener('click', (e) => e.target.dataset.mode && setMode(e.target.dataset.mode));
$('me-sym').addEventListener('change', (e) => { model.sym = e.target.checked; });
$('me-views').addEventListener('click', (e) => e.target.dataset.view && view.look(e.target.dataset.view));
$('me-wire').addEventListener('change', (e) => {
  view.wire.visible = e.target.checked && !ui.play;
  view.draw();
});
for (const [b, fn] of [['me-undo', () => model.undo()], ['me-redo', () => model.redo()]]) $(b).addEventListener('click', () => {
  if (!fn()) return;
  clearMarks();
  touch();
});

// ---- 囲む ----
for (const k of [1, 2, 3, 4, 5, 0]) $('me-kind').append(new Option(k ? FIN_NAMES[k] : '動かさない部品', k));
function setHow() {
  const draw = $('me-how').value === 'draw';
  for (const e of document.querySelectorAll('[data-how]')) e.hidden = e.dataset.how !== $('me-how').value;
  $('me-kind').querySelector('[value="0"]').hidden = draw;
  if (draw && $('me-kind').value === '0') $('me-kind').value = '1';
  $('me-make').textContent = draw ? 'ヒレを作る' : 'ヒレにする';
  clearMarks();
}
$('me-how').addEventListener('change', setHow);

function clearMarks() {
  ui.poly = null;
  $('me-line').setAttribute('d', '');
  for (const b of ['me-make', 'me-cut', 'me-cancel']) $(b).disabled = true;
  if (!view.marked.size) return;
  view.marked = new Map();
  view.update();
}
const trace = (P, close) => $('me-line').setAttribute('d', `M${P.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}${close ? 'Z' : ''}`);

function closeLasso() {
  if (ui.poly.length < 6) return clearMarks();
  trace(ui.poly, true);
  if ($('me-how').value === 'face') {
    view.marked = facesIn(model, view, ui.poly, { through: $('me-through').checked, ok: (p) => ['body', 'fin', 'sucker'].includes(p.role) });
    view.update();
    const n = [...view.marked.values()].reduce((s, v) => s + v.size, 0);
    if (!n) {
      clearMarks();
      return say('囲んだ所に面がありませんでした。もう少し大きく囲んでください');
    }
    $('me-cut').disabled = false;
    say(`${n} 枚の面を選びました。種類を決めて「ヒレにする」を押してください`);
  } else say('種類と条の数を決めて「ヒレを作る」を押してください');
  $('me-make').disabled = false;
  $('me-cancel').disabled = false;
}
$('me-through').addEventListener('change', () => ui.poly && closeLasso());
$('me-cancel').addEventListener('click', () => {
  clearMarks();
  say(HINT.lasso);
});
/** 囲んだ面が、体の面のほとんどか */
const wholeBody = () => (view.marked.get(model.body)?.size ?? 0) > (model.body.I.length / 3) * 0.8;
$('me-make').addEventListener('click', () => {
  const kind = Number($('me-kind').value);
  const clear = $('me-clear').checked ? 0.42 : 0;
  const face = $('me-how').value === 'face';
  if (face && wholeBody()) return say('体のほとんどはヒレにできません。ヒレの分だけを囲んでください');
  model.mark();
  let g;
  if (!face) {
    g = drawFin(model, view, ui.poly, { kind, rays: Number($('me-rays').value), clear });
    if (g.error) {
      model.unmark();
      return say(g.error);
    }
    g = g.id;
  } else g = toFin(model, view.marked, { kind, clear, color: $('me-paint').checked ? parseInt($('me-color').value.slice(1), 16) : null });
  clearMarks();
  view.picked = g;
  touch();
  say(`「${model.groups[g].name}」を作りました。「部品を動かす」で位置や大きさを直せます`);
});
$('me-cut').addEventListener('click', () => {
  if (wholeBody()) return say('体のほとんどは切り取れません。囲む所を小さくしてください');
  model.mark();
  erase(model, view.marked);
  clearMarks();
  touch();
  say('切り取りました。体の穴は自動でふさいであります');
});

const drag = drags({ $, model, view, ui, say, touch, choose, trace, clearMarks, closeLasso });
player({ $, model, view, ui, say, done: () => say(HINT[ui.tool]), ring: drag.ring });

window.addEventListener('keydown', (e) => {
  if (e.target.matches('select, input[type=file]')) return;
  const k = e.key.toLowerCase();
  const cmd = e.ctrlKey || e.metaKey;
  if (cmd && k === 'z') (e.shiftKey ? $('me-redo') : $('me-undo')).click();
  else if (cmd && k === 'y') $('me-redo').click();
  else if (cmd && k === 's') $('me-save').click();
  else if (cmd || e.altKey) return;
  else if (k >= '1' && k <= '7') setTool($('me-tools').children[k - 1].dataset.tool);
  else if (k === '[' || k === ']') $('me-size').value = Number($('me-size').value) + (k === ']' ? 0.015 : -0.015);
  else if (k === 'escape') clearMarks();
  else return;
  e.preventDefault();
});

setHow();
$('me-color').value = `#${(model.def?.colors.fin ?? 0xd88a90).toString(16).padStart(6, '0')}`;
open();
window.__editor = { model, view, ui, setTool, setMode };
