/**
 * 第70〜106弾の組み立てをまとめる口。弾の担当者は buildNN.js だけを直し、このファイルには触らない。
 *
 * buildNN.js は id → (c, helpers) => 部品の配列、または { parts, mode, opacity, rest } を持つ。
 *   helpers = { grid, fin, solid, tint }（creatureBuilder.js）。配列だけ返すと mode 3（体をくねらせない）。
 *   mode：0 魚のくねり・1 エイ・2 クラゲの拍動・3 静止・4 ウミガメ・5 イルカやクジラ。歩く脚などは creaturePose.js の POSE_MODE
 * 組み立てが長い種は batches/ に別のファイルを作り、buildNN.js から読む。creatureSoft.js・creatureBuilder.js は読まない（輪になる）。
 * 形ができたら lifeNN.js の ready に id を足す。
 */
import b70 from './build70.js';
import b71 from './build71.js';
import b72 from './build72.js';
import b73 from './build73.js';
import b74 from './build74.js';
import b75 from './build75.js';
import b76 from './build76.js';
import b77 from './build77.js';
import b78 from './build78.js';
import b79 from './build79.js';
import b80 from './build80.js';
import b81 from './build81.js';
import b82 from './build82.js';
import b83 from './build83.js';
import b84 from './build84.js';
import b85 from './build85.js';
import b86 from './build86.js';
import b87 from './build87.js';
import b88 from './build88.js';
import b89 from './build89.js';
import b90 from './build90.js';
import b91 from './build91.js';
import b92 from './build92.js';
import b93 from './build93.js';
import b94 from './build94.js';
import b101 from './build101.js';
import b102 from './build102.js';
import b103 from './build103.js';
import b104 from './build104.js';
import b105 from './build105.js';
import b106 from './build106.js';

const BUILD = { ...b70, ...b71, ...b72, ...b73, ...b74, ...b75, ...b76, ...b77, ...b78, ...b79, ...b80, ...b81, ...b82, ...b83, ...b84, ...b85, ...b86, ...b87, ...b88, ...b89, ...b90, ...b91, ...b92, ...b93, ...b94, ...b101, ...b102, ...b103, ...b104, ...b105, ...b106 };

/** この弾の組み立てがある種か（あれば、体形の魚の形は使わない） */
export const hasBatch = (c) => !!BUILD[c.id];

/** 組み立てがあれば { parts, mode, … }、無ければ undefined */
export function batchKind(c, helpers) {
  const made = BUILD[c.id]?.(c, helpers);
  return Array.isArray(made) ? { parts: made, mode: 3 } : made;
}
