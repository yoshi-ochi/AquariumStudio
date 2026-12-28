import { confirmAttr } from '../ui/confirmClick.js';
import { ib, tabIb } from '../ui/iconBtn.js';
import * as THREE from 'three';
import { buildObject, disposeObject } from '../tanks/tankBuilder.js';
import { BUILD_SHAPES, customDef, normalizeSpec, registerCustom, validPoly, volumeOf } from '../tanks/customTanks.js';
import { SHAPE_SPECS } from '../tanks/shapeSpecs.js';
import { specSliders, fieldValue, syncSpecSliders, SHAPE_NOTE } from '../ui/specSliders.js';
import { ComboGesture, ShapeCombo } from '../tanks/shapeCombo.js';
import { ComboFloor } from './comboFloor.js';
import { comboAct, comboEditHtml, comboError, comboInput, comboNote, comboToolsHtml, FULL_TEXT, polyModeHtml } from '../ui/comboPanel.js';
import { tankCapacity } from '../expedition/tankLife.js';
import { coin as yen } from '../ui/currency.js';
import { LOCALE, t } from '../i18n/i18n.js';

/**
 * 館内でその場に水槽を設計して建造する。
 *   四角：床をドラッグして範囲を決める / 円形：中心からドラッグして半径を決める / 自由形：床に四角と円を重ねて領域を選ぶ（tanks/shapeCombo.js）か、床をタップして角を置く
 *   トンネル・十字トンネル・円窓・見上げ型：寸法はパネルで決め、床をタップ（ドラッグ）した所に置く
 * 形の選択肢はアイテムの「水槽を建造する」（ui/buildView.js）と同じ。10cm の格子に合わせ、高さはパネルで決める。確定するとその位置に設置する。
 */
const GRID = 0.1; // m
const ICONS = { box: 'shapeBox', cylinder: 'shapeCyl', poly: 'shapePoly', tunnel: 'shapeTunnel', cross: 'shapeCross', disc: 'shapeDisc', up: 'shapeUp' };
const QUARTER = Math.PI / 2;
const snap = (v) => Math.round(v / GRID) * GRID;

export class BuildInPlace {
  constructor({ sceneMgr, cameraCtl, manager, economy, hall, toast, panelEl, onPlaced }) {
    Object.assign(this, { sceneMgr, cameraCtl, manager, economy, hall, toast, panelEl, onPlaced });
    this.dom = sceneMgr.renderer.domElement;
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.active = false;
    this.shape = 'box';
    this.height = 60;
    this.rect = null; // { a: [x,z], b: [x,z] }
    this.pts = []; // 自由形の角（ワールド座標）
    this.polyMode = 'combo'; // 自由形の描き方：図形を重ねる（combo）か、角を置く（pts）
    this.gesture = new ComboGesture(new ShapeCombo(), GRID * 100);
    this.floor = new ComboFloor(sceneMgr.scene);
    this.spec = null; // 寸法をパネルで決める形（shapeSpecs.js）の仕様
    this.at = null; // その形を置く位置 [x,z]
    this.rotY = 0;
    this.ghost = null;
    this.helper = new THREE.Box3Helper(new THREE.Box3(), 0x4cd18a);
    this.helper.material.depthTest = false;
    this.helper.renderOrder = 999;
    this.helper.visible = false;
    this.marks = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff8a1f, depthTest: false }));
    this.marks.renderOrder = 999;
    this.marks.visible = false;
    sceneMgr.scene.add(this.helper, this.marks);

    this.dom.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointerdown', this._onSecond, true);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    panelEl.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (b) this._act(b.dataset.act, b.dataset.v);
    });
    panelEl.addEventListener('input', (e) => {
      if (comboInput(this.gesture.combo, e.target)) return this._update(false);
      const k = e.target.dataset.bip;
      if (k) {
        this.spec = normalizeSpec({ ...this.spec, [k]: fieldValue(this.spec, k, e.target.value) });
        // ほかの寸法で範囲が変わる。並びが変わるとき（ドームが入る・入らない）はパネルごと作り直す
        return this._update(!syncSpecSliders(this.panelEl, this.spec, 'data-bip', (f) => f));
      }
      if (e.target.dataset.field !== 'bip-height') return;
      this.height = Number(e.target.value);
      e.target.parentElement.querySelector('output').textContent = `${this.height}cm`;
      this._update(false);
    });
  }

  setActive(v) {
    this.active = v;
    this.panelEl.hidden = !v;
    if (!v) {
      this._clear();
      this._endDrag();
    } else this.render();
  }

  /** 床に図形を重ねて作っているところか */
  get _combo() {
    return this.shape === 'poly' && this.polyMode === 'combo' ? this.gesture.combo : null;
  }

  // ---- 設計中の水槽 -----------------------------------------------------------

  /** 今の入力の仕様と設置位置。形になっていなければ null */
  get _plan() {
    if (this.spec) return this.at && { spec: this.spec, x: this.at[0], z: this.at[1], rotY: this.rotY };
    if (this.shape === 'box') {
      if (!this.rect) return null;
      const [ax, az] = this.rect.a;
      const [bx, bz] = this.rect.b;
      const w = Math.round(Math.abs(bx - ax) * 100);
      const d = Math.round(Math.abs(bz - az) * 100);
      if (w < 20 || d < 20) return null;
      const spec = normalizeSpec({ shape: 'box', w, d, h: this.height });
      return { spec, x: (ax + bx) / 2, z: (az + bz) / 2, rotY: 0 };
    }
    if (this.shape === 'cylinder') {
      if (!this.rect) return null;
      const [ax, az] = this.rect.a;
      const [bx, bz] = this.rect.b;
      const dia = Math.round((2 * Math.hypot(bx - ax, bz - az)) / GRID) * GRID;
      if (dia < 0.3) return null;
      return { spec: normalizeSpec({ shape: 'cylinder', w: Math.round(dia * 100), h: this.height }), x: ax, z: az, rotY: 0 };
    }
    if (this._combo) {
      const spec = this._combo.spec(this.height);
      return spec && { spec, x: this._combo.outline.x / 100, z: this._combo.outline.z / 100, rotY: 0 };
    }
    if (this.pts.length < 3) return null;
    const units = this.pts.map(([x, z]) => [Math.round(x / GRID), Math.round(z / GRID)]);
    const spec = normalizeSpec({ shape: 'poly', h: this.height, pts: units });
    if (!validPoly(spec)) return null;
    const xs = units.map((p) => p[0]);
    const zs = units.map((p) => p[1]);
    return { spec, x: ((Math.min(...xs) + Math.max(...xs)) / 2) * GRID, z: ((Math.min(...zs) + Math.max(...zs)) / 2) * GRID, rotY: 0 };
  }

  _clear() {
    this.rect = this.at = null;
    this.pts = [];
    this.gesture.combo.clear();
    this.floor.clear();
    this._setGhost(null);
    this.marks.visible = false;
  }

  _setGhost(def, x = 0, z = 0, rotY = 0) {
    if (this.ghost) {
      this.sceneMgr.scene.remove(this.ghost);
      disposeObject(this.ghost);
      this.ghost = null;
    }
    this.helper.visible = false;
    if (!def) return;
    this.ghost = buildObject(def);
    this.ghost.position.set(x, 0, z);
    this.ghost.rotation.y = rotY;
    this.sceneMgr.scene.add(this.ghost);
    this.helper.box.setFromObject(this.ghost);
    this.helper.material.color.set(this._valid(def, rotY, x, z) ? 0x4cd18a : 0xff6b6b);
    this.helper.visible = true;
  }

  _valid(def, rotY, x, z) {
    return this.hall._fits(def, rotY, x, z) && this.economy.canAfford(def.price);
  }

  /** 入力が変わったら見本とパネルを更新（rerender=false でも見本は作り直す）。live：図形を動かしている間は、床の図だけにして見本を出さない */
  _update(rerender = true, live = false) {
    if (this._combo) this.floor.show(this._combo);
    const plan = live ? null : this._plan;
    this._setGhost(plan ? customDef(plan.spec) : null, plan?.x, plan?.z, plan?.rotY);
    // 自由形の途中は、置いた角を線で見せる
    if (this.shape === 'poly' && !this._combo && this.pts.length) {
      const p = this.pts.map(([x, z]) => new THREE.Vector3(x, 0.03, z));
      if (this.pts.length >= 3) p.push(p[0]);
      this.marks.geometry.dispose();
      this.marks.geometry = new THREE.BufferGeometry().setFromPoints(p.length > 1 ? p : [p[0], p[0].clone().setY(0.4)]);
      this.marks.visible = true;
    } else this.marks.visible = false;
    if (rerender) this.render();
    else this._renderInfo();
  }

  // ---- パネル -----------------------------------------------------------------

  render() {
    const seg = Object.entries(BUILD_SHAPES).map(([k, s]) => `<button data-act="shape" data-v="${k}" class="${this.shape === k ? 'active' : ''}">${tabIb(ICONS[k], s.label)}</button>`).join('');
    if (this.spec) {
      this.panelEl.innerHTML = `<div class="seg wrap">${seg}</div>
      <p class="note">${SHAPE_NOTE[this.shape]}</p>
      <p class="note">${t('寸法を決めて、置く所の床をタップします（ドラッグで動かせます）。視点は2本指で動かせます。')}</p>
      ${specSliders(this.spec, 'slider', (k) => `data-bip="${k}"`)}
      <div class="bip-info"></div>
      <div class="seg"><button data-act="turn">${ib('rotL', t('90°回す'))}</button><button data-act="build" class="primary">${ib('hammer', t('建造して設置'))}</button></div>`;
      return this._renderInfo();
    }
    const height = (L) => `<label class="slider">${t('高さ')}<input type="range" data-field="bip-height" min="${L[0]}" max="${L[1]}" step="5" value="${this.height}"><output>${this.height}cm</output></label>`;
    if (this._combo) {
      this.panelEl.innerHTML = `<div class="seg wrap">${seg}</div>${polyModeHtml(this.polyMode, 'seg')}${comboToolsHtml(this.gesture.tool, 'seg')}
      <p class="note">${comboNote(this.gesture.tool)}${t('視点は2本指で動かせます。')}</p>
      ${comboEditHtml(this._combo, { slider: 'slider', row: 'seg' })}${height(BUILD_SHAPES.poly.limits.h)}
      <div class="bip-info"></div>
      <div class="seg"><button data-act="build" class="primary">${ib('hammer', t('建造して設置'))}</button></div>`;
      return this._renderInfo();
    }
    const how = {
      box: t('床をドラッグして水槽の範囲を決めます（10cm単位）。視点は2本指で動かせます。'),
      cylinder: t('水槽の中心から外へドラッグして、円の大きさを決めます（直径10cm単位）。視点は2本指で動かせます。'),
      poly: t('床をタップして水槽の角を順に置きます（10cm単位）。最後の角と最初の角は自動でつながります。'),
    }[this.shape];
    const L = BUILD_SHAPES[this.shape].limits.h;
    const max = BUILD_SHAPES[this.shape].limits.w;
    const size = max ? `<p class="note">${t('最大 {0}m{1}・高さ {2}m まで', [max[1] / 100, this.shape === 'cylinder' ? t('（直径）') : `×${BUILD_SHAPES.box.limits.d[1] / 100}m`, L[1] / 100])}</p>` : `<p class="note">${t('最大 10m×10m・高さ {0}m まで', [L[1] / 100])}</p>`;
    this.panelEl.innerHTML = `<div class="seg wrap">${seg}</div>${this.shape === 'poly' ? polyModeHtml(this.polyMode, 'seg') : ''}
      <p class="note">${how}</p>${size}
      ${height(L)}
      <div class="bip-info"></div>
      <div class="seg">${this.shape === 'poly' ? `<button data-act="undo" ${this.pts.length ? '' : 'disabled'}>${ib('undo', t('1つ戻す'))}</button>` : ''}<button data-act="clear" ${confirmAttr({ title: t('クリア'), text: t('床に描いた形をすべて消して、最初から描き直します。'), ok: t('すべて消す') })} ${this._plan || this.pts.length ? '' : 'disabled'}>${ib('eraser', t('やり直す'))}</button><button data-act="build" class="primary">${ib('hammer', t('建造して設置'))}</button></div>`;
    this._renderInfo();
  }

  _renderInfo() {
    const info = this.panelEl.querySelector('.bip-info');
    const btn = this.panelEl.querySelector('[data-act="build"]');
    if (!info) return;
    const plan = this._plan;
    if (!plan) {
      info.innerHTML = `<p class="note">${this._combo ? comboError(this._combo) : this.shape === 'poly' && this.pts.length >= 3 ? t('辺が交差しています。1つ戻すかやり直してください') : this.spec ? t('まだ置く所が決まっていません') : t('まだ形が決まっていません')}</p>`;
      btn.disabled = true;
      return;
    }
    const def = customDef(plan.spec);
    const fits = this.hall._fits(def, plan.rotY, plan.x, plan.z);
    const money = this.economy.canAfford(def.price);
    info.innerHTML = `<p class="note"><b>${def.name}</b> ${t('・ 水量 {0}L ・ 収容枠 {1}', [Math.round(volumeOf(plan.spec) * 1000).toLocaleString(LOCALE), tankCapacity(def)])}<br>${t('建造費')} <b>${yen(def.price)}</b>${fits ? '' : ` ${t('・')} <b class="bip-ng">${this._why(def)}</b>`}${money ? '' : ` ${t('・')} <b class="bip-ng">${t('資金が足りません')}</b>`}</p>`;
    btn.disabled = !fits || !money;
  }

  /** 置けない理由 */
  _why(def) {
    return def.lookUp ? t('見上げ型は、真下の階に解放済みの部屋がある所にだけ置けます（1階と地下には置けません）') : t('床からはみ出しています');
  }

  _act(act, v) {
    if (act === 'shape') {
      if (v === this.shape) return;
      this.shape = v;
      this._clear();
      this.rotY = 0;
      this.spec = SHAPE_SPECS[v] ? normalizeSpec({ shape: v, ...SHAPE_SPECS[v].first }) : null;
    } else if (act === 'poly-mode') {
      if (v === this.polyMode) return;
      this._clear();
      this.polyMode = v;
    } else if (comboAct(this.gesture, act, v)) {
      // 図形の操作は comboPanel.js が済ませている
    } else if (act === 'turn') {
      this.rotY = (this.rotY + QUARTER) % (Math.PI * 2);
    } else if (act === 'clear') this._clear();
    else if (act === 'undo') this.pts.pop();
    else if (act === 'build') return this._build();
    this._update();
  }

  _build() {
    const plan = this._plan;
    if (!plan) return;
    const def = customDef(plan.spec);
    if (!this.hall._fits(def, plan.rotY, plan.x, plan.z)) return this.toast(this._why(def), { error: true });
    if (!this.economy.spend(def.price)) return this.toast(t('コインが足りません'), { error: true });
    registerCustom(plan.spec);
    const obj = this.manager.add(def.id, { x: plan.x, z: plan.z, rotY: plan.rotY });
    this.manager.refreshElevations();
    this.toast(t('{0} を建造して設置しました', [def.name]));
    this._clear();
    this.render();
    this.onPlaced?.(obj);
  }

  // ---- 床の操作 ---------------------------------------------------------------

  _hit(e) {
    const r = this.dom.getBoundingClientRect();
    const p = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(p, this.sceneMgr.camera);
    const out = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.plane, out)) return null;
    return this._combo ? [out.x * 100, out.z * 100] : [snap(out.x), snap(out.z)]; // 図形を重ねるときは cm のまま（格子には shapeCombo.js が合わせる）
  }

  /** 2本目の指が触れたら、描きかけの図形をやめて視点の操作に任せる（OrbitControls より先に受ける） */
  _onSecond = (e) => {
    if (!this.active || e.isPrimary || !this.dragging || e.target !== this.dom) return;
    if (this._combo) this.gesture.cancel();
    else this.rect = null;
    this.down = null;
    this._endDrag();
    this._update();
  };

  _endDrag() {
    if (!this.dragging) return;
    this.dragging = false;
    this.cameraCtl.setEnabled(true);
  }

  _onDown = (e) => {
    if (!this.active || !e.isPrimary || e.button !== 0) return;
    this.down = { x: e.clientX, y: e.clientY };
    if (this.shape === 'poly' && !this._combo) return;
    const h = this._hit(e);
    if (!h) return;
    if (this._combo) {
      this.gesture.down(h);
      if (this.gesture.tool === 'pick') return; // 領域を選ぶときのドラッグは、視点の操作
      this.cameraCtl.setEnabled(false);
      return void (this.dragging = true);
    }
    this.cameraCtl.setEnabled(false);
    this.dragging = true;
    if (this.spec) this.at = h;
    else this.rect = { a: h, b: h };
    this._update(false);
  };

  _onMove = (e) => {
    if (!this.active || !this.dragging || !e.isPrimary) return;
    const h = this._hit(e);
    if (this._combo) {
      const r = h && this.gesture.move(h, this._far(e));
      if (r === 'full') this.toast(FULL_TEXT, { error: true });
      else if (r) this._update(false, true);
      return;
    }
    const last = this.spec ? this.at : this.rect?.b;
    if (!h || !last || (h[0] === last[0] && h[1] === last[1])) return;
    if (this.spec) this.at = h;
    else this.rect.b = h;
    this._update(false);
  };

  _far(e) {
    return !this.down || Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) >= 6;
  }

  _onUp = (e) => {
    if (!this.active || !e.isPrimary) return;
    if (this._combo) {
      const h = this.down && this._hit(e);
      const changed = h && this.gesture.up(h, this._far(e) || e.target !== this.dom);
      this.down = null;
      this._endDrag();
      if (changed) this._update();
      return;
    }
    const down = this.down;
    this.down = null;
    if (this.dragging) {
      this._endDrag();
      return this._update();
    }
    // 自由形：タップ（ほぼ動かさずに離した）で角を置く
    if (this.shape === 'poly' && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && e.target === this.dom) {
      const h = this._hit(e);
      const last = this.pts[this.pts.length - 1];
      if (!h || (last && last[0] === h[0] && last[1] === h[1]) || this.pts.length >= 40) return;
      this.pts.push(h);
      this._update();
    }
  };
}
