import * as THREE from 'three';
import { mix, smooth, spine, body, wound, lump, at } from './creatureKit.js';
import { diffPose, tagLimb, LIMB } from './creaturePose.js';

/**
 * メンダコ（Opisthoteuthis depressa。2024年から Exsuperoteuthis depressa）。写真をなぞらず、記載の数値と文から組み立てる（体形 dumbo）。
 * 傘の直径を1とし、頭（背側の膜）が +X、漏斗（腹側の膜）が -X、海底が y = 0。海底で休む雌の姿。
 *
 * 項目                 値（モデル）                                   出典
 * 全体の形             平凸の円盤。頭と胴にくびれが無く、傘と一続き   [1]
 * 体の中線の並び       目の前縁 +0.19・漏斗 -0.30・口 +0.04（計測表の比） [1] 中線径 55、目の前縁〜鰓孔 27、口〜背側の膜 23・腹側 27 mm
 * 頭幅／傘の直径       0.34                                           [1] 26/65 = 0.40、[2] 35/135 = 0.26（成体）の間【推定】
 * 眼径／頭幅           0.41                                           [1] 9/26 = 0.35、[2] 1/2 の間
 * ひれ                 長さ／頭幅 0.47、長さ／幅 1.5。目のすぐ後ろ・目より内側、先は丸く前縁のほうが張る [1][2]
 * 腕の長さ I:II:III:IV 0.93 : 0.96 : 1 : 0.98                         [2] 125・130・135・132 mm
 * 膜                   腕の長さの約 9/10 まで。腕は背側（前）へ曲がる。前の膜は中央に切れこみ、横の膜は腹側の腕に寄って斜めにへこみ、後ろの膜はほぼまっすぐ [1]
 * 吸盤・触毛           1列（雌）・2列で吸盤と交互。42〜52個を1腕9個に減らした（大きさは実寸の約1.3倍） [1][2]
 * 桃色の斑（areolae）  腕の背の中線に沿って8列×8個、漏斗の上に1個、ひれの付け根の近くに2個 [2]
 * 色                   上面は茜色、目の上とひれの下面は淡い。ふちに、とぎれた輪の筋。口側は膜が赤紫、腕・吸盤・触毛は淡い [1][2]
 * 高さ／傘の直径       0.35【推定】（[1] の標本は固定で平たく 8/65。生きた個体は卵形にふくらむ [3]）
 * 目の輪               瞳の外に淡い肉色、その外に暗い赤褐色【近縁種 O. bruuni の記載から推定】
 * [1] Ijima & Ikeda 1895（原記載）https://archive.org/details/biostor-102414
 * [2] Sasaki 1929（Tree of Life の要約）https://tolweb.org/Opisthoteuthis_depressa
 * [3] Tree of Life「Opisthoteuthis」https://tolweb.org/Opisthoteuthis/20106
 */
const X0 = 0.02; // 腕が集まる軸の位置
const COLS = 32; // 1つの膜を4つに割る。腕の中線は 2, 6, 10 … 本目
const ARM_R = [0.465, 0.48, 0.5, 0.49]; // 腕の長さ（第1〜第4腕）
const WEB = 0.9; // 膜が腕のどこまで届くか
const SWIRL = 0.34; // 腕の先が前へ曲がる角度
const TOP = [0, 0.11, 0.21, 0.3, 0.385, 0.47, 0.56, 0.66, 0.77, 0.89, 1]; // 上面の輪（膜のふち = 1）
const UNDER = [0.94, 0.74, 0.5, 0.28, 0.1]; // 口側の輪
// 膜のふちのへこみ（隣り合う腕のあいだの 1/4・1/2・3/4。背側の腕 → 腹側の腕の順）
const DIP = { front: [0.07, 0.17, 0.07], side: [0.035, 0.075, 0.1], back: [0.015, 0.02, 0.015] };

const armOf = (k) => Math.min(k, 7 - k); // 0〜7 本目 → 第1〜第4腕（左右で同じ）
/** 列 i の、膜のふちまでの半径 */
const RIM_R = Array.from({ length: COLS }, (_, i) => {
  const k = Math.floor((i + 2) / 4) + 7; // 手前の腕
  const w = (i + 2) % 4;
  const [a, b] = [armOf(k % 8), armOf((k + 1) % 8)];
  if (!w) return WEB * ARM_R[a];
  const dip = a === b ? DIP[a ? 'back' : 'front'][w - 1] : DIP.side[a < b ? w - 1 : 3 - w];
  return WEB * (ARM_R[a] + ((ARM_R[b] - ARM_R[a]) * w) / 4) * (1 - dip);
});
const isArm = (i) => (i + 2) % 4 === 0;

const EYE = [0.105, 0.185, 0.128];
const gauss = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
/** 上面の高さ。中央のふくらみ（頭と胴）が、くびれずに傘へ流れる */
function topY(x, z, s, web) {
  const b = Math.hypot((x + 0.045) / 0.225, z / 0.17);
  const dome = 0.255 / (1 + (b / 0.98) ** 4.6);
  const eye = 0.03 * gauss(x, Math.abs(z), 0.1, 0.125, 0.06);
  return 0.018 + 0.078 * (1 - s * s) ** 1.8 + dome + eye + web * 0.016 * smooth(0.6, 1, s);
}

/** 列 i・ふちまでの割合 s の、上から見た位置。腕と膜は先へ行くほど前へ曲がる */
function plan(i, s) {
  const a = (i / COLS) * Math.PI * 2;
  const az = a - SWIRL * Math.sin(a) * s * s;
  return [X0 + Math.cos(az) * RIM_R[i] * s, Math.sin(az) * RIM_R[i] * s];
}

const R0 = 0.15; // これより外の腕と膜を、鐘の形へ曲げる
const KAPPA = 5;
/** 泳ぐ姿：腕と膜を下へ曲げて鐘の形にすぼめる（厚みと長さは保つ） */
function bell([x, y, z]) {
  const r = Math.hypot(x - X0, z);
  if (r <= R0) return [x, y, z];
  const th = KAPPA * (r - R0);
  const lift = y - 0.02;
  const r1 = R0 + Math.sin(th) / KAPPA + lift * Math.sin(th);
  const y1 = 0.02 - (1 - Math.cos(th)) / KAPPA + lift * Math.cos(th);
  return [X0 + ((x - X0) / r) * r1, y1, (z / r) * r1];
}

const C = new THREE.Color();
/** 三角形の一覧 [[a, b, c, hex], ...] → 部品 */
function mesh(tris) {
  const pos = [];
  const col = [];
  for (const [a, b, c, hex] of tris) {
    pos.push(...a, ...b, ...c);
    C.set(hex);
    for (let k = 0; k < 3; k++) col.push(C.r, C.g, C.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const hash = (a, b) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const lerp3 = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

function build(c, solid, shape) {
  const red = c.colors.body;
  const pale = c.colors.belly;
  const deep = c.colors.fin;
  const pink = c.mark ?? 0xf6bfb4;
  const light = mix(pale, 0xfff0ea, 0.62); // 口側の腕・ひれの下面（下を向く面は暗く塗られるので、明るめに置く）
  const oral = mix(deep, 0x7d2f6a, 0.5); // 口側の膜（赤紫）
  const parts = [];
  const put = (g) => (parts.push(g), g);

  // ---- 頭・胴・傘：てっぺんから、ふちを回って口まで、一枚の皮 ----
  const top = TOP.map((s) => Array.from({ length: COLS }, (_, i) => {
    const [x, z] = plan(i, s);
    return shape([x, topY(x, z, s, isArm(i) ? 0 : 1), z]);
  }));
  const under = [1, ...UNDER].map((s) => Array.from({ length: COLS }, (_, i) => {
    const [x, z] = plan(i, s);
    const arm = isArm(i) ? 0 : 0.012 * smooth(0.1, 0.4, s);
    return shape([x, s === 1 ? arm + 0.004 : arm + 0.02 * (1 - s) ** 2, z]);
  }));
  const skin = [];
  const quad = (A, B, j, i, hex) => {
    const n = (i + 1) % COLS;
    // 対角線は、腕の中線をはさんで左右対称に引く
    if (i % 4 < 2 === i < COLS / 2) skin.push([A[i], A[n], B[i], hex(0)], [A[n], B[n], B[i], hex(1)]);
    else skin.push([A[i], A[n], B[n], hex(0)], [A[i], B[n], B[i], hex(1)]);
  };
  const sym = (i) => Math.min(i, COLS - 1 - i); // 左右で同じ模様
  for (let j = 0; j < TOP.length - 1; j++) for (let i = 0; i < COLS; i++) {
    quad(top[j], top[j + 1], j, i, (k) => {
      const h = hash(sym(i) + k * 40, j);
      const streak = j >= 6 && hash(Math.floor(sym(i) / 2), j * 7) > 0.55; // ふちの、とぎれた輪の筋
      return streak ? mix(red, deep, 0.75) : mix(mix(red, deep, h * 0.3), pale, j >= 8 ? 0.12 : j < 3 ? 0.1 : 0);
    });
  }
  const rim = top[top.length - 1];
  for (let i = 0; i < COLS; i++) quad(rim, under[0], 0, i, () => mix(red, pale, 0.35));
  for (let j = 0; j < under.length - 1; j++) for (let i = 0; i < COLS; i++) {
    const arm = (i + 3) % 4 < 2; // 腕の中線の両脇
    quad(under[j], under[j + 1], j, i, (k) => (arm && j ? mix(light, oral, 0.06 + 0.12 * hash(sym(i) + k * 9, j)) : mix(oral, light, arm ? 0.45 : 0.12 * hash(sym(i) + k * 9, j))));
  }
  const mouth = shape([X0, 0.03, 0]);
  const last = under[under.length - 1];
  for (let i = 0; i < COLS; i++) skin.push([last[i], last[(i + 1) % COLS], mouth, 0x4a1a22]);
  put(mesh(skin)).userData.closed = true;

  // ---- 腕の先：膜から約 1/10 だけ出て、外へ反る ----
  for (let k = 0; k < 8; k++) {
    const i = k * 4 + 2;
    const P = (s, y) => {
      const a = (i / COLS) * Math.PI * 2;
      const az = a - SWIRL * Math.sin(a) * Math.min(1, s) ** 2 + (s > 1 ? (s - 1) * 1.6 * Math.sign(Math.sin(a)) : 0);
      return [X0 + Math.cos(az) * RIM_R[i] * s, y, Math.sin(az) * RIM_R[i] * s];
    };
    const sp = spine([P(0.93, 0.013), P(1, 0.013), P(1.06, 0.016), P(1.11, 0.024)], [0.015, 0.0145, 0.012, 0.004], 5);
    const g = body(sp, (j) => mix(red, pale, 0.15 + j * 0.12), 5);
    const pos = g.attributes.position;
    for (let v = 0; v < pos.count; v++) pos.setXYZ(v, ...shape([pos.getX(v), Math.max(0.001, pos.getY(v)), pos.getZ(v)]));
    put(g).userData.closed = true;
  }

  // ---- 面に置く小さな点（斑・吸盤）。面の格子から位置を取るので、浮きも沈みもしない ----
  /** 輪の並び rows（ふちまでの割合 stops）の面の上で、列 i から di 列ずれ、割合 s の点 */
  const on = (rows, stops, i, di, s) => {
    let j = 0;
    while (j < stops.length - 2 && (stops[j + 1] - s) * (stops[1] - stops[0]) < 0) j++;
    const t = (s - stops[j]) / (stops[j + 1] - stops[j]);
    const n = (i + Math.sign(di) + COLS) % COLS;
    return lerp3(lerp3(rows[j][i], rows[j + 1][i], t), lerp3(rows[j][n], rows[j + 1][n], t), Math.abs(di));
  };
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  /** r の大きさの多角形。peak だけ面から起こす */
  const dot = (rows, stops, i, s, r, n, hex, peak, lift, out) => {
    const mid = on(rows, stops, i, 0, s);
    const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    const du = dist(on(rows, stops, i, 1, s), mid); // 1列ぶんの幅と、s が 1 進むあいだの面の上の長さ
    const ds = dist(on(rows, stops, i, 0, s + 0.02), on(rows, stops, i, 0, s - 0.02)) / 0.04;
    const ring = Array.from({ length: n }, (_, k) => {
      const a = ((k + 0.5) / n) * Math.PI * 2;
      return on(rows, stops, i, (Math.cos(a) * r) / du, s + (Math.sin(a) * r) / ds);
    });
    v.set(...ring[0]).sub(w.set(...mid));
    const nrm = v.clone().cross(new THREE.Vector3(...ring[1]).sub(w)).normalize();
    const flip = nrm.y * out < 0 && shape !== bell;
    if (flip) ring.reverse();
    const N = nrm.multiplyScalar(flip ? -1 : 1);
    const up = (p, k) => [p[0] + N.x * k, p[1] + N.y * k, p[2] + N.z * k];
    return ring.map((p, k) => [up(mid, lift + peak), up(p, lift), up(ring[(k + 1) % n], lift), hex]);
  };
  const spots = [];
  const cups = [];
  const cirri = [];
  const US = [1, ...UNDER];
  for (let k = 0; k < 8; k++) {
    const i = k * 4 + 2;
    const s0 = k === 0 || k === 7 ? 0.42 : k === 1 || k === 6 ? 0.5 : 0.46; // 目の前・ひれの後ろから始まる
    for (let q = 0; q < 8; q++) {
      const s = s0 + ((0.95 - s0) * q) / 7;
      spots.push(...dot(top, TOP, i, s, 0.0105 - q * 0.0006, 5, pink, 0, 0.0016, 1));
    }
    for (let q = 0; q < 9; q++) {
      const s = 0.2 + 0.085 * q;
      cups.push(...dot(under, US, i, s, 0.0095 * (q === 0 || q > 6 ? 0.75 : 1), 4, mix(light, 0xffffff, 0.6), 0.005, 0.0008, -1));
      if (q < 1 || q > 6) continue;
      for (const d of [-1, 1]) {
        // 触毛：吸盤のあいだの両脇
        const p = on(under, US, i, d * 0.5, s + 0.042);
        const e = on(under, US, i, d * 0.86, s + 0.042);
        const f = on(under, US, i, d * 0.5, s + 0.062);
        const tip = lerp3(p, e, 0.8);
        cirri.push([p, f, [tip[0], tip[1] - 0.006, tip[2]], mix(light, 0xffffff, 0.4)]);
      }
    }
  }
  put(mesh(spots));
  put(mesh(cups));
  put(mesh(cirri));

  // ---- 漏斗：腹側の膜の上に、わずかに盛り上がる。三日月形の鰓孔と、上に斑が1つ ----
  const fy = topY(-0.3, 0, 0.7, 0);
  put(lump(solid, 1, mix(red, pale, 0.25), at(-0.305, fy + 0.002, 0, 0, 0, 0.25, 0.034, 0.02, 0.03))).userData.closed = true;
  put(lump(solid, 1, 0x5a1c1c, at(-0.337, fy + 0.002, 0, 0, 0, 0.4, 0.006, 0.007, 0.014))).userData.closed = true;
  put(lump(solid, 1, pink, at(-0.303, fy + 0.0185, 0, 0, 0, 0.25, 0.011, 0.005, 0.011))).userData.closed = true;

  for (const s of [-1, 1]) {
    // ---- 目：半球の張り出し。黒い瞳 → 淡い輪 → 暗い赤褐色の輪。上から厚いまぶたがかぶさる ----
    const E = new THREE.Vector3(EYE[0], EYE[1], s * EYE[2]);
    const out = new THREE.Vector3(0.42, 0.2, s * 0.9).normalize();
    const side = new THREE.Vector3(0, 1, 0).cross(out).normalize().multiplyScalar(s); // 左右で同じ並び
    const up = out.clone().cross(side).normalize();
    if (up.y < 0) up.negate();
    const N = 12;
    const ringAt = (deg, r) => Array.from({ length: N }, (_, k) => {
      const a = ((k + 0.5) / N) * Math.PI * 2;
      const t = (deg * Math.PI) / 180;
      return E.clone().addScaledVector(out, Math.cos(t) * r).addScaledVector(side, Math.cos(a) * Math.sin(t) * r).addScaledVector(up, Math.sin(a) * Math.sin(t) * r).toArray();
    });
    const R = 0.07;
    const rings = [ringAt(24, R), ringAt(31, R), ringAt(43, R), ringAt(47, R * 1.05), ringAt(72, R * 1.04), ringAt(100, R)];
    const lid = (k) => Math.sin(((k + 1) / N) * Math.PI * 2) > 0.55; // まぶた（上の面）
    const skinHex = (k) => (Math.sin(((k + 1) / N) * Math.PI * 2) > 0.2 ? mix(red, pale, 0.5) : mix(red, pale, 0.15)); // 目の上は色素が少ない
    const eye = [];
    const tip = E.clone().addScaledVector(out, R).toArray();
    for (let k = 0; k < N; k++) {
      const n = (k + 1) % N;
      eye.push([tip, rings[0][k], rings[0][n], 0x0b0c10]);
      rings.slice(0, -1).forEach((A, j) => {
        const B = rings[j + 1];
        const hex = j === 0 ? (lid(k) ? 0x0b0c10 : 0xf3c9b4) : j === 1 ? (lid(k) ? skinHex(k) : 0x6e2a1c) : j === 2 ? mix(red, pale, 0.6) : skinHex(k);
        eye.push([A[k], B[k], B[n], hex], [A[k], B[n], A[n], hex]);
      });
      eye.push([rings[5][n], rings[5][k], E.toArray(), red]);
    }
    put(mesh(eye)).userData.closed = true;

    // ---- ひれ：目のすぐ後ろ、目より内側から、耳のように横上へ出る。先は丸く、前の縁のほうが張る ----
    // 幅の向きは前の縁を下げる（上の面が斜め前を向く）
    const base = [-0.012, 0.262, s * 0.098];
    const wide = new THREE.Vector3(0.84, -0.54, 0);
    const L = [0, 0.18, 0.4, 0.62, 0.82, 0.95, 1];
    const HW = [0.036, 0.048, 0.055, 0.052, 0.038, 0.02, 0.006];
    const secs = L.map((t, k) => {
      const len = 0.185 * t - 0.022;
      const p = new THREE.Vector3(base[0] - 0.012 * t, base[1] + len * 0.78 - 0.035 * t * t, base[2] + s * len * 0.7);
      const n = new THREE.Vector3(0.38, 0.6, -s * 0.7).normalize();
      const th = 0.012 * (1 - t * 0.75);
      return [[1.12, 0], [0.5, 1], [-0.45, 1], [-0.9, 0], [-0.45, -1], [0.5, -1]].map(([a, b]) => p.clone().addScaledVector(wide, a * HW[k]).addScaledVector(n, b * th).toArray());
    });
    const finTris = [];
    for (let j = 0; j < secs.length - 1; j++) for (let k = 0; k < 6; k++) {
      const n = (k + 1) % 6;
      const hex = k > 2 && k < 5 ? light : mix(deep, red, 0.25 + 0.5 * hash(j, k)); // 下面は淡い
      finTris.push([secs[j][k], secs[j + 1][k], secs[j][n], hex], [secs[j][n], secs[j + 1][k], secs[j + 1][n], hex]);
    }
    for (let k = 1; k < 5; k++) finTris.push([secs[0][0], secs[0][k], secs[0][k + 1], red], [secs[6][0], secs[6][k + 1], secs[6][k], deep]);
    const f = put(mesh(finTris));
    f.userData.closed = true;
    f.userData.fin = base;
    // ひれの付け根の近くの斑
    const px = -0.075;
    const pz = s * 0.115;
    put(lump(solid, 1, pink, at(px, topY(px, pz, 0.28, 0) - 0.002, pz, s * 0.7, 0, 0.1, 0.011, 0.005, 0.011))).userData.closed = true;
  }
  return parts;
}

/** 休む姿を元の形とし、鐘の形へのずれを aPoseA に持たせる。ひれは羽ばたきの印を付ける（動きは creatureBuilder.js の uMode 9 と lifeDrift.js） */
export function mendako(c, { solid }) {
  const parts = build(c, solid, (p) => p);
  diffPose(parts, build(c, solid, bell), 'aPoseA');
  for (const g of parts) {
    if (g.userData.closed) wound([g]);
    g.userData.wound = true;
    g.userData.photo = true; // 下から見上げる口側が黒くつぶれないよう、陰影を弱める
    if (g.userData.fin) tagLimb(g, LIMB.WING, (p) => Math.max(0, Math.abs(p.z) - Math.abs(g.userData.fin[2])));
  }
  return parts;
}
