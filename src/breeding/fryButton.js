import { getCreature } from '../expedition/creatureData.js';
import { t } from '../i18n/i18n.js';

const FRY = [[6, 12, 1], [24, 7, 0.8], [27, 20, 1.05], [10, 25, 0.8]];
const art = `<svg viewBox="0 0 44 38" aria-hidden="true">${FRY.map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><path d="M0 0c3-5 10-5 13 0-3 5-10 5-13 0zM12 0l5-3.500v7z"/><circle cx="4" cy="-.6" r="1.200" fill="#ef3b6b"/></g>`).join('')}</svg>`;

/** 水槽を見ているとき、その水槽で赤ちゃんが生まれていれば「稚魚を回収」のアイコンを出す（水槽を見ている画面だけ：breed.css） */
export class FryButton {
  constructor({ el, births, getTank, onCollect }) {
    Object.assign(this, { el, births, getTank });
    el.addEventListener('click', () => this.getTank() && onCollect(this.getTank().userData.uid));
  }

  update() {
    const uid = this.getTank()?.userData.uid;
    const w = uid == null ? null : this.births.of(uid);
    this.el.hidden = !w?.born;
    if (this.el.hidden || this._id === w.id) return;
    this._id = w.id;
    this.el.innerHTML = `${art}<span>${t('稚魚を回収')}</span>`;
    this.el.setAttribute('aria-label', t('{0}の稚魚を回収する', [getCreature(w.id).name]));
  }
}
