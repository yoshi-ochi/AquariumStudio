/** 第74弾（トカゲ・ヘビ・両生類）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['mizuootokage', 'seguroumihebi', 'ooanaconda', 'nihonamagaeru', 'akameamagaeru', 'komorigaeru', 'horaimori'],
  beh: {
    mizuootokage: ['herp', 0.2, { ground: 0 }],
    seguroumihebi: ['cruise', 0.35, { layer: [0.4, 0.97], events: ['breathe'] }], // 一生を海で過ごす。陸へ上がらず、水面の近くを泳ぐ
    ooanaconda: ['herp', 0.08, { ground: 0 }],
    nihonamagaeru: ['herp', 0.5, { ground: 0 }],
    akameamagaeru: ['herp', 0.4, { ground: 0 }],
    komorigaeru: ['herp', 0.15, { ground: 0 }], // 一生を水の中で過ごす
    horaimori: ['herp', 0.12, { ground: 0 }],
  },
  style: { seguroumihebi: 'ang' },
  herp: { mizuootokage: 'saltwatercroc', ooanaconda: 'seakrait', nihonamagaeru: 'dartfrog', akameamagaeru: 'dartfrog', komorigaeru: 'axolotl', horaimori: 'axolotl' },
};
