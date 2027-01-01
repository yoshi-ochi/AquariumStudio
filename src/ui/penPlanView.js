import { PenPlan } from '../building/penPlan.js';
import { PEN, PEN_N, sectionSize } from '../building/seaPen.js';
import { timeNote } from '../building/builder.js';
import { PEN_CELL_SECONDS } from '../management/buildTimes.js';
import { LOCALE, t } from '../i18n/i18n.js';
import { confirmAttr } from './confirmClick.js';
import { coin as yen } from './currency.js';
import { ib } from './iconBtn.js';

export const HUES = [150, 40, 280, 340, 90, 20, 200, 120, 60, 310]; // 区画の色（seaPenView.js と共通）
const num = (n) => Math.round(n).toLocaleString(LOCALE);

/**
 * 生け簀の再区画整備の画面：図面（下書き）の上で区切りを引き直し、1回の工事でまとめて反映する。
 * 操作は data-act="plan-…"。工事を始めるまで、いまの生け簀は変わらない。
 */
export class PenPlanView {
  constructor({ pen, economy, builder, toast }) {
    Object.assign(this, { pen, economy, builder, toast });
    this.close();
  }

  /** 開いているか（下書きの間に本物の区画が変わったら、下書きを捨てる） */
  get open() {
    if (this.plan?.stale) this.close();
    return !!this.plan;
  }

  start() {
    this.plan = new PenPlan(this.pen);
  }

  close() {
    this.plan = null;
    this._idle();
  }

  _idle() {
    this.anchor = null; // 1点目 [i, j]
    this.moving = null; // 移す区画
  }

  html() {
    const { plan } = this;
    const hint = this.moving
      ? t('選んだ区画の新しい場所を、対角になる2マスで選んでください。中の生き物も一緒に移ります。')
      : t('マスを2つタップすると、その2点を対角にした区画になります。ほかの区画を丸ごと囲むと1つにまとまり、一部にかかるとその分を切り取ります。工事を始めるまで、いまの生け簀は変わりません。');
    return `<h4 class="gs-sub">${t('再区画整備')}</h4><p class="gs-empty">${hint}</p>${this._grid()}${this._tools()}
      <div class="gs-btns"><button data-act="plan-undo" ${plan.past.length ? '' : 'disabled'}>${ib('undo', t('1つ戻す'))}</button>
        <button data-act="plan-close" ${plan.changed ? confirmAttr({ title: t('再区画整備をやめる'), text: t('引き直した図面は消えます。いまの生け簀はそのままです。'), ok: t('やめる') }) : ''}>${ib('close', t('再区画整備をやめる'))}</button></div>${this._summary()}`;
  }

  _grid() {
    const { plan, anchor, moving } = this;
    const on = moving ?? (anchor && plan.plotAt(...anchor));
    const over = new Set(plan.plots.filter((p) => plan.over(p) > 0));
    const cells = [];
    for (let j = 0; j < PEN_N; j++) {
      for (let i = 0; i < PEN_N; i++) {
        const p = plan.plotAt(i, j);
        const cls = ['sp-cell', p && 'sec', p && p === on && 'sel', p && plan.isNew(p, i, j) && 'fresh', over.has(p) && 'over', anchor?.[0] === i && anchor[1] === j && 'anchor'].filter(Boolean).join(' ');
        cells.push(`<button class="${cls}"${p ? ` style="--h:${HUES[p.hue % HUES.length]}"` : ''} data-act="plan-cell" data-id="${i}:${j}" aria-label="${t('{0}列{1}行', [i + 1, j + 1])}"></button>`);
      }
    }
    return `<div class="sp-grid">${cells.join('')}</div>`;
  }

  /** 1点目を選んだあと：その区画を移す・撤去する */
  _tools() {
    const { plan, anchor, moving } = this;
    if (!anchor && !moving) return '';
    const cancel = `<button data-act="plan-cancel">${ib('close', t('選び直す'))}</button>`;
    const p = !moving && plan.plotAt(...anchor);
    const next = anchor ? `<p class="gs-empty">${t('もう1つのマスをタップしてください。')}</p>` : '';
    if (!p) return `${next}<div class="gs-btns">${cancel}</div>`;
    const { w, d } = sectionSize(p);
    const used = this.pen.used({ creatures: plan.creatures(p) });
    return `${next}<div class="gs-row wrap"><div class="gs-info"><b>${t('区画 {0}m×{1}m ・ 収容 {2}/{3}枠', [w, d, num(used), num(this.pen.capacity(p))])}</b></div>
      <div class="gs-btns"><button data-act="plan-move">${ib('dragMove', t('この区画を移す'))}</button><button data-act="plan-remove" class="danger">${ib('trash', t('この区画をなくす'))}</button>${cancel}</div></div>`;
  }

  _summary() {
    const { plan } = this;
    if (!plan.changed) return '';
    const fresh = plan.newCells;
    const back = plan.returning;
    const over = plan.plots.reduce((n, p) => n + plan.over(p), 0);
    const ok = !over && this.economy.canAfford(plan.cost);
    const ask = back ? confirmAttr({ title: t('再区画整備の工事を始める'), text: t('なくした区画の生き物 {0}匹は、完成したときに在庫へ戻ります。', [num(back)]), ok: t('始める'), danger: false }) : '';
    return `<div class="gs-row wrap"><div class="gs-info"><b>${t('{0}区画 → {1}区画', [this.pen.sections.length, plan.plots.length])}</b>
      <small>${t('新しく網を張るマス {0}（白い丸） ・ 収容枠 {1}', [fresh, num(plan.cells * PEN.cell ** 2 * PEN.slotsPerM2)])}</small>
      ${back ? `<small>${t('在庫へ戻る生き物 {0}匹', [num(back)])}</small>` : ''}
      ${over ? `<em class="gs-alert">${t('赤い枠の区画は生き物が入りきりません（{0}枠 多い）。広げるか、先に生き物を戻してください', [num(over)])}</em>` : ''}</div>
      <div class="gs-btns"><button data-act="plan-build" class="primary" ${ok ? '' : 'disabled'} ${ask}>${ib('hammer', t('再区画整備の工事を始める'), `${yen(plan.cost)}${timeNote(fresh * PEN_CELL_SECONDS)}`)}</button></div></div>`;
  }

  act(act, id) {
    const { plan } = this;
    if (!this.open) return true;
    if (act === 'plan-cell') this._cell(id.split(':').map(Number));
    else if (act === 'plan-cancel') this._idle();
    else if (act === 'plan-close') this.close();
    else if (act === 'plan-undo') {
      plan.undo();
      this._idle();
    } else if (act === 'plan-move') {
      [this.moving, this.anchor] = [plan.plotAt(...this.anchor), null];
    } else if (act === 'plan-remove') {
      plan.remove(plan.plotAt(...this.anchor));
      this._idle();
    } else if (act === 'plan-build' && this.builder.orderPenPlan(plan)) this.close(); // 始められなければ図面を残す
    return true;
  }

  _cell(at) {
    if (!this.anchor) {
      this.anchor = at;
      return;
    }
    if (this.plan.draw(this.anchor, at, this.moving)) return this._idle();
    this.anchor = null;
    this.toast(t('切り取った残りが1つの長方形になりません。区画の端に沿って選んでください'), { error: true, duration: 3500 });
  }
}
