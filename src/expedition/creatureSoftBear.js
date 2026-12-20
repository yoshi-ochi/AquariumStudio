import * as THREE from 'three';
import { body, loft, mix, rod, spine } from './creatureKit.js';
import { coreSections, skin } from './creatureSkin.js';
import { finish } from './creatureHerpKit.js';
import { bendHead, LIMB, setPose, tagLimb } from './creaturePose.js';
import { both, eye, line, oval, zoned } from './creatureZone.js';

/**
 * ホッキョクグマ Ursus maritimus（おとなのオス）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 全長（鼻先〜尾の先）をほぼ1、y=0 が足の裏、+X が頭。胴から首・頭・鼻先まで一枚の皮で作る。
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 大きさ | オスの鼻先〜尾の先は最大 2.5 m、肩の高さは最大 1.6 m | Animal Diversity Web（Ursus_maritimus） |
 * | 体つき | 肩のこぶが無い。ほかのクマより頭が小さく首が長い。前足は幅広い | 同上 |
 * | 色 | 毛は白〜黄み。足の裏にも毛がある | 同上 |
 *
 * 推定（数値の出典が見つからない）：胴の太さ、頭と首の長さ、脚の太さ、耳・尾・爪の大きさ。肩の高さは全長の 0.53（記載の最大どうしの比 0.64 は別の個体の値なので使っていない）。
 * 前足の幅 約 30 cm は Gemini の調べで、出典は未確認。
 */
const DEG = Math.PI / 180;
/** 体の芯：[x, y, 背まで, 腹まで, 半幅]。尻 → 鼻先 */
const CORE = [[-0.462, 0.4, 0.02, 0.03, 0.03], [-0.452, 0.39, 0.065, 0.08, 0.075], [-0.42, 0.385, 0.105, 0.125, 0.112], [-0.35, 0.385, 0.14, 0.155, 0.142], [-0.26, 0.385, 0.15, 0.165, 0.154], [-0.16, 0.38, 0.145, 0.172, 0.16],
  [-0.06, 0.378, 0.143, 0.17, 0.156], [0.04, 0.383, 0.143, 0.16, 0.145], [0.12, 0.396, 0.132, 0.148, 0.126], [0.19, 0.418, 0.112, 0.128, 0.104], [0.25, 0.444, 0.092, 0.104, 0.086], [0.305, 0.468, 0.08, 0.085, 0.075],
  [0.35, 0.486, 0.074, 0.074, 0.071], [0.39, 0.494, 0.07, 0.067, 0.07], [0.425, 0.49, 0.058, 0.06, 0.06], [0.452, 0.479, 0.043, 0.051, 0.044], [0.476, 0.47, 0.035, 0.043, 0.035], [0.494, 0.465, 0.028, 0.034, 0.029], [0.502, 0.462, 0.012, 0.016, 0.014]];
const US = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 16.5, 17, 17.5, 18];
const BLACK = 0x1c1a1a;

function bear(c, { solid }) {
  const fur = mix(c.colors.body, 0xc2b594, 0.42);
  const cream = mix(fur, 0xbfa878, 0.35);
  const shade = mix(fur, 0x8a7c5e, 0.4);
  const coat = (u, deg, h) => mix(mix(fur, cream, 0.35 + 0.35 * (deg / 180)), h > 0.5 ? 0xe2dccb : shade, Math.abs(h - 0.5) * 0.5);
  const sk = skin(coreSections(CORE));
  const S = (u, deg, side) => sk.at(u, side * deg * DEG).p;
  const core = [zoned(S, US, [{ n: 8, hex: (u, deg, h) => (u > 17 && deg < 112 ? BLACK : u > 15.5 ? mix(coat(u, deg, h), 0x8a8074, 0.22) : coat(u, deg, h)) }])];
  const eps = 0.05;
  for (const s of [1, -1]) {
    core.push(...eye(solid, S, 14.15, 62, 0.0078, { hex: 0x17120f, side: s, sink: 0.3, eps }));
    core.push(oval(S, { u: 14.15, deg: 62, ru: 0.27, rd: 8.5, hex: 0x3a342f, side: s, n: 8, lift: 0.0012, eps })); // 黒い皮膚の見える目のふち
    core.push(line(S, [[17.2, 134], [16.6, 130], [15.6, 124], [14.7, 116]], [0.003, 0.0042, 0.0042, 0.002], { hex: 0x2a2422, side: s, eps }));
    // 耳：小さく丸い
    const e = sk.at(12.25, s * 44 * DEG, -0.004);
    const ear = solid(new THREE.SphereGeometry(1, 8, 5).scale(0.009, 0.026, 0.021), fur, new THREE.Matrix4().makeRotationX(s * 0.55).setPosition(e.p.clone().add(new THREE.Vector3(0, 0.014, s * 0.006))));
    core.push(ear, solid(new THREE.SphereGeometry(1, 6, 4).scale(0.005, 0.016, 0.013), mix(shade, 0x5a4a3c, 0.35), new THREE.Matrix4().makeRotationX(s * 0.55).setPosition(e.p.clone().add(new THREE.Vector3(0.0065, 0.013, s * 0.006)))));
  }
  const tail = body(spine([[-0.425, 0.43, 0], [-0.462, 0.4, 0], [-0.478, 0.35, 0]], [[0.03, 0.028], [0.022, 0.022], [0.007, 0.008]], 4), () => cream, 7);
  // 首を下ろす姿勢（水や地面のにおいをかぐ）：肩の前から曲げる
  const dip = bendHead(0.13, 0.42, -46 * DEG, (p) => { const t = Math.min(1, Math.max(0, (p.x - 0.1) / 0.22)); return t * t * (3 - 2 * t); });

  const limbs = [];
  const limb = (parts, kind, top) => limbs.push(...parts.map((g) => [g, kind, (p) => Math.min(1, Math.max(0, (top - p.y) / top))]));
  /** 足：幅の広い丸い足先（前足は水をかく櫂になる）、毛におおわれた指5本と短い爪 */
  const paw = (x, z, s, len, wide) => {
    const P = [[-len * 0.42, 0.012, 0.024, 0.55], [-len * 0.25, 0.024, 0.03, 0.8], [0, 0.03, 0.034, 0.95], [len * 0.3, 0.027, 0.029, 1], [len * 0.48, 0.02, 0.021, 0.9]];
    const ring = P.map(([dx, cy, h, w]) => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return [x + dx, Math.max(0, cy + Math.cos(a) * h), z + Math.sin(a) * wide * w]; }));
    const out = [loft(ring, (j, i) => ((i + j) % 3 ? fur : cream))];
    for (let k = 0; k < 5; k++) {
      const f = (k - 2) / 2;
      const q = [x + len * (0.47 - 0.1 * f * f), 0.017, z + f * wide * 0.78];
      out.push(solid(new THREE.IcosahedronGeometry(1, 0).scale(len * 0.18, 0.0175, wide * 0.23), fur, new THREE.Matrix4().setPosition(...q)));
      out.push(rod(solid, 0.0042, 0.0008, [q[0] + len * 0.12, 0.017, q[2]], [q[0] + len * 0.27, 0.005, q[2]], BLACK, 3));
    }
    return out;
  };
  for (const s of [1, -1]) {
    const hex = (j, i) => ((i * 3 + j * 5) % 7 === 0 ? cream : (i + j) % 5 === 0 ? mix(fur, shade, 0.25) : fur);
    const fore = [body(spine([[0.07, 0.43, s * 0.062], [0.076, 0.33, s * 0.094], [0.062, 0.21, s * 0.1], [0.078, 0.1, s * 0.098], [0.09, 0.03, s * 0.098]], [[0.06, 0.04], [0.085, 0.052], [0.06, 0.05], [0.047, 0.044], [0.045, 0.046]], 8), hex, 10), ...paw(0.108, s * 0.098, s, 0.125, 0.057)];
    const hind = [body(spine([[-0.335, 0.43, s * 0.068], [-0.325, 0.32, s * 0.095], [-0.308, 0.21, s * 0.1], [-0.36, 0.1, s * 0.096], [-0.36, 0.03, s * 0.096]], [[0.08, 0.045], [0.108, 0.06], [0.073, 0.053], [0.046, 0.042], [0.046, 0.044]], 8), hex, 10), ...paw(-0.328, s * 0.096, s, 0.14, 0.052)];
    // 歩くときは対角のあしが一緒に出る
    limb(fore, s > 0 ? LIMB.LEG : LIMB.LEG_R, 0.36);
    limb(hind, s > 0 ? LIMB.LEG_R : LIMB.LEG, 0.36);
  }
  const parts = [...core, tail, ...limbs.map(([g]) => g)];
  finish(parts);
  for (const g of core) setPose(g, 'aPoseA', dip);
  for (const [g, kind, w] of limbs) tagLimb(g, kind, w);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}

export const bearKind = (c, helpers) => (c.kind === 'bear' ? bear(c, helpers) : null);
