import { ib } from './iconBtn.js';
import { ZONES, getZone } from '../building/blueprint.js';
import { SLUG_STAGE } from '../building/slugHall.js';
import { PEN } from '../building/seaPen.js';
import { coin as yen } from './currency.js';
import { jobHtml, boostButton, timeNote } from '../building/builder.js';
import { zoneSeconds, PEN_UNLOCK_SECONDS } from '../management/buildTimes.js';
import { t } from '../i18n/i18n.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * レイアウト編集の「増築」タブ：地下展示室・別館・ウミウシ館・屋外生け簀の解放（ここからだけ行える）。
 */
export class ExpandPanel {
  constructor({ el, economy, getUnlocked, seaPen, builder, onSeaPen, onStore }) {
    Object.assign(this, { el, economy, getUnlocked, seaPen, builder, onSeaPen, onStore });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (b) this._act(b.dataset.act, b.dataset.id);
    });
    economy.addEventListener?.('change', () => !this.el.hidden && this.render());
    builder.construction.addEventListener('change', () => !this.el.hidden && this.render());
  }

  setVisible(v) {
    this.el.hidden = !v;
    if (v) this.render();
  }

  render() {
    const unlocked = this.getUnlocked();
    const level = this.economy.stage.level;
    const row = (z) => {
      const job = this.builder.job('zone', z.id);
      if (job) return `<div class="ep-row"><div><b>${esc(z.name)}</b><small>${z.text}</small>${jobHtml(job)}</div>${boostButton(job)}</div>`;
      // ウミウシ館の1F は課金（ショップ）で解放する
      if (z.paid && !unlocked.has(z.id)) return `<div class="ep-row"><div><b>${esc(z.name)}</b><small>${z.text}</small><small class="ep-lack">${t('ショップの「ウミウシ館」で解放（¥{0}）。解放すると調査隊のウミウシモードも使えます', [SLUG_STAGE.yen])}</small></div><button data-act="slug-store" class="primary">${ib('shop', t('ショップへ'))}</button></div>`;
      if (unlocked.has(z.id)) return `<div class="ep-row done"><div><b>${esc(z.name)}</b><small>${z.text}</small></div><span>${z.wing ? t('建設済み') : t('解放済み')}</span></div>`;
      const lack = z.stage > level ? t('水族館レベル{0}で{1}できます', [z.stage, z.wing ? t('建設') : t('増築')]) : z.requires && !unlocked.has(z.requires) ? t('先に{0}を{1}', [esc(getZone(z.requires).name), z.wing ? t('建設') : t('増築')]) : '';
      const ok = !lack && this.economy.canAfford(z.cost);
      return `<div class="ep-row"><div><b>${esc(z.name)}</b><small>${z.text}</small>${lack ? `<small class="ep-lack">${lack}</small>` : ''}</div>
        <button data-act="zone-open" data-id="${z.id}" class="primary" ${ok ? '' : 'disabled'}>${ib('hammer', z.wing ? t('建設') : t('増築'), `${yen(z.cost)}${timeNote(zoneSeconds(z))}`)}</button></div>`;
    };
    // 次に解放できるものまでを並べる（その先は隠す）
    const chain = (list) => list.filter((z, i) => unlocked.has(z.id) || i === 0 || unlocked.has(list[i - 1].id) || !z.requires || unlocked.has(z.requires));
    const annex = chain(ZONES.filter((z) => z.annex && !z.wing && !z.slug && !z.auto)).map(row).join('');
    const wings = chain(ZONES.filter((z) => z.wing)).map(row).join('');
    const slugs = chain(ZONES.filter((z) => z.slug)).map(row).join('');
    const pen = this.seaPen;
    const ready = level >= PEN.unlockLevel;
    const penJob = this.builder.job('pen', 'pen');
    const penBtn = penJob
      ? boostButton(penJob)
      : pen.unlocked
      ? `<button data-act="pen-open" class="primary">${ib('pencil', t('区画を編集'))}</button>`
      : `<button data-act="pen-unlock" class="primary" ${ready && this.economy.canAfford(PEN.unlockCost) ? '' : 'disabled'}>${ib('hammer', t('生け簀を作る'), `${yen(PEN.unlockCost)}${timeNote(PEN_UNLOCK_SECONDS)}`)}</button>`;
    const penState = penJob ? '' : pen.unlocked ? t('区画 {0}', [pen.sections.length]) : ready ? '' : t('水族館レベル{0}で解放できます（現在 Lv{1}）', [PEN.unlockLevel, level]);
    this.el.innerHTML = `<p class="note">${t('地下展示室・別館・ウミウシ館・屋外生け簀は、ここから増築・解放します。')}</p>
      <h4>${t('地下展示室')}</h4>${annex}
      <h4>${t('別館')}</h4>${wings}
      <h4>${t('ウミウシ館')}</h4>${slugs}
      <h4>${t('屋外生け簀')}</h4><div class="ep-row ${pen.unlocked ? 'done' : ''}"><div><b>${t('屋外生け簀')}</b><small>${t('100m×100m の海の生け簀。自由に区切って大型の生き物を展示できる')}</small>${penState ? `<small class="ep-lack">${penState}</small>` : ''}${penJob ? jobHtml(penJob) : ''}</div>${penBtn}</div>`;
  }

  _act(act, id) {
    if (act === 'zone-open') this.builder.orderZone(id);
    else if (act === 'pen-unlock') this.builder.orderPen();
    else if (act === 'slug-store') return this.onStore?.();
    else if (act === 'build-boost') {
      const [kind, jid] = id.split('|');
      this.builder.boost(kind, jid);
    } else if (act === 'pen-open') this.onSeaPen();
    if (!this.el.hidden) this.render();
  }
}
