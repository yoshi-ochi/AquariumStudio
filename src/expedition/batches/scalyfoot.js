import { V, Faces, hash3, mix, noise, TAU, frame, whorls, shell, sole, stalk, finish } from './kit80.js';

/**
 * スケーリーフット Chrysomallon squamiferum（第80弾。参照なし型。写真をなぞらない）。鱗のある足の長さを約1、頭が +X、足の裏が y=0。
 * 黒いかいれいフィールドの個体群の姿（ソリティアフィールドの個体は硫化鉄が無く、鱗が白い）。
 *
 * | 項目 | 値 | 出典・確かさ（△＝Gemini の調査だけ） |
 * |---|---|---|
 * | 殻 | 3巻き。丸く、螺塔は低い | en.wikipedia「Chrysomallon squamiferum」 |
 * | 殻の幅・高さ | 幅 9.8〜40mm（最大 45.5mm、成体の平均 32mm）、高さ 7.65〜30.87mm。高さ÷幅は約 0.77 | 同（割合は計算） |
 * | 殻口 | 楕円形。幅 7.26〜32.52mm、高さ 6.38〜27.29mm（殻の幅の約 0.8 倍） | 同（割合は計算） |
 * | 鱗 | 数百枚。約 1 × 5mm。屋根瓦のように重なる。成体は密で左右がふぞろい | 同 |
 * | 足 | 赤く大きい。殻の中に入りきらない | 同 |
 * | 頭 | 先の鈍い太い吻。根元が太く先の細い触角が1対。眼は無い | 同 |
 * | 色 | かいれい・龍旂では黒（硫化鉄の層）、ソリティアでは白 | 同 |
 * | はう速さ | 記載なし | 推定（life80.js） |
 * 推定：巻きの広がり（1巻きで 2.6 倍）、足と殻の大きさの比（殻の幅は足の長さの約 0.8 倍）、鱗の枚数（約320枚）と大きさ（実物より幅を広くした）、頭と触角の長さ、殻の金属のつや。
 */
const D = Math.PI / 180;
export function scalyfoot(c) {
  const { body, fin } = c.colors;
  const f = new Faces();
  const black = mix(fin, 0x1c1e24, 0.75);
  const iron = mix(body, 0x5c5a5c, 0.7);
  const brass = 0x8c7648;
  const red = 0xa5382c;
  const rose = 0xc05a48;
  // ---- 殻：断面はほぼ円。口は下を向き、頂は右後ろ ----
  const [rc, hc, rho] = [0.27, 0.35, 0.21];
  const outer = [-34, -8, 18, 44, 70, 96, 122, 148, 176, 204].map((t) => [rc + rho * Math.sin(t * D), hc - rho * Math.cos(t * D)]);
  const inner = [[0.108, 0.46], [0.088, 0.36], [0.11, 0.255]];
  const S = shell({
    W: 2.6, outer, inner, O: [-0.36, 0.335, 0.19], pose: frame([-0.5, 0.36, 0.79], [0.05, -0.9, 0.43]),
    phis: whorls([[1, 28], [1, 17], [1, 10], [0.6, 5]]),
    mod: (a, i, [r, h]) => {
      if (i >= outer.length || i === 0) return [r, h];
      const k = 1 + (i % 2 ? 0.02 : -0.012) + 0.012 * Math.sin(a * 13); // らせんの肋と成長の筋
      return [rc + (r - rc) * k, hc + (h - hc) * k];
    },
    lip: [[1.0, 0.012, 0], [0.9, 0.012, 0], [0.82, 0, 0.12], [0.7, 0, 0.5]],
    hex: (a, v, zone, j) => {
      if (zone === 'lip') return j < 2 ? 0x8f8578 : 0x3c2622;
      const i = Math.floor(v);
      const n = noise(Math.cos(a) * 4 + a, v * 0.8, Math.sin(a) * 4);
      const worn = a > TAU * 2 ? 0.55 : 0; // 頂は傷んで下の層が出る
      return mix(mix(mix(black, iron, (i % 2 ? 0.5 : 0.06) + 0.16 * n), brass, 0.14 * n), 0x9c9284, worn);
    },
  });
  // ---- 足 ----
  const flesh = ({ x, y, z, deg }) => (deg > 105 ? 0xc87462 : mix(red, rose, 0.7 * noise(x * 11, y * 11, z * 11)));
  const foot = sole([[-0.46, 0.008, 0.03], [-0.42, 0.06, 0.1], [-0.32, 0.13, 0.17], [-0.16, 0.2, 0.215], [0.02, 0.28, 0.225], [0.18, 0.24, 0.215], [0.3, 0.16, 0.195], [0.4, 0.08, 0.165], [0.46, 0.045, 0.12], [0.49, 0.008, 0.05]],
    [-0.46, -0.42, -0.36, -0.29, -0.21, -0.12, -0.03, 0.06, 0.14, 0.22, 0.29, 0.35, 0.41, 0.46, 0.49], flesh, { edge: 0.03, ruffle: 0.03, half: [0, 26, 50, 72, 90, 112, 180] });
  // 鱗：上の段ほど外へ重ねる。先を下と後ろへ向けた、舌の形の板
  const scale = (x, deg, side, len, w, k) => {
    const { p, n } = foot.at(x, deg, side, 0.004);
    const down = foot.at(x - 0.035, Math.min(100, deg + 16), side, 0.004).p.sub(p).normalize();
    const across = down.clone().cross(n).normalize();
    const tone = mix(mix(black, iron, 0.15 + 0.6 * hash3(k, 1, 2)), brass, 0.3 * hash3(k, 2, 7) ** 2);
    const at = (t, u, up) => { const q = p.clone().addScaledVector(down, len * t).addScaledVector(across, w * u).addScaledVector(n, up); q.y = Math.max(0.004, q.y); return q; };
    const lift = 0.02 + 0.014 * hash3(k, 4, 1);
    const [a, b, m, d, e, tip] = [at(0, -0.32, 0), at(0, 0.32, 0), at(0.55, 0, lift + 0.014), at(0.6, -0.5, lift - 0.004), at(0.6, 0.5, lift - 0.004), at(1, 0, lift + 0.004)];
    const lit = mix(tone, 0xb8b4ac, 0.17);
    f.tri(a, b, m, tone, n); f.tri(a, m, d, tone, n); f.tri(b, e, m, lit, n); f.tri(d, m, tip, tone, n); f.tri(m, e, tip, lit, n);
  };
  let k = 0;
  const rows = [85, 75, 65, 55, 45, 35, 25];
  rows.forEach((deg, q) => { for (const side of [-1, 1]) {
    const n = 23;
    for (let i = 0; i < n; i++) {
      k++;
      const x = -0.425 + (0.75 - 0.03 * q) * ((i + (q % 2) * 0.5 + 0.35 * (hash3(k, 5, 5) - 0.5)) / n);
      scale(x, deg + 5 * (hash3(k, 6, 5) - 0.5), side, 0.078 + 0.03 * hash3(k, 7, 5), 0.044 + 0.012 * hash3(k, 8, 5), k);
    }
  } });
  // ---- 頭：太い吻と、根元の太い触角 ----
  const parts = [S.g, foot.geo];
  const m = S.mouth; // 殻の口をふさぐ体。無いと、左の後ろから殻の下が透けて見える
  parts.push(stalk([[-0.02, 0.16, 0], [(m.x - 0.02) / 2, 0.25, m.z / 2], [m.x, m.y + 0.02, m.z], [m.x - 0.02, m.y + 0.1, m.z]], [[0.2, 0.16], [0.21, 0.175], [0.19, 0.17], [0.1, 0.1]], (j, i) => mix(red, rose, 0.5 * hash3(i, j, 6)), 10, 6));
  parts.push(stalk([[0.14, 0.17, 0], [0.32, 0.22, 0], [0.45, 0.205, 0], [0.545, 0.16, 0], [0.575, 0.135, 0]], [[0.07, 0.08], [0.082, 0.092], [0.068, 0.078], [0.046, 0.054], [0.028, 0.034]], (j, i) => (j > 8 ? 0x8a2c22 : mix(red, rose, 0.6 * hash3(i, j, 1))), 9, 11));
  for (const s of [-1, 1]) parts.push(stalk([[0.38, 0.24, s * 0.055], [0.47, 0.285, s * 0.13], [0.57, 0.29, s * 0.2], [0.66, 0.265, s * 0.24]], [0.034, 0.025, 0.014, 0.003], (j) => mix(0xb44a3a, 0xdc8c76, j / 9), 6, 9));
  return finish(parts, [f]);
}
