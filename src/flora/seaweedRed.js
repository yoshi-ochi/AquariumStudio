import { t } from '../i18n/i18n.js';
import { blades, fan, ribbon } from './seaweedSheets.js';
import { bush, threads, plume } from './seaweedBush.js';
import { lump, chain, crust } from './seaweedRound.js';
import { stems, crown } from './seaweedSpecial.js';

/** 紅藻。列の意味は seaweedGreen.js と同じ */
export default [
  ['sw_nori', t('スサビノリ'), t('板海苔になる、薄い赤紫の葉'), 1500, [0.05, 0.3], 0.055, blades, { n: 5, w: 0.3, shape: 'lance', ruffle: 0.05, waves: 5, lean: [0.15, 0.9], c: 0x641838, c2: 0x8c2c4c, sway: 0.16 }, {}], // Neopyropia yezoensis
  ['sw_nemalion', t('ウミゾウメン'), t('ぬるりとした細いひもが、岩から素麺のように垂れる'), 2000, [0.05, 0.25], 0.05, threads, { n: 14, pts: 8, c: 0x64142c, c2: 0x9c3450, rad: 0.008, spread: 0.3, droop: 0.4, wave: 0.03, thin: 0.85 }, {}], // Nemalion vermiculare
  ['sw_scinaia', t('フサノリ'), t('透明感のある赤い枝が、丸い房に育つ'), 3000, [0.05, 0.2], 0.07, bush, { n: 3, depth: 4, rad: 0.022, open: 0.6, up: 0.35, c: 0xcc3850, c2: 0xf4848c }, {}], // Scinaia japonica
  ['sw_dichotomaria', t('ヒラガラガラ'), t('白い縁取りの、平たい石灰質の二又の枝'), 3000, [0.04, 0.12], 0.06, ribbon, { n: 5, depth: 3, w: 0.065, open: 0.55, margin: 0xfce0e4, c: 0xcc5474, c2: 0xe88c9c, sway: 0.03 }, {}], // Dichotomaria falcata
  ['sw_asparagopsis', t('カギケノリ'), t('細かな小枝がふわふわの房になる、桃色の海藻'), 3500, [0.05, 0.2], 0.07, plume, { n: 6, around: true, count: 34, len: 0.17, w: 0.007, sub: 2, round: true, c: 0xcc647c, c2: 0xf4b4c0, sway: 0.14 }, {}], // Asparagopsis taxiformis
  ['sw_gloiopeltis', t('フクロフノリ'), t('中空にふくらむ枝。干潮では縮み、潮が満ちると戻る'), 1500, [0.03, 0.08], 0.045, bush, { n: 5, depth: 3, rad: 0.022, fat: 2.4, seg: 5, open: 0.55, c: 0x702630, c2: 0xa4583c }, {}], // Gloiopeltis furcata
  ['sw_acanthopeltis', t('ユイキリ'), t('小皿のような葉がらせん状に重なる、花穂のような紅藻'), 4500, [0.05, 0.2], 0.06, stems, { n: 3, count: 26, item: 'shield', size: 0.09, rise: 0.35, rad: 0.018, c: 0x9c1828, c2: 0xd43c4c }, {}], // Acanthopeltis japonica
  ['sw_peyssonnelia', t('エツキイワノカワ'), t('短い柄の先に革質の扇が重なる、深い赤'), 3000, [0.03, 0.08], 0.055, fan, { n: 6, arc: 3.2, lean: 0.9, stipe: 0.22, round: 0.1, c: 0xa8202c, c2: 0xe85c38, sway: 0.03 }, {}], // Peyssonnelia caulifera
  ['sw_hildenbrandia', t('ベニマダラ'), t('岩に赤い絵の具を塗ったように広がる、薄い紅藻'), 2000, [0.02, 0.04], 0.055, crust, { R: 1.9, thick: 0.03, wrinkle: 0.015, c: 0x841824, c2: 0xb43440 }, { init: 5, sv: 0.4 }], // Hildenbrandia rubra
  ['sw_amphiroa', t('カニノテ'), t('白い関節でつながる、石灰質の二又の枝'), 2500, [0.04, 0.12], 0.055, chain, { depth: 2, links: 3, n: 3, fat: 0.2, neck: 0.4, seg: 4, joint: 0xfcf0f0, open: 0.6, c: 0xc86c88, c2: 0xf0b4c0, sway: 0.03 }, { flat: true }], // Amphiroa anceps
  ['sw_lithophyllum', t('ヒライボ'), t('石のように硬い、こぶだらけのサンゴモ'), 3000, [0.03, 0.08], 0.07, lump, { knobs: 40, R: 0.55, wrinkle: 0.2, detail: 2, c: 0xb08494, c2: 0xe4c8d4 }, { flat: true, init: 2 }], // Lithophyllum okamurae
  ['sw_gracilaria', t('オゴノリ'), t('刺身のつまにもなる、細長いひも状の紅藻'), 1500, [0.1, 0.6], 0.07, bush, { n: 6, depth: 3, rad: 0.007, open: 0.5, up: 0.35, shrink: 0.95, curl: 1.5, seg: 4, c: 0x54242c, c2: 0x8c5438, sway: 0.18 }, {}], // Gracilaria vermiculophylla
  ['sw_plocamium', t('ユカリ'), t('小枝が櫛の歯のように交互に並ぶ、鮮やかな紅藻'), 3500, [0.04, 0.16], 0.055, plume, { n: 5, count: 18, comb: true, len: 0.17, angle: 0.8, curl: 0.3, w: 0.008, sub: 2, c: 0xd01840, c2: 0xf45c74 }, {}], // Plocamium telfairiae
  ['sw_hypnea', t('カギイバラノリ'), t('枝先がかぎのように曲がり、ほかの藻に絡みつく'), 2500, [0.06, 0.25], 0.07, bush, { n: 3, depth: 4, rad: 0.007, seg: 3, open: 0.8, hook: true, spike: 2, spikeLen: 0.025, c: 0xac3040, c2: 0xe46c60 }, {}], // Hypnea japonica
  ['sw_eucheuma', t('トゲキリンサイ'), t('太く肉厚な枝に、とげが突き出す'), 3000, [0.05, 0.15], 0.09, bush, { n: 4, depth: 3, rad: 0.042, open: 0.8, up: 0.1, spread: 0.9, spike: 5, spikeLen: 0.06, c: 0x842e22, c2: 0xc4843c, sway: 0.03 }, { init: 2 }], // Eucheuma serra
  ['sw_grateloupia', t('ムカデノリ'), t('帯の両側に小枝が出る、ムカデのような形'), 2500, [0.08, 0.3], 0.08, plume, { n: 3, count: 22, len: 0.12, angle: 1.35, w: 0.018, axis: 0.016, bend: 0.4, stemC: 0x6c1c34, c: 0x6c1c34, c2: 0xa43c4c, sway: 0.15 }, {}], // Grateloupia asiatica
  ['sw_portieria', t('ホソバナミノハナ'), t('細かく分かれた枝先が巻く、花束のような紅藻'), 4000, [0.04, 0.14], 0.055, plume, { n: 6, count: 14, len: 0.26, angle: 0.85, curl: 0.25, sub: 3, w: 0.009, c: 0xd42838, c2: 0xfc7c4c }, {}], // Portieria hornemannii
  ['sw_chondrus', t('ツノマタ'), t('鹿の角のように分かれる、青紫に光る紅藻'), 2000, [0.04, 0.15], 0.07, ribbon, { n: 5, depth: 3, w: 0.1, open: 0.5, belly: 1.2, ruffle: 0.008, c: 0x481634, c2: 0x74409c }, {}], // Chondrus ocellatus
  ['sw_mazzaella', t('アカバギンナンソウ'), t('イチョウの葉のように広がる、厚手の紅藻'), 3000, [0.07, 0.25], 0.09, fan, { n: 3, arc: 1.9, stipe: 0.18, ruffle: 0.06, wavy: 0.1, round: -0.02, c: 0x881830, c2: 0xc4445c }, { init: 2 }], // Mazzaella japonica
  ['sw_kallymenia', t('ツカサアミ'), t('大小の穴が開く、赤いレースのような大きな葉'), 4500, [0.07, 0.25], 0.11, blades, { n: 3, w: 0.72, shape: 'round', nx: 14, ny: 18, holes: 0.26, ruffle: 0.045, lean: [0.15, 0.75], c: 0xc82844, c2: 0xf0606c }, { init: 2 }], // Kallymenia perforata
  ['sw_ceratodictyon', t('カイメンソウ'), t('カイメンと共生して、灰緑の太い枝になる紅藻'), 5000, [0.05, 0.18], 0.09, bush, { n: 4, depth: 3, rad: 0.048, open: 0.8, curl: 0.5, hair: 8, hairLen: 0.025, c: 0x546850, c2: 0x8ca080, sway: 0.02 }, { init: 2 }], // Ceratodictyon spongiosum
  ['sw_fushitsunaga', t('フシツナギ'), t('くびれた節が連なり、水中で青紫に輝く'), 3500, [0.05, 0.2], 0.065, chain, { depth: 2, links: 3, n: 3, fat: 0.36, neck: 0.42, seg: 5, c: 0x541c58, c2: 0x6c70e0 }, {}], // Fushitsunagia catenata
  ['sw_champia', t('ワツナギソウ'), t('透ける管に、輪のような仕切りが並ぶ'), 3000, [0.03, 0.09], 0.045, chain, { depth: 1, links: 4, n: 4, fat: 0.22, neck: 0.92, seg: 4, joint: 0xfce4c8, c: 0xd07074, c2: 0xecac80 }, {}], // Champia parvula
  ['sw_coelarthrum', t('フクロツナギ'), t('赤くふくらんだ袋が、数珠のようにつながる'), 4500, [0.04, 0.14], 0.07, chain, { kind: 'bead', depth: 2, links: 2, n: 3, fat: 0.55, open: 0.7, c: 0xcc1834, c2: 0xf85c60 }, {}], // Coelarthrum opuntia
  ['sw_botryocladia', t('ハナノエダ'), t('枝にぶどうの粒のような赤い小袋がびっしり付く'), 5000, [0.06, 0.2], 0.07, stems, { n: 3, count: 30, item: 'sac', size: 0.11, rise: 0.5, rad: 0.01, c: 0xa81828, c2: 0xe82c44, stemC: 0x741c24 }, {}], // Botryocladia leptopoda
  ['sw_martensia', t('アヤニシキ'), t('扇の縁が精密な格子になり、青く輝く'), 6000, [0.04, 0.12], 0.06, fan, { n: 4, arc: 3.1, net: 3, na: 24, nr: 8, stipe: 0.1, c: 0xd03862, c2: 0x4c8cf4 }, {}], // Martensia jejuensis
  ['sw_vanvoorstia', t('カラゴロモ'), t('葉全体が細かな網でできた、赤いレースの衣'), 5500, [0.05, 0.15], 0.07, fan, { n: 4, arc: 2.8, net: 6, na: 18, nr: 8, lean: 0.7, c: 0xdc2438, c2: 0xfc6c74 }, {}], // Vanvoorstia coccinea
  ['sw_amansia', t('キクヒオドシ'), t('先が渦を巻く葉が、菊の花のように開く'), 5000, [0.04, 0.12], 0.07, crown, { curlTip: true, stipe: 0.42, n: 18, len: 0.55, w: 0.15, rad: 0.025, c: 0x981230, c2: 0xc8344c }, {}], // Amansia rhodantha
  ['sw_digenea', t('マクリ'), t('短い毛が覆うブラシのような枝。昔の虫下し'), 3000, [0.05, 0.2], 0.07, bush, { n: 3, depth: 3, rad: 0.02, hair: 14, hairLen: 0.07, hairW: 0.5, c: 0x503034, c2: 0x94746c, sway: 0.05 }, {}], // Digenea simplex
  ['sw_dulse', t('ダルス'), t('手のひらのように裂ける、北の海の食用紅藻'), 3000, [0.08, 0.35], 0.09, blades, { n: 4, w: 0.7, shape: 'wedge', nx: 8, ny: 10, fingers: 3, split: 0.75, ruffle: 0.035, lean: [0.15, 0.8], c: 0x841030, c2: 0xb42c4c }, {}], // Devaleraea inkyuleei
];
