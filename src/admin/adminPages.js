import speciesImg from './img/species.webp';
import modelsImg from './img/models.webp';
import snsImg from './img/sns.webp';
import accessImg from './img/access.webp';

/** 管理者ツールの画面の一覧（総合案内と、画面の上の切り替えで使う）。id は adminMain.js の tabs と同じ */
export const PAGES = {
  species: { name: '魚種', icon: 'fish' },
  places: { name: '採取地', icon: 'map' },
  stamps: { name: '水族館スタンプ', icon: 'stamp' },
  gacha: { name: 'ガチャ', icon: 'capsule' },
  growth: { name: 'レア度・成長', icon: 'chart' },
  audit: { name: '点検', icon: 'checklist' },
  modeling: { name: 'モデル待ち', icon: 'fishAdd' },
  models: { name: 'モデル一覧', icon: 'shapeBox' },
  decor: { name: '内装一覧', icon: 'sofa' },
  sns: { name: 'SNS予約', icon: 'calendar' },
  comments: { name: 'コメントの依頼', icon: 'mail' },
  shots: { name: '投稿', icon: 'camera' },
  logins: { name: 'アクセス', icon: 'people' },
  sales: { name: '売上', icon: 'cart' },
  news: { name: 'お知らせ', icon: 'bell' },
  promo: { name: '配布コード', icon: 'ticket' },
};

export const GROUPS = [
  { name: '生き物とゲーム', icon: 'gear', pages: ['species', 'places', 'stamps', 'gacha', 'growth', 'audit'] },
  { name: '制作とSNS', icon: 'pencil', pages: ['modeling', 'models', 'decor', 'sns', 'comments'] },
  { name: '運営と記録', icon: 'archive', pages: ['shots', 'logins', 'sales', 'news', 'promo'] },
];

/** 総合案内の上に並べる、よく使う画面 */
export const CARDS = [
  { id: 'species', img: speciesImg, text: 'レア度や季節、すみか、泳ぎ方を編集し、全プレイヤーに反映します。', go: '設定を編集' },
  { id: 'models', img: modelsImg, text: '全種の3Dモデルと動きを確認し、作り直す種を選びます。', go: 'モデルを見る' },
  { id: 'sns', img: snsImg, text: '投稿の下書きを動画と文面で確かめ、承認します。', go: '予約を確認' },
  { id: 'logins', img: accessImg, text: 'ページを開いた回数とログイン、来た元を確認します。', go: '記録を見る' },
];

export const HOME = 'home';
export const linkTo = (id) => (id === HOME ? '#/' : `#/${id}`);
/** URL の # から画面の id を読む。知らない値は総合案内 */
export const pageFromHash = (hash) => {
  const id = hash.replace(/^#\/?/, '');
  return Object.hasOwn(PAGES, id) ? id : HOME;
};
export const groupOf = (id) => GROUPS.find((g) => g.pages.includes(id));
