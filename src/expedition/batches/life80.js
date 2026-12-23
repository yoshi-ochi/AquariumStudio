/** 第80弾（貝など）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['horagai', 'honegai', 'anboina', 'scalyfoot'],
  beh: {
    horagai: ['walk', 0.02, { sand: true }],
    honegai: ['walk', 0.02, { sand: true }],
    anboina: ['walk', 0.02, { sand: true }],
    scalyfoot: ['walk', 0.01, { sand: true }],
    kairoudouketsu: ['burrow', 0, { fixed: true }], // 底に立ったまま動かない
    ibarakanzashi: ['burrow', 0, { fixed: true }], // えらは驚くと引っ込むが、管は動かない
  },
};
