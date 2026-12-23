import * as THREE from 'three';
import { mix, smooth, basis } from './creatureKit.js';
import { hash, dir, lerp3, go, limb, spike, finish } from './creatureArthro.js';
import { backbone, segBody, onSeg, tailFan, whip } from './creatureLobsterKit.js';
import { orient } from './creaturePaint.js';
import { FIN, tagFin } from './finTag.js';

/**
 * ナンキョクオキアミ Euphausia superba（第54弾。参照なし型）。体長（眼の前 → 尾節の先）を約 1 とし、+X が頭。群れで入るので面は控えめにする。
 *
 * | 項目 | 値 | 出典（推＝推定、△＝Gemini の調査だけ） |
 * | 体長 | 42〜65mm | Naturalis（Euphausiids of the world）・ADW |
 * | 頭胸甲長 / 全長 | 0.30〜0.34 | Hill 1990 の回帰式△ |
 * | 眼 | 丸く黒い。径は頭胸甲長の 0.19（オス）・0.15（メス） | Naturalis（色は en.wikipedia の写真の説明から推） |
 * | 額角 | 短く、眼の中ほどまで。先は丸い | Naturalis |
 * | 胸脚 | 6対がろ過のかごになる。同じ属で一番長く、第1〜5脚の長節が第1触角の柄の第1節の端に届く | Naturalis・en.wikipedia |
 * | えら | 甲の下のふちから外に出る（オキアミ類の特徴） | タスマニア大学の検索表・ADW（枝分かれした形は△） |
 * | 腹肢 | 5対。二またで、これで泳ぐ。後ろの対から前へ順に打つ△ | ADW |
 * | 発光器 | 眼柄に1対、第2・第7胸脚の付け根に1対ずつ、腹節の腹側に1つずつ4つ（合わせて10個）。黄緑（ADW は青） | en.wikipedia |
 * | 色 | 透きとおり、赤い色素の点が散る。消化管が緑に見える | en.wikipedia・ADW |
 * | 泳ぎ | 水より重く、泳ぎ続ける△。逃げるときは 0.6m/秒（後ろ向き） | en.wikipedia |
 * 推定：体の高さ（全長の13%）、腹節の長さの比（第6節が一番長い）、触角の長さ、赤い色素の濃い所
 */
const GLASS = 0xf6d6c8;
const PINK = 0xee9c88;
const RED = 0xd2503e;
const GUT = 0x5f8a3c;
const FLESH = 0xf4c4b2;
const EYE = 0x120f12;
const LIGHT = 0x3f9c5a;

export function krill(solid) {
  const parts = [];
  const clear = [];
  const tags = [];
  const glow = [];
  const B = backbone(0.45, -0.34, 0.035, (s) => 4 + 13 * smooth(0.12, -0.06, s) - 9 * smooth(-0.16, -0.34, s));
  const abd = [0.135, 0.075, 0.01, -0.058, -0.124, -0.186, -0.34]; // 第6節が一番長い
  const head = [[0.45, 0.012, 0.016, 0.018, 'c'], [0.415, 0.026, 0.034, 0.034, 'c'], [0.34, 0.038, 0.055, 0.046, 'c'], [0.24, 0.042, 0.064, 0.05, 'c'], [0.15, 0.04, 0.062, 0.046, 'c'], [0.125, 0.036, 0.055, 0.044, 'c']];
  const sizes = [[0.037, 0.057, 0.046], [0.037, 0.056, 0.047], [0.036, 0.054, 0.046], [0.033, 0.049, 0.042], [0.029, 0.043, 0.036], [0.022, 0.034, 0.028]];
  const tail = abd.slice(0, -1).flatMap((a, q) => {
    const d = a - abd[q + 1];
    const [w, t, b] = sizes[q];
    return [[a, w * 0.92, t * 0.9, b * 0.94, 'a'], [a - d * 0.94, w, t, b, 'joint']];
  });
  const st = [...head, ...tail, [-0.345, 0.014, 0.022, 0.018, 'a']];

  // ---- 透ける殻。節の後ろと背・脇に赤い色素 ----
  const shell = segBody(B, st, (k, i, s, tag, j) => {
    if (tag === 'joint') return mix(PINK, RED, 0.45);
    const dots = hash(i * 3.1, j * 1.7) > 0.6 ? 0.95 : 0.08;
    return mix(mix(GLASS, PINK, k >= 4 ? 0.25 : 0.4), RED, dots * (tag === 'c' ? 0.6 : 0.75));
  }, { N: 8, pow: 1 });
  Object.assign(shell.userData, { opacity: 0.5 });
  clear.push(shell);

  // ---- 中身：筋肉、緑の消化管と肝膵臓 ----
  const inner = [[0.165, 0.4], [0.13, 0.6], [0.02, 0.64], [-0.1, 0.64], [-0.2, 0.64], [-0.28, 0.64], [-0.335, 0.5]].map(([s, k]) => {
    let j = 0;
    while (j < st.length - 2 && st[j + 1][0] > s) j++;
    return [s, st[j][1] * k, st[j][2] * k * 0.92, st[j][3] * k];
  });
  parts.push(segBody(B, inner, (k, i, s, tag, j) => mix(FLESH, PINK, 0.25 + 0.45 * hash(i, j)), { N: 6, pow: 1 }));
  parts.push(limb([[0.4, 0.004], [0.31, 0.004], [0.22, 0.006], [0.145, 0.012]].map(([s, u]) => B.place(s, u)), [[0.012, 0.014], [0.023, 0.032], [0.024, 0.034], [0.01, 0.012]], (j, i) => mix(GUT, 0x8a5a3a, 0.35 * hash(i, j)), { n: 6, steps: 5 }));
  parts.push(limb([0.16, 0.04, -0.1, -0.22, -0.33].map((s) => B.place(s, 0.041 - 0.021 * smooth(0.1, -0.33, s))), [0.0075, 0.007, 0.006, 0.005, 0.0035], () => mix(GUT, 0x2f4a22, 0.3), { n: 4, steps: 6 }));
  // 額角：短い板
  parts.push(spike(solid, B.place(0.44, 0.022), B.vec(0.44, 1, 0.12), 0.0085, 0.032, PINK, 4));

  /** 発光器：赤い台と、重ねて光らせる芯 */
  const lamp = (p, r) => {
    parts.push(solid(new THREE.OctahedronGeometry(r), RED, new THREE.Matrix4().setPosition(...p)));
    const g = solid(new THREE.OctahedronGeometry(r * 1.7), LIGHT, new THREE.Matrix4().setPosition(...p));
    g.userData.glow = true;
    glow.push(g);
  };
  for (let q = 0; q < 4; q++) lamp(B.place((abd[q] + abd[q + 1]) / 2, -sizes[q][2] * 0.98), 0.0062);

  for (const z of [-1, 1]) {
    // ---- 眼：大きな黒い球を短い柄で支える ----
    const eye = B.place(0.452, 0.006, z * 0.042);
    parts.push(limb([B.place(0.415, 0.002, z * 0.016), eye], [0.013, 0.017], () => PINK, { n: 5, side: [1, 0, 0] }));
    parts.push(solid(new THREE.SphereGeometry(0.0315, 8, 5), EYE, basis([eye[0] + 0.012, eye[1], eye[2] + z * 0.006], [1, 0, z * 0.5], [0, 1, 0])));
    parts.push(solid(new THREE.TetrahedronGeometry(0.0085), 0xf4f6f8, new THREE.Matrix4().setPosition(eye[0] + 0.027, eye[1] + 0.018, eye[2] + z * 0.024)));
    lamp([eye[0] - 0.014, eye[1] - 0.018, eye[2] - z * 0.004], 0.005);
    // ---- 第1触角（3節の柄と2本の鞭）・第2触角（鱗片と長い鞭） ----
    const a1 = [B.place(0.43, 0.004, z * 0.012), B.place(0.51, 0.014, z * 0.019), B.place(0.575, 0.018, z * 0.023)];
    parts.push(limb(a1, [0.0105, 0.009, 0.0065], (j) => (j % 2 ? RED : PINK), { n: 4, steps: 4 }));
    for (const [up, out] of [[0.07, 0.05], [0.015, 0.085]]) parts.push(whip([a1[2], [a1[2][0] + 0.1, a1[2][1] + up * 0.5, z * (0.023 + out * 0.4)], [a1[2][0] + 0.2, a1[2][1] + up, z * (0.023 + out)]], 0.0036, 0.001, () => PINK, { n: 3, steps: 4 }));
    parts.push(limb([B.place(0.42, -0.018, z * 0.02), B.place(0.48, -0.016, z * 0.032), B.place(0.545, -0.008, z * 0.034)], [[0.004, 0.011], [0.004, 0.014], [0.001, 0.004]], () => GLASS, { n: 4, steps: 3 }));
    const a2 = B.place(0.47, -0.022, z * 0.024);
    parts.push(whip([a2, [a2[0] + 0.12, a2[1] - 0.012, z * 0.08], [a2[0] + 0.2, a2[1] + 0.005, z * 0.18], [a2[0] + 0.17, a2[1] + 0.02, z * 0.3]], 0.0042, 0.001, (t) => mix(RED, PINK, t), { n: 3, steps: 7 }));

    // ---- 胸脚6対：前へ下ろした長い脚が並び、剛毛の膜でかごになる ----
    const legs = [];
    for (let q = 0; q < 6; q++) {
      const s = 0.375 - q * 0.036;
      const hip = B.place(s, -0.04, z * 0.02);
      const knee = go(hip, dir(12, -46 - q * 5, z), 0.108 + 0.006 * Math.min(q, 3));
      const ankle = go(knee, dir(-14, -84 - q * 4, z), 0.072);
      const toe = go(ankle, dir(-24, -118 - q * 3, z), 0.042);
      legs.push([hip, knee, ankle, toe]);
      parts.push(limb([hip, knee, ankle, toe], [0.0072, 0.006, 0.0042, 0.001], (j) => (j === 1 ? RED : mix(PINK, GLASS, 0.3)), { n: 3, steps: 4 }));
      if (q === 1) lamp([hip[0], hip[1] - 0.002, hip[2] + z * 0.012], 0.005);
      if (q === 5) lamp([hip[0] - 0.03, hip[1] - 0.004, hip[2] + z * 0.012], 0.005);
    }
    // 剛毛の膜：脚ごとに、次の脚の手前までくしのように張る
    const web = new THREE.BufferGeometry();
    const pos = [];
    for (let q = 0; q < 5; q++) for (let m = 0; m < 3; m++) {
      const [a, b] = [legs[q][m], legs[q][m + 1]];
      const [c, d] = [lerp3(a, legs[q + 1][m], m ? 0.62 : 0.2), lerp3(b, legs[q + 1][m + 1], m > 1 ? 0.35 : 0.62)];
      pos.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
    const C = new THREE.Color(mix(GLASS, PINK, 0.35));
    web.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    web.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: pos.length }, (_, i) => [C.r, C.g, C.b][i % 3]), 3));
    clear.push(web);

    // ---- 露出したえら：甲の下のふちに並ぶ房。後ろほど大きい ----
    for (let q = 0; q < 6; q++) {
      const s = 0.345 - q * 0.038;
      const l = 0.022 + q * 0.0045;
      const a = B.place(s, -0.034, z * 0.036);
      for (const [f, o] of [[-0.5, 0.35], [0.35, 0.55]]) parts.push(limb([a, go(a, B.vec(s, f * 0.6, -0.8, z * o), l * 0.6), go(a, B.vec(s, f, -0.9, z * o * 0.7), l)], [[0.004, 0.0065], [0.005, 0.0095], [0.0015, 0.003]], (j) => mix(FLESH, RED, j ? 0.12 : 0.35), { n: 3, steps: 3 }));
    }

    // ---- 腹肢5対：太い柄と、平たい二またの葉。後ろの対から前へ順に打つ（swimStyles.js の kril） ----
    for (let q = 0; q < 5; q++) {
      const s = (abd[q] + abd[q + 1]) / 2 - 0.006;
      const root = B.place(s, -sizes[q][2] * 0.8, z * 0.02);
      const l = 0.1 - q * 0.0055;
      const elbow = go(root, B.vec(s, 0.12, -1, z * 0.18), l * 0.48);
      const own = [limb([root, elbow], [[0.006, 0.0125], [0.0055, 0.0105]], () => mix(FLESH, PINK, 0.4), { side: [0, 0, 1], n: 4, steps: 2 })];
      for (const [f, o, w] of [[-0.42, 0.42, 1], [-0.3, 0.02, 0.82]]) own.push(limb([elbow, go(elbow, B.vec(s, f * 0.7, -0.9, z * o), l * 0.38 * w), go(elbow, B.vec(s, f, -0.88, z * o), l * 0.72 * w)], [[0.007, 0.0025], [0.0095, 0.0025], [0.003, 0.001]], (j) => mix(GLASS, j ? PINK : RED, 0.55), { side: [0, 0, 1], n: 4, steps: 3, capEnd: false }));
      parts.push(...own);
      tags.push(() => own.forEach((g) => { tagFin(g, FIN.PAIRED, [root]); const [p, t] = [g.attributes.position, g.attributes.aFinT]; for (let i = 0; i < p.count; i++) t.setX(i, Math.min(1, Math.hypot(p.getX(i) - root[0], p.getY(i) - root[1]) / l)); }));
    }
  }
  // ---- 尾扇：細くとがる尾節と、それより少し長い尾肢 ----
  const fan = (j, i, t) => (t > 0.55 ? mix(RED, PINK, 0.62) : mix(PINK, GLASS, 0.3));
  parts.push(...tailFan(B, { s: -0.335, up: 0.004, len: 0.125, w: 0.0085, thick: 0.006, drop: 0.02, fins: [[10, 0.135, 0.013, 0.009], [24, 0.14, 0.017, 0.013]], hexT: fan, hexU: fan }));

  for (const g of clear) g.userData.clear = true;
  const all = [...parts, ...clear, ...glow];
  finish(all, [() => orient(all), ...tags]);
  return all;
}
