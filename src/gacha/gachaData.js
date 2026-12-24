// 生き物ガチャの定義（データと計算だけ）。全体の設計は docs/monetization.md
import { CREATURES } from '../expedition/creatureData.js';
import { GACHA_PLANNED } from './gachaSpecies.js';
import { limitedOf } from './gachaMachines.js';
import { tiersOf } from './gachaRates.js';
import { t } from '../i18n/i18n.js';

/** 区分。景色・登場のしかた・卵の色は src/ui/gachaScenes.js */
export const CATS = {
  fish: { name: t('魚類・古代魚'), text: t('太古の古代魚と、金魚や熱帯魚') },
  amphibian: { name: t('両生類'), text: t('水と陸を行き来するイモリやカエル') },
  reptile: { name: t('爬虫類'), text: t('カメ・ワニ・ウミヘビ') },
  bird: { name: t('鳥類'), text: t('海鳥や渡り鳥、熱帯の鳥') },
  land: { name: t('陸上動物'), text: t('森や草原で暮らす動物たち') }, // 水辺に関係のない哺乳類
  mammal: { name: t('海獣'), text: t('イルカ・マナティー・ラッコなど海や水辺の哺乳類') }, // 種は exclusive.js が決める
};
export const CAT_IDS = Object.keys(CATS);

export const PRICE = { one: 100, ten: 900 };
/** 10連は★3以上が1つ確定。100回でいちばん上のレア度（★4）が確定（出たら数え直し）。無いレア度は、出る中でいちばん上に読み替える */
export const TEN_MIN_RARITY = 3;
export const PITY = 100;
/** 区分に、モデルのある種がこの数そろったら引ける（それまでは「近日登場」） */
export const MIN_SPECIES = 3;

/** ガチャに出せる種か（スタンプ限定・プレゼント限定・削除した種は、どのガチャにも出さない） */
export const canPull = (c) => !c.visit && !c.promo && !c.retired;
/** そのガチャに出る種（モデルのある種）。期間限定のガチャは管理者が選んだ種 */
export function poolOf(id) {
  const m = limitedOf(id);
  return CREATURES.filter((c) => canPull(c) && (m ? m.species.includes(c.id) : c.gacha === id));
}
/** モデル待ちの種の数 */
export const waitingOf = (cat) => GACHA_PLANNED.filter((p) => p.gacha === cat && !CREATURES.some((c) => c.id === p.id)).length;
export const isOpen = (id) => poolOf(id).length >= (limitedOf(id) ? 1 : MIN_SPECIES);

/** 同じレア度の中でも出にくい種（ユーザーの決定）と、その1種あたりの割合。残りはほかの種で等分する */
const LOW = new Set(['shachi', 'gomafuazarashi', 'seiuchi', 'hokkyokuguma', 'rakko']);
const LOW_SHARE = 0.02;
/** 同じレア度の種の一覧 → それぞれの割合（合計1）。抽選（gacha.js）と確率の表が同じ値を使う */
export function sharesOf(list) {
  const low = list.filter((c) => LOW.has(c.id)).length;
  if (!low || low === list.length) return list.map(() => 1 / list.length);
  const rest = (1 - low * LOW_SHARE) / (list.length - low);
  return list.map((c) => (LOW.has(c.id) ? LOW_SHARE : rest));
}

/** 出る確率の表（画面に表示する）：[{ rarity, rate, species: [{ id, name, rate }] }] */
export function oddsOf(cat) {
  const pool = poolOf(cat);
  return tiersOf(cat, pool.map((c) => c.rarity)).map(({ rarity: r, rate }) => {
    const list = pool.filter((c) => c.rarity === r);
    const shares = sharesOf(list);
    return { rarity: r, rate, species: list.map((c, i) => ({ id: c.id, name: c.name, rate: rate * shares[i] })) };
  });
}
