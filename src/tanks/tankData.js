import { t } from '../i18n/i18n.js';
import { LAND_DEFS } from './landData.js';
import { byCount } from '../decor/decorData.js';
import { FURNITURE_DEFS, FURNITURE_GROUPS } from '../decor/furniture/data.js';
import { HOST_DEFS, HOST_GROUPS } from '../flora/slugHostItems.js';
import { SEAWEED_EXTRA } from '../flora/seaweedItems.js';
import { CEILING_H } from '../room/roomData.js';
// オブジェクト定義（データのみ。メッシュ生成は tankBuilder.js）
// 単位はすべてメートル。size は回転0のときの幅(x)・高さ(y)・奥行(z)。

export const CATEGORY = Object.freeze({
  TANK: 'tank',
  STRUCTURE: 'structure',
  INTERIOR: 'interior',
});

export const CATEGORY_LABELS = {
  [CATEGORY.TANK]: t('水槽'),
  [CATEGORY.STRUCTURE]: t('館内オブジェ'),
  [CATEGORY.INTERIOR]: t('水槽内オブジェ'),
};

const withCategory = (category) => (def) => ({ requiredStage: 1, ...def, category });
/** 内装ガチャの物の値段：当たった数だけ置けるようになったら（COUNT_FROM）、置くのも撤去も無料 */
function decorPrice(def) {
  const { price } = def;
  return def.unlock === 'gacha' ? Object.defineProperty(def, 'price', { get: () => (byCount() ? 0 : price), enumerable: true }) : def;
}

// 水槽そのものに集客は無い（水量はいくらでも増やせるので）。館の集客は中の生き物と置き物で決まる
export const TANK_DEFS = [
  { id: 'cube30', name: t('30cmキューブ'), shape: 'box', size: { w: 0.3, h: 0.3, d: 0.3 }, price: 3000 },
  { id: 'tank45', name: t('45cm水槽'), shape: 'box', size: { w: 0.45, h: 0.3, d: 0.3 }, price: 6000 },
  { id: 'tank60', name: t('60cm水槽'), shape: 'box', size: { w: 0.6, h: 0.36, d: 0.3 }, price: 12000 },
  { id: 'tank120', name: t('120cm水槽'), shape: 'box', size: { w: 1.2, h: 0.45, d: 0.45 }, price: 45000 },
  { id: 'tank180', name: t('180cm水槽'), shape: 'box', size: { w: 1.8, h: 0.6, d: 0.6 }, price: 90000 },
  { id: 'round', name: t('円形水槽'), shape: 'cylinder', size: { w: 1.2, h: 1.2, d: 1.2 }, price: 80000 },
  { id: 'tunnel', name: t('大型トンネル水槽'), shape: 'tunnel', size: { w: 4, h: 3, d: 5 }, price: 600000, requiredStage: 2 },
  // 世界の大型水族館の主水槽の上位約5%（約12,000m³）に合わせた 幅40×奥行30×高さ10m
  { id: 'atriumTank', name: t('吹き抜け大水槽'), shape: 'box', size: { w: 40, h: 10, d: 30 }, price: 0, hidden: true, atrium: true },
  { id: 'mammal', name: t('海生哺乳類用水槽'), shape: 'mammal', size: { w: 5, h: 1.6, d: 4 }, landRatio: 0.35, price: 900000, requiredStage: 2 },
].map(withCategory(CATEGORY.TANK));

export const STRUCTURE_DEFS = [
  { id: 'stand60', name: t('水槽台 60cm'), shape: 'stand', size: { w: 0.6, h: 0.7, d: 0.32 }, price: 5000, supportsTanks: true, heightRange: { min: 0.2, max: 2 }, skin: 'stand' },
  { id: 'stand120', name: t('水槽台 120cm'), shape: 'stand', size: { w: 1.2, h: 0.7, d: 0.47 }, price: 12000, supportsTanks: true, heightRange: { min: 0.2, max: 2 }, skin: 'stand' },
  { id: 'stand180', name: t('水槽台 180cm'), shape: 'stand', size: { w: 1.8, h: 0.7, d: 0.62 }, price: 20000, supportsTanks: true, heightRange: { min: 0.2, max: 2 }, skin: 'stand' },
  // シンプルな台（standBox.js）。steps：ひな壇の段数（1段の奥行は 50cm。手前が低く、h はいちばん上の段）。heightRange：高さを変えられる範囲（standHeight.js）
  { id: 'boxStand60', name: t('ボックス台 60cm'), shape: 'standBox', size: { w: 0.6, h: 0.4, d: 0.6 }, price: 4000, supportsTanks: true, heightRange: { min: 0.05, max: 2 } },
  { id: 'boxStand120', name: t('ボックス台 120cm'), shape: 'standBox', size: { w: 1.2, h: 0.4, d: 0.6 }, price: 8000, supportsTanks: true, heightRange: { min: 0.05, max: 2 } },
  { id: 'boxStand180', name: t('ボックス台 180cm'), shape: 'standBox', size: { w: 1.8, h: 0.4, d: 0.8 }, price: 12000, supportsTanks: true, heightRange: { min: 0.05, max: 2 } },
  { id: 'stepStand120', name: t('ひな壇 120cm（3段）'), shape: 'standBox', steps: 3, size: { w: 1.2, h: 0.9, d: 1.5 }, price: 15000, supportsTanks: true, heightRange: { min: 0.15, max: 2 } },
  { id: 'stepStand240', name: t('ひな壇 240cm（3段）'), shape: 'standBox', steps: 3, size: { w: 2.4, h: 0.9, d: 1.5 }, price: 28000, supportsTanks: true, heightRange: { min: 0.15, max: 2 } },
  { id: 'wall', name: t('衝立'), shape: 'wall', size: { w: 3, h: 2.4, d: 0.12 }, price: 8000 },
  // 部屋を仕切る壁：高さは部屋の壁と同じ。色と壁材を変えられ、水槽を埋め込める（room/partWalls.js）
  { id: 'partWall1', name: t('壁 1m'), shape: 'partWall', partWall: true, size: { w: 1, h: CEILING_H, d: 0.12 }, price: 6000 },
  { id: 'partWall3', name: t('壁 3m'), shape: 'partWall', partWall: true, size: { w: 3, h: CEILING_H, d: 0.12 }, price: 15000 },
  { id: 'partWall6', name: t('壁 6m'), shape: 'partWall', partWall: true, size: { w: 6, h: CEILING_H, d: 0.12 }, price: 28000 },
  { id: 'staffDoor', name: t('飼育員用ドア'), shape: 'staffDoor', size: { w: 0.9, h: 2.05, d: 0.14 }, price: 20000, wallMount: true },
  { id: 'researchLab', name: t('研究室'), shape: 'researchLab', size: { w: 1.8, h: 2, d: 1.2 }, price: 200000, yardOnly: true },
  { id: 'breedingTank', name: t('繁殖水槽'), shape: 'breedingTank', size: { w: 1.6, h: 1.3, d: 0.9 }, price: 80000, yardOnly: true },
  { id: 'holdingTank', name: t('予備水槽'), shape: 'breedingTank', size: { w: 1.6, h: 1.3, d: 0.9 }, price: 150000, yardOnly: true, basement: true },
  { id: 'waterPlant', name: t('水質管理設備'), shape: 'waterPlant', size: { w: 2, h: 2.2, d: 1.4 }, price: 400000, yardOnly: true, basement: true },
  { id: 'cleanCenter', name: t('清掃センター'), shape: 'cleanCenter', size: { w: 1.8, h: 2, d: 1.2 }, price: 300000, yardOnly: true, basement: true },
  { id: 'freezer', name: t('餌の冷凍庫'), shape: 'freezer', size: { w: 1.2, h: 2, d: 0.8 }, price: 120000, yardOnly: true, text: t('エサ代 -20%・幸福度 +5%') },
  { id: 'liveFeed', name: t('活き餌の培養水槽'), shape: 'liveFeed', size: { w: 1.4, h: 1.6, d: 0.7 }, price: 180000, yardOnly: true, text: t('幸福度 +8%（生きた餌で食いつきが良くなる）') },
  { id: 'foodPrep', name: t('調餌室の作業台'), shape: 'foodPrep', size: { w: 1.6, h: 2, d: 0.8 }, price: 90000, yardOnly: true, text: t('エサの間隔 1.5倍・幸福度 +4%') },
  // お土産店・カフェの置物は廃止（売店・食堂のエリアに置き換え）。以前のセーブを読むために定義だけ残す
  { id: 'souvenirShop', name: t('お土産店'), shape: 'souvenirShop', size: { w: 1.5, h: 1.9, d: 1.1 }, price: 30000, hidden: true },
  { id: 'cafe', name: t('カフェ'), shape: 'cafe', size: { w: 1.7, h: 1.9, d: 1.3 }, price: 50000, hidden: true },
  { id: 'entrance', name: t('館内入口'), shape: 'entrance', size: { w: 3, h: 2.8, d: 0.6 }, price: 30000 },
  // 階の移動用の階段：置くのも撤去も自由（無料）。以前は各階に1つずつ自動で置いていた（id: 'stairs'。定義が無いので、以前のセーブの分は読み込むときに消える）
  { id: 'stairway', name: t('階段'), shape: 'stairs', size: { w: 1.4, h: 2.6, d: 3.2 }, price: 0, stairs: true },
  // 説明プレート：水槽のそばに立てる解説板（デザインは内装ガチャで増える）
  { id: 'infoPlate', name: t('説明プレート'), shape: 'infoPlate', size: { w: 0.5, h: 1.05, d: 0.3 }, price: 8000, skin: 'plate' },
  // 内装ガチャで出る館内オブジェ（unlock: 'gacha'。当たった数だけ置ける。price は「解放」だったころの値段で、切り替え後は 0 になる＝decorPrice）。src/decor/
  { id: 'monstera', name: t('モンステラ（大型観葉植物）'), shape: 'monstera', size: { w: 0.9, h: 1.5, d: 0.9 }, price: 20000, unlock: 'gacha', group: 'decorPlant' },
  { id: 'kentia', name: t('ケンチャヤシ（大型観葉植物）'), shape: 'kentia', size: { w: 1.1, h: 2.1, d: 1.1 }, price: 25000, unlock: 'gacha', group: 'decorPlant' },
  { id: 'umbellata', name: t('ウンベラータ（大型観葉植物）'), shape: 'umbellata', size: { w: 0.9, h: 1.9, d: 0.9 }, price: 30000, unlock: 'gacha', group: 'decorPlant' },
  { id: 'tatami', name: t('畳'), shape: 'tatami', size: { w: 1.82, h: 0.06, d: 0.91 }, price: 10000, unlock: 'gacha', group: 'decorHall' },
  { id: 'shoji', name: t('障子'), shape: 'shoji', size: { w: 1.8, h: 1.9, d: 0.06 }, price: 15000, unlock: 'gacha', group: 'decorHall' },
  { id: 'takegaki', name: t('竹垣'), shape: 'takegaki', size: { w: 1.8, h: 1.2, d: 0.12 }, price: 15000, unlock: 'gacha', group: 'decorHall' },
  { id: 'toro', name: t('石灯籠'), shape: 'toro', size: { w: 0.6, h: 1.4, d: 0.6 }, price: 40000, unlock: 'gacha', group: 'decorHall' },
  ...FURNITURE_DEFS, // 家具・置き物（src/decor/furniture/）。walk：来館者が通り抜けられる
].map(withCategory(CATEGORY.STRUCTURE)).map(decorPrice);

// ---- 水槽内オブジェ ----------------------------------------------------------
// group: カタログのタブ。flora: 生き物オブジェ（サンゴ・ソフトコーラル・イソギンチャク・海藻・水草）と玉石。
//   1個体の形を繰り返して描き、ブラシで面に広げる／固着点から育てる（src/flora/。種ごとの設定は floraSpecs.js）
// growth: 'driftwood' は流木（枝・幹を編集できる）
// 品ぞろえは美ら海水族館「サンゴの海」・モントレーベイ水族館「ケルプの森」・各地の公立水族館のサンゴ礁・藻場・河川展示で
// よく使われる種類（造礁サンゴ・ソフトコーラル・クマノミの宿主のイソギンチャク・海藻・水草・石）

const ROCK_SIZES = [
  { cm: 10, size: { w: 0.1, h: 0.08, d: 0.1 }, price: 500, appeal: 0.2 },
  { cm: 30, size: { w: 0.3, h: 0.22, d: 0.3 }, price: 2000, appeal: 0.6 },
  { cm: 50, size: { w: 0.5, h: 0.35, d: 0.5 }, price: 5000, appeal: 1.2 },
  { cm: 100, size: { w: 1, h: 0.6, d: 1 }, price: 15000, appeal: 3 },
];
// coralline は従来の ID（rock10 など）を維持
const ROCK_PALETTES = [
  { id: 'coralline', label: t('石灰藻'), suffix: '' },
  { id: 'dark', label: t('黒め'), suffix: '_dark' },
  { id: 'brown', label: t('茶色め'), suffix: '_brown' },
  { id: 'gray', label: t('グレー'), suffix: '_gray' },
  // 岩の種類（名前ごと変える）
  { id: 'base', label: '', suffix: '_base', name: t('ベースロック'), text: t('生物の付いていない白い岩。サンゴ水槽の土台に') },
  { id: 'lava', label: '', suffix: '_lava', name: t('溶岩石'), text: t('赤黒く穴の多い軽い石。日本の磯や水草水槽の石組みに') },
  { id: 'seiryu', label: '', suffix: '_seiryu', name: t('青龍石'), text: t('白い筋の入った角ばった灰色の石。河川・水草水槽の石組みに') },
];
const ROCK_DEFS = ROCK_PALETTES.flatMap((p) =>
  ROCK_SIZES.map((r) => ({
    id: `rock${r.cm}${p.suffix}`,
    name: t('{0}{1}', [p.name ?? t('ライブロック'), r.cm === 100 ? '1m' : `${r.cm}cm`]) + (p.label ? t('・{0}', [p.label]) : ''),
    ...(p.text && { text: p.text }),
    shape: 'liveRock',
    palette: p.id,
    size: r.size,
    price: r.price,
    appeal: r.appeal,
    group: 'rock',
    rockRev: 2, // 岩の作り方の版（rockShape.js）。変えるとカタログのサムネイルを撮り直す
  })),
);

const CORAL_DEFS = [
  { id: 'acropora', name: t('ミドリイシ'), shape: 'acropora', size: { w: 0.16, h: 0.1, d: 0.16 }, price: 6000, appeal: 2 },
  { id: 'brain', name: t('ノウサンゴ'), shape: 'brain', size: { w: 0.12, h: 0.06, d: 0.12 }, price: 5000, appeal: 1.6 },
  { id: 'euphyllia', name: t('ナガレハナサンゴ'), shape: 'euphyllia', size: { w: 0.12, h: 0.09, d: 0.12 }, price: 5500, appeal: 1.8 },
  { id: 'gsp', name: t('スターポリプ'), shape: 'gsp', size: { w: 0.14, h: 0.02, d: 0.14 }, price: 2500, appeal: 1 },
  // 造礁サンゴ（src/flora/）
  { id: 'montipora', name: t('コモンサンゴ'), shape: 'montipora', size: { w: 0.16, h: 0.06, d: 0.16 }, price: 6000, appeal: 2, text: t('薄い板が渦を巻いて重なるサンゴ。縁ほど明るい') },
  { id: 'porites', name: t('ハマサンゴ'), shape: 'porites', size: { w: 0.16, h: 0.08, d: 0.16 }, price: 7000, appeal: 2, text: t('丸いこぶが盛り上がる塊状のサンゴ。何百年もかけて巨大になる') },
  { id: 'pocillopora', name: t('ハナヤサイサンゴ'), shape: 'pocillopora', size: { w: 0.13, h: 0.07, d: 0.13 }, price: 6500, appeal: 2, text: t('太く短い枝が密に分かれる。枝の間に小魚が隠れる') },
  { id: 'turbinaria', name: t('スリバチサンゴ'), shape: 'turbinaria', size: { w: 0.14, h: 0.06, d: 0.14 }, price: 6000, appeal: 1.8, text: t('すり鉢・巻いた葉のような黄緑の板状サンゴ') },
  { id: 'fungia', name: t('クサビライシ'), shape: 'fungia', size: { w: 0.14, h: 0.02, d: 0.14 }, price: 4000, appeal: 1.4, text: t('岩に付かず砂の上で暮らす円盤形の単体サンゴ') },
  { id: 'tubastraea', name: t('イボヤギ'), shape: 'tubastraea', size: { w: 0.09, h: 0.03, d: 0.09 }, price: 4500, appeal: 1.6, text: t('光合成をしない橙色のサンゴ。岩の陰で黄色い触手を開く') },
  { id: 'goniopora', name: t('ハナガササンゴ'), shape: 'goniopora', size: { w: 0.16, h: 0.1, d: 0.16 }, price: 7000, appeal: 2.2, text: t('長いポリプが花のように開くサンゴ。触手は24本') },
  { id: 'plerogyra', name: t('ミズタマサンゴ'), shape: 'plerogyra', size: { w: 0.14, h: 0.1, d: 0.14 }, price: 7500, appeal: 2.2, text: t('昼は水滴のような袋をふくらませるサンゴ') },
  { id: 'galaxea', name: t('アザミサンゴ'), shape: 'galaxea', size: { w: 0.12, h: 0.03, d: 0.12 }, price: 4500, appeal: 1.5, text: t('とげのある筒が寄り集まるサンゴ。触手の先が白い') },
  { id: 'trachyphyllia', name: t('オオバナサンゴ'), shape: 'trachyphyllia', size: { w: 0.11, h: 0.05, d: 0.1 }, price: 8000, appeal: 2.4, text: t('肉厚の大きなひだを持つ、砂地に暮らすサンゴ') },
  { id: 'heliopora', name: t('アオサンゴ'), shape: 'heliopora', size: { w: 0.16, h: 0.1, d: 0.16 }, price: 9000, appeal: 2.4, text: t('平たい指のような群体。骨格が青い。石垣島白保の大群落が有名') },
  { id: 'seriatopora', name: t('トゲサンゴ'), shape: 'seriatopora', size: { w: 0.13, h: 0.09, d: 0.13 }, price: 6000, appeal: 1.8, text: t('針のように細い枝が茂みになるサンゴ') },
  { id: 'tubipora', name: t('クダサンゴ'), shape: 'tubipora', size: { w: 0.13, h: 0.08, d: 0.13 }, price: 7500, appeal: 2.2, text: t('赤い管が並ぶサンゴ。ポリプは羽のような8本の触手') },
].map((d) => ({ ...d, shape: 'flora', flora: true, group: 'coral' }));

// ソフトコーラル・イソギンチャク（src/flora/）。イソギンチャクはクマノミ類の住みかになる
const SOFT_DEFS = [
  { id: 'sarcophyton', name: t('ウミキノコ'), shape: 'sarcophyton', size: { w: 0.11, h: 0.07, d: 0.11 }, price: 5000, appeal: 1.8, text: t('太い柄の上に波打つ傘。傘の上でポリプが開く') },
  { id: 'discosoma', name: t('イソギンチャクモドキ'), shape: 'discosoma', size: { w: 0.13, h: 0.02, d: 0.13 }, price: 3000, appeal: 1.2, text: t('色とりどりの円盤が岩を覆う') },
  { id: 'entacmaea', name: t('タマイタダキイソギンチャク'), shape: 'entacmaea', size: { w: 0.11, h: 0.08, d: 0.11 }, price: 8000, appeal: 2.4, text: t('触手の先が玉のように膨らむ。クマノミの宿主') },
  { id: 'heteractis', name: t('センジュイソギンチャク'), shape: 'heteractis', size: { w: 0.15, h: 0.09, d: 0.15 }, price: 12000, appeal: 3, text: t('鮮やかな体に長い触手。岩の上でカクレクマノミが暮らす') },
  { id: 'stichodactyla', name: t('ハタゴイソギンチャク'), shape: 'stichodactyla', size: { w: 0.18, h: 0.03, d: 0.18 }, price: 10000, appeal: 2.6, text: t('大きく波打つ平らな口盤を短い触手が覆う。砂地に広がる') },
  { id: 'sinularia', name: t('カタトサカ'), shape: 'sinularia', size: { w: 0.14, h: 0.08, d: 0.14 }, price: 4500, appeal: 1.5, text: t('指のような突起が立つ、革のようなソフトコーラル') },
].map((d) => ({ ...d, shape: 'flora', flora: true, group: 'soft' }));

// 以前はパーツ単位で編集していた種（ID はそのまま）
const MODULAR_CORAL_DEFS = [
  { id: 'tosaka', name: t('アカバナトサカ'), shape: 'mod_akabana', size: { w: 0.14, h: 0.12, d: 0.14 }, price: 4500, appeal: 1.6 },
  { id: 'akayagi', name: t('アカヤギ'), shape: 'mod_akayagi', size: { w: 0.22, h: 0.3, d: 0.05 }, price: 7000, appeal: 2.2 },
  { id: 'umieda', name: t('ウミエダミドリイシ'), shape: 'mod_umieda', size: { w: 0.2, h: 0.12, d: 0.2 }, price: 8000, appeal: 2.4 },
  { id: 'usukami', name: t('ウスカミサンゴ'), shape: 'mod_usukami', size: { w: 0.18, h: 0.08, d: 0.18 }, price: 6500, appeal: 2 },
  { id: 'kikumeishi', name: t('キクメイシ'), shape: 'mod_kikumeishi', size: { w: 0.14, h: 0.07, d: 0.14 }, price: 5000, appeal: 1.6 },
  { id: 'shakogai', name: t('オオシャコガイ'), shape: 'mod_shakogai', size: { w: 0.25, h: 0.11, d: 0.17 }, price: 30000, appeal: 5 },
  { id: 'tama', name: t('タマイワスナギンチャク'), shape: 'mod_tama', size: { w: 0.08, h: 0.03, d: 0.08 }, price: 2500, appeal: 1 },
  { id: 'xenia', name: t('ウミアザミ'), shape: 'mod_xenia', size: { w: 0.1, h: 0.06, d: 0.1 }, price: 3000, appeal: 1.2 },
  { id: 'junceella', name: t('リュウキュウミゾヤギ'), shape: 'mod_junceella', size: { w: 0.12, h: 0.28, d: 0.12 }, price: 4000, appeal: 1.4 },
].map((d) => ({ ...d, shape: 'flora', flora: true, group: ['tosaka', 'akayagi', 'xenia', 'junceella', 'tama'].includes(d.id) ? 'soft' : 'coral' }));

const DECOR_DEFS = [
  { id: 'driftwood', name: t('流木'), shape: 'driftwood', size: { w: 0.4, h: 0.25, d: 0.15 }, price: 3000, appeal: 0.8, growth: 'driftwood' },
  { id: 'aeration', name: t('エアレーション'), shape: 'airstone', size: { w: 0.05, h: 0.03, d: 0.05 }, price: 1500, appeal: 0.3, bubbles: true },
  { id: 'plants', name: t('水草の茂み'), shape: 'flora', flora: true, size: { w: 0.12, h: 0.25, d: 0.12 }, price: 2500, appeal: 0.8 },
  // 大型流木（ダイヤで1形ずつ解放。unlock: 'dia'）。形は src/decor/wood/（wood が種類を決める。woodSpecies.js）
  { id: 'bigwood_branch', name: t('大型流木：枝分かれ'), shape: 'bigwood', wood: 'branch', size: { w: 0.9, h: 0.55, d: 0.4 }, price: 15000, appeal: 3, unlock: 'dia', diaPrice: 300 },
  { id: 'bigwood_root', name: t('大型流木：根張り'), shape: 'bigwood', wood: 'root', size: { w: 0.8, h: 0.45, d: 0.5 }, price: 15000, appeal: 3, unlock: 'dia', diaPrice: 300 },
  { id: 'bigwood_arch', name: t('大型流木：アーチ'), shape: 'bigwood', wood: 'arch', size: { w: 1.0, h: 0.5, d: 0.3 }, price: 15000, appeal: 3, unlock: 'dia', diaPrice: 300 },
  { id: 'bigwood_log', name: t('大型流木：倒木'), shape: 'bigwood', wood: 'log', size: { w: 1.2, h: 0.3, d: 0.35 }, price: 15000, appeal: 3, unlock: 'dia', diaPrice: 300 },
  { id: 'bigwood_twist', name: t('大型流木：ねじれ'), shape: 'bigwood', wood: 'twist', size: { w: 0.7, h: 0.7, d: 0.35 }, price: 15000, appeal: 3, unlock: 'dia', diaPrice: 300 },
  { id: 'bigwood_spire', name: t('大型流木：尖り株'), shape: 'bigwood', wood: 'spire', size: { w: 0.62, h: 0.66, d: 0.36 }, price: 15000, appeal: 3, unlock: 'dia', diaPrice: 300 },
  { id: 'bigwood_slab', name: t('大型流木：板流木'), shape: 'bigwood', wood: 'slab', size: { w: 0.5, h: 0.6, d: 0.28 }, price: 15000, appeal: 3, unlock: 'dia', diaPrice: 300 },
  { id: 'bigwood_bridge', name: t('大型流木：穴あき'), shape: 'bigwood', wood: 'bridge', size: { w: 1.1, h: 0.42, d: 0.32 }, price: 15000, appeal: 3, unlock: 'dia', diaPrice: 300 },
  { id: 'bigwood_prong', name: t('大型流木：立ち枝'), shape: 'bigwood', wood: 'prong', size: { w: 0.95, h: 0.62, d: 0.3 }, price: 15000, appeal: 3, unlock: 'dia', diaPrice: 300 },
  { id: 'bigwood_vfork', name: t('大型流木：二股'), shape: 'bigwood', wood: 'vfork', size: { w: 0.62, h: 0.78, d: 0.3 }, price: 15000, appeal: 3, unlock: 'dia', diaPrice: 300 },
].map((d) => ({ ...d, group: 'decor', ...(d.shape === 'bigwood' && { woodRev: 2 }) })); // woodRev：大型流木の作り方の版（src/decor/wood/）。変えるとカタログのサムネイルを撮り直す

// 海藻・海草（src/flora/）。日本の水族館の藻場・海中林・沖縄の展示でよく見られる種類
const SEAWEED_DEFS = [
  { id: 'amamo', name: t('アマモ'), shape: 'amamo', size: { w: 0.3, h: 0.45, d: 0.2 }, price: 3000, appeal: 1, text: t('砂地に群落をつくる海草。稚魚のゆりかご') },
  { id: 'kajime', name: t('カジメ'), shape: 'kajime', size: { w: 0.28, h: 0.4, d: 0.28 }, price: 4000, appeal: 1.4, text: t('海中林をつくる褐藻') },
  { id: 'kelp', name: t('ジャイアントケルプ'), shape: 'kelp', size: { w: 0.35, h: 1.2, d: 0.35 }, price: 12000, appeal: 3, text: t('浮き袋で立ち上がる大型の褐藻。背の高い水槽向け') },
  { id: 'hondawara', name: t('ホンダワラ'), shape: 'hondawara', size: { w: 0.26, h: 0.45, d: 0.26 }, price: 3500, appeal: 1.2, text: t('丸い気胞を持つ褐藻。ガラモ場をつくる') },
  { id: 'umibudou', name: t('ウミブドウ'), shape: 'umibudou', size: { w: 0.3, h: 0.1, d: 0.2 }, price: 3000, appeal: 1.2, text: t('粒状の小枝がブドウのように付く緑藻（クビレズタ）') },
  { id: 'aosa', name: t('アオサ'), shape: 'aosa', size: { w: 0.25, h: 0.1, d: 0.2 }, price: 1500, appeal: 0.6, text: t('薄く波打つ明るい緑の緑藻') },
  { id: 'tengusa', name: t('テングサ'), shape: 'tengusa', size: { w: 0.18, h: 0.16, d: 0.18 }, price: 2000, appeal: 0.9, text: t('細かく枝分かれする紅藻。寒天の原料') },
  { id: 'umiuchiwa', name: t('ウミウチワ'), shape: 'umiuchiwa', size: { w: 0.2, h: 0.12, d: 0.14 }, price: 2500, appeal: 1, text: t('白い縞のある扇形の褐藻') },
  { id: 'konbu', name: t('コンブ'), shape: 'konbu', size: { w: 0.16, h: 0.5, d: 0.16 }, price: 3500, appeal: 1.2, text: t('帯のように長い葉を1枚伸ばす褐藻。北の海の藻場') },
  { id: 'miru', name: t('ミル'), shape: 'miru', size: { w: 0.14, h: 0.16, d: 0.14 }, price: 2000, appeal: 0.9, text: t('円柱の枝が二又に分かれる濃い緑の緑藻') },
  { id: 'saboten', name: t('サボテングサ'), shape: 'saboten', size: { w: 0.13, h: 0.1, d: 0.13 }, price: 2500, appeal: 1, text: t('石灰質の節が鎖のようにつながる緑藻。サンゴ礁の砂地') },
  { id: 'wakame', name: t('ワカメ'), shape: 'wakame', size: { w: 0.2, h: 0.5, d: 0.16 }, price: 3000, appeal: 1, text: t('中央の太い筋から羽のように裂ける葉。根元はめかぶ') },
  { id: 'arame', name: t('アラメ'), shape: 'arame', size: { w: 0.28, h: 0.35, d: 0.28 }, price: 4000, appeal: 1.3, text: t('茎が二又に分かれて葉の束をつける褐藻') },
  { id: 'hijiki', name: t('ヒジキ'), shape: 'hijiki', size: { w: 0.16, h: 0.18, d: 0.16 }, price: 2500, appeal: 0.8, text: t('こん棒のような葉が密に付く、磯の褐藻') },
  { id: 'iwazuta', name: t('タカノハヅタ'), shape: 'iwazuta', size: { w: 0.18, h: 0.1, d: 0.16 }, price: 2500, appeal: 0.9, text: t('羽根のような葉を立てる緑藻（イワヅタの仲間）') },
  { id: 'kasanori', name: t('カサノリ'), shape: 'kasanori', size: { w: 0.1, h: 0.05, d: 0.1 }, price: 4000, appeal: 1.2, text: t('小さな緑の傘を並べる緑藻。大きな1つの細胞でできている') },
  { id: 'tosakanori', name: t('トサカノリ'), shape: 'tosakanori', size: { w: 0.18, h: 0.12, d: 0.18 }, price: 3000, appeal: 1.1, text: t('鶏のとさかのような赤い肉厚の紅藻') },
  { id: 'pirihiba', name: t('ピリヒバ'), shape: 'pirihiba', size: { w: 0.14, h: 0.05, d: 0.14 }, price: 2000, appeal: 0.8, text: t('石灰の節がつながる桃色の海藻（サンゴモ）') },
  ...SEAWEED_EXTRA,
].map((d) => ({ ...d, shape: 'flora', flora: true, group: 'seaweed' }));

// 淡水の水草・川原の石（アマゾン・河川の展示）
const FRESH_DEFS = [
  { id: 'amazonSword', name: t('アマゾンソード'), shape: 'amazonSword', size: { w: 0.16, h: 0.3, d: 0.16 }, price: 2500, appeal: 1, text: t('長い葉柄の葉がロゼット状に広がるアマゾン川の水草') },
  { id: 'vallisneria', name: t('バリスネリア'), shape: 'vallisneria', size: { w: 0.16, h: 0.4, d: 0.16 }, price: 2000, appeal: 0.9, text: t('リボン状の葉が密生する水草。ランナーで増える') },
  { id: 'cobble', name: t('玉石'), shape: 'cobble', size: { w: 0.18, h: 0.03, d: 0.18 }, price: 1500, appeal: 0.4, text: t('川原の丸い石。広げると川底になる') },
].map((d) => ({ ...d, shape: 'flora', flora: true, group: 'decor' }));

// floraRev：生き物オブジェ・流木・エアレーションの形の作り方の版。変えるとカタログのサムネイルを撮り直す
const withFloraRev = (d) => (d.flora || d.shape === 'driftwood' || d.shape === 'airstone' ? { ...d, floraRev: 2 } : d);

export const INTERIOR_DEFS = [...ROCK_DEFS, ...CORAL_DEFS, ...MODULAR_CORAL_DEFS, ...SOFT_DEFS, ...SEAWEED_DEFS, ...DECOR_DEFS, ...FRESH_DEFS, ...LAND_DEFS, ...HOST_DEFS].map(withFloraRev).map(withCategory(CATEGORY.INTERIOR));

/** カタログのタブ */
export const GROUP_LABELS = {
  tank: t('水槽'),
  structure: t('館内オブジェ'),
  rock: t('ライブロック'),
  coral: t('サンゴ'),
  soft: t('ソフトコーラル・イソギンチャク'),
  seaweed: t('海藻'),
  decor: t('流木・水草'),
  land: t('陸・流氷'),
  ...HOST_GROUPS, // 着底生物（ウミウシが乗る相手）
  decorHall: t('内装'),
  ...FURNITURE_GROUPS,
};
export const groupOf = (def) => def.group ?? def.category;

/** 館内モードで配置できる定義 */
export const PLACEABLE_TANKS = TANK_DEFS.filter((d) => !d.hidden);
export const HALL_DEFS = [...PLACEABLE_TANKS, ...STRUCTURE_DEFS.filter((d) => !d.hidden)];
export const ALL_DEFS = [...TANK_DEFS, ...STRUCTURE_DEFS, ...INTERIOR_DEFS];

const defMap = new Map(ALL_DEFS.map((d) => [d.id, d]));

export function getDef(id) {
  const def = defMap.get(id);
  if (!def) throw new Error(`Unknown object definition: ${id}`);
  return def;
}

export function hasDef(id) {
  return defMap.has(id);
}

/** 建造した水槽などを、後から定義に加える */
export function addDef(def) {
  if (defMap.has(def.id)) return defMap.get(def.id);
  const d = withCategory(CATEGORY.TANK)(def);
  TANK_DEFS.push(d);
  PLACEABLE_TANKS.push(d);
  HALL_DEFS.splice(PLACEABLE_TANKS.length - 1, 0, d); // 水槽の並びの最後へ
  ALL_DEFS.push(d);
  defMap.set(d.id, d);
  return d;
}
