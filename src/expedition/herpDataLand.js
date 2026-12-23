/**
 * 陸上動物（陸上動物ガチャ）と、2026-12-24 に足した水辺の哺乳類の行動の値（herpData.js の表に足す。読み方は herpData.js・herpDataMammal.js）。
 * 歩く速さは behaviorData.js の行ではなく、下の LAND_BEH。体つきに合わせる値（step・rear・hop）は、モデルを作るときに見直す。
 *   rear … 立ち上がるときに体を起こす角度（ラジアン）。尾が床へ潜らない角度まで（尾を床につけて立つ parmawallaby は、もともと起きた姿なので少しだけ）。sign: 'stand' の行動のあいだ、後ろ足で立つ（lifeHerpBody.js）
 *
 * 習性の出典は docs/model/candidates.md の各種の行。【未】行動の割合・秒数・速さ・角度（習性の記載に合わせて、見た目で決めた値）
 */
const act = (st, need, w, t, o = {}) => ({ st, need, w, t, ...o });

/** 草食：少し歩いては草を食べ、休んで見回す */
const GRAZER = {
  home: 'land',
  step: 0.13, turn: 0.9, wave: 0, swim: 0, climb: 0.4,
  acts: [
    act('graze', 'hungry', 1.3, [30, 70], { roam: true, snap: 0.85, pause: [5, 14], leg: [0.6, 2] }),
    act('lie', 'tired', 0.9, [30, 65], { base: 0.1 }),
    act('look', 'restless', 0.7, [4, 10]),
    act('crawl', 'restless', 0.6, [10, 20], { roam: true, pause: [1, 4] }),
  ],
  need: {
    hungry: { graze: -55, else: 45 },
    tired: { lie: -40, else: 90 },
    restless: { look: -10, crawl: -14, else: 55 },
  },
};

/** 見張りをする群れの動物：掘って探し、後ろ足で立って見回し、物かげ（巣穴の代わり）で休む */
const SENTRY = {
  home: 'land',
  step: 0.12, turn: 2.6, wave: 0, swim: 0, climb: 0.5, rear: 1.15, dash: [0.8, 2],
  acts: [
    act('forage', 'hungry', 1.2, [14, 30], { roam: true, snap: 0.7, pause: [2, 5] }),
    act('look', 'watch', 1.3, [6, 16], { sign: 'stand' }),
    act('bask', 'cold', 0.8, [12, 26], { place: 'sun', sign: 'stand' }),
    act('hide', 'tired', 0.9, [18, 40], { place: 'cover' }),
  ],
  need: {
    hungry: { forage: -24, else: 45 },
    watch: { look: -9, bask: -20, else: 28 },
    cold: { bask: -22, else: 100 },
    tired: { hide: -30, else: 90 },
  },
};

/** 木の上の動物：高い所や物かげでじっとし、ときどきゆっくり動く */
const CLIMBER = {
  home: 'land',
  step: 0.1, turn: 1.1, wave: 0, swim: 0, climb: 2.5,
  acts: [
    act('lie', 'tired', 1.2, [30, 70], { place: 'sun' }),
    act('graze', 'hungry', 1, [18, 40], { roam: true, snap: 0.7, pause: [4, 10], leg: [0.5, 1.6] }),
    act('hide', 'shy', 0.8, [25, 50], { place: 'cover' }),
    act('look', 'restless', 0.6, [4, 9]),
  ],
  need: {
    tired: { lie: -45, hide: -45, else: 55 },
    hungry: { graze: -30, else: 60 },
    shy: { hide: -35, else: 110 },
    restless: { look: -7, else: 60 },
  },
};

export const HERP_LAND = {
  /** レッサーパンダ：竹を食べ、高い所で寝る。おどろくと立ち上がる */
  lesserpanda: { ...CLIMBER, step: 0.12, turn: 1.5, rear: 0.75, acts: [...CLIMBER.acts.slice(0, 3), act('look', 'restless', 0.7, [4, 9], { sign: 'stand' })] },
  meerkat: SENTRY,
  /** フタユビナマケモノ：1日の大半を休み、ごくゆっくり動く（枝に下がる姿は、木のある水槽と一緒にモデルを作るときに足す） */
  namakemono: {
    ...CLIMBER,
    step: 0.05, turn: 0.25,
    acts: [act('lie', 'tired', 1.6, [70, 160], { place: 'cover' }), act('graze', 'hungry', 0.7, [20, 45], { roam: true, snap: 0.6, pause: [10, 25], leg: [0.3, 0.8] })],
    need: { tired: { lie: -140, else: 30 }, hungry: { graze: -40, else: 110 } },
  },
  /** ミツオビアルマジロ：せかせか歩いて餌を探し、物かげで休む（丸まる姿は aPoseB で作る） */
  armadillo: {
    home: 'land',
    step: 0.09, turn: 2.2, wave: 0, swim: 0, climb: 0.3,
    acts: [
      act('forage', 'hungry', 1.3, [18, 40], { roam: true, snap: 0.7, pause: [1.5, 4] }),
      act('hide', 'tired', 1.1, [30, 70], { place: 'cover' }),
      act('look', 'restless', 0.4, [3, 7]),
    ],
    need: { hungry: { forage: -30, else: 40 }, tired: { hide: -45, else: 60 }, restless: { look: -6, else: 80 } },
  },
  /** ワオキツネザル：朝は日なたに座って体を温める（体を起こす）。群れで歩き回る */
  waokitsunezaru: {
    ...CLIMBER,
    step: 0.15, turn: 2, rear: 0.95,
    acts: [
      act('bask', 'cold', 1.3, [20, 45], { place: 'sun', sign: 'stand' }),
      act('graze', 'hungry', 1.1, [16, 34], { roam: true, snap: 0.7, pause: [2, 6] }),
      act('crawl', 'restless', 0.8, [10, 22], { roam: true, pause: [1, 3] }),
      act('lie', 'tired', 0.7, [20, 45], { place: 'cover' }),
    ],
    need: { cold: { bask: -32, else: 70 }, hungry: { graze: -26, else: 50 }, restless: { crawl: -14, else: 45 }, tired: { lie: -32, else: 95 } },
  },
  /** パルマワラビー：両足で跳ねて進み、止まって草を食べ、体を起こして見回す */
  parmawallaby: {
    ...GRAZER,
    turn: 4, climb: 1.5, rear: 0.1, hop: { d: 1.1, h: 0.32, gap: [0.05, 0.5] },
    acts: [
      act('graze', 'hungry', 1.3, [25, 55], { roam: true, snap: 0.8, pause: [4, 11], leg: [1, 3] }),
      act('look', 'restless', 0.9, [4, 10], { sign: 'stand' }),
      act('hide', 'shy', 0.9, [25, 55], { place: 'cover' }),
    ],
    need: { hungry: { graze: -45, else: 45 }, restless: { look: -8, else: 45 }, shy: { hide: -38, else: 90 } },
  },
  /** マーラ：草を食べ、日なたで休む */
  mara: { ...GRAZER, turn: 1.6, acts: [...GRAZER.acts.slice(0, 1), act('lie', 'tired', 1, [30, 65], { place: 'sun', base: 0.1 }), ...GRAZER.acts.slice(2)] },
  prairiedog: { ...SENTRY, step: 0.09, turn: 3, rear: 0.8, acts: [act('graze', 'hungry', 1.3, [16, 34], { roam: true, snap: 0.85, pause: [3, 8] }), ...SENTRY.acts.slice(1)], need: { ...SENTRY.need, hungry: { graze: -26, else: 40 } } },
  yamaarashi: { ...CLIMBER, step: 0.08, turn: 0.9 },
  /** ホッキョクギツネ：よく歩き回って獲物を探し、丸くなって休む */
  hokkyokugitsune: {
    home: 'land',
    step: 0.16, turn: 2.2, wave: 0, swim: 0, climb: 0.6,
    acts: [
      act('forage', 'hungry', 1.3, [18, 40], { roam: true, snap: 0.5, pause: [1.5, 4], leg: [2, 6] }),
      act('lie', 'tired', 1, [30, 65], { place: 'cover' }),
      act('look', 'restless', 0.8, [4, 10]),
    ],
    need: { hungry: { forage: -30, else: 45 }, tired: { lie: -40, else: 80 }, restless: { look: -8, else: 50 } },
  },
  tonakai: { ...GRAZER, turn: 0.7, step: 0.16 },

  // ---- 水辺の哺乳類（海獣ガチャ） ----
  /** スナドリネコ：水際で待ち、浅い所で魚を探し、物かげで休む。泳ぎも上手 */
  sunadorineko: {
    home: 'both',
    step: 0.14, turn: 1.8, wave: 0, swim: 0.5, beat: 1.6, swimWave: 0.01, paddle: 0.12, climb: 0.5, low: 0.8,
    acts: [
      act('look', 'hungry', 1.1, [10, 24], { at: 'land', snap: 0.05 }),
      act('forage', 'hungry', 0.8, [10, 20], { at: 'water', roam: true, snap: 0.6, pause: [2, 5] }),
      act('hide', 'tired', 1, [30, 65], { at: 'land', place: 'cover' }),
      act('crawl', 'restless', 0.8, [12, 24], { at: 'land', roam: true, pause: [1, 4] }),
    ],
    need: { air: { else: 40 }, hungry: { look: -30, forage: -18, else: 50 }, tired: { hide: -40, else: 80 }, restless: { crawl: -16, else: 55 } },
  },
  /** マレーバク：葉を食べ、よく水に入って泳ぐ・浸かる */
  malaybaku: {
    home: 'both',
    step: 0.12, turn: 0.8, wave: 0, swim: 0.35, beat: 1.1, swimWave: 0, paddle: 0.1, climb: 0.35, low: 0.7,
    acts: [
      act('graze', 'hungry', 1.2, [25, 55], { at: 'land', roam: true, snap: 0.8, pause: [5, 12], leg: [0.6, 2] }),
      act('lie', 'tired', 1, [30, 70], { at: 'land', base: 0.1 }),
      act('float', 'hot', 1.1, [25, 50], { at: 'water', swim: true, float: true }),
      act('swim', 'restless', 0.7, [10, 20], { at: 'water', roam: true, swim: true, float: true }),
    ],
    need: { air: { float: -3, swim: -3, else: 60 }, hungry: { graze: -45, else: 50 }, tired: { lie: -40, else: 80 }, hot: { float: -40, else: 65 }, restless: { swim: -15, else: 70 } },
  },
  /** テングザル：座って葉を食べ、休む時間が長い。水に入って渡る */
  tenguzaru: {
    home: 'both',
    step: 0.13, turn: 1.4, wave: 0, swim: 0.4, beat: 1.3, swimWave: 0, paddle: 0.12, climb: 1.5, low: 0.72, rear: 0.85,
    acts: [
      act('lie', 'tired', 1.2, [30, 70], { at: 'land', sign: 'stand', base: 0.1 }),
      act('graze', 'hungry', 1.1, [18, 40], { at: 'land', roam: true, snap: 0.8, pause: [4, 10], leg: [0.6, 2] }),
      act('swim', 'restless', 0.6, [8, 16], { at: 'water', roam: true, swim: true, float: true }),
      act('look', 'restless', 0.5, [4, 9]),
    ],
    need: { air: { swim: -3, else: 50 }, tired: { lie: -50, else: 60 }, hungry: { graze: -30, else: 55 }, restless: { swim: -13, look: -7, else: 80 } },
  },
  /** シタツンガ：ぬかるみを歩いて草を食べ、水に入って体を沈める */
  sitatunga: {
    ...GRAZER,
    home: 'both',
    swim: 0.4, beat: 1.2, swimWave: 0, paddle: 0.12, low: 0.58, // 高さは角の先まで数えるので、背が水面に来る値
    acts: [
      act('graze', 'hungry', 1.2, [25, 55], { roam: true, snap: 0.85, pause: [5, 12], leg: [0.6, 2] }),
      act('lie', 'tired', 0.9, [30, 60], { at: 'land', base: 0.1 }),
      act('float', 'shy', 0.9, [18, 40], { at: 'water', swim: true, float: true }),
      act('look', 'restless', 0.6, [4, 10]),
    ],
    need: { air: { float: -3, else: 50 }, hungry: { graze: -45, else: 45 }, tired: { lie: -40, else: 90 }, shy: { float: -30, else: 85 }, restless: { look: -8, else: 60 } },
  },
};

/** 歩く速さ（体長/秒）。behaviorData.js が読む */
export const LAND_BEH = {
  lesserpanda: 0.24, meerkat: 0.5, namakemono: 0.03, armadillo: 0.45, waokitsunezaru: 0.35, parmawallaby: 0.5, mara: 0.3, prairiedog: 0.45, yamaarashi: 0.12, hokkyokugitsune: 0.45, tonakai: 0.2,
  sunadorineko: 0.35, malaybaku: 0.18, tenguzaru: 0.2, sitatunga: 0.2,
};
