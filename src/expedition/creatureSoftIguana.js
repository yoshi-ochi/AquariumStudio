import * as THREE from 'three';
import { lump, mix, at as place } from './creatureKit.js';
import { curve, finish, hash3, hull, leg, profile, spikes } from './creatureHerpKit.js';
import { diffPose } from './creaturePose.js';
import { lips, surfOf } from './creatureZone.js';
import { eyeRings } from './creatureCephKit.js';

/**
 * ウミイグアナ Amblyrhynchus cristatus（c.kind = 'iguana'）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 元の形は陸で4本のあしを張って立つ姿（全長1、+X が吻、y = 0 が地面）。泳ぐ姿（四肢を体側にたたむ）は
 * ずれを aPoseA・aPoseB に持たせ、uPose.x（0 陸 → 1 泳ぐ）で混ぜる。泳ぐ波は魚と同じ（mode 0）。動きは lifeIguana.js。
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 尾長／頭胴長 | 頭胴長 12〜56 cm・尾長 17〜84 cm（約 1.2〜1.5 倍）→ 尾は全長の 0.57 | Wikipedia「Marine iguana」 |
 * | 頭 | 吻は短く鈍い（陸のイグアナより丸い） | Animal Diversity Web・Reptile Database（属の特徴） |
 * | 頭の大きさ | 頭長は頭胴長の約 16〜17%、高さは頭長に近い（寸詰まりで厚い） | Miralles ら 2017 10.1093/zoolinnean/zlx007（Gemini の調べ。未確認） |
 * | 頭のうろこ | 円すい〜角すい形で盛り上がり、色は体と同じ黒〜暗灰 | BIOWEB（Gemini の調べ。本文を開けず未確認）。背の角すい形のうろこは ADW |
 * | 口 | 目より後ろまで開く。唇は厚く、小さな唇のうろこが片側 9〜12 枚並ぶ | 同上（未確認） |
 * | 鼻・耳 | 鼻孔は吻の先寄りで上〜外向き。鼓膜は縦長でくぼむ。鼓膜の下に大きな円いうろこは無い | 同上（未確認） |
 * | のど | 大きなのど袋は無い。弱いのどのひだがある | Reptile Database |
 * | 尾 | 左右に側扁する。泳ぐときのおもな推進力 | Animal Diversity Web・Wikipedia |
 * | 背 | うなじから尾まで、とげが1列 | Wikipedia。首の後ろが高く、頭の上に円すい状の鱗（Miralles ら 2017。Gemini の調べ、未確認） |
 * | 色 | 黒〜暗灰色。腹はやや淡い灰褐色。繁殖期のオスは赤や緑が出る。頭の塩の白は描かない（ユーザーの指示） | The Reptile Database・Gemini の調べ |
 * | 泳ぎ | 四肢を体側にたたみ、尾と胴を左右に波打たせる | 同上 |
 * | 陸 | 岩の上で日光浴して体を温める。あしを左右に張って体を支え、尾は地面につける | Wikipedia「Marine iguana」（姿勢の細部は推定） |
 * 推定：胴と頭の太さ、あしの長さと指（前後とも5本）、たてがみの本数、赤みと緑の入り方（控えめ）。
 */
const Y = 0.09; // 泳ぐ姿の体の中心の高さ（陸で立つときの胸の高さにそろえる）
// [x, 泳ぐ姿の中心のずれ, 背まで, 腹まで, 半幅, 丸み]
const BODY = [
  [-0.5, 0, 0.003, 0.003, 0.001, 1.2], [-0.42, 0, 0.017, 0.015, 0.005, 1.25], [-0.27, 0, 0.032, 0.027, 0.011, 1.25], [-0.12, 0, 0.041, 0.036, 0.02, 1.15], [0.01, 0, 0.045, 0.042, 0.033],
  [0.09, 0, 0.05, 0.05, 0.052], [0.19, 0, 0.058, 0.063, 0.074], [0.285, 0, 0.055, 0.058, 0.066],
  // 太い首 → 短く高い頭。吻は丸く急に落ちる
  [0.322, 0.003, 0.048, 0.055, 0.055], [0.358, 0.007, 0.044, 0.053, 0.047], [0.385, 0.01, 0.045, 0.053, 0.048], [0.405, 0.012, 0.049, 0.052, 0.054, 0.85], [0.425, 0.013, 0.052, 0.05, 0.054, 0.78],
  [0.447, 0.013, 0.053, 0.048, 0.05, 0.75], [0.467, 0.012, 0.05, 0.046, 0.045, 0.75], [0.483, 0.01, 0.043, 0.041, 0.039, 0.78], [0.493, 0.008, 0.032, 0.033, 0.031, 0.85], [0.5, 0.006, 0.015, 0.019, 0.018],
];
/** 陸で立つときの中心の高さ：尾は地面につき、胸と頭を持ち上げる */
const STAND = curve([[-0.5, 0.005], [-0.4, 0.019], [-0.27, 0.035], [-0.12, 0.058], [0.01, 0.074], [0.09, 0.084], [0.19, 0.099], [0.285, 0.113], [0.345, 0.136], [0.39, 0.157], [0.43, 0.168], [0.5, 0.158]]);
const XS = [-0.5, -0.49, -0.47, -0.44, -0.4, -0.36, -0.32, -0.28, -0.24, -0.2, -0.16, -0.12, -0.08, -0.04, 0, 0.04, 0.075, 0.11, 0.145, 0.18, 0.215, 0.25, 0.28, 0.305, 0.322, 0.332, 0.342, 0.352, 0.362, 0.374, 0.386, 0.397, 0.408, 0.419, 0.43, 0.441, 0.452, 0.462, 0.472, 0.481, 0.489, 0.495, 0.5];
const HALF = [0, 14, 30, 46, 62, 76, 90, 104, 118, 132, 146, 160, 172, 180];
const bell = (v, r) => Math.max(0, 1 - (v / r) ** 2);
/** のどの皮膚のたるみと横のひだ、目の上の張り出し */
const shape = (q, x, deg) => {
  const a = Math.abs(deg);
  const sag = bell(x - 0.38, 0.07) * bell(180 - a, 70);
  q[1] -= 0.04 * sag * (1 - 0.8 * bell(x - 0.338, 0.016)); // 横のひだの所はくびれる
  q[1] -= 0.014 * bell(x - 0.312, 0.022) * bell(180 - a, 60); // ひだの後ろのたるみ
  const fold = bell(a - 135, 75) * (bell(x - 0.342, 0.01) - 0.6 * bell(x - 0.326, 0.012));
  q[1] += 0.006 * fold;
  q[2] *= 1 - 0.09 * fold;
  const brow = bell(x - 0.45, 0.028) * bell(a - 40, 22);
  q[1] += 0.005 * brow;
  q[2] *= 1 + 0.09 * brow;
  return q;
};
const noise = (x, z) => Math.sin(x * 31 + 2.1 * Math.sin(z * 43 + 0.6)) * Math.sin(z * 49 + 2 * Math.sin(x * 23) + 0.7) + 0.45 * Math.sin(x * 71 + z * 63 + 1.3);

function build(solid, swim) {
  const black = 0x2c2c2a;
  const olive = 0x4a5444;
  const rust = 0x62402e;
  const grey = 0x55544e;
  const dark = 0x1a1a18;
  const P = profile(BODY.map(([x, d, ...rest]) => [x, swim ? Y + d : STAND(x), ...rest]));
  const sk = hull(P, XS, HALF, ({ x, z, deg, h }) => {
    // 首の横じわと、のどのひだの影
    if (deg > 62 && x > 0.3 && x < 0.37 && [0.318, 0.338, 0.358].some((w) => Math.abs(x - w - (deg - 100) * 0.00012) < 0.0046)) return dark;
    // 唇をふちどる小さな四角いうろこ（口の上下の列）
    if (x > 0.418 && ((deg > 90 && deg < 104) || (deg > 106 && deg < 120))) return Math.floor(x * 108) % 2 ? 0x5c5a50 : 0x34342f;
    if (deg > 100 && x > 0.33) return mix(0x46443d, 0x33322e, h); // のどは暗め
    if (deg > 120) return mix(0x6a665a, grey, h);
    if (x > 0.395) return mix(black, h > 0.6 ? 0x3a3934 : 0x1c1c1a, Math.abs(h - 0.5) * 1.3); // 頭は黒っぽい
    const n = noise(x, z * 1.3) + (h - 0.5) * 0.5;
    if (n > 0.8) return mix(rust, black, h * 0.4);
    if (n < -0.65) return mix(olive, black, h * 0.4);
    if (x < -0.05 && Math.sin(x * 52) > 0.6) return 0x1e1e1c;
    return mix(black, h > 0.5 ? grey : 0x141414, Math.abs(h - 0.5) * 0.8);
  }, { shape });
  const S = surfOf(P);
  const parts = [sk.geo];
  for (const s of [1, -1]) {
    // 小さめの暗い目（上は眉のうろこでおおわれる）
    const at = sk.at(0.451, 60, s, -0.0025);
    parts.push(eyeRings(at.p, at.n, [[0.0125, 0, 0x45443e], [0.0088, 0.0038, 0x4a3420], [0.0052, 0.0062, 0x0a0908]], { k: 9, glint: 0.0018 }));
    // 大きめの鼻孔（吻の先寄り、上と外を向く）
    const nose = sk.at(0.488, 44, s, -0.0006);
    parts.push(eyeRings(nose.p, nose.n, [[0.0094, 0, 0x2a2a27], [0.0068, 0.0028, 0x45443d], [0.0045, 0.0018, 0x040404]], { k: 8, stretch: 0.85 }));
    // くぼんだ縦長の鼓膜（ふちを盛り上げる）
    const ear = sk.at(0.399, 82, s, -0.0004);
    parts.push(eyeRings(ear.p, ear.n, [[0.012, 0, 0x2a2a27], [0.0092, 0.0022, 0x3c3b36], [0.0062, 0.0006, 0x0a0a09]], { k: 9, stretch: 0.62 }));
    const limb = (j, i) => ((j + i) % 5 === 0 ? grey : (j * 2 + i) % 7 === 0 ? olive : black);
    const toes = { n: 5, r: 0.0052, hex: black, claw: 0x8a867a, seg: 8, steps: 7 };
    // 指は地面の高さにそろう部品なので、泳ぐ姿では低い位置で作ってから持ち上げる
    const lift = swim ? Y - 0.065 : 0;
    const add = (root, pts, radii, o) => {
      const r = sk.at(root, 108, s, -0.02).p;
      r.y -= lift;
      for (const g of leg(solid, [r.toArray(), ...pts.map(([x, y, z]) => [x, y, s * z])], radii, limb, { ...toes, ...o })) {
        g.translate(0, lift, 0);
        parts.push(g);
      }
    };
    const f = { spread: swim ? 50 : 150, dir: swim ? [-1, s * 0.12] : [1, s * 0.5], len: 0.05 };
    const h = { spread: swim ? 50 : 140, dir: swim ? [-1, s * 0.12] : [0.55, s * 0.82], len: 0.068 };
    // 陸：ひじ・ひざを横へ張って立つ／泳ぐ：体側に沿わせて後ろへたたむ
    add(0.285, swim ? [[0.232, 0.032, 0.098], [0.15, 0.014, 0.09]] : [[0.232, 0.066, 0.132], [0.298, 0.011, 0.15]], [0.028, 0.019, 0.012], f);
    add(0.065, swim ? [[0.045, 0.028, 0.082], [-0.055, 0.015, 0.064]] : [[0.118, 0.06, 0.138], [0.028, 0.011, 0.168]], [0.033, 0.022, 0.013], h);
  }
  // 口は目より後ろまで開き、口角は少し下がる
  parts.push(lips(S, [[0.5, 105], [0.485, 105.5], [0.465, 105], [0.447, 104.5], [0.43, 105], [0.417, 113]], 0.0028, { hex: 0x070605 }));
  // 背のたてがみ（うなじが高く、尾へ低くなる）と、頭の上の円すい状の鱗
  const list = [];
  const put = (x, deg, s, len, w, h, hex, lean = -0.6) => { const { p, n } = sk.at(x, deg, s, -0.0015); list.push({ p, n, len, w, h, hex, lean }); };
  for (let i = 0; i < 54; i++) {
    const x = 0.394 - i * 0.0158;
    const h = x > 0.3 ? 0.042 - (x - 0.3) * 0.12 : Math.max(0.006, 0.026 + (x - 0.3) * 0.034);
    put(x, 0, 1, 0.0075, 0.0032, h * (i % 2 ? 0.82 : 1), i % 3 === 0 ? grey : 0x3a3a36);
  }
  const knob = [0x3a3a35, black, 0x232321, 0x42413a]; // 頭のうろこは体と同じ暗い色（白くしない）
  for (const s of [1, -1]) {
    // 吻から頭の後ろまで、不規則に並ぶ角すい形のうろこ（後ろほど大きい）
    [[0.49, 12], [0.488, 27], [0.479, 6], [0.478, 21], [0.474, 36], [0.466, 13], [0.464, 29], [0.455, 5], [0.453, 21], [0.442, 11], [0.44, 27], [0.431, 5], [0.428, 20], [0.424, 36], [0.416, 12], [0.412, 28], [0.404, 8]].forEach(([x, deg], i) => {
      const r = hash3(i, s + 3, 5);
      const k = 0.75 + 0.5 * Math.min(1, (0.495 - x) / 0.06);
      put(x, deg, s, 0.0074 * k, 0.0066 * k, (0.0085 + r * 0.006) * k, knob[(i * 3 + 1) % 4], -0.25);
    });
    for (let i = 0; i < 5; i++) put(0.436 + i * 0.0085, 42, s, 0.0054, 0.0046, 0.0062, knob[i % 4], -0.2); // 眉のうろこ
    // 鼓膜のまわりと頬の粒
    [[0.412, 72], [0.414, 90], [0.39, 96], [0.385, 76], [0.392, 63], [0.425, 80], [0.437, 88], [0.428, 66]].forEach(([x, deg], i) => put(x, deg, s, 0.0054, 0.0052, 0.0048, knob[i % 4], -0.3));
  }
  parts.push(spikes(list));
  return parts;
}

function iguana({ solid }) {
  const parts = build(solid, false);
  diffPose(parts, build(solid, true), 'aPoseB');
  // uPose.x に比例して泳ぐ姿へ移るように、途中の形（aPoseA）は半分のずれにする
  for (const g of parts) g.setAttribute('aPoseA', new THREE.Float32BufferAttribute(g.attributes.aPoseB.array.map((v) => v * 0.5), 3));
  finish(parts);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}

export const iguanaKind = (c, helpers) => (c.kind === 'iguana' ? { parts: iguana(helpers), mode: 0 } : null);
