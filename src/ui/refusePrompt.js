import { getCreature } from '../expedition/creatureData.js';
import { choose } from './dialog.js';
import { rewardBusy, sceneBusy } from './rewardReveal.js';
import { t } from '../i18n/i18n.js';

const CHANCE = 1 / 3; // 案内を出す割合（育成が終わった種を受け取った回のうち）
const BATCH_MS = 300; // まとめて受け取った分は1回と数える
const NAMES = 3; // 名前を出す種の数

/** 育成が終わった種を受け取ったとき、およそ3回に1回、受取拒否の設定画面へ案内する（獲得アイテム一覧を閉じてから出す） */
export function setupRefusePrompt({ expeditions, canShow, onOpen, random = Math.random }) {
  let ids = new Set();
  let timer = 0;
  let waiting = false;

  const show = async (list) => {
    if (rewardBusy() || sceneBusy() || document.querySelector('.sh-back') || !canShow()) return setTimeout(show, 400, list);
    const left = list.filter((id) => expeditions.isMaxed(id) && !expeditions.refuses(id));
    if (left.length) {
      const names = left.slice(0, NAMES).map((id) => getCreature(id).name).join(t('・')) + (left.length > NAMES ? t(' ほか{0}種', [left.length - NAMES]) : '');
      const key = await choose({
        title: t('育成が終わった生き物が届きました'),
        text: t('{0}は、もう育成が終わっています。受取拒否にすると、次からは届いたときにすぐ海へ放流し、保持枠を使いません。', [names]),
        buttons: [{ key: 'open', label: t('受取拒否を設定する'), kind: 'primary' }],
        cancel: t('今はしない'),
      });
      if (key) onOpen();
    }
    waiting = false;
  };

  expeditions.addEventListener('arrived', (e) => {
    for (const id of e.detail) if (expeditions.isMaxed(id)) ids.add(id);
    if (!ids.size || waiting) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const list = [...ids];
      ids = new Set();
      if (random() >= CHANCE) return;
      waiting = true;
      show(list);
    }, BATCH_MS);
  });
}
