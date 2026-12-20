/**
 * ウミウシが乗る相手（食べもの・すみか）。形は src/flora/slugHosts.js、カイメンの質感は slugHostSponge.js。
 * basis：根拠。'photo' 参考画像（reference/fish/<和名>/）で、体の下かすぐ横に写っている / 'species' その種での報告がある。
 * photo：読み取った画像。sure：'mid' は、分類まで言い切れないもの（見た目だけ合わせた）。src：出典。
 * 色は、photo があれば写真の背景を測った値、無ければ出典の色名から決めた値。
 * 石灰藻・岩・砂だけの背景は、相手とみなさない（ユーザーの指示、2026-12-20）。ここに無い種は情報待ち。
 */
const FORUM = 'https://www.seaslugforum.net/';
export const SLUG_HOSTS = {
  // カイメン（写真から）
  senten: { kind: 'sponge', tex: 'film', host: '赤茶のなめらかなカイメン', basis: 'photo', photo: 'ref-2', c: [0x7c4232, 0x945848, 0xa87b6e, 0x3c211c], thick: 0.02, bump: 0.035, mott: 0.22, noise: 0.22, pore: 46, grain: 34, osc: 3, oscR: 0.022, rim: 0.006, k: 3 },
  senhime: { kind: 'sponge', tex: 'film', host: '暗い赤の、穴だらけのカイメン', basis: 'photo', photo: 'ref-1', sure: 'mid', c: [0x3a0609, 0x6a1210, 0x8c2c2a, 0x120204], bump: 0.07, mott: 0.4, osc: 62, oscGap: 0.11, oscR: 0.032, rim: 0.014, pore: 20, k: 5 },
  pandatsuno: { kind: 'sponge', tex: 'lobe', host: '朱色のなめらかなカイメン', basis: 'photo', photo: 'ref-1', sure: 'mid', c: [0x8e3021, 0xb4472c, 0xd08066, 0x461914], cell: 0.5, amp: 0.16, bump: 0.03, mott: 0.4, noise: 0.08, osc: 3, oscR: 0.034, rim: 0.012, k: 2 },
  madarairo: { kind: 'sponge', tex: 'film', host: '赤橙のうすいカイメン', basis: 'photo', photo: 'ref-top', sure: 'mid', c: [0x541407, 0x7a2410, 0xa2431c, 0x2c0902], patch: 0.55, thick: 0.02, bump: 0.06, mott: 0.4, noise: 0.25, pore: 24, grain: 60, k: 7 },
  kyarameru: { kind: 'sponge', tex: 'fold', host: '黄褐色の、畝のあるカイメン', basis: 'photo', photo: 'ref-top', sure: 'mid', c: [0x3c2008, 0x6f4516, 0xaf874b, 0x291203], gap: 0.06, amp: 0.04, bump: 0.07, mott: 0.15, grain: 30, osc: 4, oscR: 0.03, rim: 0.01, k: 4 },
  shirahime: { kind: 'sponge', tex: 'cone', host: '黄色のうすいカイメン', basis: 'photo', photo: 'main', sure: 'mid', c: [0xb09a48, 0xd0c878, 0xe4e0a4, 0x7a5a28], amp: 0.04, coneGap: 0.2, bump: 0.05, mott: 0.15, osc: 5, oscR: 0.02, rim: 0.006, k: 6 },
  mizoreumiushi: { kind: 'sponge', tex: 'film', host: '黒褐色のカイメン（Semitaspongia 属）', basis: 'photo', photo: 'ref-top', c: [0x2a1e1a, 0x453933, 0x66574c, 0x0c0706], thick: 0.04, bump: 0.085, mott: 0.22, noise: 0.16, osc: 11, oscR: 0.022, rim: 0.008, grain: 26, k: 6, src: FORUM + 'showall/chrowill' },
  // カイメン（報告から）
  aoumiushi: { kind: 'sponge', tex: 'cone', host: '青灰色の、砂まじりのカイメン（Dysidea 属）', basis: 'species', c: [0x66707f, 0x929cab, 0xc6ccd4, 0x343c48], gap: 0.062, coneGap: 0.14, amp: 0.07, bump: 0.07, osc: 6, oscR: 0.036, rim: 0.03, grain: 90, k: 5, src: 'https://www.eurekalert.org/news-releases/1055051' },
  kikamoyo: { kind: 'sponge', tex: 'cone', host: '紫のうすいカイメン（Chelonaplysilla violacea）', basis: 'species', c: [0x3a1a54, 0x67387e, 0xa878c0, 0x1c0c2c], coneGap: 0.19, amp: 0.06, thick: 0.01, bump: 0.02, mott: 0.12, osc: 4, oscR: 0.022, rim: 0.02, k: 3, src: FORUM + 'message/20633' },
  quadricolor: { kind: 'finger', host: '赤い指形のカイメン（Negombata magnifica）', basis: 'species', c: [0xa82a18, 0xe2572e, 0x5a1208], src: FORUM + 'showall/chroquad' },
  shiraito: { kind: 'finger', host: '橙色のカイメン（Negombata 属）', basis: 'species', c: [0xb8501c, 0xf08a3c, 0x6a2a0c], src: FORUM + 'find/23335' },
  annaumiushi: { kind: 'sponge', tex: 'lobe', host: '黒いカイメン（Petrosaspongia 属）', basis: 'species', c: [0x1c1917, 0x3a332f, 0x60554d, 0x0a0808], cell: 0.3, amp: 0.12, bump: 0.03, osc: 5, oscR: 0.03, rim: 0.01, pore: 24, grain: 20, k: 8, src: FORUM + 'showall/chroanna' },
  kiiroumiushi: { kind: 'sponge', tex: 'lobe', host: 'クリーム色の、穴だらけのカイメン（Hyattella intestinalis）', basis: 'species', c: [0xa88a62, 0xd6c196, 0xeee0c0, 0x4a3a28], cell: 0.4, amp: 0.08, bump: 0.07, mott: 0.12, osc: 24, oscGap: 0.19, oscR: 0.055, rim: 0.012, k: 2, src: FORUM + 'showall/glosatro' },
  nishikiumiushi: { kind: 'sponge', tex: 'cone', host: '青灰色のカイメン（Dysideidae）', basis: 'species', c: [0x46607a, 0x7b95aa, 0xb4c6d2, 0x22303e], coneGap: 0.24, amp: 0.1, bump: 0.09, osc: 9, oscR: 0.05, rim: 0.05, k: 4, src: FORUM + 'showall/ceratril' },
  // コケムシ・ホヤ
  hiroumiushi: { kind: 'crust', host: 'とげのあるコケムシ（Integripelta acanthus）', basis: 'species', c: [0xd8688c, 0xf2a4b8], spine: 230, bump: 0.04, src: 'https://publication.plazi.org/GgServer/html/455787E29443FFB2FEC8F9A4FBBF9228' },
  tosakaryugu: { kind: 'sponge', tex: 'lobe', host: '橙色の群体ボヤ', basis: 'photo', photo: 'ref-top', sure: 'mid', c: [0xb05a30, 0xe4955b, 0xf2bd92, 0x722f20], cell: 0.3, amp: 0.1, bump: 0.05, mott: 0.15, noise: 0.06, osc: 16, oscGap: 0.2, oscR: 0.04, rim: 0.035, k: 9, src: FORUM + 'showall/nembcris' },
  // 刺胞動物
  mukademino: { kind: 'stalk', host: '1本ずつ立つヒドロ虫（Ralpharia 属）', basis: 'species', c: [0xb08a68, 0xe07a70, 0xf6e6dc], src: FORUM + 'showall/pteriant' },
  shirohokuyo: { kind: 'web', host: '網につながった八放サンゴ（ポリプは縮んだ姿）', basis: 'photo', photo: 'main', c: [0xa08c84, 0xd8c8bc, 0x6c9cd0, 0x3450a0], src: FORUM + 'find/tritfest' },
  aomino: { kind: 'raft', host: 'ギンカクラゲ（Porpita）', basis: 'species', c: [0xd8dcc8, 0x3f78c8, 0x2a56b8], src: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11912302/' },
  // 海藻
  tengumo: { kind: 'fan', host: 'ハウチワ類（Avrainvillea）', basis: 'photo', photo: 'ref-top', c: [0x1a430c, 0x2c5e18, 0x4c7a2a], grain: 24, src: 'https://sealifebase.ca/summary/2385500' },
  hohobenimo: { kind: 'fan', host: 'ハウチワ類（Avrainvillea）', basis: 'photo', photo: 'ref-3', c: [0x4e4e16, 0x78782a, 0x97914a], grain: 150 },
  minamiaomo: { kind: 'fan', host: 'ハウチワ類（Avrainvillea）', basis: 'photo', photo: 'ref-1', c: [0x8c9638, 0xb7bd5e, 0xd6ddb1], grain: 70, line: 1, fringe: 90 },
  kanokouroko: { kind: 'fan', host: '細い筋のある、うすい葉の緑藻', basis: 'photo', photo: 'ref-top', c: [0x8fa868, 0xbccf9c, 0xd8e4c8], R: 1.35, fringe: 0, line: 1, grain: 40, tilt: 0.3 },
  kurosujiuroko: { kind: 'fan', host: 'ハゴロモ類（Udotea）', basis: 'photo', photo: 'ref-top', c: [0x78a480, 0xa8ccb8, 0xd0e4da], R: 1.25, fringe: 0, line: 1, grain: 20, tilt: 0.32, src: 'https://www.reeflex.net/tiere/6646_Cyerce_nigra.htm' },
  // 砂
  benishibori: { kind: 'sand', host: '砂とミズヒキゴカイ類（Cirratulidae）', basis: 'species', c: [0xc8b490, 0xe6d8b8, 0xd8563a], src: FORUM + 'showall/bullline' },
};
