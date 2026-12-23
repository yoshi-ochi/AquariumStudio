import { t } from '../i18n/i18n.js';
import { blades, fan, ribbon } from './seaweedSheets.js';
import { threads, plume } from './seaweedBush.js';
import { bubbles, lump, chain, crust } from './seaweedRound.js';
import { stems, crown, creep } from './seaweedSpecial.js';

/**
 * 緑藻。1行 = [id, 名前, 説明, 値段, 高さ[最小, 最大] m, 間隔 m, 形, 形の値, 群生の設定]
 * 学名は行末のコメント。小さな種は水槽で見えるよう実物より少し大きくしている。
 */
export default [
  ['sw_valonia', t('オオバロニア'), t('1個の細胞が真珠のように光る球になる緑藻'), 3500, [0.02, 0.06], 0.035, bubbles, { n: 4, R: 0.42, spread: 0.9, c: 0x1f6a4a, c2: 0x3c9a78, gloss: 0.8 }, { init: 3 }], // Valonia ventricosa
  ['sw_dictyosphaeria', t('キッコウグサ'), t('亀の甲のような細胞が並ぶ、中空の緑の塊'), 2500, [0.03, 0.1], 0.07, lump, { facet: 0.85, detail: 2, wrinkle: 0.3, c: 0x5c9c34, c2: 0xa4d860 }, {}], // Dictyosphaeria cavernosa
  ['sw_boergesenia', t('マガタマモ'), t('勾玉のように曲がった、透き通る緑の袋が束になる'), 3000, [0.025, 0.07], 0.03, bubbles, { kind: 'club', n: 7, c: 0x94c450, c2: 0xc8e488 }, { init: 4 }], // Boergesenia forbesii
  ['sw_bornetella', t('ミズタマ'), t('短い柄の先に水玉のような球が乗る緑藻'), 3000, [0.02, 0.05], 0.03, bubbles, { kind: 'stalk', n: 6, R: 0.2, c: 0x8cd070, c2: 0xe4f4d8 }, { init: 5 }], // Bornetella sphaerica
  ['sw_neomeris', t('フデノホ'), t('根元は石灰で白く、先は緑。筆の穂先のような姿'), 3000, [0.03, 0.07], 0.025, stems, { n: 7, count: 40, item: 'spine', size: 0.16, rad: 0.05, from: 0.05, rise: 0.9, c: 0xe8eee0, c2: 0x58b040, stemC: 0xe4ece0, topTuft: 0.18, topC: 0x58b040 }, { init: 4 }], // Neomeris annulata
  ['sw_halicoryne', t('イソスギナ'), t('節ごとに枝が輪になって生え、陸のスギナにそっくり'), 3000, [0.04, 0.1], 0.035, stems, { n: 4, count: 56, whorl: 8, item: 'spine', size: 0.17, rad: 0.018, rise: 0.35, c: 0xc4d8b4, c2: 0x7cbc6c, stemC: 0xd0dcc8 }, { init: 4 }], // Halicoryne wrightii
  ['sw_chamaedoris', t('タンポヤリ'), t('長い柄の先に網目の冠。稽古の槍のような緑藻'), 4500, [0.06, 0.18], 0.06, crown, { mesh: 0.22, stipe: 0.72, rings: 6, rad: 0.022, c: 0x285c2c, c2: 0x48983c }, {}], // Chamaedoris orientalis
  ['sw_anadyomene', t('ウキオリソウ'), t('葉脈が浮き出た、透けるような小さな扇'), 3000, [0.03, 0.09], 0.05, fan, { n: 4, arc: 2.8, na: 16, c: 0x6cc43c, c2: 0x94dc50, vein: 0x2c741c, stipe: 0.06, lean: 0.8 }, {}], // Anadyomene wrightii
  ['sw_boodlea', t('アオモグサ'), t('細い糸が絡み合い、ふかふかの塊になる'), 2000, [0.03, 0.1], 0.07, threads, { n: 0, tangle: 420, c: 0x54a43c, c2: 0x9cd868, spread: 0.9, rad: 0.006 }, {}], // Boodlea coacta
  ['sw_codium_minus', t('タマミル'), t('ビロードの手ざわりをした、まん丸のミル'), 2500, [0.02, 0.06], 0.055, bubbles, { n: 1, R: 0.5, sq: 0.9, smooth: true, c: 0x1c4620, c2: 0x2c642c, gloss: 0.1 }, { init: 2 }], // Codium minus
  ['sw_codium_lucasii', t('ハイミル'), t('岩をはって広がる、しわの寄った深緑のミル'), 2500, [0.02, 0.04], 0.09, crust, { R: 2, thick: 0.22, wrinkle: 0.3, rings: 6, c: 0x14381a, c2: 0x2e5e2c }, {}], // Codium lucasii
  ['sw_codium_latum', t('ヒラミル'), t('手のひらのように平たく広がるミル'), 3000, [0.1, 0.4], 0.09, ribbon, { n: 3, depth: 3, w: 0.17, open: 0.5, belly: 1.12, taper: 0.95, lean: 0.4, c: 0x214e22, c2: 0x3c7830 }, { init: 2 }], // Codium latum
  ['sw_udotea', t('ハゴロモ'), t('同心円の模様が入る、和扇のような石灰質の葉'), 3500, [0.03, 0.1], 0.05, fan, { n: 3, arc: 2.5, nr: 8, c: 0xa4c088, c2: 0xd4e4bc, zone: 0x7c9c70, stipe: 0.22 }, {}], // Udotea orientalis
  ['sw_avrainvillea', t('コテングノハウチワ'), t('天狗のうちわのような、厚いフェルト質の葉'), 3500, [0.05, 0.15], 0.06, fan, { n: 2, arc: 2.9, c: 0x1a3a20, c2: 0x3c5c34, stipe: 0.3, stipeR: 0.03, round: 0.2, ruffle: 0.05 }, { init: 2 }], // Avrainvillea erecta
  ['sw_rhipidosiphon', t('ヒメイチョウ'), t('糸のような柄にイチョウの葉が付く、小さな緑藻'), 3500, [0.015, 0.035], 0.025, fan, { n: 8, arc: 1.7, na: 8, nr: 3, stipe: 0.35, round: -0.06, lean: 0.9, c: 0x58b838, c2: 0x9ce060 }, { init: 5 }], // Rhipidosiphon javensis
  ['sw_chlorodesmis', t('マユハキモ'), t('蛍光緑の細い糸が束になる、化粧ばけのような緑藻'), 3500, [0.05, 0.15], 0.05, threads, { n: 44, c: 0x2ca428, c2: 0x8cf050, rad: 0.005, spread: 0.36, wave: 0.05 }, {}], // Chlorodesmis fastigiata
  ['sw_bryopsis', t('ハネモ'), t('小枝が左右にそろって並ぶ、鳥の羽根のような緑藻'), 2000, [0.03, 0.12], 0.045, plume, { n: 5, count: 14, len: 0.24, angle: 1.1, w: 0.009, c: 0x1a6828, c2: 0x48ac48 }, {}], // Bryopsis plumosa
  ['sw_caulerpa_brachypus', t('ヘライワヅタ'), t('縁がぎざぎざのへら形の葉を、はう茎から立てる'), 2500, [0.04, 0.1], 0.045, creep, { kind: 'blade', n: 4, w: 0.2, teeth: 0.35, c: 0x3c8c24, c2: 0x78c83c }, { wall: false, init: 5, link: { r: 0.0018, color: 0x3c7c24, k: 1, range: 1.7, lift: 0.002 } }], // Caulerpa brachypus
  ['sw_caulerpa_okamurae', t('フサイワヅタ'), t('こん棒形の小枝が房になる、温帯の代表的なイワヅタ'), 2500, [0.04, 0.12], 0.045, creep, { kind: 'grape', count: 26, R: 0.055, long: 1.9, off: 0.05, c: 0x388c24, c2: 0x7cc840 }, { wall: false, init: 5, link: { r: 0.0018, color: 0x3c7c24, k: 1, range: 1.7, lift: 0.002 } }], // Caulerpa okamurae
  ['sw_caulerpa_peltata', t('タカツキヅタ'), t('高杯のような円い盤がいくつも付くイワヅタ'), 3000, [0.03, 0.07], 0.035, creep, { kind: 'disc', count: 10, R: 0.14, off: 0.1, c: 0x489c2c, c2: 0x94d850 }, { wall: false, init: 6, link: { r: 0.0016, color: 0x3c7c24, k: 1, range: 1.7, lift: 0.002 } }], // Caulerpa chemnitzia var. peltata
  ['sw_ulva_conglobata', t('ボタンアオサ'), t('小さな葉が重なり、牡丹の花のように丸く育つ'), 1500, [0.03, 0.07], 0.05, blades, { n: 16, w: 0.85, shape: 'round', ruffle: 0.09, lean: [0.2, 1.25], ny: 6, vary: 0.4, c: 0x44ac2c, c2: 0x8ce458 }, {}], // Ulva conglobata
  ['sw_ulva_prolifera', t('スジアオノリ'), t('細い管が何度も枝分かれする、香りのよい青のり'), 2000, [0.1, 0.5], 0.07, threads, { n: 18, c: 0x54a82c, c2: 0xa4e050, rad: 0.0032, spread: 0.26, wave: 0.09, pts: 8, droop: 0.15, twig: 3, twigLen: 0.12, sway: 0.2 }, {}], // Ulva prolifera
  ['sw_ulva_intestinalis', t('ボウアオノリ'), t('腸のようにところどころふくらむ、中空の青のり'), 1500, [0.08, 0.35], 0.06, chain, { depth: 0, links: 6, n: 8, irregular: true, fat: 0.3, neck: 0.86, spread: 0.45, seg: 5, c: 0x70b82c, c2: 0xb4e458, sway: 0.16 }, {}], // Ulva intestinalis
  ['sw_monostroma', t('ヒトエグサ'), t('透けるほど薄い一層の葉。佃煮の原料になる'), 1500, [0.03, 0.12], 0.055, blades, { n: 6, w: 0.78, ruffle: 0.075, waves: 4, lean: [0.15, 0.9], c: 0x98d854, c2: 0xccf484, ao: 0.75 }, {}], // Monostroma nitidum
  ['sw_chaetomorpha', t('フトジュズモ'), t('大きな細胞が数珠のように連なり、らせんに巻く'), 2500, [0.06, 0.2], 0.045, threads, { n: 14, beads: true, pts: 16, coil: 0.035, c: 0x185834, c2: 0x3c8c50, rad: 0.012 }, {}], // Chaetomorpha spiralis
];
