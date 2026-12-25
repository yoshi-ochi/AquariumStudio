import { t } from '../i18n/i18n.js';
/**
 * モデル確認ビューアの分類タブ。種のデータに分類の項目は無いので、体形（form）から決める。
 * 体形と分類が合わない種（イルカの体形で作るペンギンなど）は、和名で指定する（英語の画面でも和名 nameJa で引く）。
 */
export const CATEGORIES = [
  { key: 'all', name: t('すべて') },
  { key: 'fish', name: t('魚類') }, // 下のどれにも当たらない体形
  { key: 'slug', name: t('ウミウシ'), forms: ['leafslug', 'aeolid', 'doris', 'polycera', 'batwing', 'tritonia', 'bubble', 'glaucus', 'clione'] },
  { key: 'jelly', name: t('クラゲ'), forms: ['jelly'] },
  { key: 'cephalopod', name: t('イカ・タコ'), forms: ['squid', 'cuttle', 'octopus', 'dumbo'] },
  { key: 'crustacean', name: t('エビ・カニ'), forms: ['lobster', 'crab', 'horseshoe'] },
  { key: 'benthos', name: t('ヒトデ・貝'), forms: ['starfish', 'brittlestar', 'urchin', 'seacucumber', 'crinoid', 'shell'] }, // 棘皮動物と、貝（ウミウシを除く）
  { key: 'coral', name: t('サンゴ・イソギンチャク'), forms: ['coral'] }, // 固着する刺胞動物
  { key: 'mammal', name: t('海獣'), forms: ['whale'] },
  { key: 'land', name: t('陸上動物'), forms: ['beast'] }, // 水辺に関係のない哺乳類（水辺の哺乳類は whale）
  { key: 'bird', name: t('鳥類'), forms: ['bird'], names: ['ガラパゴスペンギン', 'コウテイペンギン', 'アデリーペンギン'] },
  { key: 'amphibian', name: t('両生類'), forms: ['amphibian'], names: ['オオサンショウウオ'] },
  { key: 'reptile', name: t('爬虫類'), forms: ['reptile', 'turtle'] },
  { key: 'other', name: t('その他'), forms: ['tubeworm', 'tunicate', 'sponge', 'pyrosome', 'seapen'] }, // ハオリムシ・ホヤ・海綿・ヒカリボヤ・ウミサボテン
];

const BY_FORM = new Map(CATEGORIES.flatMap((c) => (c.forms ?? []).map((f) => [f, c.key])));
const BY_NAME = new Map(CATEGORIES.flatMap((c) => (c.names ?? []).map((n) => [n, c.key])));

/** 種（def）の分類のキー */
export const categoryOf = (def) => BY_NAME.get(def.nameJa ?? def.name) ?? (def.kind === 'penguin' ? 'bird' : undefined) ?? BY_FORM.get(def.form) ?? 'fish';
export const categoryName = (key) => CATEGORIES.find((c) => c.key === key)?.name ?? '';

/** ウミウシモードの隊で捕る種か（通常の隊では捕れない）。クリオネは図鑑ではウミウシだが、よく知られた種なので通常の隊で捕る（2026-12-02 ユーザー判断） */
export const isSlugCatch = (c) => !!c && c.form !== 'clione' && categoryOf(c) === 'slug';
