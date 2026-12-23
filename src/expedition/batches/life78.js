/** 第78弾（クラゲなど）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['kitayuureikurage', 'habukurage', 'benikurage'],
  beh: {
    kitayuureikurage: ['pulse', 0.04, { layer: [0.4, 0.95], trail: true }], // 長い触手の先を底に着けない
    habukurage: ['pulse', 0.25, { layer: [0.4, 0.95], trail: true }], // 触手の先を底に着けない。クラゲとしては速く泳ぐ
    benikurage: ['pulse', 0.15, { layer: [0.3, 0.9] }],
    obikurage: ['wander', 0.12, { pause: 0.4, layer: [0.3, 0.9] }], // 帯の体を横に波打たせる
    hikariboya: ['pulse', 0.05, { layer: [0.3, 0.9] }], // 群体の水の噴き出しで、ゆっくり進む
  },
};
