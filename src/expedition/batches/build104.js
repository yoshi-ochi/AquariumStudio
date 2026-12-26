import { buildBird } from '../creatureBirdBuild.js';
import { POSE_MODE } from '../creaturePose.js';
import { FOWL104 } from './fowl104.js';
import { WADE104 } from './wade104.js';
import { SEA104 } from './sea104.js';
import { layPlumes, legsOf, repaint, untangle } from './kit104.js';

/** 第104弾（鳥）の組み立て（id → (c, helpers) => 部品）。書き方は build.js の先頭と docs/model/batch87-106.md */
const birds = { ...FOWL104, ...WADE104, ...SEA104 };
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

export default Object.fromEntries(Object.entries(birds).map(([id, spec]) => [id, bird(spec, PAINT[id])]));
