import { oval } from '../creatureZone.js';
import { bodyTris, limbTris, rodOn, skinned } from './skin101.js';
import { V, eye, feet, fore, hind, hullOf, lipLine, mix, nostril, done } from './kit101.js';
import { legOf } from './herp74.js';

/**
 * フライシュマンアマガエルモドキ Hyalinobatrachium fleischmanni（参照なし型）。数値と出典は docs/model/batches/101.md。
 * 背は淡い黄緑の不透明な皮、腹と四肢は透ける皮（userData.clear）。透ける皮の中に、心臓・肝臓・消化管と骨を置く。
 */
/** 体の中の丸い塊（内臓）。o 中心、r 半径 [前後, 上下, 左右] */
function organ(o, r, hex, turn = 0) {
  const n = 6;
  const d = V(Math.cos(turn), 0, Math.sin(turn));
  const P = Array.from({ length: n }, (_, i) => V(...o).addScaledVector(d, r[0] * -Math.cos((i / (n - 1)) * Math.PI)));
  return rodOn(P, P.map((_, i) => { const k = Math.max(0.12, Math.sin((i / (n - 1)) * Math.PI)); return [r[1] * k, r[2] * k]; }), hex, 7);
}
const clear = (g, opacity = 0.42) => { Object.assign(g.userData, { clear: true, opacity }); return g; };

export function fleischmann(c) {
  const lime = mix(c.colors.body, 0xa4d868, 0.5);
  const leaf = mix(lime, 0x74b844, 0.6);
  const lemon = mix(c.colors.fin, 0xf0f4a0, 0.6);
  const glass = mix(c.colors.belly, 0xd8f0c0, 0.5);
  const bone = 0xe6f2cc;
  const T = {
    body: [[-0.5, 0.15, 0.11, 0.02], [-0.476, 0.185, 0.075, 0.062], [-0.42, 0.235, 0.045, 0.108], [-0.31, 0.29, 0.032, 0.15], [-0.17, 0.325, 0.035, 0.172], [-0.03, 0.345, 0.055, 0.168], [0.08, 0.352, 0.095, 0.16]],
    head: { s0: 0.185, top: 0.358, lip: [0.242, 0.252], chin: 0.145, w: 0.178, plan: 2.6, side: 2.5, tip: 0.034, brow: 0.66 },
  };
  const H = hullOf(T);
  // 背と腹を、わきの線で2枚に分ける（背は不透明、腹は透ける）
  const cut = (s) => (s > 0.17 ? 104 : 104 - 16 * Math.min(1, (0.17 - s) * 5));
  const range = (from, to, n) => (s, k) => from(s) + ((to(s) - from(s)) * k) / n;
  const sheet = (from, to, n, base) => {
    const at = range(from, to, n);
    return bodyTris((s, k, q) => H.S(s, at(s, k), q), H.us, Array.from({ length: n + 1 }, (_, i) => i), base);
  };
  const back = sheet(() => 0, cut, 6, (s, d, h) => mix(lime, leaf, 0.55 * h));
  const belly = sheet(cut, () => 180, 5, (s, d, h) => mix(glass, 0xf2fae6, 0.6 * h));
  const parts = [
    skinned(back),
    // 背に散る淡い黄色の丸い点
    ...Array.from({ length: 30 }, (_, i) => oval(H.S, { u: -0.44 + ((i * 0.618) % 1) * 0.74, deg: 8 + ((i * 0.755 + 0.2) % 1) * 66, side: i % 2 ? 1 : -1, ru: 0.012 + 0.005 * (i % 3), rd: 5 + 1.8 * (i % 3), n: 7, hex: lemon, lift: 0.0022 })),
    clear(skinned(belly)),
    organ([0.085, 0.1, 0], [0.036, 0.03, 0.032], 0xc81e24), // 心臓
    organ([0.0, 0.088, 0.045], [0.07, 0.034, 0.05], 0x7a2420, 0.2), organ([-0.005, 0.088, -0.05], [0.062, 0.032, 0.046], 0x86302a, -0.2), // 肝臓
    organ([-0.14, 0.085, 0.03], [0.09, 0.036, 0.058], 0xf0efe2, 0.35), organ([-0.245, 0.085, -0.035], [0.08, 0.034, 0.05], 0xe4e6d4, -0.4), // 白い膜に包まれた消化管
  ];
  const lead = (t, a, h) => mix(glass, a < 0.25 || a > 0.75 ? lime : 0xf2fae6, 0.35 + 0.4 * h);
  const R = { fore: [0.03, 0.036, 0.03, 0.028, 0.018, [0.0125, 0.024]], hind: [0.034, 0.052, 0.05, 0.036, 0.03, 0.033, 0.034, 0.021, 0.02, 0.02, [0.0125, 0.026]] };
  const HAND = [[-54, 0.085], [-14, 0.115], [18, 0.128], [58, 0.105]];
  const FOOT = [[-20, 0.08], [0, 0.12], [16, 0.155], [33, 0.18], [54, 0.14]];
  for (const q of [1, -1]) {
    parts.push(...eye(H, q, { s: 0.36, deg: 44, r: 0.062, sink: 0.3, turn: [0.75, -0.25, 0], size: 0.36, stretch: 1.5, glint: 0.16, lid: lime, rim: leaf, iris: 0xe0a820, inner: 0xf4c838, brow: lime }));
    parts.push(nostril(H, q, 0.468, 44, 0.007, leaf));
    for (const [kind, pts, list, steps] of [
      ['fore', fore({ x: 0.12, y: 0.205, z: 0.14, out: 0.075, fwd: 0.13, spread: 0.075 }), HAND, 10],
      ['hind', hind({ z: 0.12, out: 0.165, y: 0.13, up: 0.13, knee: 0.03 }), FOOT, 17],
    ]) {
      const P = pts.map(([x, y, z]) => [x, y, q * z]);
      const skin = clear(skinned(limbTris(P, R[kind], lead, { steps, seg: 6, q })));
      const marrow = skinned(limbTris(P.slice(1), P.slice(1).map((_, i) => (i % 3 ? 0.009 : 0.0115)), () => bone, { steps: steps - 2, seg: 4, q }));
      const toe = feet(P[P.length - 1], q, list, { r: 0.0105, pad: 0.021, hex: (i, j) => mix(lime, 0xf6e04a, 0.25 + 0.7 * j), web: kind === 'hind' ? [[0.7, mix(glass, lime, 0.4)]] : [[0.4, mix(glass, lime, 0.4)]] });
      parts.push(...legOf([skin, marrow, ...toe], P[0], P[P.length - 1]));
    }
  }
  parts.push(lipLine(H, 0.21, 0.0045, 0x7aa850, { sag: 2 }));
  return done(parts);
}
