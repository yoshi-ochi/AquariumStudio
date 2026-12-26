import { ZONES, getZone, zoneCenter } from '../building/blueprint.js';
import { WalkNav } from './walkNav.js';

/** 目の高さ(m) */
const EYE = 1.5;
/** 歩く速さ(m/秒)・キーで向きを変える速さ(rad/秒) */
const SPEED = 2.4;
const TURN = 1.9;
/** 見上げ・見下ろしの限度(rad) */
const PITCH_MAX = 0.75;
/** 歩いている間の画角：横の視野がこのくらい（度）になるように縦の画角を決める（縦長のスマホでも左右の水槽が見える） */
const WALK_HFOV = 58;
const walkFov = (aspect) => Math.min(90, Math.max(60, (2 * Math.atan(Math.tan((WALK_HFOV * Math.PI) / 360) / aspect) * 180) / Math.PI));
/** ドラッグで向きを変える感度(rad/px) */
const LOOK = 0.0055;

const KEYS = {
  KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr',
};

/**
 * 「館内を歩く」視点（訪問中と、自分の館）。観客の目の高さにカメラを置き、仮想スティック・キーで歩き、ドラッグで向きを変える。
 * 歩いている間はカメラ操作（OrbitControls）を止め、毎コマこちらでカメラを置く。
 * 水槽を見ている間・全館や外観の表示中などは止め（paused）、戻ったら同じ場所から続ける。
 */
export class WalkMode {
  constructor({ sceneMgr, cameraCtl, room, manager, getFloor, goFloor }) {
    Object.assign(this, { sceneMgr, cameraCtl, room, manager, getFloor, goFloor });
    this.active = false;
    this.paused = false;
    this.pos = { x: 0, z: 0 };
    this.yaw = 0; // 0 = -Z（奥）を向く
    this.pitch = -0.05; // 正で見上げる
    this.stick = { x: 0, y: 0 }; // 仮想スティック（右が +x、手前が +y）
    this.keys = new Set();
    this.fovLock = null; // 画角を決め打ちにする間の値（src/shot/ の書き出し）
    this.nav = null;
    this.navKey = '';
    this.floor = null;
    this.onMove = () => {};
    this._bindInput();
  }

  _bindInput() {
    const dom = this.sceneMgr.renderer.domElement;
    let look = null;
    dom.addEventListener('pointerdown', (e) => {
      if (!this.active || this.paused || look) return;
      look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointermove', (e) => {
      if (!look || e.pointerId !== look.id) return;
      this.yaw += (e.clientX - look.x) * LOOK;
      this.pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, this.pitch - (e.clientY - look.y) * LOOK));
      [look.x, look.y] = [e.clientX, e.clientY];
    });
    const up = (e) => look && e.pointerId === look.id && (look = null);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    // iPhone で指の知らせが欠けても、画面から指が全部離れたら終える（でないと向きを変えられなくなる）
    for (const t of ['touchend', 'touchcancel']) window.addEventListener(t, (e) => e.touches.length === 0 && (look = null), true);
    window.addEventListener('keydown', (e) => {
      if (!this.active || !KEYS[e.code] || e.target.closest?.('input, textarea, select')) return;
      this.keys.add(KEYS[e.code]);
      if (!this.paused) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(KEYS[e.code]));
    window.addEventListener('blur', () => this.keys.clear());
  }

  /**
   * 歩き始める。最初はエントランスの正面（+Z の端）から奥を向いて入館する。
   * here：いま見ている階から始める（1階以外なら、その階の階段の前）
   */
  enter({ here = false } = {}) {
    const cam = this.sceneMgr.camera;
    const c = this.cameraCtl.controls;
    this.saved = { fov: cam.fov, min: c.minDistance, max: c.maxDistance, minPolar: c.minPolarAngle, maxPolar: c.maxPolarAngle };
    this.active = true;
    this.paused = false;
    if (here && this.getFloor() !== 0) this._arrive();
    else this._entrance();
    this._apply(true);
  }

  /** 1階のエントランスの正面（+Z の端）に立ち、奥を向く */
  _entrance() {
    if (this.getFloor() !== 0) this.goFloor(0);
    this.floor = this.getFloor();
    this._syncNav(true);
    const zone = getZone('entrance');
    const rect = zone.rects[0];
    const c0 = zoneCenter(zone);
    const front = (rect[3] + 1 - this.room.plan.Z0) * this.room.plan.cell; // 正面の外壁
    const spot = this.nav.nearest(c0.x, front - 1.2, ZONES.indexOf(zone)) ?? this.nav.nearest(c0.x, c0.z);
    this.place(spot ?? [c0.x, c0.z], 0);
    this.pitch = -0.05;
  }

  /** 歩くのをやめ、カメラ操作を元に戻す（カメラの位置は呼び出し側で戻す） */
  exit() {
    if (!this.active) return;
    this.active = false;
    this.keys.clear();
    this.stick = { x: 0, y: 0 };
    this._release();
  }

  /** (x,z) に立ち、yaw の向きを向く（yaw を省くと今の向きのまま） */
  place([x, z], yaw = this.yaw) {
    this.pos = { x, z };
    this.yaw = yaw;
    this.onMove();
  }

  /** 向きだけを変える（pitch は見上げ・見下ろしの限度まで） */
  look(yaw, pitch) {
    this.yaw = yaw;
    this.pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, pitch));
    this.onMove();
  }

  /** その階の (x,z) に近い立てる所へ移る（階が違えば階も切り替える）。zoneIndex を渡すとそのエリアの中から */
  teleport(floor, x, z, zoneIndex = null) {
    if (floor !== this.getFloor()) this.goFloor(floor);
    this.floor = this.getFloor();
    this._syncNav(true);
    const p = this.nav.nearest(x, z, zoneIndex) ?? this.nav.nearest(x, z);
    if (!p) return false;
    // 移った先のエリアの中心のほうを向く（近すぎるときは今の向きのまま）
    const zone = zoneIndex != null ? ZONES[zoneIndex] : null;
    const c = zone && zoneCenter(zone);
    const yaw = c && Math.hypot(c.x - p[0], c.z - p[1]) > 2 ? Math.atan2(c.x - p[0], -(c.z - p[1])) : this.yaw;
    this.place(p, yaw);
    return true;
  }

  /** その階の歩ける範囲（壁の編集・物の配置が変わったら作り直す） */
  _syncNav(force = false) {
    const plan = this.room.plan;
    const floor = this.getFloor();
    const objs = [...this.manager.objects.values()].filter((o) => o.userData.floor === floor);
    const key = `${plan.signature}:${floor}:${objs.length}`;
    if (!force && key === this.navKey && this.nav?.plan === plan) return;
    this.navKey = key;
    this.nav = new WalkNav(plan, objs, this.manager);
  }

  /** 止めている間に物の大きさや位置が変わったかもしれないので調べ直し、立てなくなっていたら近くへずらす */
  _recheck() {
    this._syncNav(true);
    if (this.nav.ok(this.pos.x, this.pos.z)) return;
    const p = this.nav.nearest(this.pos.x, this.pos.z);
    if (p) this.place(p);
  }

  /** 近くにある階段（なければ null） */
  stairsNear() {
    if (!this.active || this.paused || !this.nav) return null;
    return this.nav.stairsNear(this.pos.x, this.pos.z, (o) => this.manager.defOf(o).stairs);
  }

  /** 毎コマ（カメラ操作の更新のあと、描画の前）。paused: 水槽を見ている・全館の表示中など */
  update(dt, paused) {
    if (!this.active) return;
    if (paused) {
      if (!this.paused) this._release();
      this.paused = true;
      return;
    }
    const resumed = this.paused;
    this.paused = false;
    // 階が外から切り替わった（表示の一覧など）：その階の階段の前、なければ最初の展示室へ
    if (this.getFloor() !== this.floor) this._arrive();
    else if (resumed) this._recheck();
    this._syncNav();
    const k = this.keys;
    const turn = (k.has('tr') ? 1 : 0) - (k.has('tl') ? 1 : 0);
    this.yaw += turn * TURN * dt;
    let fwd = -this.stick.y + (k.has('f') ? 1 : 0) - (k.has('b') ? 1 : 0);
    let side = this.stick.x + (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0);
    const len = Math.hypot(fwd, side);
    if (len > 1) [fwd, side] = [fwd / len, side / len];
    if (len > 0.02) {
      const s = SPEED * dt;
      const sin = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);
      // 前 = (sin, -cos)、右 = (cos, sin)
      const dx = (fwd * sin + side * cos) * s;
      const dz = (-fwd * cos + side * sin) * s;
      const [x, z] = this.nav.move(this.pos.x, this.pos.z, dx, dz);
      if (x !== this.pos.x || z !== this.pos.z) {
        this.pos = { x, z };
        this.onMove();
      }
    }
    this._apply(resumed);
  }

  /** 別の階へ移ったときの立ち位置 */
  _arrive() {
    this.floor = this.getFloor();
    this._syncNav(true);
    const stairs = this.nav.boxes.find((b) => this.manager.defOf(b.obj).stairs);
    const p = (stairs && this.nav.nearest(stairs.x, stairs.z + stairs.hz + 0.6)) ?? this.nav.nearest(0, 0);
    // 階段を上り下りしてきたので、階段に背を向けて立つ
    if (p) this.place(p, stairs ? Math.atan2(p[0] - stairs.x, -(p[1] - stairs.z)) : this.yaw);
    else this._entrance(); // 歩ける床のない階（地下の機械室だけなど）
  }

  /** カメラを目の位置に置く（OrbitControls は止め、注視点を目のすぐ前に置く） */
  _apply(first = false) {
    const cam = this.sceneMgr.camera;
    const c = this.cameraCtl.controls;
    if (first || c.enabled) {
      this.cameraCtl.setEnabled(false);
      Object.assign(c, { minDistance: 0, maxDistance: Infinity, minPolarAngle: 0, maxPolarAngle: Math.PI });
    }
    const fov = this.fovLock ?? walkFov(cam.aspect);
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    const y = EYE;
    cam.position.set(this.pos.x, y, this.pos.z);
    const cp = Math.cos(this.pitch);
    c.target.set(this.pos.x + Math.sin(this.yaw) * cp * 0.1, y + Math.sin(this.pitch) * 0.1, this.pos.z - Math.cos(this.yaw) * cp * 0.1);
    cam.lookAt(c.target);
  }

  /** カメラ操作を、ふだんの館内の閲覧の設定に戻す（水槽を見る・全館の表示などのため） */
  _release() {
    const cam = this.sceneMgr.camera;
    const c = this.cameraCtl.controls;
    const s = this.saved;
    if (!s) return;
    Object.assign(c, { minDistance: s.min, maxDistance: s.max, minPolarAngle: s.minPolar, maxPolarAngle: s.maxPolar });
    this.cameraCtl.setEnabled(true);
    if (cam.fov !== s.fov) {
      cam.fov = s.fov;
      cam.updateProjectionMatrix();
    }
  }
}
