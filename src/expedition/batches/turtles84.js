import { specks } from './herp74.js';
import { spikes } from './reptile84.js';
import { Faces, V, bowl, carapace, column, hash3, leanLeg, mix, neckHead, plates, settle, shellForm, smooth, starShell, tail } from './turtleKit84.js';

/** 第84弾のカメ7種。数値と出典は docs/model/batches/84.md */
const both = (fn) => [1, -1].flatMap(fn);
const isBig = (sc) => sc.kind === 'v' || sc.kind === 'c';
/** 甲羅の上の線：[X, Z] の点列に沿う細い帯（正中の黄色い線など） */
function ribbon(dome, pts, w, hex, lift) {
  const f = new Faces();
  const P = pts.map(([X, Z, k = 1]) => [-1, 0, 1].map((e) => dome(X, Z + e * w * k).add(V(0, lift * (e ? 0.55 : 1), 0))));
  for (let i = 0; i < P.length - 1; i++) for (let e = 0; e < 2; e++) {
    f.tri(P[i][e], P[i + 1][e], P[i][e + 1], hex, V(0, 1, 0));
    f.tri(P[i + 1][e], P[i + 1][e + 1], P[i][e + 1], hex, V(0, 1, 0));
  }
  return f.build(true);
}
/** 水かきのあるあし4本。z0 付け根の左右、f・b：前後のあしの [付け根, ひじ, 足] の点 */
const webLegs = (f, b, rf, rb, hexFn, opt, toesF, toesB) => both((q) => [
  ...leanLeg(f.map(([x, y, z]) => [x, y, z * q]), rf, hexFn, q, toesF, opt),
  ...leanLeg(b.map(([x, y, z]) => [x, y, z * q]), rb, hexFn, q, toesB, opt),
]);
const FIVE = (l) => [[-34, l * 0.72], [-12, l * 0.95], [10, l], [32, l * 0.92], [56, l * 0.7]];

/** リュウキュウヤマガメ：赤褐色の低い甲に3本の隆起と年輪、後ろの縁はのこぎり。橙の頭 */
export function yamagame(c) {
  const shell = mix(c.colors.body, 0x5e2c18, 0.55);
  const [dark, light] = [mix(shell, 0x24100a, 0.66), mix(shell, 0xb06a3a, 0.5)];
  const orange = c.colors.fin;
  const hide = mix(c.colors.belly, 0x6a4630, 0.62);
  const F = shellForm({ L: 0.71, W: 0.72, y0: 0.05, top: 0.302, cx: -0.075, pn: 2.5, e1: 2.7, e2: 0.62, rim: 0.055, lift: [0.018, 0.012], flare: 0.05, back: 0.08 });
  const saw = [0, 0, 0, 0, 0, 0, 0, 0.045, 0.08, 0.1, 0.11, 0.09];
  const big = [[1, 0, dark], [0.94, 0.004, mix(shell, dark, 0.25)], [0.74, 0.004, dark], [0.68, 0.009, shell], [0.44, 0.009, dark], [0.38, 0.013, light]];
  const rim = [[1, 0, dark], [0.84, 0.004, mix(shell, light, 0.3)]];
  const parts = [
    carapace(plates({ saw: (k) => saw[k] }), F.dome, (sc) => (isBig(sc) ? big : rim), {
      peak: (sc) => (sc.kind === 'v' ? [-0.05, 0.02] : sc.kind === 'c' ? [-0.03, 0.01] : [0, 0.001]),
      paint: (hex, sc, h) => mix(hex, h < 0.5 ? 0x2a120a : 0xe09a60, 0.12 * Math.abs(h - 0.5) * 2),
    }),
    bowl(F, { hex: mix(c.colors.belly, 0x1a1512, 0.3), skinHex: hide, seam: 0xc8a050, plan: [0.9, 0.64] }),
  ];
  const nk = neckHead({
    path: [[0.17, 0, 0.13], [0.25, 0, 0.145], [0.32, 0, 0.175], [0.4, 0, 0.198], [0.5, 0, 0.192]],
    R: [[0, 46], [0.3, 40]], head: { L: 0.5, neck: 35, w: 47, t: 37, b: 33 },
    zones: ({ hs }) => [
      { n: 2, to: () => 52, hex: (s, d, h) => (s > hs - 0.04 ? mix(orange, 0x9a3c1c, 0.15 + 0.5 * h) : mix(hide, orange, 0.25 + 0.2 * h)) },
      { n: 1, to: () => 80, hex: (s, d, h) => (s > hs - 0.12 ? mix(orange, 0xf0b050, 0.35) : mix(hide, orange, 0.35 * h)) },
      { n: 1, to: () => 102, hex: (s, d, h) => (s > hs - 0.02 ? mix(orange, 0x7a3a20, 0.3 + 0.3 * h) : mix(hide, 0xe08a40, 0.55)) },
      { n: 2, to: () => 180, hex: (s, d, h) => mix(orange, hide, s > hs ? 0.35 + 0.25 * h : 0.7) },
    ],
    eye: { k: 0.58, deg: 60, r: 11, lid: mix(orange, 0x5a2410, 0.55), iris: 0xd8a23a }, lipHex: 0x3a1a10,
  });
  parts.push(...nk.parts);
  const skinHex = (j, i) => mix(hide, orange, hash3(j, i, 3) > 0.7 ? 0.65 : 0.12);
  parts.push(...webLegs([[0.17, 0.125, 0.12], [0.235, 0.105, 0.215], [0.262, 0.03, 0.262]], [[-0.28, 0.125, 0.12], [-0.33, 0.1, 0.205], [-0.34, 0.03, 0.235]], [0.05, 0.036, [0.024, 0.028]], [0.056, 0.042, [0.026, 0.03]], skinHex,
    { r: 0.0088, hex: mix(hide, 0x2a1a14, 0.3), claw: 0.016, clawHex: 0x2a1d14, steps: 5 }, FIVE(0.034), FIVE(0.036).map(([a, l]) => [a + 8, l])));
  parts.push(tail([[-0.38, 0, 0.1], [-0.45, 0, 0.085], [-0.5, 0.012, 0.068]].map(([x, z, y]) => [x, y, z]), [0.026, 0.014, 0.003], hide));
  return settle(parts, { fit: true });
}

/** セマルハコガメ：丸く高い甲。正中の黄色い線、甲板の中心から広がる黄の筋、頭の脇の黄色い帯。足もとは短い */
export function hakogame(c) {
  const shell = mix(c.colors.body, 0x4a2a1c, 0.4);
  const yellow = c.colors.fin;
  const hide = mix(c.colors.body, 0x5a4a34, 0.5);
  const F = shellForm({ L: 0.765, W: 0.75, y0: 0.045, top: 0.425, cx: -0.05, pn: 2.15, e1: 2.05, e2: 0.66, rim: 0.06, lift: [0.03, 0.006], flare: 0.015, back: 0.03 });
  const parts = [
    starShell(plates(), F.dome, { rays: (sc) => (sc.kind === 'v' || sc.kind === 'c' ? 6 : 0), wide: 0.17, light: mix(shell, 0xc08a4a, 0.62), dark: shell, seam: mix(shell, 0x140a08, 0.6), core: 0.26, up: 0.008 }),
    ribbon(F.dome, Array.from({ length: 15 }, (_, i) => [0.84 - i * 0.12, 0, 0.55 + 0.45 * Math.sin((i / 14) * Math.PI)]), 0.042, yellow, 0.016),
    bowl(F, { hex: mix(c.colors.belly, 0x1a1210, 0.3), skinHex: hide, seam: 0x4a3626, plan: [0.97, 0.76] }),
  ];
  const nk = neckHead({
    path: [[0.2, 0, 0.15], [0.29, 0, 0.165], [0.36, 0, 0.19], [0.42, 0, 0.205], [0.5, 0, 0.198]],
    R: [[0, 50], [0.3, 43]], head: { L: 0.47, neck: 37, w: 43, t: 35, b: 32 },
    zones: ({ hs, h }) => [
      { n: 2, to: () => 46, hex: (s, d, k) => mix(s > hs ? 0x8a8a4a : hide, 0x5e6038, 0.3 + 0.4 * k) },
      { n: 1, to: () => 70, hex: (s, d, k) => (s > hs - 0.2 && s < h(0.5) ? yellow : mix(0x8a7a44, hide, 0.4 * k)) },
      { n: 1, to: () => 102, hex: (s, d, k) => (s > hs ? mix(0xd0a860, 0x9a7a48, 0.6 * k) : hide) },
      { n: 2, to: () => 180, hex: (s, d, k) => (s > hs - 0.1 ? mix(0xe0b878, yellow, 0.4 * k) : mix(hide, 0xb89868, 0.4)) },
    ],
    eye: { k: 0.6, deg: 58, r: 10.5, lid: 0x4a4228, iris: 0x8a9a48 }, lipHex: 0x3a2a1a,
  });
  parts.push(...nk.parts);
  parts.push(...webLegs([[0.19, 0.12, 0.13], [0.26, 0.1, 0.215], [0.282, 0.032, 0.245]], [[-0.27, 0.12, 0.13], [-0.32, 0.095, 0.21], [-0.33, 0.03, 0.235]], [0.052, 0.04, [0.027, 0.031]], [0.058, 0.045, [0.028, 0.032]], (j, i) => mix(hide, 0x2e2018, 0.6 * hash3(j, i, 5)),
    { r: 0.0088, hex: mix(hide, 0x2a1a14, 0.35), claw: 0.014, clawHex: 0x2a1d14, steps: 5 }, FIVE(0.03), FIVE(0.032).map(([a, l]) => [a + 8, l]).slice(0, 4)));
  parts.push(tail([[-0.41, 0.1, 0], [-0.46, 0.08, 0.01], [-0.5, 0.062, 0.022]], [0.026, 0.015, 0.003], hide));
  return settle(parts, { fit: true });
}

/** ホウシャガメ：高いドーム。甲板ごとに中心の黄から黄色い線が星のように広がる。黄色い頭と、頭の上の黒 */
export function houshagame(c) {
  const black = c.colors.body;
  const line = mix(c.colors.belly, 0xf0d468, 0.5);
  const yellow = mix(c.colors.fin, 0xdcbc62, 0.6);
  const F = shellForm({ L: 0.8, W: 0.74, y0: 0.085, top: 0.485, cx: -0.075, pn: 2.3, e1: 2.15, e2: 0.6, rim: 0.075, lift: [0.045, 0.02], flare: 0.03, back: 0.05 });
  const parts = [
    starShell(plates(), F.dome, { rays: (sc) => (sc.kind === 'v' ? 8 : sc.kind === 'c' ? 9 : 3), wide: 0.34, light: line, dark: black, seam: mix(black, 0x0c0a08, 0.5), core: 0.2, up: 0.012, shift: (sc) => (sc.kind === 'c' ? [0, -0.04] : [0, 0]) }),
    bowl(F, { hex: mix(line, 0xa8925c, 0.6), skinHex: mix(yellow, 0x3a3020, 0.5), seam: black, plan: [0.9, 0.7] }),
  ];
  const nk = neckHead({
    path: [[0.2, 0, 0.2], [0.29, 0, 0.225], [0.36, 0, 0.27], [0.415, 0, 0.295], [0.5, 0, 0.288]],
    R: [[0, 56], [0.3, 46]], head: { L: 0.44, neck: 38, w: 42, t: 37, b: 33 },
    zones: ({ hs, h }) => [
      { n: 2, to: () => 48, hex: (s, d, k) => (s > hs + 0.03 && s < h(0.72) ? mix(black, 0x3a3222, 0.4 * k) : mix(yellow, 0xb89a50, 0.5 * k)) },
      { n: 2, to: () => 102, hex: (s, d, k) => mix(yellow, 0xc8a458, 0.5 * k) },
      { n: 2, to: () => 180, hex: (s, d, k) => mix(yellow, 0xa88c50, 0.2 + 0.4 * k) },
    ],
    eye: { k: 0.6, deg: 60, r: 9, lid: 0x5a4a2a, iris: 0x2a2018 }, lipHex: 0x5a4424,
  });
  parts.push(...nk.parts);
  const leg = { hex: (j, i) => mix(yellow, 0x9a7e44, 0.6 * hash3(j, i, 1)), scaleHex: (k) => mix(yellow, 0xf0d890, 0.25 * (k % 3)), nailHex: 0x4a3c28 };
  parts.push(...both((q) => [
    ...column([[0.17, 0.19, q * 0.14], [0.225, 0.15, q * 0.215], [0.235, 0.075, q * 0.225], [0.238, 0, q * 0.225]], [0.066, 0.056, 0.047, 0.05], q, { ...leg, nails: 5 }),
    ...column([[-0.32, 0.19, q * 0.13], [-0.35, 0.145, q * 0.195], [-0.352, 0.07, q * 0.2], [-0.35, 0, q * 0.2]], [0.07, 0.06, 0.049, 0.052], q, { ...leg, nails: 4, scales: 4 }),
  ]));
  parts.push(tail([[-0.42, 0.16, 0], [-0.46, 0.125, 0.004], [-0.49, 0.09, 0.01]], [0.034, 0.022, 0.006], yellow));
  return settle(parts, { fit: true });
}

/** パンケーキリクガメ：甲長の2割ほどしかない平たい甲。甲板は淡い中心と、縁へ広がる濃い放射の線。細めのあしで歩く */
export function pancakegame(c) {
  const tan = mix(c.colors.body, 0xc09a5a, 0.35);
  const dark = mix(c.colors.fin, 0x3a2a1a, 0.5);
  const hide = mix(c.colors.body, 0xc4a468, 0.5);
  const F = shellForm({ L: 0.78, W: 0.77, y0: 0.075, top: 0.248, cx: -0.075, pn: 2.9, e1: 5.5, e2: 0.62, rim: 0.05, lift: [0.008, 0.012], flare: 0.05, back: 0.07 });
  const parts = [
    starShell(plates({ saw: (k) => (k > 7 && k < 11 ? 0.035 : 0) }), F.dome, { rays: (sc) => (sc.kind === 'v' ? 8 : sc.kind === 'c' ? 8 : 2), wide: 0.56, light: tan, dark, seam: mix(dark, 0x1e140c, 0.4), core: 0.42, up: 0.005 }),
    bowl(F, { hex: c.colors.belly, skinHex: mix(hide, dark, 0.4), seam: dark, plan: [0.92, 0.72] }),
  ];
  const nk = neckHead({
    path: [[0.2, 0, 0.13], [0.29, 0, 0.145], [0.36, 0, 0.18], [0.42, 0, 0.205], [0.5, 0, 0.2]],
    R: [[0, 40], [0.3, 34]], head: { L: 0.44, neck: 29, w: 35, t: 28, b: 25 },
    zones: () => [
      { n: 2, to: () => 56, hex: (s, d, k) => mix(hide, dark, 0.15 + 0.3 * k) },
      { n: 2, to: () => 102, hex: (s, d, k) => mix(hide, 0xd8bc80, 0.5 * k) },
      { n: 2, to: () => 180, hex: (s, d, k) => mix(hide, c.colors.belly, 0.3 + 0.3 * k) },
    ],
    eye: { k: 0.6, deg: 60, r: 8.5, lid: dark, iris: 0x3a2a1a }, lipHex: dark,
  });
  parts.push(...nk.parts);
  const leg = { hex: (j, i) => mix(hide, dark, 0.35 * hash3(j, i, 1)), scaleHex: (k) => mix(hide, 0xe0c890, 0.3 + 0.2 * (k % 3)), nailHex: 0x3a2c1c, size: 0.014 };
  parts.push(...both((q) => [ // 平たい体を低く保ち、あしは横へ張り出す
    ...column([[0.17, 0.125, q * 0.15], [0.245, 0.12, q * 0.26], [0.27, 0.06, q * 0.3], [0.285, 0, q * 0.305]], [0.05, 0.043, 0.034, 0.037], q, { ...leg, nails: 5 }),
    ...column([[-0.32, 0.125, q * 0.14], [-0.37, 0.12, q * 0.24], [-0.39, 0.06, q * 0.265], [-0.385, 0, q * 0.27]], [0.052, 0.046, 0.036, 0.039], q, { ...leg, nails: 4, scales: 4 }),
  ]));
  parts.push(tail([[-0.43, 0.11, 0], [-0.47, 0.09, 0], [-0.5, 0.07, 0.006]], [0.024, 0.016, 0.004], hide));
  return settle(parts, { fit: true });
}

/** チリメンナガクビガメ：甲と同じほど長い首を横へ曲げる。平たい頭、細長い卵形で低い甲、細かいしわ、大きな水かき */
export function nagakubigame(c) {
  const shell = c.colors.body;
  const [dark, light] = [mix(shell, 0x1e1810, 0.6), mix(shell, 0x7a6a4c, 0.5)];
  const hide = mix(c.colors.fin, 0x54503e, 0.4);
  const pale = c.colors.belly;
  const F = shellForm({ L: 0.6, W: 0.68, y0: 0.05, top: 0.205, cx: -0.17, pn: 2.05, e1: 3, e2: 0.66, rim: 0.055, lift: [0.004, 0], flare: 0.03, back: 0.12 });
  const parts = [
    carapace(plates(), F.dome, (sc) => (isBig(sc) ? [[1, 0, dark], [0.93, 0.0025, shell], [0.6, 0.0035, light]] : [[1, 0, dark], [0.85, 0.002, mix(shell, light, 0.4)]]), {
      peak: () => [0, 0.001], paint: (hex, sc, h) => mix(hex, h < 0.5 ? 0x16120c : 0xa09070, 0.34 * Math.abs(h - 0.5) * 2) }),
    bowl(F, { hex: pale, skinHex: hide, seam: 0x8a7a5c, plan: [0.94, 0.66] }),
  ];
  // しわ：甲板の面に細かく走る、短い濃い線
  const wr = new Faces();
  for (let i = 0; i < 80; i++) {
    const a = hash3(i, 1, 1) * Math.PI * 2;
    const r = 0.86 * Math.sqrt(hash3(i, 2, 1));
    const [X, Z] = [Math.cos(a) * r, Math.sin(a) * r];
    const t = (hash3(i, 3, 1) - 0.5) * 1.6;
    const l = 0.05 + 0.05 * hash3(i, 4, 1);
    const P = [[-l, 0], [0, 0.011], [l, 0], [0, -0.011]].map(([u, v]) => F.dome(X + u * Math.cos(t) - v * Math.sin(t), Z + u * Math.sin(t) + v * Math.cos(t)).add(V(0, 0.0065, 0)));
    wr.tri(P[0], P[1], P[2], i % 3 ? dark : light, V(0, 1, 0));
    wr.tri(P[0], P[2], P[3], i % 3 ? dark : light, V(0, 1, 0));
  }
  parts.push(wr.build(true));
  const nk = neckHead({
    path: [[0.04, 0, 0.115], [0.13, 0.005, 0.12], [0.215, 0.06, 0.128], [0.26, 0.155, 0.135], [0.32, 0.24, 0.142], [0.41, 0.24, 0.146], [0.5, 0.165, 0.142]],
    R: [[0, 40], [0.2, 36], [0.5, 31]], head: { L: 0.27, neck: 27, wide: 1.12, w: 41, t: 21, b: 20, type: 'broad', opt: { sq: 0.8 } }, n: 12,
    zones: ({ hs }) => [
      { n: 2, to: () => 58, hex: (s, d, k) => mix(hide, dark, 0.25 + 0.45 * k) },
      { n: 1, to: () => 102, hex: (s, d, k) => mix(hide, s > hs ? pale : 0x8a8468, 0.12 + 0.3 * k) },
      { n: 2, to: () => 180, hex: (s, d, k) => mix(pale, hide, 0.12 + 0.3 * k) },
    ],
    eye: { k: 0.72, deg: 50, r: 8, lid: hide, iris: 0xc8b04a }, lipHex: 0x2a241a, nose: [0.97, 36],
  });
  // 頭は、曲げた首の先で前へ向く
  parts.push(...nk.parts);
  parts.push(...webLegs([[0.03, 0.11, 0.1], [0.075, 0.1, 0.2], [0.115, 0.025, 0.245]], [[-0.34, 0.11, 0.1], [-0.36, 0.09, 0.2], [-0.4, 0.024, 0.235]], [0.04, 0.032, [0.016, 0.032]], [0.045, 0.037, [0.016, 0.035]], (j, i) => mix(hide, dark, 0.15 + 0.5 * hash3(j, i, 3)),
    { r: 0.0068, hex: mix(hide, dark, 0.3), claw: 0.014, clawHex: 0x1e1810, web: mix(hide, dark, 0.35), steps: 5 }, FIVE(0.062), FIVE(0.068).map(([a, l]) => [a + 18, l])));
  parts.push(tail([[-0.43, 0.085, 0], [-0.47, 0.07, 0], [-0.5, 0.058, 0.004]], [0.02, 0.012, 0.003], hide));
  return settle(parts, { fit: true });
}

/** オオアタマガメ：甲に入らない三角の大きな頭とかぎ形のくちばし、平たい小さな甲、甲と同じほど長い、うろこの輪の尾 */
export function ooatamagame(c) {
  const shell = mix(c.colors.body, 0x6a4e2e, 0.35);
  const [dark, light] = [mix(shell, 0x241a0e, 0.6), mix(shell, 0xa07c4c, 0.45)];
  const hide = mix(c.colors.fin, 0x6a5a40, 0.4);
  const F = shellForm({ L: 0.42, W: 0.78, y0: 0.055, top: 0.188, cx: 0.045, pn: 2.6, e1: 3.2, e2: 0.6, rim: 0.045, lift: [0.004, 0.004], flare: 0.05, back: 0.02 });
  const parts = [
    carapace(plates({ saw: (k) => (k > 7 ? 0.05 : 0) }), F.dome, (sc) => (isBig(sc) ? [[1, 0, dark], [0.92, 0.003, shell], [0.6, 0.0045, light]] : [[1, 0, dark], [0.84, 0.003, mix(shell, light, 0.5)]]), {
      peak: (sc) => (sc.kind === 'v' ? [-0.04, 0.006] : [0, 0.001]), paint: (hex, sc, h) => mix(hex, h < 0.5 ? 0x1c140a : 0xc09a60, 0.2 * Math.abs(h - 0.5) * 2) }),
    bowl(F, { hex: c.colors.belly, skinHex: hide, seam: 0x8a6838, plan: [0.88, 0.68] }),
  ];
  const nk = neckHead({
    path: [[0.17, 0, 0.115], [0.24, 0, 0.125], [0.3, 0, 0.14], [0.38, 0, 0.152], [0.5, 0, 0.142]],
    R: [[0, 46], [0.2, 48]], head: { L: 0.66, neck: 50, w: 78, t: 50, b: 44, type: [[0.1, 0.84, 0.9, 0.9], [0.27, 1, 1, 1], [0.48, 0.9, 0.96, 0.95], [0.7, 0.62, 0.78, 0.82], [0.9, 0.34, 0.52, 0.66], [1, 0.14, 0.3, 0.46]], opt: { sq: 0.9 } }, n: 4,
    zones: ({ hs }) => [
      { n: 2, to: () => 62, hex: (s, d, k) => (s > hs ? mix(shell, dark, 0.15 + 0.35 * k) : mix(hide, dark, 0.35 * k)) },
      { n: 1, to: () => 88, hex: (s, d, k) => mix(light, shell, 0.45 * k) },
      { n: 1, to: () => 102, hex: (s, d, k) => mix(light, 0xd8b878, 0.35 + 0.25 * k) },
      { n: 2, to: () => 180, hex: (s, d, k) => mix(c.colors.belly, hide, 0.2 + 0.35 * k) },
    ],
    eye: { k: 0.72, deg: 56, r: 10, lid: dark, iris: 0xa88a3a }, lipHex: 0x2a1c0e,
    beak: { len: 0.026, w: 0.012, hex: mix(light, 0xe0c48a, 0.4) },
  });
  parts.push(...nk.parts);
  parts.push(...webLegs([[0.17, 0.1, 0.09], [0.22, 0.095, 0.175], [0.25, 0.03, 0.215]], [[-0.09, 0.1, 0.09], [-0.12, 0.092, 0.17], [-0.135, 0.03, 0.205]], [0.04, 0.034, [0.022, 0.026]], [0.044, 0.038, [0.022, 0.028]], (j, i) => mix(hide, dark, 0.15 + 0.5 * hash3(j, i, 7)),
    { r: 0.0074, hex: mix(hide, dark, 0.3), claw: 0.018, clawHex: 0x2a1e12, steps: 5, web: mix(hide, dark, 0.4), reach: 0.55 }, FIVE(0.036), FIVE(0.038).map(([a, l]) => [a + 14, l])));
  // 尾：四角いうろこの輪が並び、先まで太さがゆっくり減る
  const T = [[-0.13, 0.1, 0], [-0.22, 0.075, -0.01], [-0.34, 0.036, -0.03], [-0.44, 0.02, -0.01], [-0.5, 0.012, 0.03]];
  parts.push(tail(T, [0.03, 0.026, 0.019, 0.011, 0.003], (j, i) => mix(j % 2 ? hide : dark, light, 0.15 + 0.25 * hash3(j, i, 2)), 14, 6));
  const crest = [];
  for (let k = 0; k < 9; k++) { const u = k / 9; crest.push({ p: V(-0.17 - u * 0.27, 0.115 - 0.088 * smooth(0, 0.85, u) - u * 0.008, -0.004 - 0.026 * Math.sin(u * 2.6)), n: V(0, 1, 0), len: 0.012, w: 0.008 * (1 - u * 0.5), h: 0.009 * (1 - u * 0.4), lean: -0.6, hex: dark }); }
  parts.push(spikes(crest));
  return settle(parts, { fit: true });
}

/** ダイヤモンドバックテラピン：甲板ごとの同心円、正中のこぶ、灰白の皮膚に黒い点、大きな水かき */
export function terrapin(c) {
  const shell = mix(c.colors.body, 0x6a6a52, 0.3);
  const [dark, light] = [mix(shell, 0x1a1a14, 0.72), mix(shell, 0xaaa482, 0.55)];
  const skinHex = mix(c.colors.fin, 0x98a2a6, 0.5);
  const black = 0x22262a;
  const F = shellForm({ L: 0.75, W: 0.78, y0: 0.05, top: 0.345, cx: -0.075, pn: 2.05, e1: 2.3, e2: 0.68, rim: 0.055, lift: [0.012, 0.012], flare: 0.05, back: 0.1 });
  const big = [[1, 0, dark], [0.91, 0.004, light], [0.7, 0.007, dark], [0.55, 0.0095, light], [0.34, 0.012, dark]];
  const parts = [
    carapace(plates(), F.dome, (sc) => (isBig(sc) ? big : [[1, 0, dark], [0.8, 0.003, light], [0.5, 0.005, dark]]), {
      peak: (sc) => (sc.kind === 'v' ? [-0.04, 0.016] : [0, 0.001]), paint: (hex, sc, h) => mix(hex, h < 0.5 ? 0x14140e : 0xc8c4a0, 0.12 * Math.abs(h - 0.5) * 2) }),
    bowl(F, { hex: c.colors.belly, skinHex: mix(skinHex, 0x5a6266, 0.4), seam: 0x6a6448, plan: [0.92, 0.68] }),
  ];
  const nk = neckHead({
    path: [[0.18, 0, 0.13], [0.26, 0, 0.14], [0.33, 0, 0.165], [0.4, 0, 0.185], [0.5, 0, 0.18]],
    R: [[0, 48], [0.3, 43]], head: { L: 0.48, neck: 38, w: 45, t: 34, b: 31 },
    zones: () => [
      { n: 2, to: () => 52, hex: (s, d, k) => mix(skinHex, 0x8a9698, 0.5 * k) },
      { n: 2, to: () => 102, hex: (s, d, k) => mix(skinHex, 0xf0f2ec, 0.35 * k) },
      { n: 2, to: () => 180, hex: (s, d, k) => mix(skinHex, 0xf0eee0, 0.3 + 0.3 * k) },
    ],
    eye: { k: 0.6, deg: 58, r: 10.5, lid: 0x6a7678, iris: 0x2a2c2a }, lipHex: 0x3a3e40,
  });
  parts.push(...nk.parts);
  const spots = new Faces(); // 皮膚の黒い点
  const spot = (q, r, ang = 0) => { const e = q.f.clone(); const b = q.n.clone().cross(e); const P = [0, 1, 2, 3, 4].map((i) => q.p.clone().addScaledVector(e, Math.cos(ang + i * 1.2566) * r * 1.3).addScaledVector(b, Math.sin(ang + i * 1.2566) * r)); for (let i = 1; i < 4; i++) spots.tri(P[0], P[i], P[i + 1], black, q.n); };
  for (const q of [1, -1]) for (let i = 0; i < 30; i++) {
    const s = 0.22 + 0.7 * ((i * 0.618) % 1);
    const deg = 12 + 118 * hash3(i, 2, q + 3);
    if (Math.abs(s - nk.h(0.6)) < 0.06 && Math.abs(deg - 58) < 26) continue;
    if (Math.abs(deg - 100) < 9 && s > nk.hs) continue;
    spot(nk.on(s, deg, q, 0.0012), 0.0042 + 0.0025 * hash3(i, 7, 1), i);
  }
  parts.push(spots.build(true));
  parts.push(...webLegs([[0.18, 0.12, 0.13], [0.24, 0.1, 0.225], [0.275, 0.026, 0.27]], [[-0.28, 0.12, 0.13], [-0.32, 0.095, 0.215], [-0.35, 0.026, 0.25]], [0.048, 0.037, [0.018, 0.032]], [0.056, 0.045, [0.018, 0.038]], (j, i) => mix(skinHex, 0x7e8a8e, 0.6 * hash3(i, j, 9)),
    { r: 0.0074, hex: mix(skinHex, 0x6a7678, 0.4), claw: 0.014, clawHex: 0x2a2a26, web: mix(skinHex, 0x5a6668, 0.5), steps: 6, dress: (g) => [specks(g, (p, h) => (h > 0.3 ? { r: 0.004 + 0.004 * h, hex: black } : null), 0.0012)] }, FIVE(0.05), FIVE(0.064).map(([a, l]) => [a + 20, l])));
  parts.push(tail([[-0.4, 0.1, 0], [-0.455, 0.08, 0.004], [-0.5, 0.062, 0.012]], [0.024, 0.014, 0.003], skinHex));
  return settle(parts, { fit: true });
}

