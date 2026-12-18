import * as THREE from 'three';
import { mix, lump, basis, wound } from './creatureKit.js';
import { skin, skinLoft, coreSections } from './creatureSkin.js';
import { leg, hash } from './creatureSoftHerp.js';

/**
 * イリエワニ（c.kind = 'croc'）。全長を1、+X が頭、y=0 が地面。腹を地面につけて伏せる姿勢。
 *
 * 尾の先から吻の先まで、一枚の皮で作る（creatureSkin）。口の合わせ目は皮を左右から彫って作る。
 *
 * 体のつくり：
 *   頭は大きく、吻は幅が広め（長さは付け根の幅の約2倍）。目の前から吻の中央へ1対の隆起が走る。
 *   目と鼻孔は頭の上に盛り上がり、体を沈めても水面に出る。頭のすぐ後ろに大きな鱗板が無い（イリエワニの特徴）。
 *   うなじに大きな鱗板が4枚。背の鱗板（骨の板）は楕円で小さく、すき間があり、横の列が16〜17列並ぶ。
 *   尾は全長の半分で、左右に平たい。付け根では鱗板の峰が2列、後ろ半分で1列にまとまる。
 *   脚は短く、体の脇から横へ出る。前足の指は5本、後ろ足の指は4本で水かきがある。
 * 色：背はオリーブ色〜灰褐色、脇は黄みがかって黒い斑がまだらに入り、尾には暗い帯。腹は黄白色
 */
const D = Math.PI / 180;
const CORE = [
  [-0.5, 0.034, 0.004, 0.004, 0.002], [-0.43, 0.034, 0.022, 0.018, 0.006], [-0.33, 0.036, 0.03, 0.024, 0.012], [-0.22, 0.04, 0.036, 0.03, 0.022], [-0.12, 0.046, 0.042, 0.038, 0.036], // 尾（左右に平たい）
  [-0.03, 0.054, 0.046, 0.046, 0.054, 0.55, 0.85], [0.06, 0.06, 0.052, 0.052, 0.068, 0.55, 0.85], [0.15, 0.06, 0.052, 0.052, 0.07, 0.55, 0.85], [0.23, 0.054, 0.046, 0.046, 0.06, 0.55, 0.85], // 腰〜肩（幅が高さより広い）
  [0.3, 0.048, 0.04, 0.04, 0.05, 0.5, 0.85], [0.35, 0.042, 0.034, 0.034, 0.046, 0.45, 0.75], [0.385, 0.04, 0.033, 0.032, 0.044, 0.45, 0.75], // 首〜頭骨（頭頂は平ら）〜目（盛り上がる）
  [0.415, 0.034, 0.021, 0.027, 0.036, 0.5, 0.8], [0.45, 0.03, 0.016, 0.023, 0.028, 0.5, 0.8], [0.48, 0.03, 0.018, 0.023, 0.026, 0.5, 0.8], // 吻（平たい）〜鼻のこぶ
  [0.495, 0.028, 0.012, 0.018, 0.018], [0.5, 0.026, 0.003, 0.004, 0.004],
];
const JAW = 10.6; // あごの関節（目の後ろ）。ここから前に口の合わせ目が走る

function croc(c, { solid }) {
  const { body: olive, belly } = c.colors;
  const dark = mix(olive, 0x101010, 0.55);
  const flank = mix(olive, belly, 0.28);
  const sk = skin(coreSections(CORE), { sub: 2, zScale: (u, k) => (u > JAW && k === 4 ? 0.9 : 1) }); // 口の合わせ目を彫る
  const parts = [skinLoft(sk, (u, k, j, i) => {
    if (u > JAW && k === 4) return 0x2a2a1e; // 口の合わせ目の影
    if (k >= 6) return belly;
    if (k === 5) return u > JAW ? belly : mix(belly, olive, 0.25);
    const h = hash(j, i);
    if (u < 4.6 && k >= 2) return Math.floor(u * 1.7) % 2 ? mix(dark, olive, 0.25) : flank; // 尾の帯
    if (u > 9.6) return k <= 2 ? (h < 0.25 ? dark : olive) : mix(olive, belly, 0.3); // 頭
    if (k >= 3) return h < 0.3 ? dark : h < 0.6 ? flank : mix(olive, belly, 0.14); // 脇：黄みの地に黒い斑
    return h < 0.3 ? dark : olive;
  })];
  /** 鱗板：面に立つ低い四角すい。len 前後、h 高さ、w 左右 */
  const scute = (u, a, len, h, w, hex) => {
    const q = sk.at(u, a, -0.001);
    return solid(new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0).scale(len, h, w), hex, basis(q.p.toArray(), q.n.toArray(), [1, 0, 0]));
  };
  for (const s of [-1, 1]) {
    for (let u = 4.5; u < 8.5; u += 0.33) for (const a of [11, 34]) parts.push(scute(u, s * a * D, 0.012, 0.007, 0.01, (Math.round(u * 3) + a) % 2 ? dark : olive)); // 背の鱗板
    for (const a of [14, 40]) parts.push(scute(9.25, s * a * D, 0.016, 0.009, 0.013, olive)); // うなじの4枚
    for (let u = 4.3; u > 2.4; u -= 0.3) parts.push(scute(u, s * 20 * D, 0.012, 0.016, 0.004, Math.floor(u * 1.7) % 2 ? dark : olive)); // 尾の付け根：峰が2列
    // 歯：上あごのふちから下へ、下あごのふちから上へ、互い違いに
    for (let u = 11.2, n = 0; u < 15.2; u += 0.36, n++) {
      const up = n % 2 === 0;
      const q = sk.at(u, s * (up ? 86 : 104) * D, 0.001);
      parts.push(solid(new THREE.ConeGeometry(0.0028, 0.011, 3), 0xf2eede, basis(q.p.toArray(), [0, up ? -1 : 1, 0], [1, 0, 0])));
    }
    // 目：頭の上の盛り上がりに、黄緑の目と縦長の瞳
    const e = sk.at(11.15, s * 36 * D, 0);
    parts.push(lump(solid, 0.0085, 0xb4ac3c, new THREE.Matrix4().setPosition(e.p)));
    parts.push(solid(new THREE.SphereGeometry(1, 4, 3).scale(0.0022, 0.006, 0.003), 0x101008, new THREE.Matrix4().setPosition(e.p.clone().addScaledVector(e.n, 0.007))));
    const n = sk.at(14.3, s * 22 * D, 0.001); // 鼻孔
    parts.push(lump(solid, 0.003, 0x1a1a12, new THREE.Matrix4().setPosition(n.p)));
    const limb = (j, i) => (hash(j + 3, i) < 0.35 ? dark : mix(olive, dark, 0.2));
    const sh = sk.at(8.2, s * 112 * D, -0.018).p;
    parts.push(...leg(solid, [sh.toArray(), [0.215, 0.05, s * 0.115], [0.265, 0.01, s * 0.128]], [0.026, 0.021, 0.014], limb, { n: 5, len: 0.034, spread: 120, dir: [1, s * 0.4], r: 0.005, hex: olive, claw: 0x2a2a20 }));
    const hip = sk.at(5.2, s * 112 * D, -0.02).p;
    parts.push(...leg(solid, [hip.toArray(), [0.04, 0.056, s * 0.118], [-0.02, 0.01, s * 0.132]], [0.034, 0.027, 0.016], limb, { n: 4, len: 0.05, spread: 95, dir: [0.8, s * 0.6], r: 0.006, hex: olive, claw: 0x2a2a20 }));
  }
  for (let u = 2.3; u > 0.4; u -= 0.3) parts.push(scute(u, 0, 0.014, 0.01 + u * 0.004, 0.003, Math.floor(u * 1.7) % 2 ? dark : olive)); // 尾の後ろ半分：峰が1列
  return wound(parts);
}

export const crocKind = (c, helpers) => (c.kind === 'croc' ? croc(c, helpers) : null);
