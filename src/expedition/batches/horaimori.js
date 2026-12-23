import { mix, smooth } from '../creatureKit.js';
import { eyeRings } from '../creatureCephKit.js';
import { fitLength } from '../creatureSpineKit.js';
import { oval } from '../creatureZone.js';
import { V, centerZ, done, hash3, legOf, limbTube, skull, spined, thorns, toes, trunk, tubeOn, zoned } from './herp74.js';

/**
 * ホライモリ Proteus anguinus（参照なし型）。数値と出典は docs/model/batches/74.md。
 * 全長1、+X が頭、y = 0 が水の底。うなぎのように細長い体をゆるく曲げ、細い小さなあしで底に立つ姿勢。
 * ウーパールーパーとの違い：胴の太さが全長の .05 で一様、平たいへら形の口先、体の外から見えない目、前3本・後ろ2本の指、短い尾、背のひれ膜は尾だけ。
 */
const VENT = -0.25;
const KEYS = [
  [-0.5, trunk(3, 3, 1)], [-0.485, trunk(13, 11, 1.8, 1.2, 1.2)], [-0.45, trunk(21.5, 18.5, 3.4, 1.25, 1.3)], [-0.39, trunk(26, 23, 6.5, 1.2, 1.3)], [-0.32, trunk(26, 24, 12, 1.05, 1.15)], [VENT, trunk(24, 23.5, 19.5)], [-0.17, trunk(24, 23, 22.5)],
  [0, trunk(24.5, 23.5, 23.5, 0.95)], [0.18, trunk(24.5, 23.5, 23.5, 0.95)], [0.31, trunk(23, 22, 22)], [0.36, trunk(20.5, 19.5, 20)], [0.383, trunk(20, 18.5, 21.5, 0.95, 0.95)],
  [0.398, skull(19.5, [17, 13], [25, 1], [25.5, -4], [22, -12], -17)], [0.418, skull(18.5, [17, 12.5], [25.5, 1], [26, -4], [22, -11], -15.5)], [0.44, skull(15.5, [15.5, 10], [22.5, 0], [23, -4], [19.5, -9.5], -13)],
  [0.462, skull(11.5, [13.5, 7], [19, -0.5], [19.5, -4], [16.5, -8.2], -10.8)], [0.482, skull(9.8, [13.6, 5.8], [18.6, -1], [19, -3.8], [16, -7.6], -9.8)], [0.494, skull(8, [12.4, 4.2], [16.8, -1.2], [17.2, -3.6], [14.4, -6.8], -8.6)], [0.5, skull(4.4, [9, 1.8], [12.2, -1.6], [12.4, -3.4], [10.2, -5.4], -6.6)],
];
const HEIGHT = [[-0.5, 0.0125], [-0.45, 0.019], [-0.39, 0.0235], [-0.3, 0.0245], [-0.1, 0.0235], [0.2, 0.0238], [0.33, 0.0255], [0.4, 0.03], [0.5, 0.0285]];
const yaw = (s) => 31 * Math.sin((0.4 - s) * Math.PI * 2 * 1.12) * smooth(0.42, 0.3, s) * (1 - 0.3 * smooth(-0.3, -0.5, s));
const GROOVES = 26; // 肋条：前あしの後ろから後ろあしまで
const [G0, G1] = [0.318, -0.236];
const PITCH = (G0 - G1) / GROOVES;
const RINGS = [-0.5, -0.485, -0.465, -0.44, -0.41, -0.38, -0.35, -0.32, -0.29, -0.262, ...Array.from({ length: GROOVES * 2 + 1 }, (_, i) => G1 + (i * PITCH) / 2), 0.34, 0.362, 0.383, 0.398, 0.415, 0.43, 0.446, 0.462, 0.475, 0.486, 0.494, 0.5];

export function horaimori(c) {
  const skin = mix(c.colors.body, 0xf6dcd2, 0.55);
  const pale = mix(c.colors.belly, 0xfaeee8, 0.5);
  const rose = mix(c.colors.body, 0xe8a8a0, 0.6);
  const red = mix(c.colors.fin, 0xd02c38, 0.5);
  const sk = spined({ from: -0.5, to: 0.5, height: HEIGHT, yaw, keys: KEYS });
  const { on } = sk;
  /** 肋条：区切りごとに胴を浅くくびれさせる（腹の正中では消える） */
  const S = (s, deg, side = 1) => {
    const p = sk.S(s, deg, side);
    if (s > G0 + 0.001 || s < G1 - 0.001) return p;
    const k = 0.5 + 0.5 * Math.cos(((s - G1) / PITCH) * Math.PI * 2);
    const mid = sk.S(s, 0, 1).add(sk.S(s, 180, 1)).multiplyScalar(0.5);
    return p.lerp(mid, 0.075 * k * Math.sin((Math.min(180, Math.max(0, deg)) * Math.PI) / 180));
  };
  const parts = [zoned(S, RINGS, [
    { n: 4, to: () => 92, hex: (s, d, h) => (s < VENT - 0.02 && d < 34 ? mix(pale, skin, 0.35 * h) : mix(skin, h > 0.5 ? pale : rose, Math.abs(h - 0.5) * 0.5)) },
    { n: 3, to: () => 180, hex: (s, d, h) => (s < VENT - 0.02 && d > 146 ? mix(pale, rose, 0.2 * h) : mix(0xf2dcd8, 0xe6c6c4, 0.6 * h)) },
  ])];

  for (const q of [1, -1]) {
    parts.push(...gills(q, on, { red, rose, skin }));
    parts.push(oval(sk.S, { u: 0.449, deg: 55, ru: 0.0032, rd: 8, side: q, n: 8, hex: mix(skin, 0x8a7078, 0.42), lift: 0.0006 })); // 皮ふの下の目の跡
    const n = on(0.4925, 72, q, 0.0001);
    parts.push(eyeRings(n.p, n.n, [[0.0013, 0, rose], [0.0008, 0.0002, 0x8a4a48]], { k: 6 }));
    // あし：細く小さい。前3本・後ろ2本の指
    const place = (s) => { const f = sk.frame(s); return (fwd, y, out) => f.o.clone().setY(y).addScaledVector(f.t.clone().setY(0).normalize(), fwd).addScaledVector(f.b, q * out).toArray(); };
    const hex = (t, i, j) => mix(skin, rose, 0.2 + 0.25 * hash3(j, i, 2));
    const turn = (s) => { const { t } = sk.frame(s); return (Math.atan2(t.z, t.x) * 180 * q) / Math.PI; }; // 体の向きに合わせて指も回す
    const digit = { r: 0.0029, hex: mix(skin, rose, 0.35), knuckle: 1.3 };
    const leg = (s, pts, radii, list) => {
      const P = pts.map((p) => place(s)(...p));
      const foot = P[P.length - 1];
      parts.push(...legOf([limbTube(P, radii, hex, { steps: 10, seg: 6 }), ...toes(foot, q, list.map(([d, l]) => [d + turn(s), l]), digit)], P[0], foot));
    };
    leg(0.338, [[0, 0.024, 0.008], [-0.002, 0.024, 0.026], [-0.008, 0.021, 0.045], [0.008, 0.01, 0.054], [0.018, 0.0045, 0.057]], [0.006, 0.0085, 0.006, 0.0052, [0.0035, 0.0052]], [[-26, 0.017], [6, 0.021], [38, 0.017]]);
    leg(-0.238, [[0, 0.023, 0.006], [0.003, 0.023, 0.023], [0.013, 0.02, 0.041], [-0.002, 0.0095, 0.05], [0.004, 0.0045, 0.055]], [0.006, 0.0085, 0.0058, 0.005, [0.0035, 0.005]], [[8, 0.019], [42, 0.018]]);
  }
  parts.push(sk.mouth([[0.5, 101], [0.4965, 101], [0.488, 101], [0.475, 101], [0.46, 101], [0.448, 99]], 0.0011, mix(rose, 0xa85a58, 0.55), 0.0005));
  fitLength(centerZ(parts));
  return done(parts);
}

/** 外えら：頭の後ろから左右3本ずつ。赤い軸に、枝分かれした短い房を羽のように並べる */
function gills(q, on, { red, rose, skin }) {
  const parts = [];
  const tufts = [];
  [[0.386, 46, [-0.62, 0.62, 0.5], 0.05], [0.3835, 72, [-0.66, 0.26, 0.72], 0.054], [0.381, 98, [-0.68, -0.05, 0.74], 0.046]].forEach(([s, deg, dir, len], g) => {
    const root = on(s, deg, q, -0.0065).p;
    const d = V(dir[0], dir[1], q * dir[2]).normalize();
    const bend = V(-0.2, 0.12, 0);
    const at = (k) => root.clone().addScaledVector(d, len * k).addScaledVector(bend, len * k * k * 0.5);
    const P = [-0.06, 0.12, 0.36, 0.62, 0.85, 1].map(at);
    parts.push(tubeOn(P, [0.0008, 0.0026, 0.0042, 0.0033, 0.0021, 0.0009], (j) => (j ? mix(rose, red, 0.16 * j) : mix(skin, rose, 0.4)), 6));
    const side = d.clone().cross(V(0, 1, 0)).normalize();
    const up = side.clone().cross(d).normalize();
    for (let i = 0; i < 9; i++) {
      const k = 0.26 + i * 0.086;
      const p = at(k);
      for (const [m, a] of [[up, 1], [up, -1], [side, 1], [side, -1]]) {
        const w = hash3(i, a, g + (m === up ? 0 : 5));
        const out = m.clone().multiplyScalar(a).addScaledVector(d, 0.75 + 0.3 * w);
        tufts.push({ p, n: d.clone().cross(m).normalize(), dir: out, len: (0.0165 - 0.0062 * Math.abs(k - 0.5) * 2) * (0.8 + 0.4 * w), w: 0.0022, flat: 0.6, hex: mix(red, 0xf0606a, 0.55 * w) });
      }
    }
  });
  parts.push(thorns(tufts));
  return parts;
}
