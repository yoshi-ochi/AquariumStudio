import { mix, smooth } from './creatureKit.js';
import { hash3 } from './creatureHerpKit.js';
import { Faces, V } from './creatureZone.js';
import { FIN } from './finTag.js';
import { assemble, boss, eyeball } from './creatureReliefKit.js';
import { flesh, skinLine } from './creatureFlesh.js';
import { CLOWN_MASSES } from './creatureFrogfishBody.js';
import { X, hide, inPoly, limb, rayFin } from './creatureFrogfishKit.js';

/**
 * クマドリカエルアンコウ（Antennarius maculatus）。画像登録型（2026-12-23）。カエルアンコウと同じ、かたまりの肉付けで作る。
 * 横の輪郭・棘・ひれ・模様の位置は main.jpg の実測（全長1、s = 吻から、y = 高さ）。左右の幅は ref-top・ref-front の比からの推定。
 * カエルアンコウとの違い：
 * - 胴は細め。口は小さく、下あごが前へ出る。
 * - 第2棘は、後ろに膜の付いた大きな三角の帆。吻より前へ突き出す。第3棘は先が赤い、後ろへ反った高い角。
 * - 背びれは前が切り立って高く、縁が丸い。どのひれも縁が橙色。
 * - 白い地に、目から後ろへ広がり背をまたぐ赤褐色の鞍と、尾柄の鞍。
 * - 頭と体に丸いいぼ。竿は第2棘の約2倍で、擬餌は目玉模様のある小魚形（FishBase・Fishes of Australia、Gemini の調べ。竿は収まりのため約1倍にした）。
 */
const SL = 0.755;
const F = flesh(CLOWN_MASSES);
const topY = (s) => F.hit(V(X(Math.min(s, 0.75)), 0.02, 0), V(0, 1, 0), 0.4).y;
const botY = (s) => F.hit(V(X(Math.min(s, 0.75)), 0.01, 0), V(0, -1, 0), 0.4).y;
const flank = (side) => (s, y, lift = 0) => F.side(X(s), y, side, lift);

const [WHITE, SHADE, RED, WINE, ORANGE, AMBER] = [0xf5f3ef, 0xdadae2, 0xa8321f, 0x7a2219, 0xf07a14, 0xf5a02c];
const skin = (p) => mix(mix(WHITE, SHADE, 0.3 * smooth(-0.02, -0.2, p.y)), 0xe9dedb, 0.35 * hash3(p.x, p.y, p.z));
/** 鞍の赤：ちりめん状のざらつきを、面ごとの濃淡で見せる */
const red = (p) => mix(RED, hash3(p.x, p.z, p.y) > 0.72 ? 0xcf7a68 : WINE, 0.75 * hash3(p.y, p.x, p.z));
const SADDLES = [
  // 目の後ろの三角 → 第3棘の後ろを通って背びれの前へ
  [[0.1, 0.044], [0.13, 0.037], [0.17, 0.036], [0.21, 0.043], [0.25, 0.062], [0.276, 0.095], [0.288, 0.13], [0.294, 0.3], [0.41, 0.3], [0.395, 0.15], [0.375, 0.112], [0.335, 0.098], [0.302, 0.068], [0.281, 0.034], [0.285, 0], [0.268, -0.04], [0.25, -0.074], [0.225, -0.09], [0.2, -0.093], [0.17, -0.08], [0.148, -0.05], [0.128, -0.018], [0.114, 0.006], [0.1, 0.026]],
  // 背びれの後ろから尾柄
  [[0.528, 0.064], [0.55, 0.09], [0.575, 0.3], [0.9, 0.3], [0.9, -0.3], [0.705, -0.3], [0.704, -0.052], [0.698, -0.02], [0.684, 0], [0.66, 0.002], [0.64, -0.01], [0.61, -0.015], [0.575, -0.006], [0.552, 0.022]],
].map(inPoly);
const SKIN = {
  mouth: { y: 0.026, drop: 0.028, w: 0.058 }, lips: [[0, -0.016, -0.014], [0.004, -0.001, 0.004], [0.009, 0.005, 0.011], [0.017, 0.001, 0.007], [0.028, 0, 0.002]],
  center: [0.2, 0.01], fan: [0.13, 0.27, 0.41, 0.56, 0.7, 0.85, 1], trunk: [0.225, 0.28, 0.335, 0.39, 0.445, 0.5, 0.555, 0.61, 0.665, 0.715, SL], skin,
  gape: () => 0x5a2a26,
  lip: (j, i, side) => (j === 1 ? 0xe9b9ae : mix(WHITE, 0xeed6cf, 0.4 + 0.4 * hash3(i, j, side))),
  zone: { g: (p) => Math.min(...SADDLES.map((g) => g(p))), hex: red },
};

const toe = (seed) => (i, k) => (k === 2 ? mix(ORANGE, AMBER, 0.7 * hash3(i, k, seed)) : mix(WHITE, SHADE, (i % 2 ? 0.45 : 0.1) + 0.2 * hash3(i, k, seed)));
const plain = (seed) => (j, i) => mix(WHITE, SHADE, 0.45 * hash3(j, i, seed));
/** 胸びれ：短く太い腕。ひじが後ろへ角ばって出て、手は前へ広い三角に開く */
const ARM = [[X(0.335), -0.07, 0.09], [X(0.4), -0.1, 0.136], [X(0.424), -0.135, 0.17], [X(0.394), -0.162, 0.196], [X(0.354), -0.179, 0.212]];
const ARM_R = [[0.072, 0.042], [0.057, 0.042], [0.05, 0.036], [0.043, 0.031], [0.03, 0.02]];
const PALM = [[X(0.304), -0.176, 0.184], [X(0.312), -0.186, 0.215], [X(0.35), -0.19, 0.232], [X(0.39), -0.182, 0.222]];
const TOES = [[X(0.2), -0.208, 0.186], [X(0.204), -0.212, 0.262], [X(0.27), -0.213, 0.322], [X(0.36), -0.212, 0.332], [X(0.43), -0.206, 0.29]];
/** 腹びれ：のどの下から前へ長くのびる */
const LEG = [[X(0.24), -0.152, 0.06], [X(0.2), -0.178, 0.1], [X(0.165), -0.192, 0.12]];
const SOLE = [[X(0.142), -0.193, 0.106], [X(0.146), -0.198, 0.13], [X(0.18), -0.194, 0.138]];
const LEG_TIP = [[X(0.052), -0.208, 0.098], [X(0.056), -0.212, 0.16], [X(0.118), -0.212, 0.196], [X(0.186), -0.208, 0.18]];

export function clownFrogfish() {
  const f = new Faces();
  hide(f, F, SKIN);
  const parts = [];
  const fins = [];
  for (const side of [1, -1]) {
    const m = (pts) => pts.map(([x, y, z]) => [x, y, z * side]);
    parts.push(...eyeball({ p: flank(side)(0.084, 0.047, 0.001).p, n: V(0.45, 0.22, side).normalize() }, 0.0125, { rim: 0xe6dccb, iris: [0xe3c35c, 0x8d6a22], open: 0.62, bulge: 1.15, m: 9 }));
    skinLine(f, flank(side), [[0.43, -0.12], [0.436, -0.129], [0.442, -0.138]], [0.003, 0.009, 0.003], () => 0x8d8288); // えら穴
    parts.push(limb(m(ARM), ARM_R, 8, plain(side + 5), 8));
    fins.push([rayFin(m(PALM), m(TOES), 10, toe(side), { notch: 0.86, fold: 0.003, arch: 0.012, levels: [0, 0.4, 0.78] }), FIN.PAIRED, m(PALM)]);
    parts.push(limb(m(LEG), [[0.036, 0.026], [0.026, 0.02], [0.024, 0.012]], 4, plain(side + 9), 6));
    fins.push([rayFin(m(SOLE), m(LEG_TIP), 5, toe(side + 3), { notch: 0.84, fold: 0.002, arch: 0.006, levels: [0, 0.4, 0.76] }), FIN.PELVIC, m(SOLE)]);
    // いぼ：口のまわり・ほお・体の横の、丸いこぶ
    [[0.032, 0.056, 0.011], [0.016, -0.012, 0.009], [0.075, -0.075, 0.012], [0.12, -0.115, 0.014], [0.2, -0.135, 0.013], [0.13, 0.082, 0.011], [0.34, 0.03, 0.014], [0.42, 0.075, 0.013], [0.46, 0.005, 0.015], [0.38, -0.04, 0.012], [0.51, -0.07, 0.013]].forEach(([s, y, r], i) => {
      boss(f, flank(side)(s, y, -0.001), r, r * 0.55, (j, k) => mix(i < 2 ? 0xe6e8b8 : WHITE, SHADE, 0.12 + 0.12 * j + 0.2 * hash3(i, k, side)), { k: 5, neck: 0.62, rise: 0.78, seed: i });
    });
  }

  // 第1棘（竿）：第2棘の下から前へ長くのびる。擬餌は小魚の形で、目のような点がある
  const [rx, ry] = [X(0.03), topY(0.03) - 0.006];
  const tip = V(rx + 0.142, ry + 0.108, 0.004);
  parts.push(limb([[rx, ry, 0], [rx + 0.052, ry + 0.02, 0.002], [rx + 0.102, ry + 0.056, 0.004], tip.toArray()], [0.005, 0.0038, 0.0032, 0.0028], 9, (j) => (j % 2 ? 0x9a5a48 : WHITE), 5));
  const bait = [[0, 0, 0.004], [0.012, 0.002, 0.0105], [0.026, 0.001, 0.009], [0.036, -0.002, 0.004], [0.047, -0.004, 0.0095]];
  parts.push(limb(bait.map(([x, y]) => [tip.x + x, tip.y + y, tip.z]), bait.map(([, , r]) => [r, r * 0.42]), 5, (j, i) => (j === 0 && i % 3 === 1 ? 0x3a1d16 : mix(0xf3d9c4, 0xcf8f74, 0.2 * j + 0.3 * hash3(i, j, 9))), 6));
  // 第2棘：後ろの膜まで含めて、吻の前へ突き出す三角の帆。先と上の縁が橙色
  parts.push(limb([[X(0.105), 0.072, 0], [X(0.07), 0.107, 0], [X(0.032), 0.136, 0], [X(-0.004), 0.16, 0], [X(-0.03), 0.179, 0], [X(-0.044), 0.189, 0]], [[0.084, 0.042], [0.071, 0.032], [0.057, 0.023], [0.041, 0.016], [0.024, 0.012], [0.008, 0.006]], 9,
    (j, i, t) => (t > 0.86 ? mix(ORANGE, RED, 0.5 * hash3(i, j, 2)) : mix(WHITE, SHADE, 0.45 * hash3(j, i, 3))), 8));
  // 第3棘：高い角。先は赤い帽子で、後ろへ反る
  parts.push(limb([[X(0.215), 0.1, 0], [X(0.219), 0.165, 0], [X(0.231), 0.212, 0], [X(0.247), 0.247, 0], [X(0.263), 0.268, 0]], [[0.092, 0.056], [0.069, 0.043], [0.052, 0.033], [0.035, 0.024], [0.011, 0.009]], 10,
    (j, i, t) => (t > 0.42 ? mix(RED, hash3(i, j, 4) > 0.6 ? 0xd2604a : WINE, 0.6 * hash3(j, i, 5)) : mix(WHITE, SHADE, 0.45 * hash3(j, i, 6))), 9));
  parts.unshift(f.build(true));

  const on = (at, pts) => pts.map(([s, h]) => [X(s), at(s) + h, 0]);
  const abs = (pts) => pts.map(([s, y]) => [X(s), y, 0]);
  const edge = (i, seed) => mix(ORANGE, i % 2 ? AMBER : 0xe0600c, 0.5 * hash3(i, 3, seed));
  const web = (i, k, seed) => mix(WHITE, hash3(i >> 1, k, seed) > 0.68 ? 0x9aa6b8 : SHADE, i % 2 ? 0.5 : 0.2);
  const o = { notch: 0.96, fold: 0.003 };
  const d = on(topY, [[0.325, -0.012], [0.4, -0.012], [0.48, -0.012], [0.56, -0.012], [0.63, -0.008]]);
  const redOf = (i, k) => mix(RED, WINE, hash3(i, k, 7));
  fins.push([rayFin(d, abs([[0.326, 0.28], [0.346, 0.318], [0.42, 0.31], [0.52, 0.287], [0.6, 0.228], [0.652, 0.16], [0.67, 0.1]]), 13, (i, k) => (k === 3 ? edge(i, 1) : i < [8, 6, 5, 0][k] || (k === 0 && i > 17) ? redOf(i, k) : web(i, k, 1)), { ...o, levels: [0, 0.3, 0.6, 0.84] }), FIN.DORSAL, d]);
  const a = on(botY, [[0.555, 0.01], [0.63, 0.01], [0.7, 0.006]]);
  fins.push([rayFin(a, abs([[0.58, -0.196], [0.635, -0.212], [0.71, -0.204], [0.765, -0.158], [0.776, -0.108]]), 7, (i, k) => (k === 2 ? edge(i, 2) : web(i, k, 2)), { ...o, levels: [0, 0.42, 0.78] }), FIN.ANAL, a]);
  const cb = [[X(SL - 0.008), topY(0.75) - 0.004, 0], [X(SL - 0.002), 0.003, 0], [X(SL - 0.008), botY(0.75) + 0.004, 0]];
  fins.push([rayFin(cb, abs([[0.835, 0.135], [0.91, 0.128], [0.97, 0.08], [0.995, 0.005], [0.97, -0.07], [0.91, -0.12], [0.835, -0.127]]), 10, (i, k) => (k === 3 || (k && (i === 0 || i === 17)) ? edge(i, 3) : k === 0 ? redOf(i, k) : web(i, k, 3)), { ...o, levels: [0, 0.2, 0.56, 0.87] }), FIN.CAUDAL, cb]);
  return { parts: assemble(parts, fins), mode: 0 };
}
