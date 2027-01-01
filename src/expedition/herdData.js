/**
 * 陸で群れる生き物の値（保護区だけ。水槽では使わない）。lifeColony.js（ペンギン）・lifeSeal.js（アザラシの仲間）が読む。
 * もとにした知見（調べたのは Gemini。細かな数字の出典は、まだ原典で確かめていない【未】）：
 *   ・コウテイペンギンは、寒いと 1m² に 8〜10羽まで詰めて寄り合う（ハドル）。ほかのペンギンは、くちばしの届かない間をあけて立つ
 *   ・海へ出るときは列になって歩き、水ぎわでためらって集まり、1羽が飛び込むと次々に続く（ヒョウアザラシやアシカの仲間への備え）
 *   ・アシカの仲間は体が触れ合うほど詰めて寝る。アザラシは種により、体長1つ分以上あける（ウェッデル・ワモンなど）
 */

/** ペンギン：gap 立つ間隔・huddle 寄り合うときの間隔（無ければ寄り合わない）・file 1列で歩く前後の間隔（どれも体長の倍数） */
const PENGUIN = { gap: 0.95, file: 1.05 };
export const COLONY = {
  emperorpenguin: { gap: 0.66, huddle: 0.41, file: 0.85 },
  kingpenguin: { gap: 0.8, file: 0.9 },
  adelie: { gap: 0.95, file: 1 },
  gentoo: { gap: 1.15, file: 1.1 },
  magellanpenguin: { gap: 1.3, file: 1.2 },
  galapenguin: { gap: 1.2, file: 1.2 },
};
export const colonyData = (c) => COLONY[c.id] ?? PENGUIN;

/** 群れ全体の動きの長さ（秒） */
export const COLONY_TIME = {
  first: [10, 30], // フィールドに入って、最初に動き出すまで
  stand: [40, 100],
  huddle: [60, 130],
  brink: [5, 13], // 水ぎわでためらう
  follow: [0.3, 1.1], // 飛び込む間隔
};

/** アザラシの仲間：寝る間隔（体長の平均の倍数。0.42 で体がほぼ触れる）。無い種は loose */
const TIGHT = 0.4;
export const HERD = { loose: 0.75, ashika: TIGHT, todo: TIGHT, otaria: TIGHT, minamiottosei: 0.5, seiuchi: 0.38, gomafuazarashi: 0.7, kurakakeazarashi: 1.3, tategotoazarashi: 0.7, weddellseal: 1.1, wamonazarashi: 1.8, baikalazarashi: 0.55 };
