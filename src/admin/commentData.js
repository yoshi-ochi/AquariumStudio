/** コメントの依頼タブの分類と、言葉からの推定（adminComments.js） */
export const KINDS = { species: '生き物の追加', bug: '不具合', idea: '要望', none: '依頼ではない' };
/** 処理状況：[表示名, ラベルの色（admin.css の .ad-mst）] */
export const STATES = { open: ['未対応', 'req'], doing: ['対応中', 'work'], done: ['対応済み', 'done'], declined: ['見送り', 'hold'] };

const BUG = /バグ|不具合|動かな|動きませ|落ち(る|ます|て)|固ま(る|り|っ)|フリーズ|エラー|開けな|表示され(ない|ませ)|消え(た|て|ちゃ|まし)|直して|\bbugs?\b|crash/i;
const ASK = /追加|ほしい|欲しい|希望|リクエスト|要望|入れて|出して|お願い|実装|作って|増やして|見たい|飼いたい|登場|待って(る|い?ます)|please|\badd\b|request|\bwish\b/i;
// いまある生き物や機能を良くしてほしい、という文（生き物の名前が入っていても追加の希望ではない）
const IMPROVE = /改善|違和感|修正|調整して/;
// 名前だけを書いたコメント（「アロワナ」「マンボウ、ラブカ」）。感想のカタカナは除く
const NAME_ONLY = /^[ァ-ヴー\s、。,・!！?？〜~]{3,40}$/;
const PRAISE = /スゴ|スバラシ|カワイ|カッコ|ステキ|キレイ|サイコー|ヤバ|オモシロ|ナイス|ファイト|ワクワク/;
// 生き物の名前のように見える言葉：カタカナ3文字以上（ゲームやアプリの言葉を除く）か、生き物を指す漢字など
const GAME_WORD = /アップデート|アンドロイド|ダウンロード|インストール|リクエスト|ログイン|リリース|イベント|アプリ|ゲーム|スマホ|パソコン|コイン|ダイヤ|ガチャ|モード|コメント|フレンド|ランキング|レイアウト|トンネル|アクアリウム|アクスタ|バージョン|スイッチ|ボタン|タンク|サイズ/g;
const CREATURE = /[ァ-ヴー]{3,}|魚|鮫|鯨|海老|蟹|亀|貝|生き物|生物|サメ|エイ|カメ|カニ|エビ|イカ|タコ|\b(fish|shark|ray|whale|turtle|crab|shrimp|jellyfish|seal|penguin)s?\b/i;

/** 未確認のコメントの種類の推定。外れたら管理者が直す（直すまで保存しない） */
export function guessKind(body) {
  if (BUG.test(body)) return 'bug';
  const creature = CREATURE.test(body.replace(GAME_WORD, ''));
  if (IMPROVE.test(body)) return 'idea';
  if (NAME_ONLY.test(body.trim()) && creature && !PRAISE.test(body)) return 'species';
  if (!ASK.test(body)) return 'none';
  return creature ? 'species' : 'idea';
}
/** 表示に使う種類：管理者が決めたもの、なければ推定 */
export const kindOf = (r) => r.kind ?? guessKind(r.body);

/** 絞り込み：状況ごと（依頼だけ）・依頼ではない・すべて */
export const FILTERS = [...Object.entries(STATES).map(([id, [t]]) => [id, t]), ['none', KINDS.none], ['all', 'すべて']];
export const inFilter = (r, f) => f === 'all' || (f === 'none' ? kindOf(r) === 'none' : kindOf(r) !== 'none' && r.status === f);
