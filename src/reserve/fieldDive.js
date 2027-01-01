import { FIELD } from './fieldData.js';

/** 泳ぐ速さ（m/秒）・キーで向きを変える速さ（rad/秒）・ドラッグで向きを変える感度（rad/px）・見上げ見下ろしの限度（rad） */
const SPEED = 3.2;
/** 水の上では飛んで見て回る：速さの倍率と、水面から上がれる高さ（m）・陸の上で地面から離す高さ（m） */
const AIR_SPEED = 2.2;
const AIR_TOP = 28;
const AIR_GAP = 1.6;
const TURN = 1.7;
const LOOK = 0.0052;
const PITCH_MAX = 1.35;
/** 横の視野がこのくらい（度）になるように縦の画角を決める（縦長のスマホでも左右が見える） */
const HFOV = 70;
const fovFor = (aspect) => Math.min(88, Math.max(55, (2 * Math.atan(Math.tan((HFOV * Math.PI) / 360) / aspect) * 180) / Math.PI));

const KEYS = {
  KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyE: 'u', Space: 'u', KeyQ: 'd', ShiftLeft: 'd',
};

/**
 * 保護区のフィールドを泳いで見て回る視点。画面のドラッグで向きを変え、スティック・キーで見ている向きへ進む（上を向いて進めば浮く）。
 * 浮上・潜行のボタン（rise）でも上下に動ける。水面を抜けると水の上を飛んで見て回れる（空・陸・海鳥。水面から AIR_TOP m まで）。
 * フィールドの端・底・陸・岩（solids）からは出ない。above は今、水の上にいるか（fieldView.js が景色から伝える）。
 * dom：ドラッグを受ける要素（キャンバス）。stick・rise は画面の部品（fieldView.js）が書き込む
 */
export class FieldDive {
  constructor(dom, camera) {
    Object.assign(this, { dom, camera });
    this.pos = { x: 0, y: 3, z: 0 };
    this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = 0; // 0 = -Z を向く
    this.pitch = 0; // 正で見上げる
    this.stick = { x: 0, y: 0 }; // 右が +x、手前が +y
    this.rise = 0; // +1 浮上・-1 潜行
    this.keys = new Set();
    this.depth = 10;
    this.top = 10 + AIR_TOP;
    this.above = false;
    this.solids = [];
    this.heightAt = () => 0;
    this._off = [];
    this._bind();
  }

  _on(target, type, fn, opt) {
    target.addEventListener(type, fn, opt);
    this._off.push(() => target.removeEventListener(type, fn, opt));
  }

  _bind() {
    let look = null;
    this._on(this.dom, 'pointerdown', (e) => {
      if (look) return;
      look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    this._on(window, 'pointermove', (e) => {
      if (!look || e.pointerId !== look.id) return;
      this.yaw += (e.clientX - look.x) * LOOK;
      this.pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, this.pitch - (e.clientY - look.y) * LOOK));
      [look.x, look.y] = [e.clientX, e.clientY];
    });
    const up = (e) => look && e.pointerId === look.id && (look = null);
    this._on(window, 'pointerup', up);
    this._on(window, 'pointercancel', up);
    this._on(window, 'keydown', (e) => {
      if (!KEYS[e.code] || e.target.closest?.('input, textarea, select')) return;
      this.keys.add(KEYS[e.code]);
      e.preventDefault();
    });
    this._on(window, 'keyup', (e) => this.keys.delete(KEYS[e.code]));
    this._on(window, 'blur', () => this.keys.clear());
  }

  /**
   * フィールドに入ったときの立ち位置：端のほうから中心を向く。
   * 陸域は from（立つ所）と to（向く先）で決め（y は水面からの高さ）、小さな生き物に寄れるように地面からの離れを小さくする
   */
  start({ depth, solids, heightAt, view, startY, ceil }) {
    Object.assign(this, { depth, solids, heightAt, top: ceil ?? depth + AIR_TOP }); // ceil：水面の無い深海で上がれる高さ
    this.gap = view ? { floor: 0.3, air: 0.7 } : { floor: FIELD.floorGap, air: AIR_GAP };
    this.pos = { x: 0, y: startY ?? Math.min(depth * 0.45, 5), z: FIELD.half * 0.7 };
    this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = 0;
    this.pitch = 0.05;
    this._clamp();
    if (view) {
      const [x, y, z] = view.from;
      const [tx, ty, tz] = view.to;
      this.look([x, depth + y, z], [tx, depth + ty, tz]);
    }
    this.yaw0 = this.yaw;
    this._apply();
  }

  /** from に立って to を見る */
  look([x, y, z], [tx, ty, tz]) {
    this.pos = { x, y, z };
    this._clamp();
    this.yaw = Math.atan2(tx - this.pos.x, this.pos.z - tz);
    this.pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, Math.atan2(ty - this.pos.y, Math.hypot(tx - this.pos.x, tz - this.pos.z))));
    this._apply();
  }

  /** 群れ t（{ rx, ry, rz, r }）が正面に見える所へ移る。フィールドの中心の側から見る（端に寄った群れでも中に収まる） */
  face(t) {
    const h = Math.hypot(t.rx, t.rz);
    const d = t.r * 2.5 + 3;
    const [ux, uz] = h > 1 ? [-t.rx / h, -t.rz / h] : [0, 1];
    this.pos = { x: t.rx + ux * d, y: Math.min(this.depth - 1.2, t.ry), z: t.rz + uz * d };
    this._clamp();
    const dx = t.rx - this.pos.x;
    const dz = t.rz - this.pos.z;
    this.yaw = Math.atan2(dx, -dz);
    this.pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, Math.atan2(t.ry - this.pos.y, Math.hypot(dx, dz))));
    this._apply();
  }

  /** まだ何も操作していないか */
  get idle() {
    return !this.keys.size && !this.stick.x && !this.stick.y && !this.rise && this.yaw === this.yaw0 && Math.hypot(this.vel.x, this.vel.y, this.vel.z) < 0.01;
  }

  setAspect(aspect) {
    this.camera.aspect = aspect;
    this.camera.fov = fovFor(aspect);
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    const k = this.keys;
    this.yaw += ((k.has('tr') ? 1 : 0) - (k.has('tl') ? 1 : 0)) * TURN * dt;
    let fwd = -this.stick.y + (k.has('f') ? 1 : 0) - (k.has('b') ? 1 : 0);
    let side = this.stick.x + (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0);
    const len = Math.hypot(fwd, side);
    if (len > 1) [fwd, side] = [fwd / len, side / len];
    const rise = Math.max(-1, Math.min(1, this.rise + (k.has('u') ? 1 : 0) - (k.has('d') ? 1 : 0)));
    const sy = Math.sin(this.yaw);
    const cy = Math.cos(this.yaw);
    const cp = Math.cos(this.pitch);
    // 前 = (sin·cosP, sinP, -cos·cosP)、右 = (cos, 0, sin)
    const speed = this.above ? SPEED * AIR_SPEED : SPEED;
    const tx = (fwd * sy * cp + side * cy) * speed;
    const ty = (fwd * Math.sin(this.pitch) + rise * 0.7) * speed;
    const tz = (-fwd * cy * cp + side * sy) * speed;
    // 水の中なので、止まるのも動き出すのもゆっくり（空ではもう少しきびきび）
    const a = 1 - Math.exp(-dt * (this.above ? 4.5 : 3.5));
    this.vel.x += (tx - this.vel.x) * a;
    this.vel.y += (ty - this.vel.y) * a;
    this.vel.z += (tz - this.vel.z) * a;
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.pos.z += this.vel.z * dt;
    this._clamp();
    this._apply();
  }

  _clamp() {
    const p = this.pos;
    const lim = FIELD.half - FIELD.margin;
    p.x = Math.max(-lim, Math.min(lim, p.x));
    p.z = Math.max(-lim, Math.min(lim, p.z));
    // 岩：上を越えられる高さにいなければ、横へ押し出す
    for (const s of this.solids) {
      if (p.y > s.top + 0.4 || p.y < (s.bottom ?? -Infinity) - 0.35) continue; // 浮いている氷は下をくぐれる
      const dx = p.x - s.x;
      const dz = p.z - s.z;
      const d = Math.hypot(dx, dz);
      const r = s.r + 0.35;
      if (d < r) {
        const k = d > 1e-4 ? r / d : 1;
        p.x = s.x + (d > 1e-4 ? dx * k : r);
        p.z = s.z + dz * k;
      }
    }
    const ground = this.heightAt(p.x, p.z);
    const gap = ground > this.depth ? this.gap.air : this.gap.floor;
    const floor = Math.max(ground + gap, Math.min(this.gap.floor, FIELD.floorGap - 0.5));
    p.y = Math.max(floor, Math.min(this.top, p.y));
  }

  _apply() {
    const cam = this.camera;
    const cp = Math.cos(this.pitch);
    cam.position.set(this.pos.x, this.pos.y, this.pos.z);
    cam.lookAt(this.pos.x + Math.sin(this.yaw) * cp, this.pos.y + Math.sin(this.pitch), this.pos.z - Math.cos(this.yaw) * cp);
  }

  dispose() {
    for (const off of this._off) off();
    this._off = [];
  }
}
