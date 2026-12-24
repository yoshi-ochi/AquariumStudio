/** 第95弾（金魚の品種30）の行動と、形ができた種の一覧。書き方は life.js の先頭。import は書かない */
// 速さは体形からの推定：細長い体は速く、丸い体は遅い。背びれが無い・目やこぶが大きい品種はさらに遅い
const swift = ['wander', 0.7, { pause: 0.3, layer: [0.15, 0.85], school: true, events: ['peck'] }];
const round = ['wander', 0.4, { pause: 0.4, layer: [0.1, 0.8], events: ['peck'] }];
const slow = ['wander', 0.28, { pause: 0.5, layer: [0.06, 0.6], events: ['peck'] }];

const beh = {
  comet: swift, shubunkin: swift, bristolshubunkin: swift, shonaikingyo: swift, yanagidemekin: swift, jikin: swift, kingyoaurora: swift,
  tamasaba: round, calicoryukin: round, tosakin: slow, chobi: slow, sanshokudemekin: round, azumanishiki: round, kingyotancho: round,
  seibungyo: round, chakin: round, ryugan: round, hamanishiki: slow, chinshurin: slow, horyu: slow,
  osakaranchu: slow, nankin: round, edonishiki: slow, kyonishiki: slow, sakuranishiki: slow, tsugarunishiki: round, shukin: slow,
  hanafusa: slow, suihogan: slow, chotengan: slow,
};

export default { ready: Object.keys(beh), beh };
