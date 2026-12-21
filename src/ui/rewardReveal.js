import './reward.css';
import { blockHtml, detailHtml, keyOf, targetOf } from './rewardBlocks.js';
import { t } from '../i18n/i18n.js';

export { creatureGains } from './rewardBlocks.js';

/**
 * 獲得アイテム一覧。受け取った物・ガチャで出た物を、画面中央にブロックで並べる。
 *   gain([{ kind: 'coin', n: 5000 }, …])   書き方は rewardBlocks.js
 * - 続けて呼ばれた分（コインとダイヤが別々に渡されるなど）は1つの一覧にまとめる。同じ物は数を足す。
 * - どこをタップしても閉じる。ブロックのタップはその物の詳細を出す。
 * - 閉じると、コインとダイヤは上部の資産へ、それ以外はメニューの「アイテム」へ入っていく。
 */
const BATCH_MS = 80; // この間に届いた分を1つにまとめる
const GUARD_MS = 350; // 開いた直後のタップでは閉じない（押し間違い防止）
const FLY_MAX = 14; // 飛ばすブロックの上限（多いときは残りを消すだけ）

let previews = new Map();
let pending = [];
let timer = 0;
let open = null; // { el, list, at, pick }

/** サムネイルの入れ物（main.js が起動時に渡す） */
export function setRewardPreviews(map) {
  previews = map;
}

function merge(list, entries) {
  for (const raw of entries) {
    if (!raw || !(raw.n > 0 || raw.n == null)) continue;
    const e = { n: 1, ...raw };
    const hit = list.find((x) => keyOf(x) === keyOf(e));
    const notes = e.note ? [e.note] : [];
    if (hit) {
      hit.n += e.n;
      hit.notes = [...new Set([...(hit.notes ?? []), ...notes])];
    } else list.push({ ...e, notes });
  }
  return list;
}

/** 獲得アイテム一覧を出している・出す予定があるか（チュートリアルを重ねないため） */
export function rewardBusy() {
  return pending.length > 0 || !!document.getElementById('login-bonus') || !!(open && open.el.isConnected);
}

/** 受け取った物を一覧に出す */
export function gain(entries) {
  if (open && !open.el.isConnected) open = null; // ほかの処理で外された一覧は閉じたものとする
  if (open) {
    merge(open.list, entries);
    return render();
  }
  merge(pending, entries);
  clearTimeout(timer);
  timer = setTimeout(flush, BATCH_MS);
}

/** 起動画面・起動時の案内・採取の様子の再生・ガチャの開封の演出・購入の待ち画面・ミニゲームの途中か */
export function sceneBusy() {
  const splash = document.getElementById('splash');
  return !!((splash && !splash.hidden && getComputedStyle(splash).display !== 'none') || document.querySelector('#fishing-scene:not([hidden]), #new-species, #layout-picker:not([hidden]), #gacha-motion, #purchase-wait, #mg-player'));
}

function flush() {
  if (!pending.length || open) return;
  // 連続ログインボーナスの画面も、閉じてから出す
  if (sceneBusy() || document.getElementById('login-bonus')) {
    timer = setTimeout(flush, 400);
    return;
  }
  const el = document.createElement('div');
  el.id = 'reward-reveal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', t('獲得アイテム一覧'));
  el.tabIndex = -1;
  el.innerHTML = `<div class="rw-box"><h2 class="rw-title">${t('獲得アイテム')}</h2><div class="rw-grid"></div><div class="rw-detail" hidden></div><small class="rw-hint">${t('タップで閉じる')}</small></div>`;
  open = { el, list: pending, at: performance.now(), pick: -1 };
  pending = [];
  el.addEventListener('click', onClick);
  el.addEventListener('keydown', (e) => e.key === 'Escape' && close());
  document.body.append(el);
  render();
  el.focus({ preventScroll: true });
}

function render() {
  const { el, list, pick } = open;
  const grid = el.querySelector('.rw-grid');
  grid.innerHTML = list.map((e, i) => blockHtml(e, i, previews)).join('');
  grid.classList.toggle('many', list.length > 12);
  grid.style.setProperty('--n', Math.min(list.length, 5));
  showDetail(pick);
}

function showDetail(i) {
  const { el, list } = open;
  open.pick = i;
  const box = el.querySelector('.rw-detail');
  box.hidden = !(i >= 0 && list[i]);
  if (!box.hidden) box.innerHTML = detailHtml(list[i]);
  el.querySelectorAll('.rw-block').forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
}

function onClick(e) {
  const b = e.target.closest('.rw-block');
  if (b) return showDetail(open.pick === +b.dataset.i ? -1 : +b.dataset.i);
  if (performance.now() - open.at > GUARD_MS) close();
}

/** 入っていく先の中心（見えていないときは、上部のバーの右端・画面下の中央） */
function targetPoint(kind) {
  const el = document.querySelector(kind === 'coin' ? '#hud .hud-stat.money' : kind === 'dia' ? '#hud-gem' : '#nav-items');
  const r = el?.getBoundingClientRect();
  if (r?.width) return { x: r.left + r.width / 2, y: r.top + r.height / 2, el };
  return kind === 'box' ? { x: innerWidth / 2, y: innerHeight - 30 } : { x: innerWidth - 50, y: 28 };
}

/** ブロックを資産・アイテムへ飛ばす（blocks の data-i が list の番号。ガチャの結果でも使う） */
export function fly(blocks, list) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // 位置を先に全部測ってから、ブロックそのものを一覧の外へ出して飛ばす（複製すると画像が一瞬消える）
  const flyers = blocks.filter((b) => list[+b.dataset.i] && !list[+b.dataset.i].gone).slice(0, FLY_MAX);
  const rects = flyers.map((b) => b.getBoundingClientRect());
  flyers.forEach((ghost, k) => {
    const r = rects[k];
    const to = targetPoint(targetOf(list[+ghost.dataset.i]));
    ghost.classList.remove('on');
    ghost.classList.add('rw-fly');
    Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    document.body.append(ghost);
    const dx = to.x - (r.left + r.width / 2);
    const dy = to.y - (r.top + r.height / 2);
    const anim = ghost.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.9}px, ${dy * 0.9}px) scale(.32)`, opacity: 1, offset: 0.85 },
        { transform: `translate(${dx}px, ${dy}px) scale(.12)`, opacity: 0 },
      ],
      { duration: 560, delay: k * 35, easing: 'cubic-bezier(.45, 0, .7, .3)', fill: 'both' },
    );
    anim.onfinish = anim.oncancel = () => {
      ghost.remove();
      to.el?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 220 });
    };
  });
}

function close() {
  if (!open) return;
  const { el, list } = open;
  fly([...el.querySelectorAll('.rw-block')], list);
  open = null;
  el.remove();
  if (pending.length) timer = setTimeout(flush, BATCH_MS);
}
