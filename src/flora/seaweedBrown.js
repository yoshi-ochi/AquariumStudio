import { t } from '../i18n/i18n.js';
import { blades, fan, ribbon } from './seaweedSheets.js';
import { bush, threads, plume } from './seaweedBush.js';
import { lump, chain } from './seaweedRound.js';
import { stems, crown } from './seaweedSpecial.js';

/** 褐藻。列の意味は seaweedGreen.js と同じ */
const BIG = { init: 2, max: 120 };

export default [
  ['sw_gagome', t('ガゴメ'), t('籠の目のような凹凸が刻まれた、粘りの強いコンブ'), 5000, [0.4, 2.0], 0.16, blades, { n: 1, w: 0.22, shape: 'strap', nx: 6, ny: 24, dimple: 0.05, ruffle: 0.022, stipe: 0.08, bend: 0.12, lean: [0, 0.2], c: 0x422e0e, c2: 0x6c5018 }, BIG], // Saccharina sculpera
  ['sw_nekoashi', t('ネコアシコンブ'), t('葉の付け根が猫の足のように渦を巻くコンブ'), 5000, [0.3, 1.2], 0.16, crown, { n: 2, paws: 0.11, stipe: 0.16, len: 0.8, w: 0.1, tilt: 0.45, droop: 0.25, topR: 1, c: 0x584016, c2: 0x84641c }, BIG], // Arthrothamnus bifidus
  ['sw_suzime', t('スジメ'), t('葉に5本の太い筋が走る、北の海の褐藻'), 4000, [0.3, 1.2], 0.14, blades, { n: 1, w: 0.22, shape: 'lance', nx: 10, ny: 18, ribs: [-0.8, -0.4, 0, 0.4, 0.8], rib: 0xa4842c, ruffle: 0.014, waves: 7, stipe: 0.1, lean: [0, 0.2], c: 0x523c12, c2: 0x6c5018 }, BIG], // Costaria costata
  ['sw_agarum', t('アナメ'), t('葉一面に丸い穴が開く、ざるのようなコンブ'), 5000, [0.25, 0.9], 0.18, blades, { n: 1, w: 0.5, nx: 14, ny: 24, holes: 0.24, mid: 0x7a5a1c, ribs: [0], rib: 0x9c7c30, ruffle: 0.018, waves: 4, stipe: 0.12, lean: [0, 0.2], c: 0x4a3410, c2: 0x6c4c14 }, BIG], // Agarum clathratum
  ['sw_alaria', t('チガイソ'), t('太い中肋の長い葉と、根元に並ぶ胞子葉'), 3500, [0.3, 1.2], 0.14, blades, { n: 1, w: 0.17, shape: 'lance', ny: 16, ribs: [0], rib: 0xa4842c, stipe: 0.2, sporo: 10, ruffle: 0.012, waves: 5, lean: [0, 0.2], c: 0x6c5418, c2: 0x846820 }, BIG], // Alaria crassifolia
  ['sw_antokume', t('アントクメ'), t('切れ込みのない大きな1枚葉。表面は細かなしわ'), 3500, [0.15, 0.5], 0.14, blades, { n: 1, w: 0.62, nx: 8, ny: 12, dimple: 0.012, stipe: 0.16, ruffle: 0.012, lean: [0, 0.25], c: 0x66480f, c2: 0x8c6820 }, BIG], // Ecklonia radicosa
  ['sw_tsurumo', t('ツルモ'), t('枝分かれせず、細いひものように何メートルも伸びる'), 2000, [0.3, 2.5], 0.09, threads, { n: 7, pts: 10, c: 0x64501c, c2: 0x9c8430, rad: 0.003, spread: 0.18, wave: 0.07, freq: 5, thin: 0.8, sway: 0.22 }, {}], // Chorda asiatica
  ['sw_matsumo', t('マツモ'), t('短い小枝がびっしり付く、小さな松の枝のような褐藻'), 2500, [0.05, 0.2], 0.045, stems, { n: 4, count: 30, item: 'rod', size: 0.09, rad: 0.018, rise: 0.5, c: 0x382812, c2: 0x6c5420 }, {}], // Analipus japonicus
  ['sw_mozuku', t('モズク'), t('ぬめりをまとった細い糸が、ふわふわと漂う'), 2000, [0.06, 0.3], 0.07, threads, { n: 12, pts: 8, c: 0x765824, c2: 0xb49444, rad: 0.0065, spread: 0.5, wave: 0.1, twig: 5, twigLen: 0.14, droop: 0.25, sway: 0.22 }, {}], // Nemacystus decipiens
  ['sw_okimozuku', t('オキナワモズク'), t('太くやわらかい、南の島のモズク'), 2500, [0.06, 0.3], 0.07, bush, { n: 4, depth: 3, rad: 0.018, curl: 1.6, up: 0.2, open: 0.75, hair: 5, hairLen: 0.025, c: 0x563e16, c2: 0x8c7028, sway: 0.18 }, {}], // Cladosiphon okamuranus
  ['sw_leathesia', t('ネバリモ'), t('脳のようにうねる、ぷよぷよした黄褐色の塊'), 2500, [0.02, 0.07], 0.05, lump, { n: 3, R: 0.55, wrinkle: 0.36, wf: 3.5, detail: 4, c: 0x826420, c2: 0xb49438 }, {}], // Leathesia marina
  ['sw_hydroclathrus', t('カゴメノリ'), t('穴だらけの網の袋が岩を覆う'), 3500, [0.04, 0.16], 0.11, lump, { holes: 0.32, freq: 3.4, R: 0.7, wrinkle: 0.2, detail: 5, c: 0x86681c, c2: 0xc4a440 }, { init: 2 }], // Hydroclathrus clathratus
  ['sw_colpomenia', t('フクロノリ'), t('中が空の袋になる、しわの寄った丸い海藻'), 1500, [0.03, 0.1], 0.07, lump, { n: 3, R: 0.55, wrinkle: 0.32, wf: 2, c: 0x947428, c2: 0xc4a448 }, {}], // Colpomenia sinuosa
  ['sw_scytosiphon', t('カヤモノリ'), t('くびれた管が束になる、ソーセージのような褐藻'), 1500, [0.08, 0.35], 0.05, chain, { depth: 0, links: 6, n: 7, fat: 0.19, neck: 0.5, spread: 0.3, seg: 5, c: 0x684a16, c2: 0xac8c38, sway: 0.15 }, {}], // Scytosiphon lomentaria
  ['sw_ishige', t('イシゲ'), t('硬い枝が二又を繰り返す、波打ち際の黒い褐藻'), 1500, [0.03, 0.12], 0.055, bush, { n: 3, depth: 4, rad: 0.016, seg: 4, open: 0.55, up: 0.25, point: 0.7, c: 0x281c0e, c2: 0x4c3818, sway: 0.04 }, {}], // Ishige okamurae
  ['sw_dictyota', t('アミジグサ'), t('平たいリボンが規則正しくY字に分かれる'), 2000, [0.04, 0.16], 0.06, ribbon, { n: 6, depth: 3, w: 0.055, open: 0.42, c: 0x74601a, c2: 0xb49c34 }, {}], // Dictyota dichotoma
  ['sw_dictyopteris', t('シワヤハズ'), t('中肋が通り、縁が波打つ二又の帯。青く光ることもある'), 2500, [0.06, 0.25], 0.08, ribbon, { n: 4, depth: 3, w: 0.095, open: 0.45, rib: 0xb89c30, ruffle: 0.012, c: 0x685418, c2: 0x8c8c40 }, {}], // Dictyopteris undulata
  ['sw_lobophora', t('ハイオウギ'), t('瓦のように重なる扇。成長の輪が縞になる'), 2500, [0.02, 0.06], 0.05, fan, { n: 6, arc: 3, nr: 8, lean: 1.25, cup: 0.06, stipe: 0.02, c: 0x603a16, c2: 0xb48438, zone: 0x442810, sway: 0.03 }, {}], // Lobophora variegata
  ['sw_turbinaria', t('ラッパモク'), t('先の開いたラッパ形の葉が並ぶ、南の海のホンダワラ'), 4000, [0.06, 0.3], 0.09, stems, { n: 2, count: 22, item: 'trumpet', size: 0.14, rise: 0.4, rad: 0.024, c: 0x684412, c2: 0xac8022 }, { init: 2 }], // Turbinaria ornata
  ['sw_akamoku', t('アカモク'), t('細長い気胞を並べ、春には数mに伸びる'), 3000, [0.4, 3.0], 0.16, stems, { n: 3, count: 24, item: 'leaf', size: 0.09, lw: 0.18, serrate: 0.55, vesicle: 'spindle', vevery: 2, vsize: 0.014, rise: 0.7, c: 0x785216, c2: 0xb48828, vc: 0xb89434, sway: 0.16 }, { init: 2, max: 150 }], // Sargassum horneri
  ['sw_toranoo', t('ウミトラノオ'), t('うろこのような葉が密に付く、虎の尾のような枝'), 2000, [0.06, 0.4], 0.055, stems, { n: 5, count: 42, item: 'scale', size: 0.055, rise: 0.6, rad: 0.014, vesicle: 'round', vevery: 6, vsize: 0.016, c: 0x3a2a12, c2: 0x5e481e }, {}], // Sargassum thunbergii
  ['sw_uganomoku', t('ウガノモク'), t('気胞が数珠のように連なる、北のホンダワラ'), 3500, [0.3, 1.5], 0.14, stems, { n: 3, count: 24, item: 'leaf', size: 0.055, lw: 0.14, vesicle: 'beads', vevery: 4, vsize: 0.017, rise: 0.7, c: 0x563c12, c2: 0x90701c, vc: 0xa88424 }, { init: 2, max: 150 }], // Stephanocystis hakodatensis
  ['sw_fucus', t('ヒバマタ'), t('枝先がぷっくりふくらむ、二又の革質の褐藻'), 3000, [0.05, 0.25], 0.08, ribbon, { n: 5, depth: 3, w: 0.085, open: 0.4, rib: 0x52420e, swell: 0xbca440, c: 0x564a12, c2: 0x8c8424 }, {}], // Fucus distichus
  ['sw_desmarestia', t('ウルシグサ'), t('シダのように整った羽状の枝。体に酸をためる'), 3000, [0.2, 1.0], 0.14, plume, { n: 3, count: 16, len: 0.28, angle: 0.9, w: 0.022, sub: 2, axis: 0.014, c: 0x685820, c2: 0xa49440 }, { init: 2 }], // Desmarestia ligulata
  ['sw_postelsia', t('シーパーム'), t('荒波の岩に立つ、小さなヤシの木のような褐藻'), 6000, [0.15, 0.5], 0.12, crown, { n: 26, stipe: 0.62, rad: 0.045, len: 0.42, w: 0.07, tilt: 1.5, droop: 0.8, topR: 0.85, c: 0x545018, c2: 0x8c8428 }, { init: 3, wall: false }], // Postelsia palmiformis
  ['sw_nereocystis', t('ブルケルプ'), t('1本の長い茎の先に大きな浮き袋。葉がたなびく'), 8000, [0.8, 5.0], 0.3, crown, { n: 16, stipe: 0.62, float: 0.05, rad: 0.005, topR: 2.4, len: 0.36, w: 0.07, tilt: 1.6, droop: 0.25, c: 0x685018, c2: 0xa48c2c, sway: 0.14 }, { init: 1, max: 60 }], // Nereocystis luetkeana
  ['sw_hormosira', t('ネプチューンネックレス'), t('水の詰まった玉が首飾りのように連なる'), 5000, [0.06, 0.3], 0.09, chain, { kind: 'bead', depth: 2, links: 3, n: 3, fat: 0.45, spread: 0.5, c: 0x74661a, c2: 0xb4a438 }, {}], // Hormosira banksii
];
