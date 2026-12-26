/**
 * メールで受け取る報酬（新種発見・1日の評価・繁殖・初めての保護・受け取り忘れのデイリー・ランキングの順位）。
 * 出来事が起きたときは渡さず、中身をメールの data に持たせ、「受け取る」を押したときに渡す。
 * メールは受け取った印と同じセーブに入るので、二重の受け取りも取りこぼしも起きない。
 */
import { getItem } from '../management/walletData.js';
import { coinText, diaText } from '../ui/currency.js';
import { gain } from '../ui/rewardReveal.js';
import { t } from '../i18n/i18n.js';

/** 中身を data に持つ種類（この仕組みで渡す） */
const REWARD_KINDS = new Set(['discovery', 'daily', 'breedResult', 'reward']);
/** 受け取れる物があるメールの種類（ほかの仕組みで渡す調査隊・同盟・売上・運営の添付も含む） */
const GIFT_KINDS = new Set([...REWARD_KINDS, 'trip', 'offline', 'allyrun', 'allyall', 'news']);

/** 受け取り期限（運営の添付）を過ぎたか */
const expired = (m) => m.kind === 'news' && m.data?.until > 0 && m.data.until < Date.now();
/** 受け取っていない物があるメールか（一覧の行にギフトボックスを出す） */
export const isGift = (m) => !!m.actionable && !m.done && GIFT_KINDS.has(m.kind) && !expired(m);
/** 「受け取る」で data の中身を渡すメールか */
export const isReward = (m) => isGift(m) && REWARD_KINDS.has(m.kind);

/** メールの中身 { coin, dia, items: [アイテムの id] } */
export function rewardOf({ kind, data: d }) {
  if (kind === 'offline') return { coin: d.net ?? 0, dia: 0, items: [] };
  if (kind === 'news') return { coin: 0, dia: d.gems ?? 0, items: [] };
  return { coin: d.coin ?? d.yen ?? 0, dia: d.dia ?? 0, items: d.items ?? [] };
}

export function sumRewards(mails) {
  const list = mails.map(rewardOf);
  return { coin: list.reduce((s, r) => s + r.coin, 0), dia: list.reduce((s, r) => s + r.dia, 0), items: list.flatMap((r) => r.items) };
}

/** 「1,000コイン・20ダイヤ・加速1時間×2」 */
export function rewardText({ coin, dia, items }) {
  const names = [...new Set(items)].filter(getItem).map((id) => {
    const n = items.filter((x) => x === id).length;
    return `${getItem(id).name}${n > 1 ? `×${n}` : ''}`;
  });
  return [coin && coinText(coin), dia && diaText(dia), ...names].filter(Boolean).join(t('・'));
}

/** 報酬を渡してメールを閉じる。read: false なら既読にしない（まとめて受け取ったとき） */
export function claimRewards(mails, { mailbox, economy, wallet, items, read = true }) {
  const list = mails.filter(isReward);
  if (!list.length) return;
  const sum = sumRewards(list);
  if (sum.coin) economy.earn(sum.coin);
  if (sum.dia) wallet.grant(sum.dia, list.length === 1 ? list[0].title : t('メールの報酬')); // 獲得アイテム一覧には granted で出る
  for (const id of sum.items) items.add(id);
  gain([sum.coin && { kind: 'coin', n: sum.coin }, ...sum.items.map((id) => ({ kind: 'item', id }))]);
  for (const m of list) mailbox.finish(m.id, t('{0} を受け取りました', [rewardText(rewardOf(m))]), { read });
}
