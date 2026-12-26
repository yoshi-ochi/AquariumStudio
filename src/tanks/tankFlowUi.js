import { ib } from '../ui/iconBtn.js';
import { FLOW_DIRS } from './tankFlow.js';
import { t } from '../i18n/i18n.js';

/**
 * 水槽の見た目の「水の流れ」の欄（水槽の編集シートの「見た目」タブ）。
 * 操作は main.js の changeTankLook へ：look-flow（ON/OFF）、look-flowdir-<度>、param-flow-strength
 */
const ARROW = { 0: '→', 45: '↗', 90: '↑', 135: '↖', 180: '←', 225: '↙', 270: '↓', 315: '↘' };

export function flowSection(look, slider) {
  const f = look.flow;
  const dirs = FLOW_DIRS.map((d) => `<button data-action="look-flowdir-${d}" class="${f.dir === d ? 'active' : ''}" aria-label="${d}°">${ARROW[d]}</button>`).join('');
  return `<div class="section"><h4>${t('水の流れ')}</h4>
    <div class="seg"><button data-action="look-flow" class="${f.on ? 'active' : ''}">${ib('wave', t('水の流れ'), f.on ? 'ON' : 'OFF')}</button></div>
    ${f.on ? `<div class="seg wrap">${dirs}</div>
    <small class="note">${t('矢印は真上から見た流れの向き（↑ が奥）。水面のさざ波・細かな泡が流れ、水草がなびき、魚が上流を向きます')}</small>
    ${slider('flow-strength', t('強さ'), 0.1, 1, 0.05, f.strength, '%')}` : ''}</div>`;
}

/** 見た目パネルの操作を、look.flow の変更（なければ null）にする */
export function flowPatch(look, action, value) {
  const f = look.flow;
  if (action === 'look-flow') return { ...f, on: !f.on };
  if (action.startsWith('look-flowdir-')) return { ...f, dir: Number(action.slice(13)) };
  if (action === 'param-flow-strength') return { ...f, strength: value };
  return null;
}
