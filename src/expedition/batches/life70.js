/** 第70弾（深海魚A）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['fukurounagi', 'darumazame', 'pelicanankou', 'onibouzugisu', 'mitsumatayariuo'],
  beh: {
    fukurounagi: ['cruise', 0.12, { layer: [0.1, 0.6] }], // 口を開けたまま、ゆっくり漂うように泳ぐ
    darumazame: ['cruise', 0.4, { burst: 4, every: 60, layer: [0.2, 0.8] }], // ゆっくり泳ぎ、獲物へ一気に寄る
    pelicanankou: ['wander', 0.1, { pause: 0.8, layer: [0.15, 0.6] }], // 底に座らず、中層に浮かんで待つ
    onibouzugisu: ['wander', 0.2, { pause: 0.6, layer: [0.1, 0.6] }],
    mitsumatayariuo: ['cruise', 0.25, { layer: [0.1, 0.7] }], // 体をくねらせて中層を泳ぐ
  },
  style: { fukurounagi: 'ang', mitsumatayariuo: 'ang' },
};
