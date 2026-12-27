import { t } from '../i18n/i18n.js';
import { PELAGIC } from './behaviorPelagic.js';
import { BIRD_LIFE } from './birdLife.js';
import { LAND_BEH } from './herpDataLand.js';
import { REEF } from './behaviorReef.js';
import { BATCH_BEH } from './batches/life.js';
/**
 * 魚種ごとの行動（泳ぐ速さ・緩急・居場所・特殊な行動）。lifeMotion.js が水槽内の動きに使う。
 *
 * cruise は巡航速度（体長/秒）。水槽で縮めた体長に掛けるので、見た目の速さの比が保たれる。
 *   マグロ類：カツオの巡航は約1.4〜2 体長/秒、大型のクロマグロは0.7〜1.8 体長/秒（尾びれ1回/秒未満が大半）
 *   バショウカジキ：捕食時の突進は約7 m/秒・最大でも10 m/秒程度（体長の約5〜6倍/秒）。ふだんはゆっくり
 *   ジンベエザメ：1日15〜47 km の移動（平均0.2〜0.5 m/秒）。体長比ではきわめて遅い
 *   ニシオンデンザメ：平均約0.3 m/秒。魚類でもっとも遅い部類
 *   タツノオトシゴ：背びれを高速で振るが、魚類で最も遅い（小型種で1時間に1.5 m）。尾で海藻に巻き付いて流されないようにする
 * kick は「バースト＆コースト（ひと蹴りして惰性で滑る）」の強さ（0〜1）。マダラ・メジナなど多くの魚が低速でこの泳ぎ方をし、
 *   1回の蹴りと滑走は0.2〜0.4秒の範囲に収め、速さは蹴りと滑走の比で調整する（Li ら 2021）。
 * burst は突進時の速さの倍率、every は突進の平均間隔（秒）。
 *
 * mode（動き方）
 *   cruise  外洋性：水槽を大きく周回し続ける（止まると呼吸できないラム換水の魚を含む）
 *   wander  目標地点へ泳いでは止まる（サンゴ礁・沿岸の魚）。home は縄張り・隠れ家からの行動範囲の広さ
 *   rest    底で待ち伏せ・休む。ときどき場所を変える（カサゴ・ヒラメ・ネコザメ・エイ）。bury は砂に潜る深さ
 *   crevice 岩のすき間から頭だけ出す（ウツボ・タコ・イセエビ・オオカミウオ）。ときどき出て歩き回り、戻る
 *   burrow  砂の巣穴から体を出し、驚くと一斉に引っ込む（チンアナゴ・ヤシャハゼ）。fixed は引っ込まず、底に立ったまま動かない（ハオリムシの棲管）
 *   cling   尾で海藻・サンゴに巻き付いて揺れ、ときどき立ち泳ぎで別の場所へ移る（タツノオトシゴ）
 *   pulse   傘の拍動で浮き沈みしながら漂う（クラゲ・クリオネ・メンダコ）
 *   float   海面に浮かんで漂う。浮くクラゲがいれば、くっついて流される（アオミノウミウシ。lifeFloat.js）
 *   vertical 頭を上（または下）に向けて静止する（リュウグウノツカイ・タチウオ・ヘラヤガラ）
 *   walk    海底を歩いては止まる（カニは横歩き）
 *   diver   翼で泳ぎ、水面で休み、陸へ跳び上がって歩く（ペンギン。lifeDiver.js）
 *   seal    泳ぎ・息つぎ・立って浮いて眠る・水底で休む・岩の上で寝そべる（アザラシ。lifeSeal.js）
 *   raft    仰向けで浮き、底へ潜って餌をとり、水面で食べる（ラッコ。lifeRaft.js）
 *   wade    浅い水に立って歩く。足が着かない深さでは体を水面に保つ（フラミンゴ・ハシビロコウ。lifeWade.js）
 *           この4つの時間・割合・歩く速さと出典は semiData.js
 *   host    宿主（イソギンチャク代わりの柔らかいサンゴ）の上で定位し、飛び出しては戻る（クマノミ）。range は宿主から離れる
 *           最大距離（体長の倍数）、nestle は触手に潜り込む割合
 *   station 流れに頭を向けて定位し、流れてくる餌へ飛び出して戻る（渓流魚。lifeStation.js・数値の出典は stationData.js）。
 *           flow は定位点の流れの速さ（体長/秒）、reach は飛び出す距離（体長の倍数）、feed は飛び出す平均間隔（秒）、
 *           terr はなわばりの間隔（体長の倍数。混んだ水槽では詰める）、graze は石の藻を食む（アユ）、shoal は群れで定位する
 * sand    砂の面に足を着ける（体が小さく、底から3cm 上の y0 では浮いて見える種。walk・rest・burrow・crevice）
 * apart   burrow の群れの間隔（体長の倍数。既定 0.3。土台の幅が広い種だけ広げる）
 * layer は泳ぐ高さの範囲（水底0〜水面1）。events は周回中に起こす特別な行動
 * trail   長い触手の先が底に着かない高さを保つ（pulse。アカクラゲなど）
 * afloat  浮き袋を水面から出して浮く（pulse・float。カツオノエボシ・ギンカクラゲ・アオミノウミウシ）。値は体長に対する、体の原点から水面までの高さ
 * school の群れは、群れの中の位置を分離・整列・結合で変え続け、ときどき分かれて合流する（lifeFlock.js・flockData.js）
 * 生き物どうし（lifeSocial.js）
 *   hunt    狩りの平均間隔（秒）。自分の2.5分の1以下の別の種の群れへ突っ込む（0 は狩らない）
 *   escape  捕食者から逃げる速さ（体長/秒）。小魚の逃避の初速は体長の10倍/秒を超える（標準8）
 *   pair    つがいで並んで泳ぐ。gap は並ぶ間隔（体長の倍数）
 *   leapH   跳躍の高さ（体長の倍数）
 *   breathe 水面へ呼吸に上がる（イルカ・ウミガメ・ピラルク・デンキウナギ）
 *   bask    水面で横倒しになって日光浴（マンボウ）
 *   loop    後方宙返りで採餌（マンタ）
 *   stand   水面近くで立ち上がって吸い込み採餌（ジンベエザメ）
 *   spin    水面で体をきりもみ回転（ハシナガイルカ）
 *   sleep   海底に降りて休む（ウミガメ）
 *   peck    底をつつく（カワハギ・ブダイ・チョウチョウウオ）
 *   leap    水面から跳び出す（イルカ・マンタ・シイラ・マグロ・サケ・アロワナ）。群れの魚も1匹ずつ跳ぶ
 *   glide   水面から飛び出して滑空する（トビウオ）。捕食者に追われたときも飛ぶ
 */
const B = (mode, cruise, o = {}) => ({ mode, cruise, kick: 0, burst: 1, every: 0, layer: [0.25, 0.75], home: 1, ...o });

/** 体形ごとの標準の行動 */
const FORM_BEH = {
  perch: B('wander', 0.8, { kick: 0.5, burst: 2.5, every: 40 }),
  grouper: B('rest', 0.4, { burst: 3, every: 90, rest: [15, 45] }),
  cod: B('wander', 0.5, { kick: 0.7, layer: [0.05, 0.4] }),
  lump: B('rest', 0.3, { rest: [30, 90] }),
  clown: B('wander', 1.0, { home: 0.25, layer: [0.1, 0.5], pause: 0.5 }),
  tang: B('wander', 1.0, { burst: 2, every: 50 }),
  disc: B('wander', 0.7, { pause: 0.4, events: ['peck'] }),
  moorish: B('wander', 0.6, { pause: 0.4 }),
  bat: B('wander', 0.5, { pause: 0.2 }),
  hump: B('wander', 0.6, { events: ['peck'] }),
  box: B('wander', 0.5, { pause: 0.5 }),
  barreleye: B('wander', 0.15, { pause: 0.8 }),
  tuna: B('cruise', 1.5, { burst: 2.5, every: 30, school: true }),
  needle: B('cruise', 1.5, { burst: 3, every: 25, school: true, layer: [0.6, 0.95] }),
  dolphin: B('cruise', 1.5, { burst: 4, every: 30, layer: [0.6, 0.95] }),
  lancet: B('cruise', 0.4, { layer: [0.3, 0.7] }),
  eel: B('crevice', 0.5),
  ribbon: B('vertical', 0.15),
  mola: B('cruise', 0.4, { layer: [0.5, 0.9], events: ['bask'] }),
  shark: B('cruise', 0.6, { burst: 2.5, every: 60, layer: [0.2, 0.7] }),
  hammer: B('cruise', 0.7, { burst: 2.5, every: 60, layer: [0.3, 0.8], hunt: 120 }),
  coelacanth: B('wander', 0.15, { pause: 0.6, layer: [0.1, 0.5], events: ['headstand'] }),
  jelly: B('pulse', 0.05, { layer: [0.3, 0.9] }),
  dumbo: B('pulse', 0.1, { layer: [0, 0.3], sit: true }),
  clione: B('pulse', 0.15, { layer: [0.5, 0.95] }),
  crab: B('walk', 0.2, { side: true }),
  lobster: B('crevice', 0.3, { walk: true }),
  octopus: B('crevice', 0.3, { walk: true }),
  flat: B('rest', 0.5, { bury: 0.4, rest: [20, 60] }),
  seahorse: B('cling', 0.15),
  garden: B('burrow', 0),
  tubeworm: B('burrow', 0, { fixed: true }), // ハオリムシ：棲管の束が底に立ったまま動かない
  tunicate: B('burrow', 0, { fixed: true }), // ホヤ：柄で岩に付いたまま動かない
  sponge: B('burrow', 0, { fixed: true }), // 海綿：底に立ったまま動かない
  coral: B('burrow', 0, { fixed: true, sand: true }), // サンゴ・ヤギ・イソギンチャク：底に付いたまま動かない
  pyrosome: B('pulse', 0.05, { layer: [0.3, 0.9] }), // ヒカリボヤ：筒の形の群体で漂う
  starfish: B('walk', 0.01, { sand: true }), // ヒトデ：管足でごくゆっくりはう
  urchin: B('walk', 0.02, { sand: true }), // ウニ
  seacucumber: B('walk', 0.01, { sand: true }), // ナマコ
  crinoid: B('burrow', 0, { fixed: true }), // ウミユリ・ウミシダ：底に立って腕を広げる
  brittlestar: B('walk', 0.05, { sand: true }), // クモヒトデ：腕をくねらせてはう
  seapen: B('burrow', 0, { fixed: true }), // ウミサボテン：砂に立ったまま動かない
  shell: B('walk', 0.02, { sand: true }), // 殻を背負ってはう巻貝
  ray: B('rest', 0.5, { bury: 0.3, rest: [20, 60] }),
  squid: B('wander', 0.8, { burst: 4, every: 35, back: true, school: true }),
  cuttle: B('wander', 0.3, { pause: 0.5, layer: [0.05, 0.4], back: true }),
  horseshoe: B('walk', 0.15, { bury: 0.3 }),
  leafslug: B('walk', 0.08), // ウミウシ：海藻の上をゆっくり這う
  aeolid: B('walk', 0.1), // ミノウミウシ類
  doris: B('walk', 0.06), // ドーリス類
  polycera: B('walk', 0.08), // フジタウミウシ類
  batwing: B('walk', 0.08), // ウミコチョウ類
  tritonia: B('walk', 0.08), // ホクヨウウミウシ類
  bubble: B('walk', 0.1), // 殻を背負う種（ベニシボリなど）
  glaucus: B('float', 0.12, { layer: [0.9, 0.98], afloat: 0.075 }), // アオミノウミウシ：腹を水面に出して漂い、ギンカクラゲ・カツオノエボシにくっつく
  turtle: B('cruise', 0.3, { layer: [0.2, 0.8], events: ['breathe', 'sleep'] }),
  beast: B('herp', 0.25, { ground: 0 }), // 陸上動物：行動の選び方は herpDataLand.js
  whale: B('cruise', 1.0, { burst: 2.5, every: 40, layer: [0.3, 0.9], events: ['breathe'] }),
};

/** 体形だけでは決まらない種 */
export const ID_BEH = {
  ...Object.fromEntries(Object.entries(PELAGIC).map(([id, a]) => [id, B(...a)])), // 小魚の群れを追う魚（behaviorPelagic.js）
  ...Object.fromEntries(Object.entries(REEF).map(([id, a]) => [id, B(...a)])), // ダイビングで人気の種（behaviorReef.js）
  ...Object.fromEntries(Object.entries(BATCH_BEH).map(([id, a]) => [id, B(...a)])), // 第70〜106弾（batches/lifeNN.js）
  // マグロ・カジキ・外洋の高速遊泳魚（止まらずに泳ぎ続ける）
  kuromaguro: B('cruise', 1.0, { burst: 3.5, every: 25, school: true, layer: [0.3, 0.85], hunt: 50, events: ['leap'], leapH: 0.5 }), // 群れで小魚を追い、水面で跳ねる
  atlbluefin: B('cruise', 1.0, { burst: 3.5, every: 25, school: true, layer: [0.3, 0.85], hunt: 50, events: ['leap'], leapH: 0.5 }),
  katsuo: B('cruise', 1.9, { burst: 3, every: 20, school: true, layer: [0.4, 0.9], hunt: 40, events: ['leap'], leapH: 0.6 }), // ナブラ：イワシの群れを水面へ追い上げて跳ねる
  bashou: B('cruise', 0.8, { burst: 6, every: 30, layer: [0.5, 0.95], hunt: 30, events: ['leap'], leapH: 0.6 }), // 群れで交互にイワシの群れを襲う
  shiira: B('cruise', 1.5, { burst: 4, every: 25, layer: [0.6, 0.95], hunt: 40, events: ['leap'], leapH: 0.5 }), // トビウオを追って跳ねる
  buri: B('cruise', 1.3, { burst: 3, every: 30, school: true, hunt: 50 }),
  rouninaji: B('cruise', 1.2, { burst: 4, every: 30, layer: [0.3, 0.85], hunt: 35 }),
  gingame: B('cruise', 1.0, { burst: 2.5, every: 40, school: true, tight: true, hunt: 60 }),
  sake: B('cruise', 1.0, { burst: 2.5, every: 45, events: ['leap'], leapH: 0.6 }), // 海でも水面から跳ねる
  tobiuo: B('cruise', 1.6, { burst: 4, every: 20, school: true, layer: [0.82, 0.97], events: ['glide'], escape: 10 }), // 追われると水面から飛び出して滑空する
  akamanbou: B('cruise', 0.8, { layer: [0.3, 0.8] }),
  arowana: B('cruise', 0.5, { burst: 4, every: 60, layer: [0.8, 0.97], hunt: 60 }), // 水面のすぐ下をゆったり泳ぐ（水槽では跳ばせない）
  asianarowana: B('cruise', 0.5, { burst: 4, every: 60, layer: [0.7, 0.95], hunt: 60 }), // 水面近くをゆったり泳ぎ、水面の虫や小魚をねらう
  // 群れる小魚（一斉に向きを変え、驚くと散って加速する）
  maiwashi: B('cruise', 1.5, { burst: 3, every: 20, school: true, tight: true, escape: 10 }),
  maaji: B('cruise', 1.3, { burst: 3, every: 25, school: true }),
  nishin: B('cruise', 1.4, { burst: 3, every: 25, school: true }),
  sanma: B('cruise', 1.6, { burst: 3, every: 20, school: true, layer: [0.7, 0.97] }),
  // サメ・エイ
  jinbei: B('cruise', 0.12, { layer: [0.55, 0.9], events: ['stand'] }),
  greenland: B('cruise', 0.1, { layer: [0.05, 0.4] }),
  shirowani: B('cruise', 0.25, { layer: [0.3, 0.7], hover: true }), // 空気を飲んで浮力を調整し、中層でほぼ静止する
  rabuka: B('cruise', 0.3, { layer: [0.05, 0.4] }),
  nekozame: B('rest', 0.4, { rest: [40, 120] }), // 昼は岩陰で休み、胸びれで底を歩く
  komorizame: B('rest', 0.35, { rest: [40, 120] }), // 海底で休み、えらに水を送って呼吸する
  nemuribuka: B('rest', 0.5, { rest: [30, 90] }), // 昼は洞窟の底で休む
  nokogiri: B('rest', 0.4, { rest: [30, 90] }),
  leopardshark: B('cruise', 0.6, { layer: [0.03, 0.3] }),
  oomejirozame: B('cruise', 0.5, { burst: 3, every: 60, layer: [0.1, 0.6], hunt: 80 }),
  manta: B('cruise', 0.3, { layer: [0.5, 0.9], events: ['loop', 'leap'], leapH: 0.4 }), // まれに水面から跳び出す（ブリーチ）
  nanyoumanta: B('cruise', 0.3, { layer: [0.5, 0.9], events: ['loop', 'leap'], leapH: 0.4 }),
  madaraotobi: B('cruise', 0.5, { layer: [0.15, 0.6], events: ['leap'], leapH: 0.6 }),
  // サメ（小魚を襲う）
  tsumaguro: B('cruise', 0.6, { burst: 3, every: 60, layer: [0.2, 0.7], hunt: 80 }),
  galashark: B('cruise', 0.6, { burst: 2.5, every: 60, layer: [0.2, 0.7], hunt: 90 }),
  itachizame: B('cruise', 0.6, { burst: 2.5, every: 60, layer: [0.2, 0.7], hunt: 90 }),
  suzuki: B('wander', 0.8, { kick: 0.5, burst: 3, every: 40, hunt: 60 }), // 小魚の群れを追う
  // つがいで並んで泳ぐ（チョウチョウウオ類は一夫一妻で、つがいがそろって餌をつつく）
  akebono: B('wander', 0.7, { pause: 0.4, events: ['peck'], pair: true }),
  togecho: B('wander', 0.7, { pause: 0.4, events: ['peck'], pair: true }),
  fuuraicho: B('wander', 0.7, { pause: 0.4, events: ['peck'], pair: true }),
  fueyakko: B('wander', 0.7, { pause: 0.4, events: ['peck'], pair: true }),
  tsunodashi: B('wander', 0.6, { pause: 0.4, pair: true }),
  // 底の待ち伏せ
  kasago: B('rest', 0.4, { burst: 4, every: 80, rest: [30, 90], rock: true }),
  oniokoze: B('rest', 0.3, { bury: 0.2, rest: [40, 120] }),
  ankou: B('rest', 0.2, { rest: [60, 180] }),
  chochin: B('rest', 0.15, { rest: [60, 180], float: 0.3 }),
  ainame: B('rest', 0.5, { rest: [10, 40], rock: true }),
  kurosoi: B('rest', 0.5, { rest: [15, 45], rock: true }),
  tamakai: B('rest', 0.25, { rest: [30, 90], rock: true }),
  akahata: B('rest', 0.5, { rest: [15, 40], rock: true }),
  kijihata: B('rest', 0.5, { rest: [15, 40], rock: true }),
  hatahata: B('rest', 0.6, { bury: 0.7, rest: [30, 90] }), // 昼は砂に潜って目だけ出す
  redtail: B('rest', 0.4, { rest: [40, 120] }),
  houbou: B('walk', 0.3, { ground: 0.08 }), // 胸びれの軟条で海底を歩く
  fuusen: B('rest', 0.2, { rest: [60, 180], rock: true, top: true }), // 腹の吸盤で岩に吸い付く
  hirame: B('rest', 0.6, { bury: 0.4, rest: [20, 60], burst: 4, every: 90 }),
  // 岩穴・巣穴
  utsubo: B('crevice', 0.4),
  ookamiuo: B('crevice', 0.3),
  norogenge: B('rest', 0.2, { rest: [60, 180] }),
  hanahige: B('burrow', 0, { lean: 1.25, show: 0.45 }), // 砂礫の穴から上半身を出して口を開ける
  yashahaze: B('burrow', 0, { goby: true }), // テッポウエビと巣穴を共有し、入口で見張る
  denkiunagi: B('wander', 0.3, { layer: [0.05, 0.5], events: ['breathe'] }), // 空気呼吸のため定期的に水面へ
  // 海藻・サンゴのまわり
  tatsu: B('cling', 0.15),
  // 宿主の上で胸びれを漕いで定位し、ときどき上へ飛び出して戻る。触手に潜り込んで体をこすり付ける（lifeHost.js）
  kakure: B('host', 0.6, { burst: 3, range: 4, nestle: 0.35, layer: [0.1, 0.45] }),
  kumanomi: B('host', 0.6, { burst: 3, range: 5, nestle: 0.3, layer: [0.1, 0.45] }),
  deba: B('wander', 0.9, { home: 0.2, layer: [0.1, 0.4], school: true, coral: true }), // 驚くと枝サンゴに逃げ込む
  misuji: B('wander', 0.9, { home: 0.2, layer: [0.1, 0.4], coral: true }),
  rurisuzume: B('wander', 1.0, { home: 0.3, layer: [0.1, 0.5], coral: true }),
  garibaldi: B('wander', 0.8, { home: 0.3, layer: [0.05, 0.5], rock: true }), // 巣を守る縄張り意識が強い
  kingyohana: B('wander', 0.9, { home: 0.4, layer: [0.3, 0.7], school: true, coral: true }),
  hanagoi: B('wander', 0.9, { home: 0.4, layer: [0.3, 0.7], school: true, coral: true }),
  nishikiteguri: B('wander', 0.4, { home: 0.3, layer: [0.02, 0.15], pause: 0.6, coral: true }),
  nenbutsu: B('wander', 0.6, { home: 0.4, layer: [0.3, 0.7], school: true, rock: true, pause: 0.3 }),
  gonzui: B('wander', 0.6, { layer: [0.02, 0.2], school: true, tight: true }), // 幼魚は「ゴンズイ玉」に固まる
  hanamino: B('wander', 0.2, { pause: 0.7, layer: [0.1, 0.5], rock: true }), // ひれを広げてゆっくり漂う
  kawahagi: B('wander', 0.6, { pause: 0.5, events: ['peck'] }),
  umazura: B('wander', 0.7, { pause: 0.4, school: true }),
  budai: B('wander', 0.6, { events: ['peck'] }),
  kobudai: B('wander', 0.5, { events: ['peck'], rock: true }),
  kyusen: B('wander', 0.8, { layer: [0.05, 0.5], events: ['peck'] }),
  napoleon: B('wander', 0.5, { pause: 0.3 }),
  tsubame: B('wander', 0.4, { pause: 0.3, school: true }),
  nodoguro: B('wander', 0.4, { layer: [0.05, 0.4], pause: 0.4 }),
  piranha: B('wander', 0.6, { burst: 5, every: 40, school: true, pause: 0.4, hunt: 45 }),
  // 渓流魚：流れに頭を向けて定位する。イワナは底近く、ヤマメ・アマゴは中層で、餌へ飛び出す回数はヤマメの方がずっと多い
  iwana: B('station', 1.1, { burst: 4, flow: 0.6, reach: 2, feed: 35, terr: 5, layer: [0.03, 0.22] }),
  yamame: B('station', 1.3, { burst: 4.5, flow: 1.1, reach: 3, feed: 15, terr: 5, layer: [0.3, 0.65] }),
  amago: B('station', 1.3, { burst: 4.5, flow: 1.1, reach: 3, feed: 15, terr: 5, layer: [0.3, 0.65] }),
  // アユ：石の藻のなわばりを守り、入ってきた仲間に体当たりする。なわばりを持てない数は群れになる（群れアユ）
  ayu: B('station', 1.5, { burst: 4, flow: 1.5, reach: 1.6, feed: 7, terr: 4, graze: true, school: true, layer: [0.03, 0.25] }),
  kawamutsu: B('station', 1.0, { burst: 3.5, flow: 0.8, reach: 2.5, feed: 20, terr: 2.5, layer: [0.35, 0.75] }), // 流れの中で流下物を待ち、定位する個体どうしで争う
  oikawa: B('station', 1.2, { burst: 3.5, flow: 1.0, reach: 2, feed: 18, shoal: true, layer: [0.4, 0.8] }), // ゆるい群れで流れに向かう
  // 縦の姿勢
  ryugu: B('vertical', 0.1, { pitch: 1.45 }), // 頭を上にして長い背びれを波打たせ、立ち泳ぎで静止する
  tachiuo: B('vertical', 0.3, { pitch: 1.4, school: true }), // 頭を上にした「立ち泳ぎ」で漂う
  herayagara: B('vertical', 0.4, { pitch: -1.1 }), // 頭を下にしてヤギに紛れ、獲物に忍び寄る
  // 漂う・その他
  sakuraebi: B('wander', 0.4, { layer: [0.5, 0.95], school: true, pause: 0.2 }), // 昼は深く、夜は浅く上がる群れ
  shiroebi: B('wander', 0.4, { layer: [0.2, 0.7], school: true, pause: 0.2 }),
  hotaruika: B('wander', 0.6, { burst: 3, every: 40, back: true, school: true, layer: [0.3, 0.8] }),
  otohime: B('crevice', 0.2),
  iseebi: B('crevice', 0.25, { walk: true }),
  gosikiebi: B('crevice', 0.25, { walk: true, gait: 0.08 }),
  semiebi: B('crevice', 0.15, { walk: true, gait: 0.06 }),
  uchiwaebi: B('walk', 0.08, { side: false, gait: 0.04 }), // 砂地を歩く
  furisodeebi: B('walk', 0.05, { side: false, gait: 0.05 }), // 底をゆっくり歩く
  shiomaneki: B('walk', 0.2, { side: true, gait: 0.1, sand: true }), // 干潟を横歩きし、脚を交互に踏み出す
  kinchakugani: B('walk', 0.12, { side: true, gait: 0.08, sand: true }), // イソギンチャクを左右へ出したまま横歩き
  krill: B('cruise', 1.2, { burst: 4, every: 30, school: true, tight: true, layer: [0.3, 0.9], escape: 10 }), // 水より重く、腹肢を漕いで泳ぎ続ける。底は歩かない
  takaashi: B('walk', 0.05, { side: false, gait: 0.09 }), // 深海の巨大ガニ。長い脚を交互に踏み出してゆっくり歩く
  mitsukurizame: B('cruise', 0.3, { layer: [0.05, 0.4] }), // 底の近くをゆっくり泳ぐ（体が柔らかく、活発でない）
  taraba: B('walk', 0.06, { side: false, gait: 0.08 }), // カニと違い、前へも歩く。脚を交互に踏み出す
  ogusoku: B('walk', 0.15, { sand: true, gait: 0.05 }),
  kabutogani: B('walk', 0.15, { bury: 0.3 }),
  bandou: B('cruise', 1.2, { burst: 3, every: 30, layer: [0.3, 0.9], events: ['breathe', 'leap'], leapH: 1, pair: true, hunt: 60 }), // 2頭で並んで泳ぎ、そろって呼吸・跳躍する
  hashinagairuka: B('cruise', 1.2, { burst: 3, every: 25, layer: [0.4, 0.95], events: ['breathe', 'spin', 'leap'], leapH: 1, pair: true }),
  shiroiruka: B('cruise', 0.6, { layer: [0.3, 0.9], events: ['breathe'] }),
  jugon: B('cruise', 0.3, { layer: [0.1, 0.6], events: ['breathe'] }), // 海草の生える浅い底をゆっくり泳ぎ、数分おきに息つぎ（ふだんは時速3km前後）
  manatee: B('cruise', 0.4, { layer: [0.1, 0.8], events: ['breathe'] }), // 丸い尾をゆっくり上下に振り、底から水面近くまで使う。3〜5分おきに息つぎ（ふだんは時速5〜8km）
  gomafuazarashi: B('seal', 0.7, { burst: 2, every: 45, kick: 0.5, layer: [0.05, 0.9] }),
  baikalazarashi: B('seal', 0.7, { burst: 2, every: 45, kick: 0.5, layer: [0.05, 0.9] }),
  irowakeiruka: B('cruise', 1.4, { burst: 3, every: 25, layer: [0.3, 0.9], events: ['breathe', 'leap'], leapH: 0.8, pair: true }), // 小さく速いイルカ。よく跳ねる
  shinonome: B('cruise', 0.4, { layer: [0.05, 0.4] }), // 底に近い所をゆっくり泳ぐ
  leafysea: B('wander', 0.12, { home: 0.4, layer: [0.15, 0.6], pause: 0.7 }), // 尾を巻き付けず、海藻のように漂う
  ashika: B('cruise', 1.5, { burst: 3, every: 20, layer: [0.2, 0.95], events: ['breathe', 'leap'], leapH: 0.4, hunt: 45 }), // 速く泳ぐときは水面を跳ねながら進む（ポーポイジング）
  rakko: B('raft', 0.3, { layer: [0.9, 0.98] }), // 水面に仰向けで浮き、ときどき底へ潜って餌を探す
  arapaima: B('cruise', 0.25, { layer: [0.2, 0.7], events: ['breathe'] }), // 10〜20分ごとに水面で空気を吸う
  polkadot: B('rest', 0.4, { bury: 0.3, rest: [20, 60] }),
  katsuonoeboshi: B('pulse', 0.04, { layer: [0.86, 0.96], afloat: 0.36 }), // カツオノエボシ：浮き袋を水面から出し、風に流されてただよう（自分では泳がない）
  oumugai: B('wander', 0.15, { pause: 0.6, layer: [0.15, 0.6] }), // オウムガイ：殻を前にしてゆっくり漂う
  hanaika: B('walk', 0.12, { ground: 0 }), // ハナイカ：泳がずに腕で海底を歩く
  // 立ち姿の鳥（ペンギン・ハシビロコウ・フラミンゴ）：モデルの原点は足の裏。cruise は泳ぐ速さ（歩く速さは semiData.js）
  adelie: B('diver', 2.8, { ground: 0, burst: 1.6, every: 18 }),
  galapenguin: B('diver', 3, { ground: 0, burst: 1.6, every: 16 }),
  emperorpenguin: B('diver', 1.7, { ground: 0, burst: 1.4, every: 30 }),
  humboldt: B('diver', 2.6, { ground: 0, burst: 1.6, every: 18 }),
  shoebill: B('wade', 0.06, { ground: 0 }), // 何時間も動かずに立つ
  flamingo: B('wade', 0.3, { ground: 0 }),
  umiu: B('wade', 0.16, { ground: 0 }), // 海鳥（第55弾）：足の着く所は歩き、深い所は水面に浮いて漕ぐ
  umineko: B('wade', 0.34, { ground: 0 }),
  pelican: B('wade', 0.17, { ground: 0 }),
  albatross: B('wade', 0.18, { ground: 0 }),
  ...Object.fromEntries(Object.entries(BIRD_LIFE).map(([id, S]) => [id, B('wade', S.walk, { ground: 0 })])), // 第56弾の鳥（birdLife.js）
  ...Object.fromEntries(Object.entries(LAND_BEH).map(([id, v]) => [id, B('herp', v, { ground: 0 })])), // 陸上動物と水辺の哺乳類（herpDataLand.js）
  // 両生類・爬虫類の第2弾（モデルの原点は足の裏）
  // 両生類・爬虫類：行動の選び方は herpData.js（ここの数は歩く速さ）
  akahara: B('herp', 0.25, { ground: 0 }),
  saltwatercroc: B('herp', 0.1, { ground: 0 }),
  kezume: B('herp', 0.1, { ground: 0 }),
  ishigame: B('herp', 0.16, { ground: 0 }),
  seakrait: B('herp', 0.14, { ground: 0 }),
  kapibara: B('herp', 0.22, { ground: 0 }), // 水辺の哺乳類：行動の選び方は herpDataMammal.js（ここの数は歩く速さ）
  amerikabiibaa: B('herp', 0.18, { ground: 0 }),
  kamonohashi: B('herp', 0.2, { ground: 0 }),
  kotsumekawauso: B('herp', 0.4, { ground: 0 }),
  axolotl: B('herp', 0.13, { ground: 0 }),
  axolotl_albino: B('herp', 0.13, { ground: 0 }),
  axolotl_gold: B('herp', 0.13, { ground: 0 }),
  axolotl_black: B('herp', 0.13, { ground: 0 }),
  // 第40弾の両生類・爬虫類
  pleurodeles: B('walk', 0.1, { ground: 0 }), // 水底を歩く
  shiriken: B('herp', 0.25, { ground: 0 }),
  firesalamander: B('herp', 0.2, { ground: 0 }),
  bellhorn: B('walk', 0.03, { ground: 0, rest: [60, 200] }), // じっと待ち伏せて、まれに動く
  dartfrog: B('herp', 0.5, { ground: 0 }),
  yamori: B('herp', 0.45, { ground: 0 }),
  leopa: B('herp', 0.3, { ground: 0 }),
  futoago: B('herp', 0.3, { ground: 0 }),
  marineiguana: B('wander', 0.45, { layer: [0.03, 0.4], pause: 0.45, events: ['peck'] }), // 海底の海藻をかじりながら泳ぐ
  ginkakurage: B('pulse', 0.04, { layer: [0.88, 0.98], afloat: -0.01 }), // ギンカクラゲ：円盤を水面に出して浮く
  ...Object.fromEntries(['akakurage', 'seanettle', 'amakusakurage', 'echizenkurage'].map((id) => [id, B('pulse', 0.05, { layer: [0.3, 0.9], trail: true })])), // 触手・口腕の長いクラゲ
  sakasakurage: B('rest', 0.05, { rest: [60, 180], layer: [0, 0.1], ground: 0.17 }), // サカサクラゲ
  // 第28弾（体形ごとの標準と違う種だけ）
  houraieso: B('wander', 0.2, { pause: 0.6, layer: [0.3, 0.8], hunt: 90 }), // 中層に浮かんで待ち、発光器で獲物を誘う
  ojisan: B('wander', 0.6, { layer: [0.03, 0.25], pause: 0.4, events: ['peck'] }), // ひげで砂を探りながら底を進む
  archerfish: B('wander', 0.6, { layer: [0.75, 0.95], pause: 0.4 }), // 水面のすぐ下で上の虫を狙う
  alligatorgar: B('cruise', 0.3, { burst: 4, every: 90, layer: [0.5, 0.9], hunt: 90 }), // 水面近くをゆっくり泳ぎ、横なぐりに食いつく
  polypterus: B('wander', 0.3, { pause: 0.6, layer: [0.03, 0.3] }), // 底を這うように泳いでは止まる
  akanehanagoi: B('wander', 0.9, { home: 0.4, layer: [0.3, 0.8], school: true, coral: true }), // サンゴ礁の斜面に群れる
  torafuzame: B('rest', 0.5, { rest: [20, 60] }), // 昼は砂底で休み、夜に泳ぎ出す
  nishikifuuraiuo: B('vertical', 0.1, { pitch: -1.1 }), // 頭を下にしてウミシダやヤギのそばに浮かぶ
  kamisoriuo: B('vertical', 0.1, { pitch: -1.1 }), // 頭を下にして海草の切れ端のように揺れる
  weedysea: B('wander', 0.12, { home: 0.4, layer: [0.15, 0.6], pause: 0.7 }), // 尾を巻き付けず、海藻のように漂う
  africanmanatee: B('cruise', 0.4, { layer: [0.1, 0.8], events: ['breathe'] }), // 川や入り江の浅い所を、丸い尾をゆっくり上下に振って泳ぐ。数分おきに息つぎ
  amazonmanatee: B('cruise', 0.35, { layer: [0.3, 0.9], events: ['breathe'] }), // 浮き草を食べるので水面寄りにいることが多い。数分おきに息つぎ
  // 第31弾
  largemouth: B('wander', 0.5, { kick: 0.5, burst: 4, every: 60, layer: [0.1, 0.5], pause: 0.5, hunt: 60 }), // 物かげでじっと待ち、小魚へ突進して丸のみにする
  bluegill: B('wander', 0.6, { pause: 0.5, layer: [0.3, 0.8] }), // 胸びれで漕いで中層に浮かび、止まっては向きを変える
  // 第32弾
  kamuruchi: B('wander', 0.4, { burst: 4, every: 60, layer: [0.3, 0.9], pause: 0.5, hunt: 60, events: ['breathe'] }), // 水草のかげで浮いて待ち、ときどき水面で空気を吸う
  snakehead: B('wander', 0.5, { burst: 4, every: 45, layer: [0.3, 0.9], pause: 0.4, hunt: 45, events: ['breathe'] }), // 中層をゆっくり回り、小魚へ突進する。水面で空気を吸う
  // 第34弾（水族館スタンプの2種目）
  shachi: B('cruise', 0.45, { burst: 3, every: 40, layer: [0.3, 0.9], events: ['breathe', 'leap'], leapH: 0.5, pair: true, hunt: 60 }), // 体が大きいので体長比ではゆっくり。家族で並んで泳ぐ
  kamairuka: B('cruise', 1.4, { burst: 3, every: 20, layer: [0.3, 0.95], events: ['breathe', 'leap'], leapH: 1.2, pair: true, hunt: 60 }), // 高く跳ねる
  kobiregondou: B('cruise', 0.5, { burst: 2.5, every: 60, layer: [0.2, 0.9], events: ['breathe'], pair: true }), // ゆっくり泳ぎ、深く潜る。めったに跳ねない
  amazondolphin: B('cruise', 0.5, { burst: 3, every: 40, layer: [0.1, 0.85], events: ['breathe'], hunt: 60 }), // 浅い川や水没林を、底の近くまでゆっくり泳ぐ。めったに跳ねない
  wamonazarashi: B('seal', 0.7, { burst: 2, every: 45, kick: 0.5, layer: [0.05, 0.9] }),
  seiuchi: B('seal', 0.4, { burst: 1.6, every: 70, kick: 0.4, layer: [0.02, 0.8] }), // 底で貝を探し、水面に立って浮いて眠る
  todo: B('cruise', 0.9, { burst: 2.5, every: 30, layer: [0.15, 0.95], events: ['breathe', 'leap'], leapH: 0.25, hunt: 50 }), // アシカより重く、ゆっくり羽ばたく
  kingpenguin: B('diver', 2.1, { ground: 0, burst: 1.4, every: 26 }),
  kogatapenguin: B('diver', 3.6, { ground: 0, burst: 1.5, every: 14 }), // 体が小さいので体長比では速い
  capepenguin: B('diver', 2.8, { ground: 0, burst: 1.6, every: 18 }),
  magellanpenguin: B('diver', 2.6, { ground: 0, burst: 1.6, every: 18 }),
  hokkyokuguma: B('wade', 0.2, { ground: 0 }), // 陸を歩き、深い所では前あしで水をかいて浮く
  oosanshouuo: B('herp', 0.12, { ground: 0 }),
  itou: B('wander', 0.5, { kick: 0.4, burst: 4, every: 50, layer: [0.1, 0.55], pause: 0.4, hunt: 60 }), // 川の深みにひそみ、小魚へ突進する
  katakuchi: B('cruise', 1.6, { burst: 3, every: 18, school: true, tight: true, escape: 10 }),
  // 第36弾（水族館スタンプの限定種）
  hanagondou: B('cruise', 0.7, { burst: 2.5, every: 45, layer: [0.2, 0.95], events: ['breathe', 'leap'], leapH: 0.4, pair: true }), // ゆっくり泳ぎ、深く潜ってイカをとる。ときどき跳ねる
  minamiottosei: B('cruise', 1.3, { burst: 2.5, every: 20, layer: [0.2, 0.95], events: ['breathe', 'leap'], leapH: 0.6, hunt: 50 }), // 長い前あしで羽ばたき、すばやく回る
  otaria: B('cruise', 1.0, { burst: 2.5, every: 26, layer: [0.15, 0.95], events: ['breathe', 'leap'], leapH: 0.3, hunt: 50 }),
  longnosegar: B('cruise', 0.3, { burst: 4, every: 90, layer: [0.5, 0.9], hunt: 90, events: ['breathe'] }), // 水面近くに浮いて待ち、細長い口を横に振ってとらえる。水面で空気も吸う
  dangouo: B('rest', 0.3, { ground: 0.25, rest: [40, 120], burst: 2, curl: true }), // サクラダンゴウオと同じ（腹の吸盤で付いて休む）
  sakuradangouo: B('rest', 0.3, { ground: 0.25, rest: [40, 120], burst: 2, curl: true }), // 腹の吸盤で付き、尾を右へ丸め込んで休む。ときどき泳ぐ
  rockhopper: B('diver', 3.0, { ground: 0, burst: 1.6, every: 16 }),
  megaloncatfish: B('cruise', 0.3, { burst: 2, every: 90, layer: [0.1, 0.6] }), // 大きな体でゆったり回る
  // 第38弾
  ginzame: B('cruise', 0.25, { layer: [0.05, 0.35] }), // 大きな胸びれを羽ばたかせ、底の近くをゆっくり泳ぐ
  vampire: B('pulse', 0.12, { layer: [0.2, 0.7], web: true }), // 傘を開いて中層を漂い、ひれで外套の側へゆっくり進む
  mizuhikiika: B('vertical', 0.1, { layer: [0.3, 0.9], pitch: 1.5 }), // 体を立てて浮かび、「ひじ」から先を糸のように垂らす
  midorifusaankou: B('rest', 0.12, { ground: 0.099, rest: [40, 150] }), // 胸びれと腹びれで体を支えて海底に座る
  akagutsu: B('rest', 0.1, { ground: 0.086, rest: [40, 160] }), // 胸びれと腹びれで体を支えて海底に座り、ときどき歩くように少し動く
  megamouth: B('cruise', 0.12, { layer: [0.35, 0.85] }), // 口を開けたまま、ごくゆっくり泳いでオキアミなどをこし取る
  yoroizame: B('cruise', 0.25, { layer: [0.05, 0.4] }), // 底の近くをゆっくり泳ぐ（油の多い肝臓で浮く）
};

/** 管理者ツールの表示名 */
export const MODE_NAMES = {
  cruise: t('周回（外洋性）'), wander: t('泳いでは止まる'), rest: t('底で待ち伏せ・休む'), crevice: t('岩穴から顔を出す'), burrow: t('砂の巣穴から出入り'),
  cling: t('海藻に尾を巻き付ける'), pulse: t('拍動で漂う'), vertical: t('縦の姿勢で静止'), walk: t('海底を歩く'), host: t('住みかの周りで暮らす（クマノミ）'),
  station: t('流れに向かって定位（渓流魚）'),
  diver: t('翼で泳ぎ、陸へ上がる（ペンギン）'), seal: t('泳いでは水面・水底・岩の上で休む（アザラシ）'), raft: t('仰向けで浮き、潜って餌をとる（ラッコ）'), wade: t('浅い水に立って歩く（水鳥）'),
  herp: t('歩く・隠れる・温まるなどを選ぶ（両生類・爬虫類）'),
  float: t('海面に浮かんで漂う（アオミノウミウシ）'),
};
/** 管理者が魚種ごとに上書きできる値（c.beh）。layer は [下, 上]（水底0〜水面1） */
export const BEH_KEYS = ['mode', 'cruise', 'burst', 'every', 'kick', 'pause', 'range', 'nestle', 'hunt', 'escape', 'gap', 'leapH', 'pair', 'layer'];
const LIMIT = { cruise: [0, 12], burst: [1, 10], every: [0, 3600], kick: [0, 1], pause: [0, 1], range: [1, 30], nestle: [0, 1], hunt: [0, 3600], escape: [0, 30], gap: [0.3, 5], leapH: [0, 3] };

/** 組み込みの行動（id → 体形 → 標準） */
export const baseBehaviorOf = (c) => ID_BEH[c.id] ?? ID_BEH[c.base] ?? FORM_BEH[c.form] ?? FORM_BEH.perch;

/** 魚種の行動。管理者の上書き c.beh を、範囲外や壊れた値を除いて重ねる */
export function behaviorOf(c) {
  const b = baseBehaviorOf(c);
  const o = c.beh;
  if (!o) return b;
  const out = { ...b };
  if (MODE_NAMES[o.mode]) out.mode = o.mode;
  if (typeof o.pair === 'boolean') out.pair = o.pair;
  for (const [k, [lo, hi]] of Object.entries(LIMIT)) if (typeof o[k] === 'number' && Number.isFinite(o[k])) out[k] = Math.min(hi, Math.max(lo, o[k]));
  const L = o.layer;
  if (Array.isArray(L) && L.length === 2 && L.every(Number.isFinite)) {
    const [a, z] = L.map((v) => Math.min(1, Math.max(0, v)));
    out.layer = [Math.min(a, z), Math.max(a, z)];
  }
  return out;
}

/** 体の中心から腹（接地面）までの高さ（全長比）。モデルの原点が底にある体形は 0 */
export const GROUND = { crab: 0, lobster: 0, octopus: 0, flat: 0, garden: 0, tubeworm: 0, tunicate: 0, sponge: 0, coral: 0, crinoid: 0, brittlestar: 0, seapen: 0, beast: 0, starfish: 0, urchin: 0, seacucumber: 0, shell: 0, horseshoe: 0, leafslug: 0, aeolid: 0, doris: 0, polycera: 0, batwing: 0, tritonia: 0, bubble: 0, dumbo: 0, ray: 0.03, shark: 0.07, hammer: 0.07, eel: 0.04, turtle: 0.12, seahorse: 0.3 };
export const groundOf = (c, beh) => beh.ground ?? GROUND[c.form] ?? 0.09;
