import { ib } from '../ui/iconBtn.js';
import { getZone } from './blueprint.js';
import { PEN } from './seaPen.js';
import { zoneSeconds, stageSeconds, PEN_UNLOCK_SECONDS, PEN_CELL_SECONDS, fmtLeft, isLongJob } from '../management/buildTimes.js';
import { pickBoost } from '../ui/boostPicker.js';
import { getParcel, RESERVE_LEVEL, PARCEL_BUILD_SECONDS } from '../reserve/reserveData.js';
import { t } from '../i18n/i18n.js';

/**
 * 建築の注文窓口：コインを払って工事を始め、完了したら解放する。
 * 増築タブ・館内エリア・生け簀・拡張ボタンはここを通す。同時に進められる工事は1件。
 */
export class Builder {
  constructor({ construction, economy, seaPen, items, wallet, toast, getUnlocked, onZone, onStage, onPen, onPenCell, onPenPlan, onReserve, onLongDone, onChange }) {
    Object.assign(this, { construction, economy, seaPen, items, wallet, toast, getUnlocked, onChange });
    construction.onComplete = (job) => {
      if (job.kind === 'zone') onZone(job.id);
      else if (job.kind === 'stage') onStage(job.id);
      else if (job.kind === 'pen') onPen();
      else if (job.kind === 'penCell') onPenCell(job.data);
      else if (job.kind === 'penPlan') onPenPlan(job.data.plots);
      else if (job.kind === 'reserve') onReserve?.(job.id);
      if (job.until && isLongJob(job)) onLongDone?.(job); // すぐ終わる工事（until なし）は知らせない
      this.onChange?.();
    };
  }

  job(kind, id) {
    return this.construction.find(kind, id);
  }

  get busy() {
    return this.construction.busy;
  }

  /** 始める。seconds が0ならすぐ完了。払えない・ほかの工事中なら false */
  _order({ kind, id, label, cost, seconds, data }) {
    if (this.job(kind, id)) return false;
    if (seconds > 0 && this.busy) {
      const cur = this.construction.jobs[0];
      this.toast(t('「{0}」の工事中です（残り {1}）。加速すると早く終わります', [cur.label, fmtLeft(this.construction.left(cur))]), { error: true, duration: 3500 });
      return false;
    }
    if (!this.economy.spend(cost)) {
      this.toast(t('コインが足りません'), { error: true });
      return false;
    }
    this.construction.start({ kind, id, label, seconds, data });
    if (seconds > 0) this.toast(t('「{0}」の工事を始めました（{1}）', [label, fmtLeft(seconds)]), { duration: 3000 });
    this.onChange?.();
    return true;
  }

  orderZone(id) {
    const z = getZone(id);
    if (!z || this.getUnlocked().has(id)) return false;
    return this._order({ kind: 'zone', id, label: z.name, cost: z.cost, seconds: zoneSeconds(z) });
  }

  orderStage() {
    const next = this.economy.nextStage;
    if (!next) return false;
    return this._order({ kind: 'stage', id: next.level, label: t('「{0}」への昇格', [next.name]), cost: next.upgradeCost, seconds: stageSeconds(next.level) });
  }

  orderPen() {
    if (!this.seaPen.canUnlock(this.economy.stage.level)) return false;
    return this._order({ kind: 'pen', id: 'pen', label: t('屋外生け簀'), cost: PEN.unlockCost, seconds: PEN_UNLOCK_SECONDS });
  }

  /** 環境保護区の区画の整備（1日） */
  orderReserve(id) {
    const p = getParcel(id);
    if (!p || this.economy.stage.level < RESERVE_LEVEL) return false;
    return this._order({ kind: 'reserve', id, label: t('保護区：{0}', [p.name]), cost: p.cost, seconds: PARCEL_BUILD_SECONDS });
  }

  /** 生け簀の区画（1マス5分）。edit に区画の id を渡すと、その区画の形を変える（新しく網を張るマスの分だけ払い、待つ） */
  orderPenCell(rect, edit = null) {
    const id = `${rect.x0}:${rect.z0}:${rect.x1}:${rect.z1}${edit != null ? `:e${edit}` : ''}`;
    const { x0, z0, x1, z1 } = rect;
    const label = edit != null ? t('生け簀の区画の変更') : t('生け簀の区画');
    return this._order({ kind: 'penCell', id, label, cost: this.seaPen.buildCost(rect, edit), seconds: this.seaPen.newCells(rect, edit) * PEN_CELL_SECONDS, data: { x0, z0, x1, z1, ...(edit != null && { edit }) } });
  }

  /** 生け簀の再区画整備（下書き plan をまとめて1件の工事にする。費用と時間は新しく網を張るマスの分だけ） */
  orderPenPlan(plan) {
    return this._order({ kind: 'penPlan', id: 'plan', label: t('生け簀の再区画整備'), cost: plan.cost, seconds: plan.newCells * PEN_CELL_SECONDS, data: { plots: plan.toData() } });
  }

  /** 加速アイテムを選んで使う */
  async boost(kind, id) {
    const job = this.job(kind, id);
    if (!job) return;
    const sec = await pickBoost({ items: this.items, wallet: this.wallet, toast: this.toast, left: this.construction.left(job), title: t('「{0}」の加速', [job.label]) });
    if (sec && this.construction.jobs.includes(job)) this.construction.boost(job, sec);
    this.onChange?.();
  }
}

/** 工事中の行（残り時間と加速ボタン）。data-until は gameSheet・各パネルが毎秒書き換える */
export const jobHtml = (job) =>
  `<small class="bd-job">${t('工事中 ・ 残り')} <span data-until="${job.until}">${fmtLeft((job.until - Date.now()) / 1000)}</span></small>`;
export const boostButton = (job) => `<button data-act="build-boost" data-id="${job.kind}|${job.id}" class="primary">${ib('bolt', t('加速'))}</button>`;
/** 工事の時間の表示（例：「・ 2時間」） */
export const timeNote = (sec) => (sec > 0 ? t(' ・ {0}', [fmtLeft(sec)]) : '');
