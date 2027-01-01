// 環境保護区の定義（データと計算だけ）。全体の設計は docs/monetization.md（段階6）
import { t } from '../i18n/i18n.js';

/** 水族館レベル6（環境保護区をもつ水族館）で解放 */
export const RESERVE_LEVEL = 6;
/** 区画の整備にかかる時間（建築の工事として進む） */
export const PARCEL_BUILD_SECONDS = 24 * 3600;

/**
 * 区画。kind: sea＝海域（クジラ・サメ・エイ・ウミガメなど大型の海の生き物）、fresh＝淡水域（川の魚と水辺の動物）、land＝陸域（陸と水辺の動物・ウミガメの産卵浜）。
 * cost は整備費（コイン）、upkeep は毎時の維持費（コイン）。地図には海域・淡水域・陸域の順に並べる。
 * field: true の区画は、中に入って見て回れるフィールド（50m 四方。景色は fieldData.js）がある（今は全区画）
 */
export const PARCELS = [
  { id: 'bay', kind: 'sea', name: t('入り江'), text: t('波の静かな浅い湾。イルカの子育てに向く'), cost: 100_000_000, upkeep: 3_000_000, field: true },
  { id: 'reef', kind: 'sea', name: t('サンゴ礁の海'), text: t('ウミガメやマンタが集まる暖かい海'), cost: 150_000_000, upkeep: 3_500_000, field: true },
  { id: 'kelp', kind: 'sea', name: t('海藻の森'), text: t('海藻が茂る冷たい沿岸'), cost: 180_000_000, upkeep: 3_500_000, field: true },
  { id: 'offshore', kind: 'sea', name: t('外洋'), text: t('大型の回遊魚やサメが行き交う深く広い海'), cost: 250_000_000, upkeep: 4_500_000, field: true },
  { id: 'seamount', kind: 'sea', name: t('海山'), text: t('深海から立ち上がる海の山。プランクトンが湧く'), cost: 320_000_000, upkeep: 5_000_000, field: true },
  { id: 'whale', kind: 'sea', name: t('クジラの回廊'), text: t('クジラ類が回遊する広大な海域'), cost: 450_000_000, upkeep: 6_000_000, field: true },
  { id: 'icefloe', kind: 'sea', name: t('流氷の海'), text: t('冬に流氷が寄る極寒の海'), cost: 550_000_000, upkeep: 6_500_000, field: true },
  { id: 'trench', kind: 'sea', name: t('海溝の縁'), text: t('深い海溝に面した、巨大な生き物の通り道'), cost: 700_000_000, upkeep: 8_000_000, field: true },
  { id: 'deep', kind: 'sea', name: t('深海'), text: t('日の光が届かない海の底。熱水の煙突が立ち、深海の生き物だけが暮らす'), cost: 900_000_000, upkeep: 9_500_000, field: true },
  { id: 'cave', kind: 'sea', name: t('海底洞窟'), text: t('鍾乳石が垂れ下がる暗い洞窟。天井の穴から光が差す'), cost: 500_000_000, upkeep: 6_500_000, field: true },
  { id: 'antarctic', kind: 'sea', name: t('南極の氷原'), text: t('氷の崖に囲まれた、ペンギンとアザラシの繁殖地'), cost: 650_000_000, upkeep: 7_500_000, field: true },
  { id: 'stream', kind: 'fresh', name: t('清流'), text: t('森の中を流れる、底まで透きとおった浅い川'), cost: 120_000_000, upkeep: 2_400_000, field: true },
  { id: 'river', kind: 'fresh', name: t('河川'), text: t('ヨシと柳の岸のあいだを、ゆったり流れる大きな川'), cost: 220_000_000, upkeep: 3_400_000, field: true },
  { id: 'lake', kind: 'fresh', name: t('湖'), text: t('水草の森が広がる、山に囲まれた深い湖'), cost: 300_000_000, upkeep: 4_000_000, field: true },
  { id: 'amazon', kind: 'fresh', name: t('熱帯の大河'), text: t('雨季の水に沈んだ森を、茶色い水がゆっくり流れる'), cost: 360_000_000, upkeep: 4_800_000, field: true },
  { id: 'beach', kind: 'land', name: t('産卵の浜'), text: t('ウミガメが上陸して卵を産む砂浜'), cost: 80_000_000, upkeep: 2_000_000, field: true },
  { id: 'mangrove', kind: 'land', name: t('マングローブ'), text: t('海と川が混じる林。水辺の生き物が暮らす'), cost: 160_000_000, upkeep: 2_800_000, field: true },
  { id: 'wetland', kind: 'land', name: t('湿原'), text: t('水鳥や両生類が集まる広い湿地'), cost: 240_000_000, upkeep: 3_500_000, field: true },
  { id: 'cliff', kind: 'land', name: t('海鳥の断崖'), text: t('海鳥が巣を作る切り立った海岸'), cost: 360_000_000, upkeep: 4_500_000, field: true },
  { id: 'tidalflat', kind: 'land', name: t('干潟'), text: t('潮の満ち引きで姿が変わる、遠浅の泥の浜'), cost: 110_000_000, upkeep: 2_300_000, field: true },
  { id: 'rainforest', kind: 'land', name: t('熱帯雨林'), text: t('大木とつるが茂る、湿った深い森。小川が流れる'), cost: 400_000_000, upkeep: 5_200_000, field: true },
];
export const getParcel = (id) => PARCELS.find((p) => p.id === id);

/**
 * 区画に入れる数に上限は無い。世話代・エコツアー収入・貢献度は、1種の収容枠の合計がこの数までは匹数に比例し、
 * 超えた分はゆるやかにしか増えない（careFactor）。イワシ1万匹の群れも、世話代が1万倍にはならない
 */
export const CARE_BASE = 200;
/** 1種の収容枠の合計 slots に掛ける割合（CARE_BASE までは 1、超えると √ で逓減） */
export const careFactor = (slots) => (slots <= CARE_BASE ? 1 : Math.sqrt(CARE_BASE / slots));
/** 保護している生き物の毎時の世話代（収容枠1つあたり） */
export const ANIMAL_UPKEEP_PER_SLOT = 50_000;
/** エコツアーの毎時の収入（集客力1あたり）。維持費の一部を取り戻せる */
export const ECO_PER_APPEAL = 5_000; // 区画をいっぱいにしても維持費の半分ほどにとどまる（保護区は持ち出しになる）
/** 保護の貢献度：集客力の合計の1/10。5ポイントごとに水族館の来館者+1%（最大+60%） */
export const CONTRIBUTION_PER_PCT = 5;
export const MAX_BONUS = 0.6;
/** 初めて保護した種ごとのダイヤ */
export const FIRST_PROTECT_DIA = { 1: 30, 2: 60, 3: 100, 4: 200 };

const SEA_FORMS = new Set(['whale', 'shark', 'hammer', 'ray', 'turtle', 'mola']);
const LAND_FORMS = new Set(['turtle', 'amphibian', 'reptile', 'bird']);

/** 初めて保護した種のダイヤ。数の上限を無くす前から保護できた種（大型の海の生き物と、陸域の生き物）だけに出す（配るダイヤの総量を変えない） */
export const firstProtectDia = (c) => (c && (c.len >= 1.5 || SEA_FORMS.has(c.form) || LAND_FORMS.has(c.form) || c.habitat === 'land' || c.habitat === 'shore') ? (FIRST_PROTECT_DIA[c.rarity] ?? 0) : 0);
