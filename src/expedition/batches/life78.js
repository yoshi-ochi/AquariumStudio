/** 第78弾（クラゲなど）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['kitayuureikurage', 'habukurage', 'benikurage', 'obikurage', 'hikariboya'],
  beh: {
    kitayuureikurage: ['pulse', 0.04, { layer: [0.4, 0.95], trail: true }], // 長い触手の先を底に着けない
    habukurage: ['pulse', 0.25, { layer: [0.4, 0.95], trail: true }], // 触手の先を底に着けない。クラゲとしては速く泳ぐ
    benikurage: ['pulse', 0.15, { layer: [0.3, 0.9] }],
    obikurage: ['wander', 0.12, { pause: 0.4, layer: [0.3, 0.9] }], // 帯の体を横に波打たせる
    hikariboya: ['wander', 0.05, { pause: 0.2, layer: [0.3, 0.9] }], // 閉じた端を前に、群体の水の噴き出しでゆっくり進む（横向きの筒なので pulse ではなく wander）
  },
  style: { obikurage: 'ang', hikariboya: 'mola' }, // ang 体全体に波を流す、mola 体は波打たせない
};
