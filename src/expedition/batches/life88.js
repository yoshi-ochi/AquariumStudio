/** 第88弾（底生生物）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: [
    'muchiyagi', 'muchikaramatsu', 'isobana', 'ootogetosaka', 'umisaboten', 'togeumiera', 'akasango', 'iboyagi', 'hatagoisoginchaku', 'umeboshiisoginchaku',
    'murasakihanaginchaku', 'umiuchiwa', 'umishida', 'torinoashi', 'tezurumozuru', 'mizugamekaimen', 'maboya', 'keyarimushi', 'pipeuni', 'takonomakura',
  ],
  // apart：いちばん近い2つの間隔は apart の約1.55倍。広がりの幅に合わせて、となりと重ならないようにした
  beh: {
    muchiyagi: ['burrow', 0, { fixed: true, sand: true }],
    muchikaramatsu: ['burrow', 0, { fixed: true, sand: true }],
    isobana: ['burrow', 0, { fixed: true, sand: true, apart: 0.58 }],
    ootogetosaka: ['burrow', 0, { fixed: true, sand: true, apart: 0.56 }],
    umisaboten: ['burrow', 0, { fixed: true, sand: true, apart: 0.35 }],
    togeumiera: ['burrow', 0, { fixed: true, sand: true, apart: 0.4 }],
    akasango: ['burrow', 0, { fixed: true, sand: true, apart: 0.6 }],
    iboyagi: ['burrow', 0, { fixed: true, sand: true, apart: 0.65 }],
    hatagoisoginchaku: ['burrow', 0, { fixed: true, sand: true, apart: 0.66 }],
    umeboshiisoginchaku: ['burrow', 0, { fixed: true, sand: true, apart: 0.65 }],
    murasakihanaginchaku: ['burrow', 0, { fixed: true, sand: true, apart: 0.65 }],
    umiuchiwa: ['burrow', 0, { fixed: true, sand: true, apart: 0.62 }],
    umishida: ['burrow', 0, { fixed: true, sand: true, apart: 0.65 }],
    torinoashi: ['burrow', 0, { fixed: true, sand: true, apart: 0.38 }],
    tezurumozuru: ['burrow', 0, { fixed: true, sand: true, apart: 0.66 }],
    mizugamekaimen: ['burrow', 0, { fixed: true, sand: true, apart: 0.62 }],
    maboya: ['burrow', 0, { fixed: true, sand: true, apart: 0.48 }],
    keyarimushi: ['burrow', 0, { fixed: true, sand: true, apart: 0.55 }],
    pipeuni: ['walk', 0.006, { sand: true }],
    takonomakura: ['walk', 0.004, { sand: true }],
  },
};
