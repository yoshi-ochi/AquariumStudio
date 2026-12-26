/**
 * 採取地の表（src/expedition/catchTable.js）を作るときの決まり。tools/catch-plan.mjs が使う。
 *   placesOf(s)  … 種のデータの at のほかに、分布すると見なす採取地（2026-12-24 に足した採取地へ分けるため）
 *   methodsOf(s) … 種のデータの methods のほかに、その体つき・暮らし方の魚を実際に獲る漁法
 * s = { id, name, form, at: [採取地 id], m: [漁法 id], slug }
 */
import { GBIF_AT } from './catch-records.mjs';

const names = (s) => new Set(s.trim().split(/\s+/));

// 瀬戸内海にもいる、内湾・干潟・岩礁の種
const SETO = names(`スズキ クロダイ マダイ カサゴ クロメバル アカメバル シロメバル コノシロ クサフグ ヒガンフグ シャコ ガザミ イイダコ クルマエビ ギンポ イシガニ アカエイ コウイカ ハオコゼ ウミタナゴ
  カブトガニ マダコ マナマコ サワラ カタクチイワシ ヒラメ マコガレイ オニオコゼ タツノオトシゴ キュウセン コブダイ メジナ ウマヅラハギ カワハギ アミメハギ ボラ マハゼ サヨリ アカクラゲ ミズクラゲ キジハタ ホウボウ
  ナベカ イソギンポ アイナメ クジメ トラフグ ショウサイフグ ミミイカ ダイナンギンポ ニジギンポ ゴンズイ ネンブツダイ ヒメジ ホシササノハベラ アオリイカ チダイ ヒラメ`);
// 紀伊半島の南端には少ない、北の海・大きな内湾・干潟の種
const NOT_KUSHIMOTO = names('カブトガニ コノシロ シャコ ギンポ ダイナンギンポ クロメバル マコガレイ クジメ ダンゴウオ マハゼ トビハゼ ヘイケガニ シロメバル ヌタウナギ ウリクラゲ カブトクラゲ エビスザメ');
// 八丈島のまわりで見られる、外洋と黒潮の種
const HACHIJO = names(`カツオ キハダ メバチ ビンナガ シイラ カンパチ ヒレナガカンパチ ヒラマサ ツムブリ スマ ヒラソウダ ゴマサバ マアジ トビウオ ブリ バショウカジキ クロカジキ マカジキ メカジキ アカシュモクザメ
  シロシュモクザメ ハンマーヘッド ヨシキリザメ アオザメ マオナガ ヨゴレ メジロザメ マンボウ ヤリマンボウ ウシマンボウ アオウミガメ アカウミガメ タイマイ カツオノエボシ ギンカクラゲ クロマグロ ハマフエフキ ナンヨウキンメ キンメダイ
  テングハギ イセエビ メジナ クロメジナ イシガキダイ イシダイ ブダイ ニザダイ キンチャクダイ シラコダイ コバンザメ イソマグロ オニイトマキエイ ブルージェリー オキクラゲ アサヒガニ ダルマザメ アカマンボウ イケカツオ スギ タカベ`);
// 南アフリカの沖で見られる、世界の海を回る種
const SAFRICA = names('ホホジロザメ ヨシキリザメ アオザメ ビンナガ キハダ メバチ メカジキ マンボウ シロワニ カツオ クロカジキ シイラ マオナガ エビスザメ アカシュモクザメ シロシュモクザメ ヨゴレ アオウミガメ アカウミガメ オサガメ アオミノウミウシ');
// メキシコ北東部の川（リオ・グランデ川からパヌコ川）にもすむ、北アメリカの淡水魚
const MEXICO = names('アリゲーターガー チャネルキャットフィッシュ オオクチバス ブルーギル');
// ウミウシの、種のデータの at のほかに記録がある採取地（2026-12-25 に調べた）。瀬戸内海は大阪湾の観察記録（大阪市立自然史博物館研究報告 78: 69-81, 2024）と GBIF の記録50件以上、
// 三陸・男鹿・小笠原は GBIF 3件以上、オーストラリア東岸（ニューサウスウェールズ州）は50件以上、南アフリカ（ケープ）は10件以上
const SLUG_AT = {
  seto: names(`アオウミウシ シロウミウシ ヤマトウミウシ アメフラシ クロヘリアメフラシ タツナミガイ ウミフクロウ ヒカリウミウシ フジタウミウシ アカエラミノウミウシ ヒラミルミドリガイ
    クロミドリガイ ミドリアマモウミウシ アリモウミウシ ハクセンミノウミウシ フタスジミノウミウシ キヌハダモドキ マツカサウミウシ チゴミノウミウシ エダウミウシ リュウモンイロウミウシ
    コモンウミウシ キイロイボウミウシ ミヤコウミウシ クロシタナシウミウシ マダラウミウシ オトメウミウシ ネコジタウミウシ ユビワミノウミウシ ダイダイウミウシ`),
  sanriku: names(`シロウミウシ アオウミウシ シラユキウミウシ クロシタナシウミウシ アメフラシ カンザシウミウシ ヒカリウミウシ ガーベラミノウミウシ フタスジミノウミウシ`),
  oga: names(`シロウミウシ アメフラシ`),
  ocean: names(`ホシゾラウミウシ エラフリイロウミウシ パイナップルウミウシ シモフリカメサンウミウシ タテヒダイボウミウシ フリエリイボウミウシ ミドリリュウグウウミウシ キイボキヌハダウミウシ
    クロフチウミコチョウ`),
  eastaus: names(`キイロウミウシ キカモヨウウミウシ ミヤコウミウシ マダラウミウシ ホンクロシタナシウミウシ カメノコフシエラガイ ジャンボアメフラシ タツナミガイ ミズタマウミウシ ヒカリウミウシ
    ツルガチゴミノウミウシ カラスキセワタ ニシキツバメガイ ハクセンミノウミウシ`),
  southafrica: names(`アオミノウミウシ タツナミガイ ジャノメアメフラシ ミズタマウミウシ ネコジタウミウシ ミスガイ カラスキセワタ ダイダイウミウシ`),
};
// 冷たい海のウミウシ（黒潮の島には分けない）
const COLD = new Set(['sanriku', 'okhotsk', 'oga', 'monterey']);

export function placesOf(s) {
  const at = new Set(s.at);
  const out = [];
  const add = (id, ok) => ok && !at.has(id) && out.push(id);
  const iso = at.has('iso');
  const reef = at.has('reef');
  const cold = s.at.some((id) => COLD.has(id));
  const south = at.has('palau') || at.has('gbr');
  add('seto', SETO.has(s.name));
  add('hachijo', HACHIJO.has(s.name) || (iso && reef) || (s.slug && iso && !cold));
  add('kushimoto', (iso && (!cold || SETO.has(s.name)) && !NOT_KUSHIMOTO.has(s.name)) || (reef && at.has('oki')));
  add('yaeyama', reef && !/ゴエモン/.test(s.name));
  add('yakushima', iso && reef);
  add('philippines', reef && south);
  add('bali', reef && south);
  add('sulawesi', (reef && south) || (at.has('palau') && at.has('gbr')));
  add('southafrica', SAFRICA.has(s.name));
  add('mexcave', MEXICO.has(s.name));
  for (const [id, list] of Object.entries(GBIF_AT)) add(id, list.has(s.name));
  if (s.slug) for (const [id, list] of Object.entries(SLUG_AT)) add(id, list.has(s.name));
  return out;
}

// 名前の終わりで見分ける、まとまりごとの漁法
const BY_NAME = [
  [/(ベラ|キュウセン|ブダイ|イラ|タキベラ|シープヘッド|グローパー)$/, ['pots', 'pole', 'oikomi']],
  [/(モンガラ|モンガラカワハギ|トリガーフィッシュ|ハギ)$/, ['pots', 'oikomi']],
  [/(ハタ|ハナゴイ|ハナダイ|スジアラ|クエ|グルーパー|タマカイ)$/, ['pole', 'pots']],
  [/(フエダイ|フエフキ|ノコギリダイ|グラント|イサキ|コロダイ|コショウダイ|タカサゴ|ウメイロモドキ|ヒメジ|オジサン)$/, ['pole', 'oikomi', 'pots']],
  [/(チョウチョウウオ|チョウハン|タテダイ|ヤッコ|キンチャクダイ|ツバメウオ|アカククリ|エンゼルフィッシュ|バタフライフィッシュ|ビューティー|シラコダイ|ゲンロクダイ|フエヤッコダイ)$/, ['oikomi', 'pots']],
  [/(スズメダイ|オヤビッチャ|アイゴ|ニジハギ|ブルータン|ツノダシ|ガリバルディ)$/, ['oikomi', 'pots']],
  [/(フグ|ハコフグ|ウミスズメ|キタマクラ)$/, ['pots', 'pole']],
  [/(ウツボ|モレイ|ウルフイール|ギンポ)$/, ['pots']],
  [/(ザメ|シャーク|サカタザメ|カグラザメ|シロワニ)$/, ['longline', 'gill']],
  [/(エイ|レイ|トビエイ)$/, ['gill', 'longline']],
  [/(イカ|コブシメ)$/, ['squid']],
  [/(タコ|オクトパス)$/, ['takotsubo', 'pots']],
  [/(エビ|カニ|ヤドカリ|シャコ|ガニ|ガザミ)$/, ['pots']],
  [/(ヒトデ|ナマコ|ウニ|ガンガゼ|カシパン|タコノマクラ)$/, ['trawl', 'pots']],
  [/(ガイ|サザエ|アワビ|ホシダカラ|ウミウサギ)$/, ['pots']],
  [/(メバル|カサゴ|オコゼ|ミノ|アジ|カマス|サバ|タイ|ダイ|メジナ|カンパチ|ヒラマサ|マグロ|カツオ|ボラ|スズキ)$/, ['pole', 'gill']],
];
const BY_FORM = {
  jelly: ['setnet', 'boatseine'], turtle: ['setnet', 'gill'], seahorse: ['beachseine', 'boatseine'], garden: [], lump: ['pots', 'trawl'],
};
// 岩や砂に付いたまま・とても小さい・毒が強いなどで、手で採るほかない種
const HAND = names(`サカサクラゲ ハナガサクラゲ ベニクラゲ ハブクラゲ イソギンチャクエビ ニシキテッポウエビ フリソデエビ ピグミーシーホース キンチャクガニ アンボイナ ヒメジャコ ショウジョウガイ ウコンハネガイ ミミックオクトパス ヒョウモンダコ
  マタマタ ウミイグアナ シオマネキ イバラカンザシ`);

export function methodsOf(s, water = 'sea') {
  const m = new Set(s.m);
  if (s.slug || HAND.has(s.name)) return [];
  const out = [];
  if (water !== 'sea') {
    // 川と湖：川用の漁の再現がある漁法だけ（fishingData.js の RIVER_METHODS）
    if (s.form !== 'turtle' && s.form !== 'crab' && s.form !== 'lobster') out.push('gill', 'setnet');
    if (/(ナマズ|コリドラス|プレコ|ギギ|カジカ|ヨシノボリ|キャットフィッシュ)/.test(s.name)) out.push('pots', 'longline');
  } else {
    const hit = BY_NAME.find(([re]) => re.test(s.name));
    out.push(...(BY_FORM[s.form] ?? hit?.[1] ?? []));
    if (m.has('setnet') && !['jelly', 'turtle'].includes(s.form)) out.push('gill');
  }
  return [...new Set(out)].filter((k) => !m.has(k));
}
