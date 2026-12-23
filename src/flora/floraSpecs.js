import * as H from './floraHard.js';
import * as M from './floraMassive.js';
import * as L from './floraLps.js';
import * as E from './floraEncrust.js';
import * as S from './floraSoft.js';
import * as A from './floraAnemone.js';
import * as B from './floraBrown.js';
import * as R from './floraGreenRed.js';
import * as G from './floraGrass.js';
import { HOST_SPECS } from './slugHostSpecs.js';
import { SEAWEED_ROWS } from './seaweedItems.js';
import { t } from '../i18n/i18n.js';

/**
 * 生き物オブジェの種ごとの設定（キーは tankData.js の id）。
 * kind
 *   grow  固着点から育つ群体（1つの形が大きくなる）。size = [最小, 最大]（m）を「成長」で動かす
 *   cover 面に広がる（被覆・群生）。ブラシで岩・砂・壁をなぞった範囲に、1個体の形を gap（m）おきに繰り返す。
 *         size があれば1株の高さ（海藻は上へ伸ばせる）
 * dim   大きさの呼び名（直径・高さ・殻の長さ）
 * max   個体数の上限、maxR ソフトコーラル・イソギンチャクの群体の最大半径（m。固着点から）
 * up    生える向き（0 面の法線どおり〜1 真上）、tilt 個体ごとの傾きのばらつき（rad）、sv 大きさのばらつき
 * hang  下向きの面（岩の裏・張り出し・洞窟の天井）では、up の割合で真上ではなく真下へ寄せる（垂れ下がる）。
 *       トサカ・ヤギ類・イボヤギなどは実物でも張り出しの下から下がって生える。false：海藻（浮力で上へ伸びる）・シャコガイ
 * wall  水槽の壁・岩の側面にも付く、flat 面ごとの陰影（硬い骨格・石）、pals 色の型の数、init 置いたときの個体数
 * link  となりの個体とつなぐ匍匐枝・地下茎・共肉 { r 太さ m, color, k 近い何個とつなぐか, range 間隔の何倍まで, flat 帯 }
 *       gap は「となりと接する（重なる）」間隔にする。隣接して広がる種はブラシ・置いたときとも六角形に詰める
 *
 * 最大の大きさは実物に合わせる：
 *   ミドリイシの卓 1m（野外では2m超）、ハマサンゴ 1.5m（数m に育つ）、ハナヤサイサンゴ 35cm、シャコガイ 殻長1.2m（記録137cm）
 *   トサカ 高さ1m（Dendronephthya は野外で最大1.8m）、ウミキノコ 傘の径80cm、ムチヤギ 1.5m、ヤギの扇 60cm
 *   センジュイソギンチャク 口盤1m（普通は30〜50cm）、ハタゴイソギンチャク 50cm（これを超えるのはまれ）
 *   タマイタダキ 1個体は口盤〜40cm、小型個体のクローンの群れは径1m ほど。スターポリプ・ウミアザミ・ディスクコーラルの群体は径60cm〜1m
 *   ジャイアントケルプ 6m（野外では30m超だが水槽の高さに合わせる）、コンブ 3m、ホンダワラ 2m、アマモ 1m
 */
const grow = (unit, size, o = {}) => ({ kind: 'grow', unit, size, s0: 0.25, dim: t('直径'), up: 0.85, tilt: 0.08, sv: 0, flat: false, pals: 3, ...o });
const cover = (unit, gap, o = {}) => ({ kind: 'cover', unit, gap, size: null, s0: 0.3, dim: t('高さ'), max: 300, up: 0, tilt: 0.15, sv: 0.25, wall: true, pals: 3, init: 3, ...o });
const weed = (unit, size, gap, o = {}) => cover(unit, gap, { size, up: 1, tilt: 0.12, sv: 0.2, pals: 1, hang: false, ...o });

export const SPECS = {
  // 造礁サンゴ
  acropora: grow(H.acropora, [0.08, 1.0]),
  umieda: grow(H.umieda, [0.08, 0.7], { dim: t('高さ') }),
  montipora: grow(H.montipora, [0.08, 0.9]),
  porites: grow(M.porites, [0.1, 1.5]),
  pocillopora: grow(H.pocillopora, [0.06, 0.35]),
  turbinaria: grow(H.turbinaria, [0.1, 0.8]),
  seriatopora: grow(H.seriatopora, [0.06, 0.4]),
  brain: grow(M.brain, [0.08, 0.8]),
  heliopora: grow(M.heliopora, [0.08, 0.7]),
  shakogai: grow(M.shakogai, [0.12, 1.2], { dim: t('殻の長さ'), up: 1, tilt: 0.05, flat: true, hang: false }),
  goniopora: grow(L.goniopora, [0.08, 0.5], { s0: 0.2 }),
  plerogyra: grow(L.plerogyra, [0.08, 0.4]),
  trachyphyllia: grow(L.trachyphyllia, [0.06, 0.2], { up: 1, tilt: 0.05, s0: 0.35, hang: false }),
  tubipora: grow(L.tubipora, [0.06, 0.5]),
  galaxea: cover(L.galaxea, 0.038, { init: 5 }),
  kikumeishi: cover(E.kikumeishi, 0.055, { init: 4 }), // 塊どうしが接して岩を覆う
  usukami: cover(E.usukami, 0.05, { tilt: 0.25 }),
  tubastraea: cover(E.tubastraea, 0.026, { init: 5 }),
  fungia: cover(E.fungia, 0.11, { wall: false, init: 2, sv: 0.35, flat: true }),
  euphyllia: cover(E.euphyllia, 0.05, { up: 0.5 }),
  // ソフトコーラル・イソギンチャク
  // トサカ・ヤギ類は岩壁から面に対して垂直に近く張り出す（up を小さくして面の向きどおりに。少しだけ上へ反る）
  tosaka: grow(S.tosaka, [0.06, 1.0], { dim: t('高さ'), up: 0.25 }),
  akayagi: grow(S.akayagi, [0.1, 0.6], { dim: t('高さ'), up: 0.25, tilt: 0.04 }),
  junceella: grow(S.junceella, [0.25, 1.5], { dim: t('高さ'), up: 0.25 }),
  sarcophyton: grow(S.sarcophyton, [0.06, 0.8]),
  sinularia: grow(S.sinularia, [0.07, 0.8]),
  heteractis: grow(A.heteractis, [0.1, 1.0], { s0: 0.2, up: 0.6 }),
  stichodactyla: grow(A.stichodactyla, [0.1, 0.5], { up: 0.3 }),
  gsp: cover(A.gsp, 0.05, { init: 5, maxR: 0.5, link: { r: 0.022, color: 0x6a3f8a, k: 3, range: 1.3, flat: true, lift: 0.002 } }), // 紫の走根のマットでつながる
  xenia: cover(A.xenia, 0.04, { init: 4, up: 0.3, maxR: 0.3 }),
  discosoma: cover(A.discosoma, 0.05, { init: 6, tilt: 0.3, maxR: 0.3, pals: 4 }), // 円盤が縁を重ねて岩を覆う
  tama: cover(A.tama, 0.03, { init: 7, maxR: 0.25, pals: 4, link: { r: 0.012, color: 0x7a6a4a, k: 3, range: 1.3, flat: true, lift: 0.0015 } }), // 共肉でつながり、ポリプがすき間なく並ぶ
  entacmaea: cover(A.entacmaea, 0.075, { init: 2, up: 0.5, maxR: 0.5 }),
  // 海藻・海草
  amamo: weed(G.amamo, [0.2, 1.0], 0.04, { wall: false, init: 7, max: 400, link: { r: 0.0025, color: 0x9a8a5a, k: 1, range: 1.7 } }), // 砂の中の地下茎でつながる
  kajime: weed(B.kajime, [0.2, 1.5], 0.18, { init: 2 }),
  arame: weed(B.arame, [0.2, 1.0], 0.16, { init: 2 }),
  kelp: weed(B.kelp, [0.3, 6], 0.22, { init: 2, max: 200, s0: 0.15 }),
  hondawara: weed(B.hondawara, [0.2, 2.0], 0.12),
  hijiki: weed(B.hijiki, [0.08, 0.6], 0.055, { max: 200, s0: 0.25 }),
  konbu: weed(B.konbu, [0.3, 3.0], 0.1, { s0: 0.2 }),
  wakame: weed(B.wakame, [0.2, 1.5], 0.1, { s0: 0.25, max: 200 }),
  umiuchiwa: weed(B.umiuchiwa, [0.06, 0.2], 0.05, { init: 4 }),
  miru: weed(R.miru, [0.1, 0.4], 0.07),
  saboten: weed(R.saboten, [0.06, 0.25], 0.05),
  umibudou: weed(R.umibudou, [0.05, 0.15], 0.032, { wall: false, init: 6, max: 400, link: { r: 0.0023, color: 0x5a9a40, k: 2, range: 1.7, lift: 0.002 } }), // 匍匐枝で網のようにつながる
  iwazuta: weed(R.iwazuta, [0.05, 0.2], 0.045, { wall: false, init: 5, max: 300, link: { r: 0.0018, color: 0x3c7c24, k: 1, range: 1.7, lift: 0.002 } }),
  kasanori: weed(R.kasanori, [0.025, 0.07], 0.022, { init: 6 }),
  aosa: weed(R.aosa, [0.05, 0.2], 0.05, { init: 4 }),
  tengusa: weed(R.tengusa, [0.08, 0.3], 0.05),
  tosakanori: weed(R.tosakanori, [0.06, 0.3], 0.06),
  pirihiba: weed(R.pirihiba, [0.03, 0.1], 0.038, { init: 5 }),
  ...Object.fromEntries(SEAWEED_ROWS.map((r) => [r.id, weed(r.unit, r.size, r.gap, r.opts)])),
  // 水草・川原の石
  plants: weed(G.plants, [0.1, 0.5], 0.035, { wall: false, init: 7, max: 400 }),
  amazonSword: weed(G.amazonSword, [0.15, 0.6], 0.16, { wall: false, init: 1 }),
  vallisneria: weed(G.vallisneria, [0.2, 1.5], 0.035, { wall: false, init: 6, max: 400, link: { r: 0.0018, color: 0x7a9a50, k: 1, range: 1.7 } }), // ランナーで子株がつながる
  cobble: cover(G.cobble, 0.045, { wall: false, init: 6, max: 400, tilt: 0.1, pals: 1 }), // 石どうしが接して川底になる
  // 着底生物（ウミウシが乗る相手）
  ...HOST_SPECS,
};
