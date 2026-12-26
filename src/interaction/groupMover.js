import { ib } from '../ui/iconBtn.js';
import * as THREE from 'three';
import { buildObject, disposeObject } from '../tanks/tankBuilder.js';
import { TankManager } from '../tanks/tankManager.js';
import { cannotMove, expandGroup, groupLayout, placeLayout, checkSlots, applyMove } from '../tanks/groupMove.js';
import { zoneAt } from '../building/blueprint.js';
import { GroupAim } from './groupAim.js';
import { icon } from '../ui/icons.js';
import { t } from '../i18n/i18n.js';

const SNAP = 0.05; // m
const OK = 0x4cd18a;
const NG = 0xff6b6b;
const PICK = 0xffb300;

/**
 * 一括移築の操作（館内レイアウト編集）。
 *   選ぶ：物をタップして足す・外す → 「次へ」
 *   移す先：見本は最初から今の位置（別の階ならその真上・真下）に出る。階を選び、置きたい場所をタップするか
 *           見本をドラッグして動かす（緑／赤）→「ここに移築する」で確定。別の階では真上から見た画面にする（topView）
 * 指の操作は groupAim.js。
 * 確定するまで物は元の場所のまま（途中で閉じてもセーブは変わらない）。
 */
export class GroupMover {
  constructor({ sceneMgr, manager, hall, panelEl, toast, getFloor, getFloorOrder, floorLabel, goFloor, topView, lockCamera, onCommit, onEnd }) {
    Object.assign(this, { sceneMgr, manager, hall, panelEl, toast, getFloor, getFloorOrder, floorLabel, goFloor, topView, onCommit, onEnd });
    this.active = false;
    this.picked = new Set();
    this.marks = new Map(); // 選んだ物の枠
    this.ghosts = [];
    this.markColor = PICK;
    this.aim = new GroupAim({
      dom: sceneMgr.renderer.domElement,
      camera: sceneMgr.camera,
      isActive: () => this.active,
      onTap: (ray, p) => this._onTap(ray, p),
      onGrab: (p) => this._grab(p),
      onDrag: (p) => this._dragTo(p),
      lockCamera,
    });
    panelEl.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (b && this.active) this._act(b.dataset.act, b.dataset.v);
    });
  }

  /** 始める（first：最初に選ぶ物） */
  start(first) {
    if (this.active) this.end();
    this.active = true;
    this.phase = 'pick';
    this.picked = new Set();
    this.anchor = null;
    this.turns = 0;
    if (first) this._toggle(first);
    this.panelEl.hidden = false;
    document.body.classList.add('group-moving');
    this.render();
  }

  /** やめる・終える（物は確定していなければ元のまま） */
  end(cancel = false) {
    if (!this.active) return;
    this.active = false;
    // やめたときは、見本を見に行った階から元の階へ戻す
    const from = this.phase === 'place' ? this.origin?.floor : undefined;
    if (cancel && from != null && this.getFloor() !== from) this.goFloor(from);
    this.origin = null;
    this._clearGhosts();
    for (const m of this.marks.values()) this._dropHelper(m);
    this.marks.clear();
    this.picked.clear();
    this.panelEl.hidden = true;
    this.panelEl.innerHTML = '';
    document.body.classList.remove('group-moving');
    this.onEnd?.();
  }

  /** 階を移ったあと・物が動いたあと：枠と見本を合わせ直す */
  refresh() {
    if (!this.active) return;
    this._syncMarks();
    if (this.phase !== 'place') return this.render();
    this.topView?.(this._view()); // 階を移ったら、見本のまわりを真上から見る
    this._update();
  }

  /** 真上から見る範囲：見本のまとまりの中心と大きさ */
  _view() {
    let w = 0;
    let d = 0;
    for (const l of this.layout) {
      const { hx, hz } = TankManager.footprintHalf(l.def, l.rotY);
      w = Math.max(w, Math.abs(l.dx) + hx);
      d = Math.max(d, Math.abs(l.dz) + hz);
    }
    const r = Math.max(w, d) * 2;
    return { x: this.anchor?.x ?? this.origin.x, z: this.anchor?.z ?? this.origin.z, w: r, d: r };
  }

  // ---- 選ぶ -------------------------------------------------------------------

  get group() {
    return expandGroup(this.manager, [...this.picked]);
  }

  /** 選べない物なら理由を返す（まとめて撤去 groupRemover.js では別の決まり） */
  _blocked(obj) {
    return cannotMove(this.manager, obj);
  }

  _toggle(obj) {
    if (this.picked.has(obj)) this.picked.delete(obj);
    else {
      const why = this._blocked(obj);
      if (why) return this.toast(why, { error: true });
      const first = this.picked.values().next().value;
      if (first && first.userData.floor !== obj.userData.floor) return this.toast(t('同じ階の物だけをまとめて選べます'), { error: true });
      if (this.group.includes(obj)) return this.toast(t('水槽台の上の水槽は、台と一緒に移ります'));
      this.picked.add(obj);
    }
    this._syncMarks();
    this.render();
  }

  /** 選んだ物と同じ部屋にある、移せる物をすべて選ぶ */
  _pickRoom() {
    const zones = new Set([...this.picked].map((o) => zoneAt(o.userData.floor, o.position.x, o.position.z)?.id));
    const floor = this.picked.values().next().value?.userData.floor;
    for (const o of this.manager.objects.values()) {
      if (o.userData.floor !== floor || cannotMove(this.manager, o)) continue;
      if (zones.has(zoneAt(floor, o.position.x, o.position.z)?.id)) this.picked.add(o);
    }
    // 台に載った水槽は台と一緒に移るので、選んだ印は台だけに付ける
    for (const o of [...this.picked]) for (const r of this.manager.getRiders(o)) if (r !== o) this.picked.delete(r);
    this._syncMarks();
    this.render();
  }

  _syncMarks() {
    const group = new Set(this.group);
    for (const [o, m] of this.marks) {
      if (group.has(o) && this.manager.objects.has(o.userData.uid)) continue;
      this._dropHelper(m);
      this.marks.delete(o);
    }
    for (const o of group) {
      if (!this.marks.has(o)) {
        const h = new THREE.BoxHelper(o, this.markColor);
        h.material.depthTest = false;
        h.renderOrder = 999;
        this.sceneMgr.scene.add(h);
        this.marks.set(o, h);
      }
      const h = this.marks.get(o);
      h.visible = o.visible;
      if (o.visible) h.update();
    }
  }

  _dropHelper(h) {
    this.sceneMgr.scene.remove(h);
    h.geometry.dispose();
    h.material.dispose();
  }

  // ---- 移す先 -----------------------------------------------------------------

  _toPlace() {
    const group = this.group;
    if (!group.length) return;
    this.layout = groupLayout(this.manager, group);
    this.phase = 'place';
    const c = this.layout[0];
    // 元の位置（まとまりの中心）。見本は最初ここに出し、別の階へ移っても同じ位置（真上・真下）に出す
    this.origin = { floor: group[0].userData.floor, x: c.obj.position.x - c.dx, z: c.obj.position.z - c.dz };
    this.anchor = { x: this.origin.x, z: this.origin.z };
    this.turns = 0;
    this._clearGhosts();
    for (const l of this.layout) {
      const root = buildObject(l.def);
      root.visible = false;
      const helper = new THREE.Box3Helper(new THREE.Box3(), OK);
      helper.material.depthTest = false;
      helper.renderOrder = 999;
      helper.visible = false;
      this.sceneMgr.scene.add(root, helper);
      this.ghosts.push({ root, helper });
    }
    this._update();
  }

  _clearGhosts() {
    for (const g of this.ghosts) {
      this.sceneMgr.scene.remove(g.root, g.helper);
      disposeObject(g.root);
      g.helper.geometry.dispose();
      g.helper.material.dispose();
    }
    this.ghosts = [];
    this.slots = null;
    this.status = null;
  }

  /** 候補の位置で見本を置き、置けるかを調べる */
  _update() {
    if (!this.anchor) {
      for (const g of this.ghosts) g.root.visible = g.helper.visible = false;
      this.slots = null;
      this.status = null;
      return this.render();
    }
    this.slots = placeLayout(this.layout, this.anchor.x, this.anchor.z, this.turns);
    this.status = checkSlots({ manager: this.manager, floor: this.getFloor(), slots: this.slots, fits: (def, rotY, x, z) => this.hall._fits(def, rotY, x, z) });
    this.slots.forEach((s, i) => {
      const { root, helper } = this.ghosts[i];
      root.position.set(s.x, s.y, s.z);
      root.rotation.y = s.rotY;
      root.visible = !this._unmoved; // 元の場所のままなら、本物と重なるので枠だけ
      const { hx, hz } = TankManager.footprintHalf(s.def, s.rotY);
      helper.box.min.set(s.x - hx, s.y, s.z - hz);
      helper.box.max.set(s.x + hx, s.y + s.def.size.h, s.z + hz);
      helper.material.color.set(this.status[i] ? NG : OK);
      helper.visible = true;
    });
    this.render();
  }

  /** 元の場所・向きのまま（動かしていない） */
  get _unmoved() {
    const o = this.origin;
    return !!(o && this.anchor && this.getFloor() === o.floor && this.anchor.x === o.x && this.anchor.z === o.z && !this.turns);
  }

  get _ready() {
    return !!(this.slots && this.status && this.status.every((r) => !r) && !this._unmoved);
  }

  _commit() {
    if (!this._ready || this.busy) return;
    this.busy = true; // 2回続けて押しても1回だけ
    const floor = this.getFloor();
    const n = this.slots.length;
    const at = { floor, ...this.anchor };
    applyMove(this.manager, this.slots, floor);
    this.toast(t('{0}点を{1}へ移築しました', [n, this.floorLabel(floor)]));
    this.end();
    this.busy = false;
    this.onCommit?.(at);
  }

  // ---- パネル -----------------------------------------------------------------

  render() {
    if (!this.active) return;
    const group = this.group;
    if (this.phase === 'pick') {
      const where = group.length ? `（${this.floorLabel(group[0].userData.floor)}）` : '';
      this.panelEl.innerHTML = `<h3>${icon('truck', 18)} ${t('まとめて移築')}</h3>
        <p class="note">${t('移す物をタップして選びます（もう一度タップで外す）。水槽台を選ぶと上の水槽も一緒に移ります。中の生き物・水槽内レイアウト・設定はそのまま移ります。')}</p>
        <p class="gm-count"><b>${t('{0}点', [group.length])}</b>${t('を選んでいます{0}', [where])}</p>
        <div class="seg"><button data-act="room" ${group.length ? '' : 'disabled'}>${ib('selectAll', t('同じ部屋の物を全部選ぶ'))}</button><button data-act="clear" ${group.length ? '' : 'disabled'}>${ib('deselect', t('選択を解除'))}</button></div>
        <div class="seg"><button data-act="cancel">${ib('close', t('やめる'))}</button><button data-act="next" class="primary" ${group.length ? '' : 'disabled'}>${ib('next', t('次へ：移す先を決める'))}</button></div>`;
      return;
    }
    const cur = this.getFloor();
    const floors = this.getFloorOrder().map((f) => `<button data-act="floor" data-v="${f}" class="${f === cur ? 'active' : ''}">${this.floorLabel(f)}</button>`).join('');
    const ng = (k) => (this.status ?? []).filter((r) => r === k).length;
    const msg = !this.slots || this._unmoved
      ? t('置きたい場所をタップするか、見本をドラッグしてください')
      : this._ready
        ? t('{0}へ {1}点を移築できます（費用はかかりません）', [this.floorLabel(cur), group.length])
        : `<b class="bip-ng">${t('赤い物は置けません')}</b>${t('{0}{1}。場所か向きを変えてください', [ng('wall') ? t('・壁や床の外にかかる {0}点', [ng('wall')]) : '', ng('overlap') ? t('・ほかの物と重なる {0}点', [ng('overlap')]) : ''])}`;
    this.panelEl.innerHTML = `<h3>${icon('truck', 18)} ${t('まとめて移築（{0}点）', [group.length])}</h3>
      <p class="note">${t('移す先の階を選び、置きたい場所をタップするか見本をドラッグします。別の階では、今と同じ位置（真上・真下）に見本が出ます。互いの位置と向きはそのまま保ちます。')}</p>
      <div class="seg wrap">${floors}</div>
      <div class="seg"><button data-act="turn" data-v="1">${ib('rotL', t('左回転'), '90°')}</button><button data-act="turn" data-v="-1">${ib('rotR', t('右回転'), '90°')}</button></div>
      <p class="note">${msg}</p>
      <div class="seg"><button data-act="back">${ib('back', t('選び直す'))}</button><button data-act="cancel">${ib('close', t('やめる'))}</button><button data-act="commit" class="primary" ${this._ready ? '' : 'disabled'}>${ib('check', t('ここに移築する'))}</button></div>`;
  }

  _act(act, v) {
    if (act === 'cancel') return this.end(true);
    if (act === 'clear') {
      this.picked.clear();
      this._syncMarks();
      return this.render();
    }
    if (act === 'room') return this._pickRoom();
    if (act === 'next') return this._toPlace();
    if (act === 'back') {
      this._clearGhosts();
      this.phase = 'pick';
      return this.render();
    }
    if (act === 'floor') return this.goFloor(+v); // 移ったら refresh が呼ばれる
    if (act === 'turn') {
      this.turns = (this.turns + Number(v) + 4) % 4;
      return this._update();
    }
    if (act === 'commit') return this._commit();
  }

  // ---- タップ・ドラッグ（groupAim.js から） ---------------------------------

  _onTap(ray, p) {
    if (this.phase === 'pick') {
      const floor = this.getFloor();
      for (const h of ray.intersectObjects(this.manager.getPickables(), true)) {
        const root = this.manager.findRoot(h.object);
        if (root && root.userData.floor === floor) return this._toggle(root);
      }
      return;
    }
    if (!p) return;
    this.anchor = { x: snap(p.x), z: snap(p.z) };
    this._update();
  }

  /** 見本の足もとの上から触れたら、つかんで動かす（指と中心のずれを保つ） */
  _grab(p) {
    if (this.phase !== 'place' || !this.slots) return false;
    const hit = this.slots.some((s) => {
      const { hx, hz } = TankManager.footprintHalf(s.def, s.rotY);
      return Math.abs(p.x - s.x) <= hx + 0.1 && Math.abs(p.z - s.z) <= hz + 0.1;
    });
    if (hit) this.grip = { dx: this.anchor.x - p.x, dz: this.anchor.z - p.z };
    return hit;
  }

  _dragTo(p) {
    const a = { x: snap(p.x + this.grip.dx), z: snap(p.z + this.grip.dz) };
    if (a.x === this.anchor.x && a.z === this.anchor.z) return;
    this.anchor = a;
    this._update();
  }
}

const snap = (v) => Math.round(v / SNAP) * SNAP;
