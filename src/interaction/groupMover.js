import * as THREE from 'three';
import { buildObject, disposeObject } from '../tanks/tankBuilder.js';
import { TankManager } from '../tanks/tankManager.js';
import { cannotMove, expandGroup, groupLayout, placeLayout, checkSlots, applyMove } from '../tanks/groupMove.js';
import { zoneAt } from '../building/blueprint.js';
import { TAP } from '../map/mapGesture.js';

const SNAP = 0.05; // m
const OK = 0x4cd18a;
const NG = 0xff6b6b;
const PICK = 0xffb300;

/**
 * 一括移築の操作（館内レイアウト編集）。
 *   選ぶ：物をタップして足す・外す → 「次へ」
 *   移す先：階を選び、置きたい場所をタップ（候補の見本が緑／赤）→「ここに移築する」で確定
 * タップは1本指で短く・ほとんど動かさなかったときだけ（地図の mapGesture.js と同じ基準）。
 * 確定するまで物は元の場所のまま（途中で閉じてもセーブは変わらない）。
 */
export class GroupMover {
  constructor({ sceneMgr, manager, hall, panelEl, toast, getFloor, getFloorOrder, floorLabel, goFloor, onCommit, onEnd }) {
    Object.assign(this, { sceneMgr, manager, hall, panelEl, toast, getFloor, getFloorOrder, floorLabel, goFloor, onCommit, onEnd });
    this.dom = sceneMgr.renderer.domElement;
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.active = false;
    this.picked = new Set();
    this.marks = new Map(); // 選んだ物の枠
    this.ghosts = [];
    this.pts = new Map();
    this.tap = null;
    this.dom.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onCancel);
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
  end() {
    if (!this.active) return;
    this.active = false;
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
    if (this.phase === 'place') this._update();
    else this.render();
  }

  // ---- 選ぶ -------------------------------------------------------------------

  get group() {
    return expandGroup(this.manager, [...this.picked]);
  }

  _toggle(obj) {
    if (this.picked.has(obj)) this.picked.delete(obj);
    else {
      const why = cannotMove(this.manager, obj);
      if (why) return this.toast(why, { error: true });
      const first = this.picked.values().next().value;
      if (first && first.userData.floor !== obj.userData.floor) return this.toast('同じ階の物だけをまとめて選べます', { error: true });
      if (this.group.includes(obj)) return this.toast('水槽台の上の水槽は、台と一緒に移ります');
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
        const h = new THREE.BoxHelper(o, PICK);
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
    this.anchor = null;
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
    this.render();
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
      root.visible = true;
      const { hx, hz } = TankManager.footprintHalf(s.def, s.rotY);
      helper.box.min.set(s.x - hx, s.y, s.z - hz);
      helper.box.max.set(s.x + hx, s.y + s.def.size.h, s.z + hz);
      helper.material.color.set(this.status[i] ? NG : OK);
      helper.visible = true;
    });
    this.render();
  }

  get _ready() {
    return !!(this.slots && this.status && this.status.every((r) => !r));
  }

  _commit() {
    if (!this._ready || this.busy) return;
    this.busy = true; // 2回続けて押しても1回だけ
    const floor = this.getFloor();
    const n = this.slots.length;
    applyMove(this.manager, this.slots, floor);
    this.toast(`${n}点を${this.floorLabel(floor)}へ移築しました`);
    this.end();
    this.busy = false;
    this.onCommit?.();
  }

  // ---- パネル -----------------------------------------------------------------

  render() {
    if (!this.active) return;
    const group = this.group;
    if (this.phase === 'pick') {
      const where = group.length ? `（${this.floorLabel(group[0].userData.floor)}）` : '';
      this.panelEl.innerHTML = `<h3>🚚 まとめて移築</h3>
        <p class="note">移す物をタップして選びます（もう一度タップで外す）。水槽台を選ぶと上の水槽も一緒に移ります。中の生き物・水槽内レイアウト・設定はそのまま移ります。</p>
        <p class="gm-count"><b>${group.length}点</b>を選んでいます${where}</p>
        <div class="seg"><button data-act="room" ${group.length ? '' : 'disabled'}>同じ部屋の物を全部選ぶ</button><button data-act="clear" ${group.length ? '' : 'disabled'}>選択を解除</button></div>
        <div class="seg"><button data-act="cancel">やめる</button><button data-act="next" class="primary" ${group.length ? '' : 'disabled'}>次へ：移す先を決める</button></div>`;
      return;
    }
    const cur = this.getFloor();
    const floors = this.getFloorOrder().map((f) => `<button data-act="floor" data-v="${f}" class="${f === cur ? 'active' : ''}">${this.floorLabel(f)}</button>`).join('');
    const ng = (k) => (this.status ?? []).filter((r) => r === k).length;
    const msg = !this.slots
      ? '置きたい場所（まとまりの中心）をタップしてください'
      : this._ready
        ? `${this.floorLabel(cur)}へ ${group.length}点を移築できます（費用はかかりません）`
        : `<b class="bip-ng">赤い物は置けません</b>${ng('wall') ? `・壁や床の外にかかる ${ng('wall')}点` : ''}${ng('overlap') ? `・ほかの物と重なる ${ng('overlap')}点` : ''}。場所か向きを変えてください`;
    this.panelEl.innerHTML = `<h3>🚚 まとめて移築（${group.length}点）</h3>
      <p class="note">移す先の階を選び、置きたい場所をタップします。互いの位置と向きはそのまま保ちます。</p>
      <div class="seg wrap">${floors}</div>
      <div class="seg"><button data-act="turn" data-v="1">⟲ 90°</button><button data-act="turn" data-v="-1">⟳ 90°</button></div>
      <p class="note">${msg}</p>
      <div class="seg"><button data-act="back">← 選び直す</button><button data-act="cancel">やめる</button><button data-act="commit" class="primary" ${this._ready ? '' : 'disabled'}>ここに移築する</button></div>`;
  }

  _act(act, v) {
    if (act === 'cancel') return this.end();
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

  // ---- タップ -----------------------------------------------------------------

  _ray(e) {
    const r = this.dom.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.sceneMgr.camera);
  }

  _onDown = (e) => {
    if (!this.active) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.pts.set(e.pointerId, true);
    // 2本目の指が触れた操作はタップにしない（カメラの操作）
    this.tap = this.pts.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), slop: e.pointerType === 'mouse' ? TAP.slop.mouse : TAP.slop.touch } : null;
  };

  _onCancel = (e) => {
    this.pts.delete(e.pointerId);
    this.tap = null;
  };

  _onUp = (e) => {
    if (!this.pts.delete(e.pointerId) || !this.active) return;
    const t = this.tap;
    this.tap = null;
    if (!t || t.id !== e.pointerId || e.target !== this.dom) return;
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > t.slop || performance.now() - t.t > TAP.ms) return;
    this._ray(e);
    if (this.phase === 'pick') {
      const floor = this.getFloor();
      for (const h of this.raycaster.intersectObjects(this.manager.getPickables(), true)) {
        const root = this.manager.findRoot(h.object);
        if (root && root.userData.floor === floor) return this._toggle(root);
      }
      return;
    }
    const p = this.raycaster.ray.intersectPlane(this.plane, new THREE.Vector3());
    if (!p) return;
    this.anchor = { x: Math.round(p.x / SNAP) * SNAP, z: Math.round(p.z / SNAP) * SNAP };
    this._update();
  };
}
