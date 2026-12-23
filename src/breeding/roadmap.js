import { getCreature } from '../expedition/creatureData.js';
import { stamp } from './breedStamps.js';
import { stageNames, stageNote, hasPair, sexLabel, isDeepSea } from './breedData.js';
import { totalOf } from './variantKinds.js';
import { t as tr } from '../i18n/i18n.js';

/** 種ごとの繁殖ロードマップ（図鑑の種の詳細・繁殖施設で見る） */
export function roadmapHtml(breeding, expeditions, id) {
  const c = getCreature(id);
  if (!c) return '';
  const r = breeding.record(id);
  const names = stageNames(id);
  const rare = totalOf(breeding.bornKinds(id)); // 色違いが生まれた数
  // スタンプラリー：段階ごとの絵柄のスタンプを、達成したら押す
  const times = (n) => (n ? tr('{0}回', [n]) : '');
  const steps = [
    ['pair', hasPair(id, expeditions.count(id)), tr('ペア'), sexLabel(id, expeditions.count(id))],
    ['spawn', r.spawn > 0, names[0], times(r.spawn)],
    ['hatch', r.hatch > 0, names[1], times(r.hatch)],
    ['raise', r.raised > 0, tr('保育成功'), times(r.raised)],
    ['master', r.raised >= 5, tr('繁殖の名人'), tr('保育5回')],
    ['morph', rare > 0, tr('変わり種'), rare ? tr('{0}匹', [rare]) : ''],
  ];
  const need = [isDeepSea(id) ? tr('深海繁殖装置') : '', !breeding.backyard.canBreed(c) ? tr('繁殖技術 Lv2') : ''].filter(Boolean);
  const done = steps.filter(([, ok]) => ok).length;
  return `<div class="br-road"><b>${tr('繁殖ロードマップ {0}/{1}', [done, steps.length])}</b>${need.length ? `<small>${tr('必要：{0}', [need.join(tr('・'))])}</small>` : ''}${stageNote(id) ? `<small>${stageNote(id)}</small>` : ''}
    <ol class="bs-card">${steps.map(([key, ok, label, sub]) => stamp(key, ok, label, sub)).join('')}</ol></div>`;
}
