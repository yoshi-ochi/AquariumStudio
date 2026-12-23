import { t } from '../i18n/i18n.js';
import { blades, fan, ribbon } from './seaweedSheets.js';
import { bush } from './seaweedBush.js';
import { stems } from './seaweedSpecial.js';

/**
 * 構造色の海藻（見る角度で色が変わる）。列の意味は seaweedGreen.js と同じ。
 * iri（floraKit.js の Unit.sheen）：nm 正面から見た反射の波長、k 強さ（どちらも [根元, 先]）、
 *   grain 粒の度合い（細胞の中の虹色体は点々と、多層のクチクラは 0）、on 光る所を塗った色（縁・帯・房だけが光る種）、low 負にすると光る所が細く締まる
 */
export default [
  ['sw_kujakukeyari', t('クジャクケヤリ'), t('枝先の毛の房が、孔雀の羽のように緑に輝く褐藻'), 8000, [0.08, 0.35], 0.09, stems, { n: 4, count: 22, item: 'tuft', size: 0.17, rise: 0.85, rad: 0.009, from: 0.2, hairs: 13, c: 0x5a4020, c2: 0x6c6a34, iri: { nm: [530, 548], k: [0.95, 1], grain: 0.35, on: 0x6c6a34 }, sway: 0.13 }, { init: 2 }], // Sporochnus dotyi
  ['sw_kokeibara', t('コケイバラ'), t('とげのある枝が絡む小さな塊。水中で青紫に光る紅藻'), 5000, [0.03, 0.08], 0.075, bush, { n: 7, depth: 3, rad: 0.034, seg: 5, spread: 1.3, open: 0.9, up: 0.1, spike: 3, spikeLen: 0.06, c: 0x3a1a3c, c2: 0x5c2c5c, iri: { nm: [462, 486], k: [0.35, 1.5], grain: 0.2 }, sway: 0.02 }, { init: 3 }], // Hypnea pannosa
  ['sw_zigami', t('ジガミグサ'), t('扇の葉に、青緑に光る帯が何本も並ぶ褐藻'), 5500, [0.08, 0.3], 0.1, fan, { n: 5, arc: 2.5, na: 15, nr: 12, split: 5, lean: 0.55, stipe: 0.08, cup: 0.22, ruffle: 0.035, zone: 0x3e4a2c, c: 0x6a4c1c, c2: 0x94742c, iri: { nm: [505, 522], k: [0.8, 0.95], grain: 0.15, on: 0x3e4a2c } }, { init: 2 }], // Stypopodium zonale
  ['sw_cyanoloma', t('ディクティオタ・キアノロマ'), t('二又の帯の縁だけが、青いネオンのように光る褐藻'), 6000, [0.05, 0.18], 0.07, ribbon, { n: 6, depth: 3, w: 0.075, open: 0.42, margin: 0x2c5a6c, c: 0x6c6a22, c2: 0x9c9a44, iri: { nm: [484, 490], k: [0.8, 1.1], grain: 0.3, on: 0x2c5a6c, low: -0.8 } }, {}], // Dictyota cyanoloma
  ['sw_rainbowwrack', t('レインボーラック'), t('暗い所ほど青緑に輝く、とげの茂った褐藻。オパールと同じしくみ'), 8000, [0.12, 0.6], 0.12, bush, { n: 5, depth: 4, rad: 0.013, seg: 4, open: 0.55, up: 0.3, hair: 8, hairLen: 0.055, hairW: 1.1, c: 0x4a3814, c2: 0x5e5426, iri: { nm: [480, 512], k: [0.35, 1.5], grain: 0.4 }, sway: 0.1 }, { init: 2, max: 120 }], // Ericaria selaginoides
  ['sw_irishmoss', t('アイリッシュモス'), t('扇に分かれる紅藻。若い枝先だけが青く光る'), 4500, [0.05, 0.18], 0.075, ribbon, { n: 6, depth: 4, w: 0.085, open: 0.4, taper: 0.93, belly: 1.15, ruffle: 0.006, c: 0x3c1020, c2: 0x5c2034, iri: { nm: [470, 478], k: [-0.9, 1.3] }, sway: 0.05 }, {}], // Chondrus crispus
  ['sw_rainbowleaf', t('レインボーリーフ'), t('油膜のように、青から紫へ色が移る大きな紅藻の葉'), 7000, [0.12, 0.45], 0.13, blades, { n: 4, w: 0.52, shape: 'drop', nx: 8, ny: 14, ruffle: 0.035, waves: 3, stipe: 0.1, bend: 0.35, lean: [0.15, 0.75], c: 0x34101f, c2: 0x4c1a2c, iri: { nm: [530, 486], k: [0.55, 0.95] } }, { init: 2 }], // Mazzaella splendens
  ['sw_drachiella', t('ドラキエラ'), t('薄い扇の葉が、鮮やかな青と紫に輝く紅藻'), 7000, [0.04, 0.12], 0.075, fan, { n: 6, arc: 2.7, na: 16, nr: 7, split: 4, lean: 0.75, stipe: 0.14, wavy: 0.12, ruffle: 0.045, cup: 0.25, c: 0x6c1438, c2: 0x9c2450, iri: { nm: [456, 480], k: [0.5, 1.2], grain: 0.25 } }, {}], // Drachiella spectabilis
  ['sw_chondria', t('コンドリア・コエルレスケンス'), t('細い枝が、青緑のトルコ石の色に光る小さな紅藻'), 5500, [0.03, 0.09], 0.05, bush, { n: 6, depth: 3, rad: 0.016, seg: 5, open: 0.45, up: 0.3, curl: 0.8, point: 0.4, c: 0x4a2c30, c2: 0x6c5440, iri: { nm: [492, 508], k: [0.4, 1.4], grain: 0.2 }, sway: 0.08 }, { init: 4 }], // Chondria coerulescens
];
