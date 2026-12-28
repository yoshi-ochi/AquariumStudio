import { confirmAttr } from './confirmClick.js';
import { ib, setIb } from './iconBtn.js';
import { BUILD_SHAPES, DRAW_GRID, normalizeSpec, customDef, registerCustom, volumeOf, validPoly } from '../tanks/customTanks.js';
import { tankCapacity } from '../expedition/tankLife.js';
import { coin as yen } from './currency.js';
import { SHAPE_SPECS } from '../tanks/shapeSpecs.js';
import { bindBuildGrid } from './buildGrid.js';
import { ComboGesture, ShapeCombo } from '../tanks/shapeCombo.js';
import { bindComboGrid, GRID_SNAP, paintCombo } from './comboGrid.js';
import { comboAct, comboEditHtml, comboError, comboInput, comboNote, comboToolsHtml, FULL_TEXT, polyModeHtml } from './comboPanel.js';
import { specSliders, fieldValue, syncSpecSliders, SHAPE_NOTE as NOTE } from './specSliders.js';
import { LOCALE, t } from '../i18n/i18n.js';

const fieldKey = (k) => `build-${k}`;

/** 水槽建造：形と寸法を決めて水槽を作り、在庫に加える */
export class BuildView {
  constructor({ economy, inventory, toast, onChange }) {
    Object.assign(this, { economy, inventory, toast, onChange });
    this.spec = normalizeSpec({ shape: 'box', w: 90, h: 45, d: 45 });
    this.pts = []; // 描いている頂点（10cm単位、キャンバスの格子座標）
    this.polyMode = 'combo'; // 「自由に描く」の描き方：図形を重ねる（combo）か、角を置く（pts）
    this.gesture = new ComboGesture(new ShapeCombo(), GRID_SNAP);
    this.height = 60;
    this.built = null;
  }

  /** 今の入力で作る水槽の仕様。描画中で形になっていなければ null */
  get _spec() {
    if (this.spec.shape !== 'poly') return this.spec;
    if (this.polyMode === 'combo') return this.gesture.combo.spec(this.height);
    const s = normalizeSpec({ shape: 'poly', h: this.height, pts: this.pts });
    return s.pts.length >= 3 && validPoly(s) ? s : null;
  }

  _summary() {
    const spec = this._spec;
    if (!spec && this.polyMode === 'combo') return `<small>${comboError(this.gesture.combo)}</small>`;
    if (!spec) return this.pts.length >= 3 ? `<em class="gs-alert">${t('辺が交差しています。1つ戻すかクリアしてください')}</em>` : `<small>${t('格子をタップして、水槽の輪郭の角を3つ以上置いてください')}</small>`;
    const def = customDef(spec);
    return `<b>${def.name}</b><small>${t('水量 {0}L ・ 収容枠 {1}', [Math.round(volumeOf(spec) * 1000).toLocaleString(LOCALE), tankCapacity(def)])}</small><small>${t('建造費')} <b>${yen(def.price)}</b></small>`;
  }

  html() {
    const s = this.spec;
    const shapes = Object.entries(BUILD_SHAPES).map(([k, v]) => `<button data-act="build-shape" data-id="${k}" class="${s.shape === k ? 'active' : ''}">${v.label}</button>`).join('');
    const note = NOTE[s.shape] ? `<p class="gs-empty">${NOTE[s.shape]}</p>` : '';
    const combo = this.polyMode === 'combo';
    const canvas = `<canvas data-grid class="bd-canvas" width="${DRAW_GRID.w * 8}" height="${DRAW_GRID.d * 8}" aria-label="${t('水槽の形を描く格子')}"></canvas>`;
    const height = `<label class="bd-slider"><span>${t('高さ')}</span><input type="range" data-field="build-height" min="${BUILD_SHAPES.poly.limits.h[0]}" max="${BUILD_SHAPES.poly.limits.h[1]}" step="5" value="${this.height}"><output>${this.height}cm</output></label>`;
    const draw = s.shape !== 'poly' ? '' : polyModeHtml(this.polyMode, 'sp-seg bd-mode') + (combo ? `${comboToolsHtml(this.gesture.tool, 'sp-seg')}<p class="gs-empty">${comboNote(this.gesture.tool)}</p>${canvas}${comboEditHtml(this.gesture.combo, { slider: 'bd-slider', row: 'gs-btns' })}${height}` : `<p class="gs-empty">${t('上から見た形です。細い線が10cm、太い線が50cm（最大 {0}×{1}m）。押すと角を置き、ドラッグで動かせます。角は50cmの交点に吸い付き、同じ所で1.2秒押したままにすると自由に動かせます。最後の角と最初の角は自動で閉じます。', [DRAW_GRID.w / 10, DRAW_GRID.d / 10])}</p>
      ${canvas}
      <div class="gs-btns"><button data-act="build-undo" ${this.pts.length ? '' : 'disabled'}>${ib('undo', t('1つ戻す'))}</button><button data-act="build-clear" ${confirmAttr({ title: t('クリア'), text: t('置いた角をすべて消して、最初から描き直します。'), ok: t('すべて消す') })} ${this.pts.length ? '' : 'disabled'}>${ib('eraser', t('クリア'))}</button></div>
      ${height}`);
    const sliders = s.shape === 'poly' ? '' : specSliders(s, 'bd-slider', (k) => `data-field="${fieldKey(k)}"`);
    const spec = this._spec;
    const price = spec ? customDef(spec).price : 0;
    const done = this.built ? `<div class="gs-row"><div class="gs-info"><b>${t('{0} を建造しました', [this.built.name])}</b><small>${t('所持数 {0}', [this.inventory.count(this.built.id)])}</small></div><button data-act="place" data-id="${this.built.id}" class="primary">${ib('enter', t('設置'))}</button></div>` : '';
    return `<button data-act="build-back">${ib('back', t('アイテムへ'))}</button>
      <p class="gs-empty">${t('形と寸法を自由に決めて、水槽を特注で建造します。完成した水槽は所持品に入ります。')}</p>
      <div class="sp-seg">${shapes}</div>
      ${note}${draw}${sliders}
      <div class="st-sum bd-sum">${this._summary()}</div>
      <button data-act="build-make" class="primary tv-wide" ${spec && this.economy.canAfford(price) ? '' : 'disabled'}>${ib('hammer', t('建造する'), spec ? yen(price) : '')}</button>
      ${done}`;
  }

  /** スライダーは再描画せずに数値と見積もりを更新する */
  input(el) {
    if (comboInput(this.gesture.combo, el)) {
      const root = el.closest('.gs-list');
      paintCombo(root.querySelector('canvas[data-grid]'), this.gesture.combo);
      return this._refresh(root);
    }
    const k = el.dataset.field?.replace('build-', '');
    if (k === 'height') {
      this.height = Number(el.value);
      el.parentElement.querySelector('output').textContent = `${this.height}cm`;
    } else if (['w', 'd', 'h', 'r', 'R', 'rad'].includes(k)) {
      this.spec = normalizeSpec({ ...this.spec, [k]: fieldValue(this.spec, k, el.value) });
      // ほかの寸法で範囲が変わる。並びが変わるとき（ドームが入る・入らない）は画面ごと作り直す
      if (!syncSpecSliders(el.closest('.gs-list'), this.spec, 'data-field', fieldKey)) return this.onChange?.();
    } else return;
    this._refresh(el.closest('.gs-list'));
  }

  _refresh(list) {
    list.querySelector('.bd-sum').innerHTML = this._summary();
    const spec = this._spec;
    const price = spec ? customDef(spec).price : 0;
    const btn = list.querySelector('[data-act="build-make"]');
    setIb(btn, 'hammer', t('建造する'), spec ? yen(price) : '');
    btn.disabled = !spec || !this.economy.canAfford(price);
  }

  /** 格子の描き込みと、角のドラッグ（50cm の交点に吸着、1.2秒止めるとフリー。buildGrid.js） */
  afterRender(root) {
    const c = root.querySelector('canvas[data-grid]');
    if (c && this.polyMode === 'combo') bindComboGrid(c, this.gesture, { onChange: () => this.onChange?.(), onFull: () => this.toast(FULL_TEXT, { error: true }) });
    else if (c) bindBuildGrid(c, { pts: this.pts, isValid: () => !!this._spec || this.pts.length < 3, onChange: () => this.onChange?.() });
  }

  act(act, id) {
    if (act === 'build-shape') {
      this.spec = id === 'poly' ? { shape: 'poly' } : SHAPE_SPECS[id] ? normalizeSpec({ shape: id, ...SHAPE_SPECS[id].first }) : normalizeSpec({ ...this.spec, w: this.spec.w ?? 90, h: this.spec.h ?? 45, d: this.spec.d ?? 45, shape: id });
      return true;
    }
    if (act === 'poly-mode') return (this.polyMode = id), true;
    if (comboAct(this.gesture, act, id)) return true;
    if (act === 'build-undo') return this.pts.pop(), true;
    if (act === 'build-clear') return (this.pts = []), true;
    if (act !== 'build-make') return false;
    const spec = this._spec;
    if (!spec) return true;
    const price = customDef(spec).price;
    if (!this.economy.spend(price)) {
      this.toast(t('コインが足りません'), { error: true });
      return true;
    }
    const def = registerCustom(spec);
    this.inventory.add(def.id);
    this.built = def;
    this.toast(t('{0} を建造しました', [def.name]));
    return true;
  }
}
