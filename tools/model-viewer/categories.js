/**
 * モデル確認ビューアの分類タブ。種のデータに分類の項目は無いので、体形（form）から決める。
 * 体形と分類が合わない種（イルカの体形で作るペンギンなど）は、和名で指定する。
 */
export const CATEGORIES = [
  { key: 'all', name: 'すべて' },
  { key: 'fish', name: '魚類' }, // 下のどれにも当たらない体形
  { key: 'slug', name: 'ウミウシ', forms: ['leafslug', 'aeolid', 'doris', 'polycera', 'batwing', 'tritonia', 'bubble', 'glaucus', 'clione'] },
  { key: 'jelly', name: 'クラゲ', forms: ['jelly'] },
  { key: 'cephalopod', name: 'イカ・タコ', forms: ['squid', 'cuttle', 'octopus', 'dumbo'] },
  { key: 'crustacean', name: 'エビ・カニ', forms: ['lobster', 'crab', 'horseshoe'] },
  { key: 'mammal', name: '海獣', forms: ['whale'] },
  { key: 'bird', name: '鳥類', forms: ['bird'], names: ['ガラパゴスペンギン', 'コウテイペンギン', 'アデリーペンギン'] },
  { key: 'amphibian', name: '両生類', forms: ['amphibian'], names: ['オオサンショウウオ'] },
  { key: 'reptile', name: '爬虫類', forms: ['reptile', 'turtle'] },
];

const BY_FORM = new Map(CATEGORIES.flatMap((c) => (c.forms ?? []).map((f) => [f, c.key])));
const BY_NAME = new Map(CATEGORIES.flatMap((c) => (c.names ?? []).map((n) => [n, c.key])));

/** 種（def）の分類のキー */
export const categoryOf = (def) => BY_NAME.get(def.name) ?? BY_FORM.get(def.form) ?? 'fish';
export const categoryName = (key) => CATEGORIES.find((c) => c.key === key)?.name ?? '';
