/**
 * 水辺の小型の哺乳類の行動の値（herpData.js の表に足す。読み方は herpData.js）。歩く速さは behaviorData.js、体の色は creatureSoftAmphiMammal.js。
 * paddle … 泳いで進むあいだの脚のかき（脚の踏み出しを水の中でも続ける幅）。low … 浮くときに水面の下へ沈める高さ（小さいほど背や頭が出る）。
 * tuck … 潜って泳ぐあいだ、脚をたたんで体と尾を上下にくねらせる（mammalSwim.js の姿勢を持つ種だけ）
 * tilt … 浮くときに鼻先を上げる角度（ラジアン。頭が背より低い種だけ。無ければ水平）
 *
 * 出典（Wikipedia 英語版の Capybara・Platypus・Asian small-clawed otter、Animal Diversity Web の Castor canadensis）
 *   カピバラは泳ぎが上手で、水に浸かって過ごす。草を食べる。カモノハシは前足で交互にかいて泳ぎ、後ろ足と尾でかじを取る。
 *   ビーバーは水の生活に合った体をもつ。コツメカワウソは水面を前足と後ろ足でこぎ、潜ると体と尾をくねらせる
 * 【未】行動の割合・秒数・速さ（見た目で決めた値）
 * 2つめの行動は、泳ぎ回るもの（roam と swim の両方）にしない：最初の行動になり、時間が決まっていないので終わらない（lifeHerp.js の initHerp）
 */
const act = (st, need, w, t, o = {}) => ({ st, need, w, t, ...o });

export const HERP_MAMMAL = {
  /** カピバラ：岸で草を食べ、休み、水に浸かって目と耳と鼻を出して浮く */
  kapibara: {
    home: 'both',
    step: 0.13, turn: 0.9, wave: 0, swim: 0.45, beat: 1.3, swimWave: 0, paddle: 0.12, climb: 0.35, low: 0.86,
    acts: [
      act('graze', 'hungry', 1.2, [30, 70], { at: 'land', roam: true, snap: 0.8, pause: [5, 14], leg: [0.6, 2] }),
      act('lie', 'tired', 1, [30, 70], { at: 'land', base: 0.1 }),
      act('float', 'hot', 1.2, [30, 60], { at: 'water', swim: true, float: true }),
      act('swim', 'restless', 0.7, [10, 20], { at: 'water', roam: true, swim: true, float: true }),
      act('look', 'restless', 0.4, [4, 9]),
    ],
    need: {
      air: { float: -3, swim: -3, else: 60 },
      hungry: { graze: -50, else: 50 },
      tired: { lie: -40, else: 80 },
      hot: { float: -45, else: 60 },
      restless: { swim: -15, look: -7, else: 70 },
    },
  },

  /** アメリカビーバー：水辺で木の皮や草をかじり、水面を泳いだり潜ったりする */
  amerikabiibaa: {
    home: 'both',
    step: 0.09, turn: 1.1, wave: 0, swim: 0.6, beat: 1.6, swimWave: 0.012, paddle: 0.1, climb: 0.3, low: 0.8,
    acts: [
      act('graze', 'hungry', 1.2, [25, 60], { at: 'land', roam: true, snap: 0.8, pause: [6, 14], leg: [0.5, 1.6] }),
      act('lie', 'tired', 0.8, [25, 55], { place: 'cover' }),
      act('swim', 'restless', 1, [12, 26], { at: 'water', roam: true, swim: true, float: true }),
      act('dive', 'calm', 0.8, [8, 18], { at: 'water', roam: true, swim: true }),
      act('look', 'restless', 0.4, [4, 9]),
    ],
    need: {
      air: { swim: -3, dive: 30, else: 60 },
      hungry: { graze: -45, else: 50 },
      calm: { dive: -15, else: 70 },
      tired: { lie: -35, else: 90 },
      restless: { swim: -18, look: -7, else: 45 },
    },
  },

  /** カモノハシ：水に潜って底の餌を探し、ときどき水面に平たく浮く。休むときは物かげへ */
  kamonohashi: {
    home: 'both',
    step: 0.1, turn: 1.6, wave: 0.008, swim: 0.65, beat: 2.2, swimWave: 0.012, paddle: 0.14, climb: 0.3, low: 0.75,
    acts: [
      act('forage', 'hungry', 1.3, [15, 30], { at: 'water', roam: true, swim: true, snap: 0.5 }),
      act('float', 'calm', 0.9, [8, 16], { at: 'water', swim: true, float: true }),
      act('hide', 'tired', 0.9, [30, 60], { place: 'cover' }),
      act('crawl', 'dry', 0.5, [10, 20], { at: 'land', base: 0.1, roam: true }),
    ],
    need: {
      air: { float: -3, forage: 25, else: 45 },
      hungry: { forage: -25, else: 35 },
      calm: { float: -12, else: 50 },
      tired: { hide: -35, else: 90 },
      dry: { crawl: -20, hide: -40, else: 140 },
    },
  },

  /** コツメカワウソ：すばしこく泳ぎ回り、水の底を手で探る。陸でもよく歩き、寝そべる */
  kotsumekawauso: {
    home: 'both',
    step: 0.15, turn: 2.6, wave: 0.012, swim: 1.15, beat: 2.6, swimWave: 0.02, paddle: 0.12, tuck: true, climb: 0.4, low: 0.78,
    acts: [
      act('swim', 'restless', 1.2, [10, 22], { at: 'water', roam: true, swim: true }),
      act('forage', 'hungry', 1.1, [12, 26], { at: 'water', roam: true, snap: 0.6, pause: [1, 3] }),
      act('float', 'calm', 0.6, [6, 14], { at: 'water', swim: true, float: true }),
      act('crawl', 'dry', 1, [15, 30], { at: 'land', roam: true, pause: [1, 4] }),
      act('lie', 'tired', 0.8, [15, 40], { at: 'land', base: 0.1 }),
      act('look', 'restless', 0.4, [3, 7]),
    ],
    need: {
      air: { float: -3, swim: 40, else: 45 },
      hungry: { forage: -25, else: 45 },
      calm: { float: -10, else: 60 },
      dry: { crawl: -25, lie: -30, else: 70 },
      tired: { lie: -30, else: 80 },
      restless: { swim: -15, look: -5, else: 30 },
    },
  },
};
