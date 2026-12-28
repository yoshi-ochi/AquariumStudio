import { MAX_SHAPES, SIZE } from '../tanks/shapeCombo.js';
import { confirmAttr } from './confirmClick.js';
import { ib, tabIb } from './iconBtn.js';
import { t } from '../i18n/i18n.js';

/** 「自由に描く」の描き方と、「図形を重ねる」の操作（アイテムの水槽建造と館内レイアウト編集で共通） */
const TOOLS = [
  ['rect', 'rect2d', t('四角')],
  ['circle', 'circle2d', t('円')],
  ['move', 'dragMove', t('動かす')],
  ['pick', 'tapPick', t('領域を選ぶ')],
];
const NOTE = {
  rect: t('ドラッグして四角を描きます。青い所が水槽になります。領域をタップすると、選ぶ・外すが切り替わります。'),
  circle: t('中心から外へドラッグして円を描きます。青い所が水槽になります。領域をタップすると、選ぶ・外すが切り替わります。'),
  move: t('図形をドラッグして動かします。タップした図形は、下で大きさを変えたり消したりできます。'),
  pick: t('図形で区切られた領域をタップして、水槽にする所を選びます。青い所が水槽になります。'),
};
const ERROR = {
  empty: t('まだ形が決まっていません'),
  none: t('水槽にする領域が選ばれていません'),
  split: t('選んだ領域が離れています。1つにつながるように選んでください'),
  hole: t('中に穴のある形は作れません。穴の部分も選ぶか、輪が切れるように選んでください'),
  many: t('角が多すぎます。図形を減らしてください'),
  big: t('大きすぎます。幅と奥行を 10m までにしてください'),
  thin: t('細すぎるか小さすぎて、水槽にできません'),
};
export const comboError = (combo) => ERROR[combo.outline.error] ?? '';
export const FULL_TEXT = t('重ねられる図形は {0} 個までです', [MAX_SHAPES]);

/** 描き方の切り替え：図形を重ねる / 角を置く */
export const polyModeHtml = (mode, cls) =>
  `<div class="${cls}">${[['combo', t('図形を重ねる')], ['pts', t('角を置く')]].map(([k, label]) => `<button data-act="poly-mode" data-id="${k}" data-v="${k}" class="${mode === k ? 'active' : ''}">${label}</button>`).join('')}</div>`;

export const comboToolsHtml = (tool, cls) =>
  `<div class="${cls}">${TOOLS.map(([k, ic, label]) => `<button data-act="combo-tool" data-id="${k}" data-v="${k}" class="${tool === k ? 'active' : ''}">${tabIb(ic, label)}</button>`).join('')}</div>`;

export const comboNote = (tool) => NOTE[tool];

/** 選んである図形の大きさと、まとめて選ぶ・消す */
export function comboEditHtml(combo, { slider, row }) {
  const s = combo.active;
  const [lo, hi] = SIZE[s?.kind] ?? [];
  const bar = (k, label) => `<label class="${slider}"><span>${label}</span><input type="range" data-combo="${k}" min="${lo}" max="${hi}" step="10" value="${s[k]}"><output>${s[k]}cm</output></label>`;
  const size = !s ? '' : s.kind === 'circle' ? bar('w', t('直径')) : bar('w', t('幅')) + bar('d', t('奥行'));
  const none = combo.shapes.length ? '' : 'disabled';
  return `${size}<div class="${row}">
    <button data-act="combo-all" ${none}>${t('全部選ぶ')}</button><button data-act="combo-overlap" ${combo.regions.some((r) => r.ids.length > 1) ? '' : 'disabled'}>${t('重なりだけ')}</button>
    <button data-act="combo-del" ${s ? '' : 'disabled'}>${ib('trash', t('この図形を消す'))}</button><button data-act="combo-clear" ${none} ${confirmAttr({ title: t('クリア'), text: t('描いた図形をすべて消して、最初から描き直します。'), ok: t('すべて消す') })}>${ib('eraser', t('クリア'))}</button></div>`;
}

/** ボタンの操作。変わったら true */
export function comboAct(gesture, act, v) {
  const c = gesture.combo;
  if (act === 'combo-tool') gesture.tool = v;
  else if (act === 'combo-all') c.pick(false);
  else if (act === 'combo-overlap') c.pick(true);
  else if (act === 'combo-del') c.remove();
  else if (act === 'combo-clear') c.clear();
  else return false;
  return true;
}

/** 大きさのスライダー。変わったら true */
export function comboInput(combo, el) {
  const k = el.dataset.combo;
  if (!k || !combo.active) return false;
  combo.resize(k, el.value);
  el.parentElement.querySelector('output').textContent = `${combo.active[k]}cm`;
  return true;
}
