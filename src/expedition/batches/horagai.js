import { smooth } from '../creatureKit.js';
import { V, Faces, hash3, mix, noise, TAU, frame, whorls, shell, decal, sole, stalk, bead, dots, finish } from './kit80.js';

/**
 * ホラガイ Charonia tritonis（第80弾。参照なし型。写真をなぞらない）。殻の長さを1（0.35m）、頭が +X、足の裏が y=0。殻から前へ出た頭と触角は1に含めない。
 *
 * | 項目 | 値 | 出典・確かさ（△＝Gemini の調査だけ） |
 * |---|---|---|
 * | 殻長 | 30〜50cm、最大 60cm | 最大は en.wikipedia「Charonia tritonis」、ふつうの大きさは △ |
 * | 殻径÷殻長 | 0.48〜0.53（標本の値からの計算） | △（ja.wikipedia「ホラガイ」ほか） |
 * | 螺塔・殻口÷殻長 | どちらも約 0.45 | △（標本1点の値からの計算） |
 * | 螺層 | 7〜9 層。縦張肋は 2/3 巻きごと | 層の数は △、縦張肋の間隔はフジツガイ科の一般の形からの推定 |
 * | 殻口 | 中は橙色。内唇は暗褐色の上に白い横ひだ。外唇は黒褐色と白が交互 | △ |
 * | 模様 | クリーム色の地に、褐色の三日月〜半月形の斑が肋の上に並ぶ | △ |
 * | 体 | 黄〜橙のまだらに黒い点。触角は黄色に黒い帯 | △（同じ属の種の記載を含む） |
 * | はう速さ | 記載なし | 推定（life80.js） |
 * 推定：巻きの広がり（1巻きで 1.55 倍）、肋の数、斑の数（1巻きに12）、体の大きさと形、水管の長さ、触角の帯の位置。殻口が見えるように、殻を右へ約30度起こした。
 */
export function horagai(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const cream = mix(belly, 0xf4e2c4, 0.5);
  const buff = mix(body, 0xdcaa78, 0.55);
  const brown = mix(fin, 0x5c2f1a, 0.4);
  const orange = 0xe08a46;
  // ---- 殻 ----
  const outer = [[0.158, 0.47], [0.206, 0.49], [0.24, 0.52], [0.262, 0.56], [0.27, 0.605], [0.269, 0.655], [0.255, 0.705], [0.229, 0.757], [0.188, 0.812], [0.142, 0.866], [0.104, 0.92], [0.084, 0.965], [0.07, 1]];
  const inner = [[0.028, 0.99], [0.03, 0.87], [0.05, 0.74], [0.072, 0.64], [0.112, 0.55]];
  const O = [-0.56, 0.335, -0.1];
  const near = (a) => { const q = a / ((TAU * 2) / 3); return Math.abs(q - Math.round(q)); };
  const S = shell({
    W: 1.55, outer, inner, O, pose: frame([-0.985, 0.17, -0.03], [0.05, -0.86, 0.5]),
    phis: whorls([[1, 27], [1, 18], [1, 13], [1, 10], [1, 8], [1.4, 8]]),
    mod: (a, i, [r, h]) => {
      if (i >= outer.length || i === 0) return [r, h];
      const cord = 1 + (i < 11 ? (i % 2 ? 0.028 : -0.018) : 0); // 丸いらせん肋
      const varix = 1 + 0.055 * Math.exp(-((near(a) / 0.07) ** 2)); // 2/3 巻きごとの縦張肋
      const flare = a < 1 ? 1 + 0.1 * (1 - smooth(0, 0.8, a)) : 1;
      return [r * cord * varix * flare, h];
    },
    lip: [[1.02, 0.014, 0], [0.93, 0.012, 0], [0.86, -0.012, 0], [0.8, 0, 0.3], [0.7, 0, 0.75]],
    hex: (a, v, zone, j) => {
      const i = Math.floor(v);
      if (zone === 'lip') {
        if (j === 99) return 0x8a4022;
        if (i >= outer.length - 1) return j <= 1 ? 0x4a2418 : mix(0x4a2418, orange, 0.6); // 内唇の褐色
        return j === 0 ? cream : j === 1 ? (i % 2 ? 0x5a2c1c : cream) : j === 2 ? mix(orange, cream, 0.15) : mix(orange, 0xa04e28, (j - 2) * 0.3);
      }
      const old = smooth(2, 5.5, a / TAU);
      const n = noise(Math.cos(a) * 3 + a * 0.4, v * 0.5, Math.sin(a) * 3);
      return mix(mix(cream, buff, (i % 2 ? 0.2 : 0.55) + 0.3 * n), 0xd8a088, 0.45 * old);
    },
  });
  for (let k = 0; k < 10; k++) S.fold(f, 12.4 + k * 0.45, 0.1, 0, 3, 0xf6e6d0); // 内唇の白いひだ
  // 三日月の斑：らせん肋の帯ごとに、互い違いに並べる
  for (let w = 0; w < 4; w++) for (let b = 0; b < 5; b++) {
    const n = 12;
    for (let k = 0; k < n; k++) {
      const h = hash3(w + 1, b + 1, k + 1);
      if (w === 3 && (b > 2 || k % 2)) continue;
      if (w > 0 && b > 3) continue; // 前の巻きは、次の巻きに隠れる所を省く
      const a0 = (w + (k + 0.5 + (b % 2) * 0.5 + (h - 0.5) * 0.25) / n) * TAU;
      if (a0 < 0.12) continue;
      const v0 = 1 + b * 2; // 肋の頂に斑の中央をそろえる（ずれると、肋が斑の下から突き出す）
      const big = (0.66 + 0.4 * h) * (b === 1 || b === 3 ? 1.15 : 0.9) * (TAU / n) * 0.25;
      const rows = [-1, -0.5, 0, 0.5, 1].map((t) => [a0 - 1.9 * big * (1 - t * t), Math.max(0.15, v0 + t), big * (1 - t * t) * 0.95]);
      decal(f, S.at, rows, mix(brown, 0x8c4c2a, 0.7 * hash3(k, b, w)));
    }
  }
  // ---- 体 ----
  const skin = 0xe8b04c;
  const pale = 0xf2cf86;
  const foot = sole([[-0.46, 0.006, 0.02], [-0.42, 0.035, 0.07], [-0.3, 0.06, 0.115], [-0.12, 0.1, 0.145], [0.04, 0.18, 0.15], [0.18, 0.21, 0.145], [0.3, 0.15, 0.145], [0.4, 0.075, 0.13], [0.48, 0.042, 0.105], [0.52, 0.008, 0.05]],
    [-0.46, -0.42, -0.36, -0.29, -0.21, -0.13, -0.05, 0.04, 0.12, 0.2, 0.28, 0.35, 0.41, 0.47, 0.5, 0.52], ({ x, y, z, deg }) => (deg > 105 ? 0xf0d09a : mix(skin, pale, noise(x * 9, y * 9, z * 9))), { ruffle: 0.05, half: [0, 26, 50, 72, 90, 112, 180] });
  const head = stalk([[0.16, 0.13, 0], [0.34, 0.165, 0], [0.47, 0.16, 0], [0.56, 0.12, 0]], [[0.08, 0.085], [0.068, 0.076], [0.055, 0.062], [0.026, 0.032]], (j, i) => mix(skin, pale, 0.5 * hash3(j, i, 1)), 8, 8);
  const parts = [S.g, foot.geo, head];
  dots(f, foot.at, Array.from({ length: 56 }, (_, i) => [-0.42 + 0.91 * hash3(i, 1, 2), 22 + 62 * hash3(i, 2, 5), i % 2 ? 1 : -1, 0.006 + 0.011 * hash3(i, 3, 1)]), 0x33211a);
  for (const s of [-1, 1]) { // 触角：黄色に黒い帯が2本
    parts.push(stalk([[0.49, 0.17, s * 0.045], [0.57, 0.215, s * 0.105], [0.67, 0.25, s * 0.165], [0.76, 0.255, s * 0.215]], [0.021, 0.0165, 0.0115, 0.003], (j) => ([4, 5, 8].includes(j) ? 0x1c1614 : mix(0xf0c050, orange, 0.15)), 6, 12));
    bead(f, V(0.515, 0.19, s * 0.082), 0.014);
  }
  // 水管：殻の下端の溝から少し出る
  parts.push(stalk([[0.33, 0.2, -0.03], [0.44, 0.215, -0.025], [0.53, 0.265, -0.02]], [0.034, 0.032, 0.027], (j) => (j % 2 ? skin : mix(skin, 0x5a3420, 0.4)), 7, 6));
  // ふた：足の後ろの上に載る、角質の楕円の板
  parts.push(stalk([[-0.3, 0.052, 0], [-0.3, 0.072, 0]], [[0.085, 0.07], [0.07, 0.056]], () => 0x5a3a22, 9, 2));
  return finish(parts, [f]);
}
