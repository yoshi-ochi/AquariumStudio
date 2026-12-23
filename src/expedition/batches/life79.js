/** 第79弾（棘皮動物）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['aohitode', 'onihitode', 'manjuuhitode', 'gangaze', 'manamako', 'senjunamako'],
  // 速さは実測の分速を体長/秒に直した値。遅すぎて止まって見える種は、動いていると分かる下限（0.004〜0.005）まで上げた。出典は各モデルの先頭の表
  beh: {
    aohitode: ['walk', 0.006, { sand: true }], // 約8cm/分
    onihitode: ['walk', 0.019, { sand: true }], // 約35cm/分。ヒトデでは速い
    manjuuhitode: ['walk', 0.004, { sand: true }], // 実測は 3cm/分より遅い
    gangaze: ['walk', 0.02, { sand: true }], // 長いとげと管足で歩く。逃げるときは約50cm/分
    manamako: ['walk', 0.004, { sand: true }], // 毎秒 0.7mm 未満
    senjunamako: ['walk', 0.005, { sand: true, gait: 0.04 }], // 実測は毎時 65cm まで。管足を交互に踏み出す
  },
};
