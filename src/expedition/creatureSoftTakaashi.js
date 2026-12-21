import * as THREE from 'three';
import { mix, smooth, spine, body, loft, wound, at, basis } from './creatureKit.js';
import { tagLimb, LIMB } from './creaturePose.js';

/**
 * タカアシガニ（Macrocheira kaempferi）。写真をなぞらず、記載の数値と文から組み立てる（体形 crab）。
 * 成体のオス。鋏脚を左右に伸ばした端から端までを 1（= 3m）とし、+X が頭、海底が y = 0。脚を曲げて立つ姿。
 *
 * 項目              値（モデル。1 = 3m）                                        出典
 * 甲幅・甲長        0.098（295mm）・0.108（325mm、額角を除く）                  [1] オスの最大は甲幅 約280mm、[2] 甲長 約370mm まで
 * 甲の高さ／甲幅    0.5                                                          [3] 高さ 10.5〜16.6cm・幅 20〜38cm
 * 甲の形            ほぼ円く、前が狭い洋梨形。鰓域が強くふくらみ、溝で分かれる。面に円すい形のいぼが多く、鰓域でとくに立つ [2][4]
 * 額角              細い2本のとげ [4]。成体では短く、先が外へ曲がる [5]。眼窩の上に、目の柄の前と後ろのとげ [4]
 * 歩き方            前へゆっくり歩く【推定】（同じクモガニ類の別の属は前へ歩く [7]。脚は4本ずつ2組で交互に踏み出す）
 * 鋏脚の掌節＋指    0.191（573mm）                                              [1] 成体オスの回帰式 ln(掌節) = 3.05077 ln(甲幅) - 10.99775
 * 鋏脚の長節        掌節とほぼ同じ長さ。指は掌の 1/4 未満 [4]。左右同じ大きさ [2]
 * 歩脚              4対、細長い。長節が最も長く、指節は単純でわずかに内へ曲がる。オスの鋏脚はどの歩脚よりもはるかに長い [2][4]
 * 色                甲は暗い橙〜淡い黄褐色、脚は橙色に白いまだら [2]。腹面はクリーム色 [6]
 * 【推定】歩脚の長さ 0.35（鋏脚の約 3/4）と節の割り振り・脚の太さ・立つ高さと曲げ方・まだらの並び・目と触角の大きさ
 * [1] 岡本 2012（静岡県水技研研報 59）https://fish-exp.pref.shizuoka.jp/03research/bull_pdf/59/02_okamoto_etal.pdf
 * [2] Animal Diversity Web https://animaldiversity.org/accounts/Macrocheira_kaempferi/
 * [3] https://www.dimensions.com/element/japanese-spider-crab-macrocheira-kaempferi
 * [4] Türkay 1995（Crabs of Japan の要約）https://crabs-japan.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=33559
 * [5] Wikipedia 英語版 "Japanese spider crab"　[6] National Geographic　[7] Taniguchi ら 2026 https://doi.org/10.7554/eLife.110015
 */
const CX = -0.03; // 甲の中心の x（鋏脚を前へ出すぶん後ろへ寄せる）
const CY = 0.088; // 甲のふちの高さ
const [HL, HW] = [0.054, 0.049]; // 甲長・甲幅の半分
const N = 24;
const hash = (a, b = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const RAD = Math.PI / 180;

/** 甲のふち（角度 a：0 が頭の側）。後ろ 2/3 はほぼ円、前は狭まる */
const rim = (a) => [Math.cos(a) * HL, Math.sin(a) * HW * (1 - 0.42 * smooth(0, 1, Math.cos(a)))];
const bump = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
/** 鰓域と、胃域・心域を分ける溝（0〜1） */
const grooveAt = (x, z) => bump(x, Math.abs(z), 0.002, 0.0125, 0.024, 0.005);
/** 甲の上面の高さ（x・z は甲の中心から、r は中心 0〜ふち 1）。鰓域・胃域・心域のふくらみと、そのあいだの溝 */
const topY = (x, z, r) => {
  const az = Math.abs(z);
  const swell = 0.0105 * bump(x, az, -0.012, 0.026, 0.024, 0.014) + 0.007 * bump(x, z, 0.02, 0, 0.016, 0.013) + 0.004 * bump(x, z, -0.024, 0, 0.012, 0.009);
  return CY + 0.027 * Math.max(0, 1 - r ** 2.6) ** 0.62 + (swell - 0.006 * grooveAt(x, z)) * (1 - r ** 6);
};

/** 角度 yaw（0 が前、+ が外）と仰角 pitch の向き。s は左右 */
const dir = (yaw, pitch, s) => [Math.cos(pitch * RAD) * Math.cos(yaw * RAD), Math.sin(pitch * RAD), s * Math.cos(pitch * RAD) * Math.sin(yaw * RAD)];
const go = (p, d, l) => p.map((v, i) => v + d[i] * l);

export function takaashi(c, { solid }) {
  const { body: orange, belly: cream, fin: pale } = c.colors;
  const dark = mix(orange, 0x7a2a14, 0.45);
  const white = c.mark ?? 0xf3e6d2; // 脚の白いまだら
  const parts = [];
  const put = (g) => (parts.push(g), g);
  const tags = []; // 脚の印は、面の向きをそろえた（頂点の順が変わる）あとで付ける

  // ---- 甲：上面と腹面を1枚の閉じた面で作る ----
  const TOP = [0.16, 0.38, 0.58, 0.77, 0.92, 1];
  const UNDER = [0.9, 0.5];
  const ring = (r, low) => Array.from({ length: N }, (_, i) => {
    const [x, z] = rim((i / N) * Math.PI * 2).map((v) => v * r);
    return [CX + x, low ? CY - 0.004 - 0.021 * Math.sqrt(1 - r * r) : topY(x, z, r) - (r === 1 ? 0.002 : 0), z];
  });
  put(loft([...TOP.map((r) => ring(r)), ...UNDER.map((r) => ring(r, true))], (j, i) => {
    if (j >= TOP.length) return mix(cream, white, 0.5 + 0.3 * hash(i, j));
    if (j === TOP.length - 1) return mix(orange, cream, 0.6);
    const r = TOP[j + 1];
    const [ex, ez] = rim(((i + 0.5) / N) * Math.PI * 2).map((v) => (v * (r + TOP[j])) / 2);
    return mix(mix(orange, dark, 0.3 * (1 - r) + 0.75 * grooveAt(ex, ez)), pale, 0.1 + 0.3 * r * hash(i * 3.1, j) + (hash(i, j * 7) > 0.86 ? 0.3 : 0)); // 中央は濃く、ふちへ淡い
  }));
  // いぼ：円すい形。鰓域のものほど高く立つ
  const cone = (p, n, r, h, hex, seg = 4) => put(solid(new THREE.ConeGeometry(r, h, seg, 1, true).translate(0, h / 2, 0), hex, basis(p, n)));
  const onTop = (x, z) => {
    const a = Math.atan2(z / HW, x / HL);
    const [ex, ez] = rim(a);
    const r = Math.min(1, Math.hypot(x, z) / Math.hypot(ex, ez));
    return [CX + x, topY(x, z, r) - 0.001, z];
  };
  const wart = (x, z, k) => {
    const [p, q, o] = [onTop(x, z), onTop(x + 0.004, z), onTop(x, z + 0.004)];
    const n = new THREE.Vector3(...o).sub(new THREE.Vector3(...p)).cross(new THREE.Vector3(...q).sub(new THREE.Vector3(...p))).normalize();
    cone(p, [n.x, n.y, n.z], 0.0021 * k, 0.0056 * k, mix(pale, white, 0.35));
  };
  for (const [x, k] of [[0.036, 0.9], [0.024, 1.1], [0.011, 1], [-0.012, 0.9], [-0.024, 1.1], [-0.037, 1]]) wart(x, 0, k);
  for (const s of [-1, 1]) {
    for (const [x, z, k] of [[0.031, 0.01, 0.8], [0.018, 0.013, 0.9], [0.008, 0.026, 1], [0.001, 0.034, 1.25], [-0.004, 0.022, 1.2], [-0.012, 0.032, 1.35], [-0.014, 0.041, 1.2], [-0.016, 0.018, 1],
      [-0.024, 0.026, 1.25], [-0.027, 0.036, 1.15], [-0.034, 0.016, 0.95], [-0.037, 0.027, 1.05], [0.012, 0.037, 1.05]]) wart(x, s * z, k);
    // ふちのとげ：肝域の葉と、鰓域の外側
    for (const [deg, k] of [[44, 1.2], [66, 1], [88, 1.1], [110, 1.1], [132, 1], [155, 0.9]]) {
      const [x, z] = rim(deg * RAD);
      cone([CX + x * 0.97, CY - 0.001, s * z * 0.97], [x, 0.012, s * z], 0.0024 * k, 0.007 * k, mix(pale, white, 0.3));
    }

    // ---- 額角（2本のとげ）・眼窩のとげ・目・触角・口 ----
    const F = CX + HL;
    put(body(spine([[F - 0.009, CY + 0.005, s * 0.005], [F + 0.004, CY + 0.0075, s * 0.0068], [F + 0.0125, CY + 0.008, s * 0.0118]], [0.0042, 0.0028, 0.0005], 4), () => mix(pale, white, 0.4), 5));
    cone([F - 0.007, CY + 0.007, s * 0.0135], [0.7, 0.5, s * 0.6], 0.0022, 0.007, pale);
    cone([F - 0.016, CY + 0.006, s * 0.0235], [0.5, 0.4, s * 0.9], 0.0024, 0.0085, pale);
    const eye = [F + 0.001, CY + 0.004, s * 0.0185];
    put(body(spine([[F - 0.009, CY + 0.001, s * 0.014], eye], [0.0024, 0.0026]), () => mix(cream, orange, 0.4), 5));
    put(solid(new THREE.SphereGeometry(0.0036, 6, 4), 0x1c1512, at(...eye)));
    put(solid(new THREE.TetrahedronGeometry(0.0011), 0xffffff, at(eye[0] + 0.0026, eye[1] + 0.0022, eye[2] + s * 0.0012)));
    put(body(spine([[F - 0.004, CY - 0.004, s * 0.009], [F + 0.012, CY - 0.002, s * 0.012], [F + 0.03, CY + 0.008, s * 0.019]], [0.0016, 0.001, 0.0004], 4), () => pale, 4)); // 触角
    put(solid(new THREE.BoxGeometry(0.009, 0.017, 0.0105), mix(cream, orange, 0.25), at(F - 0.0105, CY - 0.0125, s * 0.0062, 0, 0, -0.45))); // 第3顎脚（口のふた）
  }
  // 腹：甲の下に折りたたむ。オスは細い三角形で、節の溝がある
  const AB = [[-0.049, 0.013], [-0.038, 0.0125], [-0.026, 0.011], [-0.014, 0.0092], [-0.003, 0.007], [0.008, 0.003]];
  put(loft(AB.map(([x, w]) => {
    const y = CY - 0.0265 + (x < -0.04 ? 0.014 : x < -0.03 ? 0.005 : 0);
    return [[CX + x, y + 0.005, -w], [CX + x, y + 0.005, w], [CX + x, y - 0.0015, w * 0.8], [CX + x, y - 0.0015, -w * 0.8]];
  }), (j) => mix(cream, orange, j % 2 ? 0.26 : 0.06)));

  // ---- 脚 ----
  /** 節を1本の筒で作る。橙色の地に白いまだら、節の両端は淡い。key はまだらの乱数の種 */
  const seg = (pts, radii, key, { n = 5, steps = 5, tint = 0 } = {}) => put(body(spine(pts, radii, steps), (j, i, t) => {
    if (j === 0 || j >= steps - 2) return mix(mix(orange, pale, 0.65), white, 0.25 * hash(i, key));
    if (hash(key * 3.7 + j, Math.floor(i / 2)) > 0.72) return mix(white, pale, 0.35 + 0.35 * hash(i, j + key));
    return mix(mix(orange, dark, 0.25 * hash(i + key, j)), pale, tint + 0.12 * (t > 0.5 ? 1 : 0));
  }, n, { capStart: false }));
  const bowed = (a, b, lift) => [a, a.map((v, i) => (v + b[i]) / 2 + (i === 1 ? lift : 0)), b];

  // 歩脚：[付け根の角度, 向き, 長さの倍率, 長節の仰角]。膝を甲より高く上げ、足先で立つ
  const LEGS = [[40, 50, 1, 27], [68, 76, 1.02, 30], [98, 104, 0.98, 29], [126, 133, 0.9, 30]];
  const LEN = [0.018, 0.137, 0.043, 0.093, 0.06]; // 座節まで・長節・腕節・前節・指節
  for (const s of [-1, 1]) LEGS.forEach(([root, yaw0, k, up], q) => {
    const key = q * 5 + (s > 0 ? 1 : 40);
    const yaw = yaw0 + (hash(key) - 0.5) * 7; // 左右と前後で少しずつ違う向き
    const [rx, rz] = rim(root * RAD);
    const hip = [CX + rx * 0.72, CY - 0.012, s * rz * 0.72];
    const chain = (drop) => {
      const P = [hip];
      [[yaw, 8], [yaw, up + (hash(key, 2) - 0.5) * 5], [yaw, -14], [yaw, drop], [yaw, drop - 12]].forEach(([y, p], i) => P.push(go(P[i], dir(y, p, s), LEN[i] * k)));
      return P;
    };
    let [lo, hi] = [-89, -10]; // 足先が海底（y = 0）に届く前節の傾きを求める
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (chain(m).at(-1)[1] > 0) hi = m; else lo = m; }
    const P = chain(lo);
    const from = parts.length;
    seg([P[0], P[1]], [0.0066, 0.0062], key, { steps: 3 });
    seg(bowed(P[1], P[2], 0.004), [0.0062, 0.0066, 0.006], key + 1, { steps: 6 });
    seg([P[2], P[3]], [0.0056, 0.0064], key + 2, { steps: 3 });
    seg(bowed(P[3], P[4], 0.002), [0.0056, 0.005, 0.0045], key + 3, { steps: 5 });
    put(body(spine(bowed(P[4], P[5], 0.003).map((p, i) => (i === 1 ? go(p, dir(yaw, 0, s), 0.003) : p)), [0.0043, 0.0032, 0.0008], 4), (j) => (j > 1 ? mix(dark, 0x2a1a14, 0.5) : mix(pale, orange, 0.35)), 5));
    // 歩くときは、左1・右2・左3・右4 と、残りの4本を交互に踏み出す
    const total = LEN.reduce((a, b) => a + b, 0) * k;
    for (const g of parts.slice(from)) tags.push(() => tagLimb(g, (q + (s > 0 ? 0 : 1)) % 2 ? LIMB.LEG : LIMB.LEG_R, (p) => Math.min(1, Math.hypot(p.x - hip[0], p.z - hip[2]) / (total * 0.72))));
  });

  // 鋏脚：長節と掌節が長い。前へ出してひじを張り、はさみを下げて構える
  for (const s of [-1, 1]) {
    const key = s > 0 ? 71 : 93;
    const A0 = [CX + HL * 0.6, CY - 0.012, s * 0.024];
    const A1 = go(A0, dir(38, 6, s), 0.02);
    const A2 = go(A1, dir(36, 17, s), 0.187);
    const A3 = go(A2, dir(8, -4, s), 0.042);
    const hand = dir(-9, -27, s);
    const A4 = go(A3, hand, 0.155);
    seg([A0, A1], [0.0078, 0.0076], key, { steps: 3 });
    seg(bowed(A1, A2, 0.004), [0.0074, 0.0078, 0.0076], key + 1, { n: 6, steps: 7 });
    seg([A2, A3], [0.007, 0.0084], key + 2, { n: 6, steps: 3 });
    seg(bowed(A3, A4, 0.003), [0.0074, 0.0088, 0.0098], key + 3, { n: 6, steps: 7 });
    // 指：掌の 1/4 未満。不動指（下）と可動指（上）が、先で合わさる
    const down = new THREE.Vector3(...hand).cross(new THREE.Vector3(0, 0, 1)).normalize().toArray(); // 掌に直角で下の向き
    const finger = (o, bow, r) => put(body(spine([go(go(A4, hand, -0.006), down, o), go(go(A4, hand, 0.016), down, o + bow), go(go(A4, hand, 0.036), down, o * 0.2)], [r, r * 0.8, 0.0009], 4), (j) => (j > 1 ? white : mix(pale, white, 0.5)), 5));
    finger(0.0045, 0.0022, 0.0048);
    finger(-0.0048, -0.0036, 0.0042);
  }
  wound(parts);
  tags.forEach((f) => f());
  for (const g of parts) g.userData.photo = true; // 橙色が赤や黄に転ばないよう、陰影は明暗だけにする
  return parts;
}
