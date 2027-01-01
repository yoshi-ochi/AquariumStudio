/** 生き物の話のシリーズ（Day）のうち、水槽で撮る小さな魚の回（開発用）。台本は docs/sns/day-20.md */
import { makeTank } from '../sets.js';
import { breathe, dolly, follow, inView, nearGlass } from '../kit.js';
import { anemoneHill, coldRocks, gardenEels } from './scapes.js';

const LIGHT = { on: true, type: 'pendant', color: '#eaf4ff', intensity: 1.0 };
const BLUE = { back: { color: '#0b4f96', alpha: 1 } };
/** 手前のガラスに近く、正面が開けている個体 */
const front = (el, r) => (m, f) => 4 * [-10, 0, 10].filter((q) => inView(f, q, el, r)).length + nearGlass(m, f) * 2;
const near = (id, set, { d, az, el = 8, r = d[0], ...o }) => ({ set, make: () => follow({ id, pick: front(el, r), rel: false, fov: 38, fill: 0.6, d, az, el, ...o }) });
const wide = (set, a, b) => ({ set, cam: breathe(dolly(a, b, 'lin'), 0.003) });
const ask = (at, to) => [
  { at, to, cap: 'ほしい生き物、\nコメントで募集中', size: 78 },
  { at: at + 0.4, to, cap: '水族館をつくるゲーム「アクスタ」', size: 46, y: 590 },
];
const say = (at, to, name, text) => [{ at, to, cap: name, size: name.length > 9 ? 76 : 88 }, { at: at + 1.5, to, cap: text, size: 58, y: 500 }];

export const DAY_FILMS = [
  {
    id: 'd20-dangouo', pre: 25, dur: 20, end: 99, cover: 5,
    sets: () => ({
      a: makeTank({ spec: { shape: 'box', w: 60, h: 36, d: 36 }, look: { back: { color: '#2b7f92', alpha: 1 }, sand: { on: true, type: 'gravel', depth: 0.03 }, light: LIGHT }, water: 'cold', creatures: { dangouo: 10 }, layout: coldRocks, room: { hemi: 1.5 } }),
      b: makeTank({ spec: { shape: 'box', w: 120, h: 50, d: 60 }, look: { ...BLUE, sand: { on: true, type: 'coral', depth: 0.05 }, light: LIGHT }, creatures: { kumadorikaeruankou: 5 }, layout: anemoneHill }),
    }),
    exp: 0.9, grade: { con: 1.1, sat: 1.25 },
    shots: [
      { ...near('dangouo', 'a', { d: [0.2, 0.15], az: [-20, -5] }), d: 3.4 },
      { ...near('dangouo', 'a', { d: [0.13, 0.11], az: [25, 10], el: 12 }), d: 3.2 },
      { ...near('dangouo', 'a', { d: [0.1, 0.12], az: [-35, -15], el: 6 }), d: 3.2 },
      { ...near('kumadorikaeruankou', 'b', { d: [0.34, 0.28], az: [-25, -5] }), d: 3.3 },
      { ...near('kumadorikaeruankou', 'b', { d: [0.24, 0.28], az: [35, 20], el: 5 }), d: 3.3 },
      { ...near('kumadorikaeruankou', 'b', { d: [0.3, 0.42], az: [25, 5], el: 12 }), d: 3.6 },
    ],
    lines: [
      { at: 0.1, to: 3.2, cap: 'くっつく魚と、\n歩く魚', size: 96 },
      ...say(3.6, 9.6, 'ダンゴウオ', 'おなかの吸盤で、\n岩や海藻にくっつく'),
      ...say(10, 16.2, 'クマドリカエルアンコウ', '胸びれで、\n海の底を歩く'),
      ...ask(16.6, 19.8),
    ],
  },
  {
    id: 'd21-haze', pre: 30, dur: 20, end: 99, cover: 9,
    sets: () => ({ a: makeTank({ spec: { shape: 'box', w: 150, h: 60, d: 70 }, look: { ...BLUE, sand: { on: true, type: 'coral', depth: 0.1 }, light: LIGHT }, creatures: { hatatatehaze: 7, amanogawa: 16, yashahaze: 5 }, layout: gardenEels }) }),
    exp: 0.9, grade: { con: 1.1, sat: 1.25 },
    shots: [
      { ...wide('a', { p: [-0.25, 0.4, 1.0], t: [0, 0.27, 0], fov: 42 }, { p: [0.05, 0.36, 0.8], t: [0, 0.27, 0], fov: 42 }), d: 3.2 },
      { ...near('hatatatehaze', 'a', { d: [0.3, 0.24], az: [-20, 10] }), d: 4.4 },
      { ...near('amanogawa', 'a', { d: [0.5, 0.42], az: [20, -5] }), d: 4.4 },
      { ...near('yashahaze', 'a', { d: [0.26, 0.2], az: [-25, 5], el: 10 }), d: 4.4 },
      { ...wide('a', { p: [0.2, 0.34, 0.75], t: [0, 0.27, 0], fov: 42 }, { p: [-0.1, 0.38, 1.0], t: [0, 0.27, 0], fov: 42 }), d: 3.6 },
    ],
    lines: [
      { at: 0.1, to: 3, cap: '南の海の、\n小さな3種', size: 96 },
      ...say(3.3, 7.5, 'ハタタテハゼ', '長い背びれを、\n旗のように立てる'),
      ...say(7.7, 11.9, 'アマノガワテンジクダイ', 'オスが口の中で、\n卵と子を守る'),
      ...say(12.1, 16.3, 'ヤシャハゼ', 'テッポウエビと、\n同じ巣穴で暮らす'),
      ...ask(16.6, 19.8),
    ],
  },
];
