import { WALL_TYPES } from '../room/roomData.js';
import { confirmAttr } from '../ui/confirmClick.js';
import { ib } from '../ui/iconBtn.js';
import { t } from '../i18n/i18n.js';

/** 詳細パネルの「壁の見た目」：壁材と色。look は partWalls.js の lookOf */
export function partWallSection(look) {
  const types = WALL_TYPES.map((k) => `<button data-action="pwall-type-${k.id}" class="${look.type === k.id ? 'active' : ''}">${k.label}</button>`).join('');
  const reset = confirmAttr({ title: t('部屋の壁に合わせる'), text: t('この壁だけに決めた素材と色を消して、部屋の壁と同じにします。'), ok: t('部屋の壁に合わせる') });
  return `<div class="section"><h4>${t('壁の見た目')}</h4>
    <div class="seg wrap">${types}</div>
    <div class="look-row"><span>${t('色')}</span><input type="color" data-look="pwall" value="${look.color}">
      <button data-action="pwall-reset" ${reset} ${look.own ? '' : 'disabled'}>${ib('restore', t('部屋の壁に合わせる'))}</button></div>
    <small class="note">${look.own ? t('この壁だけの見た目です。') : t('部屋の壁と同じ見た目です。部屋の壁を変えると、この壁も変わります。')}${t('水槽を壁際に置いて「近くの壁に埋め込む」を押すと、この壁にも埋め込めます。')}</small></div>`;
}
