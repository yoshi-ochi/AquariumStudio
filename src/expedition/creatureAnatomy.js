import { PHOTO_ANATOMY } from './creatureAnatomyPhoto.js';
import { PHOTO_ANATOMY_2 } from './creatureAnatomyPhoto2.js';
import { PHOTO_ANATOMY_3 } from './creatureAnatomyPhoto3.js';
import { PHOTO_ANATOMY_4 } from './creatureAnatomyPhoto4.js';
import { PHOTO_ANATOMY_5 } from './creatureAnatomyPhoto5.js';
import { PHOTO_ANATOMY_6 } from './creatureAnatomyPhoto6.js';
import { PHOTO_ANATOMY_7 } from './creatureAnatomyPhoto7.js';
import { PHOTO_ANATOMY_8 } from './creatureAnatomyPhoto8.js';
import { PHOTO_ANATOMY_9 } from './creatureAnatomyPhoto9.js';
import { PHOTO_ANATOMY_10 } from './creatureAnatomyPhoto10.js';
import { PHOTO_ANATOMY_11 } from './creatureAnatomyPhoto11.js';
import { PHOTO_ANATOMY_12 } from './creatureAnatomyPhoto12.js';
import { PHOTO_ANATOMY_13 } from './creatureAnatomyPhoto13.js';
import { PHOTO_ANATOMY_14 } from './creatureAnatomyPhoto14.js';
import { PHOTO_ANATOMY_15 } from './creatureAnatomyPhoto15.js';
import { PHOTO_ANATOMY_16 } from './creatureAnatomyPhoto16.js';
import { PHOTO_ANATOMY_17 } from './creatureAnatomyPhoto17.js';
import { PHOTO_ANATOMY_18 } from './creatureAnatomyPhoto18.js';
import { PHOTO_ANATOMY_19 } from './creatureAnatomyPhoto19.js';
import { PHOTO_ANATOMY_20 } from './creatureAnatomyPhoto20.js';
import { PHOTO_ANATOMY_21 } from './creatureAnatomyPhoto21.js';
import { PHOTO_ANATOMY_22 } from './creatureAnatomyPhoto22.js';
import { PHOTO_ANATOMY_23 } from './creatureAnatomyPhoto23.js';
import { PHOTO_ANATOMY_24 } from './creatureAnatomyPhoto24.js';
import { PHOTO_ANATOMY_25 } from './creatureAnatomyPhoto25.js';
import { PHOTO_ANATOMY_26 } from './creatureAnatomyPhoto26.js';
import { PHOTO_ANATOMY_28 } from './creatureAnatomyPhoto28.js';
import { PHOTO_ANATOMY_29 } from './creatureAnatomyPhoto29.js';
import { PHOTO_ANATOMY_30 } from './creatureAnatomyPhoto30.js';
import { PHOTO_ANATOMY_31 } from './creatureAnatomyPhoto31.js';
import { PHOTO_ANATOMY_32 } from './creatureAnatomyPhoto32.js';
import { PHOTO_ANATOMY_33 } from './creatureAnatomyPhoto33.js';
import { PHOTO_ANATOMY_34 } from './creatureAnatomyPhoto34.js';
import { PHOTO_ANATOMY_36 } from './creatureAnatomyPhoto36.js';
import { PHOTO_ANATOMY_37 } from './creatureAnatomyPhoto37.js';
import { PHOTO_ANATOMY_38 } from './creatureAnatomyPhoto38.js';
import { PHOTO_ANATOMY_39 } from './creatureAnatomyPhoto39.js';
import { PHOTO_ANATOMY_41 } from './creatureAnatomyPhoto41.js';
import { PHOTO_ANATOMY_42 } from './creatureAnatomyPhoto42.js';
import { PHOTO_ANATOMY_43 } from './creatureAnatomyPhoto43.js';
import { PHOTO_ANATOMY_44 } from './creatureAnatomyPhoto44.js';
import { PHOTO_ANATOMY_45 } from './creatureAnatomyPhoto45.js';
import { PHOTO_ANATOMY_60 } from './creatureAnatomyPhoto60.js';
import { PHOTO_ANATOMY_61 } from './creatureAnatomyPhoto61.js';
import { PHOTO_ANATOMY_62 } from './creatureAnatomyPhoto62.js';
import { PHOTO_ANATOMY_63 } from './creatureAnatomyPhoto63.js';
import { PHOTO_ANATOMY_64 } from './creatureAnatomyPhoto64.js';
import { PHOTO_ANATOMY_65 } from './creatureAnatomyPhoto65.js';
import { PHOTO_ANATOMY_66 } from './creatureAnatomyPhoto66.js';
import { PHOTO_ANATOMY_67 } from './creatureAnatomyPhoto67.js';
import { PHOTO_ANATOMY_68 } from './creatureAnatomyPhoto68.js';
import { PHOTO_ANATOMY_69 } from './creatureAnatomyPhoto69.js';
import { PHOTO_ANATOMY_70 } from './creatureAnatomyPhoto70.js';
import { PHOTO_ANATOMY_71 } from './creatureAnatomyPhoto71.js';
import { PHOTO_ANATOMY_81 } from './creatureAnatomyPhoto81.js';
import { PHOTO_ANATOMY_81B } from './creatureAnatomyPhoto81b.js';
import { PHOTO_ANATOMY_81C } from './creatureAnatomyPhoto81c.js';
import { PHOTO_ANATOMY_81D } from './creatureAnatomyPhoto81d.js';
import { PHOTO_ANATOMY_81E } from './creatureAnatomyPhoto81e.js';
import { PHOTO_ANATOMY_89 } from './creatureAnatomyPhoto89.js';
import { PHOTO_ANATOMY_90 } from './creatureAnatomyPhoto90.js';

/**
 * 実物の真横写真からトレースした、種ごとの頂点データ（写真上のピクセル座標）。
 * stations: 頭から尾へ並ぶ縦の列。各列は [背, 上, 中, 下, 腹] の5頂点で、帯の境目は列に一致させる。
 * paint: 列と列の間の色（body / mark）、depth: 列ごとの体の半幅（全長比・推定）。
 * fins: base（根元）→ outer（不透明の外縁）→ clear（透ける膜の外縁）の同数の点列。rim は外側の黒い縁の割合、
 * lift があるひれは左右一対で、根元を体表に付け、先端を lift だけ体から離す。
 */
export const ANATOMY = {
  // 出典: Wikimedia Commons「Common clownfish.jpg」（Janderk / パブリックドメイン）。座標は幅 960px 換算
  kakure: {
    photo: { origin: [174, 174], slope: 0.043, length: 472 },
    snout: [174, 175],
    stations: [
      [[180, 157], [176, 166], [175, 177], [177, 190], [183, 203]],
      [[188, 146], [187, 160], [186, 177], [187, 194], [190, 210]],
      [[198, 137], [200, 155], [201, 177], [200, 198], [200, 216]],
      [[219, 128], [246, 150], [255, 179], [250, 205], [227, 227]], // 白帯1 前縁
      [[235, 119], [262, 143], [272, 175], [267, 202], [245, 233]],
      [[253, 111], [279, 137], [290, 172], [284, 198], [263, 240]], // 白帯1 後縁
      [[276, 101], [296, 128], [305, 168], [300, 202], [278, 247]],
      [[308, 85], [318, 120], [322, 165], [318, 205], [295, 255]], // 腹の最下点
      [[350, 80], [348, 120], [330, 165], [335, 210], [340, 253]],
      [[388, 80], [375, 124], [336, 165], [352, 215], [380, 251]], // 白帯2 前縁
      [[404, 84], [397, 132], [375, 180], [384, 222], [408, 250]],
      [[420, 88], [418, 140], [414, 198], [416, 228], [438, 258]], // 白帯2 後縁
      [[445, 97], [447, 140], [446, 190], [447, 222], [460, 252]],
      [[470, 108], [476, 140], [478, 180], [476, 215], [480, 245]],
      [[505, 135], [500, 155], [500, 183], [500, 210], [505, 233]],
      [[530, 156], [523, 170], [521, 187], [523, 205], [530, 221]], // 白帯3 前縁
      [[560, 154], [547, 167], [542, 185], [543, 205], [548, 227]],
      [[593, 148], [572, 165], [564, 182], [563, 206], [567, 234]], // 白帯3 後縁（尾びれの付け根）
    ],
    paint: ['body', 'body', 'body', 'body', 'mark', 'mark', 'body', 'body', 'body', 'body', 'mark', 'mark', 'body', 'body', 'body', 'body', 'mark', 'mark'],
    // 後端は厚み 0 にして尾びれへ閉じる
    depth: [0.035, 0.052, 0.07, 0.085, 0.09, 0.095, 0.093, 0.09, 0.086, 0.08, 0.07, 0.06, 0.052, 0.045, 0.033, 0.022, 0.012, 0],
    fins: [
      { base: [[308, 88], [330, 87], [350, 86], [370, 85], [388, 83]], outer: [[307, 78], [321, 56], [345, 53], [376, 62], [388, 78]], rim: 0 },
      {
        base: [[428, 95], [445, 102], [465, 114], [490, 128], [510, 144], [525, 155], [532, 160]],
        outer: [[431, 88], [448, 81], [470, 83], [493, 91], [516, 104], [531, 124], [533, 152]],
        clear: [[431, 86], [450, 76], [472, 77], [497, 84], [522, 96], [542, 116], [544, 152]],
        rim: 0.2,
      },
      {
        base: [[438, 254], [460, 248], [480, 240], [500, 231], [518, 222], [528, 217]],
        outer: [[444, 266], [462, 275], [485, 277], [508, 268], [524, 251], [528, 224]],
        clear: [[446, 272], [464, 282], [488, 284], [512, 276], [532, 254], [534, 224]],
        rim: 0.25,
      },
      {
        base: [[593, 148], [580, 158], [570, 170], [564, 182], [563, 198], [564, 216], [567, 234]],
        outer: [[593, 148], [630, 141], [647, 160], [648, 190], [630, 232], [596, 248], [567, 234]],
        clear: [[593, 148], [636, 134], [655, 155], [656, 190], [638, 238], [600, 255], [567, 234]],
        rim: 0.13,
      },
      {
        base: [[294, 251], [305, 251], [316, 251], [327, 250], [338, 250], [349, 250], [360, 249]],
        outer: [[294, 258], [299, 285], [311, 307], [334, 316], [356, 307], [367, 281], [360, 261]],
        rim: 0.27, lift: 0.03,
      },
      {
        base: [[305, 195], [304, 204], [303, 212], [303, 221], [302, 230], [301, 238], [300, 247]],
        outer: [[305, 195], [340, 166], [372, 174], [388, 208], [372, 243], [325, 258], [300, 247]],
        rim: 0.09, lift: 0.034, hex: 0xf4a51f,
      },
    ],
    eye: { at: [228, 162], ring: 0.021, pupil: 0.0127, iris: 0xc9791a },
    mouth: [[175, 178], [188, 180]],
  },
  // 出典: Wikimedia Commons「Beryx splendens India.JPG」（Renju Ravi / CC BY 3.0）
  kinmedai: {
    photo: { origin: [24, 162], slope: 0.052, length: 876 },
    snout: [24, 162],
    rows: ['body', 'body', 'belly', 'belly'],
    stations: [
      [[36, 150], [30, 156], [28, 164], [30, 172], [36, 180]],
      [[72, 102], [72, 130], [72, 165], [72, 200], [72, 234]],
      [[120, 74], [120, 115], [120, 170], [120, 230], [120, 282]],
      [[204, 48], [204, 105], [204, 175], [204, 245], [204, 306]],
      [[300, 54], [300, 110], [300, 185], [300, 260], [300, 324]],
      [[408, 74], [408, 125], [408, 195], [408, 270], [408, 338]],
      [[516, 114], [516, 150], [516, 200], [516, 255], [516, 306]],
      [[624, 156], [624, 175], [624, 200], [624, 225], [624, 250]],
      [[720, 162], [720, 180], [720, 198], [720, 216], [720, 234]],
    ],
    depth: [0.025, 0.05, 0.068, 0.075, 0.072, 0.06, 0.04, 0.02, 0],
    fins: [
      { base: [[340, 62], [390, 72], [440, 88], [490, 108]], outer: [[345, 56], [420, 46], [510, 48], [492, 104]] },
      { base: [[408, 334], [470, 316], [530, 292], [560, 276]], outer: [[405, 342], [470, 338], [555, 308], [565, 280]] },
      {
        base: [[720, 162], [720, 171], [720, 180], [720, 189], [720, 198], [720, 207], [720, 216], [720, 225], [720, 234]],
        outer: [[720, 162], [800, 150], [900, 140], [830, 172], [770, 200], [820, 232], [872, 262], [800, 250], [720, 234]],
      },
      { base: [[290, 316], [303, 319], [316, 322], [330, 325]], outer: [[295, 322], [310, 342], [340, 345], [335, 328]], lift: 0.02 },
      { base: [[250, 220], [250, 230], [250, 241], [250, 251], [250, 262]], outer: [[250, 220], [300, 225], [330, 250], [290, 275], [250, 262]], lift: 0.02 },
    ],
    eye: { at: [106, 144], ring: 0.045, pupil: 0.024, iris: 0xf0c23c },
    mouth: [[28, 165], [70, 178]],
  },
  // 出典: Wikimedia Commons「Pleurogrammus azonus - National Museum of Nature and Science, Tokyo - DSC06893.JPG」（Daderot / CC0）
  hokke: {
    photo: { origin: [48, 204], slope: -0.053, length: 886 },
    snout: [48, 205],
    rows: ['body', 'body', 'belly', 'belly'],
    paint: ['body', 'body', 'body', 'saddle', 'body', 'saddle', 'body', 'saddle', 'body'],
    stations: [
      [[60, 190], [56, 198], [52, 205], [54, 212], [60, 224]],
      [[96, 164], [96, 190], [96, 212], [96, 232], [96, 246]],
      [[180, 134], [180, 170], [180, 210], [180, 245], [180, 264]],
      [[264, 118], [264, 160], [264, 205], [264, 245], [264, 270]],
      [[360, 106], [360, 150], [360, 195], [360, 240], [360, 270]],
      [[480, 107], [480, 145], [480, 185], [480, 225], [480, 254]],
      [[600, 122], [600, 150], [600, 178], [600, 208], [600, 234]],
      [[696, 134], [696, 152], [696, 170], [696, 190], [696, 210]],
      [[780, 144], [780, 154], [780, 165], [780, 176], [780, 186]],
    ],
    depth: [0.018, 0.035, 0.05, 0.055, 0.055, 0.05, 0.038, 0.022, 0],
    fins: [
      { base: [[264, 122], [360, 110], [480, 111], [600, 126], [696, 138], [750, 143]], outer: [[262, 106], [300, 78], [420, 84], [564, 102], [700, 125], [748, 140]] },
      { base: [[480, 250], [540, 240], [600, 230], [660, 216], [720, 198]], outer: [[490, 262], [530, 270], [620, 250], [690, 222], [730, 203]] },
      {
        base: [[780, 144], [780, 149], [780, 155], [780, 160], [780, 165], [780, 170], [780, 176], [780, 181], [780, 186]],
        outer: [[780, 144], [860, 110], [934, 90], [880, 130], [850, 160], [880, 190], [930, 220], [850, 205], [780, 186]],
      },
      { base: [[300, 266], [310, 266], [320, 266], [330, 266]], outer: [[302, 272], [315, 330], [325, 360], [335, 290]], lift: 0.018 },
      { base: [[246, 210], [247, 222], [248, 234], [250, 246], [252, 258]], outer: [[246, 210], [320, 204], [375, 205], [360, 270], [300, 292]], lift: 0.02 },
    ],
    eye: { at: [114, 182], ring: 0.019, pupil: 0.012, iris: 0x8a7a50 },
    mouth: [[52, 210], [80, 218]],
  },
  // 出典: Wikimedia Commons「FMIB 52974 Sebastes marmoratus.jpeg」（James Carson Brevoort / パブリックドメイン）
  kasago: {
    photo: { origin: [66, 246], slope: -0.028, length: 824 },
    snout: [68, 246],
    rows: ['body', 'body', 'body', 'belly'],
    paint: ['body', 'body', 'body', 'body', 'body', 'saddle', 'body', 'saddle', 'body'],
    stations: [
      [[90, 198], [84, 220], [78, 246], [80, 270], [90, 296]],
      [[132, 162], [132, 205], [132, 248], [132, 280], [132, 304]],
      [[192, 138], [192, 190], [192, 245], [192, 290], [192, 316]],
      [[264, 108], [264, 175], [264, 240], [264, 295], [264, 328]],
      [[360, 102], [360, 170], [360, 235], [360, 295], [360, 333]],
      [[480, 102], [480, 165], [480, 230], [480, 285], [480, 328]],
      [[600, 114], [600, 165], [600, 225], [600, 270], [600, 300]],
      [[684, 150], [684, 180], [684, 225], [684, 258], [684, 282]],
      [[750, 192], [750, 208], [750, 227], [750, 245], [750, 262]],
    ],
    depth: [0.025, 0.045, 0.06, 0.072, 0.075, 0.07, 0.055, 0.03, 0],
    fins: [
      { base: [[272, 112], [330, 106], [400, 106], [480, 106], [560, 112], [620, 128], [680, 154], [735, 186]], outer: [[264, 100], [300, 48], [336, 40], [420, 46], [520, 64], [596, 98], [690, 112], [750, 180]] },
      { base: [[590, 298], [620, 292], [650, 286], [680, 278], [705, 272]], outer: [[600, 310], [636, 372], [680, 345], [726, 310], [718, 278]] },
      {
        base: [[750, 192], [750, 201], [750, 210], [750, 218], [750, 227], [750, 236], [750, 245], [750, 253], [750, 262]],
        outer: [[750, 192], [820, 150], [880, 130], [893, 200], [890, 260], [870, 325], [810, 305], [770, 280], [750, 262]],
      },
      { base: [[372, 328], [395, 329], [420, 330], [440, 330]], outer: [[372, 336], [420, 404], [462, 388], [445, 334]], lift: 0.02, hex: 0xb04a3a },
      { base: [[310, 205], [308, 235], [306, 265], [305, 295], [305, 320], [306, 340]], outer: [[310, 205], [362, 178], [424, 220], [450, 285], [400, 372], [306, 342]], lift: 0.024, hex: 0xe0a040 },
    ],
    eye: { at: [142, 180], ring: 0.029, pupil: 0.013, iris: 0xe8d8b0 },
    mouth: [[68, 262], [110, 268]],
  },
  // 出典: Wikimedia Commons「Epinephelus lanceolatus by OpenCage.jpg」（OpenCage / CC BY-SA 2.5）
  tamakai: {
    photo: { origin: [86, 480], slope: 0.095, length: 812 },
    snout: [88, 482],
    rows: ['body', 'body', 'body', 'belly'],
    stations: [
      [[102, 450], [96, 464], [92, 482], [94, 496], [100, 510]],
      [[156, 428], [156, 470], [156, 510], [156, 535], [156, 552]],
      [[240, 410], [240, 465], [240, 525], [240, 570], [240, 600]],
      [[336, 398], [336, 465], [336, 540], [336, 595], [336, 632]],
      [[456, 408], [456, 475], [456, 550], [456, 605], [456, 642]],
      [[564, 438], [564, 490], [564, 550], [564, 600], [564, 632]],
      [[648, 480], [648, 510], [648, 545], [648, 580], [648, 604]],
      [[720, 498], [720, 518], [720, 540], [720, 562], [720, 582]],
    ],
    depth: [0.04, 0.075, 0.1, 0.115, 0.115, 0.09, 0.05, 0],
    fins: [
      { base: [[336, 402], [400, 406], [470, 418], [540, 436], [610, 464], [670, 490]], outer: [[330, 392], [396, 372], [480, 384], [600, 382], [690, 402], [730, 468]] },
      { base: [[590, 618], [620, 608], [650, 598], [680, 590]], outer: [[600, 640], [640, 655], [680, 640], [690, 598]] },
      {
        base: [[720, 498], [720, 508], [720, 519], [720, 529], [720, 540], [720, 550], [720, 561], [720, 571], [720, 582]],
        outer: [[720, 498], [792, 450], [860, 440], [895, 500], [898, 560], [890, 582], [830, 600], [770, 595], [720, 582]],
      },
      { base: [[330, 628], [345, 630], [360, 632], [375, 634]], outer: [[335, 636], [340, 680], [385, 690], [390, 640]], lift: 0.025 },
      { base: [[276, 540], [274, 552], [272, 565], [270, 578], [268, 590], [266, 600]], outer: [[276, 540], [340, 540], [375, 565], [360, 620], [300, 632], [266, 600]], lift: 0.03 },
    ],
    eye: { at: [132, 458], ring: 0.02, pupil: 0.011, iris: 0x8a7a50 },
    mouth: [[92, 492], [130, 506]],
  },
  ...PHOTO_ANATOMY,
  ...PHOTO_ANATOMY_2,
  ...PHOTO_ANATOMY_3,
  ...PHOTO_ANATOMY_4,
  ...PHOTO_ANATOMY_5,
  ...PHOTO_ANATOMY_6,
  ...PHOTO_ANATOMY_7,
  ...PHOTO_ANATOMY_8,
  ...PHOTO_ANATOMY_9,
  ...PHOTO_ANATOMY_10,
  ...PHOTO_ANATOMY_11,
  ...PHOTO_ANATOMY_12,
  ...PHOTO_ANATOMY_13,
  ...PHOTO_ANATOMY_14,
  ...PHOTO_ANATOMY_15,
  ...PHOTO_ANATOMY_16,
  ...PHOTO_ANATOMY_17,
  ...PHOTO_ANATOMY_18,
  ...PHOTO_ANATOMY_19,
  ...PHOTO_ANATOMY_20,
  ...PHOTO_ANATOMY_21,
  ...PHOTO_ANATOMY_22,
  ...PHOTO_ANATOMY_23,
  ...PHOTO_ANATOMY_24,
  ...PHOTO_ANATOMY_25,
  ...PHOTO_ANATOMY_26,
  ...PHOTO_ANATOMY_28,
  ...PHOTO_ANATOMY_29,
  ...PHOTO_ANATOMY_30,
  ...PHOTO_ANATOMY_31,
  ...PHOTO_ANATOMY_32,
  ...PHOTO_ANATOMY_33,
  ...PHOTO_ANATOMY_34,
  ...PHOTO_ANATOMY_36,
  ...PHOTO_ANATOMY_37,
  ...PHOTO_ANATOMY_38,
  ...PHOTO_ANATOMY_39,
  ...PHOTO_ANATOMY_41,
  ...PHOTO_ANATOMY_42,
  ...PHOTO_ANATOMY_43,
  ...PHOTO_ANATOMY_44,
  ...PHOTO_ANATOMY_45,
  ...PHOTO_ANATOMY_60, ...PHOTO_ANATOMY_61, ...PHOTO_ANATOMY_62, ...PHOTO_ANATOMY_63, ...PHOTO_ANATOMY_64, ...PHOTO_ANATOMY_65, ...PHOTO_ANATOMY_66, ...PHOTO_ANATOMY_67, ...PHOTO_ANATOMY_68, ...PHOTO_ANATOMY_69, ...PHOTO_ANATOMY_70, ...PHOTO_ANATOMY_71,
  ...PHOTO_ANATOMY_81, ...PHOTO_ANATOMY_81B, ...PHOTO_ANATOMY_81C, ...PHOTO_ANATOMY_81D, ...PHOTO_ANATOMY_81E,
  ...PHOTO_ANATOMY_89, ...PHOTO_ANATOMY_90,
};
