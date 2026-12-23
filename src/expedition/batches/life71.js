/** 第71弾（深海魚B）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['tenganmuneeso', 'bouengyo', 'ookuchihoshieso', 'nagazueeso', 'shigiunagi'],
  beh: {
    tenganmuneeso: ['wander', 0.2, { pause: 0.7, layer: [0.3, 0.8] }],
    bouengyo: ['vertical', 0.12, { layer: [0.35, 0.75], pitch: 1.3 }], // 体を立てて上を見る（立つ角度は推定）。尾びれの糸が下へ長くのびるので、高めの層に置く
    ookuchihoshieso: ['wander', 0.2, { pause: 0.6, layer: [0.1, 0.6] }],
    nagazueeso: ['rest', 0.08, { rest: [60, 180], ground: 0.34 }], // 3本のひれで海底に立つ。ground は体の中心から足先まで（nagazueeso.js の FOOT）
    shigiunagi: ['cruise', 0.2, { layer: [0.2, 0.7] }],
  },
  style: { shigiunagi: 'ang', nagazueeso: 'magn' }, // ナガヅエエソは体をくねらせず（足が滑って見えるため）、糸状の胸びれだけをなびかせる
};
