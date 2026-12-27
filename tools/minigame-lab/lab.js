import { GAMES } from './catalog.js';
import { open, close, verdictRow } from './kit/player.js';
import { urlOf } from './kit/env.js';
import { VERDICTS, getVerdict, setVerdict, onVerdict } from './kit/verdict.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (m) => `&#${m.charCodeAt(0)};`);
let filter = 'app';

function render() {
  const list = GAMES.filter((g) => (filter === 'todo' ? !getVerdict(g.id).v : g.kind === filter));
  $('#list').innerHTML = list.map((g) => `<article class="card" data-id="${g.id}">
    <button type="button" class="shot" ${g.wip ? 'disabled' : `data-open="${g.id}"`} style="background-image:url(shots/${g.id}.jpg)" aria-label="${esc(g.name)}を遊ぶ"><span>${g.wip ? '制作中' : '遊ぶ'}</span></button>
    <div class="info"><span class="tag">${esc(g.tag)}</span><h2>${esc(g.name)}</h2><p>${esc(g.line)}</p></div>
    <div class="act"><div class="verdict"></div><textarea id="memo-${g.id}" rows="1" placeholder="メモ（直してほしい点など）" aria-label="${esc(g.name)}のメモ">${esc(getVerdict(g.id).memo ?? '')}</textarea></div>
  </article>`).join('') || '<p class="empty">すべて判定ずみです。「判定をコピー」を押して、Claude に貼り付けてください。</p>';
  for (const el of $('#list').querySelectorAll('.card')) verdictRow(el.querySelector('.verdict'), el.dataset.id);
  count();
}
function count() {
  const n = (k) => GAMES.filter((g) => getVerdict(g.id).v === k).length;
  $('#done').textContent = GAMES.filter((g) => getVerdict(g.id).v).length;
  $('#sum').textContent = VERDICTS.map((v) => `${v.label} ${n(v.key)}`).join(' ・ ');
}
function summary() {
  const rows = (k, label) => { const l = GAMES.filter((g) => getVerdict(g.id).v === k); return l.length ? `■${label}\n${l.map((g) => `${g.id} ${g.name}${getVerdict(g.id).memo ? `：${getVerdict(g.id).memo}` : ''}`).join('\n')}\n` : ''; };
  const memoOnly = GAMES.filter((g) => !getVerdict(g.id).v && getVerdict(g.id).memo);
  return `ミニゲーム試作の判定\n${VERDICTS.map((v) => rows(v.key, v.label)).join('')}${memoOnly.length ? `■未判定（メモのみ）\n${memoOnly.map((g) => `${g.id} ${g.name}：${getVerdict(g.id).memo}`).join('\n')}\n` : ''}`;
}

$('#seg').onclick = (e) => { const b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f; for (const k of $('#seg').children) k.setAttribute('aria-pressed', k === b); render(); };
$('#list').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) location.hash = b.dataset.open; });
$('#list').addEventListener('input', (e) => { const el = e.target.closest('.card'); if (el && e.target.matches('textarea')) setVerdict(el.dataset.id, { memo: e.target.value }); });
$('#copy').onclick = async () => {
  const text = summary();
  $('#copied-out').value = text;
  let ok = true;
  try { await navigator.clipboard.writeText(text); } catch { ok = false; }
  $('#copied-text').textContent = ok ? 'コピーしました。Claude のチャットに貼り付けてください。' : '下の文を選んでコピーしてください。';
  $('#copied').showModal();
};
$('#p-close').onclick = () => { history.replaceState(null, '', location.pathname); route(); };
onVerdict(count);

let shown = null;
function route() {
  const g = GAMES.find((x) => !x.wip && `#${x.id}` === location.hash);
  if (g && g !== shown) { shown = g; open(g); } else if (!g && shown) { shown = null; close(); render(); }
}
addEventListener('hashchange', route);
$('#swim').innerHTML = [['jinbei', '56%', '40px', '190px', '7s'], ['kakure', '6%', '34px', '74px', '4s'], ['nanyouhagi', '27%', '16px', '66px', '5s'], ['aoumigame', '42%', '66px', '70px', '6s']].map(([i, l, b, w, d]) => `<img data-id="${i}" alt="" style="--l:${l};--b:${b};--w:${w};--d:${d}">`).join('');
for (const m of document.querySelectorAll('#swim img')) urlOf(m.dataset.id).then((u) => { m.src = u; });
render();
route();
