/** 第76弾（甲殻類B）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['yashigani', 'heikegani', 'goemonkoshioriebi', 'okayadokari'],
  beh: {
    yashigani: ['walk', 0.1, { sand: true, gait: 0.09 }], // 横歩きしない（ヤドカリの仲間）
    okayadokari: ['walk', 0.15, { sand: true, gait: 0.07 }],
    goemonkoshioriebi: ['walk', 0.03, { sand: true, gait: 0.06 }], // 群れてほとんど動かない
    heikegani: ['walk', 0.12, { side: true, sand: true, gait: 0.12 }],
  },
};
