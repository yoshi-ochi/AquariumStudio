import * as THREE from 'three';
import { blade, body, mix, spine, wound } from './creatureKit.js';
import { curve, hash3 } from './creatureHerpKit.js';
import { Faces } from './creatureZone.js';

/**
 * ナンヨウマンタ Mobula alfredi。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 体盤の幅（翼の端から端まで）を1、+X が頭。翼の幅の方向に輪切りを並べ、背と腹の2枚の面を縁でつなぐ。
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 体盤 | 幅は長さの 2.2〜2.4 倍（2.3 にした）、尾は長さの約 123% | FishBase（Mobula alfredi） |
 * | 大きさ | 幅 3〜3.5 m がふつう | Wikipedia 英語版（Reef manta ray） |
 * | 背の色 | 黒〜紺。頭の後ろに淡い斑が左右2つあり、ふちがぼけて、あいだに黒い「Y」が残る | 同上 |
 * | 腹の色 | 白い。えら穴のあいだ・胸びれの後ろの縁・腹に黒い点 | 同上 |
 * | ひれ・尾 | 口の脇に頭びれ、尾の付け根に小さな背びれ、尾はむち状でとげが無い | 同上 |
 *
 * 推定（数値の出典が見つからない）：体の厚み、翼の前後の縁の曲線、点の数と位置、目の大きさ。
 * 頭びれの長さ（体盤の長さの約 25%）と肩の斑の前のふちの形は Gemini の調べで、出典は未確認。
 */
// |z| → 前の縁の x・後ろの縁の x・背の高さ・腹の深さ
const FRONT = curve([[0, 0.186], [0.066, 0.187], [0.1, 0.172], [0.15, 0.155], [0.22, 0.126], [0.3, 0.078], [0.38, 0.014], [0.44, -0.05], [0.48, -0.104], [0.5, -0.142]]);
const REAR = curve([[0, -0.236], [0.03, -0.232], [0.055, -0.205], [0.1, -0.178], [0.18, -0.146], [0.28, -0.122], [0.38, -0.12], [0.44, -0.13], [0.48, -0.142], [0.5, -0.15]]);
const TOP = curve([[0, 0.058], [0.05, 0.053], [0.1, 0.037], [0.16, 0.024], [0.25, 0.014], [0.36, 0.007], [0.46, 0.003], [0.5, 0.0008]]);
const BOT = curve([[0, 0.044], [0.05, 0.042], [0.1, 0.033], [0.16, 0.021], [0.25, 0.012], [0.36, 0.006], [0.46, 0.003], [0.5, 0.0008]]);
const ZS = [0, 0.028, 0.055, 0.08, 0.105, 0.135, 0.17, 0.21, 0.25, 0.295, 0.34, 0.385, 0.43, 0.468, 0.5];
const SS = [0, 0.025, 0.07, 0.14, 0.22, 0.31, 0.4, 0.5, 0.6, 0.7, 0.8, 0.88, 0.95, 1];
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
/** 前後の断面：前の縁は丸く、後ろへ薄い。口のある中央は前が厚い */
const foilAt = (s, z) => (Math.sin(Math.PI * Math.min(1, s) ** 0.62) ** 0.8) * (1 - 0.25 * s) + (z < 0.07 ? 0.3 * (1 - smooth(0.05, 0.075, z)) * (1 - smooth(0, 0.16, s)) : 0);

function manta(c, { solid }) {
  const { body: black, belly: white, fin: dark } = c.colors;
  /** 面の点。up：背 1・腹 -1 */
  const at = (z, s, up, side) => {
    const [x0, x1] = [FRONT(z), REAR(z)];
    return new THREE.Vector3(x0 + (x1 - x0) * s, up * (up > 0 ? TOP(z) : BOT(z)) * foilAt(s, z) - 0.055 * z * z, side * z);
  };
  const back = (x, z, h) => {
    // 肩の淡い斑（左右ひとつずつ）：前のふちは目の後ろから内側へ弓なりに、後ろへはぼけて消える。あいだに黒い「Y」が残る
    const front = 0.124 - 0.9 * Math.max(0, z - 0.09) ** 1.35 - 5 * Math.max(0, 0.06 - z) ** 1.4;
    const patch = smooth(0.026, 0.05, z) * (1 - smooth(0.13, 0.27, z)) * (1 - smooth(front - 0.012, front + 0.006, x)) * (1 - smooth(0.0, 0.125, front - x));
    const base = mix(black, h > 0.5 ? 0x46525e : 0x0c1014, Math.abs(h - 0.5) * 0.4);
    return mix(mix(base, 0xb9c0c4, patch * 0.9), 0x5a6670, 0.35 * smooth(0.42, 0.5, z));
  };
  const under = (x, z, s, h) => {
    const base = mix(white, 0xb8c0c4, 0.12 + 0.22 * h);
    return mix(base, 0x555f68, smooth(0.8, 0.98, s) * smooth(0.12, 0.24, z) * 0.85 + smooth(0.43, 0.5, z) * 0.5); // 後ろの縁と翼の先は灰色
  };
  const f = new Faces();
  for (const side of [1, -1]) {
    for (const up of [1, -1]) {
      const dir = new THREE.Vector3(0, up, 0);
      const face = (a, b, d, s) => {
        const m = a.clone().add(b).add(d).divideScalar(3);
        const z = Math.abs(m.z);
        const h = hash3(m.x, m.y, m.z);
        f.tri(a, b, d, up > 0 ? back(m.x, z, h) : under(m.x, z, s, h), dir);
      };
      const P = ZS.map((z) => SS.map((s) => at(z, s, up, side)));
      for (let i = 0; i < ZS.length - 1; i++) for (let j = 0; j < SS.length - 1; j++) {
        const [a, b, d, e] = [P[i][j], P[i + 1][j], P[i][j + 1], P[i + 1][j + 1]];
        const s = (SS[j] + SS[j + 1]) / 2;
        if ((i + j) % 2) face(a, b, d, s), face(d, b, e, s);
        else face(a, b, e, s), face(a, e, d, s);
      }
    }
    // 前の縁（中央は開いた口：体の前の端にあり、幅が広い）と後ろの縁をふさぐ
    for (const [s, out] of [[0, 1], [1, -1]]) for (let i = 0; i < ZS.length - 1; i++) {
      const [a, b, d, e] = [at(ZS[i], s, 1, side), at(ZS[i + 1], s, 1, side), at(ZS[i], s, -1, side), at(ZS[i + 1], s, -1, side)];
      const hex = s === 0 && ZS[i + 1] < 0.081 ? 0x14171b : black;
      const o = new THREE.Vector3(out, 0, 0);
      f.tri(a, b, d, hex, o);
      f.tri(d, b, e, hex, o);
    }
  }
  const disc = f.build(true);

  /** 腹の面に貼る細い帯・点 */
  const marks = new Faces();
  const DOWN = new THREE.Vector3(0, -1, 0);
  const under0 = (x, z, side, lift = 0.0016) => { const [x0, x1] = [FRONT(z), REAR(z)]; return at(z, Math.min(1, Math.max(0, (x - x0) / (x1 - x0))), -1, side).add(new THREE.Vector3(0, -lift, 0)); };
  const spot = (x, z, r, side, seed) => {
    const n = 6;
    const q = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const k = r * (0.8 + 0.45 * hash3(i, seed, 3)); return under0(x + Math.cos(a) * k * 1.2, z + Math.sin(a) * k, side); });
    for (let i = 0; i < n; i++) marks.tri(under0(x, z, side), q[i], q[(i + 1) % n], 0x2a3036, DOWN);
  };
  for (const side of [1, -1]) {
    for (let g = 0; g < 5; g++) { // えら穴：腹側に5対
      const x = 0.108 - g * 0.027;
      const [z0, z1] = [0.036 + g * 0.0025, 0.083 - g * 0.004];
      const K = 4;
      const edge = (k, w) => { const t = k / K; return under0(x - 0.011 * Math.sin(t * Math.PI * 0.6) + w * Math.sin(Math.PI * Math.min(0.94, Math.max(0.06, t))), z0 + (z1 - z0) * t, side); };
      for (let k = 0; k < K; k++) {
        const [a, b, d, e] = [edge(k, 0.0036), edge(k + 1, 0.0036), edge(k, -0.0036), edge(k + 1, -0.0036)];
        marks.tri(a, b, d, 0x30363c, DOWN);
        marks.tri(d, b, e, 0x30363c, DOWN);
      }
    }
    // 黒い点：えら穴のあいだ・腹・胸びれの後ろ寄り（本種の見分け。オニイトマキエイには えら穴のあいだの点が無い）
    for (const [x, z, r, s] of [[0.088, 0.02, 0.006, 1], [0.062, 0.012, 0.0075, -1], [0.04, 0.026, 0.005, 1], [0.028, 0.008, 0.006, 1], [0.05, 0.03, 0.0045, -1], [-0.05, 0.03, 0.009, 1], [-0.075, 0.05, 0.007, -1], [-0.095, 0.018, 0.0085, 1], [-0.11, 0.06, 0.0055, 1], [-0.12, 0.035, 0.007, -1], [-0.085, 0.085, 0.005, 1], [-0.1, 0.1, 0.0055, -1], [-0.145, 0.02, 0.005, -1]]) if (s === side) spot(x, z, r, side, x * 91 + z * 17);
  }

  const parts = [];
  for (const side of [1, -1]) {
    // 頭びれ：口の両脇から前へ伸びるへら形。前へ伸ばした姿勢（先が少し内側を向く）
    const pts = [[0.15, -0.002, 0.086], [0.185, -0.003, 0.089], [0.215, -0.006, 0.089], [0.245, -0.01, 0.085], [0.268, -0.015, 0.078], [0.284, -0.02, 0.071]].map(([x, y, z]) => [x, y, side * z]);
    parts.push(blade(pts, [0.017, 0.021, 0.0225, 0.021, 0.016, 0.006], [0.011, 0.008, 0.006, 0.005, 0.004, 0.002], [0, 1, side * 0.35], (j, s) => ((s === 0) === (side > 0) ? mix(black, 0x46525e, 0.12 * (j % 2)) : mix(white, black, j > 3 ? 0.75 : 0.35))));
    // 目：頭の横、頭びれの付け根のすぐ後ろ
    const e = new THREE.Vector3(0.158, 0.004, side * 0.114);
    parts.push(solid(new THREE.IcosahedronGeometry(0.0125, 1).scale(1.25, 0.85, 0.75), mix(black, 0x46525e, 0.4), new THREE.Matrix4().setPosition(e.x, e.y, e.z - side * 0.003)));
    parts.push(solid(new THREE.IcosahedronGeometry(0.0072, 1), 0x0a0c0f, new THREE.Matrix4().setPosition(e.x + 0.003, e.y + 0.001, e.z + side * 0.0035)));
    parts.push(solid(new THREE.IcosahedronGeometry(0.0017, 0), 0xe8e8e8, new THREE.Matrix4().setPosition(e.x + 0.0065, e.y + 0.0055, e.z + side * 0.0085)));
    // 腹びれ：尾の付け根の両脇に小さく
    parts.push(blade([[-0.2, -0.012, side * 0.026], [-0.235, -0.012, side * 0.034], [-0.262, -0.012, side * 0.038]], [0.018, 0.016, 0.006], [0.005, 0.004, 0.002], [0, 0, 1], () => mix(dark, black, 0.5)));
  }
  // むち状の尾（とげは無い。体盤の長さより少し長い）
  parts.push(body(spine([[-0.215, 0.004, 0], [-0.3, 0.003, 0], [-0.5, 0.0, 0], [-0.76, -0.004, 0]], [[0.013, 0.012], [0.0065, 0.006], [0.0036, 0.0034], [0.0008, 0.0008]], 9), (j) => mix(black, 0x46525e, 0.15 * (j % 2)), 6));
  // 背びれ：尾の付け根に小さく1枚
  parts.push(blade([[-0.2, 0.012, 0], [-0.214, 0.028, 0], [-0.23, 0.04, 0]], [0.022, 0.015, 0.004], [0.004, 0.003, 0.0015], [1, 0, 0], () => dark));
  wound(parts);
  parts.push(disc, marks.build(true));
  parts.forEach((g) => { g.userData.wound = true; g.userData.photo = true; });
  return { parts, mode: 1 };
}

export const mantaKind = (c, helpers) => (c.id === 'nanyoumanta' ? manta(c, helpers) : null);
