import { HERP_MAMMAL } from './herpDataMammal.js';
import { HERP_LAND } from './herpDataLand.js';
import { addBatch } from './batches/life.js';

/**
 * 両生類・爬虫類の体の使い方と、行動を選ぶ値（lifeHerp.js・lifeHerpPlan.js）。時間は秒、速さは体長/秒、長さは体長の倍数。
 * 水槽を少し見ているあいだに一通りの行動が出るよう、実際より短くしてある（割合と順番を実物に合わせる）。
 *
 *
 * 出典（題名と要旨を読んで確かめたもの）
 *   オオサンショウウオ科（ヘルベンダー）は酸素の90%以上を皮膚から取る → 息つぎはまれ：10.1126/science.182.4118.1263（1973）
 *   ウーパールーパーは、水の酸素が足りないと、えらの動きと空気の呼吸を増やす：10.1016/s0034-5687(96)00080-1（1996）
 *   アカハライモリ・シリケンイモリは半水棲（オオサンショウウオは水棲）：10.1111/azo.12070（2014）
 *   ファイアサラマンダーは暗いときに動く：10.1007/BF00345813（1971）。歩くとき体を左右に波打たせる（サンショウウオ類）：10.3389/fnbot.2021.645731（2021）
 *   フトアゴヒゲトカゲは、おもに行動で体温を保つ：10.1086/597483（2009）
 *   オーストラリアワニ（イリエワニの近縁）の潜水は、62.7%が動かずに休む潜水：10.1111/j.1365-2435.2009.01599.x（2010）
 * 【未】題名だけ確かめ、数は Gemini の要約による：ヒョウモンリクガメ（ケヅメの近縁）の地上の時間は歩く46%・食べる37%・休む14%
 *   （10.4314/tjs.v27i1.18338）、アメリカワニは浮く40%・日光浴31%・潜る16%・泳ぐ4%（Herpetol. Conserv. Biol. 16(1)）
 *   ヒョウモントカゲモドキがヘビに向けて尾をゆっくり振る（10.1093/cz/zow050。要旨には「身を守る姿勢」とだけある）
 * 【未】速さ・秒数・点数、ヤドクガエルとヤモリの割合、頭を振る回数、食いつく前に尾を振ること（見た目で決めた値）
 *
 * need（欲求）の表の読み方は willData.js と同じ：{ 欲求: { 行動: 秒 } }、正は 0→1 に満ちるまで、負は 1→0 に消えるまで。
 * acts（行動の候補）
 *   st 状態の名前・need 結び付いた欲求・w 選ばれやすさ・base 欲求が0でも残る点・t 続ける時間
 *   at 'land'／'water'（決まっていれば、そこへ移ってから行う）・place 'cover' 物かげ／'sun' 明るく高い所
 *   roam 歩き回る（少し進んでは止まる）・swim 泳ぐ・float 水面に浮く・wall ガラスを登る
 *   pause 歩き回る途中で1回に止まる時間・leg 止まるまでに進む距離
 *   snap 止まったとき、餌に食いつく割合・sign しぐさ（bob 頭を上下に振る・wag 尾を振る・stand 後ろ足で立つ）
 */

const act = (st, need, w, t, o = {}) => ({ st, need, w, t, ...o });

/**
 * イモリ：水の底を歩き、ときどき泳ぎ、水面へ息をつぎに上がり、陸へ上がって休む。
 * 水中を体のくねりで泳ぐことと、陸や底を歩くことの両方をする
 */
const NEWT = {
  home: 'both',
  step: 0.11, turn: 1.8, wave: 0.028, swim: 1.1, beat: 2.4, swimWave: 0.075, climb: 3,
  acts: [
    act('lie', 'tired', 1, [8, 25], { at: 'water' }),
    act('forage', 'hungry', 1.1, [12, 28], { at: 'water', roam: true, snap: 0.3 }),
    act('swim', 'restless', 0.8, [6, 14], { at: 'water', roam: true, swim: true }),
    act('hide', 'shy', 0.8, [15, 35], { at: 'water', place: 'cover' }),
    act('shore', 'dry', 1.2, [30, 60], { at: 'land', base: 0 }),
    act('crawl', 'dry', 0.5, [10, 20], { at: 'land', base: 0.1, roam: true }),
  ],
  need: {
    air: { shore: -1, else: 55 },
    tired: { lie: -20, hide: -30, shore: -25, swim: 25, else: 50 },
    hungry: { forage: -25, else: 60 },
    restless: { swim: -10, else: 60 },
    shy: { hide: -30, else: 110 },
    dry: { shore: -45, crawl: -45, else: 150 },
  },
};

/** ウーパールーパー：一生を水の中で過ごす。ほとんど底でじっとして、物かげを好む。ときどき水面で空気を吸う */
const AXOLOTL = {
  home: 'water',
  step: 0.08, turn: 1.1, wave: 0.018, swim: 0.8, beat: 1.6, swimWave: 0.075, climb: 0,
  acts: [
    act('lie', 'tired', 1.2, [20, 55]),
    act('hide', 'shy', 1.1, [25, 70], { place: 'cover' }),
    act('forage', 'hungry', 0.9, [12, 26], { roam: true, snap: 0.35 }),
    act('swim', 'restless', 0.6, [5, 11], { roam: true, swim: true }),
  ],
  need: {
    air: { lie: 110, hide: 110, else: 70 },
    tired: { lie: -45, hide: -55, swim: 25, else: 40 },
    shy: { hide: -50, else: 100 },
    hungry: { forage: -22, else: 90 },
    restless: { swim: -8, else: 110 },
  },
};

const LEOPA = {
  home: 'land',
  step: 0.12, turn: 1.6, wave: 0.03, swim: 0, climb: 0.4,
  acts: [
    act('hide', 'shy', 1.5, [40, 100], { place: 'cover' }),
    act('lie', 'tired', 0.9, [15, 35]),
    act('forage', 'hungry', 0.9, [12, 24], { roam: true, snap: 0.45, sign: 'wag' }),
    act('look', 'restless', 0.7, [3, 8]),
  ],
  need: {
    shy: { hide: -80, else: 45 },
    tired: { lie: -30, hide: -40, else: 45 },
    hungry: { forage: -20, else: 100 },
    restless: { look: -6, forage: -30, else: 70 },
  },
};

export const HERP = {
  akahara: NEWT,
  shiriken: { ...NEWT, need: { ...NEWT.need, dry: { shore: -60, crawl: -60, else: 110 } } },
  axolotl: AXOLOTL,

  /** オオサンショウウオ：巣穴や岩のすき間にひそみ、近くへ来た獲物を吸い込む。皮膚で呼吸し、水面へはまれにしか上がらない */
  oosanshouuo: {
    home: 'water',
    step: 0.055, turn: 0.6, wave: 0.022, swim: 0.35, beat: 0.7, swimWave: 0.05, climb: 0,
    acts: [
      act('hide', 'shy', 1.6, [80, 190], { place: 'cover', snap: 0.02 }),
      act('lie', 'tired', 1, [50, 120], { snap: 0.02 }),
      act('forage', 'hungry', 0.8, [20, 45], { roam: true, snap: 0.2, pause: [4, 12] }),
    ],
    need: {
      air: { else: 170 },
      shy: { hide: -90, else: 60 },
      tired: { lie: -60, hide: -60, else: 45 },
      hungry: { forage: -28, else: 130 },
    },
  },

  /** ファイアサラマンダー：湿った物かげにひそみ、出てくるとゆっくり這う。跳ばない・泳がない */
  firesalamander: {
    home: 'land',
    step: 0.09, turn: 1.1, wave: 0.032, swim: 0, climb: 0.5,
    acts: [
      act('hide', 'shy', 1.5, [35, 90], { place: 'cover' }),
      act('lie', 'tired', 0.9, [15, 40]),
      act('forage', 'hungry', 0.9, [15, 32], { roam: true, snap: 0.3 }),
      act('look', 'restless', 0.6, [4, 9]),
    ],
    need: {
      shy: { hide: -70, else: 50 },
      tired: { lie: -30, hide: -40, else: 45 },
      hungry: { forage: -26, else: 85 },
      restless: { look: -6, forage: -30, else: 70 },
    },
  },

  /** コバルトヤドクガエル：昼に、短く跳ねては止まりながら餌を探し続ける。倒木などの物かげで休む */
  dartfrog: {
    home: 'land',
    step: 0.1, turn: 5, wave: 0, swim: 0, climb: 2.5, hop: { d: 0.9, h: 0.3, gap: [0.3, 1.4] },
    acts: [
      act('forage', 'hungry', 1.3, [18, 40], { roam: true, snap: 0.6, pause: [0.8, 3] }),
      act('look', 'restless', 0.8, [3, 9]),
      act('hide', 'shy', 0.9, [15, 40], { place: 'cover' }),
      act('lie', 'tired', 0.8, [6, 16]),
    ],
    need: {
      hungry: { forage: -40, else: 30 },
      restless: { look: -5, else: 45 },
      shy: { hide: -30, else: 90 },
      tired: { lie: -12, hide: -25, else: 55 },
    },
  },

  /** ニホンヤモリ：指の裏で壁に張り付き、じっと待って、近くへ来た虫へ素早く走る */
  yamori: {
    home: 'land',
    step: 0.16, turn: 4, wave: 0.03, swim: 0, climb: 6, dash: [0.5, 1.4],
    acts: [
      act('cling', 'climb', 1.5, [25, 70], { wall: true }),
      act('hide', 'shy', 1.1, [25, 60], { place: 'cover' }),
      act('lie', 'tired', 0.8, [12, 30]),
      act('forage', 'hungry', 0.8, [8, 18], { roam: true, snap: 0.5 }),
    ],
    need: {
      climb: { cling: -50, else: 45 },
      shy: { hide: -50, else: 80 },
      tired: { lie: -20, hide: -30, cling: -60, else: 40 },
      hungry: { forage: -14, else: 80 },
    },
  },

  /** ヒョウモントカゲモドキ：大半を物かげで休む。壁は登れない。食いつく前に尾の先を振る */
  leopa: LEOPA,

  /** フトアゴヒゲトカゲ：明るく高い所で温まり、熱くなると物かげへ移る。頭を上下に振って見せつける */
  futoago: {
    home: 'land',
    step: 0.13, turn: 1.8, wave: 0.02, swim: 0, climb: 0.5, dash: [0.8, 1.6],
    acts: [
      act('bask', 'cold', 1.4, [30, 75], { place: 'sun', sign: 'bob' }),
      act('hide', 'hot', 1.2, [20, 50], { place: 'cover' }),
      act('look', 'restless', 0.8, [4, 10], { sign: 'bob' }),
      act('forage', 'hungry', 0.9, [12, 26], { roam: true, snap: 0.4 }),
    ],
    need: {
      cold: { bask: -50, else: 80 },
      hot: { bask: 65, else: -45 },
      restless: { look: -7, else: 70 },
      hungry: { forage: -22, else: 90 },
    },
  },

  /** ケヅメリクガメ：歩いて草を食べる時間が長く、暑くなると物かげで休む */
  kezume: {
    home: 'land',
    step: 0.09, turn: 0.8, wave: 0, swim: 0, climb: 0.1,
    acts: [
      act('graze', 'hungry', 1.3, [60, 140], { roam: true, snap: 0.9, pause: [8, 20], leg: [0.6, 2] }),
      act('hide', 'hot', 1.1, [30, 70], { place: 'cover' }),
      act('bask', 'cold', 0.9, [20, 45], { place: 'sun' }),
      act('look', 'restless', 0.6, [4, 9]),
    ],
    need: {
      hungry: { graze: -75, else: 40 },
      hot: { bask: 70, graze: 120, else: -50 },
      cold: { bask: -40, else: 130 },
      restless: { look: -7, else: 80 },
    },
  },

  /** ニホンイシガメ：水辺と陸を行き来する。水の底で餌を探し、脚で水をかいて泳ぎ、陸の明るい所で甲羅を干す */
  ishigame: {
    home: 'both',
    step: 0.11, turn: 1.1, wave: 0, swim: 0.75, beat: 1.8, swimWave: 0, paddle: 0.11, climb: 2.5, low: 0.75,
    acts: [
      act('forage', 'hungry', 1.2, [20, 40], { at: 'water', roam: true, snap: 0.5, pause: [2, 6] }),
      act('bask', 'cold', 1.2, [30, 70], { at: 'land', place: 'sun' }),
      act('swim', 'restless', 0.8, [8, 18], { at: 'water', roam: true, swim: true }),
      act('hide', 'shy', 0.8, [20, 45], { place: 'cover' }),
      act('crawl', 'restless', 0.4, [10, 20], { at: 'land', roam: true }),
    ],
    need: {
      air: { bask: -1, else: 150 },
      hungry: { forage: -30, else: 50 },
      cold: { bask: -45, else: 80 },
      restless: { swim: -12, crawl: -15, else: 55 },
      shy: { hide: -30, else: 100 },
    },
  },

  /** エラブウミヘビ：体をくねらせて泳ぎ、岩の間で餌を探す。肺で呼吸するので水面へ上がり、ときどき陸の物かげで休む */
  seakrait: {
    home: 'both',
    step: 0.08, turn: 1.6, wave: 0.055, swim: 0.55, beat: 1.4, swimWave: 0.075, climb: 0.5,
    acts: [
      act('forage', 'hungry', 1.2, [15, 30], { at: 'water', roam: true, snap: 0.3, pause: [1.5, 4] }),
      act('lie', 'tired', 0.9, [20, 45], { at: 'water', place: 'cover' }),
      act('swim', 'restless', 1.2, [10, 24], { at: 'water', roam: true, swim: true }),
      act('shore', 'dry', 0.8, [25, 55], { at: 'land', base: 0, place: 'cover' }),
    ],
    need: {
      air: { shore: -1, else: 100 },
      hungry: { forage: -22, else: 55 },
      tired: { lie: -30, shore: -25, else: 50 },
      restless: { swim: -12, else: 35 },
      dry: { shore: -40, else: 120 },
    },
  },

  /** イリエワニ：ほとんど動かない。水面に背と目だけを出して浮くか、陸で日光を浴びるか、底に沈んで休む */
  saltwatercroc: {
    home: 'both',
    step: 0.1, turn: 0.7, wave: 0.012, swim: 0.22, beat: 0.6, swimWave: 0.05, climb: 0.35, low: 0.72,
    acts: [
      act('float', 'calm', 1.2, [40, 90], { at: 'water', swim: true, float: true }),
      act('bask', 'cold', 1.2, [50, 110], { at: 'land', place: 'sun', base: 0 }),
      act('lie', 'hot', 0.9, [25, 60], { at: 'water' }),
      act('swim', 'restless', 0.6, [10, 22], { at: 'water', roam: true, swim: true, float: true }),
    ],
    need: {
      air: { float: -3, swim: -3, bask: -1, else: 75 },
      calm: { float: -80, else: 40 },
      cold: { bask: -80, else: 110 },
      hot: { bask: 90, lie: -40, else: 120 },
      restless: { swim: -12, else: 120 },
    },
  },
};

addBatch(HERP, 'herp', { ...HERP_MAMMAL, ...HERP }); // 第70〜80弾（batches/lifeNN.js）

/** 種の値（配布の色ちがい axolotl_gold などは、もとの種の値） */
export const herpOf = (c) => (typeof c.herp === 'object' ? c.herp : HERP[c.herp]) ?? HERP[c.id] ?? HERP_MAMMAL[c.id] ?? HERP_LAND[c.id] ?? HERP[c.base] ?? HERP[c.id.split('_')[0]] ?? LEOPA;
