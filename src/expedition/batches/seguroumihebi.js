import { mix, smooth } from '../creatureKit.js';
import { fitLength } from '../creatureSpineKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { oval } from '../creatureZone.js';
import { centerZ, floating, skull, spined, trunk, zoned } from './herp74.js';

/**
 * セグロウミヘビ Hydrophis platurus（参照なし型）。数値と出典は docs/model/batches/74.md。
 * 全長1（尾 0.11）、+X が頭、体の中心が原点。左右に平たく、後ろほど体高がある。黒と黄の境は面の辺をそのまま使う。
 * エラブウミヘビとの違い：横帯が無く背と腹で2色、細長い頭、後ろが高い平たい体、黄色い尾に黒い斑。
 */
const KEYS = [
  [-0.5, trunk(13, 13, 1.1)], [-0.493, trunk(21, 21, 1.7)], [-0.475, trunk(31, 31, 2.4)], [-0.45, trunk(34.5, 34.5, 3.2)], [-0.42, trunk(27.5, 27.5, 5)], [-0.395, trunk(23, 24, 8)], [-0.36, trunk(27, 28, 12.5, 1.15)], [-0.28, trunk(32, 34, 17, 1.2)], [-0.15, trunk(33, 35.5, 19, 1.2)],
  [0, trunk(30, 32, 18.5, 1.2)], [0.13, trunk(25, 26, 16.5, 1.15)], [0.26, trunk(19, 19, 14, 1.1)], [0.36, trunk(14.5, 14, 12)], [0.415, trunk(12.8, 12.2, 11.2)], [0.438, trunk(12.8, 12, 11.4)],
  [0.45, skull(12.8, [9.5, 9], [12.2, 1], [12.4, -4], [10.8, -8.5], -11.5)], [0.462, skull(12.6, [9.6, 9], [12, 1], [12.3, -4], [10.5, -8.2], -10.8)], [0.474, skull(10.8, [8.4, 7.4], [10, 0.5], [10.4, -4], [8.8, -7.8], -9.8)],
  [0.485, skull(8.4, [6.8, 5.5], [8, 0], [8.3, -3.8], [7, -6.8], -8.4)], [0.493, skull(6.4, [5.2, 3.8], [6.2, -0.5], [6.4, -3.6], [5.2, -5.8], -7)], [0.498, skull(3.8, [3.4, 1.8], [4.2, -1.2], [4.3, -3.4], [3.4, -4.6], -5.4)], [0.5, skull(1.4, [2.2, -0.2], [2.8, -1.7], [2.9, -3], [2.4, -4], -4.7)],
];
const VENT = -0.39;
const yaw = (s) => 33 * Math.sin((s - 0.42) * Math.PI * 2 * 1.35) * smooth(0.45, 0.3, s) * (0.55 + 0.45 * smooth(-0.45, -0.2, s));
const TAIL = Array.from({ length: 13 }, (_, i) => VENT - 0.0085 * i);
const RINGS = [-0.5, ...TAIL.slice(1).reverse(), ...Array.from({ length: 27 }, (_, i) => VENT + i * 0.0305), 0.425, 0.44, 0.45, 0.4565, 0.463, 0.4695, 0.476, 0.482, 0.488, 0.493, 0.4975, 0.5];

export function seguroumihebi(c) {
  const black = mix(c.colors.body, 0x14161e, 0.5);
  const sheen = mix(c.colors.body, 0x3a4258, 0.55);
  const yellow = mix(c.colors.belly, 0xf0c81e, 0.55);
  const pale = mix(c.colors.belly, 0xf4e290, 0.6);
  const sk = spined({ from: -0.5, to: 0.5, height: [[-0.5, 0], [0.5, 0]], yaw, keys: KEYS });
  const { S, on } = sk;
  const border = (s) => {
    if (s < VENT + 0.004) { // 尾：背のふちから下がる黒い波
      const k = Math.round((VENT - s) / 0.0085);
      return [86, 60, 30, 22, 44, 96, 104, 60, 24, 24, 62, 106, 112, 116][Math.min(13, k)];
    }
    if (s > 0.435) return 82 + 8 * smooth(0.47, 0.49, s);
    return 82 + 4 * Math.sin(s * 31) * smooth(0.4, 0.1, s);
  };
  const parts = [zoned(S, RINGS, [
    { n: 4, to: border, hex: (s, d, h) => mix(black, sheen, (d < 25 ? 0.25 : 0.5) * (0.4 + 0.8 * h)) },
    { n: 2, to: (s) => Math.min(180, Math.max(border(s), 82) + 44), hex: (s, d, h) => mix(yellow, 0xe0ac18, 0.28 * h) },
    { n: 2, to: () => 180, hex: (s, d, h) => (s < VENT ? mix(yellow, pale, 0.3 * h) : mix(yellow, pale, 0.55 + 0.35 * h)) },
  ])];
  for (const q of [1, -1]) {
    // 尾の下半分の黒い斑
    for (const [s, d, ru, rd] of [[-0.409, 128, 0.0068, 15], [-0.4305, 118, 0.0075, 17], [-0.4405, 158, 0.0075, 13], [-0.462, 122, 0.0062, 13], [-0.4745, 156, 0.0068, 12]]) parts.push(oval(S, { u: s, deg: d, ru, rd, side: q, n: 9, wob: 0.14, seed: s * 90, hex: black, lift: 0.0009 }));
    const e = on(0.4735, 60, q, -0.0008);
    parts.push(eyeRings(e.p, e.n, [[0.0036, -0.0002, sheen], [0.0029, 0.0011, 0x2c3650], [0.0018, 0.0015, 0x06070a]], { k: 9, glint: 0.0007 }));
    const n = on(0.4925, 24, q, 0.0002); // 鼻の穴は吻の上面
    parts.push(eyeRings(n.p, n.n, [[0.0015, 0, sheen], [0.0009, 0.0003, 0x05060a]], { k: 6 }));
  }
  parts.push(sk.mouth([[0.5, 101], [0.4975, 101], [0.49, 101], [0.48, 101], [0.47, 101], [0.46, 100], [0.45, 96]], 0.0009, 0x1a1408, 0.0005));
  fitLength(parts);
  return floating(centerZ(parts));
}
