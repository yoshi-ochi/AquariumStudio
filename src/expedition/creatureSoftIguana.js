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
 * | 頭 | 吻は短く鈍い（陸のイグアナより丸い）。頭長は頭胴長の約 0.2 | Animal Diversity Web（Amblyrhynchus_cristatus）・BIOWEB（同上） |
 * | 尾 | 左右に側扁する。泳ぐときのおもな推進力 | Animal Diversity Web・Wikipedia |
 * | 背 | うなじから尾まで、とげが1列 | Wikipedia。首の後ろが高く、頭の上に円すい状の鱗（Miralles ら 2017。Gemini の調べ、未確認） |
 * | 色 | 黒〜暗灰色。頭の上は塩で白い。腹はやや淡い灰褐色。繁殖期のオスは赤や緑が出る | The Reptile Database・Gemini の調べ |
 * | 泳ぎ | 四肢を体側にたたみ、尾と胴を左右に波打たせる | 同上 |
 * | 陸 | 岩の上で日光浴して体を温める。あしを左右に張って体を支え、尾は地面につける | Wikipedia「Marine iguana」（姿勢の細部は推定） |
 * 推定：胴と頭の太さ、あしの長さと指（前後とも5本）、たてがみの本数、赤みと緑の入り方（控えめ）。
 */
const Y = 0.09; // 泳ぐ姿の体の中心の高さ（陸で立つときの胸の高さにそろえる）
// [x, 泳ぐ姿の中心のずれ, 背まで, 腹まで, 半幅, 丸み]
const BODY = [
  [-0.5, 0, 0.003, 0.003, 0.001, 1.2], [-0.42, 0, 0.017, 0.015, 0.005, 1.25], [-0.27, 0, 0.032, 0.027, 0.011, 1.25], [-0.12, 0, 0.041, 0.036, 0.02, 1.15], [0.01, 0, 0.045, 0.042, 0.033],
  [0.09, 0, 0.05, 0.05, 0.052], [0.19, 0, 0.058, 0.063, 0.074], [0.285, 0, 0.055, 0.058, 0.066], [0.345, 0.005, 0.039, 0.042, 0.041], [0.39, 0.011, 0.049, 0.047, 0.052],
  [0.43, 0.015, 0.054, 0.043, 0.053, 0.82], [0.468, 0.013, 0.049, 0.039, 0.045, 0.75], [0.492, 0.01, 0.036, 0.031, 0.033, 0.8], [0.5, 0.007, 0.013, 0.015, 0.016],
];
/** 陸で立つときの中心の高さ：尾は地面につき、胸と頭を持ち上げる */
const STAND = curve([[-0.5, 0.005], [-0.4, 0.019], [-0.27, 0.035], [-0.12, 0.058], [0.01, 0.074], [0.09, 0.084], [0.19, 0.099], [0.285, 0.113], [0.345, 0.136], [0.39, 0.157], [0.43, 0.168], [0.5, 0.158]]);
const XS = [-0.5, -0.49, -0.47, -0.44, -0.4, -0.36, -0.32, -0.28, -0.24, -0.2, -0.16, -0.12, -0.08, -0.04, 0, 0.04, 0.075, 0.11, 0.145, 0.18, 0.215, 0.25, 0.28, 0.31, 0.335, 0.355, 0.375, 0.395, 0.415, 0.435, 0.453, 0.47, 0.484, 0.494, 0.5];
const HALF = [0, 14, 30, 46, 62, 76, 90, 104, 118, 135, 152, 166, 180];
const noise = (x, z) => Math.sin(x * 31 + 2.1 * Math.sin(z * 43 + 0.6)) * Math.sin(z * 49 + 2 * Math.sin(x * 23) + 0.7) + 0.45 * Math.sin(x * 71 + z * 63 + 1.3);

function build(solid, swim) {
  const black = 0x2c2c2a;
  const olive = 0x4a5444;
  const rust = 0x62402e;
  const grey = 0x55544e;
  const salt = 0xbcb8ac;
  const P = profile(BODY.map(([x, d, ...rest]) => [x, swim ? Y + d : STAND(x), ...rest]));
  const sk = hull(P, XS, HALF, ({ x, z, deg, h }) => {
    if (x > 0.39 && x < 0.47 && deg < 42) return h > 0.74 ? salt : h > 0.45 ? grey : black; // 頭の上：塩の白
    if (deg > 120) return mix(0x6a665a, grey, h);
    const n = noise(x, z * 1.3) + (h - 0.5) * 0.5;
    if (n > 0.8) return mix(rust, black, h * 0.4);
    if (n < -0.65) return mix(olive, black, h * 0.4);
    if (x < -0.05 && Math.sin(x * 52) > 0.6) return 0x1e1e1c;
    return mix(black, h > 0.5 ? grey : 0x141414, Math.abs(h - 0.5) * 0.8);
  });
  const S = surfOf(P);
  const parts = [sk.geo];
  for (const s of [1, -1]) {
    const at = sk.at(0.446, 58, s, -0.004);
    parts.push(eyeRings(at.p, at.n, [[0.0165, 0, grey], [0.012, 0.007, 0x8a6a3a], [0.007, 0.011, 0x0a0908]], { k: 9, glint: 0.0022 }));
    parts.push(lump(solid, 0.0038, 0x0e0d0c, place(...sk.at(0.488, 36, s, -0.001).p.toArray())));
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
  parts.push(lips(S, [[0.499, 100], [0.482, 106], [0.455, 108], [0.425, 108], [0.4, 104]], 0.0034, { hex: 0x0e0c0a }));
  // 背のたてがみ（うなじが高く、尾へ低くなる）と、頭の上の円すい状の鱗
  const list = [];
  const put = (x, deg, s, len, w, h, hex, lean = -0.6) => { const { p, n } = sk.at(x, deg, s, -0.0015); list.push({ p, n, len, w, h, hex, lean }); };
  for (let i = 0; i < 54; i++) {
    const x = 0.398 - i * 0.0158;
    const h = x > 0.3 ? 0.042 - (x - 0.3) * 0.12 : Math.max(0.006, 0.026 + (x - 0.3) * 0.034);
    put(x, 0, 1, 0.0075, 0.0032, h * (i % 2 ? 0.82 : 1), i % 3 === 0 ? grey : 0x3a3a36);
  }
  for (const s of [1, -1]) for (let i = 0; i < 18; i++) {
    const r = [hash3(i, 3, 1), hash3(i, 7, 5), hash3(i, 2, 9)];
    put(0.402 + r[0] * 0.075, 4 + r[1] * 36, s, 0.0075, 0.0068, 0.006 + r[2] * 0.007, r[2] > 0.72 ? salt : grey, -0.2);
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
