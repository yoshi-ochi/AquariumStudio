import * as THREE from 'three';
import { at as place, body as pipe, rod, spine, wound } from '../creatureKit.js';
import { foil, line, onSurf } from '../creatureZone.js';
import { foreFlipper, whiskers } from '../creatureSoftPinniped.js';
import { finish } from '../creatureHerpKit.js';
import { eyeball } from '../creatureReliefKit.js';
import { FIN, tagFin } from '../finTag.js';
import { V, X, degrees, ell, mix, mold, skin, smooth } from './kit93.js';

/** カリフォルニアアシカ（おとなのオス）：犬のような細長い吻、丸く盛り上がる額、小さな耳、長い前びれ。いちばん太い所は s .40・直径 .18 */
const rows = [
  [0, 0.005, -0.013, 0.0115, 1], [0.005, 0.012, -0.019, 0.0172, 1], [0.018, 0.0145, -0.0235, 0.021, 1], [0.036, 0.0162, -0.0255, 0.0235, 1], [0.054, 0.0205, -0.0275, 0.0275, 1], [0.071, 0.033, -0.031, 0.0345, 1], [0.09, 0.044, -0.035, 0.041, 1], [0.112, 0.048, -0.039, 0.044, 1],
  [0.142, 0.05, -0.046, 0.0475, 1], [0.177, 0.0545, -0.057, 0.055, 1], [0.22, 0.063, -0.072, 0.069, 1], [0.28, 0.077, -0.086, 0.083, 1], [0.35, 0.085, -0.094, 0.09, 1], [0.42, 0.085, -0.093, 0.09, 1], [0.5, 0.075, -0.082, 0.081, 1], [0.58, 0.061, -0.066, 0.067, 1],
  [0.66, 0.046, -0.049, 0.052, 1], [0.73, 0.033, -0.034, 0.038, 1], [0.785, 0.022, -0.022, 0.028, 1], [0.815, 0.012, -0.012, 0.02, 1],
];
const BLK = 0x1b1716;
export function ashika(c, { solid }) {
  const { body, belly, fin } = c.colors;
  const back = mix(body, 0x2a1e16, 0.25);
  const M = mold({ rows, sh: 0.05, fine: 1.2, add: [[ell([0.405, 0.036, 0], [0.042, 0.027, 0.021]), 0.034], [ell([0.482, -0.006, 0.0125], [0.016, 0.012, 0.0125]), 0.008]] }); // 額の盛り上がり、ひげの頬
  const parts = [];
  parts.push(skin(M, [0, 0.004, 0.009, 0.016, 0.026, 0.038, 0.05, 0.058, 0.067, 0.078, 0.09, 0.104, 0.12, 0.14, 0.163, 0.19, 0.22, 0.252, 0.286, 0.322, 0.36, 0.4, 0.445, 0.49, 0.54, 0.59, 0.64, 0.69, 0.735, 0.78, 0.815], degrees(14), (p, { s, deg, h }) => {
    const base = mix(mix(back, body, deg / 120), mix(belly, body, 0.35), smooth(100, 158, deg) * 0.65);
    const crown = smooth(0.034, 0.062, p.y) * smooth(0.062, 0.09, s) * smooth(0.15, 0.1, s); // 額の淡い毛
    const mask = smooth(0.075, 0.03, s) * 0.42; // 顔の淡い黄褐色
    return mix(mix(mix(base, 0xa8875c, mask), 0xc8a878, crown * 0.42), h > 0.5 ? 0xa88a68 : 0x18110c, Math.abs(h - 0.5) * 0.24);
  }));
  // 鼻づら・口
  parts.push(solid(new THREE.IcosahedronGeometry(1, 1).scale(0.0058, 0.0062, 0.0092), 0x120f0f, place(X(0.003), 0.007, 0, 0, 0, 0, -0.3)));
  const w = [0.0022, 0.0026, 0.0026, 0.0022, 0.0008];
  for (const s of [1, -1]) {
    parts.push(line(M.S, [[X(0.004), 124], [X(0.013), 121], [X(0.028), 118], [X(0.045), 113], [X(0.062), 104]], w, { hex: BLK, side: s, eps: 0.001 }));
    const e = M.side(0.07, 0.016, s, -0.002);
    e.n.lerp(V(0.7, 0.3, s), 0.3).normalize();
    parts.push(...eyeball(e, 0.0088, { rim: mix(back, BLK, 0.5), ring: 1.4, iris: [0x2a1c14, 0x170f0b], pupil: 0x060505, open: 0.7, bulge: 1.05, m: 11 }));
    const q = M.side(0.112, 0.012, s, -0.003).p;
    parts.push(rod(solid, 0.0066, 0.0014, q.toArray(), q.clone().add(V(-0.024, -0.013, s * 0.019)).toArray(), mix(back, BLK, 0.5), 5)); // 小さな耳たぶ
    parts.push(whiskers(M.S, [[0.011, 88, 0.04], [0.012, 102, 0.044], [0.017, 82, 0.046], [0.018, 95, 0.052], [0.019, 108, 0.046], [0.025, 90, 0.044], [0.026, 103, 0.046]], 0xe4d8c0, s, 0.001));
    // 前びれ：長く幅広い翼。先は毛のない黒い皮膚
    const root = onSurf(M.S, X(0.29), 120, s).p.toArray();
    const fur = mix(body, back, 0.5);
    const [g] = wound([foreFlipper(M.S, s, {
      from: [0.29, 120], to: [0.455, -0.175, 0.272], chord: [0.88, -0.1, 0.46], hex: (j) => (j < 3 ? fur : mix(fin, BLK, 0.7)),
      secs: [[-0.12, 0.028, 0.04, 0.046, -0.014], [0.07, 0.033, 0.045, 0.032], [0.2, 0.035, 0.047, 0.024], [0.36, 0.035, 0.048, 0.019], [0.54, 0.031, 0.046, 0.014], [0.72, 0.023, 0.041, 0.0105], [0.87, 0.012, 0.032, 0.0075], [0.96, 0.002, 0.02, 0.005], [1, -0.004, 0.01, 0.003]],
    })]);
    parts.push(tagFin(g, FIN.PAIRED, [root, [root[0] + 0.028, root[1], root[2]], [root[0] - 0.036, root[1], root[2]]]));
    parts.push(...hind(s, mix(back, body, 0.4), mix(fin, BLK, 0.7)));
  }
  parts.push(pipe(spine([[X(0.79), 0.007, 0], [X(0.812), 0.006, 0], [X(0.83), 0.004, 0]], [0.009, 0.0068, 0.002], 4), () => back, 6)); // 短い尾
  finish(parts).forEach((g) => { g.userData.photo = true; });
  return { parts, mode: 0 };
}

/** 後ろあし：甲から5本の指。先に軟骨の皮ひもが伸び、外側の指がいちばん長い */
function hind(side, fur, skinHex) {
  const z = 0.025;
  const parts = [pipe(spine([[X(0.75), 0, side * z * 0.75], [X(0.8), -0.003, side * z], [X(0.838), -0.006, side * (z + 0.005)]], [[0.019, 0.021], [0.0125, 0.018], [0.0075, 0.0205]], 5), () => fur, 8)];
  parts.push(foil([[0.822, 0.8, 0.014], [0.855, 1.05, 0.011], [0.885, 1.25, 0.008], [0.908, 1.34, 0.0065]].map(([s, k, t]) => ({ a: [X(s), -0.006, side * (z + 0.006 + 0.021 * k)], b: [X(s), -0.006, side * (z + 0.006 - 0.021 * k)], t })), skinHex, [[0, 0], [0.5, 1], [1, 0], [0.5, -1]]));
  for (let i = 0; i < 5; i++) {
    const k = 1 - i / 2;
    const [zz, L, s1] = [z + 0.006 + 0.0225 * k, i === 0 ? 0.106 : i === 4 ? 0.1 : 0.082, 0.894];
    const sec = (u, h, d, t) => ({ a: [X(s1 + L * u), -0.007 - u * 0.002, side * (zz + h + 0.012 * k * d)], b: [X(s1 + L * u), -0.006 - u * 0.002, side * (zz - h + 0.012 * k * d)], t });
    parts.push(foil([sec(0, 0.0066, 0, 0.0064), sec(0.6, 0.0056, 0.7, 0.0046), sec(1, 0.0024, 1, 0.0024)], skinHex, [[0, 0], [0.5, 1], [1, 0], [0.5, -1]]));
  }
  return parts;
}
