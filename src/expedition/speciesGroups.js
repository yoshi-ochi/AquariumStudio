import { categoryOf } from './speciesCategories.js';
import { GENUS_LISTS } from './speciesGroupGenus.js';
import { t } from '../i18n/i18n.js';

/**
 * 図鑑と生き物を選ぶ画面の分類：大分類（8つ）→ 小分類（それぞれ8つまで）の2段。
 * ウミウシモードや海獣ガチャの決まりに使う分類（speciesCategories.js）は変えず、その上で見せ方だけを分ける。
 *   key … 大分類は 'sea'、小分類は 'sea.reef' の形
 *   icon … タブのシルエットの元（種 id:見る向き）。輪郭だけで見分けられる種と向きを選び、tools/genre-icons/ で画像（public/thumbs/g_*.webp）に焼く。
 *          モデルがまだ無い小分類は書かない（その小分類の先頭の種のサムネイルで代わりにする）
 */
const sub = (key, name, icon = null) => ({ key, name, icon });
/** シルエットの画像のファイル名（public/thumbs/ の中） */
export const iconFile = (key) => `g_${key.replace('.', '_')}.webp`;
export const GROUPS = [
  { key: 'sea', name: t('海の魚'), icon: 'madai:side', subs: [
    sub('sea.reef', t('クマノミ・ハゼ'), 'kakure:side'),
    sub('sea.butterfly', t('ヤッコ・チョウチョウウオ'), 'tsunodashi:side'),
    sub('sea.bream', t('タイ・ベラ'), 'napoleon:side'),
    sub('sea.rock', t('カサゴ・ヒラメ'), 'hanamino:side'),
    sub('sea.pelagic', t('マグロ・イワシ'), 'kuromaguro:side'),
    sub('sea.puffer', t('フグ・カワハギ'), 'hakofugu:side'),
    sub('sea.long', t('細長い魚'), 'tatsu:side'),
    sub('sea.deep', t('深海魚'), 'chochin:side'),
  ] },
  { key: 'river', name: t('淡水魚'), icon: 'oikawa:side', subs: [
    sub('river.salmon', t('サケ・アユ'), 'sake:side'),
    sub('river.carp', t('コイ・川魚'), 'tairikubaratanago:side'),
    sub('river.goldfish', t('金魚・メダカ')),
    sub('river.tropical', t('熱帯魚'), 'angelfish:side'),
    sub('river.catfish', t('ナマズ・ウナギ'), 'redtail:side'),
    sub('river.predator', t('肉食魚'), 'piranha:side'),
    sub('river.ancient', t('古代魚'), 'alligatorgar:side'),
  ] },
  { key: 'shark', name: t('サメ・エイ'), icon: 'hohojirozame:side', subs: [
    sub('shark.open', t('泳ぎ回るサメ'), 'hammer:top'),
    sub('shark.bottom', t('海底のサメ'), 'nekozame:side'),
    sub('shark.deep', t('深海のサメ'), 'mitsukurizame:side'),
    sub('shark.ray', t('エイ'), 'manta:up'),
  ] },
  { key: 'slug', name: t('ウミウシ'), icon: 'aoumiushi:half', subs: [
    sub('slug.chromo', t('イロウミウシ'), 'cinderella:side'),
    sub('slug.doris', t('イボウミウシなど'), 'koibo:half'),
    sub('slug.polycera', t('リュウグウ・ツノザヤ'), 'udefuritsunozaya:half'),
    sub('slug.aeolid', t('ミノウミウシ'), 'mukademino:top'),
    sub('slug.arminid', t('メリベ・ユビウミウシ'), 'yubiumiushi:side'),
    sub('slug.sap', t('モウミウシ・ミドリガイ'), 'tengumo:half'),
    sub('slug.bubble', t('ウミコチョウなど'), 'murasakiumikocho:side'),
    sub('slug.hare', t('アメフラシ・クリオネ'), 'amefurashi:half'),
  ] },
  { key: 'invert', name: t('クラゲ・エビ・貝'), icon: 'takokurage:side', subs: [
    sub('invert.jelly', t('クラゲ'), 'mizukurage:side'),
    sub('invert.ceph', t('イカ・タコ'), 'madako:up'),
    sub('invert.shrimp', t('エビ・グソクムシ'), 'americanlobster:top'),
    sub('invert.crab', t('カニ・ヤドカリ'), 'shiomaneki:side'),
    sub('invert.star', t('ヒトデ・ウニ・ナマコ'), 'aohitode:up'),
    sub('invert.shell', t('貝'), 'horagai:side'),
    sub('invert.coral', t('サンゴの仲間'), 'umisaboten:side'),
    sub('invert.other', t('ホヤ・カイメンなど'), 'satsumahaorimushi:side'),
  ] },
  { key: 'mammal', name: t('哺乳類'), icon: 'bandou:side', subs: [
    sub('mammal.dolphin', t('イルカ・シャチ'), 'shachi:side'),
    sub('mammal.whale', t('クジラ'), 'zatoukujira:half'),
    sub('mammal.seal', t('アザラシ・アシカ'), 'gomafuazarashi:side'),
    sub('mammal.sirenia', t('ジュゴン・マナティー'), 'manatee:side'),
    sub('mammal.water', t('水辺の動物'), 'kapibara:side'),
    sub('mammal.land', t('陸の動物'), 'tonakai:side'),
  ] },
  { key: 'bird', name: t('鳥類'), icon: 'flamingo:side', subs: [
    sub('bird.penguin', t('ペンギン'), 'emperorpenguin:side'),
    sub('bird.sea', t('海鳥'), 'pelican:side'),
    sub('bird.duck', t('カモ・ハクチョウ'), 'kokucho:side'),
    sub('bird.heron', t('ツル・サギ'), 'tancho:side'),
    sub('bird.shore', t('シギ・チドリ'), 'daishakushigi:side'),
    sub('bird.raptor', t('ワシ・フクロウ'), 'oowashi:half'),
    sub('bird.parrot', t('インコ・オオハシ'), 'onioohashi:side'),
    sub('bird.small', t('小鳥・カワセミ'), 'kawasemi:side'),
  ] },
  { key: 'herp', name: t('両生類・爬虫類'), icon: 'aoumigame:up', subs: [
    sub('herp.frog', t('カエル'), 'nihonamagaeru:half'),
    sub('herp.newt', t('イモリ・サンショウウオ'), 'akahara:top'),
    sub('herp.turtle', t('カメ'), 'ishigame:side'),
    sub('herp.lizard', t('トカゲ・ヤモリ'), 'mizuootokage:top'),
    sub('herp.snake', t('ヘビ'), 'ooanaconda:top'),
    sub('herp.croc', t('ワニ'), 'saltwatercroc:top'),
  ] },
];

const BY_GENUS = new Map(Object.entries(GENUS_LISTS).flatMap(([key, list]) => list.split(' ').map((g) => [g, key])));

/** 属の表に無い種の行き先：体形ごと → 分類（speciesCategories.js）ごと */
const FORM_SUB = {
  clown: 'sea.reef', disc: 'sea.butterfly', moorish: 'sea.butterfly', tang: 'sea.butterfly', bat: 'sea.butterfly',
  perch: 'sea.bream', hump: 'sea.bream', grouper: 'sea.rock', flat: 'sea.rock', lump: 'sea.rock', cod: 'sea.rock',
  tuna: 'sea.pelagic', dolphin: 'sea.pelagic', needle: 'sea.pelagic', mola: 'sea.pelagic', box: 'sea.puffer',
  eel: 'sea.long', garden: 'sea.long', seahorse: 'sea.long', ribbon: 'sea.deep', lancet: 'sea.deep', barreleye: 'sea.deep', coelacanth: 'sea.deep',
  shark: 'shark.open', hammer: 'shark.open', ray: 'shark.ray',
  aeolid: 'slug.aeolid', glaucus: 'slug.aeolid', doris: 'slug.doris', polycera: 'slug.polycera', tritonia: 'slug.arminid', leafslug: 'slug.sap', batwing: 'slug.bubble', bubble: 'slug.bubble', clione: 'slug.hare',
  crab: 'invert.crab', horseshoe: 'invert.crab', shell: 'invert.shell', seapen: 'invert.coral',
  amphibian: 'herp.frog', turtle: 'herp.turtle', reptile: 'herp.snake',
};
const CAT_SUB = {
  fish: 'sea.bream', slug: 'slug.doris', jelly: 'invert.jelly', cephalopod: 'invert.ceph', crustacean: 'invert.shrimp', benthos: 'invert.star', coral: 'invert.coral',
  mammal: 'mammal.water', land: 'mammal.land', bird: 'bird.small', amphibian: 'herp.newt', reptile: 'herp.lizard', other: 'invert.other',
};
/** 属の行き先を使ってよい大分類（ちがう分類で同じ属名が使われていても混ざらないように） */
const TOPS = { fish: ['sea', 'river', 'shark'], slug: ['slug'], mammal: ['mammal'], bird: ['bird'], amphibian: ['herp'], reptile: ['herp'] };

/** 種の小分類と、決め方（'genus'｜'form'｜'cat'）。決め方は確認用の道具（tools/species-groups.mjs）が使う */
export function groupInfo(def) {
  const cat = categoryOf(def);
  if (def.kind === 'penguin' || (cat === 'bird' && def.form !== 'bird')) return { key: 'bird.penguin', by: 'form' };
  const [genus, species] = def.sci?.split(' ') ?? [];
  const byGenus = BY_GENUS.get(`${genus}_${species}`) ?? BY_GENUS.get(genus);
  if (byGenus && TOPS[cat]?.includes(byGenus.split('.')[0])) return { key: byGenus, by: 'genus' };
  const byForm = FORM_SUB[def.form];
  const top = CAT_SUB[cat]?.split('.')[0];
  if (byForm && (cat === 'fish' || byForm.split('.')[0] === top)) return { key: byForm, by: 'form' };
  return { key: CAT_SUB[cat] ?? 'invert.other', by: 'cat' };
}

const cache = new WeakMap();
/** 種（def）の小分類のキー（'sea.reef'） */
export function subOf(def) {
  if (!cache.has(def)) cache.set(def, groupInfo(def).key);
  return cache.get(def);
}
