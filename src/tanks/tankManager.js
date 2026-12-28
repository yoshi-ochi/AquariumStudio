import { cleanWall } from './partWallShape.js';
import * as THREE from 'three';
import { getDef, hasDef, CATEGORY } from './tankData.js';
import { buildObject, disposeObject, rebuildBody } from './tankBuilder.js';
import { isDefaultGrowth } from './growthDefault.js';
import { createClipUniforms, updateClipUniforms, applyClip, floorAt } from './tankClip.js';
import { conformFlora } from '../flora/floraSurface.js';
import { ROCK_SHAPES } from './interiorBuilder.js';
import { isLand, fitLand, refitLand } from './landItem.js';
import { applyTankLook, normalizeLook } from './tankLook.js';
import { applySand } from './sandLook.js';
import { updateBubbles } from './aeration.js';
import { syncLife, updateLife, lifeAppeal } from '../expedition/tankLife.js';
import { getCreature } from '../expedition/creatureData.js';
import { cleanAppealFactor, updateCareVisual } from './tankCleaning.js';
import { tankHealth } from '../expedition/husbandry.js';
import { FLOOR_COUNT, STORY_H, floorLevel } from '../building/blueprint.js';
import { applyWater, snapLevel } from './waterLevel.js';
import { updateTankLod } from './tankLod.js';
import { updateFlow } from './tankFlow.js';
import { syncDiscCradle } from './discTank.js';
import { touchAppeal, appealVersion } from './appealVersion.js';
import { loadVariants } from '../breeding/variants.js';
import { sizedDef, snapHeight, standTop } from './standHeight.js';

/**
 * 館内に配置されたオブジェクトの管理。
 * 全階のオブジェクトを保持し、現在の階のものだけを表示する。
 */
export class TankManager {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.name = 'placed-objects';
    scene.add(this.group);
    this.objects = new Map(); // uid -> root
    this.currentFloor = 0;
    this.nextUid = 1;
    this.extraAppeal = 0; // 屋外プールなど建物の魅力
    this.extraExhibitAppeal = () => 0; // 屋外生け簀などの展示の魅力
    this.extraExhibits = () => []; // 水槽以外の展示（{ userData: { creatures } }。ランキング・成長の判定用）
    this.sky = null; // 見上げ型の水槽の見え方（room/skyTanks.js の SkyTanks。館内だけ）
    this.skyOn = false; // 天井の下から見ていて、上の階の見上げ型の水槽が見えるか
    this.themeBonus = () => 1; // エリアのテーマに合った展示のボーナス
  }

  // ---- 追加・削除 ---------------------------------------------------------

  add(defId, { x = 0, z = 0, rotY = 0, floor = this.currentFloor, uid, contents = [], embed = null, look = null, creatures = null, variants = null, clean = null, care = null, name = null, skin = null, waterLevel = null, height, wall = null } = {}) {
    height = snapHeight(getDef(defId), height); // 水槽台・ボックス台・ひな壇の高さ（標準のままなら undefined）
    const def = sizedDef(getDef(defId), height);
    const obj = buildObject(def, { skin: def.skin ? skin : undefined }); // 水槽台・説明プレートのデザイン
    obj.userData.uid = uid ?? this.nextUid++;
    this.nextUid = Math.max(this.nextUid, obj.userData.uid + 1);
    obj.userData.floor = floor;
    if (height !== undefined) obj.userData.height = height;
    if (def.partWall && wall) obj.userData.wall = cleanWall(wall); // 置いた「壁」だけの色と壁材（無ければ部屋の壁と同じ）
    obj.position.set(x, 0, z);
    obj.rotation.y = rotY;
    obj.visible = this._visibleOn(obj, this.currentFloor);
    if (embed && (def.category === CATEGORY.TANK || def.wallMount)) obj.userData.embed = { ...embed };
    if (def.category === CATEGORY.TANK) {
      obj.userData.clip = createClipUniforms(obj.userData.interior);
      obj.userData.clean = clean ? { ...clean } : { last: Date.now() };
      if (name) obj.userData.name = String(name).slice(0, 20);
      if (Number.isFinite(waterLevel)) obj.userData.waterLevel = snapLevel(waterLevel); // 無ければ標準の水位（以前の保存）
      if (look) applyTankLook(obj, def, look);
      else applySand(obj, normalizeLook()); // 底砂（標準）と底の光の模様
      applyWater(obj);
    }
    this.group.add(obj);
    this.objects.set(obj.userData.uid, obj);
    touchAppeal();
    this.refreshElevations(floor);
    for (const item of contents) {
      if (hasDef(item.defId)) this.createInterior(obj, item.defId, item);
    }
    // 以前は床に置くとき高さの12%ほど沈めていた。床（砂の上面）より下にある物は床まで上げる
    for (const item of contents.length ? this.interiorItems(obj) : []) {
      const floor = floorAt(obj.userData.interior, item.position.x, item.position.z);
      if (item.userData.sink === undefined && item.position.y < floor - 1e-4) item.position.y = floor; // 「埋め込み」で沈めた物はそのまま
    }
    // 以前の形式の生き物オブジェは、岩などがそろってから地形に沿わせ直す
    for (const item of contents.length ? this.interiorItems(obj) : []) {
      if (!item.userData.conform) continue;
      delete item.userData.conform;
      conformFlora(this, obj, item);
      this.regrowInterior(item, item.userData.growth);
    }
    if (creatures && obj.userData.clip) {
      obj.userData.creatures = Object.fromEntries(Object.entries(creatures).filter(([id]) => getCreature(id))); // 削除した魚種は捨てる
      if (care) obj.userData.care = { ...care };
      if (variants) obj.userData.variants = loadVariants(variants, obj.userData.creatures); // 色違い（展示数の内数）
      syncLife(obj);
    }
    return obj;
  }

  // ---- 水槽内オブジェ（水槽の 'contents' グループのローカル子要素） -------

  contentsOf(tank) {
    return tank.getObjectByName('contents');
  }

  /** 確定済みの水槽内オブジェ（配置中のゴーストを除く） */
  interiorItems(tank) {
    return this.contentsOf(tank).children.filter((c) => !c.userData.ghost);
  }

  /** 水槽内オブジェを生成してクリップを適用する（座標は水槽ローカル） */
  createInterior(tank, defId, { x = 0, y, z = 0, rotY = 0, seed, shape, growth, bubbles, locked, sink, land } = {}) {
    y ??= floorAt(tank.userData.interior, x, z); // 高さの指定が無ければ床（底砂を敷いていれば砂の上面）
    const def = getDef(defId);
    // 新しく置く岩は形の種類をくじで選ぶ。保存から読む岩で形の指定が無いもの（以前の版）は丸い岩
    // （岩肌のスカルプトは廃止。以前の保存の sculpt は読まない）
    if (def.shape === 'liveRock' && shape === undefined && seed === undefined) shape = Math.floor(Math.random() * ROCK_SHAPES.length);
    const item = buildObject(def, { seed: seed ?? Math.floor(Math.random() * 2 ** 31), growth, shape });
    if (bubbles !== undefined) item.userData.bubbles = bubbles;
    if (locked) item.userData.locked = true;
    if (sink !== undefined) item.userData.sink = sink;
    item.position.set(x, y, z);
    item.rotation.y = rotY;
    this.contentsOf(tank).add(item);
    if (isLand(def)) {
      if (land) item.userData.land = { ...land };
      fitLand(item, tank, true); // 水位に合わせた高さで作り直す（landItem.js）
    } else applyClip(item, tank.userData.clip);
    touchAppeal();
    return item;
  }

  /** 岩の形の種類を変えて作り直す。reroll なら凹凸の模様（seed）も変える */
  reshapeRock(item, shape, reroll = false) {
    const def = getDef(item.userData.defId);
    if (reroll) item.userData.seed = Math.floor(Math.random() * 2 ** 31);
    const fresh = buildObject(def, { seed: item.userData.seed, shape });
    const oldBody = item.getObjectByName('body');
    const newBody = fresh.getObjectByName('body');
    item.remove(oldBody);
    disposeObject(oldBody);
    item.add(newBody);
    item.userData.shape = shape;
    const tank = item.parent?.parent;
    if (tank?.userData.clip) applyClip(newBody, tank.userData.clip);
  }

  /** 陸の高さ・色を変えて作り直す。上に載っている物も一緒に動かす（landItem.js） */
  setLand(item, patch) {
    const tank = item.parent?.parent;
    if (!tank) return;
    item.userData.land = { ...item.userData.land, ...patch };
    refitLand(item, tank, this.interiorItems(tank), true);
    touchAppeal();
  }

  /** 成長パラメータを変えて水槽内オブジェの形を作り直す（seed は同じ） */
  regrowInterior(item, growth) {
    const tank = item.parent?.parent;
    const def = getDef(item.userData.defId);
    const fresh = buildObject(def, { seed: item.userData.seed, growth });
    const oldBody = item.getObjectByName('body');
    const newBody = fresh.getObjectByName('body');
    item.remove(oldBody);
    disposeObject(oldBody);
    item.add(newBody);
    item.userData.growth = fresh.userData.growth;
    if (tank?.userData.clip) applyClip(newBody, tank.userData.clip);
  }

  /** 水槽内オブジェの状態（保存・巻き戻し用） */
  dumpInterior(tank) {
    return this.interiorItems(tank).map((c) => ({
      defId: c.userData.defId,
      seed: c.userData.seed,
      x: round(c.position.x),
      y: round(c.position.y),
      z: round(c.position.z),
      rotY: round(c.rotation.y),
      // 置いたときのままの成長データは書かない（読み込むと定義と seed から同じ形になる。growthDefault.js）
      ...(c.userData.growth && !isDefaultGrowth(getDef(c.userData.defId), c.userData.seed, c.userData.growth) && { growth: roundGrowth(c.userData.growth) }),
      ...(c.userData.locked && { locked: true }),
      ...(c.userData.bubbles !== undefined && { bubbles: c.userData.bubbles }),
      ...(c.userData.shape && { shape: c.userData.shape }),
      ...(c.userData.sink !== undefined && { sink: round(c.userData.sink) }),
      ...((c.userData.land?.h || c.userData.land?.c) && { land: { ...(c.userData.land.h && { h: round(c.userData.land.h) }), ...(c.userData.land.c && { c: c.userData.land.c }) } }),
    }));
  }

  /** 水槽内オブジェを dumpInterior の状態に置き直す（巻き戻し） */
  restoreInterior(tank, list) {
    for (const item of this.interiorItems(tank)) this.removeInterior(item);
    for (const item of list) if (hasDef(item.defId)) this.createInterior(tank, item.defId, item);
  }

  removeInterior(item) {
    item.parent?.remove(item);
    disposeObject(item);
    touchAppeal();
  }

  findInteriorRoot(object3D) {
    let o = object3D;
    while (o && !o.userData.interiorItem) o = o.parent;
    return o ?? null;
  }

  /** 水槽内オブジェの価格合計 */
  contentsValue(tank) {
    return this.interiorItems(tank).reduce((s, c) => s + getDef(c.userData.defId).price, 0);
  }

  /** 水槽の見た目（バックスクリーン・フレーム・ライト）を部分的に変更 */
  /** 水槽台・説明プレートのデザインを変える */
  setSkin(obj, skin) {
    const def = this.defOf(obj);
    if (!def.skin) return;
    rebuildBody(obj, def, { skin });
    obj.visible = this._visibleOn(obj, this.currentFloor);
  }

  /** 台の高さを変える（標準に戻すときは def.size.h を渡す）。上の水槽も一緒に上下する */
  setStandHeight(obj, value) {
    const def = getDef(obj.userData.defId);
    if (!def.heightRange) return;
    const h = snapHeight(def, value);
    if (h === undefined) delete obj.userData.height;
    else obj.userData.height = h;
    rebuildBody(obj, this.defOf(obj), { skin: obj.userData.skin });
    this.refreshElevations(obj.userData.floor);
  }

  setTankLook(tank, patch) {
    const cur = tank.userData.look ?? {};
    const next = { ...cur, ...patch, light: { ...(cur.light ?? {}), ...(patch.light ?? {}) } };
    applyTankLook(tank, this.defOf(tank), next);
  }

  /** 壁に埋め込まれたオブジェ（水槽・ドア）の一覧（現在の階） */
  embeddedObjects(floor = this.currentFloor) {
    return [...this.objects.values()].filter((o) => o.userData.embed && o.userData.floor === floor);
  }

  /** 現在の階のエアレーションの泡を動かす */
  updateAeration(time) {
    for (const tank of this.objects.values()) {
      if (!tank.userData.clip || !tank.visible || tank.userData.offscreen || tank.userData.muted) continue;
      const top = tank.userData.interior.waterTop;
      for (const item of this.contentsOf(tank).children) {
        if (item.visible && getDef(item.userData.defId).bubbles) updateBubbles(item, time, top - item.position.y); // 遠くて隠した物（tankLod.js）は動かさない
      }
    }
  }

  /** 吹き抜けの大水槽は、吹き抜けの下に置いてあれば2階からも見える（他の場所では2階の床に隠れる） */
  _visibleOn(o, floor) {
    if (o.userData.floor === floor) return true;
    return this._pierces(o, floor) || this._overhead(o, floor);
  }

  /** 上の階の見上げ型の水槽が、この階の天井から見えているか */
  _overhead(o, floor) {
    return this.skyOn && !!this.sky?.shows(o, floor);
  }

  /** 天井が出た・消えたとき（毎フレーム呼んでよい） */
  showSky(on) {
    if (on === this.skyOn) return;
    this.skyOn = on;
    if ([...this.objects.values()].some((o) => this.defOf(o).lookUp)) this.setFloor(this.currentFloor);
  }

  /** 下の階の背の高い水槽（大水槽など）が、この階まで突き抜けているか（地上の本館の階どうし） */
  _pierces(o, floor) {
    const from = o.userData.floor;
    if (floor >= FLOOR_COUNT || from >= FLOOR_COUNT || from >= floor) return false;
    const def = this.defOf(o);
    if (def.category !== CATEGORY.TANK) return false;
    const base = o.position.y + (o.userData.drop ?? 0);
    return base + def.size.h > (floor - from) * STORY_H;
  }

  /** 全水槽（配置順） */
  get tanks() {
    return [...this.objects.values()].filter((o) => o.userData.clip);
  }

  /** 現在の階の水槽の汚れ表示を更新 */
  updateCare(now) {
    for (const t of this.tanks) if (t.visible) updateCareVisual(t, now);
  }

  /** 遠くの水槽の生き物・置き物を簡略化する（tankLod.js）。viewH：画面の高さ（CSS ピクセル） */
  updateLod(camera, viewH, frustum = null, focus = null) {
    updateTankLod(this.objects.values(), camera, viewH, frustum, focus);
  }

  /** 現在の階の展示生物を泳がせる */
  updateLife(time) {
    const dt = this._lifeT == null ? 0 : Math.min(0.1, Math.max(0, time - this._lifeT));
    this._lifeT = time;
    for (const tank of this.objects.values()) {
      if (!tank.userData.clip || !tank.visible || tank.userData.offscreen || tank.userData.muted) continue; // 画面の外の水槽・編集中に中身を隠した水槽（tanks/tankLod.js）は泳がせない
      updateLife(tank, time);
      updateFlow(tank, dt); // 水の流れ（tankFlow.js）
    }
  }

  /** 全水槽のクリップ用逆行列を更新（水槽の移動・回転に追従） */
  updateClips() {
    for (const o of this.objects.values()) {
      if (o.userData.clip && o.visible) updateClipUniforms(o);
    }
  }

  remove(obj) {
    if (!this.objects.has(obj.userData.uid)) return;
    this.objects.delete(obj.userData.uid);
    this.group.remove(obj);
    disposeObject(obj);
    this.refreshElevations(obj.userData.floor);
  }

  clear() {
    for (const obj of [...this.objects.values()]) {
      this.group.remove(obj);
      disposeObject(obj);
    }
    this.objects.clear();
    this.nextUid = 1;
    touchAppeal();
  }

  // ---- 参照 -----------------------------------------------------------------

  /** 物の定義。高さを変えた台は、その高さの定義 */
  defOf(obj) {
    return sizedDef(getDef(obj.userData.defId), obj.userData.height);
  }

  /** レイキャスト対象（現在の階のオブジェクト） */
  getPickables() {
    return [...this.objects.values()].filter((o) => this._visibleOn(o, this.currentFloor) && !this._overhead(o, this.currentFloor)); // 天井の上の水槽は選べない
  }

  /** メッシュから配置オブジェクトのルートを辿る */
  findRoot(object3D) {
    let o = object3D;
    while (o && !o.userData.placeable) o = o.parent;
    return o && this.objects.has(o.userData.uid) ? o : null;
  }

  countByCategory(category) {
    let n = 0;
    for (const o of this.objects.values()) if (this.defOf(o).category === category) n++;
    return n;
  }

  /** 水槽と、それ以外の展示（屋外生け簀など） */
  get exhibits() {
    return [...this.tanks, ...this.extraExhibits()];
  }

  /**
   * 館全体の集客力。水槽・置き物・生き物の分は、変更の合図（appealVersion.js）があったときだけ数え直す。
   * 建物・屋外の展示（生け簀・イルカプール）の分は軽いので毎回足す
   */
  totalAppeal() {
    if (this._appealAt !== appealVersion()) {
      this._appealAt = appealVersion();
      this._appeal = this._sumAppeal();
    }
    return this.extraAppeal + this.extraExhibitAppeal() + this._appeal;
  }

  _sumAppeal() {
    let sum = 0;
    for (const o of this.objects.values()) sum += this.appealOf(o);
    return sum;
  }

  /** 1つの物の集客力。水槽そのものには無く（tankData.js）、中の置き物と生き物（幸福度・テーマ・汚れを掛ける）で決まる */
  appealOf(o) {
    let value = this.defOf(o).appeal ?? 0;
    if (o.userData.clip) {
      for (const c of this.interiorItems(o)) value += getDef(c.userData.defId).appeal ?? 0;
      value = (value + lifeAppeal(o) * tankHealth(o) * this.themeBonus(o)) * cleanAppealFactor(o); // 汚れた水槽は魅力が下がる
    }
    return value;
  }

  // ---- 階 -------------------------------------------------------------------

  setFloor(floor) {
    this.currentFloor = floor;
    for (const o of this.objects.values()) {
      // 上の階を見ているときは地面ごと下げて表示するので、突き抜けた水槽も同じだけ下げる
      o.position.y += o.userData.drop ?? 0;
      o.userData.drop = 0;
      o.visible = this._visibleOn(o, floor);
      if (o.visible && o.userData.floor !== floor) {
        o.userData.drop = (floorLevel(floor) - floorLevel(o.userData.floor)) * STORY_H; // 上の階の見上げ型は負（上げる）
        o.position.y -= o.userData.drop;
      }
      if (this.defOf(o).lookUp) o.getObjectByName('up-floor').visible = o.userData.floor === floor;
    }
  }

  /** 外観：test を満たす物（海獣広場などの屋外に置いた物）だけを地面の高さで出す。各階の表示へ戻すときは setFloor */
  showOnly(test) {
    for (const o of this.objects.values()) {
      o.position.y += o.userData.drop ?? 0;
      o.userData.drop = 0;
      o.visible = test(o);
    }
  }

  // ---- 幾何計算 -------------------------------------------------------------

  /** 回転を考慮した XZ 半径（AABB） */
  static footprintHalf(def, rotY) {
    const c = Math.abs(Math.cos(rotY));
    const s = Math.abs(Math.sin(rotY));
    const { w, d } = def.size;
    return { hx: (c * w + s * d) / 2, hz: (s * w + c * d) / 2 };
  }

  /** 点 (x,z) が水槽台の天板の上にあるか */
  static isOnStand(stand, x, z) {
    const def = getDef(stand.userData.defId);
    const { lx, lz } = TankManager.toStand(stand, x, z);
    return Math.abs(lx) <= def.size.w / 2 && Math.abs(lz) <= def.size.d / 2;
  }

  /** 点 (x,z) を台のローカル座標にする */
  static toStand(stand, x, z) {
    const dx = x - stand.position.x;
    const dz = z - stand.position.z;
    const c = Math.cos(-stand.rotation.y);
    const s = Math.sin(-stand.rotation.y);
    return { lx: dx * c + dz * s, lz: -dx * s + dz * c };
  }

  /** 水槽を (x,z) に向き rotY で置いたときの床からの高さ */
  elevationAt(def, x, z, floor, rotY = 0) {
    if (def.atrium) return floor * 0;
    if (def.category !== CATEGORY.TANK || def.lookUp) return 0; // 見上げ型は床の開口に据える（台には載せない）
    // 水槽台は床の上（埋め込み水槽は対象外）
    let y = 0;
    for (const o of this.objects.values()) {
      if (o.userData.floor !== floor) continue;
      const od = this.defOf(o);
      if (od.supportsTanks && TankManager.isOnStand(o, x, z)) {
        const half = TankManager.footprintHalf(def, rotY - o.rotation.y).hz; // 台から見た奥行きの半分
        y = Math.max(y, standTop(od, TankManager.toStand(o, x, z).lz, half));
      }
    }
    return y;
  }

  refreshElevations(floor = this.currentFloor) {
    touchAppeal(); // 物を置いた・動かした・撤去したあとに呼ばれる（エリアのテーマのボーナスは置き場所で決まる）
    for (const o of this.objects.values()) {
      if (o.userData.floor !== floor) continue;
      syncDiscCradle(o, this.defOf(o));
      if (o.userData.embed || this.defOf(o).atrium) continue;
      o.position.y = this.elevationAt(this.defOf(o), o.position.x, o.position.z, floor, o.rotation.y) - (o.userData.drop ?? 0);
    }
  }

  /** 水槽台の上に載っている水槽 */
  getRiders(stand) {
    if (!this.defOf(stand).supportsTanks) return [];
    return [...this.objects.values()].filter(
      (o) =>
        o !== stand &&
        !o.userData.embed &&
        o.userData.floor === stand.userData.floor &&
        this.defOf(o).category === CATEGORY.TANK &&
        TankManager.isOnStand(stand, o.position.x, o.position.z),
    );
  }

  // ---- 保存・復元 -----------------------------------------------------------

  serialize() {
    return [...this.objects.values()].map((o) => ({
      uid: o.userData.uid,
      defId: o.userData.defId,
      floor: o.userData.floor,
      x: round(o.position.x),
      z: round(o.position.z),
      rotY: round(o.rotation.y),
      ...(o.userData.embed && { embed: { ...o.userData.embed } }),
      ...(o.userData.name && { name: o.userData.name }),
      ...(o.userData.waterLevel != null && { waterLevel: o.userData.waterLevel }),
      ...(o.userData.look && { look: o.userData.look }),
      ...(o.userData.creatures && { creatures: { ...o.userData.creatures } }),
      ...(o.userData.variants && { variants: structuredClone(o.userData.variants) }),
      ...(o.userData.skin && { skin: o.userData.skin }),
      ...(o.userData.wall && { wall: { ...o.userData.wall } }),
      ...(o.userData.height !== undefined && { height: o.userData.height }),
      ...(o.userData.clean && { clean: { ...o.userData.clean } }),
      ...(o.userData.care && { care: { ...o.userData.care } }),
      ...(o.userData.clip && { contents: this.dumpInterior(o) }),
    }));
  }

  deserialize(list) {
    this.clear();
    const floors = new Set();
    for (const item of list) {
      if (!hasDef(item.defId)) {
        if (item.defId !== 'stairs') console.warn('Skip unknown object', item.defId); // 以前の自動で置いた階段は廃止
        continue;
      }
      this.add(item.defId, item);
      floors.add(item.floor);
    }
    for (const f of floors) this.refreshElevations(f);
  }
}

const round = (v) => Math.round(v * 1000) / 1000;
const roundGrowth = (g) => ({
  ...g,
  ...(g.p && { p: [...g.p], s: round(g.s) }), // 生き物オブジェ：個体の点（mm の整数）と成長の度合い
  ...(g.parts && { parts: g.parts.map((p) => ({ pts: p.pts.map((q) => q.map(round)), r: round(p.r) })) }),
});
