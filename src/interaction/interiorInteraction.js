import * as THREE from 'three';
import { isFloraMode, floraItem, floraHit, floraStroke, brushRadius, resetFloraTargets } from './floraBrush.js';
import { conformFlora } from '../flora/floraSurface.js';
import { InteriorHistory } from './interiorHistory.js';
import { specOf, fitToDepth, encodeNormal } from '../flora/floraBuilder.js';
import { floorAt } from '../tanks/tankClip.js';
import { boreTop } from '../tanks/tunnelShape.js';
import { getDef } from '../tanks/tankData.js';
import { REFUND_RATE } from '../management/stageData.js';
import { createBrushCursor } from '../interior/brushCursor.js';
import { ROCK_SHAPES } from '../tanks/interiorBuilder.js';
import { isLand, fitLand, seatLand, snapLand } from '../tanks/landItem.js';
import { askConfirm } from '../ui/dialog.js';
import { clampPoly } from '../tanks/polyInside.js';
import { LOCALE, t } from '../i18n/i18n.js';

const CLICK_TOLERANCE = 5; // px
const ROTATE_STEP = Math.PI / 4;
const EMBED = 0.12; // 岩などを他のオブジェの上に積むとき、少し沈めてかみ合わせる割合（高さ比）

/**
 * 水槽内モードの操作。座標はすべて水槽ローカルで扱う。
 * - 移動先は「他の水槽内オブジェの表面」または「底砂の面」へのレイキャスト → 積み上げ可能
 * - 中心点は水槽の内側にクランプするが、はみ出した部分はシェーダーでクリップされる
 * - 高さ（Y）は制限しない。「埋め込み」（userData.sink：高さに対する割合）で、置いた面（底砂・底のガラス・他の物）へ沈められる
 */
export class InteriorInteraction {
  constructor({ sceneMgr, cameraCtl, manager, economy, customizer, toast, onPlacementChange, onChanged, onExitRequest, onGrowChange, onHistory }) {
    Object.assign(this, { sceneMgr, cameraCtl, manager, economy, customizer, toast, onPlacementChange, onChanged, onExitRequest, onGrowChange });
    // 巻き戻し（最大10手）
    this.history = new InteriorHistory({ manager, economy, onChange: (h) => onHistory?.(h) });
    this.dom = sceneMgr.renderer.domElement;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.plane = new THREE.Plane();
    this.tank = null;
    this.placing = null; // { def, ghost, helper, valid }
    this.drag = null;
    this.down = null;

    // 生き物オブジェのブラシの輪
    this.cursor = createBrushCursor();
    sceneMgr.scene.add(this.cursor);
    this._n = new THREE.Vector3();

    // 編集モード：生き物オブジェは 'paint'（ブラシで広げる）/ 'erase'（消す）、流木は 'branch' / 'extend' / 'trunk'
    this.growMode = null;
    this.growing = null; // { item, flora | wood, dirty }
    this.floraRadius = 0.06; // ブラシの半径（m）

    this.dom.addEventListener('pointerdown', this._onDown, { capture: true });
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
    window.addEventListener('keydown', this._onKey);
  }

  get enabled() {
    return !!this.tank;
  }

  /**
   * 水槽内編集を開く。置いた物はその場でロックされ、編集できるのはロックを解除した1つだけ
   * （以前の保存で解除されたままの物も、開いたときにロックする）
   */
  attach(tank) {
    this.tank = tank;
    for (const item of this.manager.interiorItems(tank)) item.userData.locked = true;
    this.history.reset(tank);
  }

  detach() {
    this.setGrowMode(null);
    this.cancelPlacement();
    this.customizer.deselect();
    this.history.reset(null);
    this.tank = null;
  }

  // ---- ロック・巻き戻し -----------------------------------------------------

  /** ロックする／解除する。解除すると、同じ水槽のほかの物はすべてロックされる（解除できるのは1つだけ） */
  setLocked(item, locked) {
    if (!item?.userData.interiorItem) return;
    if (!locked) for (const o of this.manager.interiorItems(this.tank ?? item.parent?.parent)) if (o !== item) o.userData.locked = true;
    item.userData.locked = locked;
    if (locked) {
        this.setGrowMode(null);
    }
    this.customizer.syncLock();
    this.customizer.renderPanel();
  }

  /** 水槽内レイアウトをクリアする（全部撤去。払い戻しあり、元に戻せる） */
  async clearLayout() {
    const items = this.manager.interiorItems(this.tank);
    if (!items.length) return this.toast(t('水槽内に物がありません'));
    const refund = items.reduce((s, it) => s + Math.floor(getDef(it.userData.defId).price * REFUND_RATE), 0);
    const ok = await askConfirm({ title: t('水槽内レイアウトをクリア'), text: t('水槽内のオブジェ {0} 個をすべて撤去します（払い戻し {1}コイン）。\n「↶ 戻す」で元に戻せます。', [items.length, refund.toLocaleString(LOCALE)]), ok: t('すべて撤去する'), danger: true });
    if (!ok || !this.tank) return;
    this.cancelPlacement();
    this.setGrowMode(null);
    this.customizer.deselect();
    this.history.record(t('レイアウトのクリア'));
    for (const it of items) this.manager.removeInterior(it);
    this.economy.earn(refund);
    this.history.charge(-refund);
    this.toast(t('水槽内レイアウトをクリアしました（{0}コイン払い戻し）', [refund.toLocaleString(LOCALE)]));
    this.onChanged?.();
  }

  /** 1手戻す（ボタン・Ctrl+Z） */
  undo() {
    if (!this.enabled || this.drag || this.growing) return;
    this.cancelPlacement();
    this.setGrowMode(null);
    this.customizer.deselect();
    const label = this.history.undo();
    if (!label) return this.toast(t('戻せる操作はありません'));
    this.toast(t('「{0}」を戻しました', [label]));
    this.onChanged?.();
  }

  // ---- 幾何 -----------------------------------------------------------------

  _setPointer(e) {
    const r = this.dom.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.sceneMgr.camera);
  }

  _items(exclude) {
    return this.manager.interiorItems(this.tank).filter((c) => c !== exclude);
  }

  /** ポインタ下の設置面（水槽ローカル座標）。他オブジェの表面 > 底砂の面。n：その面の向き（水槽ローカル・ポインタ側） */
  _surfaceHit(exclude) {
    const hits = this.raycaster.intersectObjects(this._items(exclude), true);
    let world = hits[0]?.point ?? null;
    let n = null;
    if (hits[0]?.face) {
      const h = hits[0];
      const m = new THREE.Matrix4().copy(h.object.matrixWorld);
      if (h.instanceId !== undefined && h.object.isInstancedMesh) {
        const im = new THREE.Matrix4();
        h.object.getMatrixAt(h.instanceId, im);
        m.multiply(im);
      }
      n = h.face.normal.clone().transformDirection(m);
      if (n.dot(this.raycaster.ray.direction) > 0) n.negate(); // 裏から当たったら手前側へ向ける
      n.transformDirection(new THREE.Matrix4().copy(this.tank.matrixWorld).invert());
    }
    if (!world && this.tank.userData.interior.tunnel) {
      // トンネルのアーチ（ガラス上面）
      const glass = [];
      this.tank.getObjectByName('body').traverse((o) => o.userData.tunnelGlass && glass.push(o));
      world = this.raycaster.intersectObjects(glass, false)[0]?.point ?? null;
    }
    if (!world) {
      const I = this.tank.userData.interior;
      const p0 = this.tank.localToWorld(new THREE.Vector3(0, I.floorY, 0));
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.tank.getWorldQuaternion(new THREE.Quaternion()));
      this.plane.setFromNormalAndCoplanarPoint(up, p0);
      world = this.raycaster.ray.intersectPlane(this.plane, new THREE.Vector3());
    }
    if (!world) return null;
    const local = this.tank.worldToLocal(world.clone());
    local.n = n ?? new THREE.Vector3(0, 1, 0);
    return local;
  }

  /** 中心を水槽の内側にクランプして配置（はみ出しは許可・クリップで処理） */
  _placeAt(obj, local) {
    const I = this.tank.userData.interior;
    const def = getDef(obj.userData.defId);
    let { x, z } = local;
    if (I.shape === 'cylinder') {
      const len = Math.hypot(x, z);
      if (len > I.radius) {
        x *= I.radius / len;
        z *= I.radius / len;
      }
    } else if (Array.isArray(I.poly)) {
      ({ x, z } = clampPoly(I.poly, { x, z })); // 自由形（L字など）は輪郭の内側
    } else {
      x = THREE.MathUtils.clamp(x, -I.halfW, I.halfW);
      z = THREE.MathUtils.clamp(z, -I.halfD, I.halfD);
    }
    // 置いた面（底砂を敷いていれば砂の上面・他の岩などの表面）から、「埋め込み」の割合だけ沈める。
    // 指定が無ければ、床にはそのまま置き、他の物の上に積むときだけ少し沈めてかみ合わせる。生き物は面の上に付く
    if (isLand(def)) return this._placeLand(obj, def, { x, y: local.y, z, n: local.n });
    const floor = floorAt(I, x, z);
    const stacked = local.y > floor + 0.002;
    const base = stacked ? local.y : Math.max(local.y, floor);
    const arch = I.tunnel && boreTop(I.tunnel, x, z) > 0; // トンネルのアーチの上は、通路へ突き出るので沈めない
    const sink = def.flora ? 0 : (obj.userData.sink ?? (stacked ? EMBED : 0));
    const y = Math.max(arch || obj.userData.sink === undefined ? floor : -Infinity, base - def.size.h * sink);
    obj.position.set(x, y, z);
    const spec = def.flora ? specOf(def) : null;
    if (spec?.kind === 'grow' && local.n) this._setAnchor(obj, spec.hang === false && local.n.y < 0 ? new THREE.Vector3(0, 1, 0) : local.n); // 垂れ下がらない種は上向きのまま
  }

  /** 陸・流氷を置く：陸どうし・ガラスにそろえ、上を指したら積む・横を指したら床へ。高さは水面に合わせる（landItem.js） */
  _placeLand(obj, def, { x, y, z, n }) {
    const I = this.tank.userData.interior;
    const side = n && Math.abs(n.y) < 0.5;
    const floor = floorAt(I, x, z);
    const items = this._items(obj);
    obj.position.set(x, side ? floor : Math.max(y, floor), z);
    seatLand(obj, n, I, items, obj.position.y > floor + 0.01);
    snapLand(obj, items, I);
    if (fitLand(obj, this.tank)) this.customizer.renderPanel();
  }

  /** 固着点から育つ種の付け根を、置いた面の向き n（水槽ローカル）にする。岩の裏に置けば下向きに付き、垂れ下がって育つ */
  _setAnchor(obj, n) {
    const g = obj.userData.growth;
    if (!g?.p || g.p.length !== 4) return;
    const code = encodeNormal(n.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -obj.rotation.y));
    if (g.p[3] === code && !g.p[0] && !g.p[1] && !g.p[2]) return;
    g.p = [0, 0, 0, code]; // 付け根は置いた位置（離した後に面へ沿わせ直す）
    this.manager.regrowInterior(obj, g);
  }

  _pick() {
    // ロック中は奥にある未ロックを優先。未ロックが無ければロック物（選択のみ）
    const hits = this.raycaster.intersectObjects(this._items(), true);
    let locked = null;
    for (const h of hits) {
      const root = this.manager.findInteriorRoot(h.object);
      if (!root) continue;
      if (!root.userData.locked) return root;
      locked ??= root;
    }
    return locked;
  }

  // ---- 岩の形 ---------------------------------------------------------------

  /** 岩の形を変える（shape：ROCK_SHAPES の番号。'random' なら今と違う形をくじで選ぶ） */
  setRockShape(item, shape) {
    if (!item?.userData.interiorItem || item.userData.locked || getDef(item.userData.defId).shape !== 'liveRock') return;
    const cur = item.userData.shape ?? 0;
    let next = shape;
    if (shape === 'random') {
      do next = Math.floor(Math.random() * ROCK_SHAPES.length);
      while (next === cur && ROCK_SHAPES.length > 1);
    }
    if (next === cur && shape !== 'random') return;
    this.history.record(t('岩の形'));
    this.manager.reshapeRock(item, next, shape === 'random');
    // 岩に付いていたサンゴ・海藻を、新しい岩肌に沿わせ直す
    for (const o of this.manager.interiorItems(this.tank)) if (o !== item) this._conform(o);
    this.customizer.renderPanel();
    this.onChanged?.();
  }

  /** 陸の設定（landUi.js）：land-auto 水面に合わせる、param-land-h 高さ、land-color-<番号> ステージの色 */
  setLand(item, action, value) {
    if (!item?.userData.interiorItem || item.userData.locked || !isLand(getDef(item.userData.defId))) return;
    const slide = action === 'param-land-h';
    this.history.record(slide || action === 'land-auto' ? t('陸の高さ') : t('ステージの色'), slide ? `land:${item.uuid}` : undefined);
    this.manager.setLand(item, slide ? { h: value } : action === 'land-auto' ? { h: undefined } : { c: Number(action.slice(11)) });
    for (const o of this.manager.interiorItems(this.tank)) if (o !== item) this._conform(o);
    if (!slide) this.customizer.renderPanel();
    this.onChanged?.();
  }

  // ---- 成長 -----------------------------------------------------------------

  setGrowMode(mode) {
    if (this.growMode === mode) return;
    this.growMode = mode;
    this.cursor.visible = false;
    this.onGrowChange?.(mode);
    this.customizer.renderPanel();
  }

  /** 「埋め込み」：置いた面へ沈める割合（0〜SINK_MAX。高さに対する割合）を変える。壁・底のガラスから出た部分は描かれない */
  setSink(item, v) {
    const def = getDef(item?.userData.defId);
    if (!item?.userData.interiorItem || item.userData.locked || !def || def.flora) return;
    this.history.record(t('埋め込み'), `sink:${item.uuid}`);
    item.position.y += def.size.h * ((item.userData.sink ?? 0) - v);
    item.userData.sink = v;
    for (const o of this.manager.interiorItems(this.tank)) if (o !== item) this._conform(o); // 上に付いたサンゴ・海藻を沿わせ直す
    this.onChanged?.();
  }

  /** 生き物オブジェの成長の度合い（群体の大きさ・海藻の高さ）を変えて作り直す */
  setFloraSize(item, s) {
    if (!item?.userData.interiorItem || item.userData.locked || !getDef(item.userData.defId).flora) return;
    this.history.record(specOf(getDef(item.userData.defId)).kind === 'grow' ? t('成長') : t('高さ'), `size:${item.uuid}`);
    this.manager.regrowInterior(item, { ...item.userData.growth, s });
    this.onChanged?.();
  }

  /** ブラシで広げられる生き物オブジェを選んでいて、ブラシのモード中か */
  _floraTarget() {
    const sel = this.customizer.selected;
    return isFloraMode(this.growMode) && !sel?.userData.locked ? floraItem(sel) : null;
  }

  /** ブラシの輪を面に沿わせて表示する */
  _floraCursor(item, hit) {
    if (!hit) return (this.cursor.visible = false);
    const wp = this.tank.localToWorld(hit.p.clone());
    const wn = this.tank.localToWorld(hit.p.clone().add(hit.n)).sub(wp).normalize();
    this.cursor.position.copy(wp).addScaledVector(wn, 0.003);
    this.cursor.lookAt(wp.clone().add(wn));
    this.cursor.scale.setScalar(brushRadius(this, item));
    this.cursor.material.color.set(this.growMode === 'erase' ? 0xff8a8a : 0x8affc1);
    this.cursor.visible = true;
  }

  /** ブラシ1回ぶん（押している間、ポインタが動くたび） */
  _floraBrush(item) {
    const hit = floraHit(this, item);
    this._floraCursor(item, hit);
    if (hit && floraStroke(this, item, hit)) this.growing.dirty = true;
  }

  /** 流木の編集モード中に、選択中の流木に触れたか（触ったパーツも返す） */
  _growTarget() {
    const sel = this.customizer.selected;
    if (!this.growMode || !sel?.userData.interiorItem || sel.userData.locked || getDef(sel.userData.defId).growth !== 'driftwood') return null;
    if (!['branch', 'extend', 'trunk'].includes(this.growMode)) return null;
    const hit = this.raycaster.intersectObject(sel, true)[0];
    return hit ? { item: sel, hit } : null;
  }

  /** 毎フレーム：成長の再生成（重いのでドラッグ中も1フレーム1回まで） */
  _updateGrowth() {
    const g = this.growing;
    if (!g?.dirty) return;
    g.dirty = false;
    if (g.wood) this.manager.regrowInterior(g.item, { ...g.item.userData.growth, parts: g.wood.parts });
    else this.manager.regrowInterior(g.item, g.item.userData.growth);
  }

  /** 生き物オブジェを置いた・動かした・回したあと、個体を近くの面（岩・砂・壁）に沿わせ直す */
  _conform(item) {
    if (!getDef(item.userData.defId).flora) return;
    conformFlora(this.manager, this.tank, item);
    this.manager.regrowInterior(item, item.userData.growth);
  }

  /** 流木の編集を開始：枝を増やす / 触ったパーツを伸ばす / 触ったパーツを太くする */
  _startWoodEdit(item, hit, e) {
    const parts = item.userData.growth.parts.map((p) => ({ pts: p.pts.map((q) => [...q]), r: p.r }));
    const idx = hit.object.userData.partIndex ?? 0;
    const hitLocal = item.worldToLocal(hit.point.clone());
    // 画面に平行な面の上でドラッグ量を測る（奥行き方向にも自然に伸びる）
    const camDir = this.sceneMgr.camera.getWorldDirection(new THREE.Vector3());
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camDir, hit.point);
    const wood = { parts, idx, hitLocal, plane, startY: e.clientY };
    if (this.growMode === 'branch') {
      parts.push({ pts: [hitLocal.toArray(), hitLocal.toArray()], r: Math.max(0.003, parts[idx].r * 0.55) });
      wood.idx = parts.length - 1;
    }
    wood.startTip = [...parts[wood.idx].pts[parts[wood.idx].pts.length - 1]];
    wood.startR = parts[wood.idx].r;
    return wood;
  }

  _moveWoodEdit(wood, e) {
    const part = wood.parts[wood.idx];
    if (this.growMode === 'trunk') {
      // 太くする：上へドラッグで太く、下へで細く（触ったパーツだけ）
      const f = 1 + (wood.startY - e.clientY) / (window.innerHeight / 3);
      part.r = Math.min(0.08, Math.max(0.002, wood.startR * f));
      return true;
    }
    this._setPointer(e);
    const p = this.raycaster.ray.intersectPlane(wood.plane, new THREE.Vector3());
    if (!p) return false;
    const d = this.growing.item.worldToLocal(p).sub(wood.hitLocal);
    const tip = new THREE.Vector3(...wood.startTip).add(d);
    const pts = part.pts;
    const prev = new THREE.Vector3(...pts[pts.length - 2]);
    // 伸ばした軌跡に沿って曲がるよう、一定以上離れたら制御点を足す
    if (this.growMode === 'extend' && prev.distanceTo(tip) > 0.12 && pts.length < 16) pts.push(tip.toArray());
    else pts[pts.length - 1] = tip.toArray();
    return true;
  }

  /** 毎フレーム：成長の作り直し */
  update() {
    this._updateGrowth();
  }

  // ---- 新規配置 -------------------------------------------------------------

  startPlacement(defId) {
    this.cancelPlacement();
    this.customizer.deselect();
    const def = getDef(defId);
    // 海藻などは、この水槽の水深に収まる高さで置く（あとから「高さ」で伸ばせる）
    const I = this.tank.userData.interior;
    const growth = def.flora ? { s: fitToDepth(specOf(def), (I.waterTop ?? 1) - I.floorY) } : undefined;
    const ghost = this.manager.createInterior(this.tank, defId, { growth });
    ghost.userData.ghost = true;
    ghost.visible = false;
    const helper = new THREE.Box3Helper(new THREE.Box3(), 0x4cd18a);
    helper.material.depthTest = false;
    helper.renderOrder = 999;
    helper.visible = false;
    this.sceneMgr.scene.add(helper);
    this.placing = { def, ghost, helper, valid: false };
    this.onPlacementChange?.(defId);
  }

  cancelPlacement() {
    if (!this.placing) return;
    const { ghost, helper } = this.placing;
    this.manager.removeInterior(ghost);
    this.sceneMgr.scene.remove(helper);
    helper.dispose();
    this.placing = null;
    this.onPlacementChange?.(null);
  }

  _updateGhost() {
    const p = this.placing;
    const local = this._surfaceHit(p.ghost);
    if (!local) return;
    this._placeAt(p.ghost, local);
    p.ghost.visible = true;
    p.valid = this.economy.canAfford(p.def.price);
    p.helper.box.setFromObject(p.ghost);
    p.helper.material.color.set(p.valid ? 0x4cd18a : 0xff6b6b);
    p.helper.visible = true;
  }

  _commitPlacement(e) {
    const p = this.placing;
    if (!p.ghost.visible) return;
    if (!p.valid) {
      this.toast(t('コインが足りません'), { error: true });
      return;
    }
    this.history.record(t('{0}の配置', [p.def.name]));
    this.economy.spend(p.def.price);
    this.history.charge(p.def.price);
    // ゴーストをそのまま確定オブジェにする（形の seed も引き継がれる）。置いた物はその場でロックする
    const item = p.ghost;
    item.userData.ghost = false;
    item.userData.locked = true;
    this._conform(item);
    this.sceneMgr.scene.remove(p.helper);
    p.helper.dispose();
    this.placing = null;
    this.toast(t('{0} を配置しました', [p.def.name]));
    if (e.shiftKey) {
      this.startPlacement(p.def.id);
      this._updateGhost();
    } else {
      this.onPlacementChange?.(null);
      this.customizer.select(item);
    }
    this.onChanged?.();
  }

  // ---- 選択オブジェ操作 -----------------------------------------------------

  rotate(item, dir) {
    this.history.record(t('回転'), `rot:${item.uuid}`);
    item.rotation.y = (item.rotation.y + dir * ROTATE_STEP) % (Math.PI * 2);
    this._conform(item);
    this.customizer.renderPanel();
  }

  remove(item) {
    this.setGrowMode(null);
    const def = getDef(item.userData.defId);
    this.customizer.deselect();
    this.history.record(t('{0}の撤去', [def.name]));
    this.manager.removeInterior(item);
    this.economy.earn(Math.floor(def.price * REFUND_RATE));
    this.history.charge(-Math.floor(def.price * REFUND_RATE));
    this.toast(t('{0} を撤去しました', [def.name]));
    this.onChanged?.();
  }

  // ---- イベント -------------------------------------------------------------

  _abortGesture() {
    if (this.drag || this.growing) this.cameraCtl.setEnabled(true);
    this.drag = null;
    this.growing = null;
    this.down = null;
  }

  _onDown = (e) => {
    if (!this.enabled) return;
    if (!e.isPrimary) return this._abortGesture(); // 2本指 → カメラ操作
    if (this.placing && e.button === 2) {
      this.cancelPlacement();
      return;
    }
    if (e.button !== 0) return;
    this._setPointer(e);
    this.down = { x: e.clientX, y: e.clientY };
    if (this.placing) return;

    const flora = this._floraTarget();
    if (flora) {
      // ブラシ：なぞった面に個体を足す／消す
      this.cameraCtl.setEnabled(false);
      this.history.record(this.growMode === 'erase' ? t('消す') : t('広げる'));
      resetFloraTargets(this);
      this.floraFull = null;
      this.growing = { item: flora, flora: true, dirty: false };
      this._floraBrush(flora);
      return;
    }
    const growHit = this._growTarget();
    if (growHit) {
      this.cameraCtl.setEnabled(false);
      this.history.record(t('流木の編集'));
      this.growing = { item: growHit.item, wood: this._startWoodEdit(growHit.item, growHit.hit, e), dirty: true };
      return;
    }

    const item = this._pick();
    if (!item) return;
    this.customizer.select(item);
    this.down.item = item; // 離したときに選択を外さない
    if (item.userData.locked) return; // ロック中は選択のみ
    this.cameraCtl.setEnabled(false);
    this.drag = { obj: item, moved: false };
    this.dom.style.cursor = 'grabbing';
  };

  _onMove = (e) => {
    if (!this.enabled || !e.isPrimary) return;
    if (this.growing) {
      const g = this.growing;
      if (g.wood) {
        if (this._moveWoodEdit(g.wood, e)) g.dirty = true;
      } else {
        this._setPointer(e);
        this._floraBrush(g.item);
      }
      return;
    }
    if (this.placing) {
      if (e.target !== this.dom && !this.down) return;
      this._setPointer(e);
      this._updateGhost();
      return;
    }
    if (e.buttons === 0 && e.target === this.dom && this._floraTarget()) {
      // ブラシの輪をポインタの下の面に出す
      this._setPointer(e);
      resetFloraTargets(this);
      this._floraCursor(this._floraTarget(), floraHit(this, this._floraTarget()));
      this.dom.style.cursor = this.cursor.visible ? 'crosshair' : '';
      return;
    }
    if (this.drag) {
      this._setPointer(e);
      const local = this._surfaceHit(this.drag.obj);
      if (local) {
        if (!this.drag.moved) this.history.record(t('移動'));
        this._placeAt(this.drag.obj, local);
        this.drag.moved = true;
      }
      return;
    }
    if (e.buttons === 0 && e.target === this.dom) {
      this._setPointer(e);
      {
        const p = this._pick();
        this.dom.style.cursor = p ? (p.userData.locked ? 'not-allowed' : 'grab') : '';
      }
    }
  };

  _onUp = (e) => {
    if (!this.enabled || !e.isPrimary) return;
    if (this.growing) {
      this._updateGrowth();
      if (this.growing.flora) {
        resetFloraTargets(this);
        if (this.floraFull) this.toast(this.floraFull);
        this.onChanged?.();
      }
      this.growing = null;
      this.cameraCtl.setEnabled(true);
      this.customizer.renderPanel();
      this.down = null;
      return;
    }
    const down = this.down;
    this.down = null;
    const clicked = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < CLICK_TOLERANCE;
    if (this.placing) {
      if (clicked && e.button === 0) {
        this._setPointer(e);
        this._updateGhost();
        this._commitPlacement(e);
      }
      return;
    }
    if (this.drag) {
      const moved = this.drag.obj;
      this.drag = null;
      this.cameraCtl.setEnabled(true);
      this._conform(moved);
      this.dom.style.cursor = 'grab';
      this.customizer.renderPanel();
      return;
    }
    // 何も無い所をタップしたら選択を外す
    if (clicked && !down.item) {
        this.setGrowMode(null);
      this.customizer.deselect();
    }
  };

  _onKey = (e) => {
    if (!this.enabled || e.target instanceof HTMLInputElement) return;
    const sel = this.customizer.selected;
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      this.undo();
    } else if (e.key === 'Escape') {
      if (this.growMode) this.setGrowMode(null);
      else if (this.placing) this.cancelPlacement();
      else if (sel) this.customizer.deselect();
      else this.onExitRequest?.();
    } else if (e.key === 'r' || e.key === 'R') {
      const dir = e.shiftKey ? 1 : -1;
      if (this.placing) this.placing.ghost.rotation.y += dir * ROTATE_STEP;
      else if (sel) this.rotate(sel, dir);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && sel && !this.placing) {
      this.remove(sel);
    }
  };
}
