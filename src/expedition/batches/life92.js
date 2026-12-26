/** 第92弾（クラゲB（ヒドロクラゲ・箱クラゲ・クシクラゲ・管クラゲなど））の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: [
    'kabutokurage', 'urikurage', 'fuusenkurage', 'choukurage', 'dofleinkurage', 'kamikurage', 'karakasakurage', 'giyamankurage',
    'kaginotekurage', 'akachouchin', 'andonkurage', 'hikurage', 'katsuonokanmuri', 'bouzunira', 'daioukurage',
  ],
  beh: {
    kabutokurage: ['wander', 0.1, { pause: 0.3, layer: [0.3, 0.9] }],
    urikurage: ['wander', 0.1, { pause: 0.3, layer: [0.3, 0.9] }],
    fuusenkurage: ['wander', 0.1, { pause: 0.3, layer: [0.3, 0.9] }],
    choukurage: ['wander', 0.1, { pause: 0.3, layer: [0.3, 0.9] }],
    dofleinkurage: ['pulse', 0.08, { layer: [0.4, 0.95], trail: true }],
    kamikurage: ['pulse', 0.08, { layer: [0.4, 0.95], trail: true }],
    karakasakurage: ['pulse', 0.08, { layer: [0.4, 0.95], trail: true }],
    giyamankurage: ['pulse', 0.08, { layer: [0.4, 0.95], trail: true }],
    kaginotekurage: ['pulse', 0.08, { layer: [0.4, 0.95], trail: true }],
    akachouchin: ['pulse', 0.08, { layer: [0.4, 0.95], trail: true }],
    andonkurage: ['pulse', 0.25, { layer: [0.4, 0.95], trail: true }],
    hikurage: ['pulse', 0.25, { layer: [0.4, 0.95], trail: true }],
    katsuonokanmuri: ['pulse', 0.04, { layer: [0.88, 0.98], afloat: 0.01 }], // 盤を水面に置き、帆を空中へ出す
    bouzunira: ['pulse', 0.03, { layer: [0.4, 0.95], trail: true }],
    daioukurage: ['pulse', 0.04, { layer: [0.4, 0.95], trail: true }],
  },
};
