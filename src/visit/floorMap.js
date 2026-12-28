import { hiddenInWall } from '../room/embed.js';
import { ib } from '../ui/iconBtn.js';
import { ZONES, floorLabel, floorOrder, zoneCenter } from '../building/blueprint.js';
import { FloorPlan, WALKABLE } from '../room/floorPlan.js';
import { TankManager } from '../tanks/tankManager.js';
import { t as tr } from '../i18n/i18n.js';

/**
 * 訪問中のフロアマップ。階を選び、展示室の名前か地図の場所をタップすると、そこへ移動する（階の切り替えも）。
 * 地図は来館者の歩ける床（展示室・屋外）だけをエリアの色で描き、壁・出入口・置いた物・自分の位置を重ねる。
 */
export class FloorMap {
  constructor({ walk, room, manager, getUnlocked, getFloor, onGo }) {
    Object.assign(this, { walk, room, manager, getUnlocked, getFloor, onGo });
    const el = (this.el = document.createElement('div'));
    el.id = 'walk-map';
    el.hidden = true;
    el.innerHTML = `
      <div class="wm-panel" role="dialog" aria-label="${tr('フロアマップ')}">
        <header><b>${tr('フロアマップ')}</b><small>${tr('行きたい場所をタップ')}</small><button class="wm-close" aria-label="${tr('閉じる')}">${ib('close', tr('閉じる'))}</button></header>
        <nav class="wm-floors"></nav>
        <canvas></canvas>
        <div class="wm-zones"></div>
      </div>`;
    document.body.append(el);
    this.canvas = el.querySelector('canvas');
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('.wm-close')) return this.close();
      const f = e.target.closest('button[data-floor]');
      if (f) return this._show(+f.dataset.floor);
      const z = e.target.closest('button[data-zone]');
      if (z) {
        const zone = ZONES[+z.dataset.zone];
        const c = this._zoneMid(+z.dataset.zone) ?? zoneCenter(zone);
        this._go(c.x, c.z, +z.dataset.zone);
      }
    });
    this.canvas.addEventListener('click', (e) => this._tap(e));
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open() {
    this.el.hidden = false;
    this._show(this.getFloor());
  }

  close() {
    this.el.hidden = true;
  }

  /** 来館者が歩ける床のある階 */
  _floors() {
    const unlocked = this.getUnlocked();
    return floorOrder(unlocked).filter((f) => this._plan(f).active.some((t) => WALKABLE(t)));
  }

  _plan(floor) {
    return floor === this.getFloor() ? this.room.plan : new FloorPlan(floor, this.getUnlocked());
  }

  _show(floor) {
    this.floor = floor;
    this.plan = this._plan(floor);
    const floors = this._floors();
    this.el.querySelector('.wm-floors').innerHTML = floors.slice().reverse().map((f) => `<button data-floor="${f}" class="${f === floor ? 'active' : ''}">${floorLabel(f)}</button>`).join('');
    // この階で歩けるエリア（名前のボタン）
    const ids = new Set();
    this.plan.active.forEach((t, k) => WALKABLE(t) && this.plan.zoneIds[k] >= 0 && ids.add(this.plan.zoneIds[k]));
    this.el.querySelector('.wm-zones').innerHTML = [...ids].map((n) => `<button data-zone="${n}" style="--zc:${ZONES[n].color}">${ZONES[n].name}</button>`).join('');
    this._draw();
  }

  /** エリアの歩ける床の真ん中（ワールド座標） */
  _zoneMid(n) {
    const p = this.plan;
    let sx = 0;
    let sz = 0;
    let c = 0;
    p.active.forEach((t, k) => {
      if (!WALKABLE(t) || p.zoneIds[k] !== n) return;
      const [x, z] = p.cellMin(k % p.GX, Math.floor(k / p.GX));
      sx += x + p.cell / 2;
      sz += z + p.cell / 2;
      c++;
    });
    return c ? { x: sx / c, z: sz / c } : null;
  }

  _draw() {
    const p = this.plan;
    let [i0, j0, i1, j1] = [Infinity, Infinity, -Infinity, -Infinity];
    p.active.forEach((t, k) => {
      if (!WALKABLE(t)) return;
      const i = k % p.GX;
      const j = Math.floor(k / p.GX);
      [i0, j0, i1, j1] = [Math.min(i0, i), Math.min(j0, j), Math.max(i1, i), Math.max(j1, j)];
    });
    [i0, j0, i1, j1] = [i0 - 1, j0 - 1, i1 + 2, j1 + 2];
    const cv = this.canvas;
    const maxW = Math.min(window.innerWidth * 0.92 - 24, 560);
    const maxH = window.innerHeight * 0.5;
    const s = Math.min(maxW / (i1 - i0), maxH / (j1 - j0));
    const W = Math.round((i1 - i0) * s);
    const H = Math.round((j1 - j0) * s);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr;
    cv.height = H * dpr;
    cv.style.width = `${W}px`;
    cv.style.height = `${H}px`;
    this.view = { i0, j0, s };
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const X = (i) => (i - i0) * s;
    const Y = (j) => (j - j0) * s;
    // 床（エリアの色）
    p.active.forEach((t, k) => {
      if (!WALKABLE(t)) return;
      const i = k % p.GX;
      const j = Math.floor(k / p.GX);
      g.fillStyle = ZONES[p.zoneIds[k]]?.color ?? '#8aa';
      g.fillRect(X(i), Y(j), s + 0.5, s + 0.5);
    });
    // 置いた物（階段は金色）
    for (const o of this.manager.objects.values()) {
      if (o.userData.floor !== this.floor || hiddenInWall(o)) continue;
      const def = this.manager.defOf(o);
      const { hx, hz } = TankManager.footprintHalf(def, o.rotation.y);
      const [ci, cj] = [o.position.x / p.cell + p.GX / 2, o.position.z / p.cell + p.Z0];
      g.fillStyle = def.stairs ? '#f2c14e' : 'rgba(12, 40, 64, .78)';
      g.fillRect(X(ci - hx / p.cell), Y(cj - hz / p.cell), (2 * hx * s) / p.cell, (2 * hz * s) / p.cell);
    }
    // 壁（歩ける床の縁と、通れない境）
    g.strokeStyle = '#f4fbff';
    g.lineWidth = Math.max(1.5, s * 0.28);
    g.lineCap = 'round';
    g.beginPath();
    p.active.forEach((t, k) => {
      if (!WALKABLE(t)) return;
      const i = k % p.GX;
      const j = Math.floor(k / p.GX);
      const shut = (a, b) => !WALKABLE(p.at(a, b)) || !p.passable(i, j, a, b);
      if (shut(i + 1, j)) g.moveTo(X(i + 1), Y(j)), g.lineTo(X(i + 1), Y(j + 1));
      if (shut(i - 1, j)) g.moveTo(X(i), Y(j)), g.lineTo(X(i), Y(j + 1));
      if (shut(i, j + 1)) g.moveTo(X(i), Y(j + 1)), g.lineTo(X(i + 1), Y(j + 1));
      if (shut(i, j - 1)) g.moveTo(X(i), Y(j)), g.lineTo(X(i + 1), Y(j));
    });
    g.stroke();
    // エリアの名前
    g.font = `700 ${Math.max(10, Math.min(14, s * 1.6))}px "M PLUS Rounded 1c", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(8, 30, 48, .85)';
    g.fillStyle = '#fff';
    const seen = new Set();
    p.zoneIds.forEach((n, k) => {
      if (n < 0 || seen.has(n) || !WALKABLE(p.active[k])) return;
      seen.add(n);
      const m = this._zoneMid(n);
      const [x, y] = [X(m.x / p.cell + p.GX / 2), Y(m.z / p.cell + p.Z0)];
      g.strokeText(ZONES[n].name, x, y);
      g.fillText(ZONES[n].name, x, y);
    });
    // 自分の位置と向き
    if (this.floor === this.getFloor() && this.walk.active) {
      const { x, z } = this.walk.pos;
      const [px, py] = [X(x / p.cell + p.GX / 2), Y(z / p.cell + p.Z0)];
      const r = Math.max(6, s * 0.9);
      g.save();
      g.translate(px, py);
      g.rotate(this.walk.yaw);
      g.fillStyle = '#ff5a5f';
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, -r * 1.6);
      g.lineTo(r, r * 0.6);
      g.lineTo(0, r * 0.1);
      g.lineTo(-r, r * 0.6);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    }
  }

  /** 地図をタップ：その場所（そのマスのエリアの中）のいちばん近い立てる所へ */
  _tap(e) {
    const r = this.canvas.getBoundingClientRect();
    const { i0, j0, s } = this.view;
    const p = this.plan;
    const fi = (e.clientX - r.left) / s + i0;
    const fj = (e.clientY - r.top) / s + j0;
    const [x, z] = [(fi - p.GX / 2) * p.cell, (fj - p.Z0) * p.cell];
    const k = p.idx(Math.floor(fi), Math.floor(fj));
    const zone = WALKABLE(p.at(Math.floor(fi), Math.floor(fj))) ? p.zoneIds[k] : null;
    this._go(x, z, zone);
  }

  _go(x, z, zoneIndex) {
    this.close();
    this.onGo(this.floor, x, z, zoneIndex);
  }
}
