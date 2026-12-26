import * as THREE from 'three';
import { blade, loft, mix, wound } from '../creatureKit.js';
import { limb } from '../creatureArthro.js';
import { skin } from '../creatureSkin.js';
import { curve } from '../creatureHerpKit.js';
import { both, eye, line, onSurf, oval, strip, zoned } from '../creatureZone.js';
import { LIMB, reframe, setPose, tagLimb, turnXY } from '../creaturePose.js';
import { straighten } from './penguinPose86.js';

/**
 * 第86弾のペンギン3種（参照なし型）。作り方は ../creatureSoftPenguin.js・creatureSoftPenguinWild.js と同じで、面の数を約半分にした。
 * 立った高さが 1、y = 0 が足の裏、+X が顔の向き。断面 [背x, 背y, 腹x, 腹y, 半幅] を尾の先 0 → くちばしの先 20 へ並べる。
 * 体の面 S(u, 角度, 側)：角度は背の正中 0° → 腹の正中 180°。数値と出典は docs/model/batches/86.md。
 */
const D = Math.PI / 180;
const BLACK = 0x16181c;
const WHITE = 0xe8e8e4;
const EPS = { eps: 0.05 };
const speck = (hex, k) => (h) => (h > 0.8 ? mix(hex, 0xffffff, k) : h < 0.15 ? mix(hex, 0x000000, k * 1.6) : hex);
const US = (extra = []) => [...new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12.8, 13.5, 14.2, 15, 16, 17, 17.6, 18.5, 19.3, 20, ...extra])].sort((a, b) => a - b);

/** 飾り羽1本：p から d へ伸び、先ほど垂れる */
function plume(p, d, len, w, droop, hex) {
  const dir = new THREE.Vector3(...d).normalize();
  const pts = [0, 0.38, 0.75, 1].map((t) => p.clone().addScaledVector(dir, len * t).add(new THREE.Vector3(0, -droop * len * t * t, 0)).toArray());
  return blade(pts, [w * 0.8, w, w * 0.75, w * 0.12], 0.0018, [0.2, 1, 0.1], (j) => hex(j));
}

export const PENGUINS86 = {
  /** ジェンツー：すらりと立ち、尾が長い。頭の上を渡る白い帯、橙のくちばし（背は黒）、橙の足 */
  gentoo: {
    sections: [[-0.385, 0.026, -0.38, 0.014, 0.012], [-0.285, 0.085, -0.24, 0.042, 0.045], [-0.19, 0.148, -0.05, 0.05, 0.1], [-0.18, 0.215, 0.075, 0.1, 0.152], [-0.18, 0.3, 0.14, 0.21, 0.178],
      [-0.176, 0.39, 0.162, 0.33, 0.184], [-0.166, 0.485, 0.161, 0.455, 0.173], [-0.15, 0.575, 0.144, 0.56, 0.155], [-0.13, 0.655, 0.12, 0.645, 0.134], [-0.108, 0.725, 0.096, 0.718, 0.11],
      [-0.09, 0.785, 0.08, 0.776, 0.091], [-0.079, 0.838, 0.076, 0.815, 0.081], [-0.07, 0.884, 0.082, 0.84, 0.076], [-0.048, 0.928, 0.092, 0.855, 0.073], [-0.01, 0.96, 0.102, 0.864, 0.071],
      [0.034, 0.967, 0.112, 0.869, 0.064], [0.072, 0.95, 0.122, 0.871, 0.05], [0.1, 0.929, 0.132, 0.871, 0.032], [0.152, 0.917, 0.16, 0.876, 0.0205], [0.202, 0.9, 0.204, 0.875, 0.0135], [0.24, 0.876, 0.238, 0.868, 0.004]],
    us: US([10.4, 10.7]),
    zones: (back) => {
      const edge = curve([[0, 112], [1.4, 108], [2.6, 84], [5, 72], [7.6, 74], [9, 86], [9.9, 112], [10.4, 146], [10.7, 180], [20, 180]]);
      const coat = speck(mix(back, 0x2a3038, 0.4), 0.06);
      return [
        { n: 2, to: (u) => (u > 17 ? 52 : Math.min(edge(u), 60)), hex: (u, d, h) => (u > 17.3 ? 0x1e1a1a : u > 10.7 ? speck(BLACK, 0.04)(h) : coat(h)) },
        { n: 3, to: edge, hex: (u, d, h) => (u > 17.3 ? mix(0xf0742a, 0xe05c1a, h) : u > 10.7 ? speck(BLACK, 0.04)(h) : coat(h)) },
        { n: 4, hex: (u, d, h) => speck(WHITE, 0.03)(h) },
      ];
    },
    deco: (S, solid) => both((s) => [
      strip(S, [[12.95, 0], [12.9, 22], [12.8, 42], [13, 60], [13.9, 76]], [[13.5, 0], [13.6, 22], [14.1, 42], [14.95, 58], [15.35, 72]], { hex: 0xf6f6f2, side: s, lift: 0.0062, k: 1, ...EPS }), // 目の上で広がり、頭の上で左右がつながる白い帯
      ...[[12.5, 28], [12.2, 52], [12.45, 66], [11.8, 38], [13.2, 82]].map(([u, deg]) => oval(S, { u, deg, ru: 0.09, rd: 3.4, hex: 0xe8e8e4, side: s, n: 5, lift: 0.0022, ...EPS })), // まわりに散る白い羽
      oval(S, { u: 15, deg: 85, ru: 0.32, rd: 11, hex: 0xf0f0ec, side: s, n: 10, hole: 0.66, lift: 0.0024, ...EPS }),
      ...eye(solid, S, 15, 85, 0.0098, { hex: 0x2e1c14, side: s, sink: 0.35, ...EPS }),
      line(S, [[17.5, 112], [18.4, 116], [19.4, 112]], 0.003, { hex: 0x6a2410, side: s, lift: 0.0015, ...EPS }),
    ]),
    flipper: { u: 8.8, span: 4.7, wide: 0.046, under: 0xdcdedc, edge: 0xeceeec, sheen: (b) => mix(b, 0x2a3038, 0.4) },
    feet: { hex: 0xee8a48, claw: 0x1c1816, size: 0.12, x: 0.035 },
    neck: 9.5, tail: 3,
  },
  /** ヒゲ：黒い帽子と、耳の後ろからあごの下を回る細い黒線。顔は白く、くちばしは黒くて短い */
  higepenguin: {
    sections: [[-0.33, 0.024, -0.325, 0.013, 0.011], [-0.25, 0.082, -0.2, 0.036, 0.048], [-0.198, 0.145, -0.04, 0.05, 0.108], [-0.196, 0.215, 0.085, 0.1, 0.164], [-0.198, 0.3, 0.152, 0.21, 0.192],
      [-0.194, 0.39, 0.178, 0.33, 0.199], [-0.182, 0.485, 0.178, 0.455, 0.188], [-0.162, 0.575, 0.16, 0.56, 0.169], [-0.138, 0.655, 0.134, 0.642, 0.146], [-0.113, 0.722, 0.108, 0.712, 0.121],
      [-0.095, 0.78, 0.09, 0.768, 0.102], [-0.086, 0.832, 0.084, 0.806, 0.092], [-0.079, 0.882, 0.088, 0.83, 0.087], [-0.056, 0.93, 0.097, 0.846, 0.084], [-0.012, 0.965, 0.106, 0.856, 0.081],
      [0.035, 0.97, 0.115, 0.861, 0.073], [0.072, 0.948, 0.123, 0.863, 0.056], [0.098, 0.922, 0.131, 0.863, 0.035], [0.137, 0.908, 0.147, 0.863, 0.023], [0.172, 0.89, 0.174, 0.861, 0.0155], [0.2, 0.862, 0.198, 0.853, 0.005]],
    us: US([10.5, 11.5]),
    zones: (back) => {
      const edge = curve([[0, 112], [1.4, 108], [2.6, 86], [5, 74], [7.6, 72], [9.4, 70], [10.6, 60], [11.6, 50], [12.6, 50], [13.6, 60], [14.6, 66], [15.8, 68], [16.8, 78], [17.2, 90], [20, 90]]);
      const coat = speck(mix(back, 0x222a34, 0.45), 0.06);
      const bill = (h) => mix(0x17181b, 0x2a2b2f, h);
      return [
        { n: 5, to: edge, hex: (u, d, h) => (u > 17.3 ? bill(h) : u > 11.5 ? speck(BLACK, 0.04)(h) : coat(h)) },
        { n: 5, hex: (u, d, h) => (u > 17.3 ? bill(h) : speck(0xeeeeea, 0.03)(h)) },
      ];
    },
    deco: (S, solid) => both((s) => [
      line(S, [[12.1, 48], [12.15, 66], [12.35, 84], [12.7, 104], [13.1, 124], [13.4, 144], [13.6, 163], [13.65, 180]], [0.012, 0.0085, 0.0075, 0.0075, 0.0075, 0.0075, 0.0075, 0.0075], { hex: 0x141519, side: s, lift: 0.0028, ...EPS }), // あごひも
      ...eye(solid, S, 15.05, 86, 0.0118, { hex: 0x5a2416, side: s, sink: 0.35, ...EPS }),
      oval(S, { u: 15.05, deg: 86, ru: 0.34, rd: 11, hex: 0x2a2624, side: s, n: 9, hole: 0.7, lift: 0.0022, ...EPS }),
    ]),
    flipper: { u: 8.7, span: 4.6, wide: 0.047, under: 0xe0e0dc, edge: 0xeceeec, sheen: (b) => mix(b, 0x222a34, 0.45) },
    feet: { hex: 0xe0a298, claw: 0x1c1816, size: 0.115, x: 0.035 },
    neck: 9, tail: 3.2,
  },
  /** マカロニ：ずんぐりして頭が大きい。額の中央から黄橙の飾り羽が後ろへ伸び、太い橙褐色のくちばしの口もとに桃色の皮膚 */
  macaroni: {
    sections: [[-0.27, 0.022, -0.265, 0.012, 0.01], [-0.2, 0.08, -0.165, 0.028, 0.055], [-0.178, 0.142, -0.02, 0.04, 0.115], [-0.186, 0.22, 0.1, 0.09, 0.172], [-0.188, 0.31, 0.17, 0.2, 0.202],
      [-0.183, 0.4, 0.197, 0.325, 0.209], [-0.17, 0.49, 0.196, 0.45, 0.198], [-0.151, 0.575, 0.175, 0.555, 0.178], [-0.128, 0.65, 0.147, 0.636, 0.154], [-0.106, 0.715, 0.122, 0.702, 0.13],
      [-0.09, 0.77, 0.107, 0.75, 0.113], [-0.082, 0.822, 0.104, 0.786, 0.105], [-0.074, 0.872, 0.11, 0.81, 0.101], [-0.05, 0.92, 0.12, 0.825, 0.098], [-0.006, 0.952, 0.13, 0.834, 0.094],
      [0.044, 0.956, 0.139, 0.837, 0.085], [0.088, 0.938, 0.148, 0.836, 0.067], [0.118, 0.916, 0.157, 0.832, 0.043], [0.168, 0.908, 0.178, 0.828, 0.032], [0.214, 0.878, 0.212, 0.823, 0.022], [0.242, 0.83, 0.238, 0.82, 0.006]],
    us: US([10.5, 10.9, 11.3]),
    zones: (back) => {
      const edge = curve([[0, 110], [1.4, 108], [2.6, 90], [5, 80], [7.8, 78], [9.4, 84], [10.1, 104], [10.6, 134], [10.9, 158], [11.3, 180], [20, 180]]); // のどの黒は胸へとがって下りる
      const coat = speck(mix(back, 0x263040, 0.45), 0.06);
      return [
        { n: 5, to: edge, hex: (u, d, h) => (u > 17.2 ? mix(0xb0562a, u > 19 ? 0x8a3c1c : 0xc4682e, h) : u > 10.5 ? speck(BLACK, 0.04)(h) : coat(h)) },
        { n: 4, hex: (u, d, h) => speck(WHITE, 0.03)(h) },
      ];
    },
    deco: (S, solid) => both((s) => {
      const gold = (k) => (j) => mix(0xf2b21c, k % 2 ? 0xf8d44a : 0xe8901a, 0.2 + 0.2 * j);
      return [
        oval(S, { u: 15.1, deg: 86, ru: 0.3, rd: 9.5, hex: 0xb8281c, side: s, n: 9, lift: 0.0026, ...EPS }),
        ...eye(solid, S, 15.1, 86, 0.0085, { hex: 0x16090a, side: s, sink: 0.3, ...EPS }),
        strip(S, [[17.5, 94], [17.1, 90], [16.4, 96]], [[17.7, 132], [17.0, 142], [16.4, 104]], { hex: 0xe8a0a0, side: s, lift: 0.0026, k: 1, ...EPS }), // 口もとの桃色の皮膚
        line(S, [[17.3, 116], [18.2, 118], [19.3, 114]], 0.0036, { hex: 0x5a2412, side: s, lift: 0.0016, ...EPS }),
        strip(S, [[16.7, 0], [16.4, 26], [15.8, 48]], [[15.9, 0], [15.4, 24], [14.8, 44]], { hex: 0xf2b21c, side: s, lift: 0.0032, k: 1, ...EPS }), // 額の中央でつながる黄
        ...[[16.2, 10, 0.17, 0.3, 0.12], [16.1, 24, 0.2, 0.36, 0.3], [15.9, 36, 0.215, 0.3, 0.5], [15.6, 46, 0.205, 0.18, 0.62], [15.2, 54, 0.18, 0.06, 0.72], [15.5, 28, 0.15, 0.5, 0.26], [14.9, 42, 0.16, 0.34, 0.6]]
          .map(([u, deg, len, up, out], k) => plume(onSurf(S, u, deg, s, -0.002, 0.05).p, [-1, up, s * out], len, 0.0075, 0.3 + 0.06 * k, gold(k))), // 後ろへなびく飾り羽
      ];
    }),
    flipper: { u: 8.7, span: 4.6, wide: 0.05, under: 0xd8dad8, edge: 0xeceeec, sheen: (b) => mix(b, 0x263040, 0.45) },
    feet: { hex: 0xe0a09c, claw: 0x1c1816, size: 0.118, x: 0.045 },
    neck: 9, tail: 3,
  },
};

/** 翼：[付け根からの割合, 幅, 厚み] */
const WING = [[0, 0.6, 0.012], [0.12, 0.9, 0.014], [0.3, 1, 0.012], [0.52, 0.92, 0.011], [0.75, 0.72, 0.009], [0.93, 0.38, 0.006], [1, 0.14, 0.004]];

/** 水かき足：前へ広がるくさび形の足・短いふしょ・3本の爪 */
function foot(x, z, s, F) {
  const L = F.size;
  const out = s * 0.3;
  const P = (dx, dz, y) => [x + dx, y, z + dz + dx * out];
  const slab = (dx, w, y, b) => [P(dx, -w, y), P(dx, w, y), P(dx, w, b), P(dx, -w, b)];
  return [
    loft([slab(-0.024, 0.013, 0.03, 0.002), slab(L * 0.5, 0.032, 0.024, 0.001), slab(L * 0.92, 0.05, 0.012, 0.001)], () => F.hex),
    limb([[x - 0.02, 0.085, z], [x - 0.012, 0.018, z]], [0.03, 0.024], () => F.hex, { n: 6, steps: 2 }),
    ...[-0.038, 0, 0.038].map((dz) => limb([P(L * 0.84, dz, 0.011), P(L * 1.04, dz * 1.12, 0.009), P(L * 1.24, dz * 1.2, 0.002)], [0.0085, 0.008, 0.0015], (j) => (j ? F.claw : F.hex), { n: 4, steps: 3 })),
  ];
}

export function penguin86(c, { solid }) {
  const P = PENGUINS86[c.id];
  const back = c.colors.body;
  const sk = skin(P.sections, { sub: 2 });
  const S = (u, deg, side) => sk.at(u, side * deg * D).p;
  const core = [zoned(S, P.us, P.zones(back)), ...P.deco(S, solid)];
  const limbs = []; // [部品, 泳ぐ姿勢, 印, 重み]
  const F = P.flipper;
  const top = F.sheen(back);
  for (const s of [-1, 1]) {
    const pts = WING.map(([f]) => sk.at(F.u - F.span * f, s * (90 - f * 14) * D, f === 0 ? -0.012 : 0.012 + f * 0.05).p);
    const root = pts[0].clone();
    const axis = pts[pts.length - 1].clone().sub(root).normalize();
    const wide = new THREE.Vector3(0, 0, s).cross(axis).normalize(); // 幅は体の前後の向き
    const g = blade(pts.map((p) => p.toArray()), WING.map((r) => r[1] * F.wide), WING.map((r) => r[2]), wide.toArray(), (j, side) => (side === 0 ? top : j > 3 ? mix(F.under, BLACK, 0.75) : F.under));
    // 後ろの縁の白い線（表の側に重ねる）
    const rim = blade(pts.slice(1, 6).map((p, k) => p.clone().addScaledVector(wide, -WING[k + 1][1] * F.wide * 0.93).add(new THREE.Vector3(0, 0, s * 0.002)).toArray()), [0.003, 0.004, 0.004, 0.0036, 0.002], 0.003, wide.toArray(), () => F.edge);
    const spread = reframe(root.toArray(), axis.toArray(), [1, 0, 0], root.toArray(), [0, -0.35, s], [0, 1, 0]);
    for (const part of [g, rim]) limbs.push([part, spread, LIMB.WING, (p) => p.distanceTo(root)]);
  }
  for (const s of [-1, 1]) for (const g of foot(P.feet.x, s * 0.062, s, P.feet)) limbs.push([g, (p) => turnXY(p, P.feet.x - 0.015, 0.045, -80 * D), s < 0 ? LIMB.LEG_R : LIMB.LEG, () => 1]);
  const parts = [...core, ...limbs.map(([g]) => g)];
  wound(parts.filter((g) => !g.userData.wound));
  parts.forEach((g) => { g.userData.photo = true; });
  const stretch = straighten(P.sections, P.neck, P.tail);
  core.forEach((g) => setPose(g, 'aPoseA', stretch));
  for (const [g, pose, kind, w] of limbs) { tagLimb(g, kind, w); setPose(g, 'aPoseA', pose); }
  return parts;
}
