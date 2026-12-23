import { eyeRings } from '../creatureCephKit.js';
import { V, legOf, limbTube, specks, toes } from './herp74.js';

/**
 * 第74弾のカエル3種で共有する部品（ニホンアマガエル・アカメアマガエル・コモリガエル）。
 * あしは付け根から足の甲まで1本の皮（limbTube）。折りたたんだ後ろあしも、ひざとかかとで管を分けない。
 */

/**
 * あし1本。q 左右、pts 通る点（z は右側の値）、radii [上下, 左右]、hex(t, i, j) 皮の色（i は 0 が上、seg / 2 が下）、
 * foot：{ list 指の [向き, 長さ], ...toes の指定 }、dots：specks の指定（無ければ付けない）
 */
export function frogLeg(q, { pts, radii, hex, steps = 16, seg = 8, foot, dots = null }) {
  const P = pts.map(([x, y, z]) => [x, y, q * z]);
  const [a, b] = [P[0], P[P.length - 1]];
  // 左右で管の回り方が逆になるので、面の番号を鏡映しにして左右の模様をそろえる
  const skin = limbTube(P, radii, (t, i, j) => hex(t, q > 0 ? i : seg - 1 - i, j), { steps, seg });
  const { list, ...o } = foot;
  return legOf([skin, ...(dots ? [specks(skin, dots, 0.0012)] : []), ...toes(b, q, list, o)], a, b);
}

/**
 * 目：まぶたの土台 → 球の虹彩 → 瞳。r 目の半径、out 前へ出る量（r の倍数）、stretch 瞳の形（1より大きいと横長、小さいと縦長）、brow 目の上にかぶさるまぶたの色
 */
export function frogEye({ p, n }, r, { lid, rim, iris, inner = null, pupil = 0x0b0a0a, out = 1, stretch = 1, size = 0.45, k = 12, glint = 0.14, turn = [0, 0, 0], brow = null }) {
  const N = n.clone().add(V(...turn)).normalize();
  const at = (d) => p.clone().addScaledVector(N, d);
  const ball = [[r * 0.95, -r * 0.8, lid], [r * 1.16, -r * 0.25, lid], [r * 1.1, r * 0.3 * out, rim], [r * 0.98, r * 0.5 * out, iris], [r * 0.74, r * 0.82 * out, inner ?? iris], [r * 0.4, r * 0.98 * out, inner ?? iris]];
  const up = V(0, 1, 0).addScaledVector(N, -N.y).normalize();
  return [
    ...(brow ? [eyeRings(p.clone().addScaledVector(up, r * 0.3), N.clone().addScaledVector(up, 0.9).normalize(), [[r * 1.12, -r * 0.35, brow], [r * 1.0, r * 0.28, brow], [r * 0.7, r * 0.62, brow], [r * 0.3, r * 0.74, brow]], { k })] : []),
    eyeRings(p, N, ball, { k }),
    eyeRings(at(r * 0.99 * out), N, [[r * size, 0, pupil], [r * size * 0.55, r * 0.09, pupil]], { k: 10, stretch, glint: r * glint }),
  ];
}
