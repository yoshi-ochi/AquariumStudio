import { FLIGHT } from './birdFlight.js';
import { FLY } from './creatureBirdWing.js';
import { buildBird } from './creatureBirdBuild.js';
import { softParts, solid } from './creatureBuilder.js';
import { mix } from './creatureKit.js';
import { POSE_MODE } from './creaturePose.js';

/**
 * 飛ぶ鳥の形（保護区のフィールド）。水槽の立つ形と同じ組み立てを、翼を広げた形でもう一度呼ぶ（creatureBirdWing.js の FLY）。
 * 種のデータに make を載せて返すので、creatureBuilder.js の buildCreature にそのまま渡せる（形は種ごとに1つを共有する）。
 */
const [WHITE, DARK] = [0xf2f4f4, 0x17181a];

/** 寸法の表（creatureBird*.js）を使わずに作った種の、体の区切りと色。cm は全長 */
const HAND = {
  umiu: { cm: 88, mark: { mid: 0.2, neck: 0.4, head: 0.62, bill: 0.735 }, body: [0.16, 0.17], prim: 0x1a211f, sec: 0x1d2623 },
  umineko: { cm: 46, mark: { mid: 0.2, neck: 0.36, head: 0.545, bill: 0.61 }, body: [0.196, 0.218], prim: (k) => (k > 2 ? 0x5a6068 : DARK), sec: (r) => (r > 0.55 ? WHITE : 0x6a727a) },
  pelican: { cm: 160, mark: { mid: 0.2, neck: 0.36, head: 0.585, bill: 0.672 }, body: [0.2, 0.23], prim: 0x1c1a1a, sec: 0x2a2726 },
  albatross: { cm: 120, mark: { mid: 0.21, neck: 0.4, head: 0.6, bill: 0.695 }, body: [0.21, 0.236], prim: 0x1a1a1b, sec: 0x242424 },
};

/** ハシビロコウの飛ぶ形の寸法（cm。立つ形は写真からの組み立てなので、飛ぶ形だけの表を持つ。首は縮める） */
const SHOEBILL = {
  seg: [22, 44, 22, 13, 19], body: [27, 25], neck: [14, 10, 9.5], head: [13, 12],
  bill: [[0, 5, 5.4, 4.6], [0.4, 4.2, 5, 5], [0.8, 3, 3.6, 4.2], [0.95, 1.6, 2.6, 2], [1, 0.6, 1.8, 0.6]],
  pitch: [[-0.2, 8], [0.1, 10], [0.6, 18], [0.95, 45], [1.3, 88], [1.7, 80], [2.1, 30], [2.5, 4], [3, -8], [4, -14]],
  n: [5, 5], rings: { body: 7, neck: 5, head: 5, bill: 5 }, edges: [[[0, 96], [4, 96]]],
  color: (z, u, d, h) => (u > 3 ? mix(0xb8a888, 0x9a8a70, h) : z ? mix(0x9aa4ac, 0xb4bcc2, h) : mix(0x7c8894, 0x69747f, h)),
  eye: { u: 2.62, deg: 62, r: 0.85, hex: 0xe8dc96, pupil: 0.45 },
  wing: { end: 8, tip: 9, prim: 0x3c434b, hex: (x, y, h) => (y > 0.75 ? 0x4a525b : mix(0x7c8894, 0x68737e, h)) },
  tail: { w: 4, n: 3, spread: 10, hex: () => 0x5a636d },
  leg: { t: 24, ex: 10, r: 1.1, toe: 14, hex: 0x3a3c40 },
};

/** 色を hex の側へ寄せる（黒い所はそのまま） */
function tint(parts, r, g, b) {
  for (const { attributes: { color: q } } of parts) for (let i = 0; i < q.count; i++) if (q.getX(i) > 0.25) q.setXYZ(i, q.getX(i) * r, q.getY(i) * g, q.getZ(i) * b);
}

/** 姿勢 A（飛ぶ背骨へのずれ）を頂点に焼き込む */
function bake(parts) {
  for (const g of parts) {
    const [p, a] = [g.attributes.position, g.attributes.aPoseA];
    if (a) for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + a.getX(i), p.getY(i) + a.getY(i), p.getZ(i) + a.getZ(i));
    g.deleteAttribute('aPoseA');
    g.deleteAttribute('aPoseB');
  }
  return parts;
}

/** 立つ形での胴の中ほどの位置と傾き（離陸・着陸で形を差し替えるときに合わせる）。{ x, y, tilt } 全長の倍数・ラジアン */
const HUB = new Map();
export const hubOf = (id) => HUB.get(id);

function flyParts(c) {
  const from = c.id === 'flamingo' ? { ...c, id: 'koflamingo' } : c; // 立つ形は写真からの組み立てなので、飛ぶ形は寸法の表がある近縁の種から作る
  const T = (FLY.now = { ...FLIGHT[from.id], id: c.id, train: c.id === 'kujaku' });
  const hand = HAND[c.id];
  if (hand) Object.assign(T, hand, { K: 1 / hand.cm, belly: (h) => mix(c.colors.belly, 0xd8dcde, 0.3 * h) });
  try {
    const parts = c.id === 'shoebill' ? buildBird(SHOEBILL, { solid }) : softParts({ ...from, make: undefined, raw: true }).parts;
    if (c.id === 'flamingo') tint(parts, 1.06, 0.8, 0.78);
    const { o, t } = T.A(T.mark.mid);
    HUB.set(c.id, c.id === 'flamingo' ? { x: -0.03, y: 0.68, tilt: 0.12 } : c.id === 'shoebill' ? { x: 0, y: 0.52, tilt: 0.5 } : { x: o.x, y: o.y, tilt: Math.atan2(t.y, t.x) });
    return { parts: bake(parts), mode: POSE_MODE.flyer, wing: T.hinge };
  } finally {
    FLY.now = null;
  }
}

/** 飛べる種か */
export const canFly = (id) => id in FLIGHT;
/** 飛ぶ形の種のデータ（buildCreature に渡す） */
export const flyForm = (c) => ({ ...c, id: `${c.id}__fly`, base: undefined, look: undefined, make: () => flyParts(c) });
