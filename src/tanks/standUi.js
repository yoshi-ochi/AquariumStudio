import { ib, tabIb } from '../ui/iconBtn.js';
import { t } from '../i18n/i18n.js';

/** 詳細パネルの「台の高さ」。操作は main.js の onAction へ：param-stand-h、stand-h-<増減cm>、stand-h-reset */
export function standSection(obj, def, slider) {
  const { min, max } = def.heightRange;
  const h = obj.userData.height ?? def.size.h;
  const step = (n, icon, label) => `<button data-action="stand-h-${n}" data-repeat ${h + n / 100 < min - 1e-6 || h + n / 100 > max + 1e-6 ? 'disabled' : ''}>${ib(icon, label, '1cm')}</button>`;
  return `<div class="section"><h4>${t('台の高さ')}</h4>
    ${slider('stand-h', t('高さ'), min, max, 0.01, h, 'cm')}
    <div class="seg">${step(-1, 'minus', t('1cm 下げる'))}${step(1, 'plus', t('1cm 上げる'))}<button data-action="stand-h-reset" class="${obj.userData.height === undefined ? 'active' : ''}">${tabIb('level', t('標準の高さ'))}</button></div>
    <small class="note">${def.steps ? t('いちばん上の段の高さです。水槽は奥の端がかかる段に載り、高さを変えると一緒に動きます') : t('上に載せた水槽も一緒に上下します')}</small></div>`;
}
