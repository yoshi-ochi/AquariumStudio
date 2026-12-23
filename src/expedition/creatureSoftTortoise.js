import * as THREE from 'three';
import { mix, smooth, spine, onSpine, body, blade } from './creatureKit.js';
import { profile, hull, spikes, finish, gaitLeg, hash3 } from './creatureHerpKit.js';
import { eyeRings } from './creatureCephKit.js';
import { backbone, spineBody, trunk, skull, curve, fitLength } from './creatureSpineKit.js';

/**
 * ケヅメリクガメ Centrochelys sulcata（c.kind = 'tortoise'）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 全長（頭を伸ばした口先〜尾）を1、+X が頭、y = 0 が地面。脚を立てて歩く姿勢。
 * 背甲は甲板ごとの面で組んだ一つのドーム。胴は尾の先から前の開口部まで一枚の面（creatureHerpKit の hull）で、下面が腹甲になる。
 * 首と頭は、曲がった背骨に沿う一枚の皮（creatureSpineKit。第49弾で作り直した）。
 *
 * | 項目 | 値 | 出典 |
 * | 直甲長 | オス 最大 86.0 cm、メス 最大 57.8 cm | Petrozzi et al. 2020, Chelonian Research Monographs 5(110)（https://doi.org/10.3854/crm.5.110.sulcata.v1.2020）、Wikipedia en "African spurred tortoise" |
 * | 甲幅／甲長 | 0.73（亜成体の実測） | Veterinary Sciences 2024, 11(12):575（https://www.mdpi.com/2306-7381/11/12/575） |
 * | 甲高／甲長 | 幼体で 0.556。成体ほど低く平たい | Merchán et al. 2005（SciELO）、Eravci Yalin et al. 2024, Animals 14(18):2664 |
 * | 腹甲長／甲長 | 0.82〜0.86 | 同上（Veterinary Sciences 2024、Merchán et al. 2005） |
 * | 背甲の形 | 幅の広い楕円。頭頂は平たく、脇は急に落ちる。前の中央に深い切れ込み | Animal Diversity Web "Geochelone sulcata"（https://animaldiversity.org/accounts/Geochelone_sulcata/） |
 * | 甲板 | 椎甲板5、肋甲板 左右4、縁甲板 左右11、臀甲板1（分かれず下を向く）。項甲板は無い | Petrozzi et al. 2020、ADW |
 * | 縁甲板 | 前と後ろはぎざぎざ。後ろは上へ反る。成熟したオスは前も反る | ADW、Petrozzi et al. 2020 |
 * | 腹甲 | 象牙色。喉甲板は1対で前へ突き出し、二またになる（オスで大きい） | ADW、Petrozzi et al. 2020 |
 * | あし | 前足の前面に大きく厚いうろこが重なる（縦4〜5列）。爪は前5本・後ろ4本。腿の後ろに円すい形の大きな突起が2〜3個 | ADW、Naturalis "Turtles of the World" |
 * | 頭 | 中くらい。上あごはわずかに鉤状、吻は突き出ない。頭骨の幅／長さ 0.69、高さ／長さ 0.44 | ADW、Skull Base（https://skullbase.info/skulls/reptiles/african_spurred_tortoise/） |
 * | 色 | 背甲は一様な黄褐色〜砂色、継ぎ目は暗い褐色、同心の成長輪がはっきり出る。皮膚は黄金色〜黄褐色、頭は褐色であごは少し濃い | ADW、Petrozzi et al. 2020 |
 * 推定で決めた値：甲高／甲長 0.45（成体は幼体より低いという記載から）、甲幅／甲長 0.75、甲長／全長 0.84、頭長 0.125・頭幅 0.086（全長比。皮をふくむ）、
 *   歩くときの腹甲の高さ（全長の 0.05。「低〜中程度」の記載のみ）、脚の太さと長さ、尾の長さ、前足のうろこの1列の枚数（4枚）。
 */
const D = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SCL = 0.84; // 直甲長
const [CX, A, B] = [-0.04, SCL / 2, (SCL * 0.75) / 2]; // 背甲の中心、長さの半分、幅の半分
const Y0 = 0.05; // 腹甲の下面
const TOP = Y0 + SCL * 0.45; // 背甲の頂
const PN = 2.4; // 上から見た輪郭の角ばり（2 で楕円）
const rimY = (X) => 0.125 + 0.075 * smooth(0.35, 1, X) + 0.03 * smooth(0.4, 1, -X); // 縁の高さ（前は首と前足の上で高い）

/** 甲板の割り付けの半径 q → 実際の半径と高さ。脇が急に落ちるので、縁に近いほど q の間を高さに多く割り当てる（縁甲板は高さの約3分の1） */
const RAD_Q = curve([[0, 0], [0.3, 0.33], [0.55, 0.625], [0.72, 0.83], [0.86, 0.965], [0.94, 1], [1, 1.015], [1.12, 1.09]]);
const HGT_Q = curve([[0, 1], [0.15, 0.997], [0.3, 0.975], [0.55, 0.86], [0.72, 0.66], [0.86, 0.36], [0.94, 0.15], [1, 0], [1.12, -0.02]]);
/** 上から見た位置（単位円の中の X・Z）→ 背甲の面の点。頭頂は平たく、脇は急に落ちる */
function dome(X, Z) {
  const th = Math.atan2(Z, X);
  const rho = Math.pow(Math.abs(Math.cos(th)) ** PN + Math.abs(Math.sin(th)) ** PN, -1 / PN);
  const r = Math.min(1.12, Math.hypot(X, Z));
  const h = HGT_Q(r);
  const edge = smooth(0.88, 1.04, r);
  const mid = 1 - smooth(0.12, 0.3, Math.abs(Z));
  const flare = edge * (smooth(0.35, 0.8, -X) * (1 - mid) + smooth(0.45, 0.85, X) * 0.5); // 後ろの縁甲板は上へ反る（オスは前も）
  const down = edge * smooth(0.8, 0.95, -X) * mid; // 臀甲板は下を向く
  const k = rho * (1 + flare * 0.05) * (r > 1e-6 ? RAD_Q(r) / r : 1.1);
  return V(CX + X * A * k, rimY(X) + (TOP - rimY(X)) * h + flare * 0.02 - down * 0.012, Z * B * k);
}

export const RING = 0.86; // 縁甲板の内側の輪
export const ring = (deg, r = RING) => [Math.cos(deg * D) * r, Math.sin(deg * D) * r];
export const EDGE = [0, 11, 26.8, 42.6, 58.4, 74.2, 90, 105.8, 121.6, 137.4, 153.2, 169]; // 縁甲板の境の角度（前の正中 0° → 後ろ）
/** 甲板の輪郭（上から見た多角形）。右半分（Z > 0）と正中の甲板 */
export function scutes() {
  const vx = [ring(11)[0], 0.55, 0.19, -0.19, -0.55, ring(169)[0]]; // 椎甲板の境
  const vz = [ring(11)[1], 0.22, 0.22, 0.22, 0.22, ring(169)[1]]; // 境での半幅
  const vm = [0.3, 0.33, 0.33, 0.33, 0.29]; // 中ほどの角（肋甲板の境が当たる）
  const xm = (i) => (vx[i] + vx[i + 1]) / 2;
  const out = [];
  for (let i = 0; i < 5; i++) {
    const pts = [[vx[i], vz[i]], [xm(i), vm[i]], [vx[i + 1], vz[i + 1]], [vx[i + 1], -vz[i + 1]], [xm(i), -vm[i]], [vx[i], -vz[i]]];
    if (i === 0) pts.push(ring(0)); // 項甲板が無いので、第1椎甲板が前の縁まで届く
    if (i === 4) pts.splice(3, 0, ring(180));
    out.push({ kind: 'v', mid: true, pts });
  }
  const seam = [1, 4, 6, 8, 11]; // 肋甲板の境に当たる縁甲板の境（EDGE の番号）
  for (let i = 0; i < 4; i++) {
    const inner = [[xm(i), vm[i]], [vx[i + 1], vz[i + 1]], [xm(i + 1), vm[i + 1]]];
    const chain = i === 0 ? [[vx[0], vz[0]], ...inner] : i === 3 ? [...inner, [vx[5], vz[5]]] : inner;
    const arc = [];
    for (let k = seam[i + 1]; k >= seam[i]; k--) arc.push(ring(EDGE[k]));
    out.push({ kind: 'c', pts: [...chain, ...arc.slice(i === 3 ? 1 : 0, i === 0 ? -1 : undefined)] });
  }
  for (let k = 0; k < 11; k++) {
    const [a0, a1] = [EDGE[k], EDGE[k + 1]];
    const tooth = a1 < 45 || a0 > 120 ? [ring(a1 - 2, 1.065)] : []; // 前と後ろはぎざぎざ（後ろの角が出る）。隣の甲板とは同じ辺を使い、隙間を作らない
    out.push({ kind: 'm', pts: [ring(a0), ring(a0, k === 0 ? 0.94 : 1), ...tooth, ring(a1, 1), ring(a1)] }); // 正中は深い切れ込み
  }
  out.push({ kind: 'm', mid: true, pts: [ring(169), ring(169, 1), ring(180, 1.02), ring(191, 1), ring(191)] }); // 臀甲板
  return out;
}

/** 背甲：甲板ごとに、暗い継ぎ目 → 成長輪（2段）→ 中央 の順に面を張る */
function carapace(c) {
  const shell = c.colors.body;
  const [seamHex, ringA, ringB, topHex] = [mix(shell, 0x4a3a28, 0.6), mix(shell, 0x7e6240, 0.34), mix(shell, 0x7e6240, 0.16), mix(shell, 0xe8d8b0, 0.18)];
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  const core = V(CX, 0.2, 0);
  const tri = (a, b, c2, hex) => {
    const n = b.clone().sub(a).cross(c2.clone().sub(a));
    const o = n.dot(a.clone().add(b).add(c2).divideScalar(3).sub(core)) < 0 ? [a, c2, b] : [a, b, c2]; // 面を外へ向ける
    for (const p of o) pos.push(p.x, p.y, p.z);
    C.set(hex);
    for (let k = 0; k < 3; k++) col.push(C.r, C.g, C.b);
  };
  for (const sc of scutes()) for (const s of sc.mid ? [1] : [1, -1]) {
    const P = sc.pts.map(([x, z]) => [x, z * s]);
    const n = P.length;
    const c0 = P.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n], [0, 0]);
    const big = sc.kind !== 'm';
    const lift = big ? 0.012 : 0.004;
    const at = (f, up) => P.map(([x, z]) => dome(c0[0] + (x - c0[0]) * f, c0[1] + (z - c0[1]) * f).add(V(0, up, 0)));
    const rings = big ? [at(1, 0), at(0.93, lift * 0.45), at(0.76, lift * 0.7), at(0.57, lift * 0.9), at(0.38, lift)] : [at(1, 0), at(0.82, lift)];
    const hexes = big ? [seamHex, ringA, ringB, shell] : [seamHex];
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      tri(rings[j][i], rings[j][k], rings[j + 1][i], hexes[j]);
      tri(rings[j][k], rings[j + 1][k], rings[j + 1][i], hexes[j]);
    }
    const last = rings[rings.length - 1];
    const top = dome(c0[0], c0[1]).add(V(0, lift * 1.1, 0));
    for (let i = 0; i < n; i++) tri(last[i], last[(i + 1) % n], top, big ? topHex : sc.mid ? topHex : hash3(c0[0], 0, c0[1]) < 0.5 ? shell : ringB);
  }
  // 縁の内側をふさぐ（甲羅を閉じた形にする。下からは体と腹甲で隠れる）
  const under = V(CX, 0.16, 0);
  for (let a = 0; a < 360; a += 15) tri(dome(...ring(a + 15, 1)), dome(...ring(a, 1)), under, seamHex);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.userData.wound = true; // 面は外向きにそろえてある
  return g;
}

// 体：[x, 幅の広い高さ, 背まで, 腹まで, 半幅, 丸み]。胴は甲羅の中にあり、下面が腹甲（平ら）
const BODY = profile([
  [-0.475, 0.13, 0.004, 0.004, 0.004, 1], [-0.445, 0.13, 0.018, 0.02, 0.02, 1], [-0.4, 0.13, 0.04, 0.05, 0.08, 0.9], // 尾（短い円すい）〜後ろの開口部
  [-0.3, 0.12, 0.06, 0.07, 0.22, 0.6], [-0.1, 0.12, 0.08, 0.07, 0.3, 0.55], [0.12, 0.12, 0.08, 0.07, 0.29, 0.55], // 胴（脇は縁甲板につながる橋）
  [0.27, 0.13, 0.07, 0.076, 0.19, 0.65], [0.315, 0.135, 0.05, 0.06, 0.12, 0.8], [0.335, 0.135, 0.01, 0.015, 0.03, 1], // 前の開口部
]);
const BODY_X = [-0.475, -0.468, -0.445, -0.4, -0.34, -0.25, -0.1, 0.05, 0.18, 0.27, 0.3, 0.32, 0.335];

/* 首と頭：s は首の付け根（甲羅の中）0 → 口先 HEAD */
const HEAD = 0.26;
const NECK = spineBody(backbone({ from: 0, to: HEAD, o: [0.265, 0.132, 0], pitch: curve([[0, 26], [0.07, 40], [0.12, 26], [0.155, 5], [0.26, -5]]) }), [
  [0, trunk(50, 58, 64)], [0.05, trunk(44, 50, 54)], [0.095, trunk(37, 41, 44)], [0.125, trunk(33, 36, 38.5)],
  [0.15, skull(34, [26, 25], [39, 6], [38, -12], [31, -25], -34)], [0.175, skull(37, [30, 29], [43.5, 8], [42, -12.5], [34, -25], -32)],
  [0.2, skull(36, [30, 27], [41, 6], [40.5, -12.5], [32, -23], -29)], [0.222, skull(32, [25.5, 23], [35, 5], [36, -12], [28, -21], -26)],
  [0.24, skull(26, [19, 18], [28, 3], [29, -12], [21, -18.5], -22)], [0.252, skull(19, [12.5, 12.5], [20, 1], [21, -13.5], [14, -17.5], -19)], [0.26, skull(10, [6, 6.5], [10, -1], [10.5, -15], [7, -17], -17.5)],
]);

function headParts(hide, brown) {
  const dark = mix(brown, 0x3a2a1c, 0.4);
  const fold = mix(hide, 0x6a5234, 0.4);
  const parts = [NECK.skin([0, 0.03, 0.055, 0.078, 0.098, 0.118, 0.137, 0.155, 0.174, 0.193, 0.21, 0.223, 0.235, 0.245, 0.253, 0.26], (s, t, h) => {
    if (s < 0.14) return mix(fold, hide, 0.25 + 0.7 * h); // しわのある首
    const base = t > 6.5 ? mix(brown, dark, 0.35 + 0.4 * smooth(0.2, 0.26, s)) : mix(brown, hide, 0.35 + 0.3 * smooth(4, 6, t)); // あごは少し濃い
    return s > 0.243 ? mix(base, dark, 0.35) : mix(base, h > 0.5 ? hide : dark, Math.abs(h - 0.5) * 0.55); // 口先は角質のくちばし
  })];
  for (const s of [-1, 1]) {
    const e = NECK.on(0.2145, 3.9, s, -0.002);
    parts.push(eyeRings(e.p, e.n, [[0.0118, 0, mix(brown, hide, 0.5)], [0.0092, 0.0036, mix(brown, dark, 0.7)], [0.0068, 0.0046, 0x1a130d]], { k: 10, stretch: 1.15, glint: 0.0012 }));
    const n = NECK.on(0.2535, 2.6, s, 0);
    parts.push(eyeRings(n.p, n.n, [[0.0028, 0, dark], [0.0016, 0.0006, 0x1a130d]], { k: 6 }));
    const ear = NECK.on(0.166, 5.6, s, 0); // 鼓膜
    parts.push(eyeRings(ear.p, ear.n, [[0.0088, 0, mix(brown, dark, 0.2)], [0.0062, 0.001, mix(brown, dark, 0.5)]], { k: 8 }));
  }
  parts.push(NECK.seam([[0.2595, 6.5], [0.254, 6.5], [0.246, 6.5], [0.236, 6.5], [0.224, 6.5], [0.21, 6.5], [0.196, 6.45], [0.184, 6.2]], 0.0026, dark));
  return parts;
}

function tortoise(c) {
  const { body: shell, fin: hide } = c.colors;
  const plastron = mix(c.colors.belly, 0xd9d2c6, 0.62); // 象牙色（下向きの面で黄に濁らない彩度にする）
  const wrinkle = mix(hide, 0x6a5234, 0.35);
  const brown = mix(hide, 0x6a4a2c, 0.45);
  const sk = hull(BODY, BODY_X, [0, 35, 70, 100, 130, 155, 180], ({ x, deg, h }) => {
    if (x > 0.3 || x < -0.39) return h < 0.3 ? wrinkle : hide; // 首・尾の皮膚
    return deg > 100 ? plastron : mix(shell, plastron, 0.4); // 腹甲と橋
  });
  const parts = [carapace(c), sk.geo, ...headParts(hide, brown)];
  for (const s of [-1, 1]) {
    // 喉甲板：腹甲の前の端が1対で前へ突き出し、二またになる
    parts.push(blade([[0.25, 0.063, s * 0.03], [0.32, 0.066, s * 0.028], [0.368, 0.073, s * 0.033]], [0.034, 0.027, 0.012], [0.013, 0.012, 0.007], [0, 0, 1], () => mix(plastron, shell, 0.4)));
    // 前足：ひじを外へ張り、前腕は前後に平たい。前面に大きなうろこが重なる（縦4列）。爪5本
    const fore = spine([[0.25, 0.15, s * 0.15], [0.315, 0.13, s * 0.27], [0.328, 0.06, s * 0.278], [0.33, 0.0, s * 0.275]], [[0.055, 0.055], [0.05, 0.058], [0.042, 0.06], [0.042, 0.056]], 7);
    let list = []; // うろこ・爪・蹴爪
    const front = body(fore, (j, i) => (hash3(j, i, s) < 0.3 ? wrinkle : hide), 7);
    for (let k = 2; k <= 5; k++) for (const a of [-60, -20, 20, 60]) {
      const q = onSpine(fore, k, (a + (k % 2) * 20) * D, -0.004);
      list.push({ p: q.p, n: q.n, long: V(0, 1, 0), len: 0.021, w: 0.018, h: 0.0075, lean: -0.6, hex: (k + a / 20) % 2 ? mix(hide, 0xf0e0b8, 0.16) : mix(hide, 0x8a6a40, 0.22) });
    }
    for (let k = 0; k < 5; k++) {
      const a = (k - 2) * 28 * D;
      list.push({ p: V(0.33 + Math.cos(a) * 0.04, 0.012, s * 0.275 + Math.sin(a) * 0.052), n: V(Math.cos(a), -0.35, Math.sin(a)), long: V(0, 1, 0), len: 0.01, w: 0.01, h: 0.032, hex: 0x5a4a34 });
    }
    parts.push(...gaitLeg([front, spikes(list)], [0.25, 0.15, s * 0.15], [0.33, 0.0, s * 0.275]));
    list = [];
    // 後ろ足：柱のようにまっすぐ下りる。爪4本。腿の後ろに蹴爪（3個）
    const hind = spine([[-0.27, 0.15, s * 0.14], [-0.315, 0.11, s * 0.215], [-0.325, 0.05, s * 0.222], [-0.325, 0.0, s * 0.222]], [0.06, 0.058, 0.052, 0.052], 6);
    const rear = body(hind, (j, i) => (hash3(j + 5, i, s) < 0.3 ? wrinkle : hide), 7);
    for (let k = 0; k < 4; k++) {
      const a = (k - 1.5) * 30 * D;
      list.push({ p: V(-0.325 + Math.cos(a) * 0.045, 0.012, s * 0.222 + Math.sin(a) * 0.045), n: V(Math.cos(a), -0.35, Math.sin(a)), long: V(0, 1, 0), len: 0.01, w: 0.01, h: 0.028, hex: 0x5a4a34 });
    }
    for (const [x, y, z, h] of [[-0.372, 0.115, 0.19, 0.048], [-0.368, 0.085, 0.205, 0.04], [-0.38, 0.13, 0.145, 0.034]]) list.push({ p: V(x, y, s * z), n: V(-1, -0.15, s * 0.2), long: V(0, 1, 0), len: 0.015, w: 0.015, h, hex: mix(hide, 0xf0e0b8, 0.25) });
    parts.push(...gaitLeg([rear, spikes(list)], [-0.27, 0.15, s * 0.14], [-0.325, 0.0, s * 0.222]));
  }
  fitLength(parts);
  finish(parts);
  parts.forEach((g) => { g.userData.photo = true; }); // 砂色と象牙色が、陰影で橙に濁らないように
  return parts;
}

export const tortoiseKind = (c) => (c.kind === 'tortoise' ? tortoise(c) : null);
