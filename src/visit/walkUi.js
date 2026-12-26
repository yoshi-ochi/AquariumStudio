import { floorLabel } from '../building/blueprint.js';
import { icon } from '../ui/icons.js';
import { t } from '../i18n/i18n.js';

/** スティックの半径(px)。これだけ倒すと最高速 */
const STICK_R = 46;

/**
 * 館内を歩く間の画面：左下の仮想スティック、右下の「マップ」「俯瞰」ボタン、階段の前で出る上下の階へのボタン。
 * walk: WalkMode、onMap: フロアマップを開く、onToggle(walking): 歩く／俯瞰の切り替え、
 * stairsTo(floor, dir): 階段で行ける階、onStairs(floor): その階へ移る
 */
export class WalkUi {
  constructor({ walk, onMap, onToggle, stairsTo, onStairs }) {
    Object.assign(this, { walk, onMap, onToggle, stairsTo, onStairs });
    const root = (this.root = document.createElement('div'));
    root.id = 'walk-ui';
    root.hidden = true;
    root.innerHTML = `
      <div class="walk-stick" aria-label="${t('移動スティック')}"><i></i></div>
      <div class="walk-btns">
        <button class="walk-map pill" type="button">${t('{0}マップ', [icon('map', 18)])}</button>
        <button class="walk-mode pill" type="button"></button>
      </div>
      <div class="walk-stairs" hidden></div>
      <p class="walk-hint">${t('左のスティックで歩く・画面をドラッグで向きを変える')}</p>`;
    document.body.append(root);
    this.$ = (s) => root.querySelector(s);
    this.$('.walk-map').addEventListener('click', () => this.onMap());
    this.$('.walk-mode').addEventListener('click', () => this.onToggle(!this.walking));
    this.$('.walk-stairs').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-floor]');
      if (b) this.onStairs(+b.dataset.floor);
    });
    this._bindStick();
    this.stairsKey = '';
    this.walking = true;
  }

  _bindStick() {
    const base = this.$('.walk-stick');
    const knob = base.querySelector('i');
    let id = null;
    let cx = 0;
    let cy = 0;
    const set = (x, y) => {
      const d = Math.hypot(x, y);
      const k = d > STICK_R ? STICK_R / d : 1;
      [x, y] = [x * k, y * k];
      knob.style.transform = `translate(${x}px, ${y}px)`;
      // 中心付近は遊び（指のぶれで動かない）
      const m = Math.hypot(x, y) / STICK_R;
      const g = m < 0.12 ? 0 : (m - 0.12) / 0.88 / (m || 1);
      this.walk.stick = { x: (x / STICK_R) * g, y: (y / STICK_R) * g };
    };
    // 前の指がもう押さえていなければ、新しいタッチで取り直す（離した知らせが欠けても効かないままにしない）
    base.addEventListener('pointerdown', (e) => {
      if (id !== null && id !== e.pointerId && base.hasPointerCapture?.(id)) return;
      id = e.pointerId;
      const r = base.getBoundingClientRect();
      [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
      try {
        base.setPointerCapture(id); // 指がスティックの外へ出ても追う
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
      this.walk.stick = { x: 0, y: 0 };
    };
    this._releaseStick = release;
    // 離した知らせは画面のどこに届いても受け取る（スティックの上だけで待つと、倒れたまま歩き続けることがある。src/reserve/fieldView.js と同じ）
    const end = (e) => id !== null && e.pointerId === id && release();
    for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, end, true);
    base.addEventListener('lostpointercapture', (e) => e.target === base && end(e));
    // iPhone で指の知らせが欠けても、画面から指が全部離れたら止める。アプリを切り替えたときも止める
    for (const t of ['touchend', 'touchcancel']) window.addEventListener(t, (e) => id !== null && e.touches.length === 0 && release(), true);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', () => document.hidden && release());
  }

  /** own：自分の館を歩く（ホームの下部メニューなどを隠す） */
  show(on, own = false) {
    this.root.hidden = !on;
    document.body.classList.toggle('strolling', on && own);
    document.body.classList.toggle('walking', on && this.walking);
    // 操作の説明は歩き始めるたびに出し直す（数秒で消える）
    const hint = this.$('.walk-hint');
    hint.style.animation = 'none';
    void hint.offsetWidth;
    hint.style.animation = '';
    if (!on) this._releaseStick();
  }

  /** 歩く（true）／俯瞰（false）の表示を切り替える */
  setWalking(walking) {
    this.walking = walking;
    this.root.classList.toggle('bird', !walking);
    this.$('.walk-mode').innerHTML = walking ? t('{0}俯瞰で見る', [icon('layout', 18)]) : t('{0}館内を歩く', [icon('people', 18)]);
    document.body.classList.toggle('walking', !this.root.hidden && walking);
    if (!walking) this._releaseStick();
  }

  /** 毎コマ：近くに階段があれば上下の階へのボタンを出す */
  update() {
    const stairs = this.walking ? this.walk.stairsNear() : null;
    const floor = stairs?.userData.floor;
    const key = stairs ? `${floor}` : '';
    if (key === this.stairsKey) return;
    this.stairsKey = key;
    const box = this.$('.walk-stairs');
    const items = stairs ? [['up', '▲'], ['down', '▼']].map(([dir, mark]) => {
      const to = this.stairsTo(floor, dir);
      return to == null ? '' : `<button class="pill accent" data-floor="${to}">${t('{0} {1}へ', [mark, floorLabel(to)])}</button>`;
    }).join('') : '';
    box.innerHTML = items ? `<b>${t('階段')}</b>${items}` : '';
    box.hidden = !items;
  }
}
