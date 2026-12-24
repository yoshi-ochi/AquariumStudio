/**
 * 第70〜106弾の「行動の値」と「形ができた種」をまとめる口。弾の担当者は lifeNN.js だけを直し、このファイルには触らない。
 * 起動時に種のデータ（speciesRelease.js）が読むので、lifeNN.js には値だけを書き、import を書かない（three.js を巻き込まない・輪にならない）。
 *
 * lifeNN.js の項目（どれも id → 値。要らないものは省く）
 *   ready  形ができた種の id の配列。ここに載った種だけがゲームに出る（model: true の代わり。輪郭のデータの種は載せなくてよい）
 *   beh    [動き方, 巡航（体長/秒）, そのほか]。値の意味は behaviorData.js の先頭
 *   style  泳法（swimStyles.js の STYLES のキー）
 *   seal・herp・will・wade・diver  semiData.js の SEAL・herpData.js の HERP・willData.js の WILL・semiData.js の WADER（立つ鳥・水鳥）と DIVER（ペンギン）に足す値
 *          'gomafuazarashi' のように id を書けばその種と同じ、{ like: 'gomafuazarashi', slow: 0.8 } で一部だけ変える
 */
import l70 from './life70.js';
import l71 from './life71.js';
import l72 from './life72.js';
import l73 from './life73.js';
import l74 from './life74.js';
import l75 from './life75.js';
import l76 from './life76.js';
import l77 from './life77.js';
import l78 from './life78.js';
import l79 from './life79.js';
import l80 from './life80.js';
import l81 from './life81.js';
import l82 from './life82.js';
import l83 from './life83.js';
import l84 from './life84.js';
import l85 from './life85.js';
import l86 from './life86.js';
import l87 from './life87.js';
import l88 from './life88.js';
import l89 from './life89.js';
import l90 from './life90.js';
import l91 from './life91.js';
import l92 from './life92.js';
import l93 from './life93.js';
import l94 from './life94.js';
import l101 from './life101.js';
import l102 from './life102.js';
import l103 from './life103.js';
import l104 from './life104.js';
import l105 from './life105.js';
import l106 from './life106.js';

const ALL = [l70, l71, l72, l73, l74, l75, l76, l77, l78, l79, l80, l81, l82, l83, l84, l85, l86, l87, l88, l89, l90, l91, l92, l93, l94, l101, l102, l103, l104, l105, l106];
const merge = (key) => Object.assign({}, ...ALL.map((l) => l[key]));

/** 形ができた種 */
export const BATCH_READY = new Set(ALL.flatMap((l) => l.ready ?? []));
export const BATCH_BEH = merge('beh');
export const BATCH_STYLE = merge('style');
const EXTRA = { seal: merge('seal'), herp: merge('herp'), will: merge('will'), wade: merge('wade'), diver: merge('diver') };

/** 表 table（SEAL・HERP・WILL）に、弾の値を足す。like と文字列は base（省けば table 自身）の種の値を写す */
export function addBatch(table, key, base = table) {
  for (const [id, v] of Object.entries(EXTRA[key])) {
    const like = typeof v === 'string' ? v : v.like;
    if (like && !base[like]) throw new Error(`batches: ${key} の ${id} が指す ${like} がありません`);
    table[id] = typeof v === 'string' ? base[v] : { ...base[like], ...v };
  }
}
