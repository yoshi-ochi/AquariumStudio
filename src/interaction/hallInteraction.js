import * as THREE from 'three';
import { getDef, CATEGORY } from '../tanks/tankData.js';
import { buildObject, disposeObject } from '../tanks/tankBuilder.js';
import { TankManager } from '../tanks/tankManager.js';
import { refundOf } from '../tanks/groupRemove.js';
import { CELL } from '../room/floorPlan.js';
import { BASEMENT, zoneAt } from '../building/blueprint.js';
import { findPartition, findEmbedWall, findRunByKey, embedRuns, hallRuns, inPartWall, placeEmbedded, alongOf, runPoint, runTheta, EMBED_RATIO_MAX } from '../room/embed.js';
import { AlignGuides } from './alignGuides.js';
import { LOCALE, t } from '../i18n/i18n.js';
import { byCount } from '../decor/decorData.js';

/** 持っている数で置く物か（内装ガチャの物） */
const counted = (def) => def.unlock === 'gacha' && byCount();

const CLICK_TOLERANCE = 6; // px
const SNAP = 0.05; // m（Shift で無効）
const ROTATE_STEP = Math.PI / 2;

/**
 * 館内編集モードの操作：選択・ドラッグ移動・カタログからの新規配置・壁への埋め込み。
 * 配置できる範囲は床のマス（FloorPlan）。埋め込み水槽は壁に沿ってのみ動く。
 */
export class HallInteraction {
  constructor({ sceneMgr, cameraCtl, manager, economy, inventory, customizer, room, toast, onPlacementChange, onChanged, onWallsChanged, onTankRemoved, getUnlocked, onClipboard, getDecorLeft = () => 0, onDecorUsed }) {
    this.onClipboard = onClipboard;
    this.clipboards = []; // 水槽のコピー（新しい順に5件まで。サイズ・見た目・水槽内レイアウト。展示生物は含めない）
    Object.assign(this, { sceneMgr, cameraCtl, manager, economy, inventory, customizer, room, toast, onPlacementChange, onChanged, onWallsChanged, onTankRemoved, getUnlocked, getDecorLeft, onDecorUsed });
    this.guides = new AlignGuides(sceneMgr.scene, manager);
    this.dom = sceneMgr.renderer.domElement;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.enabled = false;
    this.placing = null;
    this.drag = null;
    this.down = null;

    this.dom.addEventListener('pointerdown', this._onDown, { capture: true });
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
    window.addEventListener('keydown', this._onKey);
    this.dom.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  setEnabled(v) {
    if (!v) {
      this.cancelPlacement();
      this._endDrag();
    }
    this.enabled = v;
    this.guides.hide();
    this.refreshCenters();
    this.onClipboard?.(v && !!this.clipboard);
  }

  // ---- 水槽のコピー・貼り付け ------------------------------------------------

  /** いちばん新しいコピー */
  get clipboard() {
    return this.clipboards[0] ?? null;
  }

  /** 水槽をコピーする（水槽の種類・向き・見た目・水槽内レイアウト。展示生物と名前は含めない）。続けて貼り付けを始める */
  copy(tank) {
    if (!tank?.userData.clip) return;
    const def = getDef(tank.userData.defId);
    const c = {
      defId: tank.userData.defId,
      rotY: tank.rotation.y,
      look: tank.userData.look ? structuredClone(tank.userData.look) : null,
      waterLevel: tank.userData.waterLevel ?? null,
      contents: this.manager.dumpInterior(tank),
      label: t('{0}・レイアウト{1}個', [tank.userData.name ? `${tank.userData.name}（${def.name}）` : def.name, this.manager.interiorItems(tank).length]),
    };
    // 同じ水槽をもう一度コピーしたら置き換える。古いものから消えて5件まで
    this.clipboards = [c, ...this.clipboards.filter((x) => x.label !== c.label)].slice(0, 5);
    this.onClipboard?.(this.enabled && !!this.clipboard);
    this.toast(t('{0} をコピーしました。置く場所を続けてタップできます（やめるときは「貼り付け終了」）', [def.name]), { duration: 3500 });
    this.paste(c);
  }

  /** コピーした水槽を置き始める（置いたあとも同じコピーを続けて置ける） */
  paste(c = this.clipboard) {
    if (!c || !this.enabled) return;
    this.startPlacement(c.defId);
    this.placing.copy = c;
    this.placing.rotY = c.rotY;
    this.onClipboard?.(this.enabled && !!this.clipboard);
  }

  /** 貼り付け中か */
  get pasting() {
    return !!this.placing?.copy;
  }

  /** 水槽内レイアウトの代金 */
  _copyValue(copy) {
    return copy.contents.reduce((s, it) => s + (getDef(it.defId)?.price ?? 0), 0);
  }

  /**
   * 貼り付けの代金。水槽本体は在庫があれば在庫から（0円）。在庫が無いとき・特注水槽のときは代金を払ってその場で作る
   */
  _pasteCost(def, copy) {
    const fromStock = !def.custom && this.inventory.count(def.id) > 0;
    return { fromStock, tank: fromStock ? 0 : def.price, layout: this._copyValue(copy) };
  }

  /** エリア中央の十字線を今の階・解放状況で描き直す */
  refreshCenters() {
    this.guides.showCenters(this.room.plan, this.getUnlocked(), this.enabled);
    this.guides.showWallCenters(this.room.plan.runs(), this.enabled);
  }

  /**
   * グリッド（5cm）と整列ガイドを合わせた位置。Shift で両方無効。
   * 吸着した軸は相手の縁に揃え、吸着を解除した軸はグリッドに合わせず細かく動かせる
   */
  _align(def, rotY, x, z, e, exclude) {
    if (e?.shiftKey) {
      this.guides.hide();
      return { x, z };
    }
    const s = this.guides.snap(def, rotY, x, z, exclude);
    return {
      x: s.snap.x ? s.x : s.free.x ? x : this._snap(x, e),
      z: s.snap.z ? s.z : s.free.z ? z : this._snap(z, e),
    };
  }

  // ---- ユーティリティ -------------------------------------------------------

  /** 水槽を埋め込める壁（部屋の壁と、この階に置いた「壁」） */
  get _runs() {
    return hallRuns(this.room.plan, this.manager);
  }

  _setPointer(e) {
    const r = this.dom.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.sceneMgr.camera);
  }

  _floorHit() {
    const p = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.floorPlane, p) ? p : null;
  }

  _snap(v, e) {
    return e?.shiftKey ? v : Math.round(v / SNAP) * SNAP;
  }

  _pick() {
    const hits = this.raycaster.intersectObjects(this.manager.getPickables(), true);
    for (const h of hits) {
      const root = this.manager.findRoot(h.object);
      if (root) return root;
    }
    return null;
  }

  /** 床のマスに収まるか（self は動かしている本人。大水槽との重なり判定から外す） */
  _fits(def, rotY, x, z, self = null) {
    const { hx, hz } = TankManager.footprintHalf(def, rotY);
    const plan = this.room.plan;
    if (!plan.containsRect(x, z, hx, hz)) return false;
    if (def.yardOnly && plan.typeAt(x, z) !== CELL.YARD) return false;
    // 売店・食堂は作り付けの設備で埋まっているので置けない
    if (zoneAt(plan.floor, x, z)?.facility) return false;
    // 地下は設備専用。予備水槽などは地下にだけ置ける
    if (!def.stairs && (plan.floor === BASEMENT ? !def.yardOnly : def.basement)) return false;
    if (def.lookUp && !this.manager.sky?.fits(def, rotY, x, z, plan.floor)) return false; // 見上げ型は真下に部屋が要る（room/skyTanks.js）
    // 大水槽は2階分の高さがあるので1階にだけ置ける
    if (def.atrium && plan.floor !== 0) return false;
    // 大水槽には重ねて置けない
    return ![...this.manager.objects.values()].some((o) => {
      if (o === self || !this.manager.defOf(o).atrium || plan.floor !== 0) return false;
      const b = TankManager.footprintHalf(this.manager.defOf(o), o.rotation.y);
      return Math.abs(o.position.x - x) < b.hx + hx && Math.abs(o.position.z - z) < b.hz + hz;
    });
  }

  // ---- 新規配置 -------------------------------------------------------------

  /** 水槽は在庫から、内装ガチャの物は持っている数まで、それ以外は資金で設置する。不足時は理由を返す */
  _lack(def, copy) {
    // 貼り付け：水槽本体と水槽内レイアウトの代金がそろえば置ける。足りないときだけ内訳を出す
    if (copy) {
      const { tank, layout } = this._pasteCost(def, copy);
      if (this.economy.canAfford(tank + layout)) return '';
      const yen = (n) => t('{0}コイン', [n.toLocaleString(LOCALE)]);
      return t('コインが足りません：{0}（{1}水槽内レイアウト {2}）', [yen(tank + layout), tank ? t('水槽 {0} ＋ ', [yen(tank)]) : '', yen(layout)]);
    }
    if (counted(def)) return this.getDecorLeft(def) > 0 ? '' : t('持っている数をすべて置いています');
    if (this.inventory.count(def.id) > 0) return '';
    if (def.category === CATEGORY.TANK) return t('在庫がありません');
    return this.economy.canAfford(def.price) ? '' : t('コインが足りません');
  }

  startPlacement(defId) {
    this.cancelPlacement();
    this.customizer.deselect();
    const def = getDef(defId);
    const ghost = buildObject(def);
    ghost.visible = false;
    const helper = new THREE.Box3Helper(new THREE.Box3(), 0x4cd18a);
    helper.material.depthTest = false;
    helper.renderOrder = 999;
    helper.visible = false;
    this.sceneMgr.scene.add(ghost, helper);
    this.placing = { def, ghost, helper, rotY: 0, valid: false, reason: '' };
    this.guides.reset();
    this.onPlacementChange?.(defId);
  }

  cancelPlacement() {
    if (!this.placing) return;
    const { ghost, helper } = this.placing;
    this.guides.reset();
    this.sceneMgr.scene.remove(ghost, helper);
    disposeObject(ghost);
    helper.dispose();
    this.placing = null;
    this.onPlacementChange?.(null);
    this.onClipboard?.(this.enabled && !!this.clipboard);
  }

  _updateGhost(e) {
    const p = this.placing;
    const hit = this._floorHit();
    if (!hit) return;
    if (p.def.wallMount) return this._updateWallGhost(p, hit);
    let { x, z } = this._align(p.def, p.rotY, hit.x, hit.z, e, []);
    // 壁際で壁にかかる位置なら、収まるいちばん近い位置へ寄せる（壁にめり込ませない）
    const shift = this._fits(p.def, p.rotY, x, z) ? null : this._nearestFit(p.def, p.rotY, x, z, null);
    if (shift) (x += shift.dx), (z += shift.dz);
    const fits = this._fits(p.def, p.rotY, x, z);
    p.ghost.position.set(x, this.manager.elevationAt(p.def, x, z, this.manager.currentFloor, p.rotY), z);
    p.ghost.rotation.y = p.rotY;
    p.ghost.visible = true;
    const lack = this._lack(p.def, p.copy);
    p.valid = fits && !lack;
    p.reason = !fits ? (p.def.basement ? t('地下に設置してください') : p.def.yardOnly ? t('バックヤードに設置してください') : p.def.lookUp ? t('見上げ型は、真下の階に解放済みの部屋がある所にだけ置けます（1階と地下には置けません）') : t('解放済みの床の上に置いてください')) : lack;
    p.helper.box.setFromObject(p.ghost);
    p.helper.material.color.set(p.valid ? 0x4cd18a : 0xff6b6b);
    p.helper.visible = true;
  }

  /** 壁付けオブジェ（飼育員用ドア）：近くの仕切り壁に吸い付く */
  _updateWallGhost(p, hit) {
    const near = findPartition(this.room.plan.runs(), hit.x, hit.z, 2.5);
    p.embed = near ? { key: near.run.key, along: near.along, ratio: 0.5, bottom: 0 } : null;
    const placed = near && placeEmbedded(p.ghost, p.def, near.run, p.embed);
    if (!placed) p.ghost.position.set(hit.x, 0, hit.z);
    p.ghost.visible = true;
    const lack = this._lack(p.def);
    p.valid = !!placed && !lack;
    p.reason = !placed ? t('バックヤードとの仕切り壁の近くに置いてください') : lack;
    p.helper.box.setFromObject(p.ghost);
    p.helper.material.color.set(p.valid ? 0x4cd18a : 0xff6b6b);
    p.helper.visible = true;
  }

  _commitPlacement(e) {
    const p = this.placing;
    if (!p.ghost.visible) return;
    if (!p.valid) return this.toast(p.reason, { error: true });
    const none = counted(p.def) && this._lack(p.def); // 続けて置いて、持っている数を使い切った
    if (none) return this.toast(none, { error: true });
    let built = false;
    if (p.copy) {
      const cost = this._pasteCost(p.def, p.copy);
      if (cost.fromStock) this.inventory.take(p.def.id);
      built = !cost.fromStock;
      this.economy.spend(cost.tank + cost.layout);
    } else if (!this.inventory.take(p.def.id)) this.economy.spend(p.def.price);
    const obj = this.manager.add(p.def.id, {
      x: p.ghost.position.x,
      z: p.ghost.position.z,
      rotY: p.ghost.rotation.y,
      embed: p.def.wallMount ? { ...p.embed } : null,
      // 貼り付け：見た目と水槽内レイアウトを写す（展示生物は空のまま）
      ...(p.copy && { look: p.copy.look ? structuredClone(p.copy.look) : null, waterLevel: p.copy.waterLevel ?? null, contents: structuredClone(p.copy.contents) }),
    });
    if (p.def.wallMount) this.onWallsChanged?.();
    if (p.def.unlock === 'gacha') this.onDecorUsed?.();
    this.toast(p.copy ? t('{0} を{1}複製しました（展示生物は空です）', [p.def.name, built ? t('作って') : '']) : t('{0} を設置しました', [p.def.name]));
    if (p.copy) {
      // 貼り付けは続けて置ける（資金・在庫が尽きたら終わる）
      const lack = this._lack(p.def, p.copy);
      if (lack) {
        this.cancelPlacement();
        this.customizer.select(obj);
        this.toast(t('続けて貼り付けられません：{0}', [lack]), { error: true });
      }
      return this.onChanged?.();
    }
    if (!e.shiftKey) {
      this.cancelPlacement();
      this.customizer.select(obj);
    }
    this.onChanged?.();
  }

  // ---- 選択オブジェクト操作 -------------------------------------------------

  rotate(obj, dir) {
    if (obj.userData.embed) return this._rotateEmbedded(obj, dir);
    const def = this.manager.defOf(obj);
    const angle = dir * ROTATE_STEP;
    const newRot = (obj.rotation.y + angle) % (Math.PI * 2);
    // 回すと壁や床の外にかかるときは、収まるいちばん近い位置へずらしてから回す（壁にめり込ませない）
    const shift = this._nearestFit(def, newRot, obj.position.x, obj.position.z, obj);
    if (!shift) return this.toast(t('この場所では回せません。壁から少し離してください'), { error: true });
    const riders = this.manager.getRiders(obj);
    if (shift.dx || shift.dz) {
      obj.position.x += shift.dx;
      obj.position.z += shift.dz;
      for (const r of riders) {
        r.position.x += shift.dx;
        r.position.z += shift.dz;
      }
    }
    obj.rotation.y = newRot;
    const c = Math.cos(-angle);
    const s = Math.sin(-angle);
    for (const r of riders) {
      const dx = r.position.x - obj.position.x;
      const dz = r.position.z - obj.position.z;
      r.position.x = obj.position.x + dx * c - dz * s;
      r.position.z = obj.position.z + dx * s + dz * c;
      r.rotation.y = (r.rotation.y + angle) % (Math.PI * 2);
    }
    this.manager.refreshElevations();
    this.customizer.renderPanel();
    this.onChanged?.();
  }

  remove(obj) {
    const def = this.manager.defOf(obj);
    this.removeMany([obj]);
    this.toast(def.category === CATEGORY.TANK ? t('{0} を在庫に戻しました', [def.name]) : counted(def) ? t('{0} を持ち物に戻しました', [def.name]) : t('{0} を撤去しました', [def.name]));
  }

  /** 物を撤去する。水槽本体は在庫へ戻し、中身は売却する */
  removeMany(list) {
    const embedded = list.some((o) => o.userData.embed);
    const decor = list.some((o) => this.manager.defOf(o).unlock === 'gacha');
    let refund = 0;
    this.customizer.deselect();
    for (const obj of list) {
      const def = this.manager.defOf(obj);
      const isTank = def.category === CATEGORY.TANK;
      refund += refundOf(this.manager, obj);
      if (isTank) this.onTankRemoved?.(obj); // 展示中の生物は在庫へ戻す
      this.manager.remove(obj);
      if (isTank) this.inventory.add(def.id);
    }
    this.economy.earn(refund);
    if (embedded) this.onWallsChanged?.();
    if (decor) this.onDecorUsed?.();
    this.onChanged?.();
  }

  /** 向き rotY で (x, z) の近く（60cm 以内）の、収まる位置へのずれ。そのままで収まれば {0,0}、無ければ null */
  _nearestFit(def, rotY, x, z, self) {
    if (this._fits(def, rotY, x, z, self)) return { dx: 0, dz: 0 };
    for (let r = 0.05; r <= 0.6 + 1e-6; r += 0.05) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const dx = Math.round(Math.cos(a) * r * 100) / 100;
        const dz = Math.round(Math.sin(a) * r * 100) / 100;
        if (this._fits(def, rotY, x + dx, z + dz, self)) return { dx, dz };
      }
    }
    return null;
  }

  /**
   * 埋め込み中の水槽を回す：回した向きに面する壁のうち、水槽が収まる近くの壁（3m 以内）へ付け替える。
   * 収まる壁が無い向きには回さない
   */
  _rotateEmbedded(tank, dir) {
    const def = this.manager.defOf(tank);
    const want = tank.rotation.y + dir * ROTATE_STEP;
    const same = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.01;
    const { w } = def.size;
    let best = null;
    for (const run of embedRuns(this._runs)) {
      if (!same(runTheta(run), want)) continue;
      if (run.to - run.from < w + 0.02) continue;
      const along = Math.min(Math.max(alongOf(run, tank.position.x, tank.position.z), run.from + w / 2 + 0.01), run.to - w / 2 - 0.01);
      const [px, pz] = runPoint(run, along);
      const d = Math.hypot(px - tank.position.x, pz - tank.position.z);
      if (d <= 3 && (!best || d < best.d)) best = { run, along, d };
    }
    if (!best) return this.toast(t('この向きには、水槽が収まる壁が近くにありません'), { error: true });
    const embed = tank.userData.embed;
    embed.key = best.run.key;
    embed.along = best.along;
    placeEmbedded(tank, def, best.run, embed);
    this.manager.refreshElevations();
    this.onWallsChanged?.();
    this.customizer.renderPanel();
    this.onChanged?.();
  }

  // ---- 壁への埋め込み -------------------------------------------------------

  embed(tank) {
    const def = this.manager.defOf(tank);
    if (def.category !== CATEGORY.TANK) return;
    const { near, shut } = findEmbedWall(this._runs, tank.position.x, tank.position.z, TankManager.footprintHalf(def, tank.rotation.y), 1.5);
    if (!near) {
      const why = !shut ? t('近くに壁がありません。水槽を壁際へ動かしてください') : shut.kind === 'shutter' ? t('未解放エリアとの境の壁には埋め込めません。ほかの壁際へ動かしてください') : t('この壁や手すりには埋め込めません。ほかの壁際へ動かしてください');
      return this.toast(why, { error: true });
    }
    const embed = { key: near.run.key, along: near.along, ratio: EMBED_RATIO_MAX, bottom: Math.max(0.3, tank.position.y) };
    const from = [tank.position.clone(), tank.rotation.y];
    if (!placeEmbedded(tank, def, near.run, embed)) return this.toast(t('この壁は水槽より短いため埋め込めません'), { error: true });
    // 置いた「壁」は裏も部屋なので、奥へ出る分も床に収まるか見る
    if (inPartWall(embed) && !this._fits(def, tank.rotation.y, tank.position.x, tank.position.z, tank)) {
      tank.position.copy(from[0]);
      tank.rotation.y = from[1];
      return this.toast(t('壁の裏に水槽の奥が収まりません。壁を部屋の内側へ動かしてください'), { error: true });
    }
    tank.userData.embed = embed;
    this.manager.refreshElevations();
    this.onWallsChanged?.();
    this.customizer.renderPanel();
  }

  unembed(tank) {
    const def = this.manager.defOf(tank);
    const embed = tank.userData.embed;
    if (!embed) return;
    delete tank.userData.embed;
    // 部屋側へ出して床に戻す
    const run = findRunByKey(this._runs, embed.key, embed.along);
    if (run) {
      const [nx, nz] = run.normal;
      tank.position.x += nx * def.size.d;
      tank.position.z += nz * def.size.d;
    }
    this.manager.refreshElevations();
    this.onWallsChanged?.();
    this.customizer.renderPanel();
  }

  setEmbedParam(tank, key, value) {
    const embed = tank.userData.embed;
    if (!embed) return;
    embed[key] = value;
    const run = findRunByKey(this._runs, embed.key, embed.along);
    if (run) placeEmbedded(tank, this.manager.defOf(tank), run, embed);
    this.onWallsChanged?.();
  }

  // ---- イベント -------------------------------------------------------------

  _endDrag() {
    if (!this.drag) return;
    this.drag = null;
    this.guides.reset();
    this.cameraCtl.setEnabled(true);
    this.dom.style.cursor = '';
  }

  _onDown = (e) => {
    if (!this.enabled || this.isBusy?.()) return;
    // 2本目の指 → ドラッグをやめてカメラ操作（ピンチ）に任せる
    if (!e.isPrimary) {
      this._endDrag();
      this.down = null;
      return;
    }
    if (this.placing && e.button === 2) return this.cancelPlacement();
    if (e.button !== 0) return;
    this._setPointer(e);
    this.down = { x: e.clientX, y: e.clientY };
    if (this.placing) return;

    const obj = this._pick();
    if (!obj) return;
    this.customizer.select(obj);
    const hit = this._floorHit();
    if (!hit) return;
    this.cameraCtl.setEnabled(false);
    this.drag = {
      obj,
      offset: new THREE.Vector3(obj.position.x - hit.x, 0, obj.position.z - hit.z),
      riders: this.manager.getRiders(obj).map((r) => ({ obj: r, dx: r.position.x - obj.position.x, dz: r.position.z - obj.position.z })),
      moved: false,
    };
  };

  _onMove = (e) => {
    if (!this.enabled || !e.isPrimary || this.isBusy?.()) return;
    if (this.placing) {
      if (e.target !== this.dom && !this.down) return;
      this._setPointer(e);
      this._updateGhost(e);
      return;
    }
    if (!this.drag) return;
    this._setPointer(e);
    const hit = this._floorHit();
    if (!hit) return;
    const { obj, offset, riders } = this.drag;
    const def = this.manager.defOf(obj);
    // 埋め込み中は壁沿いなので整列ガイドは使わない。台に載った物は一緒に動くので吸着相手から外す
    const { x, z } = obj.userData.embed
      ? { x: this._snap(hit.x + offset.x, e), z: this._snap(hit.z + offset.z, e) }
      : this._align(def, obj.rotation.y, hit.x + offset.x, hit.z + offset.z, e, [obj, ...riders.map((r) => r.obj)]);

    if (obj.userData.embed) {
      // 埋め込み水槽は壁に沿ってスライド
      const embed = obj.userData.embed;
      const run = findRunByKey(this._runs, embed.key, embed.along);
      if (run) {
        embed.along = alongOf(run, x, z);
        placeEmbedded(obj, def, run, embed);
        this.onWallsChanged?.();
      }
    } else {
      // 床に収まる位置だけ受け付ける（軸ごとに試して壁沿いに滑らせる）
      const rot = obj.rotation.y;
      let nx = obj.position.x;
      let nz = obj.position.z;
      if (this._fits(def, rot, x, z, obj)) [nx, nz] = [x, z];
      else if (this._fits(def, rot, x, nz, obj)) nx = x;
      else if (this._fits(def, rot, nx, z, obj)) nz = z;
      obj.position.x = nx;
      obj.position.z = nz;
      for (const r of riders) {
        r.obj.position.x = nx + r.dx;
        r.obj.position.z = nz + r.dz;
      }
      this.manager.refreshElevations();
    }
    this.drag.moved = true;
  };

  _onUp = (e) => {
    if (!this.enabled || !e.isPrimary || this.isBusy?.()) return;
    const down = this.down;
    this.down = null;
    const clicked = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < CLICK_TOLERANCE;
    if (this.placing) {
      if (clicked && e.button === 0) {
        // タッチにはホバーがないので、タップ位置でゴーストを置き直してから確定
        this._setPointer(e);
        this._updateGhost(e);
        this._commitPlacement(e);
      }
      return;
    }
    if (this.drag) {
      const { moved } = this.drag;
      this._endDrag();
      this.customizer.renderPanel();
      if (moved) this.onChanged?.();
      return;
    }
    if (clicked) this.customizer.deselect();
  };

  _onKey = (e) => {
    if (!this.enabled || e.target instanceof HTMLInputElement) return;
    const sel = this.customizer.selected;
    if (e.key === 'Escape') {
      if (this.placing) this.cancelPlacement();
      else this.customizer.deselect();
    } else if (e.key === 'r' || e.key === 'R') {
      const dir = e.shiftKey ? 1 : -1;
      if (this.placing) {
        this.placing.rotY = (this.placing.rotY + dir * ROTATE_STEP) % (Math.PI * 2);
        this._updateGhost(e);
      } else if (sel) this.rotate(sel, dir);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && sel && !this.placing) {
      this.remove(sel);
    }
  };
}
