import * as THREE from 'three';
import { V, mix, tris, tube } from './creatureSlug.js';
import { ridged } from './creatureSlugMantleParts.js';

/**
 * フジタウミウシ類とその近縁（外套のすそが無く、なめらかな体が尾へ細くとがる種）。全長1に正規化、+X が頭、y=0 が底。
 * 横から見た形は型が無いので、種ごとに斜めの写真から決める。面の数は 600〜900 枚。
 */
const SUB = 3; // stops のあいだを、なめらかに補間して割る数

/**
 * 体：stops = [[x, 半幅, 高さ], …] をなめらかに補間した、8角の輪の並び。hexOf(帯の番号, 面の番号) で色を決める。
 * 帯の番号は stops で数える（0 = 頭の先、1〜 = stops のあいだ、stops の数 = 尾の先）。
 * 面の番号：0 底、1・7 わきの下、2・6 わきの上、3・5 肩、4 背。補間した輪の並びを返す（stops の i 番目は rings[i * SUB]）
 */
function body(out, stops, nose, tail, hexOf) {
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const fine = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const P = [stops[Math.max(i - 1, 0)], stops[i], stops[i + 1], stops[Math.min(i + 2, stops.length - 1)]];
    for (let j = 0; j < SUB; j++) fine.push([0, 1, 2].map((d) => cr(P[0][d], P[1][d], P[2][d], P[3][d], j / SUB)));
  }
  fine.push(stops[stops.length - 1]);
  const rings = fine.map(([x, w, h]) => [V(x, 0, -w * 0.7), V(x, 0, w * 0.7), V(x, h * 0.38, w), V(x, h * 0.8, w * 0.82), V(x, h, w * 0.36), V(x, h, -w * 0.36), V(x, h * 0.8, -w * 0.82), V(x, h * 0.38, -w)]);
  const all = [[nose], ...rings, [tail]];
  for (let i = 0; i < all.length - 1; i++) {
    const [A, B] = [all[i], all[i + 1]];
    const n = i === 0 ? 0 : i === all.length - 2 ? stops.length : Math.floor((i - 1) / SUB) + 1;
    for (let k = 0; k < 8; k++) {
      const [a0, a1, b0, b1] = [A[k % A.length], A[(k + 1) % A.length], B[k % B.length], B[(k + 1) % B.length]];
      if (A.length > 1) out.push([a0, a1, b0, hexOf(n, k)]);
      if (B.length > 1) out.push([a1, b1, b0, hexOf(n, k)]);
    }
  }
  return rings;
}

/** 体の面（輪 A・B の k 番目の面）に貼る、六角の斑。u・t は面の中の位置、r は半径 */
function spot(out, A, B, k, u, t, r, hex) {
  const j = (k + 1) % 8;
  const p = A[k].clone().lerp(A[j], u).lerp(B[k].clone().lerp(B[j], u), t);
  const du = A[j].clone().sub(A[k]).lerp(B[j].clone().sub(B[k]), t).normalize().multiplyScalar(r);
  const dt = B[k].clone().sub(A[k]).lerp(B[j].clone().sub(A[j]), u).normalize().multiplyScalar(r);
  const n = new THREE.Vector3().crossVectors(du, dt).normalize();
  if (n.y * (p.y - 0.05) + n.z * p.z < 0) n.negate(); // 体の外向き
  p.addScaledVector(n, 0.003);
  const ring = Array.from({ length: 6 }, (_, i) => p.clone().addScaledVector(du, Math.cos(i * 1.0472)).addScaledVector(dt, Math.sin(i * 1.0472)));
  for (let i = 1; i < 5; i++) out.push([ring[0], ring[i], ring[i + 1], hex]);
}

/**
 * ウデフリツノザヤウミウシ（Thecacera pacifica）：橙色の体。触角は先が黒く、根元を包む鞘の鍔（つば）が三日月形に張り出して、黒と青白色に色づく。
 * 顎（頭の前のふち）は、両端に黒い斑があるだけ。えらの後ろの2本の太い突起と尾の先は黒く、その先が青い。
 * c.colors：body = 体の橙、belly = 腹の淡い橙、fin = 先端の青。c.mark = 黒
 */
function thecacera(c, out) {
  const { body: orange, belly: light, fin: blue } = c.colors;
  const black = c.mark ?? 0x14121c;
  const glow = mix(blue, 0xffffff, 0.35); // 突起のいちばん先は白っぽく光る青
  // 高さ／幅 ≒ 0.85
  const stops = [[0.44, 0.08, 0.13], [0.3, 0.115, 0.195], [0.1, 0.12, 0.2], [-0.1, 0.1, 0.165], [-0.27, 0.065, 0.11], [-0.39, 0.038, 0.06], [-0.45, 0.022, 0.034]];
  body(out, stops, V(0.5, 0.045, 0), V(-0.5, 0.012, 0), (i, k) => (i === 7 ? blue : i === 6 ? black : k === 0 ? light : k === 4 ? mix(orange, 0xffe08a, 0.18) : orange)); // 尾の先は黒から青へ
  for (const s of [-1, 1]) {
    // 触角：橙色の太い柄に、ひだのある黒い先。根元を鞘（さや）が包む
    const root = V(0.36, 0.165, s * 0.058);
    const at = (t) => root.clone().add(V(0.03 * t, 0.2 * t, s * 0.035 * t));
    tube(out, [[at(0), 0.024, orange], [at(0.35), 0.029, orange], [at(0.58), 0.03, orange], [at(0.66), 0.03, black], [at(0.78), 0.024, black], [at(0.86), 0.026, black], [at(1), 0, black]], 6);
    tube(out, [[root.clone().add(V(0, -0.02, 0)), 0.03, orange], [root.clone().add(V(0.003, 0.03, s * 0.004)), 0.041, orange]], 6);
    // 鞘の鍔（つば）：鞘の外側のふちが、三日月形に張り出す。内側は黒、外側は青白い
    const lip = Array.from({ length: 7 }, (_, n) => {
      const phi = ((n - 3) / 3) * 1.75; // 前（+）から外を回って後ろ（−）へ
      const d = V(Math.sin(phi), 0, s * Math.cos(phi));
      const w = 0.062 * Math.cos(phi * 0.82);
      const p = (r, y) => root.clone().add(V(0.003, y, s * 0.004)).addScaledVector(d, r);
      return [p(0.038, 0.03), p(0.038 + w * 0.5, 0.028), p(0.038 + w, 0.014), p(0.04 + w * 0.6, 0.004)];
    });
    for (let n = 0; n < 6; n++) {
      const [A, B] = [lip[n], lip[n + 1]];
      const hexes = [black, n === 2 || n === 3 ? glow : blue, mix(blue, black, 0.55)]; // 上の内側・上の外側・裏
      for (let k = 0; k < 3; k++) out.push([A[k], A[k + 1], B[k], hexes[k]], [A[k + 1], B[k + 1], B[k], hexes[k]]);
    }
    // 顎（頭の前のふち）の端：短い丸いふくらみの先に、黒い斑
    tube(out, [[V(0.435, 0.05, s * 0.065), 0.024, orange], [V(0.462, 0.046, s * 0.098), 0.022, orange], [V(0.482, 0.043, s * 0.12), 0.017, black], [V(0.494, 0.041, s * 0.132), 0, mix(black, 0xffffff, 0.3)]], 5);
    // えらの後ろの太い突起：橙の柄 → 黒い帯 → 青い丸い先
    const d = V(-0.35, 1, s * 0.6).normalize();
    const knob = (t) => V(-0.07, 0.16, s * 0.065).addScaledVector(d, 0.27 * t);
    tube(out, [[knob(0), 0.036, orange], [knob(0.25), 0.04, orange], [knob(0.45), 0.048, orange], [knob(0.62), 0.058, black], [knob(0.8), 0.054, blue], [knob(0.93), 0.034, blue], [knob(1), 0, glow]], 6);
  }
  // えら：背の中央に小さく5枚。橙に黒い筋
  for (let i = 0; i < 5; i++) {
    const dz = (i - 2) * 0.022;
    const hex = i % 2 ? mix(orange, black, 0.45) : black;
    tube(out, [[V(0.045, 0.195, dz), 0.013, mix(orange, black, 0.25)], [V(0.02, 0.24, dz * 1.4), 0.015, hex], [V(-0.015, 0.275, dz * 1.8), 0, hex]]);
  }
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
  // 斑：わきに3つずつ（わきの上の面）、背に2つ、尾の手前に1つ
  for (const k of [2, 6]) {
    spot(out, rings[4], rings[5], k, 0.5, 0.5, 0.03, blot);
    spot(out, rings[8], rings[9], k, 0.45, 0.5, 0.033, blot);
    spot(out, rings[11], rings[12], k, 0.5, 0.5, 0.026, blot);
  }
  spot(out, rings[6], rings[7], 4, 0.5, 0.5, 0.024, blot);
  spot(out, rings[10], rings[11], 4, 0.5, 0.2, 0.022, blot);
  spot(out, rings[14], rings[15], 4, 0.5, 0.4, 0.018, blot);
  for (const s of [-1, 1]) {
    // 触角：白い柄に、ひだのある黒褐色のこん棒。そのわきの突起は外へ出て後ろへ曲がる
    const at = (t) => V(0.33 + 0.04 * t, 0.13 + 0.2 * t, s * (0.045 + 0.035 * t));
    tube(out, [[at(0), 0.018, white], [at(0.25), 0.02, white], [at(0.45), 0.029, dark], [at(0.6), 0.023, dark], [at(0.75), 0.026, dark], [at(1), 0, dark]], 5);
    tube(out, [[V(0.33, 0.115, s * 0.08), 0.016, white], [V(0.32, 0.135, s * 0.115), 0.017, white], [V(0.305, 0.155, s * 0.145), 0.015, dark], [V(0.25, 0.185, s * 0.19), 0, dark]], 4);
    // えらのわきの突起：長く、上から後ろへ反る
    tube(out, [[V(-0.03, 0.13, s * 0.07), 0.02, white], [V(-0.05, 0.17, s * 0.1), 0.021, white], [V(-0.08, 0.215, s * 0.125), 0.019, dark], [V(-0.15, 0.3, s * 0.15), 0.012, dark], [V(-0.2, 0.36, s * 0.15), 0, dark]], 4);
    // 口の触手と、足の前の角
    tube(out, [[V(0.46, 0.04, s * 0.045), 0.014, white], [V(0.49, 0.037, s * 0.07), 0.013, white], [V(0.52, 0.034, s * 0.1), 0.011, dark], [V(0.56, 0.03, s * 0.13), 0, dark]], 4);
    tube(out, [[V(0.42, 0.012, s * 0.06), 0.012, white], [V(0.445, 0.008, s * 0.105), 0.009, white], [V(0.46, 0.006, s * 0.14), 0, dark]]);
  }
  // えら：3枚。羽のように後ろへ反る
  for (const dz of [-0.04, 0, 0.04]) tube(out, [[V(0.03, 0.145, dz), 0.018, dark], [V(0.01, 0.18, dz * 1.3), 0.022, dark], [V(-0.02, 0.23, dz * 1.7), 0.016, dark], [V(-0.05, 0.27, dz * 2), 0, dark]], 4);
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
  // いぼ：わきと背の面に、互い違いに並ぶ
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 1; k < 8; k++) {
      if ((i + k) % 2) continue;
      const size = Math.min(1, stops[Math.min(6, Math.round(i / SUB))][1] / 0.1);
      spot(out, rings[i], rings[i + 1], k, 0.5, 0.5, 0.017 * size, green);
    }
  }
  for (const s of [-1, 1]) {
    // 触角：緑の鞘から、ひだのある黒い触角が立つ
    const at = (t) => V(0.35 + 0.05 * t, 0.15 + 0.2 * t, s * (0.05 + 0.03 * t));
    tube(out, [[at(0), 0.026, green], [at(0.2), 0.027, green], [at(0.45), 0.029, black], [at(0.62), 0.023, black], [at(0.78), 0.024, black], [at(1), 0, black]], 5);
    tube(out, [[V(0.46, 0.05, s * 0.05), 0.016, black], [V(0.495, 0.045, s * 0.08), 0.013, black], [V(0.52, 0.04, s * 0.1), 0, green]], 4); // 口の触手
  }
  // えら：5本の枝が扇に開く。黒く、先とふちが緑
  for (let i = 0; i < 5; i++) {
    const a = ((i - 2) / 2) * 1.15;
    const d = V(-0.15 - 0.25 * Math.cos(a), 1, 0.75 * Math.sin(a)).normalize();
    const at = (t) => V(-0.02, 0.185, 0.03 * Math.sin(a)).addScaledVector(d, 0.3 * t);
    tube(out, [[at(0), 0.022, black], [at(0.3), 0.034, black], [at(0.55), 0.042, black], [at(0.75), 0.04, mix(black, green, 0.3)], [at(0.9), 0.028, mix(black, green, 0.6)], [at(1), 0, mix(green, edge, 0.4)]], 4);
  }
}

/**
 * センヒメウミウシ（Aegires villosus）：桃色の硬い体に、先が赤紫にふくらんだこん棒形の突起が並ぶ。突起の柄は橙色。
 * 触角は長くなめらかで、まわりを3本の突起が囲む。えらの前とわきには、ひときわ長い突起がまとまる。わきに赤紫の線が走り、足は白い。
 * c.colors：body = 体の桃色、belly = 足とわきの白、fin = 突起の先の赤紫。c.mark = 突起の柄と背の橙
 */
function aegires(c, out) {
  const { body: pink, belly: white, fin: tip } = c.colors;
  const orange = c.mark ?? 0xf29a2a;
  // 高さ／幅 ≒ 0.75（斜めの写真から）
  const stops = [[0.44, 0.07, 0.1], [0.3, 0.1, 0.15], [0.1, 0.105, 0.16], [-0.1, 0.09, 0.14], [-0.27, 0.06, 0.1], [-0.39, 0.035, 0.055], [-0.45, 0.02, 0.03]];
  const top = mix(orange, pink, 0.25);
  const rings = body(out, stops, V(0.5, 0.04, 0), V(-0.5, 0.01, 0), (i, k) => {
    if (k === 0 || k === 1 || k === 7) return i > 5 ? mix(white, pink, 0.4) : white; // 足と、わきの下は白い
    if (i > 5) return mix(pink, white, 0.35); // 尾は淡い桃色
    if (k >= 3 && k <= 5) return i % 2 ? top : pink; // 背と肩に橙の斑
    return i === 2 || i === 4 ? mix(pink, orange, 0.4) : pink;
  });
  // 足は体より少し広く張り出す（わきの白い面が上を向き、陰で濃く見えない）
  for (const r of rings) for (const p of [r[0], r[1]]) p.z *= 1.55;
  // 体の表面の位置：f は中心から左右への割合（±0.45 までが背、±1 がわき）
  const at = (x, f) => {
    const j = Math.max(1, stops.findIndex((p) => p[0] <= x));
    const [a, b] = [stops[j - 1], stops[j]];
    const t = (a[0] - x) / (a[0] - b[0]);
    const [w, h] = [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    return V(x, h * (1 - 0.55 * Math.max(0, (Math.abs(f) - 0.45) / 0.55)) - 0.004, w * f);
  };
  // こん棒形の突起：橙の柄 → 赤紫の丸い先（三角形15枚）。小さい突起は柄を省き、赤紫の粒にする（9枚）
  const knob = (base, dir, len, r, big) => {
    const d = dir.clone().normalize();
    const p = (t) => base.clone().addScaledVector(d, len * t);
    tube(out, big ? [[p(0), r * 0.55, orange], [p(0.6), r * 0.5, orange], [p(0.88), r, tip], [p(1), 0, tip]] : [[p(0), r * 0.5, tip], [p(0.82), r, tip], [p(1), 0, tip]]);
  };
  const dark = mix(tip, 0x3a0a2a, 0.45);
  for (const s of [-1, 1]) {
    // 頭の前の突起
    knob(at(0.455, s * 0.35), V(0.8, 0.5, s * 0.3), 0.07, 0.015);
    knob(at(0.43, s * 0.9), V(0.5, 0.3, s * 0.9), 0.06, 0.014);
    // 触角：橙の根元から赤紫へ。まわりを3本の突起が囲む
    const horn = (t) => V(0.33 + 0.05 * t, 0.14 + 0.25 * t, s * (0.04 + 0.035 * t));
    tube(out, [[horn(0), 0.018, orange], [horn(0.4), 0.019, orange], [horn(0.7), 0.013, tip], [horn(1), 0, tip]], 4);
    for (const [dx, dz] of [[0.55, 0.45], [0, 0.9], [-0.55, 0.45]]) knob(V(0.325 + dx * 0.04, 0.135, s * (0.06 + dz * 0.025)), V(dx, 0.75, s * dz), 0.09, 0.016);
    // 背のわきの列と、背の列
    for (const [x, len, big] of [[0.2, 0.1, true], [0.06, 0.11, true], [-0.2, 0.09], [-0.32, 0.07]]) knob(at(x, s * 0.8), V(-0.1, 0.8, s * 0.6), len, big ? 0.023 : 0.017, big);
    for (const [x, len] of [[0.16, 0.085], [0.03, 0.1]]) knob(at(x, s * 0.3), V(0, 1, s * 0.25), len, 0.022, true);
    knob(at(-0.25, s * 0.3), V(-0.25, 1, s * 0.2), 0.075, 0.016);
    // えらを囲む長い突起
    knob(at(-0.03, s * 0.5), V(0.05, 1, s * 0.4), 0.16, 0.027, true);
    knob(at(-0.11, s * 0.75), V(-0.25, 0.9, s * 0.6), 0.14, 0.023, true);
    // わきの低い所の小さな突起
    for (const x of [0.28, 0.1, -0.12]) knob(at(x, s).setY(0.05), V(0, 0.25, s), 0.05, 0.013);
    // わきの赤紫の線（とぎれた線。わきの下と上の境に沿う）と、突起のあいだの濃い斑
    for (let i = SUB; i < 5 * SUB; i++) {
      if (i % 3 === 2) continue;
      const [a, b, up] = [rings[i][s > 0 ? 2 : 7], rings[i + 1][s > 0 ? 2 : 7], rings[i][s > 0 ? 3 : 6]];
      const [p0, p1] = [a.clone().lerp(b, 0.06), a.clone().lerp(b, 0.94)].map((q) => q.add(V(0, 0, s * 0.003)));
      const w = up.clone().sub(a).multiplyScalar(0.16);
      out.push([p0, p1, p1.clone().add(w), tip], [p0, p1.clone().add(w), p0.clone().add(w), tip]);
    }
    const k = s > 0 ? 2 : 6;
    for (const i of [4, 7, 10, 13]) spot(out, rings[i], rings[i + 1], k, 0.6, 0.5, 0.011, dark);
  }
  knob(at(-0.37, 0), V(-0.3, 1, 0), 0.06, 0.014); // 尾の上の突起
  // えら：3枚。淡い桃色で小さい
  for (const dz of [-0.03, 0, 0.03]) tube(out, [[V(-0.055, 0.14, dz), 0.013, white], [V(-0.075, 0.185, dz * 1.5), 0.013, mix(white, pink, 0.5)], [V(-0.1, 0.225, dz * 2), 0, pink]]);
}

/**
 * ヒロウミウシ（Okenia hiroi。図鑑では Ceratodoris hiroi）：桃色の平たい長円形の体から、指のような長い突起が四方へ伸びる（体のふちに片側8本、背に16本）。
 * 突起は根元が濃い桃色で、先は白く丸い。背の中央は赤みが濃い。触角は長く、ひだがあって赤い。えらは小さく、後ろ寄りの突起のあいだにある。足のふちは薄く広がる。
 * c.colors：body = 体の桃色、belly = 足の淡い桃色、fin = 触角と背の中央の赤。c.mark = 突起の先の白
 */
function okenia(c, out) {
  const { body: pink, belly: pale, fin: red } = c.colors;
  const white = c.mark ?? 0xfff0f0;
  // 高さ／幅 ≒ 0.45（斜めの写真から。体は低く、突起のほうが高い）
  const stops = [[0.44, 0.1, 0.085], [0.3, 0.16, 0.14], [0.1, 0.185, 0.165], [-0.1, 0.17, 0.15], [-0.27, 0.115, 0.1], [-0.39, 0.06, 0.055], [-0.45, 0.03, 0.03]];
  const rings = body(out, stops, V(0.5, 0.035, 0), V(-0.5, 0.01, 0), (i, k) => (k === 0 ? pale : k === 4 ? mix(pink, red, i > 1 && i < 6 ? 0.7 : 0.35) : k === 3 || k === 5 ? mix(pink, red, 0.3) : k === 1 || k === 7 ? mix(pink, pale, 0.6) : pink));
  rings.forEach((r, i) => [r[0], r[1]].forEach((p) => (p.z *= 1.45 + 0.12 * Math.sin(i * 1.9)))); // 足のふちは体より広く、ゆるく波打つ
  // 体の表面の位置：f は中心から左右への割合（±0.45 までが背、±1 がわき）
  const at = (x, f) => {
    const j = Math.max(1, stops.findIndex((p) => p[0] <= x));
    const [a, b] = [stops[j - 1], stops[j]];
    const t = (a[0] - x) / (a[0] - b[0]);
    const [w, h] = [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    return V(x, h * (1 - 0.55 * Math.max(0, (Math.abs(f) - 0.45) / 0.55)) - 0.006, w * f);
  };
  // 指のような突起：濃い桃色の根元 → 桃色 → 淡い桃色 → 白く丸い先。先へ向かって少し上へ反る（三角形35枚）
  const light = mix(pink, white, 0.5);
  const finger = (base, dir, len, r = 0.038) => {
    const d = dir.clone().normalize();
    const p = (t) => base.clone().addScaledVector(d, len * t).add(V(0, 0.22 * len * t * t, 0));
    tube(out, [[p(0), r * 0.92, pink], [p(0.36), r, mix(pink, white, 0.14)], [p(0.8), r * 0.84, mix(pink, white, 0.36)], [p(0.95), r * 0.56, light], [p(1), 0, white]], 5);
  };
  for (const s of [-1, 1]) {
    // 体のふちの列：前のものは前へ、後ろのものは後ろへ向く。[x, 前からの角度, 長さ]
    for (const [x, phi, len] of [[0.41, 0.45, 0.2], [0.31, 0.85, 0.26], [0.19, 1.2, 0.3], [0.06, 1.45, 0.32], [-0.07, 1.72, 0.32], [-0.19, 2.02, 0.3], [-0.3, 2.4, 0.26], [-0.38, 2.8, 0.21]]) finger(at(x, s * 0.95), V(Math.cos(phi), 0.45, s * Math.sin(phi)), len);
    // 背の突起：触角の前に1対、背の中ほどと後ろに1対ずつ（背から生える突起は多い。ユーザーの指示、2026-12-02）
    finger(at(0.42, s * 0.3), V(1, 0.5, s * 0.22), 0.17, 0.03);
    finger(at(0.06, s * 0.34), V(-0.15, 1, s * 0.4), 0.27);
    finger(at(-0.16, s * 0.34), V(-0.5, 0.9, s * 0.35), 0.25);
    // 背の外寄りにも3対（ふちの列とのあいだを埋める）
    finger(at(0.17, s * 0.56), V(0.12, 1, s * 0.6), 0.24, 0.034);
    finger(at(-0.05, s * 0.6), V(-0.2, 1, s * 0.65), 0.26, 0.034);
    finger(at(-0.27, s * 0.42), V(-0.65, 0.85, s * 0.45), 0.22, 0.032);
    // 触角：長く、後ろ側にひだがある。赤く、外へ開いて立つ
    ridged(out, at(0.27, s * 0.3), V(-0.1, 1, s * 0.28).normalize(), 0.37, 0.03, [mix(pink, red, 0.4), mix(pink, red, 0.85), mix(pink, red, 0.35), red], { n: 6, stem: 0.24 });
  }
  for (const [x, fx, len] of [[0.15, 0.08, 0.2], [0.02, -0.12, 0.24], [-0.22, -0.5, 0.23], [-0.33, -0.85, 0.2]]) finger(at(x, 0), V(fx, 1 - 0.3 * Math.abs(fx), 0), len, 0.032); // 背の中央の列（尾の上まで）
  // えら：小さな葉が5枚、後ろへ傾いて弧に並ぶ
  for (let i = 0; i < 5; i++) {
    const dz = (i - 2) * 0.024;
    tube(out, [[V(-0.08 - 0.012 * Math.abs(i - 2), 0.15, dz), 0.012, mix(pink, red, 0.3)], [V(-0.1, 0.2, dz * 1.5), 0.013, mix(pink, white, 0.2)], [V(-0.13, 0.24, dz * 1.9), 0, light]]);
  }
}

const KIND = { udefuritsunozaya: thecacera, pandatsuno: trapania, tosakaryugu: nembrotha, senhime: aegires, hiroumiushi: okenia };

export function polycera(c) {
  const out = [];
  (KIND[c.id] ?? thecacera)(c, out);
  const geo = tris(out);
  if (c.id === 'hiroumiushi') geo.userData.photo = true; // 写真から決めた色なので、陰影で色相を動かさない
  return [geo];
}
