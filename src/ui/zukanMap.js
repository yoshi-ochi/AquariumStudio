import './zukanMap.css';
import { DESTINATIONS, JOINT_PROJECTS, getCreature } from '../expedition/creatureData.js';
import { isSlugId } from '../expedition/slugMode.js';
import { FLAG, MAP_H, MAP_W, plotFlags } from './zukanMapPlot.js';
import { t } from '../i18n/i18n.js';

const pct = (v, all) => `${((v / all) * 100).toFixed(2)}%`;
/** 旗：竿の足元がボタンの下辺の中央に来る形。番号は下の名前と対応する（1か所だけなら出さない） */
const flag = (n) => `<svg viewBox="0 0 36 36" aria-hidden="true"><path class="zm-pole" d="M18 35V6"/><path class="zm-cloth" d="M18 6h16l-4 6.5 4 6.5H18z"/>${n ? `<text x="24.5" y="16.3">${n}</text>` : ''}</svg>`;

/** 採取地以外の手に入れ方 */
function otherWays(c) {
  if (c.visit) return t('水族館スタンプで手に入ります。');
  if (c.gacha) return t('生き物ガチャで手に入ります。');
  if (c.promo) return t('プレゼントで手に入る限定種です。');
  return JOINT_PROJECTS.some((p) => p.pool.includes(c.id)) ? t('同盟の合同調査でも手に入ります。') : '';
}

/**
 * 図鑑の種の詳細の「採取できる場所」：世界地図に採取地の旗を立て、旗か下の名前のタップで採取画面を開く（data-act="zk-place"）。
 * 管理者ツールでは案内の文（hint）と読み上げ（label）を差し替えて使う（src/admin/speciesGrid.js）。
 * まだ解放していない採取地は灰色の旗（開くと解放の条件が出る）。採取地で捕れない種は、地図の代わりに手に入れ方だけを出す。
 */
export function zukanMap(id, level, { hint = t('旗か名前をタップすると、採取画面を開きます。'), label = (name) => t('{0}の採取画面を開く', [name]) } = {}) {
  const c = getCreature(id);
  const places = DESTINATIONS.filter((d) => d.pool.includes(id));
  const note = otherWays(c);
  if (!places.length && !note) return '';
  if (!places.length) return `<div class="zm-box"><b>${t('手に入れ方')}</b><small>${note}</small></div>`;
  const many = places.length > 1;
  const spots = plotFlags(places);
  const attrs = (d) => `data-act="zk-place" data-id="${d.id}|${id}" aria-label="${label(d.name)}"`;
  const off = (d) => (d.stage > level ? ' locked' : '');
  const lines = spots.map((s) => `${s.moved ? `<path d="M${s.spot.x.toFixed(1)} ${s.spot.y.toFixed(1)}L${(s.x + FLAG / 2).toFixed(1)} ${(s.y + FLAG - 1).toFixed(1)}"/>` : ''}<circle cx="${s.spot.x.toFixed(1)}" cy="${s.spot.y.toFixed(1)}" r="2"/>`).join('');
  const flags = places.map((d, i) => `<button class="zm-flag${off(d)}" ${attrs(d)} style="left:${pct(spots[i].x, MAP_W)};top:${pct(spots[i].y, MAP_H)}">${flag(many ? i + 1 : 0)}</button>`).join('');
  const names = places.map((d, i) => `<button class="zm-name${off(d)}" ${attrs(d)}>${many ? `<i>${i + 1}</i>` : ''}${d.name}</button>`).join('');
  const notes = [hint, isSlugId(id) && t('ウミウシモードの調査隊で捕れます（ウミウシ館の解放が必要）。'), note].filter(Boolean).map((x) => `<small>${x}</small>`).join('');
  return `<div class="zm-box"><b>${t('採取できる場所')}</b><div class="zm-map" style="aspect-ratio:${MAP_W}/${MAP_H}"><svg class="zm-lines" viewBox="0 0 ${MAP_W} ${MAP_H}" aria-hidden="true">${lines}</svg>${flags}</div>
    <div class="zm-names">${names}</div>${notes}</div>`;
}
