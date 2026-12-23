import { addBatch } from './batches/life.js';

/**
 * 周回する海獣とウミガメの「気分」と欲求の値（lifeWill.js）。秒は、欲求が 0→1 に満ちるまで（負は 1→0 に消えるまで）。
 * 水槽を少し見ているあいだに一通り出るよう、実際より短くしてある。速さ・時間・欲求の秒数は【未】（見た目で決めた値）。
 *
 * 行動の種類と向き（多い・少ない）の出典（要旨まで読んだもの）
 *   飼育下のハンドウイルカは、水底や水面でじっとする・ゆっくり輪を描いて泳ぐ、の3つで休み、昼にも観察時間の38.5%を占める。
 *     休むあいだは息つぎが減る：Sekiguchi・Kohshima 2003 10.1016/s0031-9384(03)00119-7
 *   シャチの息つぎは、移動より休むときに少ない：10.1371/journal.pone.0302758（2024）
 *   アオウミガメは、底でじっと休む潜水のあと水面で5〜7回続けて息をつぎ、食べる・移動する潜水のあとは数回で潜る：
 *     Okuyama ら 2014 10.1098/rspb.2014.0040。同じ深さに長くとどまり、短く浮いてまた同じ深さへ潜る：Hays ら 2000 10.1006/anbe.1999.1326
 *   ウミガメは90%以上を水中で過ごす（アカウミガメ）：10.1242/jeb.037184（2010）
 *   海牛が底で休む・アシカの仲間が水面に体を横たえて休む【未】
 */

/**
 * 気分ごとの泳ぎ方。speed は速さの倍率、layer は泳ぐ高さ（種の範囲の中での割合。下0〜上1）、t は続ける時間、
 * ev は、その気分のあいだに1回だけする姿勢（lifeCruise.js の EVENTS）
 */
const WHALE = {
  mood: {
    travel: { speed: 1, layer: [0, 1], t: [20, 45] },
    rest: { speed: 0.45, layer: [0.75, 1], t: [20, 40] }, // 水面の近くを、ゆっくり
    play: { speed: 1.25, layer: [0.5, 1], t: [14, 30] }, // 速く泳ぎ、跳躍を続ける
    explore: { speed: 0.7, layer: [0, 0.35], t: [14, 30] }, // 底の近くを見て回る
  },
  need: {
    air: { else: 45 },
    tired: { travel: 120, play: 45, explore: 100, rest: -30 },
    play: { play: -30, rest: 160, else: 75 },
    curious: { explore: -20, else: 80 },
  },
};
/** 大きなクジラ：疲れにくく、めったに跳ねない */
const GIANT = { ...WHALE, need: { ...WHALE.need, air: { else: 60 }, play: { play: -20, else: 130 } } };
/** マナティー・ジュゴン：底に着いて休み、底の草を食べ歩く。遊びの跳躍はしない */
const SEACOW = {
  mood: {
    travel: { speed: 1, layer: [0.2, 1], t: [20, 45] },
    rest: { speed: 0.5, layer: [0, 0.3], t: [30, 60], ev: 'sleep' },
    explore: { speed: 0.45, layer: [0, 0.15], t: [30, 60] },
  },
  need: {
    air: { rest: 75, else: 55 },
    tired: { travel: 90, explore: 130, rest: -40 },
    curious: { explore: -45, else: 60 }, // 食べたい気持ちを兼ねる
  },
};
/** ウミガメ：底に着いて休み、底の近くで食べ、息つぎのたびに水面へ上がる。休むあいだは息が長く続く */
const TURTLE = {
  mood: {
    travel: { speed: 1, layer: [0.1, 0.9], t: [25, 50] },
    rest: { speed: 0.5, layer: [0, 0.2], t: [40, 80], ev: 'sleep' },
    explore: { speed: 0.5, layer: [0, 0.2], t: [25, 50] },
  },
  need: {
    air: { rest: 110, else: 60 },
    tired: { travel: 80, explore: 110, rest: -50 },
    curious: { explore: -40, else: 70 }, // 食べたい気持ちを兼ねる
  },
};
/** アシカ・オットセイ・トド：水面に体を横たえて休み、よく遊ぶ */
const SEALION = {
  mood: { ...WHALE.mood, rest: { speed: 0.6, layer: [0.7, 1], t: [28, 50], ev: 'bask' } },
  need: { ...WHALE.need, air: { rest: -5, else: 45 }, tired: { travel: 110, play: 60, explore: 110, rest: -25 }, play: { play: -30, else: 65 } },
};

export const WILL = {
  whale: WHALE,
  turtle: TURTLE,
  shachi: GIANT,
  kobiregondou: GIANT,
  jugon: SEACOW,
  manatee: SEACOW,
  africanmanatee: SEACOW,
  amazonmanatee: SEACOW,
  ashika: SEALION,
  todo: SEALION,
  minamiottosei: SEALION,
  otaria: SEALION,
};
addBatch(WILL, 'will'); // 第70〜80弾（batches/lifeNN.js）
