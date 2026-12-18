import { getCreature } from '../expedition/creatureData.js';
import { progressOf, fishToNext, sizeOf, MAX_PIECES, PIECES_PER_STAR } from '../expedition/growth.js';
import { octagramsDetail } from './octagram.js';
import { syncLife } from '../expedition/tankLife.js';
import { qtyPanel, creatureInfo } from './creatureGrid.js';
import { LOCALE, t as tr } from '../i18n/i18n.js';

const num = (n) => Math.round(n).toLocaleString(LOCALE);

/** 展示している匹数（全水槽） */
export const shownCount = (manager, id) => manager.exhibits.reduce((s, t) => s + (t.userData.creatures?.[id] ?? 0), 0);

/** 全部の種の展示中の数を1回で数える（一覧を作るとき、種ごとに館の物を全部見直さないため）。返すのは id → 数 を引く関数 */
export function shownCounts(manager) {
  const by = new Map();
  for (const t of manager.exhibits) for (const [id, n] of Object.entries(t.userData.creatures ?? {})) by.set(id, (by.get(id) ?? 0) + n);
  return (id) => by.get(id) ?? 0;
}

/** 6つの8角星形と、次のピースまでのバー */
export function growBar(expeditions, id) {
  const p = progressOf(expeditions.xp[id] ?? 0);
  const size = Math.round(sizeOf(p.pieces) * 100);
  const nth = Math.floor(p.pieces / PIECES_PER_STAR) + 1;
  const rest = p.need ? tr('{0}つ目の星の次のピースまで あと{1}匹（{2}/{3}）', [nth, num(p.need - p.have), num(p.have), num(p.need)]) : tr('すべてのピースが埋まりました');
  return `<div class="cg-grow">${octagramsDetail(p.pieces)}<div class="mo-bar"><span style="width:${p.need ? (p.have / p.need) * 100 : 100}%"></span></div><small>${tr('{0}/{1}ピース ・ 体の大きさ {2}% ・ {3}', [p.pieces, MAX_PIECES, size, rest])}</small></div>`;
}

/**
 * 図鑑の育成カードの中身：成長（8角星形のピース）・在庫と展示数・数の選択・「成長させる」。
 * 素材は在庫の同じ魚種だけ（展示中の魚は使わない）。展示していない魚種は在庫に1匹残す。
 * 使える数が無ければ選択の代わりに案内を出す。
 */
export function growPanel({ expeditions, manager, id, qty, sub = '', note = '', after = '' }) {
  const c = getCreature(id);
  const have = expeditions.count(id);
  const shown = shownCount(manager, id);
  const usable = expeditions.usable(id, shown);
  const v = expeditions.variantsOf(id);
  const morphs = [v.albino ? tr('アルビノ {0}', [v.albino]) : '', v.morph ? tr('変色 {0}', [v.morph]) : ''].filter(Boolean).join(tr('・'));
  const info = creatureInfo(id, tr('在庫 {0}{1} ・ 展示中 {2} ・ 成長に使える {3}', [have, morphs ? `（${morphs}）` : '', shown, usable]));
  const extra = `${note}${growBar(expeditions, id)}`;
  const maxed = expeditions.isMaxed(id);
  if (!usable || maxed) {
    const msg = maxed
      ? tr('すべてのピースが埋まりました。')
      : have
        ? tr('展示していない魚種は、手元に1匹残すため在庫が2匹以上で使えます（展示中があれば在庫をすべて使えます）。')
        : tr('在庫がありません。採取すると成長に使えます（展示中の魚は使いません）。');
    return `<div class="cg-head"><b>${c.name}</b>${sub}<small>${info}</small></div>${extra}<p class="gs-empty">${msg}</p>${after}`;
  }
  return qtyPanel({
    title: c.name, sub, info, extra, after, max: usable, qty,
    buttons: [{ act: 'zk-grow', id: `${id}:{n}`, label: tr('{n}匹で成長させる'), primary: true }],
  });
}

/** 在庫の n 匹を成長に使い、展示中の同じ魚種を大きくする。結果を通知する */
export function growSpecies({ expeditions, manager, toast }, key) {
  const [id, n] = key.split(':');
  const shown = shownCount(manager, id);
  const r = expeditions.grow(id, Math.min(Number(n) || 1, expeditions.usable(id, shown)), shown);
  if (!r) return false;
  for (const t of manager.tanks) if (t.userData.creatures?.[id]) syncLife(t);
  const name = getCreature(id).name;
  const left = fishToNext(expeditions.xp[id] ?? 0);
  const next = r.to >= MAX_PIECES ? tr('すべてのピースが埋まりました！') : tr('次のピースまで あと{0}匹', [num(left)]);
  toast(r.to > r.from ? tr('{0} のピースが {1}つ埋まりました（{2}/{3}）。{4}', [name, r.to - r.from, r.to, MAX_PIECES, next]) : tr('{0} を {1}匹 成長に使いました。{2}', [name, num(r.used), next]));
  return true;
}
