import { getCreature } from '../expedition/creatureData.js';
import { t } from '../i18n/i18n.js';

/** 着底生物のカード：どのウミウシが乗るかを添え、編集中の水槽にいるウミウシの相手を先に並べる */
let here = new Set();

/** 編集する水槽の生き物 creatures（id → 数）に合わせて、着底生物だけを並べ替えた定義の一覧を返す */
export function hostsFirst(defs, creatures = {}) {
  here = new Set(Object.keys(creatures ?? {}).filter((id) => creatures[id] > 0));
  const hit = (d) => (d.slugs?.some((id) => here.has(id)) ? 1 : 0);
  return [...defs.filter((d) => !d.slugs), ...defs.filter((d) => d.slugs).sort((a, b) => hit(b) - hit(a))]; // 並べ替えは同順を保つ
}

/** カードに添える「乗るウミウシ」。この水槽にいる種を先に出し、色を変える */
export function hostNote(def) {
  if (!def.slugs) return '';
  const names = [...def.slugs].sort((a, b) => here.has(b) - here.has(a)).map((id) => getCreature(id)?.name).filter(Boolean);
  if (!names.length) return '';
  const text = names.length > 1 ? t('{0} ほか{1}種', [names[0], names.length - 1]) : names[0];
  return `<span class="host-for${def.slugs.some((id) => here.has(id)) ? ' here' : ''}">${text}</span>`;
}
