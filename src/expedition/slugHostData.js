/**
 * ウミウシが乗る相手（食べもの・すみか）。形は src/flora/slugHosts.js。
 * basis：'species' その種での報告がある / 'genus' 同じ属の報告からの推定。src：出典。ここに無い種は情報待ち。
 * 色は、出典の色名から決めた値（出典に色が無いものは推定）。
 */
const FORUM = 'https://www.seaslugforum.net/';
export const SLUG_HOSTS = {
  // カイメン
  aoumiushi: { kind: 'crust', host: 'カイメン（Dysidea 属）', basis: 'species', c: [0x7d8698, 0xb9c0cc, 0x3a4250], osc: 8, pipe: 0.05, cone: 90, bump: 0.06, k: 5, src: 'https://www.eurekalert.org/news-releases/1055051' },
  kikamoyo: { kind: 'crust', host: '紫のカイメン（Chelonaplysilla violacea）', basis: 'species', c: [0x4a2468, 0x8a52a8, 0x2a1440], osc: 5, pipe: 0.04, cone: 120, bump: 0.03, k: 3, src: FORUM + 'message/20633' },
  quadricolor: { kind: 'finger', host: '赤い指形のカイメン（Negombata magnifica）', basis: 'species', c: [0xa82a18, 0xe2572e, 0x5a1208], src: FORUM + 'showall/chroquad' },
  shiraito: { kind: 'finger', host: '橙色のカイメン（Negombata 属）', basis: 'species', c: [0xb8501c, 0xf08a3c, 0x6a2a0c], src: FORUM + 'find/23335' },
  mizoreumiushi: { kind: 'crust', host: '灰色のカイメン（Semitaspongia 属）', basis: 'species', c: [0x4c4f55, 0x83868a, 0x1e2024], osc: 7, pipe: 0.04, cone: 110, bump: 0.09, k: 6, src: FORUM + 'showall/chrowill' },
  annaumiushi: { kind: 'crust', host: '黒いカイメン（Petrosaspongia 属）', basis: 'species', c: [0x2a2624, 0x564c46, 0x100e0d], osc: 5, pipe: 0.03, cone: 70, bump: 0.1, k: 8, src: FORUM + 'showall/chroanna' },
  kiiroumiushi: { kind: 'crust', host: 'クリーム色のカイメン（Hyattella intestinalis）', basis: 'species', c: [0xb89a72, 0xe6d6b4, 0x4a3a28], osc: 12, pipe: 0.1, bump: 0.09, src: FORUM + 'showall/glosatro' },
  nishikiumiushi: { kind: 'crust', host: '青灰色のカイメン（Dysideidae）', basis: 'species', c: [0x55708c, 0x9db4c6, 0x22303e], osc: 10, pipe: 0.05, cone: 60, bump: 0.07, k: 4, src: FORUM + 'showall/ceratril' },
  senhime: { kind: 'net', host: '石灰海綿（Calcarea）', basis: 'genus', c: [0xb8a860, 0xf2e6a0, 0x6a5a28], src: FORUM + 'showall/aegivill' },
  // コケムシ・ホヤ
  hiroumiushi: { kind: 'crust', host: 'とげのあるコケムシ（Integripelta acanthus）', basis: 'species', c: [0xd8688c, 0xf2a4b8, 0x8a3050], spine: 230, bump: 0.04, src: 'https://publication.plazi.org/GgServer/html/455787E29443FFB2FEC8F9A4FBBF9228' },
  tosakaryugu: { kind: 'squirt', host: '緑の群体ボヤ（Eudistoma olivaceum）', basis: 'species', c: [0x2f5a34, 0x7fae5c, 0x1c3a20], src: FORUM + 'showall/nembcris' },
  // 刺胞動物
  mukademino: { kind: 'stalk', host: '1本ずつ立つヒドロ虫（Ralpharia 属）', basis: 'species', c: [0xb08a68, 0xe07a70, 0xf6e6dc], src: FORUM + 'showall/pteriant' },
  shirohokuyo: { kind: 'polyps', host: '八放サンゴ（Clavularia）', basis: 'species', c: [0x8a6a58, 0xc89a78, 0xe8c8a4], src: FORUM + 'find/tritfest' },
  aomino: { kind: 'raft', host: 'ギンカクラゲ（Porpita）', basis: 'species', c: [0xd8dcc8, 0x3f78c8, 0x2a56b8], src: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11912302/' },
  // 海藻・砂
  tengumo: { kind: 'fan', host: 'ハウチワ類（Avrainvillea）', basis: 'species', c: [0x2c5a2c, 0x5c8a3c, 0x86a850], src: 'https://sealifebase.ca/summary/2385500' },
  kurosujiuroko: { kind: 'fan', host: 'ハゴロモ類（Udotea）', basis: 'species', c: [0x4a9a4a, 0x8acc6a, 0xc4e2a0], R: 1.25, fringe: 0, tilt: 0.32, src: 'https://www.reeflex.net/tiere/6646_Cyerce_nigra.htm' },
  benishibori: { kind: 'sand', host: '砂とミズヒキゴカイ類（Cirratulidae）', basis: 'species', c: [0xc8b490, 0xe6d8b8, 0xd8563a], src: FORUM + 'showall/bullline' },
};
