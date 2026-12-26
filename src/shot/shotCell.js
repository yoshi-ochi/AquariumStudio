import { LOCALE, t } from '../i18n/i18n.js';
import { shotThumbUrl } from './shotRemote.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const num = (n) => Number(n).toLocaleString(LOCALE);
export const nameOf = (r) => esc(r.name || t('館長'));
/** 日付（YYYY-MM-DD）→「12/27」 */
export const dayText = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString(LOCALE, { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
/** 投稿した日時（端末の時刻で） */
export const timeText = (at) => new Date(at).toLocaleString(LOCALE, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const HEART = '<path d="M12 20.500s-8.500-5.200-8.500-11.300A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.500c0 6.100-8.500 11.300-8.500 11.300z"/>';
export const heart = (on, size = 14) => `<svg class="sf-heart${on ? ' on' : ''}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${HEART}</svg>`;

/** 小さい静止画。読めないとき（混雑・消えた直後）は文を出す（shotFeedView.js の error の受け取り） */
export const thumb = (post) => `<span class="sf-pic"><img data-shot src="${esc(shotThumbUrl(post.id))}" alt="" loading="lazy" decoding="async"><i class="sf-lost">${t('混み合っています')}</i>${post.kind === 'video' ? `<svg class="sf-play" viewBox="0 0 24 24" width="20" height="20" role="img" aria-label="${t('動画')}"><path d="M8 5.500v13l11-6.500z"/></svg>` : ''}</span>`;

/** 一覧の1マス（押すと開く） */
export const cell = (p, badge = '') => `<button class="sf-cell" data-act="sf-open" data-id="${p.id}">${thumb(p)}${badge}<b>${nameOf(p)}</b><small>${heart(p.liked)}${num(p.likes)}</small></button>`;
