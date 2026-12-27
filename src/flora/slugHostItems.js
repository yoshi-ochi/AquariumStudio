import { t } from '../i18n/i18n.js';

/**
 * 着底生物（ウミウシが乗る相手）を、水槽に置ける物（コインで買う）として並べた表。
 * 1行 = [id, 名前, 合うウミウシの体長 cm, 乗るウミウシの id…]。相手が同じ種どうしは1つにまとめ、
 * 置くたびに、まとめた種ぶんの形・色のどれかになる（floraSpecs.js の pals）。
 * 形・色と根拠は expedition/slugHostData.js、組み立ては slugHosts.js、置くときの寸法は slugHostSpecs.js、
 * ウミウシが乗る動きは expedition/lifePerch.js。
 * aomino（アオミノウミウシ）の相手は水面に浮くギンカクラゲで、底に置けないので入れない（生き物の ginkakurage・katsuonoeboshi にくっつく。lifeFloat.js）。
 */
const SPONGE = [
  ['host_senten', t('赤茶のなめらかなカイメン'), 3, 'senten'],
  ['host_senhime', t('暗い赤の穴だらけのカイメン'), 1, 'senhime'],
  ['host_pandatsuno', t('朱色のなめらかなカイメン'), 1.2, 'pandatsuno'],
  ['host_madarairo', t('赤橙のうすいカイメン'), 7, 'madarairo'],
  ['host_kyarameru', t('畝のある黄褐色のカイメン'), 3.5, 'kyarameru'],
  ['host_shirahime', t('黄色のうすいカイメン'), 1.5, 'shirahime'],
  ['host_mizore', t('黒褐色のカイメン'), 3, 'mizoreumiushi'],
  ['host_ao', t('砂まじりの青灰色のカイメン'), 3, 'aoumiushi'],
  ['host_violacea', t('紫のうすいカイメン'), 5, 'kikamoyo', 'hyomon', 'fuchidoriusagi', 'kuchinashiiro'],
  ['host_quadricolor', t('赤い指形のカイメン'), 4, 'quadricolor'],
  ['host_shiraito', t('橙色の指形のカイメン'), 6, 'shiraito'],
  ['host_anna', t('黒いカイメン'), 4, 'annaumiushi'],
  ['host_kiiro', t('クリーム色の穴だらけのカイメン'), 6, 'kiiroumiushi'],
  ['host_nishiki', t('とがった青灰色のカイメン'), 10, 'nishikiumiushi'],
  ['host_shirousagi', t('桃色のうすいカイメン'), 1.5, 'shirousagi'],
  ['host_renge', t('灰紫色のカイメン'), 2.5, 'renge', 'soyokazeiro', 'anjinsai'],
  ['host_igaguri', t('オリーブ褐色のうすいカイメン'), 2, 'igaguri'],
  ['host_mikado', t('黄褐色のカイメン'), 25, 'mikado'],
  ['host_buchi', t('青いカイメン'), 5, 'buchiumiushi'],
  ['host_pineapple', t('暗い灰色の丸いカイメン'), 4, 'pineapple'],
  ['host_koibo', t('橙色のとげだったカイメン'), 4, 'koibo'],
  ['host_kiiroibo', t('濃い赤橙のカイメン'), 5, 'kiiroibo'],
  ['host_tatehidaibo', t('黄色いカイメン'), 7, 'tatehidaibo'],
  ['host_toumon', t('暗い灰色のざらついたカイメン'), 1, 'toumonkocho'],
  ['host_sorairo', t('枝の立つ橙色のカイメン'), 4, 'sorairoibo'],
  ['host_honkuro', t('灰褐色の硬いカイメン'), 5, 'honkuroshitanashi', 'misujiaoiro'],
  ['host_ezokasuri', t('薄紫のうすいカイメン'), 6, 'ezokasuri'],
  ['host_erafuri', t('青紫のカイメン'), 2.5, 'erafuriiro'],
  ['host_splendidus', t('黄橙色のカイメン'), 3.5, 'splendidus'],
  ['host_yukiyama', t('赤いカイメン'), 3, 'yukiyama'],
  ['host_madara', t('こぶのある黄色のカイメン'), 7, 'madaraumiushi'],
  ['host_yamato', t('ダイダイイソカイメン'), 6, 'yamatoumiushi'],
  ['host_sanguineus', t('イソカイメンの仲間'), 25, 'sanguineus'],
  ['host_marmalade', t('橙色のカイメン'), 4, 'marmalade'],
  ['host_petrosia', t('イチジクカイメンの仲間'), 6, 'atromaculata'],
  ['host_picta', t('とがった灰色のカイメン'), 10, 'felimarepicta'],
  ['host_nobilis', t('紫がかったカイメン'), 10, 'nobilis'],
  ['host_chigire', t('クリーム色のうすいカイメン'), 4, 'chigirefushiera'],
  ['host_lemon', t('レモン色の石灰海綿'), 5, 'lemonumiushi', 'kiirotorafu'],
  ['host_kuriya', t('黄褐色のうすいカイメン'), 1.5, 'kuriyairo'],
];
const ANIMAL = [
  // コケムシ・ホヤ
  ['host_acanthus', t('とげのあるコケムシ'), 1.2, 'hiroumiushi'],
  ['host_crust', t('岩を覆うコケムシ'), 2.5, 'mitsuirameri', 'edaumiushi', 'kanzashi', 'hopkinsrose'],
  ['host_shojo', t('暗い褐色のコケムシ'), 3, 'shojoumiushi'],
  ['host_amathia', t('半透明の枝のコケムシ'), 0.8, 'shiroibara'],
  ['host_dentata', t('青緑のコケムシ'), 7, 'midoriryugu'],
  ['host_koyanagi', t('白い枝のコケムシ'), 1, 'koyanagi'],
  ['host_pacifica', t('フサコケムシの仲間'), 8, 'hanayagi', 'akebonoumiushi'],
  ['host_bugula', t('褐色のフサコケムシの仲間'), 7, 'mizutamaumiushi', 'catalinae'],
  ['host_bryozoa', t('樹枝状のコケムシ'), 8, 'hikariumiushi', 'tsunozaya', 'hagoromo'],
  ['host_yaguruma', t('灰緑の樹枝状のコケムシ'), 1.5, 'yaguruma'],
  ['host_kosode', t('砂に生えるコケムシ'), 1.2, 'kosodeumiushi'],
  ['host_signifera', t('濃い青の群体ボヤ'), 8, 'akafuchiryugu'],
  ['host_tosaka', t('橙色の群体ボヤ'), 5, 'tosakaryugu'],
  ['host_ascidian', t('群体ボヤ'), 5, 'kamenokofushiera', 'nekojita', 'toumonryugu'],
  ['host_clavelina', t('群れて立つホヤ'), 5, 'kurosujiryugu'],
  ['host_rhopalaea', t('青いホヤ'), 7, 'seguroryugu'],
  // ヒドロ虫・サンゴの仲間・イソギンチャク
  ['host_ralpharia', t('1本ずつ立つヒドロ虫'), 6, 'mukademino'],
  ['host_ectopleura', t('ベニクダウミヒドラ'), 3, 'akaeramino'],
  ['host_tubularia', t('クダウミヒドラの仲間'), 4, 'opalescens'],
  ['host_kerama', t('柄のある小さなヒドロ虫'), 1.5, 'keramamino'],
  ['host_solanderia', t('センナリウミヒドラ'), 4, 'sakuramino', 'gerberamino', 'sumizomemino'],
  ['host_eudendrium', t('枝分かれするヒドロ虫'), 4, 'adeyakamino', 'kozakuramino', 'peregrina', 'affinis'],
  ['host_ramosum', t('橙色のポリプのヒドロ虫'), 5, 'spanishshawl'],
  ['host_aglaophenia', t('褐色の羽の形のヒドロ虫'), 1, 'goshikimino'],
  ['host_shirogaya', t('シロガヤ'), 1, 'matsukasa'],
  ['host_plumularia', t('羽の形のヒドロ虫'), 5, 'hiodoshiyubi', 'donutsmatsukasa'],
  ['host_salacia', t('羽状のヒドロ虫'), 3, 'hibusamino', 'michiyomino'],
  ['host_yubi', t('小さなヒドロ虫の茂み'), 4, 'yubiumiushi'],
  ['host_obelia', t('細く枝分かれするヒドロ虫'), 3, 'suginoha'],
  ['host_aiptasia', t('細長い触手のイソギンチャク'), 4, 'iromino'],
  ['host_metridium', t('ヒダベリイソギンチャクなど'), 6, 'oomino'],
  ['host_tubastraea', t('イボヤギの群体'), 2, 'iboyagimino'],
  ['host_akaoni', t('赤いヤギの仲間'), 2.5, 'akaonimino'],
  ['host_gorgon', t('ヤギの仲間'), 3, 'hanaotome'],
  ['host_web', t('網につながった八放サンゴ'), 3, 'shirohokuyo'],
  ['host_sarcophyton', t('ウミキノコの仲間'), 12, 'ookonohamino'],
  ['host_sinularia', t('ソフトコーラルの仲間'), 4, 'yubinouhanagasa', 'kikkamino'],
];
const PLANT = [
  ['host_avrainvillea', t('ハウチワ類'), 1, 'tengumo', 'hohobenimo', 'minamiaomo', 'usagimo', 'kusairomo'],
  ['host_kanoko', t('うすい葉の緑藻'), 0.9, 'kanokouroko'],
  ['host_udotea', t('ハゴロモ類'), 2, 'kurosujiuroko'],
  ['host_pseudochloro', t('糸のような緑藻'), 0.9, 'ooarimo'],
  ['host_ulva', t('アオサの仲間の葉'), 1.2, 'migakibudou'],
  ['host_codium', t('ミルの茂み'), 1.5, 'kuromidorigai', 'midoriamamo'],
  ['host_codium2', t('ミルの仲間'), 0.8, 'tentoumiushi'],
  ['host_hiramiru', t('ヒラミルの仲間'), 2, 'hiramirumidorigai'],
  ['host_racemosa', t('海ぶどうの仲間'), 2, 'tamamiru', 'furisodemidori'],
  ['host_caulerpa', t('イワヅタの仲間'), 3, 'fusenumiushi', 'nagisanotsuyu'],
  ['host_bryopsis', t('ハネモの仲間'), 4, 'konohamidorigai', 'lettuce'],
  ['host_halimeda', t('サボテングサの仲間'), 4, 'uchiwamidorigai', 'chidorimidorigai'],
  ['host_laurencia', t('ソゾの仲間'), 30, 'janomeamefurashi', 'janboamefurashi'],
  ['host_seaweeds', t('いろいろな海藻の茂み'), 20, 'tatsunamigai'],
  ['host_redalgae', t('紅藻の茂み'), 20, 'amefurashi'],
  ['host_zostera', t('アマモの株'), 2, 'fujitaumiushi'],
  ['host_macrocystis', t('オオウキモの葉'), 10, 'lionmeribe'],
  ['host_cirratulidae', t('砂とミズヒキゴカイ'), 4, 'benishibori', 'misugai', 'beniyakata'],
];

// [タブ, 物, 値段, 集客, 直径（体長の倍数）]
const GROUPS = [
  ['hostSponge', SPONGE, 2500, 1, 4.2],
  ['hostAnimal', ANIMAL, 3000, 1.2, 3],
  ['hostPlant', PLANT, 2000, 0.8, 3],
];
export const HOST_GROUPS = { hostSponge: t('着底：カイメン'), hostAnimal: t('着底：動物'), hostPlant: t('着底：海藻・砂') };

/** 置いたときの台の単位（m）。ウミウシの体長に合わせ、小さすぎて見えない種は 2cm まで広げる */
export const hostUnit = (cm) => Math.max(0.02, cm / 100);

/** カタログの定義。slugs：乗るウミウシ（hostUnit は合わせる体長 m） */
export const HOST_DEFS = GROUPS.flatMap(([group, rows, price, appeal, wide]) =>
  rows.map(([id, name, cm, ...slugs]) => {
    const u = hostUnit(cm);
    return { id, name, shape: 'flora', flora: true, group, slugs, hostUnit: u, size: { w: u * wide, h: u, d: u * wide }, price, appeal };
  }),
);
