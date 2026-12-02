import * as THREE from 'three';
import { mix, smooth, lump, spine, onSpine, body, basis, blade, wound } from './creatureKit.js';
import { skin, skinLoft, coreSections } from './creatureSkin.js';
import { hash } from './creatureSoftHerp.js';

/**
 * ケヅメリクガメ（c.kind = 'tortoise'）。全長を1、+X が頭、y=0 が地面。脚を立てて歩く姿勢。
 *
 * 甲羅（背甲）は甲板ごとの面で組んだ一つのドーム。体は、尾の先から口先まで一枚の皮（creatureSkin）で、
 * 胴の下面がそのまま腹甲になり、首と頭は継ぎ目なく前へ伸びる。脚は付け根を体の中に埋めた別の部品。
 *
 * 体のつくり：
 *   背甲は幅の広い楕円で、頭頂が平たく、脇は急に落ちる。甲板は椎甲板5枚、肋甲板が左右4枚ずつ、縁甲板が左右11枚ずつ、
 *   後ろの中央に臀甲板1枚。項甲板は無い。甲板には年輪のような同心の溝があり、中央が少し盛り上がる。
 *   前と後ろの縁甲板は外へ反って、ぎざぎざになる。腹甲の前の端（喉甲板）は二またに分かれて、首の下へ突き出す。
 *   前足は前後に平たく、前の面を大きなうろこが重なって覆う。爪は5本。後ろ足は柱のようで爪は4本。
 *   後ろ足の付け根（腿の後ろ）に、円すい形の大きな突起（蹴爪）が2〜3個ある。
 * 色：甲羅も皮膚も砂色〜黄褐色。甲板の境は暗い褐色
 */
const D = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const [CX, A, B, TOP] = [-0.06, 0.44, 0.32, 0.5]; // 背甲の中心の x、長さの半分、幅の半分、頭頂の高さ
const rimY = (X) => 0.15 + 0.07 * smooth(0.3, 1, X) - 0.01 * smooth(0.3, 1, -X); // 縁の高さ（前は首の上で高い）

/** 上から見た位置（X・Z は −1〜1）→ 背甲の面の点。前と後ろの縁は外へ反る */
function dome(X, Z) {
  const r = Math.min(1.08, Math.hypot(X, Z));
  const h = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, r), 2.4)), 0.8);
  const flare = smooth(0.9, 1.04, r) * smooth(0.45, 0.9, Math.abs(X)); // 反り返り
  return V(CX + X * A * (1 + flare * 0.05), rimY(X) + (TOP - rimY(X)) * h + flare * 0.018, Z * B * (1 + flare * 0.05));
}

const ring = (deg, r = 0.88) => [Math.cos(deg * D) * r, Math.sin(deg * D) * r];
/** 甲板の輪郭（上から見た多角形）。右半分（Z > 0）と正中の甲板 */
function scutes() {
  const xs = [0.88, 0.55, 0.19, -0.19, -0.55, -0.88]; // 椎甲板の境
  const zs = [0.17, 0.22, 0.22, 0.22, 0.22, 0.19]; // 境での半幅
  const zm = [0.3, 0.33, 0.33, 0.33, 0.3]; // 中ほどの角（ここに肋甲板の境が当たる）
  const xm = (i) => (xs[i] + xs[i + 1]) / 2;
  const out = [];
  for (let i = 0; i < 5; i++) out.push({ kind: 'v', mid: true, pts: [[xs[i], zs[i]], [xm(i), zm[i]], [xs[i + 1], zs[i + 1]], [xs[i + 1], -zs[i + 1]], [xm(i), -zm[i]], [xs[i], -zs[i]]] });
  const seam = [10.9, 62, 90, 118, 167.8]; // 肋甲板の境が縁の輪に当たる角度
  const inner = [
    [[xs[0], zs[0]], [xm(0), zm[0]], [xs[1], zs[1]], [xm(1), zm[1]]],
    [[xm(1), zm[1]], [xs[2], zs[2]], [xm(2), zm[2]]],
    [[xm(2), zm[2]], [xs[3], zs[3]], [xm(3), zm[3]]],
    [[xm(3), zm[3]], [xs[4], zs[4]], [xm(4), zm[4]], [xs[5], zs[5]]],
  ];
  for (let i = 0; i < 4; i++) {
    const arc = [];
    for (let k = 3; k >= 0; k--) arc.push(ring(seam[i] + ((seam[i + 1] - seam[i]) * k) / 3));
    out.push({ kind: 'c', pts: [...inner[i], ...arc.slice(i === 3 ? 1 : 0, i === 0 ? 3 : 4)] });
  }
  // 縁甲板：前の1枚（正中〜10.9°）＋10枚、後ろの中央に臀甲板
  const edge = [0, 10.9];
  for (let k = 1; k <= 10; k++) edge.push(10.9 + (156.9 * k) / 10);
  for (let k = 0; k < 11; k++) {
    const [a0, a1] = [edge[k], edge[k + 1]];
    const tooth = a1 < 50 || a0 > 125 ? 1.05 : 1; // 前と後ろはぎざぎざ（後ろの角が出る）
    out.push({ kind: 'm', pts: [ring(a0), ring(a0, 1), ring(a1, tooth), ring(a1)] });
  }
  out.push({ kind: 'm', mid: true, pts: [ring(167.8), ring(167.8, 1.02), ring(180, 1.05), ring(192.2, 1.02), ring(192.2)] });
  return out;
}

/** 背甲：甲板ごとに、暗い境 → 溝の輪 → 盛り上がった中央 の3段で面を張る */
function carapace(c) {
  const shell = c.colors.body;
  const [seamHex, grooveHex, topHex] = [mix(shell, 0x4a3a28, 0.55), mix(shell, 0x8a6a40, 0.3), mix(shell, 0xf0e0b8, 0.3)];
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  const mid = V(CX, 0.2, 0);
  const tri = (a, b, c2, hex) => {
    const n = b.clone().sub(a).cross(c2.clone().sub(a));
    const o = n.dot(a.clone().add(b).add(c2).divideScalar(3).sub(mid)) < 0 ? [a, c2, b] : [a, b, c2]; // 面を外へ向ける
    for (const p of o) pos.push(p.x, p.y, p.z);
    C.set(hex);
    for (let k = 0; k < 3; k++) col.push(C.r, C.g, C.b);
  };
  for (const sc of scutes()) for (const s of sc.mid ? [1] : [1, -1]) {
    const P = sc.pts.map(([x, z]) => [x, z * s]);
    const n = P.length;
    const c0 = P.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n], [0, 0]);
    const lift = sc.kind === 'm' ? 0.004 : 0.014;
    const at = (f, up) => P.map(([x, z]) => dome(c0[0] + (x - c0[0]) * f, c0[1] + (z - c0[1]) * f).add(V(0, up, 0)));
    const rings = sc.kind === 'm' ? [at(1, 0), at(0.8, lift)] : [at(1, 0), at(0.9, lift * 0.4), at(0.5, lift)];
    const hexes = sc.kind === 'm' ? [seamHex] : [seamHex, hash(c0[0] * 9, c0[1] * 7 + s) < 0.5 ? grooveHex : shell];
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      tri(rings[j][i], rings[j][k], rings[j + 1][i], hexes[j]);
      tri(rings[j][k], rings[j + 1][k], rings[j + 1][i], hexes[j]);
    }
    const last = rings[rings.length - 1];
    const top = dome(c0[0], c0[1]).add(V(0, lift * 1.15, 0));
    for (let i = 0; i < n; i++) tri(last[i], last[(i + 1) % n], top, sc.kind === 'm' ? shell : topHex);
  }
  // 縁の内側をふさぐ（甲羅を閉じた形にする。下からは体と腹甲で隠れる）
  const under = V(CX, 0.17, 0);
  for (let a = 0; a < 360; a += 15) tri(dome(...ring(a + 15, 1)), dome(...ring(a, 1)), under, seamHex);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

// 体の芯：[x, y, 芯から背まで, 芯から腹まで, 半幅, いちばん広い所, 角の丸み]。胴は甲羅の中にあり、下面が腹甲
const CORE = [
  [-0.475, 0.165, 0.004, 0.004, 0.004], [-0.43, 0.17, 0.02, 0.022, 0.026], [-0.36, 0.18, 0.05, 0.065, 0.13, 0.6, 0.8], // 尾〜後ろの開口部
  [-0.25, 0.19, 0.07, 0.09, 0.25, 0.65, 0.6], [-0.06, 0.2, 0.08, 0.1, 0.3, 0.65, 0.6], [0.14, 0.2, 0.08, 0.1, 0.27, 0.65, 0.6], // 胴（下は平らな腹甲、脇は縁甲板につながる橋）
  [0.26, 0.21, 0.07, 0.09, 0.15, 0.55, 0.8], [0.32, 0.245, 0.058, 0.058, 0.074], [0.38, 0.27, 0.046, 0.046, 0.05], // 前の開口部〜首
  [0.42, 0.288, 0.045, 0.042, 0.052, 0.5, 0.85], [0.455, 0.296, 0.042, 0.04, 0.052, 0.5, 0.8], [0.485, 0.296, 0.032, 0.034, 0.042, 0.5, 0.8], // 頭（短く角ばる）
  [0.5, 0.292, 0.012, 0.018, 0.022], [0.503, 0.29, 0.003, 0.004, 0.004],
];

function tortoise(c, { solid }) {
  const { belly: plastron, fin: hide } = c.colors;
  const wrinkle = mix(hide, 0x6a5234, 0.35);
  const sk = skin(coreSections(CORE), { sub: 2, half: [0, 35, 70, 100, 130, 155, 180] });
  const parts = [carapace(c), skinLoft(sk, (u, k, j, i) => {
    if (u > 11.2 && k >= 2 && k <= 3) return mix(hide, 0x5a4a38, 0.5); // くちばし
    if (u > 6.4 || u < 2.3) return hash(j, i) < 0.3 ? wrinkle : hide; // 首・頭・尾の皮膚
    return k >= 4 ? plastron : mix(c.colors.body, plastron, 0.4); // 腹甲と橋
  })];
  // 喉甲板：腹甲の前の端が二またになって首の下へ突き出す
  for (const s of [-1, 1]) parts.push(blade([[0.24, 0.112, s * 0.045], [0.31, 0.116, s * 0.05], [0.365, 0.124, s * 0.058]], [0.045, 0.036, 0.018], [0.014, 0.012, 0.008], [0, 0, 1], () => mix(plastron, c.colors.body, 0.45)));
  for (const s of [-1, 1]) {
    const e = sk.at(10.5, s * 58 * D, 0);
    parts.push(lump(solid, 0.0095, 0x14100c, new THREE.Matrix4().setPosition(e.p)));
    // 前足：ひじを外へ張り、前後に平たい。前の面に大きなうろこが重なる。爪5本
    const fore = spine([[0.22, 0.2, s * 0.17], [0.3, 0.18, s * 0.295], [0.315, 0.09, s * 0.305], [0.32, 0.0, s * 0.3]], [[0.06, 0.06], [0.058, 0.06], [0.05, 0.062], [0.048, 0.058]], 7);
    parts.push(body(fore, (j, i) => (hash(j, i + s) < 0.3 ? wrinkle : hide), 7));
    for (let k = 2; k <= 5; k++) for (const a of [-55, -10, 35, 80]) {
      const q = onSpine(fore, k, s * (a + (k % 2) * 22) * D, -0.007);
      parts.push(solid(new THREE.IcosahedronGeometry(1, 0).scale(0.024, 0.011, 0.022), (k + a) % 2 ? mix(hide, 0xf0e0b8, 0.14) : mix(hide, 0x8a6a40, 0.2), basis(q.p.toArray(), q.n.toArray(), [0, 1, 0])));
    }
    for (let k = 0; k < 5; k++) {
      const a = (k - 2) * 28 * D;
      const p = V(0.32 + Math.cos(a) * 0.046, 0.014, s * 0.3 + Math.sin(a) * 0.055);
      parts.push(solid(new THREE.ConeGeometry(0.01, 0.034, 4), 0x5a4a34, basis(p.toArray(), [Math.cos(a), -0.35, Math.sin(a)])));
    }
    // 後ろ足：柱のようにまっすぐ下りる。爪4本。腿の後ろに蹴爪
    const hind = spine([[-0.28, 0.2, s * 0.16], [-0.33, 0.15, s * 0.235], [-0.34, 0.07, s * 0.24], [-0.34, 0.0, s * 0.24]], [0.066, 0.064, 0.058, 0.056], 6);
    parts.push(body(hind, (j, i) => (hash(j + 5, i + s) < 0.3 ? wrinkle : hide), 7));
    for (let k = 0; k < 4; k++) {
      const a = (k - 1.5) * 30 * D;
      const p = V(-0.34 + Math.cos(a) * 0.05, 0.014, s * 0.24 + Math.sin(a) * 0.05);
      parts.push(solid(new THREE.ConeGeometry(0.01, 0.03, 4), 0x5a4a34, basis(p.toArray(), [Math.cos(a), -0.35, Math.sin(a)])));
    }
    for (const [x, y, z, len] of [[-0.39, 0.15, 0.2, 0.05], [-0.385, 0.115, 0.215, 0.042], [-0.4, 0.165, 0.15, 0.036]]) parts.push(solid(new THREE.ConeGeometry(0.016, len, 5), mix(hide, 0xf0e0b8, 0.25), basis([x, y, s * z], [-1, -0.15, s * 0.2])));
  }
  wound(parts).forEach((g) => { g.userData.photo = true; }); // 砂色は写真から決めたので、陰影で色相を動かさない
  return parts;
}

export const tortoiseKind = (c, helpers) => (c.kind === 'tortoise' ? tortoise(c, helpers) : null);
