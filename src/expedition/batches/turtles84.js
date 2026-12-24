import { specks } from './herp74.js';
import { spikes } from './reptile84.js';
import { Faces, V, bowl, brim, carapace, column, hash3, leanLeg, mix, neckHead, plates, settle, shellForm, smooth, starShell, tail } from './turtleKit84.js';

/** 第84弾のカメ5種。数値と出典は docs/model/batches/84.md */
const both = (fn) => [1, -1].flatMap(fn);
const isBig = (sc) => sc.kind === 'v' || sc.kind === 'c';
/** 甲羅の上の線：[X, Z] の点列に沿う細い帯（正中の黄色い線など） */
function ribbon(dome, pts, w, hex, lift, edge = 0.55) {
  const f = new Faces();
  const P = pts.map(([X, Z, k = 1]) => [-1, 0, 1].map((e) => dome(X, Z + e * w * k).add(V(0, lift * (e ? edge : 1), 0))));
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

/** セマルハコガメ：丸く高い甲。甲板ごとに年輪が重なり、中心は淡い赤褐色。正中の黄色い線、黄色い縁の裏、目の後ろから首へ続く黒ぶちの黄色い帯 */
export function hakogame(c) {
  const shell = mix(c.colors.body, 0x4a2a1c, 0.4);
  const [dark, warm, core] = [mix(shell, 0x170c08, 0.62), mix(shell, 0x7e4a2a, 0.45), mix(shell, 0xc08848, 0.6)];
  const yellow = c.colors.fin;
  const hide = mix(c.colors.body, 0x6a6048, 0.62);
  const F = shellForm({ L: 0.75, W: 0.76, y0: 0.06, top: 0.45, cx: -0.06, pn: 2.2, e1: 2.25, e2: 0.86, rim: 0.05, lift: [0.034, 0.012], flare: 0.03, back: 0.04 });
  const big = [[1, 0, dark], [0.93, 0.007, warm], [0.76, 0.0075, dark], [0.71, 0.0125, shell], [0.53, 0.013, dark], [0.48, 0.0175, mix(warm, core, 0.35)], [0.3, 0.018, core]];
  const rim = [[1, 0, dark], [0.86, 0.006, warm], [0.5, 0.0085, mix(shell, core, 0.3)]];
  const parts = [
    carapace(plates(), F.dome, (sc) => (isBig(sc) ? big : rim), { peak: (sc) => (isBig(sc) ? [-0.03, 0.004] : [0, 0.001]), paint: (hex, sc, h) => mix(hex, h < 0.5 ? 0x180c08 : 0xd09a60, 0.2 * Math.abs(h - 0.5)) }),
    ribbon(F.dome, Array.from({ length: 15 }, (_, i) => [0.84 - i * 0.12, 0, 0.6 + 0.4 * Math.sin((i / 14) * Math.PI)]), 0.05, yellow, 0.027, 0.2),
    brim(F.dome, (i) => mix(yellow, 0xd8a850, 0.15 + 0.2 * (i % 2)), { down: 0.024 }),
    bowl(F, { hex: mix(c.colors.belly, 0x1a1210, 0.3), skinHex: mix(hide, 0x120c08, 0.7), seam: 0x4a3626, plan: [0.84, 0.72], up: 0.01 }),
  ];
  const nk = neckHead({
    path: [[0.18, 0, 0.15], [0.27, 0, 0.168], [0.34, 0, 0.205], [0.4, 0, 0.23], [0.5, 0, 0.222]],
    R: [[0, 52], [0.3, 45]], head: { L: 0.49, neck: 40, w: 53, t: 42, b: 37 },
    zones: ({ hs, h }) => [
      { n: 2, to: () => 46, hex: (s, d, k) => (s > hs - 0.05 ? mix(0xa8a458, 0x747838, 0.2 + 0.5 * k) : mix(hide, 0x5e6038, 0.4 * k)) },
      { n: 1, to: () => 54, hex: (s) => (s < h(0.62) ? 0x2a2418 : mix(0xa8a458, yellow, 0.3)) },
      { n: 1, to: () => 76, hex: (s) => (s < h(0.62) ? yellow : mix(0xa8a458, yellow, 0.4)) },
      { n: 1, to: () => 102, hex: (s, d, k) => (s > hs ? mix(0xe4cc7c, 0xc8a858, 0.6 * k) : mix(hide, 0xc89c60, 0.3)) },
      { n: 2, to: () => 180, hex: (s, d, k) => (s > hs - 0.1 ? mix(0xecc088, yellow, 0.35 * k) : mix(hide, 0xc09868, 0.5)) },
    ],
    eye: { k: 0.6, deg: 58, r: 13, lid: 0x4a4228, iris: 0xa8a448, glint: 0.24 }, lipHex: 0x4a3420,
  });
  parts.push(...nk.parts);
  const scale = (g, pts, q) => [spikes([0, 1, 2, 3, 4, 5].map((k) => { const u = 0.15 + (k % 3) * 0.3; const [a, b] = [pts[1], pts[2]]; return { p: V(a[0] + (b[0] - a[0]) * u + 0.026, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + q * (k > 2 ? 0.016 : -0.012)), n: V(1, 0.25, 0), long: V(0, -1, 0), len: 0.017, w: 0.013, h: 0.007, lean: 0.5, hex: mix(hide, 0xb89c68, 0.35 + 0.15 * (k % 2)) }; }))];
  parts.push(...webLegs([[0.16, 0.135, 0.13], [0.235, 0.115, 0.215], [0.262, 0.034, 0.25]], [[-0.27, 0.135, 0.13], [-0.325, 0.11, 0.215], [-0.335, 0.032, 0.245]], [0.06, 0.046, [0.027, 0.034]], [0.064, 0.05, [0.028, 0.035]], (j, i) => mix(hide, 0x3a2e20, 0.6 * hash3(j, i, 5)),
    { r: 0.0145, hex: mix(hide, 0x2a1a14, 0.25), claw: 0.019, clawHex: 0x2a1d14, steps: 5, seg: 7, dress: (g, pts) => scale(g, pts, Math.sign(pts[2][2])) }, FIVE(0.05), FIVE(0.052).map(([a, l]) => [a + 8, l]).slice(0, 4)));
  parts.push(tail([[-0.41, 0.11, 0], [-0.46, 0.09, 0.01], [-0.5, 0.07, 0.022]], [0.028, 0.017, 0.003], hide));
  return settle(parts, { fit: true });
}

/** ホウシャガメ：高いドーム。中心が盛り上がった甲板から、黄色い線が星のように広がる。黄色い頭と頭の上の黒、うろこの厚い柱のようなあし */
export function houshagame(c) {
  const black = mix(c.colors.body, 0x1a1612, 0.4);
  const line = mix(c.colors.belly, 0xf0d060, 0.55);
  const yellow = mix(c.colors.fin, 0xdcbc62, 0.6);
  const F = shellForm({ L: 0.78, W: 0.77, y0: 0.105, top: 0.505, cx: -0.075, pn: 2.35, e1: 2.6, e2: 0.82, rim: 0.055, lift: [0.05, 0.016], flare: 0.05, back: 0.05 });
  const parts = [
    starShell(plates(), F.dome, { rays: (sc) => (sc.kind === 'v' ? 8 : sc.kind === 'c' ? 10 : 4), wide: 0.27, light: line, dark: black, seam: mix(black, 0x0a0806, 0.5), core: 0.22, up: 0.01, hump: 0.017, shift: (sc) => (sc.kind === 'c' ? [0, -0.05] : [0, 0]) }),
    brim(F.dome, mix(black, line, 0.35), { down: 0.022 }),
    bowl(F, { hex: mix(line, 0xa8925c, 0.6), skinHex: mix(yellow, 0x1a140c, 0.78), seam: black, plan: [0.82, 0.68] }),
  ];
  const nk = neckHead({
    path: [[0.18, 0, 0.21], [0.27, 0, 0.235], [0.345, 0, 0.285], [0.405, 0, 0.315], [0.5, 0, 0.305]],
    R: [[0, 58], [0.3, 48]], head: { L: 0.45, neck: 41, w: 50, t: 42, b: 38, opt: { sq: 0.7 } },
    zones: ({ hs, h }) => [
      { n: 2, to: () => 50, hex: (s, d, k) => (s > hs + 0.02 && s < h(0.66) ? mix(black, 0x3a3222, 0.4 * k) : mix(yellow, 0xb89a50, 0.5 * k)) },
      { n: 2, to: () => 102, hex: (s, d, k) => mix(yellow, 0xc8a458, 0.5 * k) },
      { n: 2, to: () => 180, hex: (s, d, k) => mix(yellow, 0xa88c50, 0.2 + 0.4 * k) },
    ],
    eye: { k: 0.58, deg: 62, r: 11.5, lid: 0x5a4a2a, iris: 0x2e241a, glint: 0.26 }, lipHex: 0x5a4424,
  });
  parts.push(...nk.parts);
  const leg = { hex: (j, i) => mix(yellow, 0x8e7440, 0.7 * hash3(j, i, 1)), scaleHex: (k) => mix(yellow, 0xf4e0a0, 0.3 + 0.2 * (k % 3)), nailHex: 0x4a3c28, size: 0.024 };
  parts.push(...both((q) => [
    ...column([[0.15, 0.2, q * 0.14], [0.215, 0.165, q * 0.22], [0.232, 0.085, q * 0.235], [0.24, 0, q * 0.23]], [0.07, 0.06, 0.05, 0.056], q, { ...leg, nails: 5, scales: 12 }),
    ...column([[-0.31, 0.2, q * 0.13], [-0.35, 0.16, q * 0.2], [-0.345, 0.08, q * 0.21], [-0.34, 0, q * 0.21]], [0.078, 0.068, 0.054, 0.059], q, { ...leg, nails: 4, scales: 8 }),
  ]));
  parts.push(tail([[-0.42, 0.17, 0], [-0.46, 0.135, 0.004], [-0.485, 0.1, 0.01]], [0.036, 0.024, 0.006], yellow));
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

