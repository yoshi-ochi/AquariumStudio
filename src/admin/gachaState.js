import { getCreature } from '../expedition/creatureData.js';
import { canPull } from '../gacha/gachaData.js';
import { BASE_MACHINES, allMachines, stateOf } from '../gacha/gachaMachines.js';

/** ガチャの設定（cfg.gacha。形は src/gacha/gachaMachines.js）の書き換え・保存前の整理・点検 */
const gachaCfg = (cfg) => (cfg.gacha ??= {});

/** そのガチャの項目（区分・内装なら machines、期間限定なら added の1つ） */
export function machineEntry(cfg, id) {
  const g = gachaCfg(cfg);
  if (!BASE_MACHINES.includes(id)) return g.added?.find((a) => a.id === id);
  g.machines ??= {};
  return (g.machines[id] ??= {});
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
  const tidy = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null && v !== false));
  const machines = Object.fromEntries(Object.entries(g?.machines ?? {}).map(([id, o]) => [id, tidy(o)]).filter(([id, o]) => BASE_MACHINES.includes(id) && Object.keys(o).length));
  const added = (g?.added ?? []).map(tidy);
  const out = { ...(Object.keys(machines).length && { machines }), ...(added.length && { added }) };
  return Object.keys(out).length ? out : undefined;
}

/** 反映済みのガチャを点検する */
export function auditGacha(err, warn) {
  const list = allMachines();
  for (const m of list) {
    const name = `ガチャ「${m.name ?? m.id}」`;
    if (m.from && m.until && m.from >= m.until) err(`${name}：終わりが始まりより前です`);
    if (!m.limited) continue;
    if (!m.name.trim()) err(`${name}：名前がありません`);
    if (!m.until) warn(`${name}：終わりの日時がありません（ずっと並びます）`);
    if (!m.species.some((id) => getCreature(id) && canPull(getCreature(id)))) err(`${name}：出る生き物がいません`);
    for (const id of m.species) if (!getCreature(id) || !canPull(getCreature(id))) warn(`${name}：${getCreature(id)?.name ?? id} は出せません（スタンプ限定・プレゼント限定・削除した種）`);
  }
  if (!list.some((m) => stateOf(m) === 'on')) warn('ガチャ：いま並んでいるガチャが1つもありません');
}
