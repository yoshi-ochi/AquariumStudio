/** 待ち伏せ：落ち葉や岩にまぎれて長くじっとし、近くへ来た獲物にだけ食いつく。まれに短く跳ねて場所を変える */
const AMBUSH = {
  like: 'dartfrog', step: 0.07, turn: 2, climb: 0.5, hop: { d: 0.5, h: 0.12, gap: [1.5, 5] },
  acts: [
    { st: 'lie', need: 'tired', w: 1.3, t: [30, 70], snap: 0.05 },
    { st: 'hide', need: 'shy', w: 1.2, t: [30, 75], place: 'cover', snap: 0.05 },
    { st: 'look', need: 'restless', w: 0.7, t: [4, 9] },
    { st: 'forage', need: 'hungry', w: 0.6, t: [8, 18], roam: true, snap: 0.5, pause: [4, 10] },
  ],
  need: {
    tired: { lie: -50, hide: -60, else: 40 },
    shy: { hide: -55, else: 70 },
    restless: { look: -6, forage: -20, else: 80 },
    hungry: { forage: -14, else: 120 },
  },
};
/** 第81弾（カエル）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['ichigoyadoku', 'kiobiyadoku', 'madarayadoku', 'moudokufukiya', 'miiroyadoku', 'seakayadoku', 'ieamegaeru', 'cranwelltsuno', 'amazontsuno', 'marumetapioca', 'afurikaushigaeru', 'sabitomato', 'amefukura', 'juujimedoku', 'fleischmann', 'kokegaeru', 'mitsuzuno', 'wallacetobi', 'sauvage', 'kiniroadegaeru'],
  beh: {
    ichigoyadoku: ['herp', 0.4, { ground: 0 }],
    kiobiyadoku: ['herp', 0.4, { ground: 0 }],
    madarayadoku: ['herp', 0.4, { ground: 0 }],
    moudokufukiya: ['herp', 0.4, { ground: 0 }],
    miiroyadoku: ['herp', 0.4, { ground: 0 }],
    seakayadoku: ['herp', 0.4, { ground: 0 }],
    ieamegaeru: ['herp', 0.4, { ground: 0 }],
    cranwelltsuno: ['herp', 0.15, { ground: 0 }],
    amazontsuno: ['herp', 0.15, { ground: 0 }],
    marumetapioca: ['herp', 0.15, { ground: 0 }],
    afurikaushigaeru: ['herp', 0.15, { ground: 0 }],
    sabitomato: ['herp', 0.4, { ground: 0 }],
    amefukura: ['herp', 0.15, { ground: 0 }],
    juujimedoku: ['herp', 0.4, { ground: 0 }],
    fleischmann: ['herp', 0.4, { ground: 0 }],
    kokegaeru: ['herp', 0.15, { ground: 0 }],
    mitsuzuno: ['herp', 0.15, { ground: 0 }],
    wallacetobi: ['herp', 0.4, { ground: 0 }],
    sauvage: ['herp', 0.15, { ground: 0 }],
    kiniroadegaeru: ['herp', 0.4, { ground: 0 }],
  },
  herp: {
    ichigoyadoku: 'dartfrog', kiobiyadoku: 'dartfrog', madarayadoku: 'dartfrog', moudokufukiya: 'dartfrog', miiroyadoku: 'dartfrog', seakayadoku: 'dartfrog', kiniroadegaeru: 'dartfrog',
    ieamegaeru: 'dartfrog', sabitomato: 'dartfrog', juujimedoku: 'dartfrog', fleischmann: 'dartfrog', wallacetobi: 'dartfrog',
    cranwelltsuno: AMBUSH, amazontsuno: AMBUSH, afurikaushigaeru: AMBUSH, kokegaeru: AMBUSH, mitsuzuno: AMBUSH,
    marumetapioca: 'axolotl', // 一生のほとんどを水の中で過ごす
    amefukura: { ...AMBUSH, step: 0.06, hop: null }, // 足が短く、跳べない
    sauvage: { like: 'dartfrog', step: 0.09, turn: 1, climb: 4, hop: null }, // 跳ばずに、ゆっくり歩く
  },
};
