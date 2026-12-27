import { ib } from '../ui/iconBtn.js';
import { askConfirm } from '../ui/dialog.js';
import { t } from '../i18n/i18n.js';

/** いま取り下げられる今日の投稿（shot_me の返事）。隠れている投稿・運営が消した投稿は null（その日は投稿し直せない） */
export const canWithdraw = (me) => (me?.today?.state === 'live' && !me.today.hidden && !me.banned ? me.today : null);

/** 「取り下げる」のボタン。見つけやすいように名前も出す */
export const withdrawBtn = (act, cls = '') => `<button type="button" class="shot-undo ${cls}" data-act="${act}" aria-label="${t('取り下げる')}">${ib('undo', t('取り下げる'), t('取り下げる'))}</button>`;

/** 取り下げてよいかを聞く。today：今日の投稿か（今日の分なら投稿し直せる） */
export const askWithdraw = (today) => askConfirm({
  title: t('この投稿を取り下げますか？'),
  text: today ? t('投稿といいねが消え、順位からも外れます。元に戻せません。今日のうちなら、もう一度投稿できます。') : t('投稿といいねが消え、順位からも外れます。元に戻せません。'),
  ok: t('取り下げる'),
  danger: true,
});
