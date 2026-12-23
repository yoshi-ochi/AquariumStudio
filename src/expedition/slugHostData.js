/**
 * ウミウシが乗る相手（食べもの・すみか）。形は src/flora/slugHosts.js、カイメンの質感は slugHostSponge.js。
 * basis：根拠。'photo' 参考画像（reference/fish/<和名>/）で、体の下かすぐ横に写っている / 'species' その種での報告がある。
 * photo：読み取った画像。sure：'mid' は、分類まで言い切れないもの（見た目だけ合わせた）。src：出典。
 * 色は、photo があれば写真の背景を測った値、無ければ出典の色名から決めた値。
 * 石灰藻・岩・砂だけの背景は、相手とみなさない（ユーザーの指示、2026-12-20）。ここに無い種は情報待ち。
 */
const FORUM = 'https://www.seaslugforum.net/';
const ZUKAN = 'https://seaslug.world/species/';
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
  // ── 第6〜9弾（参照なし型、2026-12-23）。すべて「その種での報告」から。色は出典の色名、色の記載が無いものは sure: 'mid' ──
  // カイメン
  shirousagi: { kind: 'sponge', tex: 'cone', host: '桃色のうすいカイメン（Darwinella 属）', basis: 'species', c: [0xc06480, 0xe894a8, 0xf8c4cc, 0x7a3448], coneGap: 0.15, amp: 0.045, thick: 0.012, bump: 0.04, mott: 0.15, osc: 4, oscR: 0.02, rim: 0.01, k: 7, src: 'https://seaslugsofhawaii.com/species/Verconia-simplex-a.html' },
  renge: { kind: 'sponge', tex: 'cone', host: '灰紫色のカイメン（Euryspongia 属）', basis: 'species', sure: 'mid', c: [0x6a5a70, 0x9a8aa0, 0xc8bccc, 0x382c40], coneGap: 0.2, amp: 0.075, thick: 0.03, bump: 0.08, mott: 0.2, osc: 8, oscR: 0.034, rim: 0.03, grain: 34, k: 9, src: FORUM + 'showall/meximult' },
  igaguri: { kind: 'sponge', tex: 'film', host: 'オリーブ褐色の、ごくうすいカイメン（Halisarca metabola）', basis: 'species', c: [0x4c4a28, 0x75703e, 0xa09a68, 0x28260f], patch: 0.6, thick: 0.012, bump: 0.055, mott: 0.3, noise: 0.12, osc: 5, oscR: 0.018, rim: 0.005, k: 5, src: FORUM + 'showall/cadlorna' },
  mikado: { kind: 'sponge', tex: 'lobe', host: '黄褐色のカイメン（Halichondria 属）', basis: 'species', c: [0x8a6a24, 0xb8943c, 0xdcc070, 0x4a340e], cell: 0.42, amp: 0.12, bump: 0.07, mott: 0.2, noise: 0.1, osc: 14, oscGap: 0.24, oscR: 0.04, rim: 0.045, k: 4, src: FORUM + 'showall/hexasang' },
  buchiumiushi: { kind: 'sponge', tex: 'lobe', host: '青いカイメン（Haliclona・Xestospongia のなかま）', basis: 'species', c: [0x3c5c94, 0x6488bc, 0x9cb8dc, 0x1c2c50], cell: 0.34, amp: 0.13, bump: 0.05, mott: 0.15, noise: 0.08, osc: 20, oscGap: 0.2, oscR: 0.045, rim: 0.05, k: 6, src: FORUM + 'showall/jorufune' },
  pineapple: { kind: 'sponge', tex: 'lobe', host: '暗い灰色の、丸いカイメン（種は未同定）', basis: 'species', sure: 'mid', c: [0x34363a, 0x54575c, 0x7c8086, 0x141518], cell: 0.62, amp: 0.26, bump: 0.03, mott: 0.12, noise: 0.08, osc: 4, oscR: 0.04, rim: 0.012, pore: 40, k: 3, src: FORUM + 'find/21729' },
  koibo: { kind: 'sponge', tex: 'cone', host: '橙色の、とげだったカイメン（Acanthella 属）', basis: 'species', c: [0xb04a14, 0xe87a24, 0xf8ac58, 0x6a2608], coneGap: 0.15, amp: 0.17, thick: 0.04, bump: 0.08, mott: 0.12, osc: 6, oscR: 0.034, rim: 0.02, k: 8, src: FORUM + 'showall/phylpust' },
  kiiroibo: { kind: 'sponge', tex: 'lobe', host: '濃い赤橙のカイメン（Higginsia massalis）', basis: 'species', c: [0x8c2410, 0xc8441c, 0xe87848, 0x4a1006], cell: 0.36, amp: 0.13, bump: 0.08, mott: 0.18, noise: 0.14, osc: 7, oscR: 0.032, rim: 0.012, grain: 14, k: 5, src: FORUM + 'showall/phylocel' },
  tatehidaibo: { kind: 'sponge', tex: 'lobe', host: '黄色いカイメン（Axinyssa aculeata）', basis: 'species', c: [0xb08a1c, 0xe0bc3c, 0xf4e07c, 0x6a4e0a], cell: 0.55, amp: 0.2, bump: 0.05, mott: 0.12, noise: 0.18, osc: 8, oscR: 0.04, rim: 0.016, k: 2, src: 'https://doi.org/10.1021/np030237j' },
  // コケムシ・ホヤ
  shiroibara: { kind: 'bush', host: '半透明の、枝分かれするコケムシ（Amathia 属）', basis: 'species', c: [0xb8a884, 0xe8e0c8], n: 11, src: FORUM + 'showall/okenjapo' },
  midoriryugu: { kind: 'bush', host: '青緑のコケムシ（Bugula dentata）', basis: 'species', c: [0x14505c, 0x38a4a8], n: 13, src: FORUM + 'showall/tambmoro' },
  koyanagi: { kind: 'bush', host: '白い、枝分かれするコケムシ', basis: 'species', sure: 'mid', c: [0xc8c0ac, 0xf8f4e8], n: 10, src: 'https://seaslugsofhawaii.com/species/Janolus-toyamensis-a.html' },
  hanayagi: { kind: 'bush', host: '淡い褐色のコケムシ（Bugula pacifica・Tricellaria）', basis: 'species', c: [0x9a8460, 0xdccca4], n: 13, src: ZUKAN + 'antiopella_fusca' },
  akafuchiryugu: { kind: 'tunicate', host: '濃い青の群体ボヤ（Sigillina signifera）', basis: 'species', c: [0x141c48, 0x2c44a0, 0x7cc8b0], src: FORUM + 'showall/nembkuba' },
  // ヒドロ虫
  akaeramino: { kind: 'stalk', host: 'ベニクダウミヒドラ（Ectopleura crocea）', basis: 'species', sure: 'mid', c: [0xd8a898, 0xe8506c, 0xf8c0b8], n: 17, src: 'https://doi.org/10.3800/pbr.9.105' },
  sakuramino: { kind: 'tree', host: 'センナリウミヒドラ（Solanderia misakiensis）', basis: 'species', c: [0x3a2028, 0x7a4038, 0xfaf0e8], src: ZUKAN + 'sakuraeolis_sakuracea' },
  keramamino: { kind: 'stalk', host: '柄のある小さなヒドロ虫（種は未同定）', basis: 'species', sure: 'mid', c: [0xc8b8a0, 0xf8f4ec, 0xffffff], n: 19, src: FORUM + 'find/19274' },
  goshikimino: { kind: 'feather', host: '褐色の、羽の形のヒドロ虫（Aglaophenia 属）', basis: 'species', c: [0x3c2a14, 0x7c6430, 0xb8a058], src: FORUM + 'showall/cuthdive' },
  adeyakamino: { kind: 'tree', host: '枝分かれするヒドロ虫（Eudendrium 属）', basis: 'species', c: [0x4a2c1c, 0x8c5430, 0xf09070], w: 0.036, n: 8, h: 0.9, src: FORUM + 'showall/flabexop' },
  kozakuramino: { kind: 'tree', host: '枝分かれするヒドロ虫（Eudendrium 属）', basis: 'species', sure: 'mid', c: [0x5a3a28, 0x9c6844, 0xf08878], w: 0.03, n: 9, h: 0.8, src: 'https://doi.org/10.2108/zsj.13.185' },
  matsukasa: { kind: 'feather', host: 'シロガヤ（Aglaophenia whiteleggei）', basis: 'species', sure: 'mid', c: [0x2a2018, 0xe8e4d8, 0xffffff], w: 0.18, src: ZUKAN + 'doto_japonica' },
  yubiumiushi: { kind: 'hydroid', host: '岩に生える小さなヒドロ虫の茂み', basis: 'species', sure: 'mid', c: [0x8a6c3c, 0xc8a868, 0xf4ecd4], n: 40, h: 0.16, src: FORUM + 'showall/bornstel' },
  hiodoshiyubi: { kind: 'feather', host: '羽の形のヒドロ虫（Plumularia 属）', basis: 'species', c: [0x6a4a28, 0xd8c8a0, 0xf8f4e4], w: 0.13, n: 18, src: FORUM + 'showall/bornangu' },
  suginoha: { kind: 'hydroid', host: '細く枝分かれするヒドロ虫（Obelia 属）', basis: 'species', sure: 'mid', c: [0x5c3422, 0xd8b898, 0xfaf4ea], n: 30, h: 0.24, src: 'https://doi.org/10.15298/invertzool.13.1.02' },
  // イソギンチャク・サンゴ
  iromino: { kind: 'anemone', host: '細長い触手のイソギンチャク（セイタカイソギンチャク類）', basis: 'species', c: [0x9a7c54, 0xb89868, 0xdccca4], src: FORUM + 'showall/spurneap' },
  iboyagimino: { kind: 'cup', host: 'イボヤギ（Tubastraea）', basis: 'species', c: [0xd85a1c, 0xf07c2c, 0xf8c43c], src: FORUM + 'showall/phesmela' },
  akaonimino: { kind: 'gorgon', host: '赤いヤギのなかま（種は未同定）', basis: 'species', sure: 'mid', c: [0x8c1c18, 0xcc3828, 0xf8f0e0], src: ZUKAN + 'facelinid_sp._7' },
  // 海藻
  usagimo: { kind: 'fan', host: 'ハウチワ類（Avrainvillea erecta）', basis: 'species', c: [0x2c5420, 0x4c7c34, 0x7ca050], grain: 40, src: ZUKAN + 'costasiella_usagi' },
  kusairomo: { kind: 'fan', host: 'ハウチワ類（Avrainvillea erecta）', basis: 'species', c: [0x305a22, 0x548638, 0x88ac58], grain: 60, src: ZUKAN + 'costasiella_paweli' },
  tentoumiushi: { kind: 'codium', host: 'ミルのなかま（Codium）', basis: 'species', c: [0x1c4420, 0x34703a, 0x68a45c], src: FORUM + 'showall/stilaure' },
  kuromidorigai: { kind: 'codium', host: 'ミル（Codium fragile）', basis: 'species', c: [0x1a3c1c, 0x2f6430, 0x5c9450], w: 0.115, n: 8, src: FORUM + 'showall/elysatro' },
  tamamiru: { kind: 'grape', host: '海ぶどうのなかま（Caulerpa racemosa）', basis: 'species', c: [0x3f8c24, 0x70bc34, 0xc8ec8c], src: FORUM + 'showall/stilsmar' },
  konohamidorigai: { kind: 'plume', host: 'ハネモのなかま（Bryopsis）', basis: 'species', c: [0x1f5c24, 0x3c8c38, 0x7cc45c], src: FORUM + 'showall/elysorna' },
  // 砂
  misugai: { kind: 'sand', host: '砂とミズヒキゴカイ類（Cirratulidae）', basis: 'species', c: [0xc8b490, 0xe6d8b8, 0xd8563a], src: ZUKAN + 'hydatina_physis' },
};

/** 餌調査待ち：調べても、その種での報告が見つからなかった種（推測で作らない）。why：分かっていること */
export const SLUG_HOST_PENDING = {
  akateniro: 'カイメン食（同じ科からの推定）。種の報告なし',
  shirayuki: 'カイメン食（同じ属からの推定）。種の報告なし',
  merenge: '体の成分はカイメン由来だが、どのカイメンかの報告なし',
  buchedenoel: 'カイメン食（同じ属からの推定）。種の報告なし',
  furieriibo: 'カイメン食。どのカイメンかの報告なし',
  miyakoumiushi: 'カイメン食（同じ属からの推定）。論文の報告なし',
  kannatsunozaya: 'コケムシ・ヒドロ虫食とされるが、種類の記載なし',
  konekoumiushi: 'ホヤかコケムシか、専門家も未確定',
  sagamiryugu: 'コケムシ群体の上で見つかるが、種類の記載なし',
  komidoriryugu: 'コケムシ食（同じ属からの推定）。種の報告なし',
  sakishimamino: 'ヒドロ虫食（同じ科からの推定）。種の報告なし',
  yubiwamino: 'ヒドロ虫食（同じ科からの推定）。種の報告なし',
  sesujimino: 'ヒドロ虫食とみられるが、種類の記載なし',
  rujumino: 'ヒドロ虫食（同じ科からの推定）。種の報告なし',
  kiiroumikocho: '食べものの報告なし',
  madarakocho: '同じ属は Dysidea 属のカイメンを食べる。種の報告なし',
  yamatomeribe: '頭巾で小さな甲殻類をすくう。着底する相手なし',
  karasukisewata: '砂地で、動く貝などを捕る。着底する相手なし',
  konayukitsubame: '砂地で、小さなヒラムシ類を捕る。着底する相手なし',
  nishikitsubame: '砂地で、小さなヒラムシ類を捕る。着底する相手なし',
};
