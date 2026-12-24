/** 第88弾（底生生物）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: [
    'muchiyagi', 'muchikaramatsu', 'isobana', 'ootogetosaka', 'togeumiera', 'akasango', 'iboyagi', 'hatagoisoginchaku', 'umeboshiisoginchaku',
    'murasakihanaginchaku', 'umiuchiwa', 'mizugamekaimen', 'maboya',
  ],
  // apart：いちばん近い2つの間隔は apart の約1.55倍。広がりの幅に合わせて、となりと重ならないようにした
  beh: {
    muchiyagi: ['burrow', 0, { fixed: true, sand: true }],
    muchikaramatsu: ['burrow', 0, { fixed: true, sand: true }],
    isobana: ['burrow', 0, { fixed: true, sand: true, apart: 0.58 }],
    ootogetosaka: ['burrow', 0, { fixed: true, sand: true, apart: 0.56 }],
    togeumiera: ['burrow', 0, { fixed: true, sand: true, apart: 0.4 }],
    akasango: ['burrow', 0, { fixed: true, sand: true, apart: 0.6 }],
    iboyagi: ['burrow', 0, { fixed: true, sand: true, apart: 0.65 }],
    hatagoisoginchaku: ['burrow', 0, { fixed: true, sand: true, apart: 0.66 }],
    umeboshiisoginchaku: ['burrow', 0, { fixed: true, sand: true, apart: 0.65 }],
    murasakihanaginchaku: ['burrow', 0, { fixed: true, sand: true, apart: 0.65 }],
    umiuchiwa: ['burrow', 0, { fixed: true, sand: true, apart: 0.62 }],
    mizugamekaimen: ['burrow', 0, { fixed: true, sand: true, apart: 0.62 }],
    maboya: ['burrow', 0, { fixed: true, sand: true, apart: 0.48 }],
  },
};
