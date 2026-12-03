import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildCreature } from '../expedition/creatureBuilder.js';
import { getCreature } from '../expedition/creatureData.js';
import { appealOf, sizeOf, speciesPieces } from '../expedition/growth.js';
import { disposeObject } from '../tanks/tankBuilder.js';
import { buildStadium, buildBackdrop, STAGE_GRAY } from './stadium.js';
import { buildPoolSides, ROOM_H } from './poolRoom.js';
import { CELL_SIZE, GRID_X, GRID_Z0, LAYOUT, POOL_SEAT, SERVICE_WIDTH, STORY_H, getZone } from './blueprint.js';

/**
 * 屋外イルカプール：楕円のプールと、2階建ての高さまで段になった半円形の観客席。
 * 水槽と同じく、在庫の生き物を入れて展示する（はじめは空）。creatures = { id: 匹数 }
 */
const TIERS = POOL_SEAT.tiers;
const SEAT_TOP = STORY_H * 2;
/** 収容枠（水面 約18m×9.6m の楕円 ≒ 135m²） */
export const POOL_SLOTS = 130;
const MAX_PER_SPECIES = 4;
const JUMPERS = new Set(['whale', 'dolphin']);

export class DolphinPool extends EventTarget {
  constructor(scene) {
    super();
    this.group = new THREE.Group();
    this.group.name = 'dolphin-pool';
    this.group.visible = false;
    scene.add(this.group);
    this._buildPool();
    this._buildSeats();
    this.creatures = {};
    this.life = new THREE.Group();
    this.group.add(this.life);
    this.swimmers = [];
  }

  // ---- 展示（水槽と同じ形：在庫との出し入れ） ----------------------------------
  get capacity() {
    return POOL_SLOTS;
  }

  get used() {
    return Object.entries(this.creatures).reduce((s, [id, n]) => s + (getCreature(id)?.slots ?? 0) * n, 0);
  }

  room(id) {
    const c = getCreature(id);
    return c ? Math.max(0, Math.floor((this.capacity - this.used) / c.slots)) : 0;
  }

  add(id, n) {
    this.creatures[id] = (this.creatures[id] ?? 0) + n;
    this._changed();
  }

  take(id, n) {
    const k = Math.min(this.creatures[id] ?? 0, n);
    if (k <= 0) return 0;
    this.creatures[id] -= k;
    if (!this.creatures[id]) delete this.creatures[id];
    this._changed();
    return k;
  }

  /** ランキング・成長の「展示中」の判定用（水槽と同じ形） */
  get exhibit() {
    return { userData: { creatures: this.creatures } };
  }

  /** 集客力（プール自体の魅力は館の設定で別に足す） */
  appeal() {
    if (!(this.isOpen?.() ?? this.unlocked)) return 0;
    return Object.entries(this.creatures).reduce((s, [id, n]) => {
      const c = getCreature(id);
      return c && n > 0 ? s + c.appeal * n ** 0.75 * appealOf(speciesPieces(id)) : s;
    }, 0);
  }

  toJSON() {
    return { creatures: { ...this.creatures } };
  }

  fromJSON(data) {
    this.creatures = Object.fromEntries(Object.entries(data?.creatures ?? {}).filter(([id, n]) => n > 0 && getCreature(id)));
    this._changed();
  }

  _changed() {
    this.rebuild();
    this.dispatchEvent(new Event('change'));
  }

  /** 展示中の生き物のモデルを作り直す（種ごとに最大4匹。大きい種はプールに収まるよう縮める） */
  rebuild() {
    disposeObject(this.life);
    this.group.remove(this.life);
    this.life = new THREE.Group();
    this.group.add(this.life);
    this.swimmers = [];
    let k = 0;
    const total = Object.values(this.creatures).reduce((s, n) => s + Math.min(n, MAX_PER_SPECIES), 0) || 1;
    for (const [id, n] of Object.entries(this.creatures)) {
      const c = getCreature(id);
      if (!c) continue;
      for (let i = 0; i < Math.min(n, MAX_PER_SPECIES); i++) {
        const obj = buildCreature(c);
        obj.scale.setScalar(Math.min(1, 7 / c.len) * sizeOf(speciesPieces(id)));
        this.life.add(obj);
        this.swimmers.push({ obj, phase: (k++ / total) * Math.PI * 2, jump: JUMPERS.has(c.form), lane: 0.7 + (k % 3) * 0.12 });
      }
    }
    this._key = this._growthKey();
  }

  _growthKey() {
    return Object.keys(this.creatures).map((id) => `${id}:${speciesPieces(id)}`).join(',');
  }

  _buildPool() {
    const concrete = new THREE.MeshStandardMaterial({ color: 0xd9dcd8, roughness: 0.9 });
    // 水の中が見えるよう、上面の縁取りと青い底でプールを作る。側面の壁（客席の下はアクリル）と観覧の部屋は
    // 回廊の向きで変わるので、間取りが決まったとき（setLayout）に作る（poolRoom.js）
    const deck = new THREE.Group();
    const lip = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), concrete);
    lip.scale.set(10, 1, 5.6);
    lip.position.y = 1.2;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1d7ea6, roughness: 0.6 }));
    floor.scale.set(10, 1, 5.6);
    floor.position.y = 0.03;
    deck.add(lip, floor);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: 0x2f9fc8, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.55, depthWrite: false }));
    water.renderOrder = 2;
    water.rotation.x = -Math.PI / 2;
    water.scale.set(9, 4.8, 1);
    water.position.y = 1.12;
    this.water = water; // タップで展示の画面を開く
    // ステージ：トレーナーが立つ張り出し（スライドアウト）と昇降の段、奥の大型ビジョン
    // 背景の壁と同じ明るいグレー。上面はプールの縁取り（高さ1.2m）より少し高くし、同じ高さの面が重なってちらつかないようにする
    const stage = new THREE.Mesh(new THREE.BoxGeometry(7, 1.3, 1.6), new THREE.MeshStandardMaterial({ color: STAGE_GRAY, roughness: 0.7 }));
    stage.position.set(0, 0.65, -5.6);
    stage.castShadow = true;
    const slide = new THREE.Mesh(new THREE.BoxGeometry(3, 0.12, 1.4), new THREE.MeshStandardMaterial({ color: STAGE_GRAY, roughness: 0.6 }));
    slide.position.set(0, 1.12, -4.4);
    const stairs = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.35), concrete);
      st.position.set(4.2, 0.15 + k * 0.3, -6.6 + k * 0.35);
      stairs.add(st);
    }
    this.group.add(deck, water, stage, slide, stairs, buildBackdrop({ width: 16, z: -6.8 }));
  }

  /** 客席は南（建物側）へ向かって高くなる */
  _buildSeats() {
    // 最前列を観覧の部屋の天井の高さから始める（部屋は setLayout で作る）
    this.group.add(buildStadium({ tiers: TIERS, seatTop: SEAT_TOP, r0: POOL_SEAT.r0, step: POOL_SEAT.step, xScale: POOL_SEAT.xScale, base: ROOM_H }));
    this.sides = new THREE.Group();
    this.group.add(this.sides);
    // 外観だけで出す建物：客席の裏の2階建てのスタジアム通路と、プールの脇から別館へ向かう回廊（館内は各階の表示で見せる）
    this.shell = new THREE.Group();
    this.shell.visible = false;
    this.group.add(this.shell);
  }

  /** 外観の表示のときだけ、通路と回廊の外壁・屋根を出す */
  setExterior(on) {
    this.shell.visible = on;
  }

  _buildShell() {
    disposeObject(this.shell);
    this.shell.clear();
    const glass = new THREE.MeshStandardMaterial({ color: 0xa8dcea, metalness: 0.25, roughness: 0.08, transparent: true, opacity: 0.85 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f6f6, roughness: 0.45 });
    const { x: ox, z: oz } = LAYOUT.poolCenter;
    const cell = (x0, z0, x1, z1) => ({ w: (x1 - x0 + 1) * CELL_SIZE, d: (z1 - z0 + 1) * CELL_SIZE, cx: ((x0 + x1 + 1) / 2 - GRID_X / 2) * CELL_SIZE - ox, cz: ((z0 + z1 + 1) / 2 - GRID_Z0) * CELL_SIZE - oz });
    const wall = new THREE.MeshStandardMaterial({ color: 0xe3e8ea, roughness: 0.7 });
    const add = (rect, h, mat = glass) => {
      const { w, d, cx, cz } = cell(...rect);
      const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      g.position.set(cx, h / 2, cz);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.3, d + 0.3), white);
      roof.position.set(cx, h + 0.15, cz);
      this.shell.add(g, roof);
    };
    const [stand] = getZone('stand1').rects;
    add(stand, SEAT_TOP);
    const band = cell(...stand);
    const mid = new THREE.Mesh(new THREE.BoxGeometry(band.w + 0.05, 0.4, band.d + 0.05), white);
    mid.position.set(band.cx, STORY_H, band.cz);
    this.shell.add(mid);
    // 回廊の脇の通路は、外側のバックヤードの帯（各階の表示で通路の外に付く管理通路）も含めて覆う
    for (const r of LAYOUT.corridorLegs) add(cell(...r).cx < 0 ? [r[0] - SERVICE_WIDTH, r[1], r[2], r[3]] : [r[0], r[1], r[2] + SERVICE_WIDTH, r[3]], 3);
    // ステージ裏のプールバックヤード（職員エリア）：脇の通路と同じ高さの屋根で、壁は中の見えない白
    for (const r of getZone('poolyard')?.rects ?? []) add(r, 3, wall);
    this._buildGalleryWall(glass, white);
    this._buildSides(LAYOUT.corridorLegs.map((r) => cell(...r)));
  }

  /**
   * 客席の下の回廊の外壁：段床の背面（最上段の通路の縁）に沿った半円のガラスの壁と方立て、2階の高さの帯。
   * 両端は回廊の脇の通路（corridorLegs）へそのままつながる
   */
  _buildGalleryWall(glass, white) {
    const { r0, step, tiers, xScale } = POOL_SEAT;
    const r = r0 + tiers * step + 1.2;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, SEAT_TOP, 64, 1, true, -Math.PI / 2, Math.PI), glass.clone());
    wall.material.side = THREE.DoubleSide;
    wall.material.depthWrite = false;
    wall.scale.x = xScale;
    wall.position.y = SEAT_TOP / 2;
    const parts = [new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.4, 64, 1, true, -Math.PI / 2, Math.PI).translate(0, STORY_H, 0)];
    for (let i = 0; i <= 16; i++) {
      const t = -Math.PI / 2 + (i / 16) * Math.PI;
      parts.push(new THREE.BoxGeometry(0.12, SEAT_TOP, 0.18).rotateY(t).translate(Math.sin(t) * r, SEAT_TOP / 2, Math.cos(t) * r));
    }
    const frame = new THREE.Mesh(mergeGeometries(parts.map((g) => g.toNonIndexed())), white);
    frame.scale.x = xScale;
    frame.material.side = THREE.DoubleSide;
    this.shell.add(wall, frame);
  }

  /** プールの側面と、客席の下の観覧の部屋。回廊（legs）に向いた所はガラスにも部屋にもしない */
  _buildSides(legs) {
    disposeObject(this.sides);
    this.sides.clear();
    const xs = POOL_SEAT.xScale;
    // 回廊の脚の中心の向き（客席の角度と同じ測り方）。プールに近い脚だけ見る
    const dirs = legs.filter((l) => Math.hypot(l.cx / xs, l.cz) < POOL_SEAT.r0 + 6).map((l) => Math.atan2(l.cx / xs, l.cz));
    const near = (t) => dirs.some((d) => Math.abs(Math.atan2(Math.sin(t - d), Math.cos(t - d))) < 0.28);
    this.sides.add(buildPoolSides({ pool: { x: 10, z: 5.6 }, wallH: 1.2, seat: { x: POOL_SEAT.r0 * xs, z: POOL_SEAT.r0 }, skip: near }));
  }


  /** 間取りに合わせて置き直す（客席の背がスタジアム通路に接する） */
  setLayout() {
    const { x, z } = LAYOUT.poolCenter;
    this.group.position.set(x, 0, z);
    if (this._shellKey !== LAYOUT.id) {
      this._shellKey = LAYOUT.id;
      this._buildShell();
    }
  }

  setUnlocked(v) {
    this.unlocked = v;
    this.group.visible = v;
  }

  /** プールの中を周回する。イルカ・クジラの仲間は順番にジャンプする */
  update(time) {
    if (!this.group.visible) return;
    if (time - (this._checked ?? 0) > 2) {
      this._checked = time;
      if (this._growthKey() !== this._key) this.rebuild(); // 成長で大きさが変わった
    }
    for (const d of this.swimmers) {
      const a = time * 0.45 + d.phase;
      const jump = d.jump ? Math.max(0, Math.sin(a * 2.5)) : 0;
      const y = 0.6 + Math.pow(jump, 3) * 3;
      d.obj.position.set(Math.cos(a) * 6.8 * d.lane, y, Math.sin(a) * 3.1 * d.lane);
      d.obj.rotation.y = -a - Math.PI / 2 + Math.PI;
      d.obj.rotation.z = Math.cos(a * 2.5) * jump * 0.8;
      d.obj.userData.uni.uTime.value = time * 1.4;
    }
  }
}
