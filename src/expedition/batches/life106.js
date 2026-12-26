/** 第106弾（ウミウシB）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['nishikiryugu', 'kosodeumiushi', 'toumonryugu', 'aosujitsubame', 'beniyakata', 'pacificaomino', 'akaxenia', 'senjumino', 'hakusenmino', 'futasujimino', 'sashakoyanagi', 'ooarimo', 'arimoumiushi', 'yuriyagai', 'kanranumiushi'],
  beh: {
    nishikiryugu: ['walk', 0.08, { sand: true }],
    kosodeumiushi: ['walk', 0.08, { sand: true }],
    toumonryugu: ['walk', 0.08, { sand: true }],
    aosujitsubame: ['walk', 0.15, { sand: true }],
    beniyakata: ['walk', 0.1, { sand: true }],
    pacificaomino: ['wander', 0.12, { layer: [0.9, 0.98] }],
    akaxenia: ['walk', 0.1, { sand: true }],
    senjumino: ['walk', 0.1, { sand: true }],
    hakusenmino: ['walk', 0.1, { sand: true }],
    futasujimino: ['walk', 0.1, { sand: true }],
    sashakoyanagi: ['walk', 0.1, { sand: true }],
    ooarimo: ['walk', 0.08, { sand: true }],
    arimoumiushi: ['walk', 0.08, { sand: true }],
    yuriyagai: ['walk', 0.08, { sand: true }],
    kanranumiushi: ['walk', 0.08, { sand: true }],
  },
};
