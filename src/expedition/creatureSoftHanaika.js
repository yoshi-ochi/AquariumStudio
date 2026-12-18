import * as THREE from 'three';
import { mix, loft, spine, body, patch, mirrorAngles, wound } from './creatureKit.js';

/**
 * ハナイカ（Metasepia tullbergi）。写真をなぞらず、記載の数値と文から組み立てる（体形は cuttle、c.kind = 'hanaika'）。
 * 全長1、頭が +X、海底が y = 0。
 * 記載：外套は短い楕円で後ろが丸く、幅は外套長の 60% 以上、いちばん広いのは中ほど。背の前縁は鈍い三角（130〜150°）で少しだけ出る。
 *   ひれは外套長の 94%・ほぼ同じ幅・黄色で雲のような斑があり、後ろの端で左右が広く離れる。
 *   腕はほぼ同じ長さ（4 > 3 > 2 > 1。最長で外套長の 3/4）で断面は三角、第4腕だけ幅広く平たい。保護膜は赤く、腕の先はピンク。
 *   背に1対のとぎれた肉稜があり（その両側は暗色）、大きな平たい皮弁が3対、目の上にも皮弁。頭・背・腕に黄色い斑。
 *   海底では第4腕（前あし）と、外套の腹側の後ろ寄りの三角のひだ（後ろあし）の4点で立つ。触腕はしまってあり見えない
 */
const XB = -0.5; // 外套の後ろの端
const ML = 0.52; // 外套長
const W = 0.19; // 外套の半幅（幅／外套長 0.73）
const LY = 0.12; // ひれの付く高さ
const TOP = 0.175; // ひれの線から背まで
const BOT = 0.08; // ひれの線から腹まで（腹は海底から浮く）
const HY = 0.125; // 頭の中心の高さ

/** 後ろの端 0 → peak で最大 → 前の端で k だけ細る */
const swell = (t, peak, k) => (t < peak ? Math.sqrt(1 - ((peak - t) / peak) ** 2.2) : 1 - k * ((t - peak) / (1 - peak)) ** 2);
const halfW = (t) => W * swell(t, 0.5, 0.18);
const topH = (t) => TOP * swell(t, 0.45, 0.25);
const botH = (t) => BOT * swell(t, 0.4, 0.15);
const mx = (t) => XB + t * ML;
const RIDGE = 40; // 肉稜の角度（背の中央から）
/** 外套の面の点。deg：背の中央 0° → 腹の中央 180°、s：左右 */
function onMantle(t, deg, s = 1) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const y = c > 0 ? topH(t) * c * (Math.abs(deg - RIDGE) < 1 ? 1.07 : 1) : -botH(t) * Math.pow(-c, 0.7); // 腹は平たい
  return [mx(t), LY + y, s * halfW(t) * Math.sin(a)];
}
/** 位置から決まる乱数（左右で同じ値）。模様のふちをふぞろいにする */
const hash = (x, y, z) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + Math.abs(z) * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

const C = new THREE.Color();
/**
 * 輪（同じ点数の閉じた点列）を順につないだ筒。creatureKit の loft と違い、色を三角形ごとに重心から決め（colorAt([x, y, z]) → hex）、
 * 四角の割り方を市松に入れ替える。模様のふちが格子の目に沿わず、斑がふぞろいになる
 */
function skin(rings, colorAt) {
  const pos = [];
  const col = [];
  const tri = (a, b, c) => {
    pos.push(...a, ...b, ...c);
    C.set(colorAt([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]));
    for (let k = 0; k < 3; k++) col.push(C.r, C.g, C.b);
  };
  const n = rings[0].length;
  const mid = (ring) => ring.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n, m[2] + p[2] / n], [0, 0, 0]);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [rings[j][i], rings[j + 1][i], rings[j][(i + 1) % n], rings[j + 1][(i + 1) % n]];
    if ((i + j) % 2) tri(a, b, c), tri(c, b, d);
    else tri(a, b, d), tri(a, d, c);
  }
  const last = rings[rings.length - 1];
  for (let i = 0; i < n; i++) {
    tri(mid(rings[0]), rings[0][i], rings[0][(i + 1) % n]);
    tri(mid(last), last[(i + 1) % n], last[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** 葉の形の平たい皮弁。base から tip へ立ち、long の向きに幅 a、その直角に厚み b。付け根より少し上がいちばん広い */
function flap(base, tip, long, a, b, hexBase, hexTip) {
  const B = new THREE.Vector3(...base);
  const axis = new THREE.Vector3(...tip).sub(B);
  const L = new THREE.Vector3(...long).normalize();
  const S = new THREE.Vector3().crossVectors(axis, L).normalize();
  const ring = (f, k) => [[a * k, 0], [0, b * k], [-a * k, 0], [0, -b * k]].map(([u, v]) => B.clone().addScaledVector(axis, f).addScaledVector(L, u).addScaledVector(S, v).toArray());
  return loft([ring(-0.2, 0.95), ring(0.3, 1.05), ring(0.7, 0.7), ring(1, 0.14)], (j) => (j === 2 ? hexTip : j === 1 ? mix(hexBase, hexTip, 0.35) : hexBase));
}

// 腕（+Z 側。付け根から先へ通る点、付け根の太さ）。歩く構え：第1腕は上げ、第2・第3腕は前へ広げ、第4腕は平たく海底につく。
// 長さは 4 > 3 > 2 > 1 で、第4腕が外套長の約 0.7（記載の最長は 3/4）
const ARMS = [
  { pts: [[0.14, 0.175, 0.022], [0.2, 0.25, 0.028], [0.27, 0.3, 0.034], [0.335, 0.31, 0.04]], r: 0.038 },
  { pts: [[0.15, 0.15, 0.055], [0.25, 0.185, 0.075], [0.35, 0.175, 0.095], [0.43, 0.135, 0.105]], r: 0.044 },
  { pts: [[0.15, 0.12, 0.085], [0.25, 0.12, 0.135], [0.35, 0.09, 0.17], [0.44, 0.05, 0.185]], r: 0.046 },
  { pts: [[0.135, 0.09, 0.06], [0.22, 0.045, 0.12], [0.33, 0.02, 0.16], [0.45, 0.014, 0.175]], r: 0.05, flat: true },
];
// 腕の背側の色（付け根 → 先。D 暗色／Y 黄／y くすんだ黄／K 先のピンク）。黄色い斑は外側の面だけに置き、輪の縞にしない
const ARM_OUT = 'DDyYyDDK';
const ARM_IN = 'DDDDDDDK';

export function hanaika(c, { grid, solid }) {
  const { body: brown, belly: white, fin: red } = c.colors;
  const yellow = c.mark ?? 0xf0c428;
  const D = mix(brown, 0x1c0c14, 0.3);
  const PAL = { D, y: mix(yellow, D, 0.4), d: mix(brown, 0x1c0c14, 0.6), W: white, Y: yellow, P: mix(D, red, 0.4), M: mix(white, brown, 0.55), K: mix(red, white, 0.4) };
  const parts = [];

  // 外套の模様：暗色の地に、背の皮弁のあいだの白い斑（ふちは黄）、脇の雲のような斑、ひれの付け根の上の黄色い帯。腹は淡い色
  const mantleColor = ([x, y, z]) => {
    const t0 = Math.min(1, Math.max(0.01, (x - XB) / ML));
    const deg0 = (Math.atan2(Math.abs(z) / halfW(t0), (y - LY) / (y > LY ? topH(t0) : botH(t0))) * 180) / Math.PI;
    const h = hash(x, y, z);
    const t = t0 + (h - 0.5) * 0.014;
    const deg = deg0 + (hash(y, z, x) - 0.5) * 4;
    const blob = (ct, cd, rt, rd) => ((t - ct) / rt) ** 2 + ((deg - cd) / rd) ** 2 < 1;
    if (deg > 136) return PAL.M;
    if (deg > 114) return h > 0.5 ? PAL.M : PAL.P;
    if (deg > 91) return PAL.P;
    if (deg > 78) return Math.sin(t * 23 + 1) > 0.72 ? PAL.D : PAL.Y;
    if (blob(0.37, 0, 0.075, 27) || blob(0.64, 0, 0.075, 27)) return PAL.W;
    if (blob(0.37, 0, 0.11, 37) || blob(0.64, 0, 0.11, 37)) return PAL.Y;
    if (blob(0.5, 62, 0.055, 9)) return PAL.W;
    if (blob(0.5, 62, 0.085, 14) || blob(0.22, 62, 0.05, 10) || blob(0.8, 62, 0.05, 10) || blob(0.1, 0, 0.035, 25)) return PAL.Y;
    return h > 0.68 ? PAL.d : PAL.D;
  };
  // 外套：後ろから前への輪切り。前の端は、背の中央が鈍い三角に少し出て、腹は浅くへこむ
  const HALF = [0, 14, 28, RIDGE, 54, 68, 80, 90, 102, 118, 138, 160, 180];
  const DEG = [...HALF, ...HALF.slice(1, -1).reverse().map((d) => -d)];
  const TS = [0.004, 0.02, 0.05, 0.1, 0.16, 0.23, 0.3, 0.37, 0.44, 0.51, 0.58, 0.65, 0.72, 0.8, 0.9, 1];
  parts.push(skin(TS.map((t) => DEG.map((d) => {
    const p = onMantle(t, Math.abs(d), Math.sign(d) || 1);
    const cs = Math.cos((d * Math.PI) / 180);
    if (t === 1) p[0] += cs > 0 ? 0.03 * cs ** 3 : 0.012 * cs;
    return p;
  })), mantleColor));

  // ひれ：ひれの線に沿う薄い膜。前の端のすぐ後ろから後ろの端の手前まで（外套長の 94%）。ふちは波打つ
  for (const s of [-1, 1]) {
    const f = grid(13, 2, (u, v) => {
      const t = 0.04 + u * 0.94;
      const wide = 0.045 * Math.pow(Math.min(1, u * 7, (1 - u) * 7), 0.6);
      const k = Math.round(u * 13);
      return [mx(t), LY + v * (0.011 * Math.sin(u * Math.PI * 5) - 0.004), s * (halfW(t) * 0.98 + v * wide), k % 4 === 2 ? mix(yellow, D, 0.4) : v > 0.4 ? mix(yellow, white, 0.25) : yellow];
    });
    f.userData.clear = true;
    f.userData.opacity = 0.86;
    parts.push(f);
  }

  // 頭：外套の口より少し狭く、前へすぼまって腕の付け根になる。目の後ろと背に黄色い斑
  const HDEG = mirrorAngles([0, 35, 70, 100, 140, 180]);
  const HX = [-0.01, 0.04, 0.085, 0.125, 0.16];
  const HW = [0.14, 0.155, 0.15, 0.12, 0.095];
  const HT = [0.095, 0.1, 0.095, 0.078, 0.06];
  const HB = [0.062, 0.064, 0.062, 0.054, 0.048];
  parts.push(skin(HX.map((x, k) => HDEG.map((a) => [x, HY + (Math.cos(a) > 0 ? HT[k] : HB[k]) * Math.cos(a), HW[k] * Math.sin(a)])), ([x, y, z]) => {
    const deg = (Math.atan2(Math.abs(z), y - HY) * 180) / Math.PI;
    if (x > 0.159) return mix(red, 0x1c0c14, 0.35); // 腕の付け根に囲まれた口のまわり
    if (deg > 135) return PAL.M;
    if (deg > 100) return PAL.P;
    if ((x < 0.045 && deg > 45) || (x > 0.08 && x < 0.13 && deg > 12 && deg < 45)) return PAL.Y;
    return hash(x, y, z) > 0.68 ? PAL.d : PAL.D;
  }));

  // 漏斗：頭の下で、外套の口から前へのぞく
  parts.push(flap([-0.01, 0.07, 0], [0.095, 0.058, 0], [0, 0, 1], 0.036, 0.013, PAL.M, mix(PAL.M, PAL.P, 0.4)));

  for (const s of [-1, 1]) {
    // 目：大きく張り出す。金色の虹彩に、W字の黒い瞳。目の上に皮弁
    const E = [0.072, 0.16, s * 0.138];
    parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.055, 0.048, 0.036), PAL.d, new THREE.Matrix4().makeTranslation(...E)));
    const out = new THREE.Vector3(0, 0.12, s).normalize();
    const eye = (dx, dy, lift) => new THREE.Vector3(E[0] + dx, E[1] + 0.003 + dy, E[2]).addScaledVector(out, 0.033 + lift);
    parts.push(patch(solid, eye(0, 0, 0), out, 0.026, 0.019, mix(yellow, brown, 0.3), 7));
    parts.push(patch(solid, eye(0, 0.003, 0.003), out, 0.02, 0.0055, 0x0c1014, 6));
    for (const dx of [-0.014, 0, 0.014]) parts.push(patch(solid, eye(dx, dx ? -0.004 : 0, 0.003), out, 0.0042, dx ? 0.0075 : 0.0065, 0x0c1014, 4));
    parts.push(flap([E[0], 0.198, s * 0.122], [E[0] - 0.022, 0.245, s * 0.148], [1, 0, 0], 0.026, 0.009, D, yellow));

    // 背の大きな平たい皮弁（3対）。肉稜の上に立ち、少し後ろへ傾く
    [[0.24, 0.058], [0.505, 0.068], [0.77, 0.058]].forEach(([t, h]) => {
      const p = onMantle(t, RIDGE, s);
      parts.push(flap(p, [p[0] - h * 0.5, p[1] + h * 0.85, p[2] + s * h * 0.35], [1, 0, 0], 0.042, 0.013, PAL.d, yellow));
    });
    // 小さな突起（体の脇と後ろ）
    [[0.36, 68, 0.022], [0.66, 68, 0.024], [0.1, 30, 0.02]].forEach(([t, deg, h]) => {
      const p = onMantle(t, deg, s);
      const a = (deg * Math.PI) / 180;
      parts.push(flap(p, [p[0] - h * 0.3, p[1] + h * Math.cos(a) * 0.9 + h * 0.3, p[2] + s * h * Math.sin(a) * 0.8], [1, 0, 0], 0.015, 0.008, D, yellow));
    });

    // 歩行用のひだ：外套の腹側の後ろ寄りの縁から下へ出る三角。先が海底につく
    parts.push(flap([-0.32, 0.08, s * 0.138], [-0.32, 0.0, s * 0.18], [1, 0, 0], 0.062, 0.02, PAL.P, mix(PAL.P, PAL.M, 0.6)));

    // 腕：断面は三角（背側の稜が外、口側の面と保護膜が赤）。第4腕は幅広く平たい
    for (const { pts, r, flat } of ARMS) {
      const rad = [1, 0.85, 0.55, 0.14].map((k) => (flat ? [r * k * 0.45, r * k * 1.05] : [r * k, r * k * 0.85]));
      const sp = spine(pts.map(([x, y, z]) => [x, y, s * z]), rad, 9);
      const n = flat ? 4 : 3;
      parts.push(body(sp, (j, i) => {
        if (flat ? i === 1 || i === 2 : i === 1) return j >= 7 ? PAL.K : red; // 口側
        const outer = (i === 0) === s > 0;
        return PAL[(outer ? ARM_OUT : ARM_IN)[j]];
      }, n));
    }
  }
  const clear = parts.filter((g) => g.userData.clear);
  const solidParts = parts.filter((g) => !g.userData.clear);
  return [...wound(solidParts), ...clear];
}
