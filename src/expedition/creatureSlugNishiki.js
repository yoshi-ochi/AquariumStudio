import * as THREE from 'three';
import { V, mix, tris, tube } from './creatureSlug.js';

/**
 * ニシキウミウシ（Ceratosoma trilobatum）。全長1に正規化、+X が頭、y=0 が底。
 * 体は背が高く（高さ ≒ 幅）、後ろ半分は長い尾になって細くなる。外套のふちは細い紫の線で、3か所だけ大きく張り出す：
 *   頭の丸いひさし ／ 体の中ほどの左右の翼 ／ えらの後ろで反り上がり、先が前へかぶさる角（学名の「3つの葉」は翼2枚と角）。
 * 橙色の地に淡いまだら、白くふち取られた赤い点が全身に散る。足のふちも紫。触角はひだのあるこん棒形、えらは角の前に束で立つ。
 * 横の形は斜め横の写真から（背の高さ／全長 ≒ 0.17、角の先の高さ ≒ 0.41、えら・角は全長の前から 45〜55% の位置）。
 * c.colors：body = 地の橙、belly = 淡いまだらと腹、fin = ふちの紫。c.mark = 赤い点
 */
const rnd = (i, row) => (((Math.sin(i * 12.9898 + row * 78.233) * 43758.5453) % 1) + 1) % 1;
const RIM_W = 0.0065; // 上から見える紫の線の幅
const TH = 0.006; // 外套のふちの厚み
const FOOT = 1.12; // 足の幅の倍率（わきの面を少し上へ向け、陰で沈みすぎないようにする）
const HY = 1.15; // 体の高さの倍率（輪切りの表の y に掛ける）

// 外套のある区間（頭 → 角の根元）の輪切り：[x, 背の高さ, 肩 [z, y], 外套のふち [x, y, z], わき [z, y], 足の半幅]。ふちが null の輪は、ふちが体に溶けこむ
const MANTLE = [
  [0.485, 0.052, [0.03, 0.05], [0.499, 0.04, 0.05], [0.025, 0.02], 0.02], // 頭のひさし（前のふちは中央が少しくぼむ）
  [0.455, 0.07, [0.04, 0.066], [0.468, 0.046, 0.1], [0.04, 0.03], 0.04],
  [0.415, 0.086, [0.045, 0.08], [0.418, 0.05, 0.118], [0.05, 0.036], 0.05],
  [0.375, 0.1, [0.05, 0.09], [0.375, 0.056, 0.11], [0.056, 0.042], 0.055],
  [0.335, 0.113, [0.05, 0.1], [0.335, 0.064, 0.08], [0.06, 0.047], 0.058],
  [0.295, 0.126, [0.052, 0.109], [0.295, 0.074, 0.07], [0.064, 0.052], 0.06], // くび
  [0.255, 0.138, [0.055, 0.117], [0.265, 0.086, 0.104], [0.068, 0.056], 0.062], // ここから翼
  [0.215, 0.148, [0.058, 0.124], [0.24, 0.104, 0.188], [0.07, 0.06], 0.064],
  [0.17, 0.158, [0.06, 0.134], [0.188, 0.098, 0.222], [0.072, 0.062], 0.065],
  [0.125, 0.172, [0.06, 0.148], [0.125, 0.11, 0.232], [0.072, 0.064], 0.065],
  [0.08, 0.19, [0.058, 0.165], [0.068, 0.104, 0.206], [0.07, 0.064], 0.064],
  [0.04, 0.205, [0.055, 0.182], [0.03, 0.135, 0.126], [0.068, 0.062], 0.063],
  [0.0, 0.21, [0.05, 0.19], [-0.004, 0.165, 0.074], [0.067, 0.06], 0.062], // ふちは角の根元へ上がる
  [-0.04, 0.2, [0.045, 0.183], null, [0.066, 0.06], 0.062],
];
// 尾：[x, 背の高さ, 肩 [z, y], わき [z, y], 足の半幅]。最初の輪は外套の最後の輪と同じ形
const TAIL = [
  [-0.04, 0.2, [0.045, 0.183], [0.066, 0.06], 0.062],
  [-0.12, 0.165, [0.04, 0.148], [0.06, 0.055], 0.056],
  [-0.2, 0.14, [0.035, 0.122], [0.052, 0.048], 0.05],
  [-0.28, 0.115, [0.03, 0.1], [0.044, 0.04], 0.042],
  [-0.36, 0.09, [0.024, 0.078], [0.035, 0.032], 0.034],
  [-0.43, 0.062, [0.017, 0.053], [0.024, 0.024], 0.024],
  [-0.48, 0.034, [0.009, 0.029], [0.013, 0.015], 0.013],
];
// 角：[x, y（紫の線の通る位置）, 半幅, 前の厚み, 後ろの厚み]。根元は太く、後ろへ傾いて立ち、上で前へ曲がってえらにかぶさる
const HORN = [[-0.085, 0.19, 0.05, 0.085, 0.05], [-0.105, 0.28, 0.046, 0.07, 0.035], [-0.108, 0.35, 0.045, 0.05, 0.027], [-0.09, 0.4, 0.048, 0.036, 0.021], [-0.05, 0.432, 0.048, 0.026, 0.016], [-0.005, 0.446, 0.04, 0.02, 0.012]];

/** 外套のある輪（15点）：背の中央 → 右の肩・線の内側・ふち・ふちの裏・わき・足のふち・足 → 左（逆順） */
function mantleRing([x, top, sh, e, fl, foot]) {
  const half = (s) => {
    const S = V(x, sh[1] * HY, s * sh[0]);
    const F = V(x, fl[1] * HY, s * fl[0]);
    const E = e ? V(e[0], e[1] * HY, s * e[2]) : S.clone().lerp(F, 0.1);
    const U = e ? V(e[0], e[1] * HY - TH, s * (e[2] - 0.003)) : S.clone().lerp(F, 0.2);
    const I = E.clone().lerp(S, Math.min(0.5, RIM_W / Math.max(1e-6, E.distanceTo(S))));
    return [S, I, E, U, F, V(x, 0.008, s * foot * FOOT), V(x, 0, s * foot * FOOT)];
  };
  return [V(x, top * HY, 0), ...half(1), ...half(-1).reverse()];
}

/** 尾の輪（9点）：背の中央 → 右の肩・わき・足のふち・足 → 左（逆順） */
function tailRing([x, top, sh, fl, foot]) {
  const half = (s) => [V(x, sh[1] * HY, s * sh[0]), V(x, fl[1] * HY, s * fl[0]), V(x, 0.008, s * foot * FOOT), V(x, 0, s * foot * FOOT)];
  return [V(x, top * HY, 0), ...half(1), ...half(-1).reverse()];
}

/** 輪と輪を面でつなぐ（片方が1点なら扇）。paint(k, j) が面の色を返す。四角は quads に残し、あとで点を貼る */
function skin(out, A, B, paint, quads) {
  const n = Math.max(A.length, B.length);
  const row = [];
  for (let k = 0; k < n; k++) {
    const [a0, a1, b0, b1] = [A[k % A.length], A[(k + 1) % A.length], B[k % B.length], B[(k + 1) % B.length]];
    if (A.length > 1) out.push([a0, a1, b0, paint(k, 0)]);
    if (B.length > 1) out.push([a1, b1, b0, paint(k, 1)]);
    row.push([a0, a1, b0, b1]);
  }
  quads?.push(row);
}

/** 体の面（四角）に貼る、白くふち取られた赤い点。白い六角の上に、赤い六角をわずかに浮かせて重ねる。体の軸の向きに少し長い。mid は面の内側にある点（外向きを決める） */
function spot(out, [a0, a1, b0, b1], u, t, r, white, red, mid) {
  const n = new THREE.Vector3().crossVectors(a1.clone().sub(a0), b0.clone().sub(a0)).normalize();
  const o = a0.clone().lerp(a1, u).lerp(b0.clone().lerp(b1, u), t);
  if (n.dot(o.clone().sub(mid ?? V(o.x, 0.07, 0))) < 0) n.negate();
  const e1 = a1.clone().sub(a0).normalize();
  const e2 = new THREE.Vector3().crossVectors(n, e1);
  for (const [rad, lift, hex] of [[r * 1.75, 0.002, white], [r, 0.004, red]]) {
    const ring = Array.from({ length: 6 }, (_, k) => o.clone().addScaledVector(n, lift).addScaledVector(e1, Math.sin(k * 1.0472) * rad).addScaledVector(e2, Math.cos(k * 1.0472) * rad * 1.3));
    for (let k = 1; k < 5; k++) out.push([ring[0], ring[k], ring[k + 1], hex]);
  }
}

// 赤い点を置く面（輪の番号 i、面の番号 k → 点の数）。点のある面は淡く塗り、白いふち取りのまわりの淡いまだらにする
const typeM = (k) => (k <= 7 ? k : 14 - k); // 体の面の種類：0 背 ／ 1 外套の上 ／ 2・3 ふちの紫の線と厚み ／ 4 外套の裏 ／ 5 わき ／ 6 足のふちの紫 ／ 7 足の裏
const mSpot = (i, k) => {
  const [type, left] = [typeM(k), k > 7 ? 1 : 0];
  if (type === 1) return i >= 7 && i <= 10 ? (i === 8 || i === 9 ? 2 : 1) : i === 1 || i === 3 ? 1 : 0; // 翼は広いので中ほどに2つ
  if (type === 0) return i > 0 && (i + left) % 2 === 0 ? 1 : 0;
  return type === 5 && (i + left) % 3 === 1 ? 1 : 0;
};
const tSpot = (i, k) => (i < 4 && [[0, 6], [1, 7], [8, 2], [7, 1]][i % 4].includes(k) ? 1 : 0);
const hSpot = (i, k) => (i < 4 && (i % 2 ? [0] : [2, 5]).includes(k) ? 1 : 0);

/**
 * フタイロニシキウミウシ（Ceratosoma bicolor）は同じ体のつくりで、色だけ違う（plain）：薄紫の体の背の中央に橙色の斑が連なり、点は無い。触角とえらは橙色。角は短い。
 * c.colors：body = 薄紫、belly = 淡い薄紫、fin = ふちの紫。c.mark = 橙
 */
export function nishiki(c) {
  const plain = c.id === 'futaironishiki';
  const { body, belly: cream, fin: purple } = c.colors;
  const red = c.mark ?? 0xd81c2c;
  const white = 0xfafafa; // 点のふち取りと尾の先（彩度を抜いておくと、陰の面でも白いまま）
  const deep = plain ? red : mix(body, 0xd2461a, 0.45); // 濃い橙のまだら
  const pale = plain ? body : mix(body, cream, 0.62); // 点のまわりの淡いまだら
  const top = plain ? [body, body, mix(body, cream, 0.35)] : [body, body, deep, mix(body, cream, 0.3)]; // 背と外套の上の面
  // わき：陰の面は、彩度のある淡い色が濃い橙に変わる（creatureFacet.js）。白に近い黄みの色にしておくと、淡い橙に落ち着く
  const side = plain ? [mix(body, cream, 0.5), mix(body, cream, 0.7)] : [0xf8efe6, 0xf8efe6, 0xf6e6da];
  const sideHalo = plain ? side[0] : 0xfaf4ee;
  const under = plain ? cream : 0xf8efe6; // 外套の裏と足の裏
  const pick = (list, i, k) => list[Math.floor(rnd(i * 3 + k, k + 1) * list.length)];
  const out = [];

  // 体（頭 → 角の根元）
  const mq = [];
  const mRings = MANTLE.map(mantleRing);
  const paintM = (i) => (k, j) => {
    const [type, n] = [typeM(k), mSpot(i, k)];
    if (plain && type === 0 && i >= 1 && i <= 11 && i % 4 !== 3) return deep; // 背の中央の橙色の斑（とぎれる）
    if (type <= 1) return n > 1 || (n && (type === 0 || j === 0)) ? pale : pick(top, i + 1, k * 2 + j);
    return type === 2 || type === 3 || type === 6 ? purple : type === 5 ? (n ? sideHalo : pick(side, i + 1, k)) : under;
  };
  skin(out, [V(0.489, 0.036, 0)], mRings[0], paintM(-1));
  for (let i = 0; i < mRings.length - 1; i++) skin(out, mRings[i], mRings[i + 1], paintM(i), mq);

  // 尾：長く、先へ細くなる。先は白っぽい。面の種類：0 背 ／ 1 肩からわき ／ 2 わき ／ 3 足のふちの紫 ／ 4 足の裏
  const tq = [];
  const tRings = TAIL.map(tailRing);
  const paintT = (i) => (k, j) => {
    const type = k <= 4 ? k : 8 - k;
    const fade = (hex) => mix(hex, white, i >= 5 ? 0.6 : i === 4 ? 0.25 : 0);
    if (type >= 3) return type === 3 ? purple : under;
    return fade(type === 2 ? (tSpot(i, k) ? sideHalo : pick(side, i + 20, k)) : tSpot(i, k) ? pale : pick(top, i + 20, k * 2 + j));
  };
  for (let i = 0; i < tRings.length - 1; i++) skin(out, tRings[i], tRings[i + 1], paintT(i), tq);
  skin(out, tRings[tRings.length - 1], [V(-0.5, 0.008, 0)], (k) => (k === 3 || k === 5 ? purple : white));

  // 角（外套の後ろの葉）：太い舌の形（8角）。紫の線（外套のふち）は両わきの後ろ寄りを通り、先まで続く。線より前（えらの側）が背の面
  const hq = [];
  const hs = plain ? 0.55 : 1; // 角の高さの倍率
  const hRings = HORN.map(([x, y0, w, tf, tb], i) => {
    const y = 0.19 + (y0 - 0.19) * hs;
    const [p, q] = [HORN[Math.max(i - 1, 0)], HORN[Math.min(i + 1, HORN.length - 1)]];
    const d = V(q[0] - p[0], (q[1] - p[1]) * hs, 0).normalize();
    const f = V(d.y, -d.x, 0); // えらのある側（前 → 先では下）
    const at = (z, n) => V(x, y, z).addScaledVector(f, n);
    const e = 0.004;
    return [at(w, e), at(w * 0.5, tf), at(-w * 0.5, tf), at(-w, e), at(-w, -e), at(-w * 0.5, -tb), at(w * 0.5, -tb), at(w, -e)];
  });
  const paintH = (i) => (k, j) => (k === 3 || k === 7 ? purple : hSpot(i, k) ? pale : pick(top, i + 40, k * 2 + j));
  for (let i = 0; i < hRings.length - 1; i++) skin(out, hRings[i], hRings[i + 1], paintH(i), hq);
  skin(out, hRings[hRings.length - 1], [V(0.024, 0.19 + 0.25 * hs, 0)], paintH(9));

  // 赤い点：背・外套の上・わき・尾・角に散らす（左右で位置をずらす）
  const dot = (q, seed, r = 0.008 + 0.003 * rnd(seed, 3), u = 0.3 + 0.4 * rnd(seed, 1), mid) => !plain && spot(out, q, u, 0.3 + 0.4 * rnd(seed, 2), r, white, red, mid);
  mq.forEach((row, i) => row.forEach((q, k) => {
    const [n, seed] = [mSpot(i, k), i * 15 + k];
    if (typeM(k) === 1 && i >= 7) {
      if (n) dot(q, seed, 0.0105, 0.24 + 0.1 * rnd(seed, 4));
      if (n > 1) dot(q, seed + 7, 0.009, 0.64 + 0.1 * rnd(seed, 6));
    } else if (n) dot(q, seed);
  }));
  tq.forEach((row, i) => row.forEach((q, k) => tSpot(i, k) && dot(q, 300 + i * 9 + k, 0.008 - 0.0007 * i)));
  hq.forEach((row, i) => row.forEach((q, k) => hSpot(i, k) && dot(q, 400 + i * 8 + k, 0.008, 0.5, V((HORN[i][0] + HORN[i + 1][0]) / 2, (HORN[i][1] + HORN[i + 1][1]) / 2, 0))));

  // 触角：紫でふち取られた低いさやから立つ、ひだのあるこん棒（5角）。先は紫がかる
  const hornStalk = mix(body, cream, 0.3);
  const hornTip = plain ? mix(red, 0xd03a10, 0.4) : mix(body, purple, 0.55);
  const club = plain ? red : body;
  for (const s of [-1, 1]) {
    const base = V(0.372, 0.099, s * 0.046);
    const at = (t) => base.clone().add(V(-0.012 * t, 0.115 * t, s * 0.03 * t));
    tube(out, [[at(-0.03), 0.016, hornStalk], [at(0.1), 0.0185, purple]], 5);
    tube(out, [[at(0.05), 0.01, hornStalk], [at(0.3), 0.011, hornStalk], [at(0.46), 0.021, club], [at(0.6), 0.016, deep], [at(0.72), 0.019, club], [at(0.86), 0.013, hornTip], [at(1), 0, hornTip]], 5);
  }

  // えら：角のすぐ前に、後ろを空けた輪で立つ。外へ開いて伸び、先は内へ曲がる。淡い桃色で、軸の色を1本おきに変える
  const gill = plain ? [red, mix(red, 0xffd070, 0.35), mix(red, 0xd03a10, 0.3)] : [mix(body, 0xffffff, 0.38), mix(body, 0xffffff, 0.55), mix(cream, 0xffffff, 0.5)];
  const G = 10;
  for (let i = 0; i < G; i++) {
    const a = ((i * 2) / (G - 1) - 1) * 2.25; // 前を 0 として左右へ
    const r = V(Math.cos(a), 0, Math.sin(a));
    const len = 0.15 * (0.85 + 0.15 * Math.cos(a)) * (0.92 + 0.16 * rnd(i, 8));
    const base = V(0.03, 0.23, 0).add(V(r.x * 0.026, 0, r.z * 0.034));
    const at = (out2, up) => base.clone().addScaledVector(r, out2).add(V(-0.03 * up, len * up, 0));
    tube(out, [[at(0, 0), 0.007, gill[i % 2]], [at(0.03, 0.38), 0.014, gill[i % 2]], [at(0.045, 0.74), 0.011, gill[(i + 1) % 2]], [at(0.03, 1), 0, gill[2]]]);
  }
  return [tris(out)];
}
