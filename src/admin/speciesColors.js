import { getCreature } from '../expedition/creatureData.js';
import { kindsOf, kindName } from '../breeding/variantKinds.js';
import { variantShot, setVariantShotsReady } from '../breeding/variantShots.js';
import { THUMB } from './adminThumb.js';
import { esc } from './adminUi.js';

/**
 * 魚種タブの「色違い」：その種の繁殖で生まれる種類を、図鑑の「色違い」と同じ枠で並べる（管理者には全部を見せる）。
 * 色違いの画像は配信していないので、画面に入った枠だけをこの端末で撮る（breeding/variantShots.js）。
 */
const done = new Map(); // 撮れた画像（`種id|種類` → URL）。描き直しても、すぐ出せるように持つ
const shot = (id, k) => {
  const url = done.get(`${id}|${k}`);
  return `data-shot="${esc(`${id}|${k}`)}" src="${url ?? `${THUMB}c_${esc(id)}.webp`}"${url ? ' class="on"' : ''}`;
};
const slots = (id) => `<span class="sp-slots">${kindsOf(id).map((k) => `<span class="sp-slot"><img ${shot(id, k)} alt="" loading="lazy"><small>${esc(kindName(id, k))}</small></span>`).join('')}</span>`;

/** 種の詳細に出す枠 */
export const colorRow = (id) => `<div class="sp-colorrow"><b>色違い</b>${slots(id)}</div>`;

/** 一覧のブロックの中身 */
export const colorCell = (id) => `<b>${esc(getCreature(id).name)}</b>${slots(id)}`;

/** 種類の多い順、同じならレア度の高い順（ids はレア度の高い順に並べてある） */
export const byKinds = (ids) => [...ids].sort((a, b) => kindsOf(b).length - kindsOf(a).length);
export const countKinds = (ids) => ids.reduce((s, id) => s + kindsOf(id).length, 0);

/** 画像を入れる。まだ撮れていなければ薄いまま待つ */
function fill(img) {
  const url = variantShot(...img.dataset.shot.split('|'));
  if (!url) return;
  done.set(img.dataset.shot, url);
  img.src = url;
  img.classList.add('on');
  delete img.dataset.wait;
}
const seen = new IntersectionObserver((list) => {
  for (const { isIntersecting, target } of list) {
    if (!isIntersecting) continue;
    seen.unobserve(target);
    target.dataset.wait = '1';
    fill(target);
  }
}, { rootMargin: '100px' });
setVariantShotsReady(() => document.querySelectorAll('img[data-wait]').forEach(fill));

/** root の中の枠を見張り、画面に入ったら画像を頼む */
export function watchShots(root) {
  seen.disconnect(); // 描き直す前の枠は見張らない
  root.querySelectorAll('img[data-shot]:not(.on, [data-wait])').forEach((img) => seen.observe(img));
}
