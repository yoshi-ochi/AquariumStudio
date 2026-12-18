import * as THREE from 'three';
import { rod, mix, lump, spine, body, patch, blade, wound } from './creatureKit.js';
import { skin, skinLoft, coreSections } from './creatureSkin.js';

/**
 * 尾のある両生類（c.kind = 'newt'：アカハライモリ、'axolotl'：ウーパールーパー）。全長を1、+X が頭、y=0 が地面。
 *
 * 尾の先から鼻先まで、一枚の皮で作る（creatureSkin）。体の芯の線と、芯から背・腹までの厚み、左右の半幅を並べる。
 * 脚は付け根を皮の中に埋めた別の部品。
 *
 * 体のつくり（共通）：
 *   頭は平たく幅広い。胴は円筒形で、脚は体の脇から横へ出て、ひじ・ひざを張って歩く（はう歩き方）。
 *   前足の指は4本、後ろ足の指は5本。尾は全長の4〜5割で、左右に平たい。
 */
const D = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** 面ごとのふぞろいな値（0〜1） */
export const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

/** 脚：付け根 → ひじ・ひざ → 手首・足首の管と、足首から扇に広がる指 */
export function leg(solid, pts, radii, hexFn, { n, len, spread, dir, r, hex, claw = null }) {
  const parts = [body(spine(pts, radii, 6), hexFn, 6)];
  const foot = V(...pts[pts.length - 1]);
  const d0 = V(dir[0], 0, dir[1]).normalize();
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * spread * D;
    const d = d0.clone().applyAxisAngle(V(0, 1, 0), a);
    const tip = foot.clone().addScaledVector(d, len * (1 - Math.abs(i / (n - 1) - 0.5) * 0.5)).setY(r * 0.8);
    parts.push(rod(solid, r, r * 0.55, foot.toArray(), tip.toArray(), hex, 4));
    if (claw) parts.push(rod(solid, r * 0.55, r * 0.1, tip.toArray(), tip.clone().addScaledVector(d, len * 0.3).setY(0.001).toArray(), claw, 3));
  }
  return parts;
}

/**
 * アカハライモリ。全長 8〜13cm、尾はその4割ほどで、オスは幅が広く先が急に細くなる。
 * 皮膚は細かいいぼでざらつく。目の後ろに耳腺のふくらみがあり、頭の後ろで幅が広がる。背の正中に低い隆起。
 * 背は黒褐色、腹は赤〜橙で不規則な黒い斑が散る。赤はあご・脚の裏・尾の下のふちまで続き、体の脇に橙の点が並ぶ。
 */
const NEWT = coreSections([
  [-0.5, 0.05, 0.005, 0.005, 0.002], [-0.455, 0.052, 0.03, 0.026, 0.006], [-0.35, 0.054, 0.045, 0.04, 0.012], [-0.23, 0.058, 0.05, 0.046, 0.022], [-0.12, 0.062, 0.052, 0.05, 0.036], // 尾（左右に平たく、縦に広い）
  [-0.05, 0.066, 0.056, 0.056, 0.05], [0.05, 0.07, 0.06, 0.062, 0.06], [0.15, 0.07, 0.06, 0.062, 0.06], [0.24, 0.068, 0.054, 0.056, 0.054], // 腰〜胸
  [0.31, 0.068, 0.044, 0.046, 0.045], [0.36, 0.07, 0.04, 0.042, 0.05, 0.45, 0.9], [0.41, 0.07, 0.037, 0.038, 0.053, 0.45, 0.85], // 首〜耳腺（幅が広がる）
  [0.455, 0.068, 0.03, 0.033, 0.046, 0.45, 0.85], [0.485, 0.064, 0.021, 0.025, 0.033, 0.5, 0.85], [0.5, 0.062, 0.006, 0.008, 0.01], // 目〜鼻先
]);

function newt(c, { solid }) {
  const { body: black, belly: red } = c.colors;
  const sk = skin(NEWT, { sub: 2 });
  const parts = [skinLoft(sk, (u, k, j, i) => {
    if (k >= 6) {
      if (u < 4.5) return Math.floor(u * 2.4) % 2 ? black : red; // 尾の下のふち：赤に黒い帯
      return hash(j, i) < 0.3 ? black : mix(red, 0xf07a2a, hash(i, j) * 0.5); // 腹：赤〜橙に不規則な黒い斑
    }
    if (k === 5) return u > 4.5 && hash(j * 3, i) < 0.35 ? red : black; // 赤と黒の境はふぞろい
    const grain = hash(j, i * 7); // いぼのざらつき
    return k <= 1 ? mix(black, 0x000000, 0.25) : grain < 0.3 ? mix(black, 0x6a5a48, 0.16) : black;
  })];
  for (const s of [-1, 1]) {
    const e = sk.at(12.1, s * 58 * D, 0);
    parts.push(lump(solid, 0.011, 0x0a0a0c, new THREE.Matrix4().setPosition(e.p)));
    for (const u of [5.6, 6.3, 7, 7.7, 8.4, 9.2]) { // 体の脇の橙の点
      const q = sk.at(u, s * (92 + hash(u, 1) * 10) * D, 0.001);
      parts.push(patch(solid, q.p, q.n, 0.0045, 0.0045, mix(red, 0xf07a2a, 0.4), 5));
    }
    const skinHex = (j) => (j >= 3 ? mix(black, red, 0.5) : black);
    const sh = sk.at(8.6, s * 118 * D, -0.012).p;
    parts.push(...leg(solid, [sh.toArray(), [0.25, 0.06, s * 0.112], [0.3, 0.008, s * 0.13]], [0.02, 0.016, 0.011], skinHex, { n: 4, len: 0.036, spread: 110, dir: [1, s * 0.5], r: 0.0045, hex: mix(black, red, 0.6) }));
    const hip = sk.at(5.1, s * 116 * D, -0.012).p;
    parts.push(...leg(solid, [hip.toArray(), [-0.02, 0.06, s * 0.115], [-0.085, 0.008, s * 0.135]], [0.022, 0.018, 0.012], skinHex, { n: 5, len: 0.04, spread: 130, dir: [0.7, s * 0.7], r: 0.0045, hex: mix(black, red, 0.6) }));
  }
  return wound(parts);
}

/**
 * ウーパールーパー（メキシコサラマンダー）。幼生の姿のまま大人になる。全長 23〜25cm、尾はその半分近く。
 * 頭は平たく幅広く（体より広い）、口は横に大きく裂ける。目は小さく、まぶたが無く、左右に離れる。
 * 頭の後ろに外えらが左右3本ずつあり、後ろ上へ伸びる軸に赤いふさが並ぶ。
 * 背びれの膜が頭のすぐ後ろから尾の先まで、腹びれの膜が総排出口から尾の先まで続く（膜は透ける）。
 * 色の系統（c.colors と c.eye）：リューシスティック（白い体に黒い目）、アルビノ（白い体に赤い目）、
 * ゴールデン（黄金色の体に淡い目）、ブラック（メラノイド。全身が黒く、えらも暗い）
 */
const AXO = coreSections([
  [-0.5, 0.082, 0.003, 0.003, 0.002], [-0.44, 0.08, 0.016, 0.016, 0.005], [-0.34, 0.078, 0.03, 0.03, 0.011], [-0.22, 0.074, 0.042, 0.04, 0.02], [-0.1, 0.072, 0.052, 0.05, 0.036], // 尾（少し持ち上がる）
  [-0.02, 0.072, 0.06, 0.058, 0.054], [0.08, 0.074, 0.064, 0.064, 0.064], [0.18, 0.074, 0.064, 0.064, 0.066], [0.26, 0.072, 0.058, 0.06, 0.064], // 腰〜胸
  [0.31, 0.072, 0.052, 0.054, 0.07], [0.36, 0.074, 0.052, 0.052, 0.086, 0.5, 0.85], [0.42, 0.072, 0.047, 0.047, 0.09, 0.5, 0.8], // 首（えらの付け根）〜頭（幅がいちばん広い）
  [0.465, 0.068, 0.038, 0.04, 0.078, 0.5, 0.8], [0.49, 0.064, 0.025, 0.028, 0.054, 0.5, 0.85], [0.5, 0.062, 0.007, 0.009, 0.013], // 目〜丸い口先
]);

function axolotl(c, { solid }) {
  const { body: base, belly, fin: fringe } = c.colors;
  const dark = c.eye === undefined; // 目の色の指定が無い系統は黒い目
  const sk = skin(AXO, { sub: 2 });
  const parts = [skinLoft(sk, (u, k, j, i) => {
    if (u > 11.3 && k === 4) return mix(base, fringe, 0.3); // 横に裂けた口の線
    return k >= 5 ? belly : hash(j, i) < 0.25 ? mix(base, belly, 0.5) : base;
  })];
  // 背びれ・腹びれの膜（透ける）。皮の背の線・腹の線から立てる
  const film = new THREE.Color(base).getHSL({}).l < 0.3 ? mix(base, 0x6a6a78, 0.35) : mix(base, 0xdcdce6, 0.45); // 黒い系統は膜も暗い
  const membrane = (u0, u1, a, hs) => {
    const us = hs.map((_, k) => u0 + ((u1 - u0) * k) / (hs.length - 1));
    const pts = us.map((u, k) => { const q = sk.at(u, a, 0); return q.p.add(V(0, (a ? -1 : 1) * hs[k] * 0.5, 0)).toArray(); });
    const g = blade(pts, hs.map((h) => h * 0.5 + 0.004), 0.0018, [0, 1, 0], () => film);
    g.userData.clear = true;
    g.userData.opacity = 0.55;
    return g;
  };
  parts.push(membrane(9.2, 0, 0, [0.004, 0.012, 0.016, 0.022, 0.034, 0.05, 0.05, 0.036, 0.012]));
  parts.push(membrane(4.8, 0, Math.PI, [0.004, 0.022, 0.034, 0.034, 0.022, 0.008]));
  for (const s of [-1, 1]) {
    const e = sk.at(12.35, s * 60 * D, 0);
    parts.push(lump(solid, 0.0085, dark ? 0x101014 : c.eye, new THREE.Matrix4().setPosition(e.p)));
    if (!dark) parts.push(lump(solid, 0.004, 0xb02a3a, new THREE.Matrix4().setPosition(e.p.clone().addScaledVector(e.n, 0.006))));
    // 外えら：軸と、その両側に並ぶふさ（面を斜めに向け、前からも横からも見えるようにする）
    const gills = [[32, [-0.5, 0.82, s * 0.3], 0.1], [66, [-0.55, 0.45, s * 0.7], 0.11], [100, [-0.55, 0.02, s * 0.85], 0.095]];
    for (const [a, dir, len] of gills) {
      const root = sk.at(9.7, s * a * D, -0.006).p;
      const d = V(...dir).normalize();
      const pts = [0, 0.35, 0.7, 1].map((f) => root.clone().addScaledVector(d, len * f).add(V(-0.02 * f * f, 0.012 * f * f, 0)));
      const n = V(1, 0, s * 0.9).addScaledVector(d, -V(1, 0, s * 0.9).dot(d)).normalize();
      const w = new THREE.Vector3().crossVectors(d, n).normalize();
      parts.push(blade(pts.map((p) => p.toArray()), [0.008, 0.02, 0.018, 0.006], 0.002, w.toArray(), () => fringe));
      parts.push(body(spine(pts.map((p) => p.toArray()), [0.009, 0.007, 0.005, 0.0025], 4), () => mix(base, fringe, 0.25), 4));
    }
    const sh = sk.at(8.4, s * 120 * D, -0.012).p;
    parts.push(...leg(solid, [sh.toArray(), [0.215, 0.058, s * 0.12], [0.265, 0.008, s * 0.145]], [0.017, 0.013, 0.009], () => base, { n: 4, len: 0.042, spread: 110, dir: [1, s * 0.5], r: 0.0035, hex: belly }));
    const hip = sk.at(5.3, s * 118 * D, -0.012).p;
    parts.push(...leg(solid, [hip.toArray(), [0.0, 0.058, s * 0.116], [-0.05, 0.008, s * 0.14]], [0.018, 0.014, 0.009], () => base, { n: 5, len: 0.044, spread: 130, dir: [0.7, s * 0.7], r: 0.0035, hex: belly }));
  }
  wound(parts).forEach((g) => { g.userData.photo = true; }); // 色の系統は決まった色なので、陰影で色相を動かさない
  return parts;
}

const KINDS = { newt, axolotl };
export const herpKind = (c, helpers) => (KINDS[c.kind] ? KINDS[c.kind](c, helpers) : null);
