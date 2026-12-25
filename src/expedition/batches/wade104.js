import { mix } from '../creatureKit.js';
import { both } from '../creatureZone.js';
import { beside, feather } from '../creatureBirdKit.js';
import { lay, snow, spear } from './kit104.js';

/** 第104弾の脚の長い鳥（寸法の表。組み立ては creatureBirdBuild.js の buildBird）。長さは cm。数値の出典と推定は docs/model/batches/104.md */
export const WADE104 = {
  /** コサギ（夏羽）：ダイサギより首が短く、頭の2本の長い羽、胸と背の飾り羽（背は先が上へ反る）、黒い脚に黄色い指（build104.js で塗る） */
  kosagi: {
    seg: [9.4, 20, 19, 6.8, 8.4], body: [8, 7.3], neck: [4.4, 2.6, 2.4], head: [3.2, 2.7], bill: spear(0.62, 0.55, 0.46),
    pitch: [[-0.2, 12], [0.1, 15], [0.6, 26], [0.94, 48], [1.08, 92], [1.26, 126], [1.44, 112], [1.62, 66], [1.84, 54], [2.06, 24], [2.4, 0], [4, -7]],
    n: [7], rings: { neck: 9 }, cuts: [2.74],
    color: (z, u, d, h) => (u > 3 ? mix(0x18191a, 0x2e2e2e, h) : u > 2.74 && d < 120 && d > 36 ? mix(0xd2c46a, 0xb8ac5c, h) : snow(h)),
    eye: { u: 2.66, deg: 70, r: 0.33, hex: 0xf2d83c, pupil: 0.45 }, mouth: { hex: 0x45463f, w: 0.12, at: [[2.6, 106], [2.8, 102], [3.1, 99], [3.5, 98]] },
    wing: { end: 6, tip: 7, prim: 0xf4f6f6, hex: (x, y, h) => snow(h * (0.6 + 0.8 * y)) },
    tail: { w: 1.4, n: 3, spread: 8, hex: () => 0xf4f6f6 },
    leg: { t: 10.4, ex: 5.6, r: 0.4, toe: 6.4, hind: 0.6, lean: 2.3, hex: 0x1c1c1d, claw: 0x101012, plume: snow },
    extra: ({ frame, K, plume }) => ({
      head: both((s) => [lay(plume(2.2, 14, s, { dir: [-1, 0.16, 0], len: 14 - 0.8 * s, w: 0.3, curl: -7.5, hex: (j) => (j ? 0xffffff : 0xe8ecee), prof: [0.9, 1, 0.7, 0.2] }), 42)]),
      trunk: both((q) => [
        ...[0, 1, 2, 3].map((k) => feather([[12, 3.4, 0.6 + 0.6 * k], [3, 4.4 - 0.3 * k, 1.3 + 0.6 * k], [-6, 3.6 - 0.6 * k, 1.5 + 0.55 * k], [-11.5 + k, 4 - 0.5 * k, 1.5 + 0.7 * k], [-13 + k, 5.6 - 0.4 * k, 1.5 + 0.8 * k]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 0.42 * K, frame(0).b, () => mix(0xffffff, 0xdfe5e8, 0.28 * k), [0.7, 1, 0.8, 0.5, 0.15])), // 背の飾り羽
        ...[0, 1, 2].map((k) => feather([[18.6 - 0.6 * k, -2.6 - 0.4 * k, 0.4 + 0.7 * k], [16.4 - 0.6 * k, -5.6 - 0.2 * k, 0.6 + 0.8 * k], [13.4 - 0.8 * k, -8.2, 0.7 + 0.8 * k]].map(([s, u, z]) => beside(frame, s * K, u * K, z * K, q)), 0.36 * K, frame(0).b, () => mix(0xffffff, 0xe2e8ea, 0.3 * k), [0.8, 1, 0.2])), // 胸の飾り羽
      ]),
    }),
  },
};

