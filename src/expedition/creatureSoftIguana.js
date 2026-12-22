import { lump, mix, at as place } from './creatureKit.js';
import { finish, hash3, hull, leg, profile, spikes } from './creatureHerpKit.js';
import { lips, surfOf } from './creatureZone.js';
import { eyeRings } from './creatureCephKit.js';

/**
 * ウミイグアナ Amblyrhynchus cristatus（c.kind = 'iguana'）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 泳ぐ姿（四肢を体側にたたみ、左右に平たい尾と胴をくねらせる）。全長1、+X が吻、y = 0 が体の中心。泳ぎ方は魚と同じ（mode 0）。
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 尾長／頭胴長 | 頭胴長 12〜56 cm・尾長 17〜84 cm（約 1.2〜1.5 倍）→ 尾は全長の 0.57 | Wikipedia「Marine iguana」 |
 * | 頭 | 吻は短く鈍い（陸のイグアナより丸い）。頭長は頭胴長の約 0.2 | Animal Diversity Web（Amblyrhynchus_cristatus）・BIOWEB（同上） |
 * | 尾 | 左右に側扁する。泳ぐときのおもな推進力 | Animal Diversity Web・Wikipedia |
 * | 背 | うなじから尾まで、とげが1列 | Wikipedia。首の後ろが高く、頭の上に円すい状の鱗（Miralles ら 2017。Gemini の調べ、未確認） |
 * | 色 | 黒〜暗灰色。頭の上は塩で白い。腹はやや淡い灰褐色。繁殖期のオスは赤や緑が出る | The Reptile Database・Gemini の調べ |
 * | 泳ぎ | 四肢を体側にたたみ、尾と胴を左右に波打たせる | 同上 |
 * 推定：胴と頭の太さ、あしの長さと指（前後とも5本）、たてがみの本数、赤みと緑の入り方（控えめ）。
 */
const Y = 0.065; // 作るときの体の中心の高さ（指が y≈0 にそろう部品を使うため。最後に下げて中心を 0 にする）
const BODY = [
  [-0.5, Y, 0.003, 0.003, 0.001, 1.2], [-0.42, Y, 0.017, 0.015, 0.005, 1.25], [-0.27, Y, 0.032, 0.027, 0.011, 1.25], [-0.12, Y, 0.041, 0.036, 0.02, 1.15], [0.01, Y, 0.045, 0.042, 0.033],
  [0.09, Y, 0.05, 0.05, 0.052], [0.19, Y, 0.058, 0.063, 0.074], [0.285, Y, 0.055, 0.058, 0.066], [0.345, Y + 0.005, 0.039, 0.042, 0.041], [0.39, Y + 0.011, 0.049, 0.047, 0.052],
  [0.43, Y + 0.015, 0.054, 0.043, 0.053, 0.82], [0.468, Y + 0.013, 0.049, 0.039, 0.045, 0.75], [0.492, Y + 0.01, 0.036, 0.031, 0.033, 0.8], [0.5, Y + 0.007, 0.013, 0.015, 0.016],
];
const XS = [-0.5, -0.49, -0.47, -0.44, -0.4, -0.36, -0.32, -0.28, -0.24, -0.2, -0.16, -0.12, -0.08, -0.04, 0, 0.04, 0.075, 0.11, 0.145, 0.18, 0.215, 0.25, 0.28, 0.31, 0.335, 0.355, 0.375, 0.395, 0.415, 0.435, 0.453, 0.47, 0.484, 0.494, 0.5];
const HALF = [0, 14, 30, 46, 62, 76, 90, 104, 118, 135, 152, 166, 180];
const noise = (x, z) => Math.sin(x * 31 + 2.1 * Math.sin(z * 43 + 0.6)) * Math.sin(z * 49 + 2 * Math.sin(x * 23) + 0.7) + 0.45 * Math.sin(x * 71 + z * 63 + 1.3);

function iguana({ solid }) {
  const black = 0x2c2c2a;
  const olive = 0x4a5444;
  const rust = 0x62402e;
  const grey = 0x55544e;
  const salt = 0xbcb8ac;
  const P = profile(BODY);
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
    // たたんだあし：付け根から後ろへ沿わせる
    const limb = (j, i) => ((j + i) % 5 === 0 ? grey : (j * 2 + i) % 7 === 0 ? olive : black);
    const toes = { n: 5, spread: 50, dir: [-1, s * 0.12], r: 0.0052, hex: black, claw: 0x8a867a, seg: 8, steps: 7 };
    const sh = sk.at(0.29, 110, s, -0.02).p;
    parts.push(...leg(solid, [sh.toArray(), [0.232, 0.032, s * 0.098], [0.15, 0.014, s * 0.09]], [0.027, 0.018, 0.012], limb, { ...toes, len: 0.05, gait: false }));
    const hip = sk.at(0.085, 110, s, -0.02).p;
    parts.push(...leg(solid, [hip.toArray(), [0.045, 0.028, s * 0.082], [-0.055, 0.015, s * 0.064]], [0.03, 0.02, 0.012], limb, { ...toes, len: 0.068, gait: false }));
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
  finish(parts);
  parts.forEach((g) => { g.translate(0, -Y, 0); g.userData.photo = true; });
  return parts;
}

export const iguanaKind = (c, helpers) => (c.kind === 'iguana' ? { parts: iguana(helpers), mode: 0 } : null);
