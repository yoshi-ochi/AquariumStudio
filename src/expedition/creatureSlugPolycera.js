import * as THREE from 'three';
import { V, mix, tris, tube } from './creatureSlug.js';

/**
 * フジタウミウシ類とその近縁（外套のすそが無く、なめらかな体が尾へ細くとがる種）。全長1に正規化、+X が頭、y=0 が底。
 * 横から見た形は型が無いので、種ごとに斜めの写真から決める。体は6角の輪（底2点・わき2点・背2点）。
 */

/** 体：stops = [[x, 半幅, 高さ], …]。hexOf(帯の番号, 面の番号) で色を決める（面 0 が底）。輪の並びを返す */
function body(out, stops, nose, tail, hexOf) {
  const rings = stops.map(([x, w, h]) => [V(x, 0, -w * 0.7), V(x, 0, w * 0.7), V(x, h * 0.45, w), V(x, h, w * 0.45), V(x, h, -w * 0.45), V(x, h * 0.45, -w)]);
  const all = [[nose], ...rings, [tail]];
  for (let i = 0; i < all.length - 1; i++) {
    const [A, B] = [all[i], all[i + 1]];
    for (let k = 0; k < 6; k++) {
      const [a0, a1, b0, b1] = [A[k % A.length], A[(k + 1) % A.length], B[k % B.length], B[(k + 1) % B.length]];
      if (A.length > 1) out.push([a0, a1, b0, hexOf(i, k)]);
      if (B.length > 1) out.push([a1, b1, b0, hexOf(i, k)]);
    }
  }
  return rings;
}

/** 体の面（輪 A・B の k 番目の面）に貼る、ひし形の斑。u・t は面の中の位置、size は面に対する大きさ */
function spot(out, A, B, k, u, t, size, hex) {
  const j = (k + 1) % 6;
  const p = A[k].clone().lerp(A[j], u).lerp(B[k].clone().lerp(B[j], u), t);
  const du = A[j].clone().sub(A[k]).lerp(B[j].clone().sub(B[k]), t).multiplyScalar(size);
  const dt = B[k].clone().sub(A[k]).lerp(B[j].clone().sub(A[j]), u).multiplyScalar(size);
  const n = new THREE.Vector3().crossVectors(du, dt).normalize();
  if (n.y * (p.y - 0.05) + n.z * p.z < 0) n.negate(); // 体の外向き
  p.addScaledVector(n, 0.003);
  out.push([p.clone().add(du), p.clone().add(dt), p.clone().sub(du), hex], [p.clone().sub(du), p.clone().sub(dt), p.clone().add(du), hex]);
}

/**
 * ウデフリツノザヤウミウシ（Thecacera pacifica）：橙色の体。触角の先・頭の両わきの腕・えらの後ろの2本の太い突起・尾の先が黒く、その先が青い。
 * c.colors：body = 体の橙、belly = 腹の淡い橙、fin = 先端の青。c.mark = 黒
 */
function thecacera(c, out) {
  const { body: orange, belly: light, fin: blue } = c.colors;
  const black = c.mark ?? 0x14121c;
  const glow = mix(blue, 0xffffff, 0.35); // 突起のいちばん先は白っぽく光る青
  // 高さ／幅 ≒ 0.85
  const stops = [[0.44, 0.08, 0.13], [0.3, 0.115, 0.195], [0.1, 0.12, 0.2], [-0.1, 0.1, 0.165], [-0.27, 0.065, 0.11], [-0.39, 0.038, 0.06], [-0.45, 0.022, 0.034]];
  body(out, stops, V(0.5, 0.045, 0), V(-0.5, 0.012, 0), (i, k) => (i === 7 ? blue : i === 6 ? black : k === 0 ? light : orange)); // 尾の先は黒から青へ
  for (const s of [-1, 1]) {
    // 触角：橙色で先が黒い。その外側に、鞘の黒と青の突起
    const at = (t) => V(0.36 + 0.03 * t, 0.17 + 0.18 * t, s * (0.055 + 0.03 * t));
    tube(out, [[at(0), 0.022, orange], [at(0.5), 0.028, orange], [at(1), 0, black]]);
    tube(out, [[V(0.345, 0.15, s * 0.09), 0.018, orange], [V(0.335, 0.19, s * 0.13), 0.024, black], [V(0.33, 0.23, s * 0.16), 0.019, blue], [V(0.328, 0.248, s * 0.172), 0, glow]]);
    // 頭の両わきの腕：外へ伸びて前へ曲がる
    tube(out, [[V(0.42, 0.07, s * 0.075), 0.019, orange], [V(0.44, 0.075, s * 0.13), 0.018, orange], [V(0.475, 0.08, s * 0.17), 0.016, black], [V(0.525, 0.085, s * 0.185), 0, blue]]);
    // えらの後ろの太い突起：橙の柄 → 黒い帯 → 青い丸い先
    const d = V(-0.35, 1, s * 0.6).normalize();
    const knob = (t) => V(-0.07, 0.16, s * 0.065).addScaledVector(d, 0.27 * t);
    tube(out, [[knob(0), 0.036, orange], [knob(0.42), 0.046, orange], [knob(0.62), 0.058, black], [knob(0.88), 0.045, blue], [knob(1), 0, glow]], 4);
  }
  // えら：背の中央に小さく3枚。橙に黒い筋
  for (const [dz, hex] of [[-0.035, black], [0, mix(orange, black, 0.45)], [0.035, black]]) tube(out, [[V(0.04, 0.195, dz), 0.017, hex], [V(-0.01, 0.265, dz * 1.6), 0, hex]]);
}

/**
 * パンダツノウミウシ（Trapania naeva）：白い細身の体に黒褐色の丸い斑。触角・えら・口の触手・尾の先が黒褐色で、
 * 触角のわきとえらのわきに、後ろへ曲がるつののような突起が1対ずつある。
 * c.colors：body = 体の白、belly = 腹、fin = 黒褐色。c.mark = 斑
 */
function trapania(c, out) {
  const { body: white, belly, fin: dark } = c.colors;
  const blot = c.mark ?? dark;
  // 高さ／幅 ≒ 0.8
  const stops = [[0.44, 0.06, 0.09], [0.3, 0.085, 0.14], [0.1, 0.09, 0.15], [-0.1, 0.075, 0.125], [-0.27, 0.05, 0.085], [-0.39, 0.03, 0.05], [-0.45, 0.018, 0.03]];
  const rings = body(out, stops, V(0.5, 0.04, 0), V(-0.5, 0.01, 0), (i, k) => (i === 7 ? dark : k === 0 ? belly : white));
  // 斑：わきに3つずつ、背の後ろに1つ
  for (const k of [2, 4]) {
    spot(out, rings[1], rings[2], k, 0.5, 0.55, 0.3, blot);
    spot(out, rings[2], rings[3], k, 0.45, 0.6, 0.32, blot);
    spot(out, rings[3], rings[4], k, 0.5, 0.6, 0.3, blot);
  }
  spot(out, rings[4], rings[5], 3, 0.5, 0.4, 0.34, blot);
  for (const s of [-1, 1]) {
    // 触角：白い柄に黒褐色のこん棒。そのわきの突起は外へ出て後ろへ曲がる
    const at = (t) => V(0.33 + 0.04 * t, 0.13 + 0.2 * t, s * (0.045 + 0.035 * t));
    tube(out, [[at(0), 0.018, white], [at(0.25), 0.02, white], [at(0.6), 0.028, dark], [at(1), 0, dark]]);
    tube(out, [[V(0.33, 0.115, s * 0.08), 0.016, white], [V(0.31, 0.15, s * 0.14), 0.016, dark], [V(0.25, 0.185, s * 0.19), 0, dark]]);
    // えらのわきの突起：長く、上から後ろへ反る
    tube(out, [[V(-0.03, 0.13, s * 0.07), 0.02, white], [V(-0.07, 0.2, s * 0.12), 0.02, dark], [V(-0.15, 0.3, s * 0.15), 0.013, dark], [V(-0.2, 0.36, s * 0.15), 0, dark]]);
    // 口の触手と、足の前の角
    tube(out, [[V(0.46, 0.04, s * 0.045), 0.014, white], [V(0.51, 0.035, s * 0.09), 0.012, dark], [V(0.56, 0.03, s * 0.13), 0, dark]]);
    tube(out, [[V(0.42, 0.012, s * 0.06), 0.012, white], [V(0.46, 0.006, s * 0.14), 0, dark]]);
  }
  // えら：3枚
  for (const dz of [-0.04, 0, 0.04]) tube(out, [[V(0.03, 0.145, dz), 0.018, dark], [V(-0.01, 0.2, dz * 1.5), 0.02, dark], [V(-0.05, 0.27, dz * 2), 0, dark]]);
}

/**
 * トサカリュウグウウミウシ（Nembrotha cristata）：黒い太い体に緑のいぼが並ぶ。触角は黒、背の中央に黒いえらが大きく枝を広げ、ふちが緑。
 * c.colors：body = 体の黒、belly = 腹、fin = いぼの緑。c.mark = えらのふちの淡い緑
 */
function nembrotha(c, out) {
  const { body: black, belly, fin: green } = c.colors;
  const edge = c.mark ?? green;
  // 高さ／幅 ≒ 0.8（横の写真から）
  const stops = [[0.43, 0.085, 0.12], [0.3, 0.11, 0.17], [0.12, 0.12, 0.2], [-0.08, 0.11, 0.185], [-0.26, 0.085, 0.14], [-0.4, 0.05, 0.08], [-0.46, 0.025, 0.04]];
  const rings = body(out, stops, V(0.5, 0.05, 0), V(-0.5, 0.012, 0), (i, k) => (k === 0 ? belly : black));
  // いぼ：わきと背の面に1つずつ。広い面には2つ
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 1; k < 6; k++) {
      const two = i >= 1 && i <= 3;
      spot(out, rings[i], rings[i + 1], k, (i + k) % 2 ? 0.35 : 0.6, two ? 0.28 : 0.5, 0.24, green);
      if (two) spot(out, rings[i], rings[i + 1], k, (i + k) % 2 ? 0.68 : 0.3, 0.76, 0.21, green);
    }
  }
  for (const s of [-1, 1]) {
    // 触角：緑の鞘から黒い触角が立つ
    const at = (t) => V(0.35 + 0.05 * t, 0.15 + 0.2 * t, s * (0.05 + 0.03 * t));
    tube(out, [[at(0), 0.026, green], [at(0.2), 0.026, green], [at(0.6), 0.027, black], [at(1), 0, black]]);
    tube(out, [[V(0.46, 0.05, s * 0.05), 0.016, black], [V(0.52, 0.04, s * 0.1), 0, green]]); // 口の触手
  }
  // えら：5本の枝が扇に開く。黒く、先とふちが緑
  for (let i = 0; i < 5; i++) {
    const a = ((i - 2) / 2) * 1.15;
    const d = V(-0.15 - 0.25 * Math.cos(a), 1, 0.75 * Math.sin(a)).normalize();
    const at = (t) => V(-0.02, 0.185, 0.03 * Math.sin(a)).addScaledVector(d, 0.3 * t);
    tube(out, [[at(0), 0.022, black], [at(0.55), 0.042, black], [at(0.88), 0.034, mix(black, green, 0.3)], [at(1), 0, mix(green, edge, 0.4)]]);
  }
}

const KIND = { udefuritsunozaya: thecacera, pandatsuno: trapania, tosakaryugu: nembrotha };

export function polycera(c) {
  const out = [];
  (KIND[c.id] ?? thecacera)(c, out);
  return [tris(out)];
}
