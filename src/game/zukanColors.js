import { CREATURES, getCreature } from '../expedition/creatureData.js';
import { kindsOf, kindName } from '../breeding/variantKinds.js';
import { variantShot } from '../breeding/variantShots.js';
import { part } from '../ui/sheetPatch.js';
import { t as tr } from '../i18n/i18n.js';

/**
 * 図鑑の「色違い」：種ごとに、繁殖で生まれる種類の枠を並べ、手に入れたら色つきの絵で埋める。
 * いまは生まれない種類（前の版の黄変など）も、持っていれば枠を足す。
 * 達成報酬は付けない（限定種も並ぶため。コンプガチャ規制）。
 */

/** 展示中の色違いを1回で数える：種id → 種類の Set */
function shownColors(manager) {
  const set = new Map();
  for (const t of manager.tanks) for (const [id, v] of Object.entries(t.userData.variants ?? {})) for (const k of Object.keys(v)) (set.get(id) ?? set.set(id, new Set()).get(id)).add(k);
  return set;
}

/** その種の枠と、手に入れたことがある種類（繁殖の記録・在庫・展示のどれか） */
function kindSet({ backyard, expeditions }, shown, id) {
  const got = new Set([...Object.keys(backyard.breeding.bornKinds(id)), ...Object.keys(expeditions.variantsOf(id)), ...(shown.get(id) ?? [])]);
  return { kinds: [...new Set([...kindsOf(id), ...got])], got };
}

function slots(view, id, { kinds, got }) {
  const plain = view.previews.get(`creature:${id}`) ?? '';
  return `<div class="zc-set ${kinds.length > 4 ? 'many' : ''}">${kinds.map((k) => {
    const on = got.has(k);
    const name = kindName(id, k);
    return `<span class="zc-slot ${on ? 'on' : ''}" role="img" aria-label="${on ? name : `${name} ${tr('未発見')}`}"><img src="${(on && variantShot(id, k)) || plain}" alt=""><small>${name}</small></span>`;
  }).join('')}</div>`;
}

/** 種の詳細に出す枠 */
export const colorRow = (view, id) => `<div class="zc-pop"><b>${tr('色違い')}</b>${slots(view, id, kindSet(view, shownColors(view.manager), id))}</div>`;

/** 「色違い」のタブ：発見した種だけを、そろった枠の多い順・レア度の高い順に */
export function colorSection(view, genre) {
  const seen = (id) => view.expeditions.seenCount(id) > 0;
  const shown = shownColors(view.manager);
  const list = (genre?.ids ?? []).filter(seen).map((id) => ({ id, set: kindSet(view, shown, id), r: getCreature(id).rarity })).map((x) => ({ ...x, n: x.set.got.size })).sort((a, b) => b.n - a.n || b.r - a.r);
  const all = CREATURES.reduce((s, c) => s + (seen(c.id) ? kindSet(view, shown, c.id).got.size : 0), 0);
  const head = `<p class="gs-empty zk-head"><b>${tr('{0}の色違い {1}/{2}', [genre?.name ?? '', list.reduce((s, x) => s + x.n, 0), list.reduce((s, x) => s + x.set.kinds.length, 0)])}</b> ${tr('・ 全体 {0}', [all])}</p>
    <p class="gs-empty">${tr('色違いは、繁殖施設で育てた赤ちゃんにまれに生まれます。一度手に入れると枠が埋まり、放しても残ります。')}</p>`;
  const cards = list.map(({ id, n, set }) => part(`<div class="zc-card ${n === set.kinds.length ? 'full' : ''}"><b>${getCreature(id).name}</b>${slots(view, id, set)}</div>`)).join('');
  return `${head}<div class="zc-grid">${cards || `<p class="gs-empty">${tr('発見した生き物がいません。')}</p>`}</div>`;
}
