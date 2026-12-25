import { FIN } from '../finTag.js';
import { assemble, eyeball, jaws, rayedFin } from '../creatureReliefKit.js';
import { V, X, cone, degrees, ell, mix, mold, skin, slices, smooth } from './kit93.js';

/** ブロブフィッシュ：引き上げられてくずれた、ネットで知られる顔（垂れた鼻・への字の口・小さな目）。底 y=0。頭 .33・体高 .29 */
const rows = [
  [0, 0.19, 0.055, 0.1, 0.9], [0.02, 0.228, 0.03, 0.138, 0.9], [0.06, 0.264, 0.012, 0.168, 0.86], [0.12, 0.286, 0.003, 0.187, 0.85], [0.2, 0.29, 0.001, 0.191, 0.85], [0.28, 0.274, 0.001, 0.178, 0.88], [0.36, 0.235, 0.004, 0.142, 0.92],
  [0.45, 0.184, 0.012, 0.098, 0.96], [0.55, 0.14, 0.02, 0.066, 1], [0.65, 0.11, 0.028, 0.045, 1], [0.75, 0.09, 0.032, 0.029, 1], [0.835, 0.08, 0.034, 0.015, 1],
];
export function blobfish(c) {
  const { body, belly, fin } = c.colors;
  const pink = mix(body, 0xe8a49c, 0.45);
  const deep = mix(fin, 0xa85e60, 0.5);
  const M = mold({
    rows, sh: 0.15, fine: 1.15,
    add: [
      [cone([0.42, 0.235, 0], [0.51, 0.18, 0], 0.032, 0.03), 0.035], [ell([0.53, 0.142, 0], [0.043, 0.05, 0.05], -0.15), 0.018], // 額から垂れる鼻
      [ell([0.415, 0.068, 0.118], [0.075, 0.05, 0.066]), 0.04], // 口の両脇にたれる頬
      [ell([0.466, 0.034, 0], [0.05, 0.028, 0.09]), 0.03], // 下くちびるとあご
      [ell([0.43, 0.222, 0.083], [0.035, 0.026, 0.034]), 0.03], // 目の上のふくらみ
    ],
    bump: (x, y, z) => 0.0028 * Math.sin(x * 47 + y * 31) * Math.cos(z * 43 - y * 22),
  });
  const parts = [];
  const fins = [];
  parts.push(skin(M, [0, 0.008, 0.018, 0.029, 0.041, 0.054, 0.068, 0.083, 0.099, 0.116, 0.133, 0.15, 0.175, 0.2, 0.23, 0.262, 0.296, 0.332, 0.37, 0.41, 0.455, 0.505, 0.56, 0.62, 0.685, 0.755, 0.835], degrees(18), (p, { s, deg, h }) => {
    const low = smooth(0.12, 0.01, p.y);
    const nose = smooth(0.49, 0.53, p.x) * smooth(0.1, 0.13, p.y);
    const back = smooth(0.2, 0.3, p.y) + smooth(0.4, 0.8, s) * 0.5;
    const k = mix(mix(pink, mix(belly, 0xf4d4cc, 0.5), low * 0.75), deep, back * 0.32 + nose * 0.55);
    return mix(k, h > 0.5 ? 0xfbe6e0 : 0x9a5254, Math.abs(h - 0.5) * 0.16);
  }));
  // への字の大きな口：目の後ろの縁の下まで裂ける
  parts.push(...jaws(M.front, { w: 0.137, y: (k) => 0.077 - 0.046 * Math.abs(k) ** 1.9, gape: () => 0.007, r: 0.0145, up: (j, i) => mix(pink, deep, 0.35 + 0.1 * (i % 2)), lo: (j, i) => mix(pink, i % 2 ? 0xf0c0b8 : deep, 0.28), inner: 0x4a1e22, lower: 0.004, ks: [-1, -0.9, -0.76, -0.58, -0.38, -0.18, 0, 0.18, 0.38, 0.58, 0.76, 0.9, 1] }));
  for (const s of [-1, 1]) {
    const e = M.front(0.197, s * 0.094, -0.002);
    e.n.lerp(V(0.8, 0.12, s * 0.6), 0.5).normalize();
    parts.push(...eyeball(e, 0.0165, { rim: mix(pink, 0xf6dcd4, 0.4), ring: 1.7, iris: [0x3a2c30, 0x1c1518], pupil: 0x08080a, open: 0.7, bulge: 0.95, m: 11 }));
    // 胸びれ：大きなうちわ形。底に広げる（24条）
    const base = M.root([[0.305, 74], [0.318, 92], [0.325, 112]], s, 0.008);
    const tips = [[X(0.415), 0.178, s * 0.222], [X(0.49), 0.118, s * 0.256], [X(0.5), 0.035, s * 0.272], [X(0.46), 0.004, s * 0.262]];
    fins.push([rayedFin(base, tips, 24, (i, r) => mix(mix(pink, deep, i % 2 ? 0.1 : 0.42), 0xf4d0c8, r * 0.22), { notch: 0.94, bulge: [0, 0, s * 0.01], fold: 0.0004 }), FIN.PAIRED, base]);
  }
  // 背びれ（厚い皮に包まれ、浅いくぼみで1枚に続く）・尻びれ・尾びれ
  const web = (i, r) => mix(mix(pink, deep, i % 2 ? 0.2 : 0.5), 0xf4d0c8, r * 0.16);
  const on = (F, l) => l.map(([s, h, back = 0]) => [X(s + back), F(s) + h, 0]);
  const put = (F, b, t, n, kind) => { const base = on(F, b); fins.push([rayedFin(base, on(F, t), n, web, { notch: 0.95 }), kind, base]); };
  put(M.top, [[0.3, -0.008], [0.42, -0.008], [0.54, -0.006], [0.66, -0.005], [0.745, -0.004]], [[0.3, 0.004, 0.02], [0.38, 0.03, 0.035], [0.45, 0.022, 0.045], [0.55, 0.05, 0.05], [0.66, 0.052, 0.055], [0.745, 0.022, 0.05]], 25, FIN.DORSAL);
  put(M.bot, [[0.56, 0.006], [0.65, 0.005], [0.74, 0.005]], [[0.56, -0.012, 0.03], [0.65, -0.026, 0.04], [0.74, -0.022, 0.05]], 12, FIN.ANAL);
  const tail = [[X(0.828), 0.079, 0], [X(0.834), 0.057, 0], [X(0.828), 0.036, 0]];
  fins.push([rayedFin(tail, [[X(0.955), 0.122, 0], [X(0.992), 0.09, 0], [X(1), 0.058, 0], [X(0.99), 0.03, 0], [X(0.955), 0.006, 0]], 17, web, { notch: 0.96 }), FIN.CAUDAL, tail]);
  return { parts: assemble(parts, fins), mode: 0 };
}
