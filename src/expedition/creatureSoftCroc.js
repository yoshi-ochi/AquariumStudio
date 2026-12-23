import { mix, smooth } from './creatureKit.js';
import { leg, spikes, finish } from './creatureHerpKit.js';
import { eyeRings } from './creatureCephKit.js';
import { backbone, spineBody, trunk, skull, thorns, fitLength, curve, hash3, V } from './creatureSpineKit.js';

/**
 * イリエワニ Crocodylus porosus（c.kind = 'croc'）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 全長を1、+X が頭、y = 0 が地面。腹を地面につけて伏せる姿勢（腹ばい）。
 * 尾の先から吻の先まで、ゆるく曲がった背骨に沿う一枚の皮（creatureSpineKit。第49弾で作り直した。背骨に沿った長さの比は下の表のまま）。
 *
 * | 項目 | 値 | 出典 |
 * | 全長 | オスの成体 4.6〜5.2 m | IUCN-SSC Crocodile Specialist Group（Webb, Manolis & Brien 2010）、crocodilian.com |
 * | 頭長／全長 | 0.143（全長／頭長 = 7.01。野生 2,755 個体） | Fukuda et al. 2013, J. Herpetol.（https://doi.org/10.1670/11-094） |
 * | 尾／全長 | 0.52〜0.55（実測例 0.538） | Webb & Messel 1978（https://doi.org/10.1071/ZO9780001）、Britton et al. 2012, Herpetol. Rev. 43(4) |
 * | 頭幅／頭長 | 0.63〜0.64（頭骨 幅 48 cm／長さ 76 cm、実測例 0.643） | Wikipedia en "Saltwater crocodile"（https://en.wikipedia.org/wiki/Saltwater_crocodile）、Britton et al. 2012 |
 * | 吻長／頭長 | 0.60〜0.65（超大型のオスで 0.71） | Webb & Messel 1978、Britton et al. 2012 |
 * | 吻長／吻の付け根の幅 | 1⅔〜2⅙（「長さは付け根の幅の2倍」） | Brazaitis 1973, Zoologica 58、Wikipedia en |
 * | 吻の隆起 | 目の前から吻の中央へ1対。吻の 1/2〜2/3 にわたる | Animal Diversity Web（https://animaldiversity.org/accounts/Crocodylus_porosus/）、Wikipedia en |
 * | 後頭鱗板 | ふつう無い | Brazaitis 1973 |
 * | 項鱗板 | 四角に並ぶ大きな4枚＋その脇に2枚（計6枚）。頭とも背の鱗板とも、すき間で離れる | Brazaitis 1973、Wikipedia en |
 * | 背の鱗板 | 横に 16〜17 列、縦に 6〜8 列。楕円で小さい | Brazaitis 1973、Wikipedia en |
 * | 尾の鱗板の峰 | 2列の区間が 18〜21（平均 20）、1列の区間が 18〜30（平均 20） | Brazaitis 1973 |
 * | 歯 | 64〜68 本（片側で上 18〜19・下 15）。下あごの第4歯は口を閉じても見える | ADW、crocodilian.com |
 * | 指 | 前足5本（内側3本に爪、水かき無し）、後ろ足4本（内側3本に爪、水かきが大きい） | IUCN-SSC CSG |
 * | 色 | 成体は暗い緑がかった灰褐色に、淡い黄褐色〜灰色の部分と暗い斑。腹は白〜黄色。体の脇の下寄りに縞（腹には及ばない）。尾は灰色に暗い帯 | Wikipedia en、ADW |
 * 推定で決めた値：胴の幅 0.16・胴の高さ 0.103・尾の付け根の幅 0.11・尾の中ほどの高さ 0.075（全長比。「幅が高さより広く、尾は後ろ半分で強く側扁」の記載から）、
 *   目の位置（頭長の後ろから 1/4）、脚の長さと付く位置、体と尾の曲がり、尾の暗い帯の数（9本。本数は決まっていない）。
 * 反映を控えたこと：歯は本数を減らした（片側で上11・下8）。背の鱗板は縦6列。
 */
const NOSE = 0.47; // s は総排出口 0 → 吻の先 NOSE、尾の先 -TAIL
const TAIL = 0.53;
const HEAD = 0.327; // 頭の後ろの端（頭長 0.143）
const AXIS = backbone({
  from: -TAIL, to: NOSE, o: [0.02, 0.043, 0.012],
  yaw: curve([[-0.53, -66], [-0.42, -40], [-0.28, 2], [-0.14, 22], [0, 10], [0.12, -7], [0.24, -9], [0.33, 3], [0.47, 11]]), // 尾はゆるいS字、頭は少し横を向く
  height: curve([[-0.53, 0.006], [-0.43, 0.022], [-0.33, 0.027], [-0.23, 0.032], [-0.13, 0.037], [-0.04, 0.041], [0.05, 0.043], [0.19, 0.044], [0.27, 0.0425], [0.33, 0.038], [0.4, 0.0375], [0.47, 0.041]]),
});
const SKIN = spineBody(AXIS, [
  [-0.53, trunk(4, 4, 1.5)], [-0.5, trunk(17, 14, 4)], [-0.43, trunk(28, 21, 8.5)], [-0.33, trunk(36, 26, 16)], [-0.23, trunk(42, 31, 26)], [-0.13, trunk(47, 36, 39, 0.9)], [-0.04, trunk(51, 40, 53, 0.82)],
  [0.02, trunk(55, 42, 63, 0.75, 0.92)], [0.07, trunk(58, 43, 74, 0.7, 0.88)], [0.13, trunk(60, 43, 81, 0.68, 0.88)], [0.19, trunk(59, 43, 80, 0.7, 0.88)], [0.24, trunk(54, 42, 71, 0.75, 0.9)], [0.28, trunk(46, 39, 58, 0.8, 0.9)], [0.308, trunk(39, 36, 50, 0.85, 0.88)],
  [0.33, skull(33, [26, 31], [42, 13], [46, -1], [41, -17], -29)], [0.35, skull(31, [25, 32], [40, 12], [45, -4], [39, -17], -26)],
  [0.367, skull(29.5, [22, 34], [36, 12], [41, -7], [35.5, -17], -23)], [0.381, skull(27, [20, 34.5], [33, 11], [37, -8], [31.5, -16.5], -21)],
  [0.395, skull(21.5, [16, 24], [29, 7], [33, -8.5], [27.5, -16.5], -20)], [0.41, skull(16.5, [14, 17.5], [25, 4], [29, -8], [24, -16.5], -19)],
  [0.43, skull(13.5, [12.5, 12.5], [22, 1.5], [25.5, -8.5], [21, -16], -18)], [0.443, skull(12, [11.5, 10.5], [20.5, 0.5], [24, -10.5], [19.5, -16], -17.5)],
  [0.4525, skull(12, [10, 10], [16, 0.5], [18.5, -8], [17, -15], -17)], [0.4605, skull(14.5, [12, 12.5], [17.5, 1.5], [19.5, -8], [16, -14], -15.5)],
  [0.4675, skull(10.5, [8, 8.5], [12.5, 0], [14, -8.5], [11.5, -12.5], -13.5)], [0.47, skull(6, [4, 4], [7, -2], [8, -8.5], [6.5, -11], -11.5)],
]);
const RINGS = [-0.53, -0.503, -0.458, -0.412, -0.367, -0.322, -0.277, -0.232, -0.183, -0.13, -0.075, -0.018, 0.04, 0.085, 0.13, 0.175, 0.218, 0.258, 0.293, 0.323, 0.344, 0.361, 0.374, 0.388, 0.404, 0.423, 0.441, 0.4525, 0.4605, 0.4668, 0.47];

function croc(c, { solid }) {
  const { body: drab } = c.colors;
  const belly = mix(c.colors.belly, 0xcac6bc, 0.82); // 下向きの面で黄に濁らない彩度にする
  const dark = mix(drab, 0x15150e, 0.55);
  const tan = mix(drab, belly, 0.34);
  /** 暗い斑のむら（0〜1、左右で少しずれる） */
  const blotch = (s, t) => smooth(0.25, 1.35, Math.sin(s * 46 + 1.5 * Math.sin(t * 1.1)) + 0.7 * Math.sin(s * 25 - t * 0.9 + 1));
  const band = (s) => smooth(-0.1, 0.55, Math.sin((s + TAIL) * 99)); // 尾の暗い帯
  const tone = (s, t, h) => {
    const vary = (hex, k = 0.2) => mix(hex, h > 0.5 ? tan : dark, Math.abs(h - 0.5) * 2 * k);
    if (s > HEAD - 0.006) { // 頭：上は暗く、口のふちへ淡くなる。下あごは淡い
      if (t > 8) return vary(belly, 0.12);
      if (t > 6.5) return vary(mix(tan, belly, 0.5), 0.18);
      return vary(mix(mix(drab, dark, 0.3), tan, 0.62 * smooth(3, 6.4, t) * smooth(HEAD - 0.01, HEAD + 0.05, s)), 0.28);
    }
    if (t > 9) return vary(belly, 0.12);
    if (t > 8) return vary(mix(belly, tan, 0.45), 0.15);
    const side = smooth(5, 8, t); // 脇の下寄りほど淡い
    const base = mix(s < 0 ? mix(drab, 0x86867a, 0.22) : drab, mix(tan, belly, 0.25), side * 0.75);
    return vary(mix(base, dark, s < 0.01 ? 0.75 * band(s) * (1 - side * 0.3) : 0.6 * blotch(s, t) * (1 - side * 0.35)));
  };
  const parts = [SKIN.skin(RINGS, tone)];
  const list = []; // 鱗板
  const teeth = [];
  const scute = (s, t, q, len, w, h, lean = -0.35) => {
    const { p, n, f } = SKIN.on(s, t, q, -0.001);
    list.push({ p, n, long: f, len, w, h, lean, hex: mix(tone(s, t, hash3(s, t, 1)), dark, 0.25 + 0.4 * hash3(s, t, 5)) });
  };
  for (const q of [1, -1]) {
    for (let k = 0; k < 16; k++) for (const [t, w] of [[0.6, 0.0085], [1.75, 0.0085], [2.85, 0.007]]) scute(0.262 - k * 0.0162 - (t > 1 && t < 2 ? 0.002 : 0), t, q, 0.0078, w, t > 2 ? 0.0075 : 0.0095); // 背の鱗板：横16列・縦6列
    for (const s of [0.291, 0.306]) scute(s, 0.95, q, 0.0085, 0.0095, 0.009); // 項鱗板：四角に4枚
    scute(0.298, 2.5, q, 0.0075, 0.0085, 0.0078); // その脇に1枚ずつ
    for (let k = 0; k < 20; k++) scute(-0.006 - k * 0.0128, 2 - k * 0.085, q, 0.0062, 0.004, 0.0075 + k * 0.0005, -0.5); // 尾の峰：2列の区間（20）
    // 歯：上あごのふちから下へ、下あごのふちから上へ、互い違いに。下あごの第4歯は、吻のくびれに収まって見える
    const tooth = (s, t, dir, len, w) => { const { p, n } = SKIN.on(s, t, q, -0.0006); teeth.push({ p, n, dir: V(0, dir, 0).addScaledVector(n, 0.22), len, w, hex: 0xe9e2cf }); };
    for (let k = 0; k < 11; k++) tooth(0.359 + k * 0.0102, 6.35, -1, [0.0055, 0.0085, 0.0068][k % 3], 0.003);
    for (let k = 0; k < 7; k++) tooth(0.364 + k * 0.0116, 6.75, 1, 0.005, 0.0028);
    tooth(0.4522, 6.8, 1, 0.0125, 0.0038);
    // 目：頭の上の稜に半分埋まり、上まぶたがかぶさる
    const e = SKIN.on(0.3805, 3.45, q, -0.0016);
    parts.push(eyeRings(e.p, e.n, [[0.0085, 0, mix(drab, dark, 0.45)], [0.0058, 0.003, 0x5e5a30], [0.0043, 0.004, 0x857d3c], [0.0022, 0.0047, 0x0d0d08]], { k: 8, stretch: 1.15 }));
    const lid = SKIN.on(0.38, 2.75, q, -0.0008);
    list.push({ p: lid.p, n: lid.n, long: lid.f, len: 0.0125, w: 0.0068, h: 0.0042, hex: mix(drab, dark, 0.35) });
    const nos = SKIN.on(0.4635, 1.7, q, 0); // 鼻孔
    parts.push(eyeRings(nos.p, nos.n, [[0.0031, 0, mix(drab, dark, 0.3)], [0.0019, 0.001, 0x14140e]], { k: 6 }));
    // あし
    const place = (s, dx, y, z) => { const f = AXIS(s); const g = V(f.t.x, 0, f.t.z).normalize(); return f.o.addScaledVector(g, dx).addScaledVector(f.b, q * z).setY(y).toArray(); };
    const face = (s, a) => { const f = AXIS(s); const d = V(f.t.x, 0, f.t.z).normalize().multiplyScalar(Math.cos(a)).addScaledVector(f.b, q * Math.sin(a)); return [d.x, d.z]; };
    const limb = (j, i) => { const h = hash3(j, i, 4); return mix(mix(drab, dark, 0.3), h > 0.5 ? tan : dark, Math.abs(h - 0.5) * 0.6); };
    const inner = (n) => (i) => (q > 0 ? i >= n - 3 : i < 3); // 爪は内側の3本
    const o = { hex: mix(drab, dark, 0.3), claw: 0x26261d, seg: 6, steps: 6, toeSeg: 3 };
    parts.push(...leg(solid, [place(0.245, 0, 0.047, 0.045), place(0.245, -0.018, 0.044, 0.09), place(0.245, -0.012, 0.03, 0.116), place(0.245, 0.018, 0.0105, 0.128)], [0.03, 0.0255, 0.0185, 0.0125], limb, { ...o, n: 5, len: 0.036, spread: 118, dir: face(0.245, 0.35), r: 0.0052, clawed: inner(5) }));
    parts.push(...leg(solid, [place(0.035, 0, 0.049, 0.042), place(0.035, 0.028, 0.05, 0.096), place(0.035, 0.02, 0.034, 0.128), place(0.035, -0.02, 0.0115, 0.138)], [0.038, 0.034, 0.0235, 0.0145], limb, { ...o, n: 4, len: 0.056, spread: 82, dir: face(0.035, 0.6), r: 0.0062, clawed: inner(4), web: mix(drab, tan, 0.4) }));
  }
  for (let k = 0; k < 20; k++) scute(-0.264 - k * 0.0128, 0, 1, 0.0066, 0.003, 0.021 - k * 0.00068, -0.6); // 尾の峰：1列の区間（20）
  parts.push(spikes(list), thorns(teeth));
  parts.push(SKIN.seam([[0.4695, 6.5], [0.465, 6.5], [0.459, 6.5], [0.4525, 6.5], [0.443, 6.5], [0.43, 6.5], [0.415, 6.5], [0.4, 6.5], [0.385, 6.5], [0.37, 6.5], [0.355, 6.5], [0.34, 6.4]], 0.0026, mix(dark, 0x15150e, 0.4)));
  fitLength(parts);
  finish(parts);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}

export const crocKind = (c, helpers) => (c.kind === 'croc' ? croc(c, helpers) : null);
