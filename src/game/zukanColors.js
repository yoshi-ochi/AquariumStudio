import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { MORPHS } from '../breeding/breedData.js';
import { variantShot } from '../breeding/variantShots.js';
import { part } from '../ui/sheetPatch.js';
import { t as tr } from '../i18n/i18n.js';

/**
 * 図鑑の「色違い」：種ごとにアルビノ・変色個体の2つの枠を並べ、手に入れたら色つきの絵で埋める。
 * 達成報酬は付けない（限定種も並ぶため。コンプガチャ規制）。
 */
const KINDS = ['albino', 'morph'];

/** 展示中の色違いを1回で数える：`種id|種類` の Set */
function shownColors(manager) {
  const set = new Set();
  for (const t of manager.tanks) for (const [id, v] of Object.entries(t.userData.variants ?? {})) for (const k of KINDS) if (v[k] > 0) set.add(`${id}|${k}`);
  return set;
}

/** 手に入れたことがあるか（繁殖の記録・在庫・展示のどれか） */
const got = ({ backyard, expeditions }, shown, id, kind) => backyard.breeding.record(id)[kind] > 0 || expeditions.variantsOf(id)[kind] > 0 || shown.has(`${id}|${kind}`);

function slots(view, shown, id) {
  const plain = view.previews.get(`creature:${id}`) ?? '';
  return `<div class="zc-set">${KINDS.map((k) => {
    const on = got(view, shown, id, k);
    return `<span class="zc-slot ${on ? 'on' : ''}" role="img" aria-label="${on ? MORPHS[k] : `${MORPHS[k]} ${tr('未発見')}`}"><img src="${(on && variantShot(id, k)) || plain}" alt=""><small>${MORPHS[k]}</small></span>`;
  }).join('')}</div>`;
}

/** 種の詳細に出す枠 */
export const colorRow = (view, id) => `<div class="zc-pop"><b>${tr('色違い')}</b>${slots(view, shownColors(view.manager), id)}</div>`;

/** 「色違い」のタブ：発見した種だけを、そろった枠の多い順・レア度の高い順に */
export function colorSection(view, genre) {
  const seen = (id) => view.expeditions.seenCount(id) > 0;
  const shown = shownColors(view.manager);
  const count = (id) => KINDS.filter((k) => got(view, shown, id, k)).length;
  const list = (genre?.ids ?? []).filter(seen).map((id) => ({ id, n: count(id), r: getCreature(id).rarity })).sort((a, b) => b.n - a.n || b.r - a.r);
  const all = CREATURES.reduce((s, c) => s + (seen(c.id) ? count(c.id) : 0), 0);
  const head = `<p class="gs-empty zk-head"><b>${tr('{0}の色違い {1}/{2}', [genre?.name ?? '', list.reduce((s, x) => s + x.n, 0), list.length * KINDS.length])}</b> ${tr('・ 全体 {0}', [all])}</p>
    <p class="gs-empty">${tr('色違いは、繁殖施設で育てた赤ちゃんにまれに生まれます。一度手に入れると枠が埋まり、放しても残ります。')}</p>`;
  const cards = list.map(({ id, n }) => part(`<div class="zc-card ${n === KINDS.length ? 'full' : ''}"><b>${getCreature(id).name}</b>${slots(view, shown, id)}</div>`)).join('');
  return `${head}<div class="zc-grid">${cards || `<p class="gs-empty">${tr('発見した生き物がいません。')}</p>`}</div>`;
}
