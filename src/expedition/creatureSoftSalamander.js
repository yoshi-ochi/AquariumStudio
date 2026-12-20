import * as THREE from 'three';
import { lump, mix } from './creatureKit.js';
import { finish, hash3, hull, leg, profile, spikes } from './creatureHerpKit.js';
import { line, strip, surfOf } from './creatureZone.js';

/**
 * オオサンショウウオ Andrias japonicus。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 全長を1、y=0 が足の裏、+X が頭。頭と胴は上下に平たく、尾は後ろの 2/3 が左右に平たい。
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 大きさ | 約 1.5 m（野生の最大は 1.36 m という記載もある） | Animal Diversity Web（Andrias_japonicus）・Wikipedia 英語版 |
 * | 体つき | 頭は幅広く平たい。目はとても小さく頭の上。前後のあしはほぼ同じ大きさ。尾は長く幅広い | Animal Diversity Web |
 * | 皮膚 | 茶と黒のまだら。小さないぼが多く、頭で目立つ。首と体の脇に大きなひだ。口は頭の幅いっぱい、吻は丸い | Wikipedia 英語版 |
 *
 * 推定（数値の出典が見つからない）：頭の幅（全長の 17%）、胴の太さ、あしの長さ、いぼの数。
 * 尾の長さと、尾の後ろ 2/3 が左右に平たいことは Gemini の調べ（AmphibiaWeb）で、出典は未確認。
 */
// x, 幅の広い高さ, 背まで, 腹まで, 半幅, 角の丸み
const BODY = profile([
  [-0.5, 0.062, 0.006, 0.006, 0.002], [-0.485, 0.06, 0.03, 0.026, 0.004, 1.1], [-0.45, 0.056, 0.05, 0.037, 0.006, 1.2], [-0.4, 0.052, 0.058, 0.04, 0.009, 1.25], [-0.34, 0.05, 0.055, 0.039, 0.014, 1.2], [-0.28, 0.048, 0.045, 0.039, 0.023, 1.1], [-0.23, 0.046, 0.038, 0.039, 0.035],
  [-0.18, 0.045, 0.036, 0.04, 0.047], [-0.12, 0.044, 0.037, 0.04, 0.056], [-0.04, 0.043, 0.039, 0.04, 0.062], [0.05, 0.043, 0.04, 0.04, 0.065], [0.13, 0.043, 0.039, 0.04, 0.063], [0.2, 0.042, 0.036, 0.038, 0.057], [0.245, 0.041, 0.033, 0.036, 0.056],
  [0.285, 0.04, 0.033, 0.035, 0.073], [0.33, 0.039, 0.033, 0.034, 0.085], [0.375, 0.037, 0.031, 0.032, 0.087], [0.415, 0.035, 0.028, 0.029, 0.08], [0.45, 0.033, 0.024, 0.025, 0.066], [0.475, 0.031, 0.019, 0.02, 0.047], [0.492, 0.03, 0.012, 0.013, 0.025], [0.5, 0.029, 0.003, 0.003, 0.006],
]);
const XS = [-0.5, -0.485, -0.46, -0.43, -0.4, -0.37, -0.34, -0.31, -0.28, -0.25, -0.22, -0.19, -0.16, -0.13, -0.1, -0.07, -0.04, -0.01, 0.02, 0.05, 0.08, 0.11, 0.14, 0.17, 0.2, 0.225, 0.25, 0.275, 0.3, 0.325, 0.35, 0.375, 0.4, 0.425, 0.447, 0.465, 0.48, 0.492, 0.5];
const HALF = [0, 22, 42, 60, 76, 92, 110, 135, 180];
const smoothNoise = (x, z) => Math.sin(x * 27 + 2.1 * Math.sin(z * 31 + 0.6)) * Math.sin(z * 36 + 2 * Math.sin(x * 19) + 0.7) + 0.45 * Math.sin(x * 52 + z * 47 + 1.3);

function salamander(c, { solid }) {
  const { belly } = c.colors;
  const brown = mix(c.colors.body, 0x4a4030, 0.35);
  const mark = mix(c.mark, brown, 0.22);
  const pale = mix(brown, 0x8a7456, 0.4);
  const skin = ({ x, y, z, deg, h }) => {
    const n = smoothNoise(x, z * 1.2 + y * 0.8) + (h - 0.5) * 0.35;
    if (deg > 128) return mix(belly, brown, 0.35 + h * 0.2);
    return n > 0.55 ? mark : n > 0.15 ? mix(mark, brown, 1 - (n - 0.15) / 0.4) : n < -0.8 ? mix(pale, brown, 0.3) : mix(brown, h > 0.5 ? pale : mark, Math.abs(h - 0.5) * 0.35);
  };
  // 体側のひだ：首から後ろあしまで、脇の下寄りがゆるく波打って張り出す
  const frill = (x) => (x > -0.15 && x < 0.27 ? Math.sin(((x + 0.15) / 0.42) * Math.PI) ** 0.5 : 0);
  const sk = hull(BODY, XS, HALF, skin, { shape: (q, x, deg) => {
    const a = Math.abs(deg);
    if (a > 80 && a < 125) q[2] *= 1 + 0.1 * frill(x) * (1 + 0.6 * Math.sin(x * 95 + (deg > 0 ? 0 : 1)));
    return q;
  } });
  const parts = [sk.geo];
  const S = surfOf(BODY);
  for (const s of [1, -1]) {
    // 目：とても小さく、まぶたが無い。頭の前寄りの側面
    parts.push(lump(solid, 0.0052, 0x14110e, new THREE.Matrix4().setPosition(sk.at(0.437, 47, s, -0.0012).p)), lump(solid, 0.0014, 0xe0ddd4, new THREE.Matrix4().setPosition(sk.at(0.4385, 45, s, 0.0036).p)));
    parts.push(lump(solid, 0.0024, 0x120e0a, new THREE.Matrix4().setPosition(sk.at(0.488, 45, s, 0).p))); // 鼻孔
    parts.push(line(S, [[0.497, 92], [0.47, 94], [0.43, 95], [0.385, 96], [0.345, 99]], 0.003, { hex: 0x1a130d, side: s, lift: 0.0012 })); // 頭の幅いっぱいの口
    parts.push(strip(S, [[0.262, 62], [0.256, 80], [0.258, 100], [0.265, 120]], [[0.254, 62], [0.246, 80], [0.248, 100], [0.257, 120]], { hex: mix(mark, brown, 0.25), side: s, lift: 0.0015 })); // 首のひだのかげ
    // 指は前4本・後ろ5本。短く、先に爪は無い
    const tone = (j, i) => ((i + j * 2) % 4 === 0 ? mark : (i + j) % 3 === 0 ? pale : brown);
    const toe = mix(brown, pale, 0.6);
    const sh = sk.at(0.185, 112, s, -0.016).p;
    parts.push(...leg(solid, [sh.toArray(), [0.172, 0.036, s * 0.092], [0.2, 0.011, s * 0.118]], [[0.024, 0.02], [0.021, 0.017], [0.015, 0.013]], tone, { n: 4, len: 0.036, spread: 120, dir: [1, s * 0.55], r: 0.0068, hex: toe, seg: 9, steps: 8, toeSeg: 6 }));
    const hip = sk.at(-0.15, 112, s, -0.014).p;
    parts.push(...leg(solid, [hip.toArray(), [-0.128, 0.037, s * 0.088], [-0.163, 0.011, s * 0.112]], [[0.026, 0.021], [0.022, 0.018], [0.015, 0.013]], tone, { n: 5, len: 0.038, spread: 140, dir: [0.75, s * 0.7], r: 0.0064, hex: toe, seg: 9, steps: 8, toeSeg: 6 }));
  }
  // いぼ：頭に多く、対になって並ぶ。背と脇にはまばら
  const warts = [];
  const wart = (x, deg, side, r) => { const { p, n } = sk.at(x, deg, side, -0.0008); warts.push({ p, n, len: r, w: r, h: r * 0.85, hex: hash3(x, deg, side) > 0.5 ? pale : mix(brown, mark, 0.4) }); };
  for (const s of [1, -1]) {
    for (let i = 0; i < 30; i++) { const h = [hash3(i, 1, 3), hash3(i, 5, 7), hash3(i, 9, 2)]; const x = 0.29 + h[0] * 0.185; const deg = 14 + h[1] * 70; wart(x, deg, s, 0.0034 + h[2] * 0.0022); wart(x - 0.009, deg + 3, s, 0.0034); }
    for (let i = 0; i < 26; i++) { const h = [hash3(i, 2, 8), hash3(i, 6, 1)]; wart(-0.14 + h[0] * 0.38, 20 + h[1] * 78, s, 0.0032 + h[1] * 0.0014); }
  }
  parts.push(spikes(warts));
  finish(parts);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}

export const salamanderKind = (c, helpers) => (c.kind === 'salamander' ? salamander(c, helpers) : null);
