import { ib } from '../ui/iconBtn.js';
import { GroupMover } from './groupMover.js';
import { cannotRemove, removalSummary, roomIdOf, roomObjects } from '../tanks/groupRemove.js';
import { CATEGORY } from '../tanks/tankData.js';
import { askConfirm } from '../ui/dialog.js';
import { icon } from '../ui/icons.js';
import { LOCALE, t } from '../i18n/i18n.js';

/**
 * まとめて撤去の操作（館内レイアウト編集）。
 *   選ぶ：物をタップして足す・外す（選び方とパネルの枠は一括移築 groupMover.js と同じ）→ 確認 → 撤去
 *   clearRoom：部屋にある物をすべて撤去する（部屋の編集の「クリア」）
 * 水槽と中の生き物は在庫へ戻り、ほかの物は払い戻し（1つずつの撤去と同じ）。階段は残す。
 */
export class GroupRemover extends GroupMover {
  constructor({ isBreeding, ...rest }) {
    super(rest);
    this.isBreeding = isBreeding;
    this.markColor = 0xff6b6b;
  }

  /** 台を選んでも、上の水槽は一緒に撤去しない（床に下りる。1つずつの撤去と同じ） */
  get group() {
    return [...this.picked];
  }

  _blocked(obj) {
    return cannotRemove(this.manager, obj);
  }

  /** 選んだ物と同じ部屋にある水槽をすべて選ぶ */
  _pickRoomTanks() {
    const rooms = new Set(this.group.map((o) => roomIdOf(this.manager, o)));
    for (const id of rooms) {
      if (id == null) continue;
      for (const o of roomObjects(this.manager, id)) if (this.manager.defOf(o).category === CATEGORY.TANK) this.picked.add(o);
    }
    this._syncMarks();
    this.render();
  }

  /** 内訳を見せて確かめてから撤去する。撤去したら true */
  async _confirmRemove(objs, { title, lead, keep = '' }) {
    const s = removalSummary(this.manager, objs, this.isBreeding);
    const num = (n) => n.toLocaleString(LOCALE);
    const text = [
      lead,
      s.tanks && t('・水槽 {0}台と中の生き物 {1}匹は在庫に戻ります（名前・見た目・水槽内レイアウトは消えます）', [num(s.tanks), num(s.creatures)]),
      s.breeding && t('・繁殖中の水槽が {0}台あります。進行中の繁殖は失われます', [num(s.breeding)]),
      s.refund && t('・払い戻し {0}コイン', [num(s.refund)]),
      keep,
      t('この操作は元に戻せません。'),
    ].filter(Boolean).join('\n');
    if (!(await askConfirm({ title, text, ok: t('すべて撤去する'), danger: true }))) return false;
    // 確認の間に読み込みなどで入れ替わった物は触らない
    const live = objs.filter((o) => this.manager.objects.get(o.userData.uid) === o);
    if (!live.length) return false;
    this.hall.removeMany(live);
    this.toast(t('{0}点を撤去しました', [num(live.length)]));
    this.onCommit?.();
    return true;
  }

  async _remove() {
    if (this.busy || !this.picked.size) return;
    this.busy = true; // 2回続けて押しても1回だけ
    const objs = this.group;
    const done = await this._confirmRemove(objs, { title: t('まとめて撤去'), lead: t('選んだ {0}点を撤去します。', [objs.length]) });
    this.busy = false;
    if (done) this.end();
  }

  /** 部屋のレイアウトをすべてクリアする */
  async clearRoom(zoneId, name) {
    if (this.busy || this.active) return;
    const objs = roomObjects(this.manager, zoneId);
    if (!objs.length) return this.toast(t('この部屋に撤去できる物がありません'));
    this.busy = true;
    await this._confirmRemove(objs, {
      title: t('部屋のレイアウトをすべてクリア'),
      lead: t('「{0}」に置いてある物 {1}点をすべて撤去します。', [name, objs.length]),
      keep: t('・階段・壁・床・天井・照明はそのまま残ります'),
    });
    this.busy = false;
  }

  render() {
    if (!this.active) return;
    const group = this.group;
    const off = group.length ? '' : 'disabled';
    const where = group.length ? `（${this.floorLabel(group[0].userData.floor)}）` : '';
    this.panelEl.innerHTML = `<h3>${icon('trashAll', 18)} ${t('まとめて撤去')}</h3>
      <p class="note">${t('撤去する物をタップして選びます（もう一度タップで外す）。水槽と中の生き物は在庫に戻ります。')}</p>
      <p class="gm-count"><b>${t('{0}点', [group.length])}</b>${t('を選んでいます{0}', [where])}</p>
      <div class="seg"><button data-act="room-tanks" ${off}>${ib('selectAll', t('同じ部屋の水槽を全部選ぶ'))}</button><button data-act="clear" ${off}>${ib('deselect', t('選択を解除'))}</button></div>
      <div class="seg"><button data-act="cancel">${ib('close', t('やめる'))}</button><button data-act="remove" class="danger" ${off}>${ib('trash', t('{0}点を撤去する', [group.length]), group.length || '')}</button></div>`;
  }

  _act(act, v) {
    if (act === 'room-tanks') return this._pickRoomTanks();
    if (act === 'remove') return this._remove();
    return super._act(act, v);
  }
}
