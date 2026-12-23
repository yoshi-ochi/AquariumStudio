import * as THREE from 'three';
import { mix, smooth, lump } from './creatureKit.js';
import { profile, hull, leg, spikes, finish, gaitLeg, hash3 } from './creatureHerpKit.js';
import { scutes, ring, EDGE } from './creatureSoftTortoise.js';

/**
 * ニホンイシガメ Mauremys japonica（c.kind = 'pondturtle'）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 全長（頭を伸ばした口先〜尾の先）を1、+X が頭、y = 0 が地面。低めの甲羅で、4本のあしを横へ張って歩く。
 * 背甲は甲板ごとの面（甲板の並びは creatureSoftTortoise.js）、体は尾の先から口先まで一枚の面（creatureHerpKit の hull）。
 *
 * | 項目 | 値 | 出典 |
 * | 甲長 | オス 最大約 14.5 cm、メス 最大約 21 cm | Wikipedia 日本語版「ニホンイシガメ」（https://ja.wikipedia.org/wiki/ニホンイシガメ）、△Yasukawa et al. 2008（https://doi.org/10.3854/crm.5.003.japonica.v1.2008） |
 * | 背甲の形 | 低めの楕円。中央にキール（こぶ状の盛り上がりが断続的）。後ろの縁はのこぎり状 | Wikipedia 日本語版 |
 * | 背甲の色 | 橙褐色〜暗褐色 | Wikipedia 日本語版 |
 * | 腹甲 | 一様に黒〜暗褐色。後ろの左右のあいだに切れ込み | Wikipedia 日本語版 |
 * | 頭 | やや小型で吻がやや突き出る。黄褐色〜褐色、側頭部に不明瞭な暗い斑。クサガメのような黄緑の線は無い | Wikipedia 日本語版 |
 * | あし | やや細い。前足の前面に大きな丸いうろこ。指先まで水かき。爪は前5本・後ろ4本（△） | Wikipedia 日本語版、△Yasukawa et al. 2008 |
 * | 尾 | 長い。黒〜暗褐色。尾やあしの一部が黄〜橙色 | Wikipedia 日本語版 |
 * △ は Gemini の調査だけで、本文は開いていない。
 * 推定で決めた値：甲長／全長 0.70、甲幅／甲長 0.74、甲高／甲長 0.40（腹甲の下面から頂まで）、頭長 0.12・頭幅 0.09（全長比）、
 *   尾の長さ（甲の後ろに全長の 0.12）、あしの太さと長さ、歩くときの腹甲の高さ（全長の 0.045）、虹彩の色。
 */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SCL = 0.7;
const [CX, A, B] = [-0.035, SCL / 2, (SCL * 0.74) / 2]; // 背甲の中心、長さの半分、幅の半分
const Y0 = 0.045; // 腹甲の下面
const TOP = Y0 + SCL * 0.4; // 背甲の頂
const PN = 2.15;
const rimY = (X) => 0.112 + 0.052 * smooth(0.4, 1, X) + 0.014 * smooth(0.45, 1, -X);

/** 上から見た位置（単位円の中の X・Z）→ 背甲の面の点。中央にこぶ状のキール */
function dome(X, Z) {
  const th = Math.atan2(Z, X);
  const rho = Math.pow(Math.abs(Math.cos(th)) ** PN + Math.abs(Math.sin(th)) ** PN, -1 / PN);
  const r = Math.min(1.1, Math.hypot(X, Z));
  const h = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, r), 2.5)), 0.66);
  const flare = smooth(0.88, 1.05, r) * smooth(0.3, 0.8, -X);
  const keel = 0.017 * Math.max(0, 1 - Math.abs(Z) / 0.13) * (1 - smooth(0.72, 0.96, r)) * (0.75 + 0.25 * Math.cos((X - 0.08) * 16));
  const front = 1 - 0.05 * smooth(0.6, 1, X); // 前はわずかに狭い
  const k = rho * (1 + flare * 0.03);
  return V(CX + X * A * k, rimY(X) + (TOP - rimY(X)) * h + flare * 0.008 + keel, Z * B * k * front);
}

/** 甲板の輪郭。椎甲板・肋甲板はリクガメと同じ並び（正中にキールの通る点を足す）。縁甲板は後ろをのこぎり状にし、項甲板と左右に分かれる臀甲板を置く */
function plates() {
  const out = scutes().filter((sc) => sc.kind !== 'm');
  for (const sc of out) {
    if (sc.kind !== 'v') continue;
    const pts = [];
    sc.pts.forEach((p, i) => {
      const q = sc.pts[(i + 1) % sc.pts.length];
      pts.push(p);
      if (Math.abs(p[0] - q[0]) < 1e-6 && p[1] * q[1] < 0) pts.push([p[0], 0]);
    });
    sc.pts = pts;
  }
  for (let k = 0; k < 11; k++) {
    const [a0, a1] = [EDGE[k], EDGE[k + 1]];
    const saw = a0 > 100 ? 1.09 : 1; // 後ろの縁甲板は、後ろの角が突き出る
    out.push({ kind: 'm', pts: [ring(a0), ring(a0, k === 0 ? 0.97 : 1), ring((a0 + a1) / 2, 1 + (saw - 1) * 0.45), ring(a1, saw), ring(a1)] });
  }
  out.push({ kind: 'm', pts: [ring(169), ring(169, 1), ring(175, 1.07), ring(180, 0.99), ring(180)] }); // 臀甲板は左右1対
  out.push({ kind: 'n', mid: true, pts: [ring(-4, 0.9), ring(-3, 1.015), ring(3, 1.015), ring(4, 0.9)] }); // 項甲板
  return out;
}

/** 背甲：甲板ごとに、暗い継ぎ目 → 年輪 → 中央。キールの上は少し暗い */
function carapace(shell) {
  const seam = mix(shell, 0x1a120a, 0.6);
  const ringHex = mix(shell, 0x3a2610, 0.22);
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  const core = V(CX, 0.17, 0);
  const tri = (a, b, c, hex) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    const o = n.dot(a.clone().add(b).add(c).divideScalar(3).sub(core)) < 0 ? [a, c, b] : [a, b, c];
    for (const p of o) pos.push(p.x, p.y, p.z);
    const keel = [a, b, c].filter((p) => Math.abs(p.z) < 1e-6 && p.x < 0.24 && p.x > -0.3).length;
    C.set(keel ? mix(hex, 0x2a1a0a, 0.18 * keel) : hex);
    for (let k = 0; k < 3; k++) col.push(C.r, C.g, C.b);
  };
  for (const sc of plates()) for (const s of sc.mid ? [1] : [1, -1]) {
    const P = sc.pts.map(([x, z]) => [x, z * s]);
    const n = P.length;
    const uniq = sc.kind === 'v' ? P.filter((p) => Math.abs(p[1]) > 1e-6) : P;
    const c0 = uniq.reduce((m, p) => [m[0] + p[0] / uniq.length, m[1] + p[1] / uniq.length], [0, 0]);
    const big = sc.kind === 'v' || sc.kind === 'c';
    const lift = big ? 0.006 : sc.kind === 'n' ? 0.004 : 0.003;
    const at = (f, up) => P.map(([x, z]) => dome(c0[0] + (x - c0[0]) * f, c0[1] + (z - c0[1]) * f).add(V(0, up, 0)));
    const rings = big ? [at(1, 0), at(0.91, lift * 0.6), at(0.56, lift)] : [at(1, 0), at(0.8, lift)];
    const hexes = big ? [seam, ringHex] : [seam];
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      tri(rings[j][i], rings[j][k], rings[j + 1][i], hexes[j]);
      tri(rings[j][k], rings[j + 1][k], rings[j + 1][i], hexes[j]);
    }
    const last = rings[rings.length - 1];
    const top = dome(c0[0], c0[1]).add(V(0, lift * 1.15, 0));
    const tone = hash3(c0[0], 0, c0[1]);
    for (let i = 0; i < n; i++) tri(last[i], last[(i + 1) % n], top, mix(shell, tone < 0.5 ? 0xb07830 : 0x4a3014, 0.12 + 0.1 * hash3(i, c0[0], c0[1])));
  }
  // 縁の内側をふさぐ
  const under = V(CX, 0.13, 0);
  for (let a = 0; a < 360; a += 15) tri(dome(...ring(a + 15, 1)), dome(...ring(a, 1)), under, seam);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.userData.wound = true;
  return g;
}

// 体：[x, 幅の広い高さ, 背まで, 腹まで, 半幅, 丸み]。胴は甲羅の中にあり、下面が腹甲（平ら）
const BODY = profile([
  [-0.5, 0.05, 0.003, 0.003, 0.003, 1], [-0.46, 0.062, 0.011, 0.012, 0.011, 1], [-0.41, 0.08, 0.022, 0.025, 0.024, 1], // 尾（細長い円すい）
  [-0.36, 0.09, 0.035, 0.042, 0.07, 0.9], [-0.29, 0.092, 0.05, 0.047, 0.17, 0.6], [-0.1, 0.092, 0.06, 0.047, 0.21, 0.55], [0.1, 0.092, 0.06, 0.047, 0.21, 0.55], // 胴
  [0.23, 0.103, 0.058, 0.055, 0.15, 0.65], [0.29, 0.13, 0.048, 0.055, 0.075, 0.9], [0.345, 0.158, 0.038, 0.042, 0.043, 1], [0.39, 0.175, 0.034, 0.035, 0.037, 1], // 首
  [0.425, 0.182, 0.04, 0.036, 0.046, 0.85], [0.455, 0.181, 0.037, 0.031, 0.042, 0.85], [0.485, 0.174, 0.023, 0.022, 0.025, 0.9], [0.5, 0.174, 0.008, 0.01, 0.007, 1], // 頭（吻がやや出る）
]);
const BODY_X = [-0.5, -0.475, -0.44, -0.4, -0.36, -0.31, -0.22, -0.1, 0.03, 0.15, 0.23, 0.28, 0.32, 0.355, 0.385, 0.405, 0.42, 0.435, 0.448, 0.46, 0.474, 0.488, 0.496, 0.5];

function pondturtle(c, { solid }) {
  const shell = c.colors.body;
  const skin = 0x55492e; // オリーブ褐色の皮膚
  const [dark, plastron, orange, head] = [0x332a1c, 0x1c1611, 0xc88a2a, 0x8a7438];
  const sk = hull(BODY, BODY_X, [0, 30, 55, 75, 96, 108, 130, 155, 180], ({ x, deg, h }) => {
    if (x > 0.39) {
      if (deg > 96 && deg < 108 && x > 0.437) return 0x3a2a14; // 口の合わせ目
      if (deg > 100) return mix(0xb09448, dark, h * 0.35); // 下あご・のど
      if (deg > 42 && x < 0.455 && h < 0.5) return mix(head, 0x241a0c, 0.75); // 側頭部の不明瞭な暗い斑
      return mix(head, dark, h * 0.3);
    }
    if (x > 0.27) return deg > 105 ? mix(skin, 0xb09448, 0.45) : mix(skin, dark, h * 0.5); // 首
    if (x < -0.37) return deg > 118 && h < 0.7 ? mix(orange, skin, 0.3) : mix(dark, skin, h * 0.5); // 尾：下面に橙
    if (deg > 100) return mix(plastron, 0x342414, h * 0.3); // 腹甲
    return mix(shell, 0x2a1c0c, 0.45); // 橋
  });
  const parts = [carapace(shell), sk.geo];
  for (const s of [-1, 1]) {
    const eye = sk.at(0.461, 56, s, 0.002);
    parts.push(lump(solid, 0.012, 0x9a8a3a, new THREE.Matrix4().setPosition(eye.p.clone().addScaledVector(eye.n, -0.005))));
    parts.push(lump(solid, 0.0085, 0x100c08, new THREE.Matrix4().setPosition(eye.p.clone().addScaledVector(eye.n, 0.0025))));
    parts.push(lump(solid, 0.0028, 0x0a0806, new THREE.Matrix4().setPosition(sk.at(0.497, 40, s, 0).p))); // 鼻の孔
    // あし：付け根 → ひじ・ひざ → 手首・足首。指のあいだに水かき
    const limb = (j, i) => (hash3(j, i, s) < 0.22 ? dark : i === 3 && j % 2 === 0 ? orange : mix(skin, dark, hash3(j + 3, i, s) * 0.4));
    const fore = leg(solid, [[0.17, 0.1, s * 0.15], [0.235, 0.092, s * 0.258], [0.262, 0.016, s * 0.288]], [0.05, 0.036, 0.026], limb, {
      n: 5, len: 0.062, spread: 105, dir: [1, s * 0.5], r: 0.0095, hex: dark, claw: 0x8a7a56, web: mix(skin, dark, 0.6), seg: 7, steps: 6,
    });
    const hind = leg(solid, [[-0.2, 0.1, s * 0.16], [-0.2, 0.088, s * 0.272], [-0.262, 0.016, s * 0.296]], [0.058, 0.043, 0.027], limb, {
      n: 5, len: 0.07, spread: 100, dir: [0.55, s * 0.85], r: 0.0095, hex: dark, claw: 0x8a7a56, clawed: (i) => (s > 0 ? i !== 4 : i !== 0), web: mix(skin, dark, 0.6), seg: 7, steps: 6,
    });
    parts.push(...fore, ...hind);
    // 前足の前面に並ぶ、大きな丸いうろこ（脚と一緒に動かす）
    const scales = [[0.262, 0.078, 0.272], [0.273, 0.058, 0.265], [0.279, 0.056, 0.29], [0.279, 0.037, 0.272], [0.284, 0.034, 0.297]].map(([x, y, z], k) => ({ p: V(x, y, s * z), n: V(1, 0.45, s * 0.2), long: V(0, 1, 0), len: 0.012, w: 0.011, h: 0.005, lean: -0.3, hex: k % 3 ? mix(skin, 0xb09448, 0.35) : orange }));
    parts.push(...gaitLeg([spikes(scales)], [0.17, 0.1, s * 0.15], [0.262, 0.016, s * 0.288]));
  }
  return finish(parts);
}

export const pondTurtleKind = (c, helpers) => (c.kind === 'pondturtle' ? pondturtle(c, helpers) : null);
