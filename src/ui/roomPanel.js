import { confirmAttr } from './confirmClick.js';
import { ib, tabIb, dotIb } from './iconBtn.js';
import { FLOOR_TYPES, WALL_TYPES, defaultLight, zoneLookOf, setZoneLook } from '../room/roomData.js';
import { ZONE_TYPE, getZone, zoneCenter } from '../building/blueprint.js';
import { roomWallFaces, sameFace, setRoomWalls, setWallLook, wallLookOf } from '../room/wallLook.js';
import { TUBE, tubeSize } from '../room/tubeLight.js';
import { t as tr } from '../i18n/i18n.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** 壁を自由に編集できるレベル */
export const WALL_EDIT_LEVEL = 4;

/**
 * 部屋の編集パネル（床・壁・照明）。床・天井は、部屋を選んでいるときはその部屋だけ、選ぶ前は全館の設定を変える。壁は、部屋を選んでから1枚ずつタップで選んで変える。
 * 設定オブジェクト settings を直接書き換え、onChange(kind) で反映を依頼する。
 * kind: 'look' | 'lights'
 */
export class RoomPanel {
  constructor({ el, getSettings, getPlan, getLevel, onChange, getSkins }) {
    Object.assign(this, { el, getSettings, getPlan, getLevel, onChange, getSkins });
    this.brush = 'add';
    this.section = 'floor';
    this.lightIndex = 0;
    this.zone = null; // 編集中の部屋（選ぶ前は null）
    this.wall = null; // 編集中の壁の面（room/wallLook.js）

    el.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (btn) this._act(btn.dataset.act, btn.dataset.v);
    });
    el.addEventListener('input', (e) => {
      const input = e.target.closest('[data-field]');
      if (input) this._field(input.dataset.field, input.type === 'color' ? input.value : Number(input.value), input);
    });
  }

  render() {
    const s = this.getSettings();
    const look = this._look();
    const tab = (id, ic, label) => `<button data-act="section" data-v="${id}" class="${this.section === id ? 'active' : ''}">${tabIb(ic, label)}</button>`;
    let body = '';
    if (this.section === 'floor') body = this._lookSection('floor', FLOOR_TYPES, look);
    else if (this.section === 'wall') body = this._hallZone ? this._oneWallSection() : this._lookSection('wall', WALL_TYPES, look);
    else if (this.section === 'ceiling') body = `${this._lookSection('ceiling', [], look)}<p class="note">${tr('天井と照明器具は、天井より低い位置から部屋を見たときに表示されます。')}</p>`;
    else if (this.section === 'walls') body = this._wallSection();
    else body = this._lightSection(s.lights);
    this.el.innerHTML = `<div class="seg">${tab('floor', 'floor', tr('床'))}${tab('wall', 'wall', tr('壁'))}${tab('ceiling', 'ceiling', tr('天井'))}${tab('light', 'lamp', tr('照明'))}${tab('walls', 'plan', tr('間取り'))}</div>${body}`;
  }

  setVisible(visible) {
    this.el.hidden = !visible;
    if (visible) this.render();
    this.onChange('light-mode', visible && this.section === 'light');
    this.onChange('wall-mode', visible && this._wallsOn);
    this._syncPick();
  }

  /** 編集中の部屋が展示室なら、その部屋（床と壁を変えられるのは展示室だけ） */
  get _hallZone() {
    const zone = this.zone ? getZone(this.zone) : null;
    return zone?.type === ZONE_TYPE.HALL ? zone : null;
  }

  /** 壁を選ぶ操作を、壁のタブを出している間だけ使えるようにする */
  _syncPick() {
    const on = !this.el.hidden && this.section === 'wall' && !!this._hallZone;
    // 間取りを変えて無くなった壁は、選んだままにしない
    if (this.wall && !(on && roomWallFaces(this.getPlan(), this.zone).some((w) => sameFace(w, this.wall)))) this.wall = null;
    this.onChange('wall-pick', on ? { zone: this.zone, wall: this.wall } : null);
  }

  /** 壁がタップで選ばれたとき */
  selectWall(w) {
    this.wall = w;
    this._syncPick();
    this.render();
  }

  /** 選んだ壁1枚の壁材と色 */
  _oneWallSection() {
    if (!this.wall) return `<p class="note">${tr('変える壁をタップしてください。壁は折れ目ごとに1枚で、青い線の区切りが1枚分です。')}</p>`;
    const look = wallLookOf(this.getSettings(), this.getPlan(), this.wall);
    return `
      <p class="note">${tr('選んだ壁（オレンジの線）だけを変えます。')}</p>
      <div class="seg">${WALL_TYPES.map((t) => `<button data-act="wall-type" data-v="${t.id}" class="${look.type === t.id ? 'active' : ''}">${t.label}</button>`).join('')}</div>
      <div class="row wrap"><span class="label">${tr('色')}</span><input type="color" data-field="wall-color" value="${look.color}">
        <button data-act="wall-reset" ${confirmAttr({ title: tr('元に戻す'), text: tr('この壁だけに決めた素材と色を消して、部屋の設定に戻します。'), ok: tr('元に戻す') })} ${look.own ? '' : 'disabled'}>${ib('restore', tr('元に戻す'))}</button>
        <button data-act="wall-all" ${confirmAttr({ title: tr('この部屋の壁すべてに使う'), text: tr('ほかの壁に個別に決めた素材と色は、この壁と同じものに置き換わります。'), ok: tr('すべての壁に使う'), danger: false })}>${ib('wallAll', tr('この部屋の壁すべてに使う'))}</button></div>`;
  }

  /** 選んだ壁の見た目を、編集中の部屋の壁すべてに使う */
  _wallToAll() {
    const s = this.getSettings();
    const plan = this.getPlan();
    const look = wallLookOf(s, plan, this.wall);
    setRoomWalls(s, plan, this.zone, look.own ? look : null); // 元に戻した壁を使うときは、全部を元に戻す
  }

  get _wallsOn() {
    return this.section === 'walls' && this.getLevel() >= WALL_EDIT_LEVEL;
  }

  _wallSection() {
    if (this.getLevel() < WALL_EDIT_LEVEL) return `<p class="note">${tr('水族館をレベル{0}に拡張すると、壁を自由に増やしたり撤去したりできます。', [WALL_EDIT_LEVEL])}</p>`;
    const b = (id, ic, label) => `<button data-act="brush" data-v="${id}" class="${this.brush === id ? 'active' : ''}">${tabIb(ic, label)}</button>`;
    return `<div class="seg">${b('add', 'wallAdd', tr('壁を追加'))}${b('remove', 'wallCut', tr('壁を撤去'))}</div>
      <p class="note">${tr('マス目の角を2か所タップすると、その間の壁を変更します。壁の移動は、撤去してから追加します。')}</p>`;
  }

  /** 電球のドラッグなどで照明が選ばれたとき */
  selectLight(i) {
    if (this.lightIndex === i) return;
    this.lightIndex = i;
    this.onChange('light-select', i);
    this.render();
  }

  /** 照明を編集する部屋（null で部屋の外） */
  setFocus(zone) {
    this.zone = zone;
    const own = this._zoneLights();
    if (!own.includes(this.lightIndex)) this.lightIndex = own[0] ?? -1;
    this.onChange('light-select', this.lightIndex);
    this.wall = null;
    this._syncPick();
    this.render();
  }

  /** 編集中の部屋の照明（全照明での番号） */
  _zoneLights() {
    return this.getSettings().lights.map((l, i) => (l.zone === this.zone ? i : -1)).filter((i) => i >= 0);
  }

  /** 部屋の床・天井のタップで照明を追加する */
  addLightAt(x, z) {
    if (!this.zone) return false;
    const s = this.getSettings();
    s.lights.push(defaultLight(x, z, this.zone));
    this.lightIndex = s.lights.length - 1;
    this.onChange('lights');
    this.onChange('light-select', this.lightIndex);
    this.render();
    return true;
  }

  /** いま変える相手（選んだ部屋か全館）の見た目 */
  _look() {
    return zoneLookOf(this.getSettings(), this.zone);
  }

  /** 見た目を変える。部屋を選んでいるときはその部屋だけ、選ぶ前は全館の設定 */
  _setLook(kind, prop, value) {
    const s = this.getSettings();
    if (kind === 'wall' && this.wall) {
      const plan = this.getPlan();
      const { color, type } = wallLookOf(s, plan, this.wall);
      setWallLook(s, plan.floor, this.wall, { color, type, [prop]: value });
    } else if (this.zone) setZoneLook(s, this.zone, { [prop === 'type' ? `${kind}Type` : kind]: value });
    else s[kind][prop] = value;
  }

  /** look は _look() */
  _lookSection(kind, types, look) {
    const zone = this.zone ? getZone(this.zone) : null;
    // 床と壁を変えられるのは展示室だけ（バックヤードと屋外は決まった見た目）
    if (zone && zone.type !== ZONE_TYPE.HALL && (kind !== 'ceiling' || zone.type === ZONE_TYPE.OUTDOOR)) return `<p class="note">${tr('「{0}」の見た目は変えられません。', [esc(zone.name)])}</p>`;
    const own = zone && [kind, `${kind}Type`].some((k) => this.getSettings().zoneLook?.[zone.id]?.[k]);
    return `
      <p class="note">${zone ? tr('「{0}」だけを変えます。', [esc(zone.name)]) : kind === 'wall' ? tr('全館の設定です。部屋をタップして選ぶと、壁を1枚ずつ変えられます（1枚ずつ変えた所は、全館の設定では変わりません）。') : tr('全館の設定です。部屋をタップして選ぶと、その部屋だけを変えられます（部屋ごとに変えた所は、全館の設定では変わりません）。')}</p>
      <div class="seg" ${types.length ? '' : 'hidden'}>${types.map((t) => `<button data-act="${kind}-type" data-v="${t.id}" class="${look[`${kind}Type`] === t.id ? 'active' : ''}">${t.label}</button>`).join('')}</div>
      <div class="row"><span class="label">${tr('色')}</span><input type="color" data-field="${kind}-color" value="${look[kind]}">
        ${zone ? `<button data-act="look-reset" ${confirmAttr({ title: tr('全館の設定に戻す'), text: tr('この部屋だけに決めた素材と色を消して、全館の設定に戻します。'), ok: tr('元に戻す') })} data-v="${kind}" ${own ? '' : 'disabled'}>${ib('restore', tr('全館の設定に戻す'))}</button>` : ''}</div>`;
  }

  /** 照らす向き：真上から見た方角（0°=手前）と、真下からの傾き */
  _aim(l) {
    const dx = l.tx - l.x;
    const dz = l.tz - l.z;
    const reach = Math.hypot(dx, dz);
    const yaw = reach < 1e-3 ? 0 : (((Math.round((Math.atan2(dx, dz) * 180) / Math.PI / 5) * 5) % 360) + 360) % 360;
    return { yaw, tilt: Math.round((Math.atan2(reach, Math.max(0.05, l.height)) * 180) / Math.PI) };
  }

  /** 向き・傾きから照射点を決める */
  _setAim(l, yaw, tilt) {
    const reach = Math.max(0.05, l.height) * Math.tan((Math.min(70, tilt) * Math.PI) / 180);
    l.tx = l.x + Math.sin((yaw * Math.PI) / 180) * reach;
    l.tz = l.z + Math.cos((yaw * Math.PI) / 180) * reach;
  }

  _lightSection(lights) {
    if (!this.zone) {
      return `<p class="note">${tr('編集する部屋をタップしてください。真上から見た部屋で、床をタップして照明を追加できます。照明はその部屋の中だけを照らします（数の上限はありません）。')}</p>`;
    }
    const own = this._zoneLights();
    const l = own.includes(this.lightIndex) ? lights[this.lightIndex] : null;
    const chips = own.map((i, k) => `<button data-act="light-pick" data-v="${i}" class="${i === this.lightIndex ? 'active' : ''}">${ib('lamp', tr('照明'), k + 1)}</button>`).join('');
    const head = `<div class="row"><b>${tr('{0} の照明', [getZone(this.zone)?.name ?? ''])}</b></div>`;
    const range = (name, label, min, max, step, value, unit) =>
      `<label class="slider">${label}<input type="range" data-field="light-${name}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${value}${unit}</output></label>`;
    return `${head}
      <div class="seg">${chips}
        <button data-act="light-add" data-repeat>${ib('plus', tr('追加'))}</button>
        <button data-act="light-remove" ${confirmAttr({ title: tr('照明の削除'), text: tr('選んでいる照明を1つ取り外します。'), ok: tr('削除') })} class="danger" ${l ? '' : 'disabled'}>${ib('trash', tr('削除'))}</button></div>
      <p class="note">${tr('床をタップするとその場所に照明を追加できます。リングをドラッグで移動。置いたあと、照らす向きは「向き」「傾き」か、白い ● のドラッグで調整できます。')}</p>
      ${l ? `
      ${range('height', tr('高さ'), 0.5, 5, 0.05, l.height, 'm')}
      ${range('yaw', tr('向き'), 0, 355, 5, this._aim(l).yaw, '°')}
      ${range('tilt', tr('傾き'), 0, 70, 1, this._aim(l).tilt, '°')}
      <div class="row"><button data-act="light-down">${ib('lampDown', tr('真下に向ける'))}</button></div>
      ${range('intensity', tr('光量'), 0, 4, 0.05, l.intensity, '')}
      ${range('angle', tr('照射角'), 20, 150, 5, l.angle, '°')}
      ${this._fixtureRow(l)}
      ${l.fixture === 'tube' ? `${range('tubeD', tr('直径'), TUBE.d[0], TUBE.d[1], 0.1, tubeSize(l).d, 'm')}${range('tubeH', tr('筒の高さ'), TUBE.h[0], TUBE.h[1], 0.1, tubeSize(l).h, 'm')}
      <p class="note">${tr('光る円筒は、筒の底が「高さ」の位置に来ます（天井に収まらなければ上げます）。影は落としません。天井・壁を暗くすると映えます。')}</p>` : ''}
      <div class="row"><span class="label">${tr('色調')}</span><input type="color" data-field="light-color" value="${l.color}">
        <button data-act="light-preset" data-v="#ffd9a8">${dotIb('#ffd9a8', tr('電球色'))}</button>
        <button data-act="light-preset" data-v="#fff6e8">${dotIb('#fff6e8', tr('温白色'))}</button>
        <button data-act="light-preset" data-v="#e8f2ff">${dotIb('#e8f2ff', tr('昼光色'))}</button></div>` : ''}`;
  }

  /** 照明器具のデザイン（内装ガチャの物は持っている数まで） */
  _fixtureRow(l) {
    const list = this.getSkins?.('light') ?? [];
    if (list.length < 2) return '';
    const cur = l.fixture ?? list[0].id;
    return `<div class="row wrap"><span class="label">${tr('器具')}</span>${list.map((f) => `<button data-act="light-fixture" data-v="${f.id}" class="${cur === f.id ? 'active' : ''}" ${cur !== f.id && f.left === 0 ? 'disabled' : ''}>${f.name}${f.left == null ? '' : ` ×${f.left}`}</button>`).join('')}</div>`;
  }

  _act(act, v) {
    const s = this.getSettings();
    if (act === 'section') {
      this.section = v;
      this.render();
      this.onChange('light-mode', v === 'light');
      this.onChange('wall-mode', this._wallsOn);
      this._syncPick();
      return;
    }
    if (act === 'brush') {
      this.brush = v;
      return this.render();
    }
    if (act === 'floor-type' || act === 'wall-type') this._setLook(act.slice(0, -5), 'type', v);
    else if (act === 'wall-reset') setWallLook(s, this.getPlan().floor, this.wall, null);
    else if (act === 'wall-all') this._wallToAll();
    else if (act === 'look-reset') setZoneLook(s, this.zone, { [v]: null, [`${v}Type`]: null });
    else if (act === 'light-pick') {
      this.lightIndex = Number(v);
      this.onChange('light-select', this.lightIndex);
    } else if (act === 'light-down') {
      const l = s.lights[this.lightIndex];
      [l.tx, l.tz] = [l.x, l.z];
      this.onChange('light-update', this.lightIndex);
      return this.render();
    }
    else if (act === 'light-add' && this.zone) {
      const c = zoneCenter(getZone(this.zone));
      s.lights.push(defaultLight(c.x, c.z, this.zone));
      this.lightIndex = s.lights.length - 1;
    } else if (act === 'light-remove' && s.lights[this.lightIndex]?.zone === this.zone) {
      s.lights.splice(this.lightIndex, 1);
      this.lightIndex = this._zoneLights()[0] ?? -1;
    } else if (act === 'light-fixture' && s.lights[this.lightIndex]) {
      s.lights[this.lightIndex].fixture = v; // 器具の形が変わるので照明を作り直す（下の lights）
    } else if (act === 'light-preset') {
      s.lights[this.lightIndex].color = v;
      this.onChange('light-update', this.lightIndex);
      return this.render();
    }
    this.onChange(act.startsWith('light') ? 'lights' : 'look');
    if (act.startsWith('light')) this.onChange('light-select', this.lightIndex);
    this.render();
  }

  _field(field, value, input) {
    const s = this.getSettings();
    if (field.endsWith('-color') && field !== 'light-color') {
      this._setLook(field.slice(0, -6), 'color', value);
      const reset = this.el.querySelector('[data-act="look-reset"], [data-act="wall-reset"]'); // 色を選んでいる間は描き直せないので、ボタンだけ使えるようにする
      if (reset) reset.disabled = false;
    } else if (field === 'light-yaw' || field === 'light-tilt') {
      const l = s.lights[this.lightIndex];
      const cur = this._aim(l);
      this._setAim(l, field === 'light-yaw' ? value : cur.yaw, field === 'light-tilt' ? value : cur.tilt);
      input.parentElement.querySelector('output').textContent = `${value}°`;
      return this.onChange('light-update', this.lightIndex);
    } else if (field.startsWith('light-')) {
      s.lights[this.lightIndex][field.slice(6)] = value;
      const out = input.parentElement.querySelector('output');
      if (out) out.textContent = `${value}${out.textContent.replace(/^[-\d.]+/, '')}`;
      return this.onChange('light-update', this.lightIndex);
    }
    this.onChange('look');
  }

  refresh() {}
}
