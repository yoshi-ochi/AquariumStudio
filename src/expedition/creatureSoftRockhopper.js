import * as THREE from 'three';
import { blade, mix } from './creatureKit.js';
import { curve } from './creatureHerpKit.js';
import { both, eye, line, onSurf, oval } from './creatureZone.js';

/**
 * ミナミイワトビペンギン（Eudyptes chrysocome）。参照なし型：写真をなぞらず、記載の文と数値から作る（2026-12-20、第36弾）。
 * 姿勢・翼・足の組み立ては creatureSoftPenguin.js と共通。体の面 S(u, 角度, 側)：u は断面の番号（0 尾の先 → 20 くちばしの先）。
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 大きさ | 全長 約 55 cm・約 2.5 kg | Animal Diversity Web（Eudyptes chrysocome） |
 * | 色 | 上は青みがかった黒、下は白。まゆの黄色い羽が頭の脇へ伸びる。頭の上には黒いとがった羽 | 同上 |
 * | 翼・足・目 | 翼は細く硬い。短い足は体の後ろ寄り。目は小さい | 同上 |
 * | 口もと・目・足 | くちばしのきわは細い黒の皮膚（桃色ならヒガシイワトビ）。くちばしは橙赤、目は鮮やかな赤、足は桃色 | New Zealand Birds Online（western rockhopper penguin） |
 * | 飾り羽 | 眉の黄色い線は目の後ろで長い房になって垂れる。黒い後頭の羽が左右をつなぐ | 同上 |
 * 推定（数値の出典が見つからない）：体の太さ、黒と白の境の高さ、飾り羽の本数（片側9本）と長さ（立った高さの 8〜13%）、くちばしの長さと太さ。
 */
const BLACK = 0x17191e;
const WHITE = 0xe2e2de;
const YELLOW = 0xe9cf3c;
const BILL = 0xb4552c;
const step = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => +(a + i * d).toFixed(3));

/** 立った高さ1の断面 [背x, 背y, 腹x, 腹y, 半幅]：ずんぐりした体に大きめの頭、短く太いくちばし */
const SECTIONS = [[-0.205, 0.02, -0.205, 0.012, 0.008], [-0.145, 0.075, -0.13, 0.02, 0.052], [-0.158, 0.14, -0.02, 0.035, 0.11], [-0.172, 0.22, 0.09, 0.09, 0.163], [-0.176, 0.31, 0.16, 0.2, 0.193],
  [-0.173, 0.4, 0.186, 0.325, 0.2], [-0.163, 0.49, 0.184, 0.45, 0.19], [-0.147, 0.575, 0.163, 0.555, 0.17], [-0.126, 0.65, 0.137, 0.638, 0.147], [-0.106, 0.715, 0.113, 0.706, 0.123],
  [-0.092, 0.77, 0.099, 0.757, 0.106], [-0.086, 0.82, 0.096, 0.795, 0.098], [-0.08, 0.868, 0.1, 0.821, 0.094], [-0.057, 0.915, 0.107, 0.838, 0.092], [-0.013, 0.95, 0.114, 0.848, 0.089],
  [0.036, 0.956, 0.122, 0.852, 0.081], [0.077, 0.936, 0.131, 0.853, 0.063], [0.105, 0.908, 0.141, 0.853, 0.037], [0.142, 0.898, 0.16, 0.848, 0.0265], [0.176, 0.876, 0.18, 0.843, 0.0185], [0.198, 0.842, 0.197, 0.836, 0.005]];

const edge = curve([[0, 108], [1.4, 108], [2.6, 92], [5, 82], [8, 77], [9.6, 80], [10.4, 92], [10.9, 116], [11.2, 146], [11.4, 180], [20, 180]]); // 頭とのどは黒く、のどの下でまっすぐ白に切り替わる
const speck = (hex, k) => (u, deg, h) => (h > 0.8 ? mix(hex, 0xffffff, k) : h < 0.15 ? mix(hex, 0x000000, k * 1.6) : hex);

/** 飾り羽1本：根もと p から、向き d へ伸び、先ほど垂れる細い羽根 */
function plume(p, d, len, w, droop, hex, steps = [0, 0.35, 0.7, 1]) {
  const dir = new THREE.Vector3(...d).normalize();
  const pts = steps.map((t) => p.clone().addScaledVector(dir, len * t).add(new THREE.Vector3(0, -droop * len * t * t, 0)).toArray());
  return blade(pts, steps.length > 3 ? [w * 0.7, w, w * 0.75, w * 0.12] : [w, w * 0.8, w * 0.1], 0.0016, [0.25, 1, 0.1], (j) => (typeof hex === 'function' ? hex(j) : hex));
}

export const ROCKHOPPER = {
  sections: SECTIONS,
  us: [...new Set([...step(0, 10, 0.5), ...step(10.25, 12, 0.25), ...step(12.5, 17, 0.5), 17.5, 18, 18.6, 19.2, 19.6, 20, 10.9, 11.1, 11.2, 11.4])].sort((a, b) => a - b),
  zones: (back) => {
    const top = mix(back, 0x27303c, 0.45);
    const bill = (u, h) => mix(BILL, u > 19 ? 0x8a3c22 : 0xc8683a, h * 0.5);
    const coat = (u, deg, h) => (u > 17.2 ? bill(u, h) : u > 11.4 ? speck(BLACK, 0.05)(u, deg, h) : speck(mix(top, BLACK, Math.max(0, (u - 9) / 3)), 0.07)(u, deg, h));
    return [{ n: 6, to: (u) => Math.min(edge(u), 150), hex: coat }, { n: 1, to: edge, hex: coat }, { n: 5, hex: speck(WHITE, 0.03) }];
  },
  deco: (S, solid) => both((s) => {
    const out = [];
    out.push(oval(S, { u: 15.1, deg: 85, ru: 0.36, rd: 12, hex: 0xb02a1e, side: s, n: 10, lift: 0.0026, eps: 0.05 })); // 赤い目
    out.push(...eye(solid, S, 15.1, 85, 0.0085, { hex: 0x16090a, side: s, sink: 0.3, eps: 0.05 }));
    out.push(line(S, [[17.25, 108], [18, 112], [18.8, 116], [19.5, 112]], 0.003, { hex: 0x5a2414, side: s, lift: 0.0016, eps: 0.05 })); // くちばしの合わせ目
    out.push(line(S, [[17.2, 150], [17.25, 118], [17.1, 96]], 0.006, { hex: 0x0d0d10, side: s, lift: 0.0014, eps: 0.05 })); // くちばしのきわの黒い皮膚（桃色はヒガシイワトビの特徴）
    // まゆの細い黄色い線：くちばしの後ろから目の上を通って、後ろの飾り羽へ続く
    out.push(line(S, [[16.75, 60], [16.1, 58], [15.4, 60], [14.7, 63], [14, 66]], [0.005, 0.009, 0.011, 0.013, 0.015], { hex: YELLOW, side: s, lift: 0.0032, eps: 0.05 }));
    // 飾り羽：目の後ろから、後ろ横へ広がって先が垂れる
    for (let k = 0; k < 9; k++) {
      const f = k / 8;
      const { p } = onSurf(S, 14.5 - f * 0.9, 58 + f * 22, s, -0.002, 0.05);
      const len = 0.085 + 0.045 * Math.sin((0.15 + f * 0.8) * Math.PI);
      out.push(plume(p, [-0.85 + 0.15 * f, 0.34 - f * 0.55, s * (0.62 + 0.25 * f)], len, 0.0052, 0.28 + 0.25 * f, (j) => mix(YELLOW, k % 2 ? 0xf6e88a : 0xd8a828, 0.2 + j * 0.12)));
    }
    // 頭の上から後ろの黒いとがった羽
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) {
      const { p, n } = onSurf(S, 15.4 - r * 0.72, 8 + k * 19 + (r % 2) * 7, s, -0.004, 0.05);
      const len = 0.04 + 0.014 * ((r * 0.7 + k * 0.4) % 1);
      out.push(plume(p, [-0.95 + n.x * 0.5, 0.35 + n.y * 0.55, n.z * 0.8], len, 0.0075, 0.1, mix(BLACK, 0x3a4250, 0.25 * ((r + k) % 3)), [0, 0.5, 1]));
    }
    return out;
  }),
  flipper: { u: 8.7, span: 4.5, wide: 0.046, under: 0xd4d6d4, edge: 0xdadcda, n: 9, sheen: (back) => mix(back, 0x27303c, 0.45) },
  feet: { hex: 0xd8a09a, claw: 0x1c1a1a, size: 0.112, x: 0.045 },
};
