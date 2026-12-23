/** 第75弾（甲殻類A）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['daiougusoku', 'americazarigani', 'americanlobster', 'nishikiteppouebi', 'isoginchakuebi'],
  beh: {
    daiougusoku: ['walk', 0.12, { sand: true, gait: 0.05 }], // オオグソクムシと同じ歩き方
    americazarigani: ['crevice', 0.3, { walk: true, sand: true, gait: 0.07 }],
    americanlobster: ['crevice', 0.25, { walk: true, sand: true, gait: 0.07 }],
    nishikiteppouebi: ['crevice', 0.2, { walk: true, sand: true, gait: 0.06 }], // 巣穴から出入りする
    isoginchakuebi: ['walk', 0.05, { sand: true, gait: 0.04 }],
  },
};
