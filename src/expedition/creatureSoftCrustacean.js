import * as THREE from 'three';
import { at, rod, mix, lump, loft, oval, spine, onSpine, body, patch, plate, basis } from './creatureKit.js';

/**
 * 形の変わった甲殻類（c.kind で選ぶ。体形は lobster）。全長1に正規化、+X が頭、y=0 が接地面。
 *   mantis    モンハナシャコ：短い頭胸甲と節の並ぶ長い腹、うちわ形の触角鱗片、折りたたんだ捕脚、広い尾扇
 *   harlequin フリソデエビ：背の丸い体、板のように平たい大きなはさみ、葉の形の第1触角、帯のある長い脚
 */

/** 参考画像（上から）の比率：全長に対して頭胸甲 0.2、胸節 0.09、腹節 0.33、尾節 0.13。幅は腹の後ろで最大 0.21 */
function mantis(c, { solid }) {
  const { body: green, belly, fin: red } = c.colors;
  const teal = 0x2a9a8a;
  const cream = 0xe8e0c4;
  const N = 10;
  const CY = 0.1;
  // [前の x, 後ろの x, 前の半幅, 後ろの半幅, 前の背の高さ, 後ろの背の高さ, 種類]
  const SEGS = [
    [0.34, 0.31, 0.03, 0.058, 0.02, 0.042, 'head'],
    [0.31, 0.11, 0.06, 0.085, 0.045, 0.06, 'cara'],
    [0.11, 0.08, 0.086, 0.088, 0.06, 0.06, 'seg'], [0.08, 0.05, 0.088, 0.09, 0.06, 0.06, 'seg'], [0.05, 0.02, 0.09, 0.094, 0.06, 0.062, 'seg'],
    [0.02, -0.035, 0.095, 0.098, 0.062, 0.063, 'seg'], [-0.035, -0.09, 0.098, 0.101, 0.063, 0.063, 'seg'], [-0.09, -0.145, 0.101, 0.104, 0.063, 0.062, 'seg'],
    [-0.145, -0.2, 0.104, 0.105, 0.062, 0.06, 'seg'], [-0.2, -0.255, 0.105, 0.103, 0.06, 0.056, 'seg'], [-0.255, -0.3, 0.1, 0.092, 0.054, 0.046, 'seg'],
    [-0.3, -0.37, 0.09, 0.08, 0.044, 0.03, 'telson'], [-0.37, -0.43, 0.078, 0.034, 0.028, 0.012, 'telson'],
  ];
  const rings = [];
  const kinds = [];
  for (const [x0, x1, w0, w1, t0, t1, kind] of SEGS) {
    rings.push(oval(x0, CY, t0 * 1.22, 0.048, w0, N), oval(x1 + 0.008, CY, t1 * 1.2, 0.048, w1 * 0.99, N));
    kinds.push(kind, `${kind}-edge`);
  }
  const L = SEGS.at(-1);
  rings.push(oval(L[1], CY, L[5] * 1.2, 0.01, L[3], N));
  const parts = [loft(rings, (j, i) => {
    const kind = kinds[j] ?? 'telson';
    const top = i === 0 || i === N - 1;
    const upper = i === 1 || i === N - 2;
    const flank = i === 2 || i === N - 3;
    const bellyFace = i === 4 || i === 5;
    if (kind.startsWith('telson')) return bellyFace ? belly : top ? mix(green, teal, 0.5) : kind.endsWith('edge') ? red : teal;
    if (bellyFace) return kind.startsWith('seg') ? mix(red, 0x5a0c0c, 0.35) : belly;
    if (kind.startsWith('cara') || kind.startsWith('head')) return flank ? cream : top || upper ? (kind.endsWith('edge') ? red : green) : cream; // 頭胸甲の脇はヒョウ柄の地色
    if (kind.endsWith('edge')) return top || upper || flank ? red : mix(green, teal, 0.5); // 節の後ろのふちは赤い
    return top ? green : upper ? mix(green, 0x1a5a3a, 0.25) : mix(green, teal, 0.55);
  })];
  for (const s of [-1, 1]) {
    // 頭胸甲の脇のヒョウ柄
    for (const [x, y] of [[0.27, 0.09], [0.23, 0.105], [0.19, 0.085], [0.15, 0.1]]) parts.push(patch(solid, new THREE.Vector3(x, y, s * (0.062 + (0.31 - x) * 0.115)), new THREE.Vector3(0.1, 0.25, s), 0.011, 0.011, 0x4a2a1a, 6));
    // 目（柄の先。紫がかった楕円に暗い帯）
    parts.push(rod(solid, 0.009, 0.007, [0.33, 0.125, s * 0.02], [0.365, 0.19, s * 0.035], teal, 5));
    parts.push(solid(new THREE.SphereGeometry(1, 7, 5).scale(0.03, 0.022, 0.022), 0xb98aa8, at(0.372, 0.2, s * 0.037, 0, 0, 0.5)));
    parts.push(lump(solid, 0.009, 0x0c1014, at(0.39, 0.205, s * 0.05)));
    // 第1触角（青緑。先が分かれる）と細い第2触角
    parts.push(rod(solid, 0.007, 0.005, [0.34, 0.115, s * 0.03], [0.44, 0.2, s * 0.07], teal, 5));
    parts.push(rod(solid, 0.004, 0.002, [0.44, 0.2, s * 0.07], [0.54, 0.28, s * 0.09], 0x3ab0a8, 4), rod(solid, 0.004, 0.002, [0.44, 0.2, s * 0.07], [0.53, 0.22, s * 0.14], 0x3ab0a8, 4));
    parts.push(rod(solid, 0.004, 0.0015, [0.3, 0.08, s * 0.07], [0.4, 0.01, s * 0.2], red, 4));
    // 触角鱗片：うちわ形の板。橙色で、ふちが赤く先が黒い
    parts.push(plate(solid, 0.068, 0.04, 0.006, red, basis([0.3, 0.115, s * 0.115], [0.25, 0.75, s * 0.6], [1, 0.25, s * 0.5])));
    parts.push(plate(solid, 0.056, 0.031, 0.008, 0xe8962a, basis([0.297, 0.117, s * 0.116], [0.25, 0.75, s * 0.6], [1, 0.25, s * 0.5])));
    parts.push(plate(solid, 0.016, 0.02, 0.009, 0x1a1418, basis([0.345, 0.128, s * 0.14], [0.25, 0.75, s * 0.6], [1, 0.25, s * 0.5])));
    // 捕脚：折りたたんだ緑の長節（赤いふち）と、その下の橙赤色のこぶ（貝を割る槌）
    parts.push(plate(solid, 0.075, 0.04, 0.02, red, basis([0.22, 0.075, s * 0.082], [0, 0.2, s], [0.6, -0.8, 0])));
    parts.push(plate(solid, 0.064, 0.031, 0.024, mix(green, 0x9ac83a, 0.35), basis([0.22, 0.075, s * 0.084], [0, 0.2, s], [0.6, -0.8, 0])));
    parts.push(solid(new THREE.SphereGeometry(0.03, 7, 5).scale(1.2, 0.9, 0.85), 0xe85a1a, at(0.262, 0.03, s * 0.07)));
    // 顎脚（頭の下の白い小さな脚）
    parts.push(lump(solid, 0.022, cream, at(0.3, 0.045, s * 0.03)), lump(solid, 0.018, mix(cream, teal, 0.4), at(0.325, 0.07, s * 0.025)));
    // 歩脚3対と、腹の下の赤い腹肢
    for (let k = 0; k < 3; k++) {
      const x = 0.1 - k * 0.035;
      parts.push(rod(solid, 0.008, 0.006, [x, 0.065, s * 0.06], [x + 0.01, 0.035, s * 0.115], red, 5), rod(solid, 0.006, 0.003, [x + 0.01, 0.035, s * 0.115], [x + 0.03, 0, s * 0.13], red, 5));
    }
    for (let k = 0; k < 5; k++) parts.push(plate(solid, 0.024, 0.03, 0.01, mix(red, 0x5a0c0c, 0.3), basis([-0.008 - k * 0.055, 0.035, s * 0.06], [1, 0, 0], [0, -1, s * 0.3]), 6));
    // 尾肢：青緑の2枚のうちわ。ふちに赤い毛、内側に濃い青の斑
    parts.push(plate(solid, 0.075, 0.036, 0.005, red, basis([-0.37, 0.075, s * 0.115], [0, 1, s * 0.15], [-1, 0, s * 0.45])));
    parts.push(plate(solid, 0.064, 0.028, 0.008, teal, basis([-0.366, 0.076, s * 0.113], [0, 1, s * 0.15], [-1, 0, s * 0.45])));
    parts.push(plate(solid, 0.022, 0.014, 0.01, 0x1a2a8a, basis([-0.39, 0.078, s * 0.125], [0, 1, s * 0.15], [-1, 0, s * 0.45]), 6));
    parts.push(plate(solid, 0.05, 0.022, 0.006, mix(teal, 0x3a6ad8, 0.4), basis([-0.385, 0.068, s * 0.07], [0, 1, 0], [-1, 0, s * 0.2]), 7));
  }
  return parts;
}

/**
 * 参考画像の比率：体（額角から尾の先まで）に対して、はさみの板の長さ 0.5、第1触角の葉の高さ 0.3。
 * 体は背が丸く、腹部は後ろで下へ曲がる。脚は細く長く、白と紫の帯
 */
function harlequin(c, { solid }) {
  const { body: cream, belly, fin: band } = c.colors;
  const spot = c.mark ?? 0xb47a62;
  const rim = mix(spot, 0x5a4a6a, 0.55);
  const parts = [];
  // 体：尾の先（下向き）→ 腹部の山 → 頭胸甲 → 額角
  const sp = spine([[-0.34, 0.1, 0], [-0.32, 0.2, 0], [-0.26, 0.3, 0], [-0.16, 0.38, 0], [-0.04, 0.4, 0], [0.08, 0.385, 0], [0.19, 0.37, 0], [0.26, 0.36, 0]],
    [[0.02, 0.035], [0.042, 0.05], [0.058, 0.06], [0.072, 0.07], [0.085, 0.078], [0.098, 0.085], [0.07, 0.065], [0.02, 0.02]], 15);
  parts.push(body(sp, (j, i) => (i >= 3 && i <= 4 ? belly : j % 4 === 3 && j < 9 ? mix(cream, spot, 0.12) : cream), 8));
  // 大きな斑（暗いふちのある丸）。[背骨の位置, まわりの角度（0 が背）, 大きさ]
  const SPOTS = [[11, 1.45, 0.05], [11, -1.45, 0.05], [10, 0, 0.04], [12, 0.6, 0.03], [12, -0.6, 0.03], [8, 0.9, 0.04], [8, -0.9, 0.04], [7, 0, 0.035], [5, 1.3, 0.036], [5, -1.3, 0.036], [4, 0, 0.03], [2, 1.2, 0.026], [2, -1.2, 0.026]];
  for (const [k, phi, r] of SPOTS) {
    const { p, n } = onSpine(sp, k, phi, 0.002);
    parts.push(patch(solid, p, n, r * 1.25, r, rim), patch(solid, p.clone().addScaledVector(n, 0.003), n, r * 1.0, r * 0.76, spot));
  }
  // 尾扇
  for (const s of [-1, 0, 1]) parts.push(plate(solid, 0.055, 0.03, 0.006, s ? cream : mix(cream, spot, 0.6), basis([-0.35 + Math.abs(s) * 0.005, 0.055, s * 0.04], [1, 0.1, 0], [-0.15, -1, s * 0.5]), 7));
  for (const s of [-1, 1]) {
    // はさみ脚：腕の先に、板のように平たい大きなはさみ。体の前で下向きに構える
    parts.push(rod(solid, 0.022, 0.018, [0.15, 0.31, s * 0.07], [0.27, 0.33, s * 0.2], cream, 5));
    const n = [0.45, 0.15, s];
    const long = [0.55, -0.83, 0];
    const P = [0.37, 0.215, s * 0.235];
    parts.push(plate(solid, 0.17, 0.105, 0.012, cream, basis(P, n, long), 10));
    parts.push(plate(solid, 0.05, 0.03, 0.01, cream, basis([0.47, 0.075, s * 0.2], n, [0.3, -1, 0]), 6)); // はさみの指
    for (const [dx, dy, r] of [[-0.05, 0.07, 0.036], [0.03, -0.02, 0.042], [0.075, -0.11, 0.028]]) {
      for (const side of [1, -1]) {
        const q = new THREE.Vector3(P[0] + dx, P[1] + dy, P[2]).addScaledVector(new THREE.Vector3(...n).normalize(), side * 0.008);
        parts.push(patch(solid, q, new THREE.Vector3(...n), r * 1.2, r, rim), patch(solid, q.clone().addScaledVector(new THREE.Vector3(...n).normalize(), side * 0.003), new THREE.Vector3(...n), r * 0.95, r * 0.75, spot));
      }
    }
    // 第3顎脚：口の前の小さな板
    parts.push(plate(solid, 0.06, 0.04, 0.01, mix(cream, spot, 0.15), basis([0.27, 0.26, s * 0.065], [0.7, 0.2, s * 0.6], [0.4, -0.9, 0]), 7));
    // 第1触角：頭の上に立てた葉の形。細かい橙色の点
    parts.push(rod(solid, 0.012, 0.009, [0.23, 0.42, s * 0.03], [0.29, 0.52, s * 0.05], cream, 5));
    parts.push(plate(solid, 0.085, 0.05, 0.008, mix(cream, 0xe8a070, 0.45), basis([0.31, 0.62, s * 0.06], [0.5, -0.1, s], [0.15, 1, 0]), 8));
    parts.push(plate(solid, 0.05, 0.03, 0.01, cream, basis([0.33, 0.66, s * 0.065], [0.5, -0.1, s], [0.15, 1, 0]), 6));
    parts.push(rod(solid, 0.004, 0.002, [0.29, 0.52, s * 0.05], [0.42, 0.56, s * 0.1], mix(band, 0x2a2a3a, 0.4), 4));
    // 目
    parts.push(rod(solid, 0.011, 0.01, [0.24, 0.4, s * 0.04], [0.275, 0.44, s * 0.07], cream, 5), lump(solid, 0.016, 0x2a2a30, at(0.282, 0.447, s * 0.076)));
    // 歩脚3対：細く長い。白と紫の帯
    for (let k = 0; k < 3; k++) {
      const x = 0.1 - k * 0.085;
      const hip = [x, 0.31, s * 0.06];
      const knee = [x + 0.02 - k * 0.02, 0.24, s * (0.2 + k * 0.01)];
      const foot = [x + 0.04 - k * 0.05, 0, s * (0.27 + k * 0.015)];
      parts.push(rod(solid, 0.016, 0.013, hip, knee, mix(cream, spot, 0.5), 5));
      for (let q = 0; q < 4; q++) {
        const a = knee.map((v, m) => v + (foot[m] - v) * (q / 4));
        const b = knee.map((v, m) => v + (foot[m] - v) * ((q + 1) / 4));
        parts.push(rod(solid, 0.012 - q * 0.002, 0.01 - q * 0.002, a, b, q % 2 ? band : cream, 5));
      }
    }
  }
  return parts;
}

const KINDS = { mantis, harlequin };

/** c.kind がここの体形なら部品の配列を返す（creatureSoft の lobster から呼ぶ） */
export const crustaceanKind = (c, helpers) => KINDS[c.kind]?.(c, helpers) ?? null;
