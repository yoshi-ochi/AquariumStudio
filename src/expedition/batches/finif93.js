import { FIN } from '../finTag.js';
import { Faces, line } from '../creatureZone.js';
import { assemble, eyeball, rayedFin } from '../creatureReliefKit.js';
import { V, X, degrees, mix, mold, shingles, skin, smooth } from './kit93.js';

/** シルヒラブルス・フィニフェンマー（オス）：体高 1/3.4・頭 1/3.2（標準体長比）、標準体長 .8。前1/3がマゼンタ、うろこの中心が暗紫赤で網目になる */
const rows = [
  [0, 0, -0.0113, 0.007, 1], [0.008, 0.0122, -0.0207, 0.016, 1], [0.03, 0.0348, -0.0404, 0.029, 1], [0.07, 0.0639, -0.0649, 0.042, 1], [0.12, 0.0884, -0.0865, 0.052, 1], [0.19, 0.1081, -0.1053, 0.058, 1], [0.27, 0.1184, -0.1137, 0.059, 1], [0.37, 0.1166, -0.1128, 0.055, 1],
  [0.48, 0.1034, -0.1006, 0.046, 1], [0.58, 0.0846, -0.0818, 0.036, 1], [0.67, 0.0649, -0.062, 0.025, 1], [0.74, 0.0536, -0.0508, 0.016, 1], [0.8, 0.0545, -0.0517, 0.007, 1],
];
export function finifenmaa(c) {
  const { body, belly } = c.colors;
  const magenta = mix(body, 0xe0287a, 0.4);
  const peach = mix(belly, 0xf89a6c, 0.45);
  const violet = 0x5c1650;
  const PURPLE = 0x5a2a9a;
  const BLUE = 0x3f86dc;
  const M = mold({ rows, sh: 0.045, fine: 1.25 });
  const parts = [];
  const fins = [];
  const front = (s, deg) => smooth(0.4, 0.27, s + 0.05 * Math.sin(deg * 0.06)); // 前 1/3
  const tone = (s, deg, h) => mix(mix(mix(mix(peach, magenta, 0.5 * smooth(0.72, 0.8, s)), mix(magenta, 0xf0508c, 0.3), front(s, deg)), 0xffd8c0, smooth(120, 168, deg) * 0.5 * smooth(0.12, 0.3, s)), h > 0.5 ? 0xffc8a8 : 0xc83c6c, Math.abs(h - 0.5) * 0.22);
  parts.push(skin(M, [0, 0.006, 0.015, 0.026, 0.036, 0.045, 0.06, 0.078, 0.098, 0.12, 0.146, 0.172, 0.197, 0.22, 0.243, 0.266, 0.29, 0.315, 0.34, 0.38, 0.44, 0.5, 0.56, 0.62, 0.68, 0.74, 0.8], degrees(13), (p, { s, deg, h }) => mix(tone(s, deg, h), violet, s > 0.146 ? 0.74 * front(s, deg) ** 1.5 : 0), (s, deg) => -0.03 * ((deg - 92) / 90) ** 2 * Math.max(0, 1 - Math.abs(s - 0.146) / 0.045)));
  // うろこ：前の1/3とえらぶた・胸は中心が暗い紫赤、後ろは橙桃色
  parts.push(shingles(M, { s0: 0.155, s1: 0.785, n: 21, rows: 9, d0: 2, d1: 178, lift: 0.003, over: 1.16, fit: (s, deg) => 1 - 0.17 * front(s, deg), hex: (s, deg, h, k) => mix(tone(s, deg, h), k ? 0xff8ab0 : magenta, k ? 0.16 : 0.08) }));
  // 頭：吻から目の上を通って背びれへ続く赤い線、下あごから目の下への線、うなじの白い細線、口、えらぶた
  const L = (pts, w, hex, side, lift = 0.0022) => parts.push(line(M.S, pts.map(([s, d]) => [X(s), d]), w, { hex, side, lift, eps: 0.002 }));
  for (const s of [1, -1]) {
    const e = M.side(0.077, 0.03, s, -0.001);
    e.n.lerp(V(0.3, 0.05, s), 0.3).normalize();
    parts.push(...eyeball(e, 0.0235, { rim: mix(magenta, 0xf06a90, 0.3), ring: 1.22, iris: [0xf4d43c, 0xe0503c], pupil: 0x0a0810, open: 0.52, bulge: 0.75, m: 14 }));
    L([[0.004, 60], [0.018, 52], [0.034, 45], [0.05, 38], [0.07, 27], [0.1, 21], [0.14, 16], [0.19, 10], [0.24, 5]], [0.004, 0.006, 0.0065, 0.0065, 0.006, 0.006, 0.006, 0.005, 0.002], 0xc01838, s);
    L([[0.006, 120], [0.02, 110], [0.036, 102], [0.052, 98]], [0.003, 0.005, 0.006, 0.003], 0xc01838, s);
    for (let k = 0; k < 4; k++) L([[0.098 + k * 0.021, 30 - k * 3.5], [0.107 + k * 0.021, 39 - k * 2.5], [0.121 + k * 0.021, 45 - k]], [0.001, 0.0026, 0.001], 0xffeef2, s);
    L([[0.003, 100], [0.012, 99], [0.024, 95]], [0.003, 0.0036, 0.0012], 0x6a1030, s); // 小さな口
    L([[0.118, 68], [0.132, 86], [0.134, 106], [0.122, 126], [0.1, 144]], [0.002, 0.0052, 0.006, 0.005, 0.002], 0x8a3ab0, s); // 前えらぶたの紫の縁
    L([[0.2, 62], [0.222, 80], [0.222, 102], [0.2, 128]], [0.002, 0.005, 0.005, 0.002], violet, s, 0.0052); // えらぶたの縁
    // 胸びれ：短く、ほぼ透ける淡い橙（15条）・腹びれ（標準体長の 23%。先は尻びれの始まりまで）
    const z = M.S(X(0.245), 104, s).z;
    const base = [[X(0.236), 0.002, z], [X(0.248), -0.018, z + s * 0.001], [X(0.246), -0.036, z - s * 0.001]];
    fins.push([rayedFin(base, [[X(0.372), 0.036, s * 0.112], [X(0.394), 0.008, s * 0.118], [X(0.386), -0.024, s * 0.112], [X(0.35), -0.05, s * 0.098]], 15, (i, r) => mix(i % 2 ? 0xffd4b8 : 0xf0906c, 0xfff0e4, r * 0.35), { notch: 0.96 }), FIN.PAIRED, base]);
    const q = M.S(X(0.265), 162, s);
    const root = [[X(0.255), q.y + 0.006, q.z], [X(0.288), q.y + 0.004, q.z * 0.75]];
    fins.push([rayedFin(root, [[X(0.4), q.y - 0.072, s * 0.04], [X(0.437), q.y - 0.044, s * 0.034], [X(0.4), q.y - 0.018, s * 0.024]], 6, (i) => (i % 2 ? 0xf6a070 : PURPLE), { notch: 0.9 }), FIN.PELVIC, root]);
  }
  // 背びれ：11棘9軟条。棘のあいだの膜が棘より出て、先が細い糸になる。縁は金属の青
  const on = (F, l) => l.map(([s, h, back = 0]) => [X(s + back), F(s) + h, 0]);
  const put = (base, tips, n, kind, { edge = 0.24, ray = PURPLE, base: tint, notch = 0.96 }) => { // 1枚の膜を内と縁の2段に塗る
    const f = new Faces();
    const pick = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
    const m = n * 2 - 1;
    const cols = Array.from({ length: m }, (_, i) => { const u = i / (m - 1); const a = pick(base, u); const b = pick(tips, u).sub(a).multiplyScalar(i % 2 ? notch : 1).add(a); return [a, a.clone().lerp(b, 0.42), a.clone().lerp(b, 1 - edge), b]; });
    for (let i = 0; i < m - 1; i++) for (let r = 0; r < 3; r++) {
      const hex = r === 2 ? mix(BLUE, 0x8fd0ff, i % 2 ? 0.35 : 0) : tint(i / (m - 1), r, i % 4 === 0 ? ray : null);
      f.tri(cols[i][r], cols[i + 1][r], cols[i][r + 1], hex, V(0, 0, 1));
      f.tri(cols[i + 1][r], cols[i + 1][r + 1], cols[i][r + 1], hex, V(0, 0, 1));
    }
    fins.push([f.build(true), kind, base]);
  };
  const orange = (u, r, ray) => mix(mix(0xf4783c, 0xf0588c, 0.45 * (1 - u)), ray && u > 0.5 ? ray : 0xffc090, ray && u > 0.5 ? 0.75 : 0.14 + r * 0.14 + u * 0.2);
  const dBase = on(M.top, [[0.225, -0.005], [0.34, -0.005], [0.46, -0.005], [0.58, -0.004], [0.688, -0.004]]);
  const dTips = on(M.top, [[0.225, 0.034, 0.014], [0.34, 0.056, 0.03], [0.46, 0.074, 0.04], [0.58, 0.084, 0.056], [0.65, 0.082, 0.07], [0.688, 0.046, 0.062]]);
  put(dBase, dTips, 20, FIN.DORSAL, { tint: null, base: orange });
  const cirri = new Faces();
  for (let k = 0; k < 11; k++) { // 膜の先の糸
    const u = 0.02 + k * 0.054;
    const i = Math.min(dTips.length - 2, Math.floor(u * (dTips.length - 1)));
    const p = V(...dTips[i]).lerp(V(...dTips[i + 1]), u * (dTips.length - 1) - i);
    cirri.tri(p.clone().add(V(0.007, -0.006, 0)), p.clone().add(V(-0.006, -0.004, 0)), p.clone().add(V(-0.014, 0.018, 0)), mix(BLUE, 0x8fd0ff, 0.3), V(0, 0, 1));
  }
  fins.push([cirri.build(true), FIN.DORSAL, dBase]);
  put(on(M.bot, [[0.445, 0.005], [0.56, 0.004], [0.688, 0.004]]), on(M.bot, [[0.445, -0.022, 0.018], [0.52, -0.058, 0.04], [0.61, -0.074, 0.062], [0.66, -0.066, 0.07], [0.688, -0.04, 0.06]]), 12, FIN.ANAL, { base: orange });
  // 尾びれ：丸い。付け根の2/3はマゼンタ、先の1/3は金属の青、条は濃い紫（13条）
  put([[X(0.792), 0.057, 0], [X(0.8), 0, 0], [X(0.792), -0.054, 0]], [[X(0.915), 0.096, 0], [X(0.97), 0.066, 0], [X(0.995), 0.026, 0], [X(1), 0, 0], [X(0.995), -0.026, 0], [X(0.97), -0.064, 0], [X(0.915), -0.092, 0]], 13, FIN.CAUDAL, { edge: 0.33, base: (u, r, ray) => mix(mix(magenta, 0xf2487c, r * 0.4), ray ?? 0xffa0b8, ray ? 0.6 : 0.1) });
  return { parts: assemble(parts, fins), mode: 0 };
}
