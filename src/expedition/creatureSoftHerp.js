import * as THREE from 'three';
import { mix, lump, blade, spine, body } from './creatureKit.js';
import { profile, hull, leg, finish } from './creatureHerpKit.js';

/**
 * 尾のある両生類（c.kind = 'newt'：アカハライモリ、'axolotl'：ウーパールーパー）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 全長を1、+X が頭、y = 0 が地面。尾の先から鼻先まで一枚の面（creatureHerpKit の hull）。脚は付け根を体に埋めた別の部品。
 */
const D = Math.PI / 180;
const HALF = [0, 22, 45, 68, 90, 112, 135, 158, 180];

/**
 * アカハライモリ Cynops pyrrhogaster
 * | 項目 | 値 | 出典 |
 * | 全長 | 8〜15 cm（9〜13 cm） | Wikipedia en "Japanese fire-bellied newt"（https://en.wikipedia.org/wiki/Japanese_fire-bellied_newt）、Caudata Culture（https://www.caudata.org/cc/species/Cynops/C_pyrrhogaster.shtml） |
 * | 頭胴長 | オス 43.0〜64.0 mm、メス 48.5〜75.0 mm | Wikipedia en（同上） |
 * | 尾 | 強く側扁し、上下にひれ。先へ細くとがる。オスは平たく幅広い | Wikipedia en、Caudata Culture |
 * | 背 | うなじから尾まで滑らかな隆条が1本。背は弓なり。耳腺がはっきり張る | Wikipedia en、Caudata Culture |
 * | 皮膚 | いぼ状の粒で覆われ、ざらつく | Wikipedia en・ja（https://ja.wikipedia.org/wiki/アカハライモリ） |
 * | 色 | 背は黒〜暗褐色。腹と尾の下面は赤〜橙に黒い斑（点・しみ・波線・網目と個体差が大きい） | Wikipedia en、Caudata Culture |
 * | 鼻孔 | 頭の前端。上からはほとんど見えない | Wikipedia en |
 * 推定で決めた値：頭胴長／全長 0.52（上の範囲の中央どうしの比）、頭長 0.12・頭幅 0.10・胴の幅 0.10・胴の高さ 0.09・
 *   尾の高さ 0.085（オス）・前あし 0.15・後ろあし 0.16（いずれも全長比。イモリ科の一般的な体つきから）。指は前4本・後ろ5本（有尾類の基本形）。
 * 反映していないこと：背側線の赤い点（「ときに」の記載なので付けない）、繁殖期のオスの尾の青紫の光沢と先の糸。
 */
// [x, 幅の広い高さ, 背まで, 腹まで, 半幅, 丸み]
const NEWT = profile([
  [-0.5, 0.036, 0.003, 0.003, 0.001, 1.2], [-0.44, 0.038, 0.022, 0.02, 0.004, 1.25], [-0.34, 0.042, 0.038, 0.034, 0.009, 1.25], [-0.22, 0.046, 0.043, 0.038, 0.016, 1.2], // 尾（側扁し、上下がひれになる）
  [-0.1, 0.048, 0.04, 0.038, 0.027, 1.1], [-0.02, 0.05, 0.04, 0.04, 0.04, 1], // 尾の付け根（総排出口）
  [0.03, 0.05, 0.042, 0.042, 0.047, 1], [0.15, 0.052, 0.046, 0.044, 0.051, 1], [0.27, 0.052, 0.042, 0.042, 0.047, 1], // 腰〜胴（背は弓なり）〜胸
  [0.345, 0.052, 0.033, 0.036, 0.04, 0.95], [0.39, 0.052, 0.033, 0.032, 0.051, 0.85], [0.44, 0.051, 0.029, 0.028, 0.047, 0.85], // 首〜耳腺（幅が張る）〜目
  [0.48, 0.049, 0.02, 0.021, 0.033, 0.9], [0.5, 0.048, 0.006, 0.007, 0.009, 1], // 吻
]);
const NEWT_X = [-0.5, -0.492, -0.47, -0.44, -0.4, -0.35, -0.3, -0.25, -0.2, -0.15, -0.1, -0.06, -0.02, 0.03, 0.08, 0.13, 0.18, 0.23, 0.28, 0.32, 0.35, 0.375, 0.4, 0.425, 0.45, 0.47, 0.485, 0.495, 0.5];

function newt(c, { solid }) {
  const { body: black, belly: red } = c.colors;
  const orange = mix(red, 0xf08a2a, 0.45);
  const grain = mix(black, 0x6a5a48, 0.2);
  /** 腹の黒い斑：点・しみ・波線が入りまじる（左右で形が違う） */
  const spot = (x, z) => Math.sin(x * 95 + 1.7 * Math.sin(z * 120)) * Math.sin(z * 75 - x * 40 + 0.8) > 0.3;
  const sk = hull(NEWT, NEWT_X, HALF, ({ x, z, deg, h }) => {
    const tail = x < -0.02;
    if (deg > 124 || (tail && deg > 150)) return spot(x, z) || h > 0.9 ? black : h < 0.5 ? red : orange; // 腹・のど・尾の下のふち
    if (!tail && deg > 106) return h < 0.45 ? red : black; // 赤と黒の境はふぞろい
    return h < 0.28 ? grain : h > 0.9 ? mix(black, 0x000000, 0.3) : black; // 背：いぼのざらつき
  }, { shape: (q, x, deg) => { if (deg === 0 && x > -0.02 && x < 0.37) q[1] += 0.0035; return q; } }); // 背の正中の隆条
  const parts = [sk.geo];
  for (const s of [-1, 1]) {
    parts.push(lump(solid, 0.0105, 0x0a0a0c, new THREE.Matrix4().setPosition(sk.at(0.447, 50, s, -0.002).p)));
    const limb = (j, i) => ((j + i) % 4 === 0 ? grain : black);
    const toe = mix(black, 0x6a5a48, 0.3);
    const sh = sk.at(0.33, 115, s, -0.012).p;
    parts.push(...leg(solid, [sh.toArray(), [0.322, 0.06, s * 0.098], [0.362, 0.008, s * 0.118]], [0.019, 0.015, 0.01], limb, { n: 4, len: 0.036, spread: 110, dir: [1, s * 0.5], r: 0.0045, hex: toe }));
    const hip = sk.at(0.022, 115, s, -0.012).p;
    parts.push(...leg(solid, [hip.toArray(), [0.045, 0.06, s * 0.102], [-0.005, 0.008, s * 0.128]], [0.021, 0.017, 0.011], limb, { n: 5, len: 0.04, spread: 130, dir: [0.7, s * 0.7], r: 0.0045, hex: toe }));
  }
  return finish(parts);
}

/**
 * ウーパールーパー（メキシコサラマンダー）Ambystoma mexicanum。幼形のまま成熟する
 * | 項目 | 値 | 出典 |
 * | 全長 | 平均 23 cm（23〜25 cm）、大きくて 30 cm | Animal Diversity Web（https://animaldiversity.org/accounts/Ambystoma_mexicanum/）、axolotl.org "Biology"（https://www.axolotl.org/biology.htm） |
 * | 外えら | 頭の後ろから3対の軸。軸にふさ（フィラメント）が並ぶ | Wikipedia en "Axolotl"（https://en.wikipedia.org/wiki/Axolotl） |
 * | ひれ | 背のひれ膜は頭のすぐ後ろから尾の先まで。腹のひれ膜は総排出口から尾の先まで | Wikipedia en、ADW |
 * | 頭・目 | 頭は幅広い。目はまぶたが無い | Wikipedia en |
 * | あし | 発達が弱く、指は細長い。成熟した淡色の系統は指先が暗褐色になる | Wikipedia en、axolotl.org "Biology" |
 * | リューシスティック | 白〜淡いピンクの体に黒い目。頭と背に黒い色素の点が少し残ることがある（モデルには付けない） | Wikipedia en、axolotl.org "Genetics and Colour"（https://www.axolotl.org/genetics.htm） |
 * | アルビノ（白） | 白い体に赤〜ピンクの目。えらの軸に光る色素（虹色素胞） | axolotl.org "Genetics and Colour" |
 * | ゴールデン | 黒い色素が無く、黄〜金色の体に赤〜ピンクの目。金色の光る点の量は個体差が大きい | axolotl.org "Genetics and Colour"、Wikipedia en |
 * | ブラック（メラノイド） | 光る色素が無く全身が黒い。瞳のまわりの光る輪が無い（ほかの系統にはある） | axolotl.org "Genetics and Colour"、Wikipedia en |
 * 推定で決めた値：尾／全長 0.45、頭長 0.20・頭幅 0.17・胴の幅 0.13・胴の高さ 0.115・外えらの長さ 0.09〜0.11・
 *   ひれ膜を含む尾の高さ 0.15・前あし 0.15・後ろあし 0.16（いずれも全長比。トラフサンショウウオ属の幼生の体つきから）。指は前4本・後ろ5本（有尾類の基本形）。
 * 反映していないこと：肋条（数を出典で確かめられなかった）、オスとメスの体つきの差。
 */
const AXO = profile([
  [-0.5, 0.07, 0.003, 0.003, 0.001, 1.2], [-0.42, 0.07, 0.016, 0.016, 0.005, 1.2], [-0.3, 0.068, 0.026, 0.026, 0.012, 1.1], [-0.18, 0.066, 0.036, 0.036, 0.022, 1], // 尾（芯。上下にひれ膜が付く）
  [-0.08, 0.064, 0.046, 0.046, 0.04, 1], [0.02, 0.064, 0.052, 0.054, 0.058, 1], [0.14, 0.064, 0.056, 0.058, 0.066, 1], [0.24, 0.064, 0.052, 0.054, 0.06, 1], // 総排出口〜胴
  [0.3, 0.064, 0.046, 0.048, 0.066, 0.9], [0.36, 0.064, 0.044, 0.042, 0.085, 0.8], [0.43, 0.062, 0.038, 0.038, 0.08, 0.8], // えらの付け根〜頭（体より幅広く、平たい）
  [0.475, 0.058, 0.028, 0.03, 0.06, 0.85], [0.5, 0.056, 0.008, 0.01, 0.02, 1], // 丸い口先
]);
const AXO_X = [-0.5, -0.492, -0.47, -0.43, -0.38, -0.33, -0.28, -0.23, -0.18, -0.13, -0.08, -0.03, 0.02, 0.07, 0.12, 0.17, 0.22, 0.26, 0.3, 0.33, 0.36, 0.39, 0.42, 0.445, 0.465, 0.48, 0.492, 0.5];
const FIN_TOP = [[0.27, 0.004], [0.18, 0.014], [0.08, 0.02], [-0.02, 0.028], [-0.12, 0.04], [-0.22, 0.048], [-0.32, 0.044], [-0.42, 0.028], [-0.5, 0.004]]; // 背のひれ膜：[x, 高さ]
const FIN_BOT = [[-0.05, 0.004], [-0.13, 0.02], [-0.23, 0.032], [-0.33, 0.03], [-0.42, 0.018], [-0.5, 0.003]]; // 腹のひれ膜
const GILLS = [[30, [-0.5, 0.82, 0.3], 0.1], [62, [-0.55, 0.45, 0.7], 0.11], [95, [-0.55, 0.02, 0.85], 0.09]]; // 外えら：[付く角度, 向き, 長さ]
/** 色の系統（種のデータの morph）：specks 体に散る点 [色, 割合, 背だけか]、ring 瞳のまわりの光る輪、tip 指先の色 */
const MORPHS = {
  leucistic: { specks: null, ring: 0x6e6050, tip: 0x7a5a48 },
  albino: { specks: null, ring: null, tip: 0x7a5a48 },
  golden: { specks: [0xfff2c0, 0.08, false], ring: null, tip: 0x7a5a48 },
  melanoid: { specks: null, ring: null, tip: 0x5a5a64 },
};

function axolotl(c, { solid }) {
  const { body: base, belly, fin: fringe } = c.colors;
  const m = MORPHS[c.morph] ?? MORPHS.leucistic;
  const shade = mix(base, belly, 0.5);
  const sk = hull(AXO, AXO_X, HALF, ({ x, deg, h }) => {
    if (x > 0.4 && deg > 96 && deg < 114) return mix(base, fringe, 0.3); // 横に大きく裂けた口の線
    if (deg > 112) return belly;
    if (m.specks && h > 1 - m.specks[1] && (!m.specks[2] || (deg < 45 && x > 0))) return m.specks[0];
    return h < 0.25 ? shade : base;
  });
  const parts = [sk.geo];
  // ひれ膜（透ける）。体の背の線・腹の線から立つ
  const film = new THREE.Color(base).getHSL({}).l < 0.3 ? mix(base, 0x6a6a78, 0.35) : mix(base, 0xdcdce6, 0.45);
  const membrane = (rows, up) => {
    const g = blade(rows.map(([x, h]) => { const s = AXO(x); return [x, up ? s.cy + s.top - 0.004 + h / 2 : s.cy - s.bot + 0.004 - h / 2, 0]; }), rows.map(([, h]) => h / 2 + 0.004), 0.0018, [0, 1, 0], () => film);
    g.userData.clear = true;
    g.userData.opacity = 0.55;
    return g;
  };
  parts.push(membrane(FIN_TOP, true), membrane(FIN_BOT, false));
  for (const s of [-1, 1]) {
    // 目：小さく、左右に離れる。アルビノは淡い虹彩に赤い瞳、ほかは黒い瞳（メラノイド以外は瞳のまわりに光る輪）
    const e = sk.at(0.447, 58, s, 0);
    const out = (r) => new THREE.Matrix4().setPosition(e.p.clone().addScaledVector(e.n, r));
    if (c.eye !== undefined) parts.push(lump(solid, 0.0085, c.eye, out(0)), lump(solid, 0.0042, 0xb02a3a, out(0.006)));
    else if (m.ring) parts.push(lump(solid, 0.0082, m.ring, out(-0.001)), lump(solid, 0.0072, 0x101014, out(0.002)));
    else parts.push(lump(solid, 0.0085, 0x101014, out(0)));
    // 外えら：軸と、軸に沿って並ぶふさ
    for (const [a, [dx, dy, dz], len] of GILLS) {
      const root = sk.at(0.305, a, s, -0.006).p;
      const d = new THREE.Vector3(dx, dy, s * dz).normalize();
      const pts = [0, 0.35, 0.7, 1].map((f) => root.clone().addScaledVector(d, len * f).add(new THREE.Vector3(-0.02 * f * f, 0.012 * f * f, 0)));
      const face = new THREE.Vector3(1, 0, s * 0.9);
      const n = face.addScaledVector(d, -face.dot(d)).normalize();
      const w = new THREE.Vector3().crossVectors(d, n).normalize();
      parts.push(blade(pts.map((p) => p.toArray()), [0.008, 0.02, 0.018, 0.006], 0.002, w.toArray(), () => fringe));
      parts.push(body(spine(pts.map((p) => p.toArray()), [0.009, 0.007, 0.005, 0.0025], 4), () => mix(base, fringe, 0.25), 4));
    }
    const toes = { r: 0.0033, hex: belly, claw: m.tip };
    const sh = sk.at(0.262, 120, s, -0.012).p;
    parts.push(...leg(solid, [sh.toArray(), [0.25, 0.056, s * 0.118], [0.292, 0.008, s * 0.142]], [0.015, 0.012, 0.008], () => base, { n: 4, len: 0.044, spread: 110, dir: [1, s * 0.5], ...toes }));
    const hip = sk.at(-0.012, 118, s, -0.012).p;
    parts.push(...leg(solid, [hip.toArray(), [0.012, 0.056, s * 0.114], [-0.04, 0.008, s * 0.138]], [0.016, 0.013, 0.008], () => base, { n: 5, len: 0.048, spread: 130, dir: [0.7, s * 0.7], ...toes }));
  }
  finish(parts).forEach((g) => { g.userData.photo = true; }); // 色の系統は決まった色なので、陰影で色相を動かさない
  return parts;
}

const KINDS = { newt, axolotl };
export const herpKind = (c, helpers) => (KINDS[c.kind] ? KINDS[c.kind](c, helpers) : null);
