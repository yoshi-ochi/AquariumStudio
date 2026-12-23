import { smooth } from '../creatureKit.js';
import { V, Faces, hash3, mix, noise, peg, TAU, frame, whorls, shell, ink, sole, stalk, bead, dots, finish } from './kit80.js';

/**
 * アンボイナ Conus geographus（第80弾。参照なし型。写真をなぞらない）。殻の長さを1（0.12m）、頭が +X、足の裏が y=0。
 *
 * | 項目 | 値 | 出典・確かさ（△＝Gemini の調査だけ） |
 * |---|---|---|
 * | 殻長 | 43〜166mm、ふつう 10〜15cm | en.wikipedia「Conus geographus」 |
 * | 形 | 幅が広く薄い。筒形にふくらみ、中ほどが張り出す | 同 |
 * | 螺塔 | 平たく、肩に冠のようなこぶの列 | 同 |
 * | 殻径÷殻長 | 0.41〜0.49（殻口高との比 0.45〜0.52 からの計算） | △ |
 * | 螺塔の高さ÷殻長 | 0.10 以下 | △ |
 * | 殻口 | 広い。紫がかった白〜桃色。下ほど広く、殻幅の約1/3 | 広さと色は en.wikipedia、割合は △ |
 * | 模様 | 桃色〜紫がかった白の地に、栗色〜チョコレート色の雲形の斑と粗い網目。2本のごく不規則な帯になる | en.wikipedia |
 * | 吻 | 口の部分（吻鞘）が大きく広がる。眼は触角の中ほどの外側 | △ |
 * | 水管 | 筒形。縞の数・色は記載が見つからない | 縞は推定（ユーザーの指定） |
 * | 足 | 淡いクリーム色〜淡褐色に褐色の小さい点 | △ |
 * | はう速さ | 巻貝一般で毎分 8cm 未満 | △ |
 * 推定：肩のこぶの数（1巻きに14）、巻きの広がり、網目の細かさ、水管の白と褐色の縞、体の大きさと形。
 */
export function anboina(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const pink = mix(belly, 0xecd2c8, 0.6);
  const chest = mix(fin, 0x7a3e26, 0.5);
  // ---- 殻 ----
  const outer = [[0.142, 0.07], [0.172, 0.074], [0.2, 0.088], [0.216, 0.13], [0.232, 0.21], [0.242, 0.31], [0.244, 0.42], [0.238, 0.53], [0.224, 0.64], [0.2, 0.75], [0.165, 0.86], [0.122, 0.95], [0.085, 1]];
  const inner = [[0.03, 0.985], [0.034, 0.86], [0.07, 0.72], [0.128, 0.55], [0.17, 0.32], [0.158, 0.13]];
  const O = [-0.5, 0.31, -0.09];
  const TEETH = 14;
  const S = shell({
    W: 1.33, outer, inner, O, pose: frame([-0.99, 0.12, -0.02], [0.02, -0.9, 0.43]),
    phis: whorls([[1, 28], [1, 28], [1, 14], [1, 8], [2, 8]]),
    mod: (a, i, [r, h]) => {
      if (i >= outer.length) return [r, h];
      const knob = i === 2 ? Math.max(0, Math.cos(a * TEETH)) : i === 1 ? 0.3 * Math.max(0, Math.cos(a * TEETH)) : 0;
      const flare = i > 2 ? 0.14 * (1 - smooth(0, 1.5, a)) * smooth(2, 7, i) : 0; // 外唇は下ほど広がる
      return [r * (1 + 0.045 * knob + flare), h - 0.026 * knob * (a < TAU * 2.1 ? 1 : 0)];
    },
    lip: [[1.005, 0.006, 0], [0.95, 0.006, 0], [0.9, -0.012, 0.05], [0.76, 0, 0.7]],
    hex: (a, v, zone, j) => {
      if (zone === 'lip') return j === 99 ? 0xa8788a : j < 2 ? 0xf6ebe6 : mix(0xeccfd2, 0xc99aa8, 0.25 * j);
      const i = Math.floor(v);
      if (i < 2) return mix(pink, chest, noise(Math.cos(a) * 4 + a, 1, Math.sin(a) * 4) > 0.5 ? 0.6 : 0.12);
      return mix(pink, body, 0.12 + 0.3 * noise(Math.cos(a) * 2.5, v * 0.6, Math.sin(a) * 2.5));
    },
    skip: (a, i) => a > TAU * 1.1 && i > 3 && i < outer.length + inner.length - 1,
    layers: [ // 雲形の斑：中ほど上と下の2本の帯に集まる
      { f: (a, v) => cloud(a, v, 0) - 0.5, hex: mix(chest, body, 0.45) },
      { f: (a, v) => cloud(a, v, 7) - 0.6, hex: chest },
    ],
  });
  /** 斑の値：2本の帯（v ＝ 4.6 と 8.6）で濃く、ほかで薄い */
  function cloud(a, v, seed) {
    const band = Math.max(Math.exp(-(((v - 4.6) / 1.1) ** 2)), Math.exp(-(((v - 8.6) / 1.25) ** 2)));
    return noise(Math.cos(a) * 3.1 + 11 + seed, v * 0.75, Math.sin(a) * 3.1 + 4) * 0.62 + 0.34 * band + (v < 2.6 ? -0.3 : 0);
  }
  // 頂：最後の輪を小さい円錐でふさぐ
  const A = frame([-0.99, 0.12, -0.02], [0.02, -0.9, 0.43]).A;
  peg(f, [V(...O).addScaledVector(A, -0.026), V(...O).addScaledVector(A, 0.004)], [0.05, 0], () => mix(pink, chest, 0.2), 10);
  // 網目：斜めに交わる細い線で、三角やうろこ形の目を作る
  const cols = 19;
  const rowsV = [2.7, 3.8, 5, 6.2, 7.4, 8.6, 9.8, 11];
  const node = (r, k) => [((k + (r % 2) * 0.5 + 0.36 * (hash3(r + 1, (k + cols) % cols, 3) - 0.5)) / cols) * TAU, rowsV[r] + 0.45 * (hash3(r + 1, (k + cols) % cols, 8) - 0.5)];
  for (let r = 0; r < rowsV.length - 1; r++) for (let k = 0; k < cols; k++) for (const q of [k, r % 2 ? k + 1 : k - 1]) {
    const [p, e] = [node(r, k), node(r + 1, q)];
    if (Math.min(p[0], e[0]) < 0.03 || Math.max(p[0], e[0]) > TAU * 0.96) continue;
    if (hash3(r, k, q + 40) < 0.14) continue;
    ink(f, S.at, r < 4 ? [p, e] : [p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2], e], 0.0055 + 0.004 * hash3(k, r, q + 9), mix(chest, body, 0.25), 0.0036);
  }
  // ---- 体 ----
  const skin = 0xe9d6b8;
  const foot = sole([[-0.42, 0.006, 0.02], [-0.38, 0.03, 0.055], [-0.26, 0.06, 0.09], [-0.1, 0.12, 0.105], [0.08, 0.17, 0.11], [0.24, 0.15, 0.11], [0.36, 0.08, 0.105], [0.45, 0.042, 0.09], [0.49, 0.008, 0.045]],
    [-0.42, -0.38, -0.32, -0.25, -0.17, -0.09, 0, 0.09, 0.17, 0.25, 0.33, 0.4, 0.45, 0.475, 0.49], ({ x, y, z, deg }) => (deg > 105 ? 0xf1e4cc : mix(skin, 0xc89c74, 0.7 * noise(x * 12, y * 12, z * 12))), { ruffle: 0.05, half: [0, 26, 50, 72, 90, 112, 180] });
  dots(f, foot.at, Array.from({ length: 40 }, (_, i) => [-0.38 + 0.84 * hash3(i, 1, 2), 25 + 60 * hash3(i, 2, 5), i % 2 ? 1 : -1, 0.005 + 0.007 * hash3(i, 3, 1)]), 0x6a3a26, 4);
  // 吻：口の部分をらっぱ形に少し広げ、中から細い吻をのぞかせる
  const snout = stalk([[0.16, 0.1, 0.01], [0.38, 0.145, 0.01], [0.5, 0.14, 0.01], [0.585, 0.12, 0.01], [0.6, 0.117, 0.01], [0.55, 0.128, 0.01]], [[0.03, 0.035], [0.056, 0.062], [0.05, 0.056], [0.066, 0.074], [0.055, 0.062], [0.018, 0.02]], (j, i) => (j > 9 ? 0xb4685c : mix(mix(skin, 0xd8a488, 0.35), 0xc07a60, 0.4 * hash3(i, j, 1))), 9, 13);
  const parts = [S.g, foot.geo, snout];
  parts.push(stalk([[0.53, 0.128, 0.01], [0.62, 0.112, 0.012], [0.68, 0.118, 0.014]], [0.016, 0.014, 0.008], () => 0xe8a48c, 6, 5));
  for (const s of [-1, 1]) { // 触角：中ほどの外側に眼
    parts.push(stalk([[0.47, 0.165, 0.01 + s * 0.045], [0.53, 0.195, 0.01 + s * 0.082], [0.575, 0.21, 0.01 + s * 0.108]], [0.013, 0.0105, 0.004], (j) => (j === 3 ? 0x8a5238 : skin), 5, 6));
    bead(f, V(0.533, 0.2, 0.01 + s * 0.094), 0.0095);
  }
  // 水管：白と褐色の縞。殻の下の端の切れこみから、前の上へ伸ばす
  parts.push(stalk([[0.42, 0.222, -0.035], [0.5, 0.262, -0.025], [0.58, 0.32, -0.015], [0.65, 0.39, -0.005]], [0.044, 0.041, 0.037, 0.034], (j) => (j === 12 ? 0x3a2018 : j % 3 === 1 ? chest : j % 3 === 2 ? mix(chest, 0xf0e2d2, 0.75) : 0xf6eee2), 8, 14));
  return finish(parts, [f]);
}
