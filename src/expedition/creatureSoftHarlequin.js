import * as THREE from 'three';
import { loft, mix, smooth } from './creatureKit.js';
import { V, dir, limb, leaf, spike, stalkEye, finish } from './creatureArthro.js';
import { backbone, segBody, onSeg, tailFan, walker, whip } from './creatureLobsterKit.js';
import { paint, spots, orient } from './creaturePaint.js';
import { POSE_MODE, LIMB, tagLimb } from './creaturePose.js';

/**
 * フリソデエビ Hymenocera picta（第53弾。参照なし型。体のつくりは一から）。
 * 体長（額角 → 尾扇の端）を 1 とし、+X が頭、海底が y = 0
 *
 * | 項目 | 値 | 出典（推＝推定） |
 * | 全長 | 2〜5cm | ja.wikipedia（フリソデエビ） |
 * | はさみ | 第2胸脚。不動指が葉のように平たく広がる。第1胸脚は小さなはさみ | ja.wikipedia・en.wikipedia（Hymenocera） |
 * | 第1触角 | 花びらのように平たい | en.wikipedia |
 * | 色 | 白〜クリーム色の地に、桃紫の斑。斑は黄色いふち | en.wikipedia（Hymenocera picta） |
 * | 体 | 短い額角、短い柄の眼、腹は第3節で曲がり尾が上がる、側板は丸く大きい | △Gemini |
 * | 歩脚 | 3対。細く、色の帯 | △Gemini |
 * 推定：はさみの大きさと開く角度（体長の約3割の幅）、斑の位置と数、各部の寸法
 */
const WHITE = 0xf1ece6;
const CREAM = 0xe6dacb;
const PINK = 0xb6468e;
const VIOLET = 0x86489e;
const RIM = 0xd9b25c;

/** 平たい花びら：輪郭 [[u, v], …] を厚み h の板にして、at から U（先）・Vv（上）の面に置く */
function petal(outline, at, U, Vv, h, hex, edge) {
  const u = V(U).normalize();
  const v = V(Vv).addScaledVector(u, -V(Vv).dot(u)).normalize();
  const n = new THREE.Vector3().crossVectors(v, u);
  const place = (a, b, e) => V(at).addScaledVector(u, a).addScaledVector(v, b).addScaledVector(n, e).toArray();
  const c = outline.reduce((m, p) => [m[0] + p[0] / outline.length, m[1] + p[1] / outline.length], [0, 0]);
  const ring = (k, e) => outline.map(([a, b]) => place(c[0] + (a - c[0]) * k, c[1] + (b - c[1]) * k, e));
  const g = loft([ring(0.84, h / 2), ring(1, 0), ring(0.84, -h / 2)], (j, i) => (j === 0 ? hex : edge));
  /** 斑：板の両面に浮かせた薄い円盤。まわりに黄色いふち */
  const spot = (a, b, r, inner) => {
    const pos = [];
    const col = [];
    const C = new THREE.Color();
    const tri = (pts, hex) => { C.set(hex); for (const p of pts) { pos.push(...p); col.push(C.r, C.g, C.b); } };
    for (const s of [1, -1]) {
      const at = (k, i) => place(a + Math.cos((i / 8) * Math.PI * 2) * r * k, b + Math.sin((i / 8) * Math.PI * 2) * r * k * 0.9, s * (h / 2 + (k > 0.8 ? 0.0012 : 0.0018)));
      const mid = place(a, b, s * (h / 2 + 0.002));
      for (let i = 0; i < 8; i++) {
        const [p, q, o, t] = [at(0.76, i), at(0.76, i + 1), at(1, i), at(1, i + 1)];
        const list = [[[mid, p, q], inner], [[p, o, q], RIM], [[q, o, t], RIM]];
        for (const [[x, y, z], hex] of list) tri(s > 0 ? [x, z, y] : [x, y, z], hex);
      }
    }
    const disc = new THREE.BufferGeometry();
    disc.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    disc.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return disc;
  };
  return { g, spot };
}

const CLAW = [[0, -0.018], [0.035, -0.072], [0.1, -0.118], [0.175, -0.117], [0.235, -0.078], [0.285, -0.022], [0.222, -0.012], [0.205, 0.008], [0.265, 0.03], [0.215, 0.08], [0.13, 0.102], [0.055, 0.078], [0, 0.022]];
const PETAL = [[0, -0.008], [0.04, -0.028], [0.1, -0.056], [0.165, -0.052], [0.2, -0.016], [0.185, 0.028], [0.125, 0.05], [0.055, 0.03], [0, 0.008]];

function harlequin(solid) {
  const tags = [];
  const B = backbone(0.3, -0.34, 0.215, (s) => -4 - 16 * smooth(0.05, -0.02, s) + 58 * smooth(-0.08, -0.17, s) - 40 * smooth(-0.22, -0.3, s));
  const head = [[0.3, 0.026, 0.038, 0.034], [0.26, 0.052, 0.068, 0.05], [0.18, 0.069, 0.088, 0.06], [0.1, 0.072, 0.092, 0.062], [0.04, 0.067, 0.085, 0.058]];
  const edges = [0.04, -0.028, -0.095, -0.158, -0.21, -0.255, -0.315];
  const size = (s) => { const t = (0.04 - s) / 0.355; return [0.067 - 0.032 * t, 0.084 - 0.048 * t, 0.056 - 0.026 * t]; };
  const somites = edges.slice(0, -1).flatMap((a, q) => {
    const d = a - edges[q + 1];
    const [w, t, b] = size(a - d / 2);
    return [[a, w * 0.94, t * 0.92, b, 'joint'], [a - d * 0.16, w, t, b], ...(q === 2 ? [[a - d * 0.55, w * 1.02, t * 1.2, b]] : []), [a - d * 0.95, w, t, b]];
  });
  const body = (k, i, s, tag) => (k >= 4 ? CREAM : tag === 'joint' ? mix(WHITE, PINK, 0.25) : WHITE);
  // 甲と腹の斑（左右対称）
  const marks = (st, list) => list.flatMap(([s, deg, r]) => (deg ? [-1, 1] : [1]).map((z) => [onSeg(B, st, s, deg, z).p, r]));
  const parts = [
    paint(segBody(B, head, body, { N: 12 }), spots(marks(head, [[0.19, 0, 0.048], [0.24, 68, 0.03], [0.1, 62, 0.042]]), PINK, RIM, 0.76), 2),
    paint(segBody(B, [head.at(-1), ...somites], body, { N: 12 }), spots(marks(somites, [[0.0, 0, 0.038], [-0.12, 0, 0.046], [-0.235, 0, 0.03]]), VIOLET, RIM, 0.76), 2),
  ];
  // 丸く大きい側板（2番目が一番大きい）
  const plates = [[0.055, 0.03], [0.095, 0.052], [0.074, 0.036], [0.056, 0.028], [0.044, 0.024]];
  for (const z of [-1, 1]) plates.forEach(([len, w], q) => {
    const s = (edges[q] + edges[q + 1]) / 2;
    const [sw, , bot] = size(s);
    const a = B.place(s, -bot * 0.1, z * sw * 0.82);
    const [dx, dy] = B.vec(s, -0.1, -1);
    const b = [a[0] + dx * len, a[1] + dy * len, a[2] + z * len * 0.5];
    const g = leaf(a, b, [[w * 0.55, w * 0.55], [w * 0.9, w * 0.9], [w, w], [w * 0.8, w * 0.8], [w * 0.2, w * 0.2]], B.vec(s, 1, 0), 0.007, () => WHITE);
    parts.push(q % 2 ? paint(g, spots([[a.map((v, i) => v + (b[i] - v) * 0.6), w * 0.75]], q === 1 ? PINK : VIOLET, RIM, 0.74), 1) : g);
  });
  // 額角：縦に薄い短い刃
  parts.push(leaf(B.place(0.27, 0.058), [0.365, 0.285, 0], [[0.016, 0.01], [0.014, 0.012], [0.008, 0.008], [0.001, 0.001]], [0, 1, 0], 0.004, () => WHITE));
  for (const z of [-1, 1]) {
    // 眼：短く太い柄
    parts.push(...stalkEye(solid, [0.292, 0.254, z * 0.032], [0.322, 0.276, z * 0.072], 0.019, 0x2a1a2c, mix(WHITE, PINK, 0.35)));
    // 第1触角：花びらのような板と、その先の細い鞭
    const root = [0.358, 0.305, z * 0.052];
    parts.push(limb([[0.29, 0.255, z * 0.02], [0.33, 0.29, z * 0.038], root], [0.011, 0.009, 0.007], (j) => (j % 2 ? WHITE : VIOLET), { n: 4, steps: 4 }));
    const a = petal(PETAL, root, [0.68, 0.6, z * 0.42], [-0.35, 0.62, z * 0.7], 0.006, WHITE, CREAM);
    parts.push(a.g, a.spot(0.12, -0.008, 0.033, PINK));
    parts.push(limb([[0.36, 0.3, z * 0.05], [0.45, 0.305, z * 0.07], [0.52, 0.34, z * 0.09]], [0.004, 0.003, 0.001], (j) => (j % 2 ? WHITE : PINK), { n: 3, steps: 5 }));
    // 第2触角：細い鞭と、小さな鱗片
    parts.push(whip([[0.29, 0.215, z * 0.04], [0.37, 0.215, z * 0.085], [0.44, 0.27, z * 0.17], [0.46, 0.35, z * 0.25]], 0.0045, 0.0012, (t, j) => (j % 3 === 1 ? PINK : WHITE), { n: 3, steps: 9 }));
    parts.push(leaf([0.285, 0.225, z * 0.045], [0.375, 0.245, z * 0.085], [[0.006, 0.006], [0.015, 0.012], [0.012, 0.01], [0.002, 0.002]], [0, 0, 1], 0.003, () => CREAM));
    // 顎脚
    parts.push(leaf([0.24, 0.17, z * 0.02], [0.33, 0.185, z * 0.022], [[0.008, 0.008], [0.012, 0.012], [0.003, 0.003]], [0, 0, 1], 0.006, () => CREAM));
    // 第1胸脚：口の前の小さなはさみ
    const tip = [0.375, 0.125, z * 0.022];
    parts.push(limb([[0.23, 0.165, z * 0.028], [0.31, 0.11, z * 0.05], tip], [0.0085, 0.007, 0.0055], (j) => (j % 2 ? VIOLET : WHITE), { n: 4, steps: 5 }));
    for (const up of [0.4, -0.25]) parts.push(spike(solid, tip, [1, up, -z * 0.2], 0.0045, 0.028, PINK, 4));
    // 第2胸脚：細い腕の先に、平たく広がる大きなはさみ
    const wrist = [0.362, 0.19, z * 0.118];
    parts.push(limb([[0.215, 0.175, z * 0.055], [0.27, 0.125, z * 0.115], [0.335, 0.15, z * 0.13], wrist], [0.014, 0.015, 0.013, 0.017], (j) => (j === 1 || j === 4 ? PINK : WHITE), { n: 5, steps: 7 }));
    const U = dir(36, 4, z);
    const c = petal(CLAW.map(([x, y]) => [x * 1.12, y * 1.12]), wrist, U, [0, 0.92, z * 0.4], 0.016, WHITE, mix(WHITE, PINK, 0.3));
    parts.push(c.g);
    for (const [x, y, r, hex] of [[0.085, -0.062, 0.038, PINK], [0.19, -0.062, 0.043, VIOLET], [0.12, 0.048, 0.04, VIOLET], [0.212, 0.052, 0.022, PINK], [0.253, -0.035, 0.017, PINK]]) parts.push(c.spot(x, y, r, hex));
  }
  // 歩脚3対：白地に桃紫の帯
  const band = (q, t) => ((q === 1 || q === 3) && t > 0.34 && t < 0.67 ? PINK : q === 2 ? VIOLET : q === 4 ? PINK : WHITE);
  for (const z of [-1, 1]) [[0.14, 56], [0.095, 92], [0.05, 126]].forEach(([s, yaw], k) => {
    const hip = B.place(s, -0.05, z * 0.045);
    const segs = [[yaw, -20, 0.03], [yaw, 30, 0.105], [yaw + 3, -30, 0.055], [yaw + 6, 0, 0.14], [yaw + 6, 0, 0.034]];
    const g = walker(hip, segs, [0.012, 0.0115, 0.01, 0.0085, 0.0065, 0.0015], z, (q, t) => band(q, t), { n: 4, steps: 4 }).parts;
    tags.push(() => g.forEach((part) => tagLimb(part, (k + (z > 0 ? 1 : 0)) % 2 ? LIMB.LEG : LIMB.LEG_R, (p) => Math.min(1, Math.max(0, Math.hypot(p.x - hip[0], p.z - hip[2]) - 0.03) / 0.26))));
    parts.push(...g);
  });
  // 腹肢
  for (const z of [-1, 1]) for (let q = 0; q < 5; q++) {
    const s = (edges[q] + edges[q + 1]) / 2;
    const bot = size(s)[2];
    parts.push(leaf(B.place(s, -bot * 0.85, z * 0.022), B.place(s - 0.03, -bot - 0.048, z * 0.038), [[0.006, 0.006], [0.011, 0.011], [0.002, 0.002]], B.vec(s, 1, 0), 0.003, () => CREAM));
  }
  // 尾扇：白地に斑の帯、ふちは黄色
  const fan = (j, i, t) => (t < 0.35 ? WHITE : t < 0.68 ? PINK : t < 0.8 ? RIM : WHITE);
  parts.push(...tailFan(B, { s: -0.31, up: 0.008, len: 0.14, w: 0.028, thick: 0.008, drop: 0, fins: [[24, 0.14, 0.03, 0.022], [48, 0.128, 0.032, 0.028]], hexT: fan, hexU: fan }));
  return finish(parts, [...tags, () => orient(parts)]);
}

export const harlequinSpecies = (c, { solid }) => (c.id === 'furisodeebi' ? { parts: harlequin(solid), mode: POSE_MODE.stilt } : null);
