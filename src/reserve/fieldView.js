import { ib } from '../ui/iconBtn.js';
import * as THREE from 'three';
import { pixelRatio, QUALITY } from '../core/quality.js';
import { syncLife, updateLife } from '../expedition/tankLife.js';
import { dropSchools, setSchoolAvoid } from '../expedition/school/schoolLife.js';
import { setIntruder } from '../expedition/lifeIntruder.js';
import { threatsOf } from '../expedition/lifeBout.js';
import { lifeOf } from '../tanks/tankLod.js';
import { disposeObject } from '../tanks/tankBuilder.js';
import { setSwayTime } from '../flora/floraMaterial.js';
import { icon } from '../ui/icons.js';
import { scrollToTabs } from '../ui/creatureBrowser.js';
import { getParcel } from './reserveData.js';
import { getField, fieldInterior, fieldSchoolMax } from './fieldData.js';
import { buildFieldScene } from './fieldScenery.js';
import { FieldDive } from './fieldDive.js';
import { Nabura } from './fieldNabura.js';
import { Seabirds } from './fieldBirds.js';
import { buildIsle, isleWanted } from './fieldIsle.js';
import { seabirdOf } from './seabirdData.js';
import { getCreature } from '../expedition/creatureData.js';
import './field.css';
import { LOCALE, t as tr } from '../i18n/i18n.js';

/** スティックの半径(px)。これだけ倒すと最高速 */
const STICK_R = 46;
const num = (n) => Math.round(n).toLocaleString(LOCALE);

/**
 * 環境保護区のフィールド（全画面）。区画の海の中を泳いで見て回り、右上の「魚＋」で生き物を追加する。
 * 館内とは別のキャンバス・描画（漁法の再現 fishingScene.js と同じ作り）。開いている間、館内の 3D は描かれない（core/viewCover.js）。
 * 生き物は、水槽と同じ仕組み（tankLife.js）を 50m 四方の箱に当てはめて泳がせる。群れる魚はインスタンス描画（school/）。
 * 海鳥（生き物のデータに seabird がある種）は泳がせず、空を飛ばす（fieldBirds.js）。ナブラ（小魚が水面へ追い上げられた所）に集まる（fieldNabura.js）。
 * reserve：区画の生き物、panel：生き物の一覧の HTML と操作（reserveView.js の parcelHtml・act・input）
 */
export class FieldView {
  constructor(el, { reserve, panel }) {
    Object.assign(this, { el, reserve, panel });
    this.id = null;
    el.innerHTML = `<div class="rf-view"></div>
      <div class="rf-top"><button class="rf-back pill" type="button">${ib('back', tr('戻る'))}</button><b class="rf-name"></b><small class="rf-count"></small></div>
      <button class="rf-add" type="button" aria-label="${tr('生き物を追加')}">${icon('fishAdd', 28)}</button>
      <div class="walk-stick rf-stick" aria-label="${tr('移動スティック')}"><i></i></div>
      <div class="rf-rise"><button type="button" data-rise="1" aria-label="${tr('浮上')}">${ib('up', tr('浮上'))}</button><button type="button" data-rise="-1" aria-label="${tr('潜行')}">${ib('down', tr('潜行'))}</button></div>
      <p class="rf-hint">${tr('左のスティックで泳ぐ・画面をドラッグで向きを変える')}</p>
      <div class="rf-panel" hidden><header><b>${tr('生き物を追加')}</b><button class="rf-close" type="button" aria-label="${tr('閉じる')}">${ib('close', tr('閉じる'))}</button></header><div class="rf-list game-sheet-body"></div></div>`;
    this.$ = (s) => el.querySelector(s);
    this.$('.rf-back').addEventListener('click', () => this.close());
    this.$('.rf-add').addEventListener('click', () => this._panel(true));
    this.$('.rf-close').addEventListener('click', () => this._panel(false));
    this.$('.rf-list').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (b && !b.disabled && this.panel.act(b.dataset.act, b.dataset.id)) this._renderPanel(/^cg-(mode|genre)$/.test(b.dataset.act));
    });
    this.$('.rf-list').addEventListener('input', (e) => this.panel.input?.(e.target));
    reserve.addEventListener('change', () => this.isOpen && this._changed());
    window.addEventListener('resize', () => this.isOpen && this._resize());
  }

  get isOpen() {
    return !this.el.hidden;
  }

  /** 区画 id のフィールドに入る */
  open(id) {
    const f = getField(id);
    const p = getParcel(id);
    if (!f || !p || !this.reserve.isOpen(id)) return;
    if (this.isOpen) this.close();
    this.id = id;
    this.f = f;
    this.el.hidden = false;
    this.$('.rf-name').textContent = p.name;
    this._panel(false);
    const hint = this.$('.rf-hint');
    hint.style.animation = 'none';
    void hint.offsetWidth;
    hint.style.animation = '';

    // キャンバスは入るたびに作る（出るときに描画（WebGL）ごと手放すため）
    const canvas = document.createElement('canvas');
    this.$('.rf-view').replaceChildren(canvas);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !QUALITY.low });
    this.renderer.setPixelRatio(pixelRatio());
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.08, 400);
    const seed = [...id].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7) % 9973;
    this.stage = buildFieldScene(f, seed);
    // 生き物の入れ物：水槽と同じ形の情報（interior）を持たせ、tankLife.js にそのまま渡す
    const tank = (this.tank = new THREE.Group());
    tank.userData = {
      uid: seed,
      creatures: {},
      interior: fieldInterior(f),
      field: { schoolMax: fieldSchoolMax(), footing: this.stage.footing, waterAt: this.stage.waterAt },
    };
    this.stage.scene.add(tank);
    this.nabura = new Nabura(this.stage, f, tank, seed);
    this.birds = new Seabirds(this.stage, this.nabura, seed);
    this.dive ??= new FieldDive(this.$('.rf-view'), this.camera);
    this.dive.camera = this.camera;
    this.dive.start({ depth: f.depth, solids: this.stage.solids, heightAt: this.stage.heightAt, view: f.start, startY: f.startY });
    this._bindStick();
    this._resize();
    this._changed();
    this.clock = new THREE.Clock();
    this.avoidAt = 0;
    this.faced = false;
    this.renderer.setAnimationLoop(() => this._frame());
  }

  close() {
    if (!this.isOpen) return;
    this.el.hidden = true;
    this.renderer.setAnimationLoop(null);
    dropSchools(this.tank);
    disposeObject(this.tank);
    this._setIsle(false);
    this.birds.dispose();
    this.nabura.dispose();
    this.stage.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // この画面だけの描画（WebGL）を手放す
    this.$('.rf-view').replaceChildren();
    this.renderer = this.stage = this.tank = this.birds = this.nabura = null;
    this._releaseStick?.();
    this.dive.keys.clear();
    this.id = null;
    this.onClose?.();
  }

  /** 区画の生き物が変わった：泳いでいるモデルと数の表示・一覧を合わせる */
  _changed() {
    const list = this.reserve.creaturesOf(this.id);
    const sig = JSON.stringify(list) + JSON.stringify(this.demo ?? null);
    if (sig !== this.sig || !this.tank.getObjectByName('life')) {
      this.sig = sig;
      // 海鳥は泳がせず、空へ
      const swim = {};
      const fly = [];
      for (const [id, n] of Object.entries(list)) {
        const c = getCreature(id);
        if (seabirdOf(c)) fly.push({ kind: c.seabird, n: Math.min(n, 60), span: c.span, color: c.birdColor });
        else swim[id] = n;
      }
      this.tank.userData.creatures = swim;
      this._setIsle(isleWanted(this.f, Object.keys(swim)));
      syncLife(this.tank);
      const scenery = Object.entries(this.f.birds ?? {}).map(([kind, n]) => ({ kind, n })); // 景色の鳥（断崖）
      this.birds.set([...fly, ...scenery, ...(this.demo ?? [])]);
    }
    const kinds = Object.keys(list).length;
    this.$('.rf-count').textContent = kinds ? tr('{0}種 {1}匹', [kinds, num(this.reserve.count(this.id))]) : tr('生き物はまだいません');
    if (!this.$('.rf-panel').hidden) this._renderPanel();
  }

  /** 陸の無い海域の浮島（陸で暮らす生き物がいる間だけ。fieldIsle.js） */
  _setIsle(on) {
    if (on === !!this.isle) return;
    const { scene, solids, footing } = this.stage;
    if (on) {
      this.isle = buildIsle(this.f, this.tank.userData.uid);
      scene.add(this.isle.group);
      solids.push(this.isle.solid);
    } else {
      solids.splice(solids.indexOf(this.isle.solid), 1);
      this.isle.dispose();
      this.isle = null;
    }
    this.tank.userData.field.footing = this.isle?.footing ?? footing;
  }

  _panel(on) {
    if (on) this._releaseStick?.(); // 一覧の間はスティックと ▲▼ を隠すので、押したままにしない
    this.$('.rf-panel').hidden = !on;
    this.el.classList.toggle('panel-open', on);
    if (on) this._renderPanel();
  }

  /** find：一覧のタブを切り替えたとき（一覧の先頭から見せる） */
  _renderPanel(find = false) {
    const list = this.$('.rf-list');
    const top = list.scrollTop;
    list.innerHTML = this.panel.html(this.id);
    if (find) scrollToTabs(list, top);
    else list.scrollTop = top;
  }

  _resize() {
    const w = this.el.clientWidth;
    const h = this.el.clientHeight;
    if (!w || !h || !this.renderer) return;
    this.renderer.setPixelRatio(pixelRatio());
    this.renderer.setSize(w, h, false);
    this.dive.setAspect(w / h);
    this.stage.scene.traverse((o) => o.userData.setPixel?.(this.renderer.getPixelRatio() * (h / 700)));
  }

  _frame() {
    const dt = Math.min(this.clock.getDelta(), 0.1);
    const time = this.clock.elapsedTime;
    if (!this.faced) this._faceSchool();
    this.dive.update(dt);
    this.stage.update(time, this.camera);
    this.dive.above = this.stage.above;
    setSwayTime(time); // 海藻・ソフトコーラルの揺れ
    updateLife(this.tank, time);
    // 泳いでいる人は捕食者：群れ・魚は、近づく速さに応じて逃げる（位置と速度は 10 回/秒だけ伝える。水の上にいる間は伝えない）。
    // 人が近くにいないときは、ナブラを起こす見えない大きな魚から逃げる（fieldNabura.js）。マグロ・カジキなど狩りをする魚からも逃げる（lifeBout.js）
    const { pos: p, vel: v } = this.dive;
    const at = this.stage.above ? null : [p.x, p.y, p.z, v.x, v.y, v.z];
    const hunters = threatsOf(lifeOf(this.tank)?.userData.ctx);
    const threat = this.nabura.update(dt, time, at, hunters);
    if (time - this.avoidAt > 0.1) {
      this.avoidAt = time;
      setSchoolAvoid(this.tank, threat ? [threat, ...hunters] : hunters);
      setIntruder(this.tank, at);
    }
    this.birds.update(dt, time);
    this.renderer.render(this.stage.scene, this.camera);
  }

  /** 入ったとき、いちばん数の多い群れの前に出る（広い海で小さな魚が見つからないことがないように）。先に操作したら動かさない */
  _faceSchool() {
    if (this.f.land) return this._faceAnimal();
    const s = lifeOf(this.tank)?.userData.ctx?.schools?.().sort((a, b) => b.n - a.n)[0];
    if (!s && (this.f.coast || this.isle) && !this.tank.children.some((o) => o.name === 'lifeSchool')) return this._faceAnimal(); // 群れがいなければ、陸や流氷にいる生き物
    if (s && this.dive.idle) this.dive.face(s);
    // 群れの計算の最初の結果は、重いときは数秒かかる。群れがいる間は届くまで待つ
    if (s || !this.dive.idle || !this.tank.children.some((o) => o.name === 'lifeSchool')) this.faced = true;
  }

  /**
   * 陸域：入ったとき、陸にいる生き物がいれば、いちばん大きいものを水の側の少し上から見る（小さな生き物が見つからないことがないように）。
   * いなければ、浜と水ぎわが見える最初の視点（f.start）のまま。L字の陸の海域は、水が南東にあるので南東から見る
   */
  _faceAnimal() {
    const group = lifeOf(this.tank);
    if (group && group.userData.ctx.last === null) return; // 1回動かすまで位置が決まらない
    this.faced = true;
    const ashore = (group?.children ?? []).filter((o) => o.position.y > this.f.depth);
    const fish = ashore.sort((a, b) => b.userData.motion.L - a.userData.motion.L)[0];
    if (!fish || !this.dive.idle) return;
    const { x, y, z } = fish.position;
    const d = fish.userData.motion.L * 1.8 + 2.5;
    const [sx, sz] = this.f.land ? [-0.85, 0.5] : [0.7, 0.7];
    this.dive.look([x + d * sx, Math.max(this.f.depth + 0.9, y + d * 0.3), z + d * sz], [x, y, z]);
  }

  /** 開発用：海鳥の種ができるまで、型だけで飛ばして試す（例：demoBirds({ plunge: 6, gull: 8, shearwater: 10 })。{} で消す） */
  demoBirds(kinds) {
    this.demo = Object.entries(kinds).map(([kind, n]) => ({ kind, n }));
    this._changed();
  }

  /** 開発用：風速を決めたままにする（m/s。null で時間につれて変わる風に戻す） */
  setWind(u) {
    this.stage.weather.fixed = u;
  }

  /** 左下のスティックと、右下の浮上・潜行ボタン（押している間だけ） */
  _bindStick() {
    if (this._stickBound) return;
    this._stickBound = true;
    const base = this.$('.rf-stick');
    const knob = base.querySelector('i');
    let id = null;
    let cx = 0;
    let cy = 0;
    const set = (x, y) => {
      const d = Math.hypot(x, y);
      const k = d > STICK_R ? STICK_R / d : 1;
      [x, y] = [x * k, y * k];
      knob.style.transform = `translate(${x}px, ${y}px)`;
      const m = Math.hypot(x, y) / STICK_R;
      const g = m < 0.12 ? 0 : (m - 0.12) / 0.88 / (m || 1); // 中心付近は遊び
      this.dive.stick = { x: (x / STICK_R) * g, y: (y / STICK_R) * g };
    };
    // 押している指の「離した」が届かないこと（押したまま一覧を開く・戻る、iPhone の割り込みなど）があるので、
    // 前の指がもう押さえていなければ新しいタッチで取り直す（でないとスティックが効かないままになる）
    base.addEventListener('pointerdown', (e) => {
      if (id !== null && id !== e.pointerId && base.hasPointerCapture?.(id)) return;
      id = e.pointerId;
      const r = base.getBoundingClientRect();
      [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
      try {
        base.setPointerCapture(id);
      } catch { /* 合成したイベントなど */ }
      base.classList.add('on');
      set(e.clientX - cx, e.clientY - cy);
      e.preventDefault();
    });
    base.addEventListener('pointermove', (e) => e.pointerId === id && set(e.clientX - cx, e.clientY - cy));
    const release = () => {
      id = null;
      base.classList.remove('on');
      knob.style.transform = '';
      if (this.dive) [this.dive.stick, this.dive.rise] = [{ x: 0, y: 0 }, 0];
    };
    this._releaseStick = release;
    // 離した知らせは画面のどこに届いても受け取る（つまみが指を受け取った・掴み直しに失敗したときも、離せば止まる）。
    // 手放した知らせ（lostpointercapture）は、スティック自身が手放したときだけ（つまみから移ったときのものは数えない）
    const end = (e) => id !== null && e.pointerId === id && release();
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, end, true);
    base.addEventListener('lostpointercapture', (e) => e.target === base && end(e));
    // iPhone で指の知らせが欠けても、画面から指が全部離れたら止める
    for (const t of ['touchend', 'touchcancel']) addEventListener(t, (e) => id !== null && e.touches.length === 0 && release(), true);
    for (const b of this.el.querySelectorAll('.rf-rise button')) {
      const stop = () => (this.dive.rise = 0);
      b.addEventListener('pointerdown', (e) => {
        this.dive.rise = Number(b.dataset.rise);
        e.preventDefault();
      });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, stop);
    }
  }
}
