import * as THREE from 'three';
import { at, rod, mix, lump, loft, oval, spine, onSpine, body, patch, plate, basis } from './creatureKit.js';

/**
 * 形の変わった甲殻類（c.kind で選ぶ。体形は lobster）。全長1に正規化、+X が頭、y=0 が接地面。
 *   mantis    モンハナシャコ：短い頭胸甲と節の並ぶ長い腹、うちわ形の触角鱗片、折りたたんだ捕脚、広い尾扇
 *   harlequin フリソデエビ：背の丸い体、板のように平たい大きなはさみ、葉の形の第1触角、帯のある長い脚
 */

/**
 * モンハナシャコ（口脚類）の体のつくり：
 *   頭胸甲は頭の後ろ半分と胸の前半だけを覆い、目と第1触角の節は甲の前に出る（前に小さな額板）。
 *   胸の第5〜8節は甲の後ろに露出し、腹より細い。腹は5節が上下に平たく幅広く、第6節と尾節は硬く稜がある。
 *   尾節は中央に稜、後ろのふちに3対の歯。尾肢は濃い青で、ふちに赤い毛。
 *   捕脚（第2顎脚）は頭の下に折りたたみ、長節は緑で赤いふち、指節のかかとが太い槌（橙赤色）になる。
 *   第1触角は3本に分かれ、第2触角には橙色で先の黒い触角鱗片。目は柄の先で、中央帯のある楕円。
 *   参考画像（上から）の比率：全長に対して頭胸甲 0.2、露出した胸節 0.1、腹節 0.33、尾節 0.12。幅は腹の後ろで最大 0.21
 */
function mantis(c, { solid }) {
  const { body: green, belly, fin: red } = c.colors;
  const teal = 0x2a9a8a;
  const dark = mix(green, 0x0a2a22, 0.45);
  const cream = 0xe8e0c4;
  const N = 12;
  // 体の軸の高さ：腹は低く、頭の側は持ち上がる
  const cy = (x) => 0.115 + Math.max(0, x - 0.05) * 0.28;
  // 上下に平たく、角の丸い輪。i=0 が背
  const ring = (x, w, top, bot) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    return [x, cy(x) + Math.sign(ca) * Math.pow(Math.abs(ca), 0.7) * (ca > 0 ? top : bot), Math.sign(sa) * Math.pow(Math.abs(sa), 0.55) * w];
  });
  // 節：[前の x, 後ろの x, 半幅, 背の高さ, 腹の深さ, 種類]
  const SEG = [
    ['cara', 0.3, 0.12, 0.075, 0.045, 0.04],
    ...[0, 1, 2, 3].map((k) => ['thx', 0.12 - k * 0.025, 0.095 - k * 0.025, 0.066 + k * 0.004, 0.044, 0.036]),
    ...[0, 1, 2, 3, 4].map((k) => ['abd', 0.02 - k * 0.058, -0.038 - k * 0.058, 0.09 + k * 0.004, 0.062, 0.042]),
    ['a6', -0.27, -0.305, 0.096, 0.054, 0.034],
  ].map(([kind, x0, x1, w, top, bot]) => ({ kind, x0, x1, w, top, bot }));
  SEG[0].w0 = 0.058;
  SEG[0].w = 0.075;
  const rings = [];
  const kinds = [];
  for (const g of SEG) {
    const w0 = g.w0 ?? g.w * 0.93;
    rings.push(ring(g.x0, w0, g.top * 0.88, g.bot), ring((g.x0 + g.x1) / 2, (w0 + g.w) / 2, g.top, g.bot), ring(g.x1 + 0.006, g.w, g.top * 1.03, g.bot));
    kinds.push(g.kind, g.kind, `${g.kind}-edge`);
  }
  const last = SEG.at(-1);
  rings.push(ring(last.x1, last.w * 0.92, last.top * 0.8, last.bot * 0.8));
  const parts = [loft(rings, (j, i) => {
    const kind = kinds[j] ?? 'a6-edge';
    const k = Math.min(i, N - i); // 0 背 … 6 腹
    if (k >= 5) return kind.startsWith('abd') ? mix(red, 0x5a0c0c, 0.3) : cream;
    if (kind.endsWith('edge')) return k <= 3 ? mix(red, 0xe87a3a, 0.3) : mix(green, teal, 0.5); // 節の後ろのふち
    if (kind === 'cara') return k <= 1 ? green : k === 2 ? mix(green, 0x9ac83a, 0.3) : cream; // 甲の脇はヒョウ柄の地色
    if (kind === 'thx') return k <= 2 ? dark : mix(dark, red, 0.4);
    if (kind === 'a6') return k <= 1 ? mix(green, teal, 0.5) : teal;
    return k === 0 ? green : k === 1 ? mix(green, 0x1a5a3a, 0.2) : k === 2 ? mix(green, teal, 0.45) : mix(green, teal, 0.7); // 腹の脇（側板）は青みがかる
  })];
  // 尾節：平たい半円の板。中央の稜と、後ろのふちの3対の歯
  const TY = cy(-0.36) + 0.012;
  parts.push(plate(solid, 0.065, 0.085, 0.022, mix(green, teal, 0.55), basis([-0.355, TY, 0], [0, 1, 0], [1, 0, 0]), 12));
  parts.push(solid(new THREE.BoxGeometry(0.11, 0.022, 0.016), mix(teal, 0xe8962a, 0.35), at(-0.36, TY + 0.012, 0)));
  for (const s of [-1, 1]) {
    parts.push(solid(new THREE.BoxGeometry(0.07, 0.014, 0.01), mix(teal, 0x1a2a8a, 0.4), at(-0.36, TY + 0.008, s * 0.04)));
    for (const [dz, len] of [[0.018, 0.028], [0.045, 0.024], [0.07, 0.02]]) {
      parts.push(solid(new THREE.ConeGeometry(0.008, len, 4), 0xe8962a, basis([-0.418 + dz * 0.35, TY, s * dz], [-1, 0, s * 0.25])));
    }
  }
  // 頭胸甲の脇のヒョウ柄（白いふちのある暗褐色の斑）と、額板
  for (const s of [-1, 1]) for (const [x, dy, r] of [[0.27, -0.004, 0.012], [0.23, 0.008, 0.013], [0.19, -0.01, 0.011], [0.15, 0.004, 0.012], [0.25, -0.026, 0.009]]) {
    const p = new THREE.Vector3(x, cy(x) + dy, s * (0.062 + (0.3 - x) * 0.07));
    const n = new THREE.Vector3(0.05, 0.3, s);
    parts.push(patch(solid, p, n, r * 1.3, r * 1.3, 0xf0ead8, 6), patch(solid, p.clone().addScaledVector(n.clone().normalize(), 0.002), n, r, r, 0x4a2a1a, 6));
  }
  const HX = 0.315;
  const HY = cy(HX);
  parts.push(plate(solid, 0.02, 0.018, 0.006, green, basis([HX + 0.012, HY + 0.03, 0], [0.3, 1, 0], [1, -0.3, 0]), 6));
  // 目と第1触角の節（甲の前に出る）
  parts.push(solid(new THREE.SphereGeometry(1, 7, 5).scale(0.035, 0.022, 0.03), teal, at(HX + 0.01, HY + 0.02, 0)));
  for (const s of [-1, 1]) {
    // 目：柄の先の楕円。紫がかった桃色で、中央帯（暗い横の帯）がある
    const E = [HX + 0.045, HY + 0.095, s * 0.034];
    parts.push(rod(solid, 0.01, 0.008, [HX + 0.02, HY + 0.03, s * 0.015], E, teal, 5));
    parts.push(solid(new THREE.SphereGeometry(1, 8, 6).scale(0.024, 0.032, 0.022), 0xc39ab4, at(E[0], E[1] + 0.02, E[2])));
    parts.push(solid(new THREE.CylinderGeometry(0.0245, 0.0245, 0.008, 8).scale(1, 1, 0.92), 0x3a2a3a, at(E[0], E[1] + 0.02, E[2])));
    parts.push(lump(solid, 0.006, 0x0c1014, at(E[0] + 0.022, E[1] + 0.02, E[2])));
    // 第1触角：青緑と暗い縞の長い柄の先が3本に分かれる
    const A0 = [HX + 0.03, HY + 0.03, s * 0.012];
    const A1 = [HX + 0.13, HY + 0.11, s * 0.05];
    for (let q = 0; q < 3; q++) {
      const a = A0.map((v, m) => v + (A1[m] - v) * (q / 3));
      const b = A0.map((v, m) => v + (A1[m] - v) * ((q + 1) / 3));
      parts.push(rod(solid, 0.0065, 0.0055, a, b, q % 2 ? dark : teal, 5));
    }
    for (const [dx, dy, dz] of [[0.09, 0.08, 0.02], [0.1, 0.03, 0.06], [0.07, 0.11, 0.06]]) parts.push(rod(solid, 0.0035, 0.0015, A1, [A1[0] + dx, A1[1] + dy, A1[2] + s * dz], 0x3ab0a8, 4));
    // 第2触角の鞭（赤く細い）と触角鱗片（橙色で先が黒く、ふちに赤い毛）
    parts.push(rod(solid, 0.004, 0.0015, [HX - 0.01, HY - 0.005, s * 0.05], [HX + 0.08, HY - 0.06, s * 0.2], red, 4));
    const SN = [0.2, 0.75, s * 0.65];
    const SL = [1, 0.3, s * 0.45];
    parts.push(plate(solid, 0.06, 0.036, 0.005, red, basis([HX - 0.015, HY + 0.012, s * 0.1], SN, SL)));
    parts.push(plate(solid, 0.05, 0.028, 0.008, 0xe8962a, basis([HX - 0.017, HY + 0.014, s * 0.1], SN, SL)));
    parts.push(plate(solid, 0.014, 0.018, 0.009, 0x1a1418, basis([HX + 0.025, HY + 0.026, s * 0.122], SN, SL)));
    // 捕脚：頭の下に折りたたんだ長節（緑で赤いふち）と前節、その先の指節のかかとが太い槌になる
    const MN = [0.1, 0.15, s];
    const ML = [0.75, -0.65, 0];
    const M = [HX - 0.07, HY - 0.035, s * 0.068];
    parts.push(plate(solid, 0.07, 0.034, 0.02, red, basis(M, MN, ML)));
    parts.push(plate(solid, 0.06, 0.026, 0.026, mix(green, 0x9ac83a, 0.35), basis(M, MN, ML)));
    parts.push(plate(solid, 0.05, 0.016, 0.02, mix(cream, green, 0.25), basis([M[0] - 0.012, M[1] - 0.005, s * 0.056], MN, ML)));
    parts.push(solid(new THREE.SphereGeometry(1, 7, 5).scale(0.03, 0.024, 0.021), 0xe85a1a, at(M[0] + 0.05, M[1] - 0.05, s * 0.06)));
    parts.push(rod(solid, 0.009, 0.004, [M[0] + 0.05, M[1] - 0.05, s * 0.06], [M[0] - 0.02, M[1] - 0.058, s * 0.05], 0xe8962a, 5));
    // 第3〜5顎脚（頭の下の白っぽい小さな脚）
    for (let k = 0; k < 3; k++) parts.push(rod(solid, 0.007, 0.004, [0.2 - k * 0.03, cy(0.2) - 0.03, s * 0.04], [0.23 - k * 0.03, cy(0.2) - 0.08, s * 0.05], k ? cream : mix(cream, teal, 0.4), 5));
    // 歩脚3対：露出した胸節から出る細い赤い脚
    for (let k = 0; k < 3; k++) {
      const x = 0.095 - k * 0.025;
      const knee = [x + 0.005, 0.06, s * 0.115];
      parts.push(rod(solid, 0.008, 0.006, [x, cy(x) - 0.02, s * 0.05], knee, red, 5), rod(solid, 0.006, 0.003, knee, [x + 0.025 - k * 0.02, 0, s * 0.13], red, 5));
    }
    // 腹肢5対：腹の下の赤い羽のような肢（えらがつく）
    for (let k = 0; k < 5; k++) {
      const x = -0.005 - k * 0.058;
      parts.push(plate(solid, 0.026, 0.034, 0.008, mix(red, 0x5a0c0c, 0.25), basis([x, cy(x) - 0.03, s * 0.05], [1, 0, 0], [0, -1, s * 0.45]), 6));
    }
    // 尾肢：濃い青の内肢と外肢。ふちに赤い毛、付け根に2本のとげ
    const U = [-0.335, cy(-0.335) + 0.005, s * 0.1];
    const UN = [0, 1, s * 0.15];
    const UL = [-1, 0, s * 0.5];
    parts.push(plate(solid, 0.07, 0.032, 0.005, red, basis(U, UN, UL)));
    parts.push(plate(solid, 0.06, 0.025, 0.008, 0x1a3ab0, basis([U[0] + 0.003, U[1] + 0.002, U[2]], UN, UL)));
    parts.push(plate(solid, 0.03, 0.014, 0.01, 0xe8962a, basis([U[0] - 0.04, U[1] + 0.003, U[2] + s * 0.03], UN, UL), 6));
    parts.push(plate(solid, 0.05, 0.02, 0.006, mix(teal, 0x3a6ad8, 0.5), basis([-0.35, cy(-0.35), s * 0.062], [0, 1, 0], [-1, 0, s * 0.2]), 7));
    for (const dz of [0.0, 0.025]) parts.push(solid(new THREE.ConeGeometry(0.006, 0.04, 4), 0xf0ead8, basis([-0.33, cy(-0.33) - 0.004, s * (0.07 + dz)], [-1, 0, s * 0.3])));
  }
  return parts;
}

/**
 * 参考画像の比率：体は横に平たく背が高い（高さは幅の約1.5倍）。頭胸甲は丸く盛り上がり、腹部はその後ろで
 * さらに高い山（第3節）になってから、尾扇まで急に下へ折れる。腹節の側板は大きく、脚の付け根まで垂れて斑が並ぶ。
 * はさみ（第2胸脚）は板のように平たい大きな掌部で、体の前の低い所へ突き出し、平たい面を斜め前の外へ向けて
 * 左右に「八」の字に開く（正面から見ると2枚の面が見える）。指は小さく、掌の先の下側にある。
 * 第1触角は頭の上に立つ葉の形。歩脚は細く長く、白と紫の帯
 */
function harlequin(c, { solid }) {
  const { body: cream, belly, fin: band } = c.colors;
  const spot = c.mark ?? 0xb47a62;
  const rim = mix(spot, 0x5a4a6a, 0.55);
  const parts = [];
  // 体：尾の先（下向き）→ 腹部の山 → 頭胸甲 → 額角。半径は [上下（側板を含む）, 左右]
  const sp = spine([[-0.33, 0.05, 0], [-0.33, 0.17, 0], [-0.28, 0.31, 0], [-0.19, 0.42, 0], [-0.09, 0.45, 0], [0.01, 0.42, 0], [0.11, 0.39, 0], [0.2, 0.37, 0], [0.27, 0.355, 0], [0.31, 0.35, 0]],
    [[0.022, 0.03], [0.05, 0.042], [0.085, 0.052], [0.11, 0.06], [0.115, 0.066], [0.11, 0.07], [0.118, 0.078], [0.105, 0.072], [0.06, 0.045], [0.012, 0.012]], 17);
  parts.push(body(sp, (j, i) => (i === 4 ? belly : j % 3 === 2 && j < 10 && i !== 0 ? mix(cream, spot, 0.12) : cream), 8));
  // 腹節のふち（節の境の細い線）
  for (const k of [3, 5, 7]) for (const phi of [Math.PI / 2, -Math.PI / 2]) {
    const { p, n } = onSpine(sp, k, phi, 0.002);
    parts.push(patch(solid, p, n, 0.012, 0.09, mix(cream, spot, 0.3), 5));
  }
  // 大きな斑（暗いふちのある丸）。[背骨の位置, まわりの角度（0 が背、±π/2 が脇）, 大きさ]
  const SPOTS = [[12, 1.35, 0.052], [12, -1.35, 0.052], [11, 0.25, 0.034], [11, -0.25, 0.034], [13, 0.6, 0.03], [13, -0.6, 0.03],
    [8, 1.3, 0.05], [8, -1.3, 0.05], [8, 0, 0.032], [6, 1.45, 0.044], [6, -1.45, 0.044], [5, 0.3, 0.03], [5, -0.3, 0.03], [3, 1.3, 0.034], [3, -1.3, 0.034], [2, 0, 0.022]];
  for (const [k, phi, r] of SPOTS) {
    const { p, n } = onSpine(sp, k, phi, 0.002);
    parts.push(patch(solid, p, n, r * 1.22, r, rim), patch(solid, p.clone().addScaledVector(n, 0.003), n, r * 1.0, r * 0.78, spot));
  }
  // 尾扇：下を向いて地面につく
  for (const s of [-1, 0, 1]) parts.push(plate(solid, 0.06, 0.032, 0.006, s ? cream : mix(cream, spot, 0.6), basis([-0.335 + Math.abs(s) * 0.01, 0.045, s * 0.035], [1, 0.15, 0], [0, -1, s * 0.6]), 7));
  for (const s of [-1, 1]) {
    // はさみ脚：細い腕節が頭胸甲の下から前へ出て、低い所に平たい掌を構える
    const P = [0.43, 0.15, s * 0.16]; // 掌の中心
    const n = new THREE.Vector3(0.62, 0.22, s * 0.75).normalize(); // 面の向き：斜め前の外
    const long = [0.45, -0.55, -s * 0.35]; // 掌の長い向き：前下へ、先は内へ寄る
    parts.push(rod(solid, 0.02, 0.017, [0.17, 0.27, s * 0.055], [0.3, 0.22, s * 0.11], cream, 5), rod(solid, 0.017, 0.015, [0.3, 0.22, s * 0.11], [0.37, 0.215, s * 0.14], mix(cream, spot, 0.2), 5));
    parts.push(plate(solid, 0.15, 0.1, 0.013, cream, basis(P, n.toArray(), long), 10));
    // 指（掌の先の下側の小さな爪）
    const tip = new THREE.Vector3(...P).addScaledVector(new THREE.Vector3(...long).normalize(), 0.13);
    parts.push(plate(solid, 0.045, 0.018, 0.01, mix(cream, spot, 0.25), basis(tip.toArray(), n.toArray(), [0.2, -1, -s * 0.2]), 6));
    for (const [du, dv, r] of [[-0.06, 0.02, 0.036], [0.02, -0.035, 0.044], [0.075, 0.03, 0.026], [-0.01, 0.06, 0.022]]) {
      const L = new THREE.Vector3(...long).normalize();
      const V = new THREE.Vector3().crossVectors(n, L).normalize();
      for (const side of [1, -1]) {
        const q = new THREE.Vector3(...P).addScaledVector(L, du).addScaledVector(V, dv).addScaledVector(n, side * 0.008);
        parts.push(patch(solid, q, n, r * 1.2, r, rim), patch(solid, q.clone().addScaledVector(n, side * 0.003), n, r * 0.95, r * 0.75, spot));
      }
    }
    // 第3顎脚：口の前の小さな板
    parts.push(plate(solid, 0.055, 0.035, 0.01, mix(cream, spot, 0.15), basis([0.3, 0.27, s * 0.05], [0.7, 0.2, s * 0.6], [0.4, -0.9, 0]), 7));
    // 第1触角：頭の上に立てた葉の形。細かい橙色の点
    parts.push(rod(solid, 0.012, 0.009, [0.25, 0.42, s * 0.025], [0.3, 0.53, s * 0.045], cream, 5));
    parts.push(plate(solid, 0.085, 0.05, 0.008, mix(cream, 0xe8a070, 0.45), basis([0.32, 0.63, s * 0.055], [0.5, -0.1, s], [0.15, 1, 0]), 8));
    parts.push(plate(solid, 0.05, 0.03, 0.01, cream, basis([0.34, 0.67, s * 0.06], [0.5, -0.1, s], [0.15, 1, 0]), 6));
    parts.push(rod(solid, 0.004, 0.002, [0.3, 0.53, s * 0.045], [0.43, 0.57, s * 0.1], mix(band, 0x2a2a3a, 0.4), 4));
    // 目
    parts.push(rod(solid, 0.011, 0.01, [0.26, 0.41, s * 0.035], [0.295, 0.45, s * 0.065], cream, 5), lump(solid, 0.016, 0x2a2a30, at(0.302, 0.457, s * 0.07)));
    // 歩脚3対：頭胸甲の下から出る細く長い脚。白と紫の帯
    for (let k = 0; k < 3; k++) {
      const x = 0.12 - k * 0.075;
      const hip = [x, 0.29, s * 0.06];
      const knee = [x + 0.02 - k * 0.02, 0.25, s * (0.19 + k * 0.01)];
      const foot = [x + 0.04 - k * 0.06, 0, s * (0.25 + k * 0.015)];
      parts.push(rod(solid, 0.015, 0.012, hip, knee, mix(cream, spot, 0.5), 5));
      for (let q = 0; q < 4; q++) {
        const a = knee.map((v, m) => v + (foot[m] - v) * (q / 4));
        const b = knee.map((v, m) => v + (foot[m] - v) * ((q + 1) / 4));
        parts.push(rod(solid, 0.011 - q * 0.002, 0.009 - q * 0.002, a, b, q % 2 ? band : cream, 5));
      }
    }
  }
  return parts;
}

const KINDS = { mantis, harlequin };

/** c.kind がここの体形なら部品の配列を返す（creatureSoft の lobster から呼ぶ） */
export const crustaceanKind = (c, helpers) => KINDS[c.kind]?.(c, helpers) ?? null;
