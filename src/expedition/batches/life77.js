/** 第77弾（頭足類）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['mimicoctopus', 'mejirodako', 'aoigai', 'murasakidako', 'mimiika', 'daiouhouzukiika'],
  beh: {
    mimicoctopus: ['walk', 0.2, { sand: true }], // 昼に開けた砂地をはって動く
    mejirodako: ['walk', 0.15, { sand: true }],
    aoigai: ['wander', 0.2, { pause: 0.5, layer: [0.5, 0.95], ground: 0.3 }], // 殻ごと海面近くを漂う
    murasakidako: ['wander', 0.4, { pause: 0.3, layer: [0.4, 0.95], ground: 0.3 }], // 海面近くを泳ぐ
    mimiika: ['wander', 0.4, { pause: 0.6, layer: [0.03, 0.4], back: true }],
    daiouhouzukiika: ['cruise', 0.12, { layer: [0.1, 0.7] }], // 待ち伏せ型で、動きは遅いとされる
  },
  style: { murasakidako: 'magn', mimiika: 'chim', daiouhouzukiika: 'ceph' }, // magn 膜をなびかせる、chim 丸いひれで羽ばたく
};
