import { DESTINATIONS } from '../expedition/creatureData.js';
import { WorldMap } from '../map/worldMap.js';
import { coinText } from './currency.js';
import { icon } from './icons.js';

/** 右側の操作ボタン（ホームのメールなどと同じ線アイコン＋短いラベル） */
const TOOLS = [['home', 'move', '立地'], ['trips', 'survey', '調査隊'], ['stamps', 'stamp', 'スタンプ']];

/**
 * 地図ページ：採取地・自分の立地・同盟の仲間とフレンドの水族館を表示する。「スタンプ」で現実の水族館のスタンプ帳（stampView.js）を開く。
 * 開くと自分の立地を中心に表示する（立地が無ければ日本全体）。世界全体はピンチ・ホイールで縮小して見る。
 * ピンをタップすると onDest / onPlace を呼ぶ。
 * 立地の位置決め（「立地」／「移転」）：ボタンで位置決めモードに入り、その間だけ地図のタップが候補地の印になる（ピンは反応しない）。
 * 候補地は何度でも置き直せ、下の帯の「ここに移転する」で初めて確定する（onHomeSet）。「やめる」か地図を閉じると元の立地のまま。
 */
export class MapPage {
  constructor({ el, getHome, getLevel, getMoveCost, canAfford, isTripDone, loadPlaces, onDest, onPlace, onHomeSet, onTrips, onStamps, toast }) {
    Object.assign(this, { el, getHome, getLevel, getMoveCost, canAfford, isTripDone, loadPlaces, onDest, onPlace, onHomeSet, onTrips, onStamps, toast });
    this.picking = false;
    this.cand = null; // 位置決め中の候補地 { lat, lon }（確定前）
    this.places = [];
    el.innerHTML = `<canvas id="map-canvas" aria-label="地図"></canvas>
      <div id="map-actions">${TOOLS.map(([id, ic, label]) => `<button data-map="${id}" aria-label="${label}"><span class="sa-ico">${icon(ic, 24)}</span><span class="ma-label">${label}</span></button>`).join('')}</div>
      <p id="map-note" hidden></p>
      <div id="map-pick" hidden><b class="mp-spot"></b><small class="mp-cost"></small>
        <div class="mp-btns"><button data-pick="cancel">やめる</button><button data-pick="ok" class="primary" disabled></button></div></div>
      <p id="map-legend"><i style="background:#ffd36b"></i>自分<i style="background:#ff9f2e"></i>採取地<i style="background:#35c98b"></i>同盟<i style="background:#58b7ff"></i>フレンド</p>`;
    this.map = new WorldMap({
      canvas: el.querySelector('#map-canvas'),
      onPin: (pin) => this._pin(pin),
      onPoint: (p) => this._point(p),
    });
    el.querySelector('#map-actions').addEventListener('click', (e) => {
      const id = e.target.closest('button[data-map]')?.dataset.map;
      if (id === 'home') this._setPicking(!this.picking);
      else if (id === 'trips') this.onTrips();
      else if (id === 'stamps') this.onStamps();
    });
    el.querySelector('#map-pick').addEventListener('click', (e) => {
      const act = e.target.closest('button[data-pick]')?.dataset.pick;
      if (act === 'cancel') this._setPicking(false);
      else if (act === 'ok') this._confirm();
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  /** 採取地のピンの画面上の位置（操作の案内で指し示す）。地図を閉じていれば null。画面の外なら地図をそのピンへ寄せる */
  pinRect(destId) {
    if (!this.isOpen) return null;
    const d = DESTINATIONS.find((x) => x.id === destId);
    if (!d || !this.map.view) return null;
    const c = this.map.canvas.getBoundingClientRect();
    let p = this.map._screen(d.lat, d.lon);
    if (this.map.w && (p.x < 32 || p.x > this.map.w - 72 || p.y < 32 || p.y > this.map.h - 48)) {
      this.map.centerOn(d.lat, d.lon); // 立地を中心に開くので、案内の採取地が外れていることがある
      p = this.map._screen(d.lat, d.lon);
    }
    const x = c.left + p.x;
    const y = c.top + p.y;
    return new DOMRect(x - 16, y - 16, 32, 32);
  }

  async open() {
    this.el.hidden = false;
    document.body.classList.add('map-open');
    this.refresh();
    this.map.frameStart(this.getHome());
    this.map.resize();
    try {
      await this.map.ensureLand();
    } catch (err) {
      console.error(err);
      this.toast('地図を読み込めませんでした', { error: true });
    }
    try {
      this.places = await this.loadPlaces();
    } catch (err) {
      console.error(err); // 同盟の設定前でも採取地は使える
      this.places = [];
    }
    this.refresh();
  }

  close() {
    this.el.hidden = true;
    document.body.classList.remove('map-open');
    this._setPicking(false);
  }

  toggle() {
    return this.isOpen ? this.close() : this.open();
  }

  /** ピンを最新の状態にする */
  refresh() {
    if (!this.isOpen) return;
    const level = this.getLevel();
    const pins = DESTINATIONS.map((d) => ({
      kind: this.isTripDone(d.id) ? 'done' : d.stage > level ? 'locked' : 'dest',
      id: d.id, lat: d.lat, lon: d.lon, label: d.name,
    }));
    for (const p of this.places) if (p.lat != null) pins.push({ kind: p.kind, id: p.id, lat: p.lat, lon: p.lon, label: p.name });
    const home = this.getHome();
    if (home) pins.push({ kind: 'me', id: 'me', lat: home.lat, lon: home.lon, label: '自分の水族館' });
    const btn = this.el.querySelector('[data-map=home]');
    btn.querySelector('.ma-label').textContent = home ? '移転' : '立地';
    btn.setAttribute('aria-label', home ? '立地を移転' : '立地を設定');
    this.map.setPins(pins);
  }

  /** 位置決めモードの入り切り。入るときも出るときも候補地は捨てる */
  _setPicking(on) {
    this.picking = on;
    this.cand = null;
    this.map.setMark(null);
    this.el.classList.toggle('picking', on);
    this.el.querySelector('#map-note').hidden = !on;
    this.el.querySelector('#map-pick').hidden = !on;
    this.el.querySelector('[data-map=home]').classList.toggle('active', on);
    if (on) this._renderPick();
  }

  /** 位置決めモードの案内（上）と、候補地・費用・確定のボタン（下の帯） */
  _renderPick() {
    const moving = !!this.getHome();
    const cost = moving ? this.getMoveCost() : 0;
    const lack = moving && !this.canAfford(cost);
    const [tap, zoom] = matchMedia('(pointer: coarse)').matches ? ['タップ', 'ピンチ'] : ['クリック', 'ホイール'];
    const q = (sel) => this.el.querySelector(sel);
    q('#map-note').textContent = `${moving ? '移転先を選んでいます' : '水族館を建てる場所を選んでいます'}。${tap}で候補地、ドラッグで移動、${zoom}で拡大（決定は下のボタン）`;
    const c = this.cand;
    q('.mp-spot').textContent = c
      ? `候補地：${c.lat < 0 ? '南緯' : '北緯'}${Math.abs(c.lat).toFixed(1)}°・${c.lon < 0 ? '西経' : '東経'}${Math.abs(c.lon).toFixed(1)}°`
      : `地図を${tap}して候補地を置いてください`;
    const cst = q('.mp-cost');
    cst.textContent = !moving
      ? '最初の設定は無料。位置は0.1度単位で公開されます'
      : `移転費用 ${coinText(cost)}${lack ? '（コインが足りません）' : ''}。航海中の調査隊の残り時間も新しい距離に変わります`;
    cst.classList.toggle('lack', lack);
    const ok = q('[data-pick=ok]');
    ok.textContent = moving ? 'ここに移転する' : 'ここに建てる';
    ok.disabled = !c || lack || !!this._busy;
  }

  /** 位置決め中のタップ：候補地を置く（置き直す）だけで、確定はしない */
  _point(p) {
    if (!this.picking) return false;
    const round = (v, max) => Math.round(Math.min(max, Math.max(-max, v)) * 10) / 10;
    this.cand = { lat: round(p.lat, 85), lon: round(p.lon, 180) };
    this.map.setMark({ ...this.cand, label: '候補地' });
    this._renderPick();
    return true;
  }

  /** 「ここに移転する」：費用の支払いと立地の変更は onHomeSet。できなかったとき（false）は位置決めを続ける */
  async _confirm() {
    if (!this.cand || this._busy) return;
    this._busy = true;
    let done = false;
    try {
      done = (await this.onHomeSet(this.cand)) !== false;
    } finally {
      this._busy = false;
    }
    if (done) this._setPicking(false);
    else if (this.picking) this._renderPick();
  }

  _pin(pin) {
    if (pin.kind === 'me') return;
    if (pin.kind === 'ally' || pin.kind === 'friend') this.onPlace(pin);
    else this.onDest(pin.id);
  }
}
