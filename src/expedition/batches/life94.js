/** 第94弾（話題の生き物B）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['hippasteria', 'himehitode', 'strawberryfeather', 'vaderi', 'fluffycrab', 'akategani', 'glassoctopus', 'glacialglasssquid', 'gaikotsupanda', 'populi'],
  beh: {
    hippasteria: ['walk', 0.004, { sand: true }],
    himehitode: ['walk', 0.004, { sand: true }],
    strawberryfeather: ['burrow', 0, { fixed: true, sand: true }],
    vaderi: ['walk', 0.12, { sand: true, gait: 0.05 }],
    fluffycrab: ['walk', 0.06, { sand: true, gait: 0.08 }],
    akategani: ['walk', 0.2, { side: true, sand: true, gait: 0.12 }],
    glassoctopus: ['wander', 0.15, { pause: 0.6, layer: [0.3, 0.8], ground: 0.3 }],
    glacialglasssquid: ['cruise', 0.12, { layer: [0.2, 0.8] }],
    gaikotsupanda: ['burrow', 0, { fixed: true, sand: true }],
    populi: ['walk', 0.003, { sand: true }],
  },
};
