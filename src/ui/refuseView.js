import { ib, tabIb } from './iconBtn.js';
import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { creatureThumb } from './creatureThumb.js';
import { byRarity } from '../game/zukanGenres.js';
import { part } from './sheetPatch.js';
import { t } from '../i18n/i18n.js';

/** 育成が終わった種（受取拒否にできる種）。レア度の高い順 */
export const maxedSpecies = (expeditions) => byRarity(CREATURES.filter((c) => expeditions.isMaxed(c.id)).map((c) => c.id));

/** 図鑑の種の詳細に出す切り替え（育成が終わった種だけ） */
export function refuseRow(expeditions, id) {
  if (!expeditions.isMaxed(id)) return '';
  const on = expeditions.refuses(id);
  const seg = [['', 'take', t('受け取る')], ['1', 'release', t('受取拒否')]].map(([v, ic, label]) => `<button data-act="rf-set" data-id="${id}:${v}" class="${!!v === on ? 'active' : ''}" aria-pressed="${!!v === on}">${tabIb(ic, label)}</button>`).join('');
  return `<div class="rf-row"><div class="sp-seg rf-seg">${seg}</div><small>${t('受取拒否にすると、採取遠征・合同調査で届いたときにすぐ海へ放流します（図鑑の数は増えます）。')}</small><button data-act="rf-open">${ib('checklist', t('受取拒否をまとめて設定'))}</button></div>`;
}

/** 受取拒否の設定：育成が終わった種を並べ、タップで切り替える */
export class RefuseView {
  constructor({ expeditions, previews }) {
    Object.assign(this, { expeditions, previews });
  }

  html() {
    const ex = this.expeditions;
    const ids = maxedSpecies(ex);
    const note = `<p class="gs-empty">${t('育成が終わった生き物（ピースがすべて埋まった種）を受取拒否にすると、採取遠征・合同調査で届いたときにすぐ海へ放流し、保持枠を使いません。ガチャ・スタンプ・繁殖の生き物と、いまの在庫はそのままです。')}</p>`;
    if (!ids.length) return `${note}<p class="gs-empty">${t('育成が終わった生き物は、まだいません。')}</p>`;
    const on = ids.filter((id) => ex.refuses(id)).length;
    const head = `<div class="st-sum"><div class="st-head"><b>${t('受取拒否 {0}/{1}種', [on, ids.length])}</b></div>
      <div class="gs-btns"><button data-act="rf-all" data-id="1" ${on < ids.length ? '' : 'disabled'}>${ib('release', t('すべて受取拒否'), t('すべて'))}</button><button data-act="rf-all" data-id="" ${on ? '' : 'disabled'}>${ib('take', t('すべて受け取る'), t('すべて'))}</button></div></div>`;
    const cells = ids.map((id) => {
      const no = ex.refuses(id);
      return part(`<button class="zk-cell rf-cell ${no ? 'on' : ''}" data-act="rf-set" data-id="${id}:${no ? '' : 1}" aria-pressed="${no}">${creatureThumb(this.previews, id)}<small>${getCreature(id).name}</small><i class="rf-state">${no ? t('受取拒否') : t('受け取る')}</i></button>`);
    });
    return `${part(note)}${part(head)}<div class="zk-grid">${cells.join('')}</div>`;
  }

  act(act, id) {
    return refuseAct(this.expeditions, act, id);
  }
}

/** 切り替えの操作（図鑑の詳細と設定画面で共通） */
export function refuseAct(expeditions, act, id) {
  if (act === 'rf-set') {
    const [cid, on] = id.split(':');
    expeditions.setRefuse(cid, !!on);
  } else if (act === 'rf-all') expeditions.setRefuse(maxedSpecies(expeditions), !!id);
  else return false;
  return true;
}
