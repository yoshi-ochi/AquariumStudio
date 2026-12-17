import * as THREE from 'three';
import { BUILD_SHAPES, normalizeSpec, customDef, volumeOf } from '../tanks/customTanks.js';
import { TankManager } from '../tanks/tankManager.js';
import { cannotRenovate, specOf, renovationCost, isChanged, fitSpot, previewLayout, applyRenovation } from '../tanks/renovate.js';
import { localBoxes } from '../tanks/renovateLayout.js';
import { tankCapacity, usedCapacity } from '../expedition/tankLife.js';
import { coin, coinText } from '../ui/currency.js';
import { askConfirm } from '../ui/dialog.js';
import { LOCALE, t } from '../i18n/i18n.js';

const OK = 0x4cd18a;
const NG = 0xff6b6b;
const LABEL = { w: t('幅'), d: t('奥行'), h: t('高さ') };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * 改修工事のパネル（館内レイアウト編集で建造水槽を選び「🛠 改修工事」）。
 * スライダーで寸法を決めると、新しい大きさの枠（置ければ緑・ぶつかれば赤）と、費用・レイアウトの収まりを出す。
 * 「改修する」→ 確認の画面 → 確定。確定までは水槽を変えない。
 */
export class Renovator {
  constructor({ sceneMgr, manager, hall, economy, panelEl, toast, onCommit, onEnd }) {
    Object.assign(this, { sceneMgr, manager, hall, economy, panelEl, toast, onCommit, onEnd });
    this.tank = null;
    this.outline = new THREE.Box3Helper(new THREE.Box3(), OK);
    this.outline.material.depthTest = false;
    this.outline.renderOrder = 999;
    this.outline.visible = false;
    sceneMgr.scene.add(this.outline);
    panelEl.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (b && this.tank) this._act(b.dataset.act);
    });
    panelEl.addEventListener('input', (e) => {
      const k = e.target.dataset.rv;
      if (!k || !this.tank) return;
      this.spec = normalizeSpec({ ...this.spec, [k]: e.target.value });
      e.target.parentElement.querySelector('output').textContent = `${this.spec[k]}cm`;
      this._update(false);
    });
  }

  get active() {
    return !!this.tank;
  }

  open(tank) {
    const why = cannotRenovate(this.manager, tank);
    if (why) return this.toast(why, { error: true });
    this.close();
    this.tank = tank;
    this.from = specOf(tank);
    this.spec = { ...this.from, ...(this.from.pts && { pts: this.from.pts.map((p) => [...p]) }) };
    this.boxes = localBoxes(this.manager.interiorItems(tank), this.manager.contentsOf(tank));
    this.panelEl.hidden = false;
    document.body.classList.add('renovating');
    this._update(true);
  }

  close() {
    if (!this.tank) return;
    this.tank = null;
    this.outline.visible = false;
    this.panelEl.hidden = true;
    this.panelEl.innerHTML = '';
    document.body.classList.remove('renovating');
    this.onEnd?.();
  }

  /** 今の入力での見積もり */
  _estimate() {
    const tank = this.tank;
    const def = customDef(this.spec);
    const changed = isChanged(this.from, this.spec);
    const spot = fitSpot({ manager: this.manager, tank, def, fits: (d, rot, x, z) => this.hall._fits(d, rot, x, z, tank) });
    const cost = renovationCost(this.from, this.spec);
    const layout = previewLayout(this.manager, tank, this.spec, this.boxes);
    const cap = tankCapacity(def);
    const used = usedCapacity(tank);
    return { def, changed, spot, cost, layout, cap, used, money: this.economy.canAfford(cost.total) };
  }

  _update(rerender) {
    const e = (this.est = this._estimate());
    const tank = this.tank;
    const at = e.spot ?? { x: tank.position.x, z: tank.position.z };
    const { hx, hz } = TankManager.footprintHalf(e.def, tank.rotation.y);
    const y = tank.position.y;
    this.outline.box.min.set(at.x - hx, y, at.z - hz);
    this.outline.box.max.set(at.x + hx, y + e.def.size.h, at.z + hz);
    this.outline.material.color.set(e.spot ? OK : NG);
    this.outline.visible = e.changed;
    if (rerender) this.render();
    else this._renderInfo();
  }

  render() {
    const tank = this.tank;
    const s = this.spec;
    const L = BUILD_SHAPES[s.shape].limits;
    const keys = s.shape === 'cylinder' ? ['w', 'h'] : s.shape === 'poly' ? ['h'] : ['w', 'd', 'h'];
    const sliders = keys.map((k) => `<label class="slider"><span>${s.shape === 'cylinder' && k === 'w' ? t('直径') : LABEL[k]}</span><input type="range" data-rv="${k}" min="${L[k][0]}" max="${L[k][1]}" step="5" value="${s[k]}"><output>${s[k]}cm</output></label>`).join('');
    const name = tank.userData.name ? `${esc(tank.userData.name)}（${this.manager.defOf(tank).name}）` : this.manager.defOf(tank).name;
    this.panelEl.innerHTML = `<h3>${t('🛠 改修工事')}</h3>
      <p class="note">${t('{0}の寸法を変えます。生き物・水槽内の物・見た目の設定はそのまま移し、新しい大きさに合わせて並べ直します。{1}', [name, s.shape === 'poly' ? t('自由形は輪郭を変えられません（高さだけ）。') : ''])}</p>
      ${sliders}
      <div class="rv-info"></div>
      <div class="seg"><button data-act="cancel">${t('やめる')}</button><button data-act="commit" class="primary">${t('改修する')}</button></div>`;
    this._renderInfo();
  }

  _renderInfo() {
    const info = this.panelEl.querySelector('.rv-info');
    const btn = this.panelEl.querySelector('[data-act="commit"]');
    if (!info) return;
    const e = this.est;
    const vol = Math.round(volumeOf(this.spec) * 1000).toLocaleString(LOCALE);
    const lines = [`<b>${e.def.name}</b> ${t('・ 水量 {0}L ・ 収容枠 {1} / {2}', [vol, e.used, e.cap])}`];
    if (e.used > e.cap) lines.push(`<b class="bip-ng">${t('過密になります')}</b>${t('（展示はそのまま。過密のあいだ生き物の幸福度が下がります）')}`);
    if (!e.changed) lines.push(t('スライダーで新しい寸法を決めてください'));
    else {
      lines.push(`${t('費用')} <b>${coin(e.cost.total)}</b>${t('（{0}工事費 {1}）', [e.cost.diff ? t('建造費の差額 {0} ＋ ', [coin(e.cost.diff)]) : '', coin(e.cost.work)])}`);
      lines.push(!e.spot ? `<b class="bip-ng">${t('まわりの壁・ほかの物とぶつかります')}</b>${t('。寸法を変えるか、水槽を動かしてから改修してください')}` : e.spot.moved ? t('ぶつからないよう、水槽を {0}cm ずらして建て直します', [Math.round(e.spot.moved * 100)]) : t('今の場所のまま建て直します'));
      const n = this.manager.interiorItems(this.tank).length;
      const out = e.layout.plan.dropped.size;
      if (n) lines.push(out ? t('水槽内の物 {0} 個を並べ直し、収まらない {1} 個は代金 {2} を返します', [n, out, coin(e.layout.refund)]) : t('水槽内の物 {0} 個は、すべて新しい大きさに収めます', [n]));
      if (!e.money) lines.push(`<b class="bip-ng">${t('コインが足りません')}</b>`);
    }
    info.innerHTML = lines.map((l) => `<p class="note">${l}</p>`).join('');
    btn.disabled = !e.changed || !e.spot || !e.money;
    btn.textContent = e.changed ? t('改修する {0}', [coinText(e.cost.total)]) : t('改修する');
  }

  async _act(act) {
    if (act === 'cancel') return this.close();
    if (act !== 'commit' || this.busy) return;
    const e = this._estimate();
    if (!e.changed || !e.spot || !e.money) return;
    const tank = this.tank;
    const out = e.layout.plan.dropped.size;
    this.busy = true;
    const ok = await askConfirm({
      title: t('改修工事'),
      text: t('{0} → {1}\n費用 {2}（{3}工事費 {4}）{5}{6}', [this.manager.defOf(tank).name, e.def.name, coinText(e.cost.total), e.cost.diff ? t('差額 {0} ＋ ', [coinText(e.cost.diff)]) : '', coinText(e.cost.work), out ? t('\n収まらない水槽内の物 {0} 個は撤去して、代金 {1} を返します', [out, coinText(e.layout.refund)]) : '', e.used > e.cap ? t('\n過密になります') : '']),
      ok: t('改修する'),
    });
    this.busy = false;
    if (!ok || this.tank !== tank) return;
    if (!this.economy.spend(e.cost.total)) return this.toast(t('コインが足りません'), { error: true });
    const r = applyRenovation({ manager: this.manager, tank, newSpec: this.spec, spot: e.spot });
    if (r.refund) this.economy.earn(r.refund);
    this.toast(t('改修しました：{0}{1}', [r.tank.userData.name ?? customDef(this.spec).name, r.dropped ? t('（収まらない {0} 個の代金 {1} を返しました）', [r.dropped, coinText(r.refund)]) : '']));
    this.close();
    this.onCommit?.(r.tank);
  }
}
