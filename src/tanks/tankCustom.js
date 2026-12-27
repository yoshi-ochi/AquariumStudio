import { ib, tabIb, dotIb } from '../ui/iconBtn.js';
import * as THREE from 'three';
import { ROCK_SHAPES } from './interiorBuilder.js';
import { CATEGORY, CATEGORY_LABELS } from './tankData.js';
import { EMBED_RATIO_MIN, EMBED_RATIO_MAX } from '../room/embed.js';
import { normalizeLook, PALETTE, FRAME_COLORS } from './tankLook.js';
import { SAND_TYPES } from './sandLook.js';
import { LIGHT_TYPES } from './tankLightData.js';
import { flowSection } from './tankFlowUi.js';
import { landSection, poolLandSection } from './landUi.js';
import { standSection } from './standUi.js';
import { floorLabel } from '../building/blueprint.js';
import { canRenovate } from './renovate.js';
import { specOf, pointCount, LEVELS } from '../flora/floraBuilder.js';
import { levelLabel, snapLevel } from './waterLevel.js';
import { waterSection, setWaterLevel, refreshWaterNote } from './waterControl.js';
import { coin as yen } from '../ui/currency.js';
import { t as tr } from '../i18n/i18n.js';
import { byCount } from '../decor/decorData.js';

/** 塗る面のタブのアイコン（ui/iconsAct.js） */
const FACE_ICONS = { back: 'faceBack', left: 'faceLeft', right: 'faceRight', bottom: 'faceBottom' };

const cm = (v) => Math.round(v * 100);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** スライダー1行（data-param で onAction(`param-${name}`, obj, value) に届く） */
function slider(name, label, min, max, step, value, fmt) {
  return `<label class="slider">${label}<input type="range" data-param="${name}" data-fmt="${fmt}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${format(fmt, value)}</output></label>`;
}
const fmtLen = (m) => (m >= 1 ? `${Math.round(m * 10) / 10} m` : `${Math.round(m * 100)} cm`);
export function format(fmt, v) {
  v = Number(v);
  if (fmt === 'cm') return `${Math.round(v * 100)} cm`;
  if (fmt === 'm') return `${v.toFixed(2)} m`;
  if (fmt === '%') return `${Math.round(v * 100)}%`;
  if (fmt.startsWith('sz:')) {
    // 生き物オブジェの大きさ（sz:最小:最大。段階に丸める）
    const [, a, b] = fmt.split(':').map(Number);
    return fmtLen(a + (b - a) * (Math.round(v * (LEVELS - 1)) / (LEVELS - 1)));
  }
  if (fmt === 'water') return levelLabel(v); // 水位（0〜100%、5%刻み）
  if (fmt === 'lv') return `${Math.round(v / 0.2)} / 20`; // 水槽ライトの光量の段階
  return `${v}`;
}

/**
 * 選択中オブジェクトの詳細パネル・ハイライト・画面上ギズモ。
 * 操作は onAction(action, obj, value) に委ねる。
 * パネルの追加セクション：岩肌ブラシ（ライブロック）、成長（サンゴ・流木・海藻）、壁埋め込み（水槽・館内編集時）
 */
export class TankCustomizer {
  constructor({ scene, camera, panelEl, gizmoEl, getDef, onAction, getGrowMode, getFloraRadius, stairsTo, getSkins, getDecorLeft, getAppeal }) {
    Object.assign(this, { scene, camera, panelEl, gizmoEl, getDef, onAction, getGrowMode, getFloraRadius, stairsTo, getSkins, getDecorLeft, getAppeal });
    // 水位のスライダーはここで処理する（詳細パネルと編集シートの「見た目」タブのどちらからも onAction で届く）
    this.onAction = (action, obj, value) => (action === 'param-water-level' ? this._setWater(obj, value) : onAction(action, obj, value));
    this.selected = null;
    this.helper = null;
    this.allowEmbed = false;
    this.lookSide = 'back';
    this._box = new THREE.Box3();
    this._v = new THREE.Vector3();

    const click = (e) => {
      const btn = e.target.closest('button[data-action]');
      if (btn && this.selected) this.onAction(btn.dataset.action, this.selected);
    };
    panelEl.addEventListener('click', click);
    gizmoEl.addEventListener('click', click);
    // 色の選択（バックスクリーン・ライト色）
    panelEl.addEventListener('input', (e) => {
      const input = e.target.closest('input[data-look]');
      if (input && this.selected) this.onAction(`look-color-${input.dataset.look}`, this.selected, input.value);
    });
    panelEl.addEventListener('input', (e) => {
      const input = e.target.closest('input[data-param]');
      if (!input || !this.selected) return;
      this.onAction(`param-${input.dataset.param}`, this.selected, Number(input.value));
      const out = input.parentElement.querySelector('output');
      if (out) out.textContent = format(input.dataset.fmt, input.value);
    });
  }

  select(obj) {
    if (this.selected === obj) return;
    this.deselect();
    this.selected = obj;
    this.helper = new THREE.BoxHelper(obj, 0xffb300);
    this.helper.material.depthTest = false;
    this.helper.renderOrder = 999;
    this.scene.add(this.helper);
    this.renderPanel();
    this.panelEl.hidden = false;
    this.gizmoEl.hidden = false;
    document.body.classList.add('has-selection'); // 詳細編集中はカタログを閉じる
    const isTank = this.getDef(obj.userData.defId).category === CATEGORY.TANK;
    this.gizmoEl.querySelectorAll('.only-tank').forEach((b) => (b.hidden = !isTank));
    this.syncLock();
  }

  /** ロック状態をギズモに反映（水槽内オブジェのみ表示） */
  syncLock() {
    const obj = this.selected;
    const inner = !!obj?.userData.interiorItem;
    const locked = !!obj?.userData.locked;
    this.gizmoEl.querySelectorAll('.only-interior').forEach((b) => (b.hidden = !inner));
    const btn = this.gizmoEl.querySelector('.lock-btn');
    if (btn) {
      btn.classList.toggle('active', locked);
      btn.querySelector('.shackle')?.setAttribute('d', locked ? 'M8 11V7a4 4 0 0 1 8 0v4' : 'M8 11V7a4 4 0 0 1 7.5-2');
      btn.setAttribute('aria-label', locked ? tr('ロック解除') : tr('ロック'));
    }
    this.gizmoEl.querySelectorAll('[data-action^="rotate"],[data-action="delete"]').forEach((b) => (b.disabled = locked));
    // 階段は撤去できない
    const fixed = !!(obj && this.getDef(obj.userData.defId).stairs);
    this.gizmoEl.querySelectorAll('[data-action="delete"]').forEach((b) => (b.hidden = fixed));
  }

  /** 水位を変える。生き物がいて 0% にできないときはスライダーを戻して知らせる */
  _setWater(tank, value) {
    const lv = setWaterLevel(tank, value);
    if (lv == null) return;
    for (const el of document.querySelectorAll('input[data-param="water-level"]')) el.value = lv;
    refreshWaterNote(tank, snapLevel(value) === 0 && lv > 0);
  }

  /** 高さのスライダーを動かしている間は、パネルを作り直さずサイズの表示だけ合わせる */
  syncSize() {
    const { size } = this.getDef(this.selected.userData.defId);
    this.panelEl.querySelector('[data-size]').textContent = [size.w, size.d, this.selected.userData.height ?? size.h].map(cm).join('×');
  }

  deselect() {
    if (!this.selected) return;
    this.selected = null;
    this.scene.remove(this.helper);
    this.helper.dispose();
    this.helper = null;
    this.panelEl.hidden = true;
    this.gizmoEl.hidden = true;
    document.body.classList.remove('has-selection');
  }

  /** デザイン（水槽台・説明プレート）：持っている数まで使える。増やすのは内装ガチャ */
  _skinSection(obj, def) {
    const cur = obj.userData.skin ?? null;
    const list = this.getSkins(def.skin);
    const btns = list.map((s) => {
      const on = (cur ?? list[0].id) === s.id;
      return `<button data-action="skin-${s.id}" class="${on ? 'active' : ''}" ${!on && s.left === 0 ? 'disabled' : ''}><i class="chip" style="background:${s.chip}"></i>${esc(s.name)}${s.left == null ? '' : ` ×${s.left}`}</button>`;
    }).join('');
    return `<div class="section"><h4>${tr('デザイン')}</h4><div class="seg wrap">${btns}</div><small class="note">${byCount() ? tr('内装ガチャで当たった数だけ使えます。別のデザインに変えると戻ります') : tr('内装ガチャでデザインが増えます')}</small></div>`;
  }

  /** 階段：上下の階へ移動するボタン */
  _stairsSection(obj) {
    const go = (dir) => {
      const to = this.stairsTo?.(obj.userData.floor, dir);
      return `<button data-action="stairs-${dir}" ${to == null ? 'disabled' : ''}>${ib(dir, to == null ? (dir === 'up' ? tr('上の階なし') : tr('下の階なし')) : tr('{0}へ', [floorLabel(to)]), to == null ? '–' : floorLabel(to))}</button>`;
    };
    return `<div class="actions">${go('up')}${go('down')}</div>`;
  }

  renderPanel() {
    const obj = this.selected;
    if (!obj) return;
    const def = this.getDef(obj.userData.defId);
    const { w, h, d } = def.size;
    const isTank = def.category === CATEGORY.TANK;
    const deg = ((Math.round(THREE.MathUtils.radToDeg(obj.rotation.y)) % 360) + 360) % 360;
    const where = obj.userData.interiorItem ? tr('水槽内') : floorLabel(obj.userData.floor);
    this.panelEl.innerHTML = `
      <h3>${obj.userData.name ? `${esc(obj.userData.name)}<small> ${def.name}</small>` : def.name}</h3>
      <div class="cat">${CATEGORY_LABELS[def.category]} · ${where}${obj.userData.embed ? tr(' · 壁に埋め込み中') : ''}</div>
      <dl>
        <dt>${tr('サイズ')}</dt><dd><span data-size>${cm(w)}×${cm(d)}×${cm(obj.userData.landH ?? obj.userData.height ?? h)}</span>cm</dd>
        <dt>${tr('回転')}</dt><dd>${deg}°</dd>
        ${def.unlock === 'gacha' && byCount() ? `<dt>${tr('在庫')}</dt><dd>×${this.getDecorLeft(def)}</dd>` : `<dt>${tr('価格')}</dt><dd>${yen(def.price)}</dd>`}
        ${isTank && this.getAppeal ? `<dt>${tr('集客')}</dt><dd>${Math.round(this.getAppeal(obj) * 10) / 10}</dd>` : ''}
      </dl>
      <div class="actions">
        ${obj.userData.interiorItem ? `<button data-action="lock">${obj.userData.locked ? ib('unlock', tr('ロック解除')) : ib('lock', tr('ロック'))}</button>` : ''}
        <button data-action="rotate-left">${ib('rotL', tr('左回転'))}</button>
        <button data-action="rotate-right">${ib('rotR', tr('右回転'))}</button>
        ${isTank ? `<button data-action="tank-edit" class="primary">${ib('tankFish', tr('水槽を編集'))}</button><button data-action="interior">${ib('tankIn', tr('水槽内編集'))}</button>` : ''}
        ${isTank ? `<button data-action="share" title="${tr('URL で水槽を見せる（LINE・インスタなど）')}">${ib('share', tr('この水槽を共有'))}</button>` : ''}
        ${isTank && !def.atrium && this.allowEmbed ? `<button data-action="copy" title="${tr('サイズ・見た目・水槽内レイアウトを複製（展示生物は除く）')}">${ib('copy', tr('コピー'))}</button>` : ''}
        ${this.allowEmbed && isTank && canRenovate(def) && !obj.userData.embed ? `<button data-action="renovate" title="${tr('水槽の寸法（幅・奥行・高さ・通路の半径など）を変える')}">${ib('resize', tr('改修工事'))}</button>` : ''}
        ${this.allowEmbed && !obj.userData.interiorItem && !def.stairs && !def.atrium ? `<button data-action="group-move" title="${tr('複数の物を、位置関係を保ったまま別の場所・別の階へ移す')}">${ib('truck', tr('まとめて移築'))}</button>` : ''}
        ${def.stairs ? '' : `<button data-action="delete" class="danger">${ib('trash', tr('撤去'))}</button>`}
        ${this.allowEmbed && !obj.userData.interiorItem && !def.stairs ? `<button data-action="group-remove" class="danger" title="${tr('水槽などを複数選んで、一度に撤去する')}">${ib('trashAll', tr('まとめて撤去'))}</button>` : ''}
      </div>
      ${def.stairs ? this._stairsSection(obj) : ''}
      ${def.heightRange ? standSection(obj, def, slider) : ''}
      ${def.skin && this.getSkins ? this._skinSection(obj, def) : ''}
      ${isTank && this.allowEmbed && !def.atrium && !def.lookUp && def.shape !== 'cross' ? this._embedSection(obj) : ''}
      ${isTank ? waterSection(obj, slider) : ''}
      ${obj.userData.interiorItem && obj.userData.locked ? `<p class="note">${tr('ロック中です。「ロック解除」で移動・回転・編集ができます（解除できるのは1つだけ。ほかの物は自動でロックされます）')}</p>` : `
      ${def.shape === 'liveRock' && obj.userData.interiorItem && !obj.userData.locked ? this._rockShapeSection(obj) : ''}
      ${def.shape === 'land' ? landSection(obj, def, slider) : ''}
      ${def.flora && this.getGrowMode ? this._floraSection(obj, def) : def.growth && this.getGrowMode ? this._growthSection(obj) : ''}`}
      ${obj.userData.interiorItem && !obj.userData.locked && !def.flora && def.shape !== 'land' ? `<div class="section"><h4>${tr('埋め込み')}</h4>${slider('item-sink', tr('沈める'), 0, 0.9, 0.05, obj.userData.sink ?? 0, '%')}<small class="note">${tr('底砂・底面・下の岩へ沈めます。壁や底から出た部分は見えなくなります')}</small></div>` : ''}
      ${def.bubbles ? `<div class="section"><h4>${tr('泡の量')}</h4>${slider('bubbles', tr('泡'), 0, 1, 0.05, obj.userData.bubbles ?? 0.5, '%')}</div>` : ''}`;
  }

  /** 底砂（あり・なし・種類・厚さ）、砂なしの底面の色、底に映る光の模様 */
  _sandSection(obj, look) {
    const s = look.sand;
    const base = obj.getObjectByName('sand')?.userData.sandBase;
    const depth = s.depth ?? base?.h ?? 0.03;
    const maxD = Math.max(0.1, (obj.userData.interior?.waterTop ?? 0.4) * 0.4);
    const types = SAND_TYPES.map((t) => `<button data-action="look-sandtype-${t.id}" class="${s.type === t.id ? 'active' : ''}"><i class="chip" style="background:${t.color}"></i>${t.label}</button>`).join('');
    return `<div class="section"><h4>${tr('底砂')}</h4>
      <div class="seg"><button data-action="look-sand-on" class="${s.on ? 'active' : ''}">${tabIb('sand', tr('砂あり'))}</button><button data-action="look-sand-off" class="${s.on ? '' : 'active'}">${tabIb('sandOff', tr('砂なし'))}</button></div>
      ${s.on ? `<div class="seg wrap">${types}</div>${slider('sand-depth', tr('厚さ'), 0.005, maxD, 0.005, Math.min(depth, maxD), 'cm')}` : `<p class="note">${tr('底面の色は「バックスクリーン・底面」の「底面」で選べます。')}</p>`}
      <div class="seg"><button data-action="look-caustics" class="${look.caustics ? 'active' : ''}">${ib('caustics', tr('底のゆらめく光'), look.caustics ? 'ON' : 'OFF')}</button></div>${look.caustics && !look.light.on ? `<small class="note">${tr('水紋は水槽ライトを付けているときに映ります')}</small>` : ''}
      </div>`;
  }

  /** 水槽の見た目の設定（水槽の編集シートの「見た目」タブで使う） */
  lookHtml(obj) {
    const def = this.getDef(obj.userData.defId);
    return this._lookSection(obj, def);
  }

  _lookSection(obj, def) {
    const look = normalizeLook(obj.userData.look);
    const hasBottom = def.shape === 'box' || def.shape === 'cylinder' || def.shape === 'poly';
    const sides = [...(['cylinder', 'tunnel', 'cross', 'disc'].includes(def.shape) ? [['back', tr('背面')]] : [['back', tr('背面')], ['left', tr('左側面')], ['right', tr('右側面')]]), ...(hasBottom ? [['bottom', tr('底面')]] : [])];
    if (!sides.some(([k]) => k === this.lookSide)) this.lookSide = 'back';
    const cur = look[this.lookSide];
    const tab = ([k, label]) => {
      const s = look[k];
      const chip = `<i class="chip" style="background:${s.color};opacity:${Math.max(0.15, s.alpha)}"></i>`;
      return `<button data-action="look-side-${k}" class="${this.lookSide === k ? 'active' : ''}">${tabIb(FACE_ICONS[k], label, chip)}</button>`;
    };
    const swatches = PALETTE.map(
      (c) => `<button class="swatch${c === cur.color ? ' on' : ''}" style="background:${c}" data-action="look-swatch-${c}" aria-label="${c}"></button>`,
    ).join('');
    const frameSw = FRAME_COLORS.map(
      (c) => `<button class="swatch big${c === look.frameColor ? ' on' : ''}" style="background:${c}" data-action="look-framecolor-${c}" aria-label="${c}"></button>`,
    ).join('');
    return `${waterSection(obj, slider)}<div class="section"><h4>${tr('バックスクリーン・底面（色と透明度）')}</h4>
      <div class="seg">${sides.map(tab).join('')}</div>
      <div class="palette">${swatches}</div>
      ${slider('side-alpha', tr('不透明度'), 0, 1, 0.05, cur.alpha, '%')}
      </div>
      <div class="section"><h4>${tr('フレーム')}</h4>
      <div class="seg">
        <button data-action="look-frame-on" class="${look.frame ? 'active' : ''}">${tabIb('frame', tr('フレームあり'))}</button>
        <button data-action="look-frame-off" class="${look.frame ? '' : 'active'}">${tabIb('frameOff', tr('フレームレス'))}</button>
      </div>
      ${look.frame ? `<div class="palette frames">${frameSw}</div>` : ''}
      </div>
      ${def.shape === 'box' || def.shape === 'cylinder' || def.shape === 'poly' ? this._sandSection(obj, look) : ''}
      ${def.shape === 'mammal' ? poolLandSection(look) : ''}
      ${flowSection(look, slider)}
      <div class="section"><h4>${tr('水槽ライト')}</h4>
      <div class="seg"><button data-action="look-light" class="${look.light.on ? 'active' : ''}">${ib('lamp', tr('水槽ライト'), look.light.on ? 'ON' : 'OFF')}</button></div>
      ${look.light.on ? `
      <div class="seg wrap">${LIGHT_TYPES.map((t) => `<button data-action="look-lighttype-${t.id}" class="${look.light.type === t.id ? 'active' : ''}">${t.label}</button>`).join('')}</div>
      <small class="note">${LIGHT_TYPES.find((t) => t.id === look.light.type).note}</small>
      <div class="look-row"><span>${tr('ライト色')}</span><input type="color" data-look="lightColor" value="${look.light.color}">
        <button data-action="look-lightpreset-#e8f4ff">${dotIb('#e8f4ff', tr('白'))}</button><button data-action="look-lightpreset-#7fb4ff">${dotIb('#7fb4ff', tr('青'))}</button><button data-action="look-lightpreset-#ffe2b0">${dotIb('#ffe2b0', tr('暖色'))}</button></div>
      ${slider('tanklight-intensity', tr('光量'), 0.2, 4, 0.2, look.light.intensity, 'lv')}<small class="note">${tr('光量が強いほど水紋が深くまで届く（n段階で水深 n m までほぼ届く）')}</small>` : ''}</div>`;
  }

  _embedSection(obj) {
    const e = obj.userData.embed;
    if (!e) {
      return `<div class="section"><h4>${tr('壁への埋め込み')}</h4>
        <button data-action="embed">${ib('embed', tr('近くの壁に埋め込む'))}</button></div>`;
    }
    return `<div class="section"><h4>${tr('壁への埋め込み')}</h4>
      ${slider('embed-ratio', tr('埋め込み'), EMBED_RATIO_MIN, EMBED_RATIO_MAX, 0.05, e.ratio, '%')}
      ${slider('embed-bottom', tr('設置高さ'), 0, 1.6, 0.02, e.bottom, 'm')}
      <div class="actions"><button data-action="unembed">${ib('unembed', tr('壁から外す'))}</button></div></div>`;
  }

  /** 岩の形（数種類から選ぶ・くじで変える） */
  _rockShapeSection(obj) {
    const cur = obj.userData.shape ?? 0;
    const btns = ROCK_SHAPES.map((sh, i) => `<button data-action="rockshape-${i}" class="${i === cur ? 'active' : ''}">${sh.label}</button>`).join('');
    return `<div class="section"><h4>${tr('岩の形')}</h4><div class="seg wrap">${btns}</div>
      <div class="actions"><button data-action="rockshape-random">${ib('dice', tr('別の形にする'))}</button></div></div>`;
  }

  /** 流木の編集（枝を増やす・伸ばす・太くする） */
  _growthSection(obj) {
    const mode = this.getGrowMode();
    const g = obj.userData.growth ?? {};
    const btn = (m, ic, label) => `<button data-action="grow-${m ?? 'off'}" class="${mode === m ? 'active' : ''}">${tabIb(ic, label)}</button>`;
    const how = { branch: tr('枝を生やしたい点から伸ばす方向へドラッグ'), trunk: tr('太くしたい枝・幹を上下にドラッグ'), extend: tr('伸ばしたい枝・幹を触って方向へドラッグ') }[mode] ?? tr('モードを選んで本体をドラッグ');
    return `<div class="section"><h4>${tr('成長：{0}', [how])}</h4>
      <div class="seg">${btn(null, 'stop', tr('オフ'))}${btn('branch', 'branch', tr('枝を増やす'))}${btn('extend', 'stretch', tr('伸ばす'))}${btn('trunk', 'thick', tr('太くする'))}</div>
      <div class="cat">${tr('パーツ {0} 本（幹＋枝）', [g.parts?.length ?? 4])}</div></div>`;
  }

  /**
   * 生き物オブジェ（サンゴ・ソフトコーラル・イソギンチャク・海藻・水草）。
   * 面に広がる種：ブラシで岩・砂・壁をなぞって広げる／消す。固着点から育つ種：「成長」で群体を大きくする。海藻は高さを伸ばせる
   */
  _floraSection(obj, def) {
    const spec = specOf(def);
    const g = obj.userData.growth;
    const mode = this.getGrowMode();
    const btn = (m, ic, label) => `<button data-action="grow-${m ?? 'off'}" class="${mode === m ? 'active' : ''}">${tabIb(ic, label)}</button>`;
    const size = spec.size ? slider('flora-size', spec.kind === 'grow' ? tr('成長') : tr('高さ'), 0, 1, 1 / (LEVELS - 1), g.s, `sz:${spec.size[0]}:${spec.size[1]}`) : '';
    if (spec.kind === 'grow') {
      return `<div class="section"><h4>${tr('成長：固着点から育つ')}</h4>${size}
        <div class="cat">${tr('{0}で {1}〜{2}', [spec.dim, fmtLen(spec.size[0]), fmtLen(spec.size[1])])}</div></div>`;
    }
    const how = mode === 'paint' ? tr('岩・砂・壁をなぞると、その面に広がります') : mode === 'erase' ? tr('なぞった所の個体を消します') : tr('ブラシを選んで、広げたい面をなぞる');
    const limit = spec.maxR ? tr('・群体の径は最大 {0}cm', [Math.round(spec.maxR * 200)]) : '';
    return `<div class="section"><h4>${tr('広げる：{0}', [how])}</h4>
      <div class="seg">${btn(null, 'stop', tr('オフ'))}${btn('paint', 'brush', tr('広げる'))}${btn('erase', 'eraser', tr('消す'))}</div>
      ${slider('flora-radius', tr('ブラシの太さ'), spec.gap, spec.gap * 10, spec.gap / 2, Math.min(spec.gap * 10, Math.max(spec.gap, this.getFloraRadius?.() ?? spec.gap * 2)), 'cm')}
      ${size}
      <div class="cat">${tr('個体 {0} / 最大 {1}{2}', [pointCount(g), spec.max, limit])}</div></div>`;
  }

  /** 毎フレーム：ハイライト更新とギズモの画面位置追従 */
  update() {
    if (!this.selected) return;
    this.helper.update();
    this._box.setFromObject(this.selected);
    const v = this._v.set((this._box.min.x + this._box.max.x) / 2, this._box.max.y, (this._box.min.z + this._box.max.z) / 2).project(this.camera);
    const visible = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    this.gizmoEl.style.visibility = visible ? 'visible' : 'hidden';
    // 上のバーと、下の詳細パネルに重ならない範囲に収める（top はギズモの下端）
    const half = this.gizmoEl.offsetWidth / 2 + 6;
    const min = (this.topBar ??= document.getElementById('top-bar')).getBoundingClientRect().bottom + this.gizmoEl.offsetHeight + 6;
    const max = this.panelEl.getBoundingClientRect().top - 6;
    this.gizmoEl.style.left = `${Math.min(Math.max(((v.x + 1) / 2) * window.innerWidth, half), window.innerWidth - half)}px`;
    this.gizmoEl.style.top = `${Math.max(min, Math.min(max, ((1 - v.y) / 2) * window.innerHeight - 10))}px`;
  }
}
