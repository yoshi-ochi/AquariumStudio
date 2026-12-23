import { buildBird } from '../creatureBirdBuild.js';
import { POSE_MODE } from '../creaturePose.js';
import { FOWL84 } from './fowl84.js';
import { WADE84 } from './wade84.js';
import { SEA84 } from './sea84.js';
import { koflamingo } from './koflamingo.js';
import { PENGUIN84 } from './penguin84.js';
import { penguin } from './penguinKit84.js';
import { layPlumes, legsOf, repaint, untangle } from './kit84.js';

/** 第84弾（鳥）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch81-94.md */
const birds = { ...FOWL84, ...WADE84, ...SEA84 };
/** 組み立てたあとの塗り直し。(重心, 三角形のいちばん高い点の y, K＝1cm の長さ) → 色 */
const PAINT = {
  shirokatsuodori: (p, top, K) => (p.y > 1.7 * K ? 0x2a2c2e : undefined), // 指の稜だけ黄緑、ふしょは黒
  kosagi: (p, top, K) => (top < 1.0 * K ? 0xe8c81c : undefined), // 黒い脚の先の、黄色い指
};
const bird = (spec, paint) => (c, helpers) => {
  const parts = buildBird(spec, helpers);
  const K = 1 / spec.seg.reduce((a, b) => a + b);
  if (paint) repaint(legsOf(parts), (p, top) => paint(p, top, K));
  return { parts: untangle(layPlumes(parts)), mode: POSE_MODE.wader };
};

export default {
  ...Object.fromEntries(Object.entries(birds).map(([id, spec]) => [id, bird(spec, PAINT[id])])),
  ...Object.fromEntries(Object.entries(PENGUIN84).map(([id, spec]) => [id, (c, helpers) => ({ parts: penguin(spec, c, helpers), mode: POSE_MODE.penguin })])),
  koflamingo: (c, helpers) => ({ parts: koflamingo(c, helpers), mode: POSE_MODE.wader }),
};
