import * as THREE from 'three';
import { mix, lump } from './creatureKit.js';
import { profile, hull, leg, spikes, finish } from './creatureHerpKit.js';

/**
 * イリエワニ Crocodylus porosus（c.kind = 'croc'）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 全長を1、+X が頭、y = 0 が地面。腹を地面につけて伏せる姿勢（腹ばい）。尾の先から吻の先まで一枚の面（creatureHerpKit の hull）。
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
 * 推定で決めた値：胴の幅 0.15・胴の高さ 0.10・尾の付け根の幅 0.10・尾の中ほどの高さ 0.075（全長比。「幅が高さより広く、尾は後ろ半分で強く側扁」の記載から）、
 *   目の位置（頭長の後ろから 1/4）、脚の長さと付く位置、尾の暗い帯の数（8本。本数は決まっていない）。
 * 反映を控えたこと：歯は本数を減らした（片側で上10・下8）。背の鱗板は縦6列。
 */
const D = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HALF = [0, 22, 45, 68, 86, 97, 109, 135, 180]; // 97〜109° の帯が口の合わせ目になる
const HEAD = 0.357; // 頭の後ろの端（頭長 0.143）
const VENT = 0.03; // 総排出口（尾 0.53）
// [x, 幅の広い高さ, 背まで, 腹まで, 半幅, 丸み]
const CROC = profile([
  [-0.5, 0.022, 0.004, 0.004, 0.001, 1.2], [-0.47, 0.024, 0.018, 0.016, 0.004, 1.2], [-0.4, 0.028, 0.028, 0.024, 0.009, 1.2], [-0.3, 0.032, 0.036, 0.028, 0.018, 1.15], [-0.2, 0.036, 0.042, 0.032, 0.028, 1.1], // 尾の後ろ半分（強く側扁）
  [-0.1, 0.04, 0.046, 0.036, 0.04, 0.95], [0.0, 0.042, 0.05, 0.04, 0.052, 0.85], // 尾の付け根（太く、断面は角ばる）
  [0.06, 0.042, 0.056, 0.04, 0.068, 0.8], [0.16, 0.042, 0.06, 0.04, 0.075, 0.8], [0.27, 0.04, 0.052, 0.038, 0.065, 0.8], // 腰〜胴（幅が高さより広い）〜肩
  [0.32, 0.036, 0.042, 0.034, 0.05, 0.85], [HEAD, 0.03, 0.031, 0.028, 0.045, 0.75], // 首〜後頭（頭頂は平ら。あごの関節でいちばん幅広い）
  [0.385, 0.028, 0.03, 0.026, 0.038, 0.75], [0.407, 0.024, 0.022, 0.022, 0.027, 0.8], // 目〜吻の付け根
  [0.45, 0.02, 0.014, 0.018, 0.021, 0.8], [0.475, 0.019, 0.013, 0.017, 0.017, 0.8], [0.488, 0.02, 0.016, 0.017, 0.019, 0.85], [0.5, 0.018, 0.005, 0.006, 0.008, 1], // 吻（平たい）〜くびれ〜鼻のこぶ
]);
const CROC_X = [-0.5, -0.494, -0.47, -0.43, -0.38, -0.33, -0.28, -0.23, -0.18, -0.13, -0.08, -0.03, 0.02, 0.07, 0.12, 0.17, 0.22, 0.27, 0.31, 0.34, HEAD, 0.385, 0.407, 0.43, 0.455, 0.475, 0.488, 0.496, 0.5];

function croc(c, { solid }) {
  const { body: drab, belly } = c.colors;
  const dark = mix(drab, 0x12120c, 0.6);
  const tan = mix(drab, belly, 0.3);
  const grey = mix(drab, 0x8a8a80, 0.32);
  /** 暗い斑と淡い部分のむら（左右で同じ） */
  const blotch = (x, z) => Math.sin(x * 44 + 1.4 * Math.sin(Math.abs(z) * 70)) + 0.6 * Math.sin(x * 23 - Math.abs(z) * 45 + 1);
  const band = (x) => Math.sin((x + 0.5) * 97) > 0.25; // 尾の暗い帯（8本）
  const sk = hull(CROC, CROC_X, HALF, ({ x, z, deg, h }) => {
    const head = x > HEAD;
    if (head && deg > 97 && deg < 109) return 0x2a281c; // 口の合わせ目
    if (deg > 128) return belly;
    if (x < VENT - 0.01) { // 尾：灰色の地に暗い帯
      if (deg > 109) return mix(belly, grey, 0.35);
      return band(x) ? dark : h < 0.3 ? mix(grey, dark, 0.3) : grey;
    }
    if (deg > 109) return head ? mix(belly, tan, 0.3) : Math.sin(x * 70) > 0.2 ? dark : mix(tan, belly, 0.4); // 下あご／体の脇の下寄りの縞
    if (head) return deg > 86 ? (h < 0.3 ? dark : tan) : h < 0.22 ? dark : drab;
    const v = blotch(x, z);
    if (deg > 86) return v > 0.7 ? dark : tan;
    return v > 1.0 ? dark : v < -1.25 ? mix(drab, tan, 0.5) : h < 0.25 ? mix(drab, dark, 0.35) : drab;
  }, {
    shape: (q, x, deg) => {
      const a = Math.abs(deg);
      if (a === 22 && x > 0.4 && x < 0.455) q[1] += 0.005 * (1 - ((x - 0.4) / 0.055) * 0.6); // 目の前から吻へ走る1対の隆起
      if (x === 0.385 && (a === 22 || a === 45)) q[1] += 0.007; // 目は頭の上に盛り上がる
      return q;
    },
  });
  const parts = [sk.geo];
  const list = []; // 鱗板と歯
  const scute = (x, deg, s, len, w, h, lean = 0) => {
    const q = sk.at(x, deg, s, -0.001);
    list.push({ p: q.p, n: q.n, len, w, h, lean, hex: band(x * 1.7 + deg * 0.01) ? dark : mix(drab, dark, 0.25) });
  };
  for (const s of [-1, 1]) {
    for (let k = 0; k < 16; k++) for (const [deg, w] of [[9, 0.0085], [27, 0.0085], [44, 0.0065]]) scute(0.287 - k * 0.0165, deg, s, 0.0075, w, 0.006); // 背の鱗板：横16列・縦6列
    for (const x of [0.318, 0.334]) scute(x, 13, s, 0.008, 0.009, 0.008); // 項鱗板：四角に4枚
    scute(0.326, 38, s, 0.007, 0.008, 0.007); // その脇に1枚ずつ
    for (let k = 0; k < 20; k++) scute(0.02 - k * 0.0128, 30 - k * 1.15, s, 0.0058, 0.004, 0.007 + k * 0.00047, -0.4); // 尾の峰：2列の区間（20）
    // 歯：上あごのふちから下へ、下あごのふちから上へ、互い違いに。下あごの第4歯（吻のくびれの位置）は大きい
    for (let k = 0; k < 10; k++) {
      const x = 0.372 + k * 0.0135;
      list.push({ p: sk.at(x, 97, s, 0.0005).p, n: V(0, -1, s * 0.25), len: 0.0028, w: 0.0028, h: k % 3 === 1 ? 0.011 : 0.008, hex: 0xf2eede });
    }
    for (let k = 0; k < 8; k++) {
      const x = 0.379 + k * 0.0135;
      const big = k === 7; // x = 0.4735：くびれに収まる第4歯
      list.push({ p: sk.at(x, 109, s, 0.0005).p, n: V(0, 1, s * 0.2), len: big ? 0.0036 : 0.0026, w: big ? 0.0036 : 0.0026, h: big ? 0.015 : 0.0075, hex: 0xf2eede });
    }
    // 目：頭の上の盛り上がりに、黄緑の虹彩と縦長の瞳
    const e = sk.at(0.388, 36, s, 0.004);
    parts.push(lump(solid, 0.0066, 0xa8a03c, new THREE.Matrix4().setPosition(e.p)));
    parts.push(lump(solid, 1, 0x101008, new THREE.Matrix4().makeScale(0.002, 0.005, 0.0026).setPosition(e.p.clone().addScaledVector(V(0.15, 0.35, s).normalize(), 0.0054))));
    parts.push(lump(solid, 0.0028, 0x1a1a12, new THREE.Matrix4().setPosition(sk.at(0.489, 24, s, 0.0005).p))); // 鼻孔
    const limb = (j, i) => ((j * 7 + i * 3) % 5 === 0 ? dark : mix(drab, dark, 0.22));
    const inner = (n) => (i) => (s > 0 ? i >= n - 3 : i < 3); // 爪は内側の3本
    const sh = sk.at(0.268, 108, s, -0.02).p;
    parts.push(...leg(solid, [sh.toArray(), [0.25, 0.046, s * 0.115], [0.285, 0.01, s * 0.13]], [0.026, 0.021, 0.014], limb, { n: 5, len: 0.034, spread: 120, dir: [1, s * 0.4], r: 0.005, hex: mix(drab, dark, 0.2), claw: 0x2a2a20, clawed: inner(5), steps: 5, toeSeg: 3 }));
    const hip = sk.at(0.062, 108, s, -0.022).p;
    parts.push(...leg(solid, [hip.toArray(), [0.09, 0.05, s * 0.125], [0.035, 0.01, s * 0.14]], [0.034, 0.027, 0.016], limb, { n: 4, len: 0.05, spread: 95, dir: [0.8, s * 0.6], r: 0.006, hex: mix(drab, dark, 0.2), claw: 0x2a2a20, clawed: inner(4), web: mix(drab, tan, 0.4), steps: 5, toeSeg: 3 }));
  }
  for (let k = 0; k < 20; k++) scute(-0.236 - k * 0.0128, 0, 1, 0.006, 0.003, 0.02 - k * 0.00068, -0.5); // 尾の峰：1列の区間（20）
  parts.push(spikes(list));
  return finish(parts);
}

export const crocKind = (c, helpers) => (c.kind === 'croc' ? croc(c, helpers) : null);
