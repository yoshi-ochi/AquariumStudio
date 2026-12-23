/** 第91弾（クラゲA（鉢クラゲ））の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
export default {
  ready: ['pelagia', 'atlanticnettle', 'compassjelly', 'blacknettle', 'murasakikurage', 'colorjelly', 'cannonball', 'cotylorhiza', 'bizenkurage', 'barreljelly', 'ebikurage', 'ibokurage', 'kitamizukurage', 'atolla', 'kurokamuri'],
  beh: {
    pelagia: ['pulse', 0.05, { layer: [0.4, 0.95], trail: true }],
    atlanticnettle: ['pulse', 0.05, { layer: [0.4, 0.95], trail: true }],
    compassjelly: ['pulse', 0.05, { layer: [0.4, 0.95], trail: true }],
    blacknettle: ['pulse', 0.05, { layer: [0.4, 0.95], trail: true }],
    murasakikurage: ['pulse', 0.05, { layer: [0.4, 0.95], trail: true }],
    colorjelly: ['pulse', 0.12, { layer: [0.3, 0.9] }],
    cannonball: ['pulse', 0.12, { layer: [0.3, 0.9] }],
    cotylorhiza: ['pulse', 0.05, { layer: [0.3, 0.9] }],
    bizenkurage: ['pulse', 0.05, { layer: [0.3, 0.9], trail: true }],
    barreljelly: ['pulse', 0.05, { layer: [0.3, 0.9], trail: true }],
    ebikurage: ['pulse', 0.05, { layer: [0.3, 0.9] }],
    ibokurage: ['pulse', 0.05, { layer: [0.3, 0.9], trail: true }],
    kitamizukurage: ['pulse', 0.05, { layer: [0.3, 0.9] }],
    atolla: ['pulse', 0.05, { layer: [0.4, 0.95], trail: true }],
    kurokamuri: ['pulse', 0.05, { layer: [0.4, 0.95], trail: true }],
  },
};
