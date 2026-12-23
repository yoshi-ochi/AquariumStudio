import { mix, smooth } from './creatureKit.js';
import { hash3 } from './creatureHerpKit.js';
import { Faces, V } from './creatureZone.js';
import { FIN } from './finTag.js';
import { assemble, eyeball, spike } from './creatureReliefKit.js';
import { flesh, skinLine } from './creatureFlesh.js';
import { PAINTED_MASSES } from './creatureFrogfishBody.js';
import { X, hide, limb, rayFin } from './creatureFrogfishKit.js';

/**
 * イロカエルアンコウ（Antennarius pictus）。画像登録型（2026-12-23、登録画像は橙色の個体）。カエルアンコウと同じ、かたまりの肉付けで作る。
 * 横の輪郭・棘・ひれの位置は main.jpg の実測（体の軸が水平になるよう 5° 回した値）。左右の幅は ref-top・ref-front の比からの推定。
 * カエルアンコウとの違い：
 * - 背が高く、胴が後ろまで太い。尾柄も太く、口は小さい。
 * - 第2棘は前へ傾いた、膜の無い太い指。第3棘は先の丸い、大きな親指形。
 * - 背びれは2つの山になり、後ろは尾びれの付け根へかぶさる。尾びれは大きな扇（高さは全長の約 0.38）。
 * - 橙色の地に、濃い丸い斑が散る。ひれには黄土色のまだら。尾びれに、淡い縁の眼状斑3つ（Pietsch & Grobecker 1987、Gemini の調べ）。
 * - 皮膚の突起は、低く目立たないこぶ（Fishes of Australia、Gemini の調べ）。竿は第2棘のほぼ2倍とされるが、収まりのため短くした。
 */
const SL = 0.765;
const F = flesh(PAINTED_MASSES);
const topY = (s) => F.hit(V(X(Math.min(s, 0.76)), 0.02, 0), V(0, 1, 0), 0.4).y;
const botY = (s) => F.hit(V(X(Math.min(s, 0.76)), 0.01, 0), V(0, -1, 0), 0.4).y;
const flank = (side) => (s, y, lift = 0) => F.side(X(s), y, side, lift);

const [FLAME, EMBER, SPOT, OCHRE] = [0xf4560f, 0xd23c08, 0xa82a06, 0xd98a1e];
const skin = (p) => mix(mix(FLAME, EMBER, 0.75 * smooth(0, -0.2, p.y)), hash3(p.x, p.y, p.z) > 0.5 ? 0xff7a2a : 0xc83606, 0.32 * hash3(p.y, p.z, p.x));
const meat = (seed) => (j, i) => mix(FLAME, hash3(j, i, seed) > 0.5 ? 0xff7a2a : EMBER, 0.5 * hash3(i, j, seed));
const SKIN = {
  mouth: { y: 0.05, drop: 0.034, w: 0.064 }, lips: [[0, -0.016, -0.014], [0.004, -0.001, 0.003], [0.01, 0.006, 0.01], [0.019, 0.001, 0.005], [0.031, 0, 0]],
  center: [0.2, 0.03], fan: [0.13, 0.27, 0.41, 0.56, 0.7, 0.85, 1], trunk: [0.225, 0.28, 0.335, 0.39, 0.445, 0.5, 0.555, 0.61, 0.665, 0.715, SL], axis: 0.012, skin,
  gape: () => 0x4a1206,
  lip: (j, i, side) => (j === 1 ? 0xe0501c : mix(0xff7d34, FLAME, 0.4 + 0.4 * hash3(i, j, side))),
};
/** 濃い丸い斑：皮に沿う円。中ほどが暗く、縁は地の色へ近づく */
function spot(f, surf, [s, y, r], seed) {
  const at = (a, k) => surf(s + Math.cos(a) * r * k, y + Math.sin(a) * r * k, 0.0028).p;
  const { p: c, n } = surf(s, y, 0.0028);
  for (let i = 0; i < 7; i++) {
    const [a, b] = [i, i + 1].map((k) => ((k + seed * 0.37) / 7) * Math.PI * 2);
    f.tri(c, at(a, 0.94), at(b, 0.94), mix(SPOT, EMBER, 0.42 + 0.35 * hash3(i, seed, 2)), n);
  }
}
const SPOTS = [[0.2, 0.09, 0.017], [0.335, 0.058, 0.021], [0.135, 0.016, 0.011], [0.25, 0.012, 0.014], [0.44, 0.1, 0.018], [0.42, 0.01, 0.016], [0.5, 0.04, 0.019], [0.3, 0.15, 0.016], [0.39, 0.17, 0.014], [0.51, 0.13, 0.015], [0.54, -0.05, 0.017], [0.6, 0.05, 0.015], [0.64, -0.03, 0.014], [0.16, -0.07, 0.013], [0.24, -0.1, 0.014], [0.47, -0.1, 0.014], [0.7, 0.03, 0.012]];

const toe = (seed) => (i, k) => (hash3(i >> 1, k, seed) > 0.8 ? SPOT : mix(FLAME, k === 2 ? 0xff8a34 : EMBER, (i % 2 ? 0.6 : 0.15) + 0.2 * hash3(i, k, seed)));
/** 胸びれ：付け根から手先まで太い、うちわ形の腕 */
const ARM = [[X(0.35), -0.045, 0.1], [X(0.42), -0.085, 0.154], [X(0.442), -0.13, 0.188], [X(0.41), -0.16, 0.214], [X(0.366), -0.18, 0.232]];
const ARM_R = [[0.1, 0.05], [0.08, 0.05], [0.07, 0.045], [0.052, 0.037], [0.034, 0.024]];
const PALM = [[X(0.302), -0.176, 0.2], [X(0.312), -0.188, 0.234], [X(0.36), -0.192, 0.256], [X(0.42), -0.18, 0.24]];
const TOES = [[X(0.165), -0.21, 0.194], [X(0.172), -0.215, 0.284], [X(0.26), -0.216, 0.356], [X(0.38), -0.215, 0.368], [X(0.47), -0.207, 0.316]];
const LEG = [[X(0.225), -0.152, 0.072], [X(0.192), -0.182, 0.114], [X(0.166), -0.198, 0.134]];
const SOLE = [[X(0.142), -0.198, 0.118], [X(0.148), -0.202, 0.143], [X(0.186), -0.198, 0.15]];
const LEG_TIP = [[X(0.068), -0.211, 0.11], [X(0.074), -0.215, 0.174], [X(0.138), -0.215, 0.208], [X(0.204), -0.211, 0.186]];

export function paintedFrogfish() {
  const f = new Faces();
  hide(f, F, SKIN);
  const parts = [];
  const fins = [];
  for (const side of [1, -1]) {
    const m = (pts) => pts.map(([x, y, z]) => [x, y, z * side]);
    SPOTS.forEach((q, i) => spot(f, flank(side), [q[0] + (hash3(i, side, 1) - 0.5) * 0.012, q[1], q[2]], i));
    parts.push(...eyeball({ p: flank(side)(0.098, 0.105, 0.001).p, n: V(0.4, 0.22, side).normalize() }, 0.0135, { rim: 0xc83c0c, iris: [0xd8783a, 0x6a2a12], open: 0.56, bulge: 1.1, m: 9 }));
    // 目のまわりの、放射状の短い濃い筋
    for (const a of [0.3, 1.25, 2.2, 3.3, 4.3, 5.4]) skinLine(f, flank(side), [[0.098 + Math.cos(a) * 0.023, 0.105 + Math.sin(a) * 0.023], [0.098 + Math.cos(a) * 0.04, 0.105 + Math.sin(a) * 0.04]], [0.006, 0.002], () => SPOT);
    skinLine(f, flank(side), [[0.47, -0.12], [0.476, -0.13], [0.482, -0.14]], [0.004, 0.011, 0.004], () => 0x5a1604); // えら穴
    parts.push(limb(m(ARM), ARM_R, 8, (j, i) => (j > 1 && hash3(j, i, side + 5) > 0.86 ? SPOT : meat(side + 5)(j, i)), 8));
    fins.push([rayFin(m(PALM), m(TOES), 10, toe(side), { notch: 0.86, fold: 0.004, arch: 0.012 }), FIN.PAIRED, m(PALM)]);
    parts.push(limb(m(LEG), [[0.042, 0.03], [0.03, 0.023], [0.026, 0.013]], 4, meat(side + 9), 6));
    fins.push([rayFin(m(SOLE), m(LEG_TIP), 5, toe(side + 3), { notch: 0.84, fold: 0.002, arch: 0.006 }), FIN.PELVIC, m(SOLE)]);
    // 顔とあご袋の、細かないぼ
    for (let i = 0; i < 14; i++) {
      const { p, n } = flank(side)(0.03 + 0.17 * hash3(i, 4.1, side), -0.13 + 0.2 * hash3(i, 7.7, side), -0.002);
      spike(f, p, p.clone().addScaledVector(n, 0.0045), 0.0095, (k) => mix(0xff6a20, EMBER, k * 0.16), 5);
    }
  }

  // 第1棘（竿）：第2棘の前から立ち上がる細い棘。先に小さな擬餌
  const root = [X(0.038), topY(0.038) - 0.008, 0];
  const tip = V(root[0] + 0.082, root[1] + 0.1, 0);
  parts.push(limb([root, [root[0] + 0.024, root[1] + 0.036, 0], [root[0] + 0.052, root[1] + 0.072, 0], tip.toArray()], [0.006, 0.0042, 0.0034, 0.003], 7, (j) => (j % 2 ? SPOT : 0xff8a44), 5));
  for (const [x, y, z] of [[0.03, 0.004, 0.006], [0.018, -0.022, -0.006], [0.014, 0.022, 0]]) {
    parts.push(limb([tip.toArray(), [tip.x + x * 0.5, tip.y + y * 0.5, tip.z + z], [tip.x + x, tip.y + y, tip.z + z * 0.4]], [0.0032, 0.0052, 0.0014], 4, (j) => mix(0xffc9a0, 0xe87a44, j * 0.25), 4));
  }
  // 第2棘：前へ傾いた太い指
  parts.push(limb([[X(0.104), 0.15, 0], [X(0.088), 0.2, 0], [X(0.063), 0.248, 0], [X(0.041), 0.288, 0], [X(0.027), 0.318, 0], [X(0.02), 0.332, 0]], [[0.068, 0.04], [0.054, 0.034], [0.044, 0.03], [0.038, 0.027], [0.029, 0.022], [0.011, 0.009]], 9, meat(3), 9));
  // 第3棘：先の丸い、大きな親指形
  parts.push(limb([[X(0.272), 0.17, 0], [X(0.272), 0.245, 0], [X(0.277), 0.305, 0], [X(0.282), 0.35, 0], [X(0.286), 0.378, 0], [X(0.287), 0.39, 0]], [[0.11, 0.054], [0.08, 0.046], [0.068, 0.041], [0.06, 0.036], [0.042, 0.027], [0.016, 0.012]], 10, (j, i) => (j > 3 && hash3(j, i, 8) > 0.93 ? SPOT : meat(4)(j, i)), 10));
  parts.unshift(f.build(true));

  const on = (at, pts) => pts.map(([s, h]) => [X(s), at(s) + h, 0]);
  const abs = (pts) => pts.map(([s, y]) => [X(s), y, 0]);
  /** ひれ：橙と黄土色のまだら。blots は濃い斑の [条の番号, 段] */
  const web = (seed, blots, ring = null) => (i, k) => (blots.some(([a, b, c]) => i >= a && i <= b && k === c) ? mix(SPOT, EMBER, 0.4 * hash3(i, k, seed)) : ring && k && blots.some(([a, b]) => i === a - 1 || i === b + 1) ? mix(0xf6b83c, OCHRE, 0.6 * hash3(i, k, seed)) : mix(hash3((i + k * 3) >> 2, k, seed) > 0.5 && k > 0 ? OCHRE : FLAME, EMBER, (i % 2 ? 0.45 : 0.1) + 0.2 * hash3(i, k, seed + 1)));
  const o = { notch: 0.94, fold: 0.004, levels: [0, 0.32, 0.58, 0.82] };
  const d = on(topY, [[0.405, -0.012], [0.48, -0.012], [0.56, -0.012], [0.64, -0.01], [0.705, -0.008]]);
  fins.push([rayFin(d, abs([[0.396, 0.27], [0.414, 0.336], [0.465, 0.364], [0.53, 0.366], [0.572, 0.328], [0.612, 0.288], [0.665, 0.306], [0.702, 0.272], [0.716, 0.205], [0.752, 0.14], [0.802, 0.096]]), 13, web(1, [[7, 9, 2], [15, 17, 2]]), o), FIN.DORSAL, d]);
  const a = on(botY, [[0.565, 0.012], [0.64, 0.012], [0.715, 0.008]]);
  fins.push([rayFin(a, abs([[0.585, -0.2], [0.635, -0.214], [0.7, -0.216], [0.77, -0.192], [0.818, -0.15]]), 7, web(2, [[5, 6, 1]]), { ...o, levels: [0, 0.36, 0.7] }), FIN.ANAL, a]);
  const cb = [[X(SL - 0.008), topY(0.755) - 0.004, 0], [X(SL - 0.002), 0, 0], [X(SL - 0.008), botY(0.755) + 0.004, 0]];
  fins.push([rayFin(cb, abs([[0.8, 0.19], [0.875, 0.178], [0.945, 0.12], [0.986, 0.05], [1, -0.02], [0.986, -0.085], [0.94, -0.145], [0.865, -0.185], [0.79, -0.188]]), 11, web(3, [[3, 4, 1], [3, 4, 2], [9, 10, 1], [9, 10, 2], [15, 16, 1], [15, 16, 2]], OCHRE), o), FIN.CAUDAL, cb]);
  return { parts: assemble(parts, fins), mode: 0 };
}
