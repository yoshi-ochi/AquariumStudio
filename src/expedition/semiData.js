import { BIRD_LIFE } from './birdLife.js';
import { addBatch } from './batches/life.js';

/**
 * 半陸生の生き物の動きの値（lifeDiver.js・lifeSeal.js・lifeRaft.js・lifeWade.js）。時間は秒、速さは体長/秒、角度はラジアン。
 * 時間は、水槽を少し見ているあいだに一通りの行動が出るよう、実際より短くしてある（割合と順番を実物に合わせる）。
 *
 * 出典（DOI は Crossref で題名を確かめた。【未】は種そのものの実測が見つからず、近い種か見た目で決めた値）
 *   泳ぐ速さは体の大きさによらず 1.8〜2.3 m/秒、翼を打つ回数は大きいほど少ない（コウテイ 約1.5・アデリー 約2.5 回/秒）：Sato ら 2010 10.1098/rspb.2009.1515
 *     フンボルトの回数【未】はアデリーと同じにした
 *   ポーポイジングは約3 m/秒から。跳び出す角度 32±5°、空中は進む距離の最大22%（続けて跳ぶあいだだけなので3割にした）：Hui 1987 10.1139/z87-031
 *   歩くときの左右の揺れは、振り子のように力を使い回す：Griffin・Kram 2000 10.1038/35050167／揺れの角度はキングペンギン：Willener ら 2016 10.1371/journal.pone.0147784
 *   飼育下のフンボルトは、水の中が季節で約17〜39%、陸で立つ・休むのが半分前後：Goodenough ら 2023 10.1016/j.applanim.2022.105811（割合は要旨に無く、Gemini の調べ）
 *   アザラシは後ろ足を左右に振って進む：Fish ら 1988 10.1242/jeb.137.1.157／陸では前足で立てず、背骨を上下に波打たせて進む：Garrett・Fish 2015 10.1111/mms.12170
 *   アザラシは水底でも水面でも眠る：Lyamin 1993 10.1111/j.1365-2869.1993.tb00082.x／仰向けで泳ぐ割合・立って浮く時間【未】（水族館の観察）
 *   フラミンゴは足踏みしながら、くちばしを中心に回って食べる：Bildstein ら 1991 10.2307/3247726／非繁殖期は日中の約半分が採食：Espino-Barros・Baldassarre 1989 10.2307/1368109
 *     片脚立ちはほとんど筋力を使わない：Chang・Ting 2017 10.1098/rsbl.2016.0948／歩く速さ【未】
 *   ハシビロコウは日中の約85%をじっとして過ごす：Mullers・Amar 2015 10.2989/00306525.2014.977364／立つ水深【未】
 *   ラッコは休む約40%・採食 約36%・毛づくろい 約9%：Yeates ら 2007 10.1242/jeb.02767／仰向けで浮き、速く泳ぐときは潜る：Williams 1989 10.1007/BF00616753
 *     採食の潜水は続けて行い、少なくとも77%で餌を持ち帰る：Laidre ら 2006 10.1644/05-mamm-a-244r2.1
 *   アザラシは狭い上陸場を取り合う（込むほど争いが増え、多くは小さいほうがどく）：1999 10.1111/j.1748-7692.1999.tb00816.x
 *   飼育下のマゼランペンギンが水中にいる割合は平均35.2%、個体で20.4〜70.1%と大きく違う：10.1002/zoo.70072（2026）
 *   下の …_NEED の秒数は【未】（上の割合に近づくように決めた）
 */

/** ペンギン。体長は立った高さ */
const PENGUIN = {
  flap: 2.5, // 翼を打つ回数（毎秒）。上げる打ちでも下げる打ちでも進むので、泳ぐあいだ打ち続け、ときどき滑る
  beat: 0.62, // 翼の振れ幅（片側）
  swim: [18, 45], // 続けて泳ぐ時間
  float: [8, 22], // 水面で腹ばいに浮いて休む・羽づくろい
  climb: 0.9, // 跳び上がれる、水面からの高さ（体長の倍数）
  walk: 0.7, // 歩く速さ
  step: 0.2, // 一歩の長さ（体長の倍数）
  rock: 0.16, // 左右に揺れる角度（片側）
  leaps: true, // 速く泳ぐとき、水面を跳ねながら進む（ポーポイジング）
};
export const DIVER = {
  humboldt: PENGUIN,
  adelie: { ...PENGUIN, walk: 0.9 },
  galapenguin: { ...PENGUIN, flap: 3, climb: 0.8 }, // 第55弾【未】：フンボルトより小さいぶん翼を速く打つ
  // 大きいぶん翼はゆっくり打ち、歩みも遅い。跳ねながら進むことはまれ
  emperorpenguin: { ...PENGUIN, flap: 1.5, walk: 0.45, float: [12, 30], leaps: false },
  // 第34弾【未】：大きさの近い種から決めた値。キングはコウテイとアデリーの間、コガタは小さいぶん翼も歩みも細かい
  kingpenguin: { ...PENGUIN, flap: 1.9, walk: 0.5, leaps: false },
  kogatapenguin: { ...PENGUIN, flap: 3.4, walk: 0.8, climb: 0.7 },
  capepenguin: PENGUIN,
  magellanpenguin: PENGUIN,
  rockhopper: { ...PENGUIN, flap: 3, climb: 1.1 }, // 第36弾【未】：岩場を両足で跳んで登る。翼はフンボルトより小さいぶん速く打つ
};

/** ペンギンの欲求（秒の読み方は下の SEAL_NEED と同じ） */
export const DIVER_NEED = {
  tired: { land: -50, float: -18, leap: 35, swim: 65 },
  cold: { land: -45, else: 75 }, // 陸へ上がりたい
  stay: { land: 80, else: -20 }, // 陸に飽きた
  play: { leap: -3, land: 90, else: 60 },
};

/** アザラシ */
export const SEAL = {
  gomafuazarashi: {
    swim: [18, 45],
    breathe: [5, 12], // 水面に鼻先を出して息をつぐ
    bottle: [20, 50], // 体を立てて、顔だけ水面に出して眠る（ボトリング）
    sleep: [25, 60], // 水底に横たわって休む
    belly: 0.3, // 仰向けになって泳ぐ割合
    haul: 1, // 陸へ上がりたがる強さ
    climb: 0.35,
    scoot: 0.5, // 陸で腹ばいのまま体を波打たせて進む速さ
  },
  // セイウチ【未】：重いので動きは遅く、寝る・寝そべる時間が長い
  seiuchi: { swim: [20, 50], breathe: [6, 14], bottle: [30, 70], sleep: [25, 60], belly: 0.1, haul: 1.2, slow: 0.75, climb: 0.25, scoot: 0.22 }, // slow は欲求が満ちる速さの倍率
};
addBatch(SEAL, 'seal'); // 第70〜106弾（batches/lifeNN.js）
addBatch(DIVER, 'diver');
/** アザラシの欲求。秒は 0→1 に満ちるまで、負は 1→0 に消えるまで（lifeMind.js の urge）。land 陸・rest 立って浮いて眠る・sleep 水底で眠る・up 息つぎ・swim ほか */
export const SEAL_NEED = {
  air: { land: -3, rest: -3, up: -4, sleep: 75, swim: 55 },
  tired: { land: -80, rest: -45, sleep: -45, up: 0, swim: 55 },
  dry: { land: -30, else: 125 }, // 陸へ上がりたい
  stay: { land: 95, else: -25 }, // 陸に飽きた
  curious: { land: 90, else: 60 },
};

/** ラッコ */
export const RAFT = {
  rakko: {
    float: [14, 34], // 仰向けで休む
    forage: [7, 18], // 底で餌を探す
    eat: [12, 25], // 水面へ戻り、胸の上で食べる
    find: 13, // 底で餌が見つかるまでの平均（秒）
    meal: 0.3, // 1回食べて消える空腹
    dive: 0.8, // 潜る速さ
  },
};

/** ラッコの欲求（秒の読み方は SEAL_NEED と同じ） */
export const RAFT_NEED = {
  hungry: { else: 260 },
  tired: { float: -55, eat: 0, dive: 60 },
  fur: { float: 80, eat: 40, dive: 40 }, // 毛づくろいしたい
};

/** 長い脚で立つ鳥と、ホッキョクグマ。sink は足が届かない深さでも、これより深くは沈まない（体長の倍数） */
export const WADER = {
  flamingo: {
    sink: 0.58, // 脚の長さ。これより深い水では、体を水面に浮かべて泳ぐ（フラミンゴは泳げる）
    feedMin: 0.17, // 採食の姿勢でくちばしが届く水深
    walk: 0.32,
    step: 0.24,
    share: { feed: 0.5, stroll: 0.22, rest: 0.28 }, // 選ぶ割合。時間では採食がいちばん長く（半分ほど）、休みは2〜3割になる
    feed: [22, 55],
    stroll: [5, 12],
    rest: [18, 50], // 片脚立ちで休む
    stamp: 2.5, // 採食で足踏みする回数（毎秒）
    circle: 0.28, // くちばしを中心に回る速さ（1周 20〜25秒）
    march: [70, 150], // 群れがそろって歩く（集団ディスプレイ）間隔
  },
  // ホッキョクグマ（動きは lifeBear.js、選び方は lifeMind.js）。足は床に置いて踏み替える（lifeStep.js）。
  // turn は向きを変える速さの上限（ラジアン/秒）、pivot は回る中心（体の中心から後ろへ。体長の倍数）
  // 出典：夏の陸では時間の 86.8% を休む（10.1139/z78-224）。夏は 75% の個体が毎日泳ぐ（10.1038/s41598-018-27947-4）。
  // 休む・泳ぐ時間は、見ていて動きが分かるよう実際より短くした。行動の順番と、水へ入る・上がる姿勢の数値は【未】（見た目で決めた）
  hokkyokuguma: {
    turn: 0.62,
    pivot: 0.12,
    sink: 0.36, // 深い所では背中と頭を水面に出して泳ぐ
    walk: 0.24,
    swim: 0.3, // 泳ぐ速さ
    veer: 0.9, // 泳いで向きを変える速さの上限
    step: 0.24,
    climb: 0.5, // 水面からこの高さまでの陸へ上がれる
    lie: 0.175, // 腹ばいで体を下ろす高さ
    doze: 0.7, // 腹ばいのとき、頭を下ろす割合
    rest: [30, 80],
    look: [4, 9],
    sniff: [5, 12],
    float: [6, 14],
    wait: [12, 24], // 先客が場所を空けるのを待つ
    // 欲求の増え方。tired は1秒あたりの増減、あとは満ちるまでの秒：stay 陸に飽きる（狭い陸・広い陸）、cool 泳いで飽きが消える、wet 陸へ上がりたくなる
    need: { tired: { rest: -0.022, idle: 0.004, walk: 0.012, swim: 0.012, float: -0.002 }, stay: [70, 220], cool: 25, wet: 38, curious: 45 },
  },
  // 海鳥（第55弾）：食べる・歩く（足が着かなければ漕ぐ）・休むを選ぶ。長さは全長の倍数。
  // sink は足の裏から喫水まで。回数・時間・速さは【未】（見た目で決めた）。アホウドリとウミネコは深く潜らず、ペリカンは浮いたまますくう（Gemini の調べ）
  umiu: { sink: 0.25, feedMin: 0.24, walk: 0.16, step: 0.12, share: { feed: 0.3, stroll: 0.35, rest: 0.35 }, feed: [4, 10], stroll: [8, 20], rest: [18, 45] }, // 浮くときは体を寝かせ、首を水に入れて魚を探す
  umineko: { sink: 0.19, feedMin: 0.13, walk: 0.34, step: 0.14, share: { feed: 0.3, stroll: 0.42, rest: 0.28 }, feed: [4, 9], stroll: [8, 20], rest: [12, 35] },
  pelican: { sink: 0.19, feedMin: 0.14, walk: 0.17, step: 0.12, share: { feed: 0.38, stroll: 0.34, rest: 0.28 }, feed: [5, 12], stroll: [10, 24], rest: [18, 45] },
  albatross: { sink: 0.2, feedMin: 0.18, walk: 0.18, step: 0.13, share: { feed: 0.28, stroll: 0.37, rest: 0.35 }, feed: [4, 10], stroll: [10, 24], rest: [18, 45] },
  ...BIRD_LIFE, // 第56弾の鳥
  shoebill: {
    sink: 0.36, // 泳がない。深い水槽では、浮いた草の上に立つ深さに留める
    walk: 0.06,
    step: 0.2,
    still: [60, 240], // 動かずに水面を見つめる
    stare: 0.6, // そのうち、頭を下げて足もとを狙っている割合
    strike: 0.25, // 待ったあと、倒れ込むように捕りにいく割合
  },
};
addBatch(WADER, 'wade'); // 第104弾の鳥（batches/life104.js）
