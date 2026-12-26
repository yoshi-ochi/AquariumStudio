import { tabIb } from '../ui/iconBtn.js';
import { t } from '../i18n/i18n.js';
import { STAGE_COLORS, POOL_FINISHES } from './landData.js';
import { maxLandHeight } from './landItem.js';

/**
 * 陸・流氷の設定の欄。
 *   landSection      置き物の詳細パネル（高さ・ステージの色）。操作は interiorInteraction.js の setLand へ：land-auto、land-color-<番号>、param-land-h
 *   poolLandSection  海獣水槽にもとからある陸の仕上げ（「見た目」タブ）。操作は main.js の changeTankLook へ：look-land-<仕上げ>、look-landcolor-<番号>
 */
const chips = (action, cur) => STAGE_COLORS.map((c, i) => `<button data-action="${action}-${i}" class="${i === cur ? 'active' : ''}"><i class="chip" style="background:#${c.hex.toString(16).padStart(6, '0')}"></i>${c.label}</button>`).join('');

export function landSection(obj, def, slider) {
  if (def.land === 'floe') return `<div class="section"><h4>${t('流氷')}</h4><small class="note">${t('水面に浮かびます。水位を変えると一緒に上下します')}</small></div>`;
  if (def.land === 'chunk') return '';
  const land = obj.userData.land ?? {};
  const I = obj.parent?.parent?.userData.interior;
  const h = obj.userData.landH ?? def.size.h;
  const colors = def.finish === 'stage' ? `<div class="section"><h4>${t('ステージの色')}</h4><div class="seg wrap">${chips('land-color', land.c ?? 0)}</div></div>` : '';
  return `<div class="section"><h4>${t('陸の高さ')}</h4>
    <div class="seg"><button data-action="land-auto" class="${land.h ? '' : 'active'}">${tabIb('level', t('水面に合わせる'))}</button></div>
    ${slider('land-h', t('高さ'), 0.03, I ? maxLandHeight(I, obj.position.y) : 1, 0.01, h, 'cm')}
    <small class="note">${t('「水面に合わせる」は、上の面が水面から少し出る高さです。水位を変えると追いかけます')}</small></div>${colors}`;
}

export function poolLandSection(look) {
  const cur = look.land;
  return `<div class="section"><h4>${t('陸の仕上げ')}</h4>
    <div class="seg">${POOL_FINISHES.map((f) => `<button data-action="look-land-${f.id}" class="${cur.finish === f.id ? 'active' : ''}">${f.label}</button>`).join('')}</div>
    ${cur.finish === 'stage' ? `<div class="seg wrap">${chips('look-landcolor', cur.c)}</div>` : ''}</div>`;
}

/** 見た目パネルの操作を、look.land の変更（なければ null）にする */
export function poolLandPatch(look, action) {
  if (action.startsWith('look-landcolor-')) return { ...look.land, c: Number(action.slice(15)) };
  if (action.startsWith('look-land-')) return { ...look.land, finish: action.slice(10) };
  return null;
}
