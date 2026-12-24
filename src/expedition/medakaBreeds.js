/**
 * 改良メダカ30品種（第95〜97弾。参照なし型）の表。まだゲームには出していない（確認待ち。図鑑・採取・価格につないでいない）。
 * 一覧：npm run viewer → http://localhost:5182/medaka.html　数値と出典・推定した値：docs/model/medaka.md
 */
import { ANATOMY } from './creatureAnatomy.js';
import { PHOTO_ANATOMY_95 } from './creatureAnatomyPhoto95.js';
import { PHOTO_ANATOMY_96 } from './creatureAnatomyPhoto96.js';
import { PHOTO_ANATOMY_97 } from './creatureAnatomyPhoto97.js';

const SHAPE = { n: '普通種体型', h: 'ヒカリ体型', d: 'だるま体型', s: '半だるま体型', m: '普通種体型・背びれ無し' };
const LEN = { n: 0.035, h: 0.035, d: 0.022, s: 0.03, m: 0.035 };
/** id, 名前, 体型, 体色 [体, 腹, ひれ], 特徴, アカウント, 評価の根拠, 推定した点 */
const b = (id, name, shape, [body, belly, fin], trait, account, why, guess = '') =>
  ({ id, name, sci: 'Oryzias latipes', form: 'perch', len: LEN[shape], rarity: 1, slots: 1, appeal: 1, colors: { body, belly, fin }, methods: [], at: [], shape: SHAPE[shape], trait, account, why, guess });

const RANK = '2026年の人気ランキング記事に掲載';
const AWARD = '日本めだか大賞';
export const MEDAKA = [
  b('mdYokihi', '楊貴妃', 'n', [0xe06420, 0xecb084, 0xe87c3c], '朱赤の単色', 'めだかの館 @medakanoyakata', `朱赤の元祖（2004年）。${RANK}`),
  b('mdMiyukiTekkamen', '幹之 鉄仮面', 'n', [0x6f8c98, 0xdcdcd4, 0xb8ccd0], '背から口先まで切れ目のない青白い体外光', '（図鑑の掲載）めだかの館 @medakanoyakata', `体外光の代表（2007年発見）。${RANK}`),
  b('mdTotenko', '東天光', 'h', [0xd8521a, 0xe89458, 0xe67834], '楊貴妃のヒカリ体型。尻びれと同じ形の背びれ、菱形の尾びれ', 'めだかの館 @medakanoyakata', '日本メダカ協会 第16回秋季品評会：ヒカリ部門2席・一般投票2席', '背の光の強さ'),
  b('mdMorpho', 'モルフォ', 'n', [0x6a8aa0, 0xdcdcd6, 0x9cc0d4], '先が丸い扇形の尾びれと、強いヒレ光', 'Azuma medaka @azumamedaka', '以後の多くの品種の交配親になった', '尾びれの広がりの角度'),
  b('mdOrochi', 'オロチ', 'n', [0x232327, 0x2e2d30, 0x26262a], '白い容器でも色あせない漆黒。真っ黒なパンダ目', '飛鳥めだか（アカウントは未確認）', RANK),
  b('mdOrangeLameDaruma', 'オレンジラメダルマ', 'd', [0xe67c2c, 0xf0c8a0, 0xe88c44], '脊椎が短い丸い体に、オレンジの地と金のラメ', '（特定の作出者は未確認）', '日本メダカ協会 第16回秋季品評会：テトラ賞・ダルマ部門5席', '体高/体長の比、ラメの密度'),
  b('mdSapphire', 'サファイア', 'm', [0x262c3a, 0x808890, 0x5a6470], '黒い体に青く見えるラメ。背びれの無い系統（マルコ）', '静楽庵 @jyourakuan', `${AWARD}2021 グランプリ。${RANK}`, 'ラメの密度'),
  b('mdMariageLong', 'マリアージュロングフィン', 'n', [0x9ab4be, 0xe0e0da, 0xb4ccd8], '条が枝分かれした白いフサヒレと体外光', '垂水 @tarumi_m', `${AWARD}2021 第2位（マリアージュ）`, 'ひれの長さ'),
  b('mdRyushoHoshi', '竜章鳳姿', 'h', [0xd8602a, 0xe4ac88, 0xd85a28], '透明鱗ブラックリムのヒカリ体型で松井ヒレ長', '星田めだか @hoshida_medaka', `${AWARD}2022 グランプリ。${RANK}`, 'ひれの長さ'),
  b('mdReiwaKuroLame', '令和黒ラメ幹之 サファイア系', 'n', [0x303440, 0x8c8c90, 0xd0602c], '黒い体に青ラメ、ひれに朱赤の差し色', '静楽庵 @jyourakuan', `${AWARD}2022 金賞`, 'ひれの赤の濃さ'),
  b('mdShukogiku', '朱光菊', 'n', [0xe2ded6, 0xe2e0da, 0xe0d4c8], '三色に体外光、ロングフィン', '菊間めだか @kikumamedaka', `${AWARD}2022 第3位`, '斑の位置（個体ごとに違う）'),
  b('mdGoshikiR', '五式 typeR', 'n', [0x50281c, 0x8a5a40, 0xd4501e], 'ブラックリムの黒い体に、赤い頭とひれ', 'しいらメダカ @cramedaka', `${AWARD}2023 グランプリ（五式）。日本メダカ協会 第16回秋季 普通種4席`),
  b('mdSakaide', '坂出三色ラメ', 'n', [0xe2ded6, 0xe2e0da, 0xe0d6cc], '三色の体にラメ', '（主催）@medakaaward。作出者のアカウントは未確認', `${AWARD}2024 グランプリ`, '斑の位置、ラメの密度'),
  b('mdRedcliff', 'レッドクリフ', 'n', [0xdc6838, 0xe2d8d0, 0xdc7a4c], '朱赤〜紅白に体外光、フサフサのキッシングワイドフィン', '垂水 @tarumi_m', `${AWARD}2022 ノミネート。${RANK}`, 'ひれの広がり、白い部分の位置'),
  b('mdUlysses', 'ユリシス', 'n', [0x34363c, 0xc0b4a4, 0xb0a48c], 'ピンクの頭、黒地に黄の斑と青ラメ', '（発表）舞めだか @mai.medaka33。作出はメダカファーム泉', `${AWARD}2022 ノミネート。${RANK}`, '黄の斑の位置'),
  b('mdSaboten', 'サボテン', 'n', [0x2e5c46, 0x9cae98, 0x6c9480], '深緑の体に、深緑の体外光とラメ', 'メダカ屋サバンナ @medakayasavanna', `${AWARD}2022 ノミネート`, '腹とひれの色'),
  b('mdNeptune', 'ネプチューン', 'n', [0x34568c, 0xa0b4c0, 0x7c98b0], '鼻先まで全身が青ラメ。頭の青みが特に強い', 'メダカ屋サバンナ @medakayasavanna', RANK, '腹とひれの色'),
  b('mdBobu', '墨武', 's', [0x2a3644, 0x7c8890, 0x4c5c6c], '青黒い体に体外光。やや短い体', 'チャチャめだか（アカウントは未確認）。（掲載）@yuino.medaka', `${AWARD}2022 ノミネート`, '体の短さの度合い'),
  b('mdYozakura', '夜桜', 'n', [0x383c4a, 0xb4acac, 0x9c98a0], 'ピンクの頭、青黒い体に多色のラメ', '垂水 @tarumi_m', RANK, 'ラメの密度'),
  b('mdMebina', '女雛', 'n', [0x64301c, 0xb48c70, 0xa06040], '柿色の頭とブラックリムの赤黒い体。光り物は無い', '垂水 @tarumi_m', '品種図鑑に掲載（2016年）。煌の親', '柿色の斑の位置'),
  b('mdKirameki', '煌', 'n', [0x5c3020, 0xb48c70, 0xa06844], '女雛に青い体外光', '垂水 @tarumi_m', '品種図鑑に掲載（2017年。夜桜 × 女雛）', '柿色の斑の位置'),
  b('mdOuka', '王華', 'n', [0xe2ded6, 0xe2e0da, 0xe0dcd6], '紅白の体に、背の幅いっぱいの青いラメ', '上州めだか @joumedaka（X）', '作出元は X のフォロワー約1.1万。品種図鑑に掲載', '斑の位置'),
  b('mdUnshuSanshoku', '雲州三色', 'n', [0xe2e0da, 0xe2e2de, 0xe0dcd4], '不透明な白地に、くっきりした朱赤と墨', '雲州めだか（アカウントは未確認）', 'BE-PAL の連載「今週のメダカ」第1回で紹介（2016年作出）', '斑の位置'),
  b('mdBlackDiamond', 'ブラックダイヤ', 'n', [0x1f1f23, 0x2c2c30, 0x26262a], 'オロチの漆黒にラメ', '（作出者のアカウントは未確認）', RANK, 'ラメの色の割合'),
  b('mdBeniazami', '紅薊', 'n', [0xc4501e, 0xdca888, 0xd06434], '朱赤の頭と、体じゅうのブラックリム', '（掲載）筑波めだか @tsukuba_medaka', '品種図鑑に掲載（2017年作出）', '体の赤の濃さ'),
  b('mdMidnightFrill', 'ミッドナイトフリル', 'n', [0x202025, 0x303036, 0x2a2d36], '漆黒の体と、フリルのように波打つひれ', '垂水 @tarumi_m', '品種図鑑に掲載（2023年）', 'ひれの長さ（波打ちは縁の形だけで表した）'),
  b('mdRyunohitomi', '龍の瞳', 'n', [0xe2d2ca, 0xe2dcd6, 0xdcdcda], 'アルビノの幹之。赤い瞳、青白い体外光、松井ヒレ長', 'メダカ屋 猫飯 @medaka.nekomanma', '品種図鑑に掲載（2018年作出）', 'ひれの長さ'),
  b('mdRyurin', '龍鱗（カガミ鱗）', 'n', [0xb4842c, 0xe0cca0, 0xc89448], '過背金龍のうろこを目指した、全身の大きなカガミ鱗', '無限めだか @mugenmedaka', RANK, '体色（金色とした）、うろこの大きさ'),
  b('mdKinkaku', '金閣', 'n', [0xd8a034, 0xe2d0a8, 0xd4a858], '金色の体に黒い斑、ヒレ長、青い目（アースアイ）', 'A-sめだか @asmedaka8', RANK, '黒い斑の位置'),
  b('mdKuroyume', '黒夢', 'n', [0x26262a, 0x5a5048, 0xd4a83c], 'ブラック透明鱗のパンダ目。黄色いひれ', '（アカウントは未確認）', '日本メダカ協会 第16回秋季：普通種5席（青い目の型は総合1位）', '目の大きさ（スモールアイとする図鑑もある）'),
];

/** 確認用の画面・道具だけが呼ぶ。ゲームから呼ばれない限り、体のデータは登録されない */
export const registerMedaka = () => Object.assign(ANATOMY, PHOTO_ANATOMY_95, PHOTO_ANATOMY_96, PHOTO_ANATOMY_97);
