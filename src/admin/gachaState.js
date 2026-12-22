import { getCreature } from '../expedition/creatureData.js';
import { CATS, canPull, oddsOf, poolOf } from '../gacha/gachaData.js';
import { isDecor, themeOf } from '../decor/decorThemes.js';
import { BASE_MACHINES, allMachines, commonRates, stateOf } from '../gacha/gachaMachines.js';
import { RARITIES } from '../gacha/gachaRates.js';

/** ガチャの設定（cfg.gacha。形は src/gacha/gachaMachines.js）の書き換え・保存前の整理・点検 */
const gachaCfg = (cfg) => (cfg.gacha ??= {});

/** そのガチャの項目（区分・内装なら machines、期間限定なら added の1つ） */
export function machineEntry(cfg, id) {
  const g = gachaCfg(cfg);
  if (!BASE_MACHINES.includes(id)) return g.added?.find((a) => a.id === id);
  g.machines ??= {};
  return (g.machines[id] ??= {});
}

/** 排出率の「共通」の行 */
export const COMMON = 'common';
/** 排出率の項目（make なら無いときに作る） */
export function ratesEntry(cfg, id, make = false) {
  if (id !== COMMON && !make) return (BASE_MACHINES.includes(id) ? cfg.gacha?.machines?.[id] : cfg.gacha?.added?.find((a) => a.id === id))?.rates;
  if (!make) return cfg.gacha?.rates;
  return ((id === COMMON ? gachaCfg(cfg) : machineEntry(cfg, id)).rates ??= {});
}

/** 期間限定のガチャを足して id を返す（今日の 0:00〜7日後の 0:00、日本時間） */
export function addLimited(cfg, now = Date.now()) {
  const day = 86400000;
  const today = Math.floor((now + 9 * 3600000) / day) * day - 9 * 3600000;
  const id = `lim_${now.toString(36)}`;
  (gachaCfg(cfg).added ??= []).push({ id, name: '期間限定ガチャ', text: '', scene: 'bird', species: [], from: today, until: today + 7 * day });
  return id;
}

export function removeLimited(cfg, id) {
  const g = gachaCfg(cfg);
  g.added = (g.added ?? []).filter((a) => a.id !== id);
}

/** 空の項目は保存しない。何も残らなければ undefined */
export function pruneGacha(g) {
  const filled = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => v !== '' && v != null && v !== false));
  const ratesIn = (o) => {
    const r = filled(o?.rates);
    return Object.keys(r).length ? r : null;
  };
  const tidy = (o) => filled({ ...o, rates: ratesIn(o) });
  const machines = Object.fromEntries(Object.entries(g?.machines ?? {}).map(([id, o]) => [id, tidy(o)]).filter(([id, o]) => BASE_MACHINES.includes(id) && Object.keys(o).length));
  const added = (g?.added ?? []).map(tidy);
  const rates = ratesIn(g);
  const out = { ...(rates && { rates }), ...(Object.keys(machines).length && { machines }), ...(added.length && { added }) };
  return Object.keys(out).length ? out : undefined;
}

/** 反映済みのガチャを点検する */
export function auditGacha(err, warn) {
  const list = allMachines();
  const sumOk = (rates, name) => {
    const sum = rates && RARITIES.reduce((s, r) => s + rates[r], 0);
    if (rates && Math.abs(sum - 100) > 0.01) err(`${name}：排出率の合計が ${+sum.toFixed(2)}% です（100% にしてください）`);
  };
  sumOk(commonRates(), 'ガチャの共通');
  for (const m of list) {
    const name = `ガチャ「${m.name ?? CATS[m.id]?.name ?? themeOf(m.id)?.name ?? 'テーマなしの内装'}」`;
    if (m.from && m.until && m.from >= m.until) err(`${name}：終わりが始まりより前です`);
    sumOk(m.rates, name);
    const drawn = isDecor(m.id) ? [] : oddsOf(m.id).map((t) => t.rarity);
    const never = isDecor(m.id) ? [] : poolOf(m.id).filter((c) => !drawn.includes(c.rarity));
    if (never.length) warn(`${name}：排出率が0%で出ない生き物がいます（${never.map((c) => c.name).join('・')}）`);
    if (!m.limited) continue;
    if (!m.name.trim()) err(`${name}：名前がありません`);
    if (!m.until) warn(`${name}：終わりの日時がありません（ずっと並びます）`);
    if (!m.species.some((id) => getCreature(id) && canPull(getCreature(id)))) err(`${name}：出る生き物がいません`);
    for (const id of m.species) if (!getCreature(id) || !canPull(getCreature(id))) warn(`${name}：${getCreature(id)?.name ?? id} は出せません（スタンプ限定・プレゼント限定・削除した種）`);
  }
  if (!list.some((m) => stateOf(m) === 'on')) warn('ガチャ：いま並んでいるガチャが1つもありません');
}
