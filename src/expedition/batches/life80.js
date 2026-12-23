/** 第80弾（貝など）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['horagai', 'honegai', 'anboina', 'scalyfoot', 'kairoudouketsu', 'ibarakanzashi'],
  // 貝の速さは、巻貝がはう速さ（毎分 数cm〜10cm。種ごとの実測は見つからない）を体長/秒に直した推定値。
  // ゲームの側に毎秒 2mm（毎分 12cm）の下限があるので（lifeMotion.js の cs）、実際はどれも毎分 12cm になる
  beh: {
    horagai: ['walk', 0.005, { sand: true }], // 約10cm/分
    honegai: ['walk', 0.006, { sand: true }], // 約4cm/分
    anboina: ['walk', 0.008, { sand: true }], // 約6cm/分（巻貝一般で 8cm/分未満）
    scalyfoot: ['walk', 0.005, { sand: true }], // 約1cm/分
    kairoudouketsu: ['burrow', 0, { fixed: true, sand: true }], // 底に立ったまま動かない
    ibarakanzashi: ['burrow', 0, { fixed: true, sand: true, apart: 0.62 }], // えらは驚くと引っ込むが、管は動かない
  },
};
