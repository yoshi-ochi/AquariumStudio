import { smooth } from '../creatureKit.js';
import { V, Faces, hash3, mix, noise, peg, TAU, frame, whorls, shell, sole, stalk, bead, dots, finish } from './kit80.js';

/**
 * ホネガイ Murex pecten（第80弾。参照なし型。写真をなぞらない）。殻の長さ（水管溝を含む）を1（0.12m）、頭が +X、足の裏が y=0。
 *
 * | 項目 | 値 | 出典・確かさ（△＝Gemini の調査だけ） |
 * |---|---|---|
 * | 殻長 | 10〜15cm | en.wikipedia「Venus comb murex」 |
 * | とげ | 全部で100本より多い。櫛の歯のように並ぶ | en.wikipedia、Monaco Nature Encyclopedia「Murex pecten」 |
 * | 水管溝 | 非常に長く、まっすぐ | 同（長さの値は無い）。殻長の 0.5〜0.6 は △ の推測 |
 * | 縦肋 | 1巻きに3本（120度ごと） | △（Ponder & Vokes 1988） |
 * | とげの列 | 縦肋1本に、水管溝の上を含めて十数本。水管溝の先ほど短い。長いとげのあいだに、向きの違う短いとげ | △ |
 * | とげの曲がり | 先が口の側〜少し上へ曲がる | △ |
 * | 螺層 | 胎殻を除いて 6〜7 層 | △ |
 * | 殻幅（とげを含む）÷殻長 | 約 0.51 | △ |
 * | 色 | 白〜淡い褐色。ときに淡い褐色の帯 | △ |
 * | 体 | 白〜淡いクリーム色に、褐色の細かいまだら | △（科の一般の形からの推測） |
 * 推定：長いとげの長さ（最長で殻長の 0.27 倍）、本数、巻きの広がり、体の形と大きさ。3本の縦肋を「真上・左右の斜め下」に向け、横からは上の列、上からは左右の列が櫛に見えるようにした。
 */
export function honegai(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const white = mix(belly, 0xf0e3ca, 0.6);
  const tan = mix(body, fin, 0.6);
  const D3 = TAU / 3;
  // ---- 殻：丸い体層と小さい螺塔。水管溝は別の管 ----
  const outer = [[0.078, 0.215], [0.106, 0.228], [0.126, 0.25], [0.136, 0.28], [0.135, 0.312], [0.122, 0.345], [0.098, 0.378], [0.068, 0.408], [0.044, 0.436], [0.03, 0.47]];
  const inner = [[0.006, 0.47], [0.012, 0.42], [0.034, 0.35], [0.058, 0.27]];
  const O = [-0.48, 0.276, -0.02];
  const pose = frame([-0.995, 0.1, 0], [0, -0.87, -0.5]); // 縦肋が 0°＝右下、120°＝真上、240°＝左下 を向く
  const S = shell({
    W: 1.6, outer, inner, O, pose,
    phis: whorls([[1, 24], [1, 18], [1, 12], [1, 9], [1.4, 9]]),
    mod: (a, i, [r, h]) => {
      if (i >= outer.length) return [r, h];
      const q = a / D3;
      const d = Math.abs(q - Math.round(q)); // 縦肋からの距離
      const rib = 0.1 * Math.exp(-((d / 0.09) ** 2)) + 0.03 * Math.max(0, Math.cos(q * TAU * 3)); // 縦肋と、あいだの低い縦のこぶ
      return [r * (1 + rib * smooth(0, 1.5, i)) * (i % 2 ? 1.012 : 0.99), h];
    },
    lip: [[1.06, 0.01, 0], [0.86, 0.012, 0], [0.76, -0.006, 0], [0.6, 0, 0.4]],
    hex: (a, v, zone, j) => {
      if (zone === 'lip') return j === 99 ? 0x8a6a50 : j < 2 ? 0xfaf3e6 : 0xe9cfb4;
      const i = Math.floor(v);
      return mix(mix(white, tan, [2, 5, 7].includes(i) ? 0.9 : 0.16), white, 0.35 * noise(a * 2.2, v, 3)); // らせんの淡い褐色の帯
    },
  });
  const { A, F, R } = pose;
  const axis = (h) => V(...O).addScaledVector(A, -h);
  const dir = (a) => R.clone().multiplyScalar(Math.cos(a)).addScaledVector(F, -Math.sin(a)); // 縦肋の向き
  const fwd = (a) => R.clone().multiplyScalar(Math.sin(a)).addScaledVector(F, Math.cos(a)); // 口の側
  const canal = [0.3, 0.36, 0.42, 0.48, 0.56, 0.66, 0.77, 0.88, 0.96, 1].map((h) => axis(h).toArray());
  const parts = [S.g, stalk(canal, [0.03, 0.05, 0.047, 0.033, 0.027, 0.025, 0.022, 0.019, 0.016, 0.012], (j) => mix(white, tan, j % 3 === 1 ? 0.42 : 0.1), 8, 18)];
  // ---- とげ：長いとげは根元から反り、短いとげは口の側へ倒す ----
  const spine = (p, a, len, r, k, lean = 0, bend = 0.16) => {
    const d = dir(a).addScaledVector(fwd(a), lean).normalize();
    const side = fwd(a).multiplyScalar(bend).addScaledVector(A, 0.1);
    const q = [0, 0.5, 1].map((t) => p.clone().addScaledVector(d, len * t).addScaledVector(side, len * t * t));
    peg(f, q, [r, r * 0.72, 0], (j) => mix(white, tan, j ? 0.1 : 0.42 + 0.2 * hash3(k, j, 2)), 4, k);
  };
  let k = 0;
  for (let w = 0; w < 5; w++) for (let m = 0; m < 3; m++) { // 巻きの上のとげ
    const a = (w * 3 + m) * D3;
    const s = 1.6 ** (-a / TAU);
    if (s < 0.14) continue;
    const old = w === 0 ? 1 : 0.92;
    for (const [v, len, r] of w === 0 ? [[1.3, 0.19, 0.0105], [2.8, 0.262, 0.0125], [4.6, 0.25, 0.0118], [6.1, 0.235, 0.011]] : [[1.4, 0.15, 0.0095], [2.7, 0.27, 0.0125]]) {
      k++;
      spine(S.at(a, v, -0.008 * s).p, a, len * s * old, r * s ** 0.8, k);
    }
    if (w === 0) for (const v of [2, 3.7, 5.4]) spine(S.at(a, v, -0.006).p, a, 0.085, 0.0075, ++k, 0.95, 0.05);
  }
  for (const m of [1, 2]) for (let h = 0.4 * 1.6 ** (-m / 3) + 0.035; h < 0.4; h += 0.045) spine(axis(h).addScaledVector(dir(m * D3), 0.035), m * D3, 0.235, 0.0115, ++k); // 体層の下のすぼまり（前の縦肋では、巻きが小さいぶん後ろへ延びる）
  const N = 12;
  for (let m = 0; m < 3; m++) for (let i = 0; i < N; i++) { // 水管溝の上のとげ
    const t = i / (N - 1);
    const h = 0.425 + 0.535 * t;
    const a = m * D3;
    const base = axis(h).addScaledVector(dir(a), 0.02 * (1 - 0.5 * t));
    spine(base, a, 0.262 - 0.17 * t ** 1.15 - (i % 2 ? 0.012 : 0), 0.0112 - 0.004 * t, ++k);
    if (i < N - 1) spine(axis(h + 0.024).addScaledVector(dir(a), 0.016 * (1 - 0.5 * t)), a, 0.105 - 0.055 * t, 0.0066, ++k, 0.95, 0.05);
  }
  // ---- 体：殻の口から下りる足。左右の斜め下のとげのあいだに収まる ----
  const skin = 0xdcc3a0;
  const foot = sole([[-0.4, 0.006, 0.016], [-0.36, 0.03, 0.05], [-0.26, 0.09, 0.07], [-0.17, 0.17, 0.075], [-0.06, 0.165, 0.075], [0.03, 0.1, 0.075], [0.1, 0.05, 0.068], [0.14, 0.03, 0.052], [0.16, 0.007, 0.025]],
    [-0.4, -0.36, -0.31, -0.26, -0.21, -0.15, -0.09, -0.03, 0.03, 0.08, 0.12, 0.145, 0.16], ({ x, y, z, deg }) => (deg > 105 ? 0xf3e8d4 : mix(skin, 0xc4a27c, 0.6 * noise(x * 14, y * 14, z * 14))), { half: [0, 26, 50, 72, 90, 112, 180], ruffle: 0.05 });
  dots(f, foot.at, Array.from({ length: 46 }, (_, i) => [-0.36 + 0.49 * hash3(i, 1, 2), 15 + 70 * hash3(i, 2, 5), i % 2 ? 1 : -1, 0.004 + 0.005 * hash3(i, 3, 1)]), 0x7a5236, 4);
  const head = stalk([[-0.06, 0.13, 0], [0.04, 0.125, 0], [0.1, 0.1, 0], [0.13, 0.075, 0]], [[0.042, 0.045], [0.036, 0.04], [0.026, 0.03], [0.014, 0.018]], (j, i) => mix(skin, 0xc9a884, 0.6 * hash3(i, j, 1)), 7, 6);
  parts.push(foot.geo, head);
  for (const s of [-1, 1]) {
    parts.push(stalk([[0.075, 0.118, s * 0.022], [0.13, 0.128, s * 0.05], [0.185, 0.125, s * 0.075]], [0.0105, 0.0075, 0.0018], (j) => mix(skin, 0xa87e5c, j % 3 === 1 ? 0.7 : 0), 5, 7));
    bead(f, V(0.095, 0.129, s * 0.038), 0.0075);
  }
  parts.push(stalk([[-0.315, 0.042, 0], [-0.321, 0.056, 0]], [[0.045, 0.036], [0.036, 0.028]], () => 0x6e4a2e, 8, 2)); // ふた
  return finish(parts, [f]);
}
