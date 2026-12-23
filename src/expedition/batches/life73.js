/** 第73弾（水辺の哺乳類と大型爬虫類）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['ookawauso', 'kobitokaba', 'mississippiwani', 'kamitsukigame', 'aldabrazougame'],
  beh: {
    ookawauso: ['herp', 0.35, { ground: 0 }], // コツメカワウソより大きいぶん、体長比では遅い
    kobitokaba: ['herp', 0.18, { ground: 0 }],
    mississippiwani: ['herp', 0.1, { ground: 0 }],
    kamitsukigame: ['herp', 0.1, { ground: 0 }],
    aldabrazougame: ['herp', 0.05, { ground: 0 }],
  },
  herp: { ookawauso: 'kotsumekawauso', kobitokaba: { like: 'kapibara', low: 0.83, tilt: 0.2 }, mississippiwani: { like: 'saltwatercroc', low: 0.97, tilt: 0.13 }, kamitsukigame: 'ishigame', aldabrazougame: 'kezume' },
};
