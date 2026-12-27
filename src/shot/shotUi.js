import { ib } from '../ui/iconBtn.js';
import { t } from '../i18n/i18n.js';
import { VIDEO, guideRect } from './shotPath.js';
import { preloadWait, waitHtml } from './shotWait.js';
import { renderPost, renderPosted } from './shotPostUi.js';
import { withdrawBtn } from './shotWithdraw.js';
import './shot.css';

/**
 * ベストショットの画面。
 *   ・歩く画面の「撮影」ボタン（自分の館を歩いている間だけ）
 *   ・撮影中：4:5 の枠・シャッター・残り時間（#shot-hud）
 *   ・書き出し中・見直し・投稿（shotPostUi.js）：画面全体を覆う（#shot-view。core/viewCover.js で 3D の描画を止める）
 */
export class ShotUi {
  constructor({ onOpen, onClose, onShutter, onRetake, onPost, onBack, onWithdraw }) {
    const open = Object.assign(document.createElement('button'), { type: 'button', className: 'shot-open pill' });
    open.innerHTML = ib('camera', t('撮影'));
    open.addEventListener('click', onOpen);
    document.querySelector('#walk-ui .walk-btns').prepend(open);

    const hud = (this.hud = document.createElement('div'));
    hud.id = 'shot-hud';
    hud.hidden = true;
    hud.innerHTML = `
      <div class="shot-frame"><b class="shot-left" hidden></b></div>
      <p class="shot-tip"></p>
      <button class="shot-close pill" type="button">${ib('close', t('やめる'))}</button>
      <button class="shot-shutter" type="button" aria-label="${t('撮る')}"><i></i></button>`;
    const view = (this.view = document.createElement('div'));
    view.id = 'shot-view';
    view.hidden = true;
    document.body.append(hud, view);
    this.$ = (s) => hud.querySelector(s);
    this.$('.shot-close').addEventListener('click', onClose);
    this.$('.shot-shutter').addEventListener('click', onShutter);
    view.addEventListener('click', (e) => {
      const act = e.target.closest('button[data-act]')?.dataset.act;
      if (act === 'retake') onRetake();
      if (act === 'close') onClose();
      if (act === 'post') onPost();
      if (act === 'back') onBack();
      if (act === 'withdraw') onWithdraw();
    });
    this.urls = [];
    window.addEventListener('resize', () => this._place());
  }

  /** 撮影の画面を出す。video：動画を撮れる端末か（null：確認中。まだ撮れない） */
  aim(video) {
    this._clear();
    preloadWait();
    document.body.classList.add('shooting');
    this.hud.hidden = false;
    this.hud.classList.remove('rec');
    this.$('.shot-left').hidden = true;
    this.$('.shot-shutter').style.setProperty('--k', 0);
    this.$('.shot-shutter').disabled = video === null;
    this.$('.shot-tip').hidden = video === null;
    this.$('.shot-tip').textContent = video ? t('丸いボタンで{0}秒撮ります。撮っている間も歩けます', [VIDEO.sec]) : t('この端末では写真を撮ります');
    this._place();
  }

  /** 撮っている間の残り秒と進み具合（0〜1） */
  recording(k) {
    this.hud.classList.add('rec');
    const left = this.$('.shot-left');
    left.hidden = false;
    const s = String(Math.max(1, Math.ceil((1 - k) * VIDEO.sec)));
    if (left.textContent !== s) left.textContent = s;
    this.$('.shot-shutter').style.setProperty('--k', k);
  }

  /** 書き出し中（0〜1） */
  exporting(k) {
    const pct = `${Math.round(k * 100)}%`;
    if (this.view.dataset.state !== 'export') {
      this._clear();
      this.hud.hidden = true;
      this.view.hidden = false;
      this.view.dataset.state = 'export';
      this.view.innerHTML = waitHtml();
    }
    this.view.querySelector('.shot-wait').style.setProperty('--k', k);
    this.view.querySelector('small').textContent = pct;
  }

  /** Blob の URL（画面を替えるときに _clear で捨てる） */
  _url(blob) {
    const u = URL.createObjectURL(blob);
    this.urls.push(u);
    return u;
  }

  _open(state) {
    this._clear();
    this.hud.hidden = true;
    this.view.hidden = false;
    this.view.dataset.state = state;
    this.view.scrollTop = 0;
  }

  /** 見直し。shot：{ kind: 'video'|'photo', main, thumb, ms, fallback }、gate：投稿できない理由（null なら投稿できる、undefined は確認中） */
  review(shot, gate) {
    this._open('review');
    const url = (blob) => this._url(blob);
    const video = shot.kind === 'video';
    const mb = (shot.main.size / 1e6).toFixed(2);
    this.view.innerHTML = `
      <div class="shot-review">
        ${video ? `<video src="${url(shot.main)}" poster="${url(shot.thumb)}" autoplay loop muted playsinline></video>` : `<img src="${url(shot.main)}" alt="">`}
        ${shot.fallback ? `<p>${t('動画を作れなかったので、写真にしました')}</p>` : ''}
        <small>${video ? t('動画 {0}MB・書き出し {1}秒', [mb, (shot.ms / 1000).toFixed(1)]) : t('写真 {0}MB', [mb])}</small>
        <p class="shot-gate"></p>
        ${withdrawBtn('withdraw', 'pill')}
        <div class="shot-acts">
          <button class="pill" type="button" data-act="close">${ib('close', t('閉じる'))}</button>
          <button class="pill" type="button" data-act="retake">${ib('camera', t('撮り直す'))}</button>
          <button class="pill accent" type="button" data-act="post">${ib('send', t('投稿へ'))}</button>
        </div>
      </div>`;
    this.gate(gate);
    // iOS は muted を属性だけで判定しないことがあるので、値でも入れてから再生する
    const el = this.view.querySelector('video');
    if (el) {
      el.muted = true;
      el.play().catch(() => (el.controls = true)); // 低電力モードなどで自動再生できないときは再生ボタンを出す
    }
  }

  /** 投稿できるかの表示だけを替える（見直しの動画は流したまま）。undo：今日の投稿を取り下げれば投稿できる */
  gate(reason, undo = false) {
    if (this.view.dataset.state !== 'review') return;
    this.view.querySelector('.shot-gate').textContent = reason ?? '';
    const btn = this.view.querySelector('[data-act="post"]');
    btn.hidden = !!reason;
    btn.disabled = reason === undefined;
    this.view.querySelector('[data-act="withdraw"]').hidden = !undo;
  }

  /** 投稿の画面。返り値は renderPost と同じ */
  post(shot, opts) {
    this._open('post');
    return renderPost(this.view, { thumbUrl: this._url(shot.thumb), ...opts });
  }

  posted(shot, scope) {
    this._open('posted');
    renderPosted(this.view, { thumbUrl: this._url(shot.thumb), scope });
  }

  hide() {
    this._clear();
    this.hud.hidden = true;
    document.body.classList.remove('shooting');
  }

  _clear() {
    this.view.hidden = true;
    this.view.innerHTML = '';
    delete this.view.dataset.state;
    for (const u of this.urls) URL.revokeObjectURL(u);
    this.urls = [];
  }

  /** 枠を画面の中央に置く（写る範囲と同じ計算） */
  _place() {
    if (this.hud.hidden) return;
    const r = guideRect(window.innerWidth, window.innerHeight);
    Object.assign(this.$('.shot-frame').style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  }
}
