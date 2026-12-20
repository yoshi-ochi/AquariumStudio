import * as THREE from 'three';
import { at, body, loft, mix, rod, smooth, spine, wound } from './creatureKit.js';
import { curve } from './creatureHerpKit.js';

/**
 * オオグチボヤ（Megalodicopia hians）。参照なし型：写真をなぞらず、記載の文と数値から作る（2026-12-20、第36弾）。
 * 全長1＝岩の底から上くちびるの先までの高さ、原点が底、+Y が上、口は +X を向く。
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 大きさ | 高さ 26 cm まで（モデルは 15 cm） | MBARI「Predatory tunicate」（Megalodicopia spp.） |
 * | 口 | 入水孔が大きな1対のくちびるに変わり、素早く閉じて獲物を包む。洞くつのような口を流れの来る方へ向ける | 同上 |
 * | 暮らし | 深さ 200〜3,900 m の岩の海底に付く | 同上 |
 * | 皮 | ゼラチン質で半透明。なめらかか、しわがある | Mandre & Rouse 2025（Diversity 17:859）の属の記載 |
 * | 柄と体のつながり | 柄から体への移り変わりは短い。縦の筋肉が通る | 同上（属の記載。種の記載は見つからない） |
 * 推定（数値の出典が見つからない）：柄の長さ（高さの約 1/3）と太さ、柄の付く位置（袋の底のやや後ろ）と広がり、口の幅（高さの 55%）、出水孔の位置（背の後ろ寄り）、触手の数、色の濃さ、透け具合。
 * 外の皮（被のう）は透ける膜、内側の壁は不透明にして、透けた体に見せる。口を閉じる動きは付けていない。
 */
const TAU = Math.PI * 2;
const N = 28;
const C = [-0.02, 0.665]; // 口の袋の中心 [x, y]
// 後ろの端 0 → くちびるの縁 1：前後の位置、上下の半径、左右の半径
const AX = curve([[0, -0.185], [0.12, -0.165], [0.3, -0.11], [0.5, -0.035], [0.7, 0.04], [0.88, 0.1], [1, 0.135]]);
const RY = curve([[0, 0.03], [0.12, 0.1], [0.3, 0.165], [0.5, 0.222], [0.7, 0.256], [0.88, 0.272], [1, 0.272]]);
const RZ = curve([[0, 0.03], [0.12, 0.105], [0.3, 0.18], [0.5, 0.228], [0.7, 0.256], [0.88, 0.27], [1, 0.272]]);

/** 口の袋の面。t：後ろ 0 → 縁 1、a：上 0 → 左右へ、k：内側へ縮める割合 */
function hood(t, a, k = 1, back = 0) {
  const c = Math.cos(a);
  const lip = t ** 3; // 縁に近いほど、上下のくちびるが前へ出て、口の角が後ろへ切れ込む
  const jut = c > 0 ? 0.15 * c ** 1.3 : 0.11 * (-c) ** 1.3;
  const wavy = 0.006 * lip * Math.sin(a * 9 + 0.6);
  const x = AX(t) + lip * (jut - 0.085 * (1 - Math.abs(c)) ** 1.2) + back;
  const y = c * RY(t) * (c > 0 ? 1.06 : 0.94) * (1 - 0.17 * t ** 5 * c * c) + wavy; // くちびるの先は内へ丸まる
  const z = Math.sin(a) * (RZ(t) + wavy);
  return [C[0] + x, C[1] + y * k + (c > 0 ? 0.02 : 0) * lip, z * k];
}
/** 柄の芯の位置 [x, z] と太さ。h は岩からの高さ */
const STEM = { x: curve([[0.03, 0.004], [0.12, -0.012], [0.22, -0.034], [0.34, -0.056]]), r: curve([[0.03, 0.06], [0.07, 0.044], [0.14, 0.036], [0.24, 0.035], [0.34, 0.042]]) };

/**
 * 袋の底から岩まで続く、1枚の柄の皮。いちばん上の輪は袋の面の上に置き、面に沿って出てから下へ向きを変える（継ぎ目の段を出さない）。
 * t0・t1 袋の面の格子のうち、柄の付く所の前後の端と、その間の段（後ろ → 前）。k・back は hood と同じ、w 柄の太さの倍率
 */
const HALF = 3; // 柄の付く所の左右の幅（格子の数。片側）
function stalk(ts, k, back, w, hex, round = false) {
  // 柄の付く所の縁を一周する格子の点：前の縁の中央から
  const n = ts.length - 1;
  const edge = [...Array(HALF * 2 + 1).keys()].map((i) => [n, i - HALF]).slice(HALF)
    .concat([...Array(n - 1).keys()].map((j) => [n - 1 - j, HALF]), [...Array(HALF * 2 + 1).keys()].map((i) => [0, HALF - i]), [...Array(n - 1).keys()].map((j) => [j + 1, -HALF]), [...Array(HALF).keys()].map((i) => [n, i - HALF]));
  const V3 = (p) => new THREE.Vector3(...p);
  const top = 0.33;
  const tm = (ts[0] + ts[n]) / 2;
  const mid = V3(hood(tm, Math.PI, k, back));
  const rows = [];
  const P = edge.map(([j, i]) => {
    const f = Math.atan2(i / HALF, (ts[j] - tm) / (ts[n] - tm));
    const p = V3(round ? hood(tm + (ts[n] - tm) * 1.06 * Math.cos(f), Math.PI + (HALF / N) * TAU * 1.06 * Math.sin(f), k, back) : hood(ts[j], Math.PI + (i / N) * TAU, k, back));
    const q = V3([STEM.x(top) + Math.cos(f) * STEM.r(top) * w, top, -Math.sin(f) * STEM.r(top) * w]);
    const along = mid.clone().sub(p).setY(0).multiplyScalar(0.95).add(V3([0, -0.05, 0]));
    return { p, q, along, f };
  });
  for (const t of [0, 0.14, 0.3, 0.48, 0.7, 1]) { // エルミート曲線
    const [a, b, c, d] = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t];
    rows.push(P.map(({ p, q, along }) => p.clone().multiplyScalar(a).addScaledVector(along, b).addScaledVector(q, c).add(V3([0, -0.16 * d, 0])).toArray()));
  }
  [0.28, 0.23, 0.18, 0.13, 0.08, 0.03].forEach((y, j) => rows.push(P.map(({ f }, i) => {
    const r = STEM.r(y) * w * (1 + (j % 2 ? 0.05 : -0.03) + 0.05 * Math.sin(i * 2.4 + j)); // 横と縦の浅いしわ
    return [STEM.x(y) + Math.cos(f) * r, y, -Math.sin(f) * r];
  })));
  return loft(rows, hex, { capStart: false });
}
const ring = (fn) => Array.from({ length: N }, (_, i) => fn((i / N) * TAU));

export function tunicate(c, { solid }) {
  const { body: skin, belly, fin } = c.colors;
  const milk = mix(belly, 0xcfdbe0, 0.35);
  const flesh = mix(fin, 0xd8b8a4, 0.4);
  const deep = mix(flesh, 0x6a4a42, 0.55);
  const stalkHex = mix(skin, 0xb8aea0, 0.45);

  // 外の皮：透ける膜。細い筋（筋肉）がくちびるへ放射状に走る
  const T = [0, 0.1, 0.22, 0.36, 0.5, 0.64, 0.77, 0.89, 1];
  const outer = loft(T.map((t) => ring((a) => hood(t, a))), (j, i) => mix(i % 2 ? milk : 0xffffff, skin, 0.12 + 0.2 * (1 - T[j])), { capEnd: false });
  // 柄の付く所は皮をあけ、その縁から柄の皮を続ける（二重に重ねると縁が見える）
  const [J0, J1] = [2, 5];
  for (const name of ['position', 'color']) {
    const a = outer.attributes[name].array;
    const keep = [...a.keys()].filter((v) => { const q = Math.floor(v / 18); const [j, i] = [Math.floor(q / N), q % N]; return j < J0 || j >= J1 || i < N / 2 - HALF || i >= N / 2 + HALF; });
    outer.setAttribute(name, new THREE.Float32BufferAttribute(keep.map((v) => a[v]), 3));
  }
  outer.userData.clear = true;
  outer.userData.opacity = 0.46;

  // 内側の壁：縁から奥へ。奥にえらの網目と、暗い食道の口
  const I = [1, 0.9, 0.78, 0.64, 0.49, 0.34, 0.2, 0.1];
  const inner = loft(I.map((t) => ring((a) => hood(t, a, t > 0.95 ? 0.985 : 0.9, t > 0.95 ? 0 : 0.012))), (j, i) => {
    const net = (i + j) % 2 ? 0.16 : 0;
    const k = smooth(0, 5.5, j);
    return mix(mix(milk, flesh, 0.15 + k * 0.75), deep, j > 5 ? 0.85 : j > 2 ? net + 0.1 : net * 0.4);
  }, { capStart: false });

  // くちびるの縁：厚みのある丸いふち
  const rim = Array.from({ length: N }, (_, i) => new THREE.Vector3(...hood(1, (i / N) * TAU)));
  const mid = rim.reduce((m, p) => m.add(p), new THREE.Vector3()).divideScalar(N);
  const lipRing = rim.map((p, i) => {
    const d = rim[(i + 1) % N].clone().sub(rim[(i + N - 1) % N]).normalize();
    const n1 = p.clone().sub(mid).addScaledVector(d, -p.clone().sub(mid).dot(d)).normalize();
    const n2 = new THREE.Vector3().crossVectors(d, n1);
    return Array.from({ length: 5 }, (_, k) => p.clone().addScaledVector(n1, Math.cos((k / 5) * TAU) * 0.0095).addScaledVector(n2, Math.sin((k / 5) * TAU) * 0.0095).toArray());
  });
  const lips = loft([...lipRing, lipRing[0]], (j, k) => mix(belly, 0xffffff, k % 2 ? 0.2 : 0.45), { capStart: false, capEnd: false });

  const parts = [inner, lips];
  // 口の奥の輪に並ぶ短い触手
  for (let i = 0; i < 18; i++) {
    const a = ((i + 0.5) / 18) * TAU;
    const p = hood(0.56, a, 0.91, 0.012);
    const L = i % 2 ? 0.42 : 0.28;
    parts.push(rod(solid, 0.0052, 0.0014, p, [p[0] + 0.035, p[1] + (C[1] - p[1]) * L, p[2] * (1 - L)], mix(flesh, 0xffffff, 0.45), 4));
  }
  // 柄：袋の底の面からそのまま細くなる。外は袋と同じ透ける皮、芯は内側の壁から続く不透明な組織
  const tunic = stalk(T.slice(J0, J1 + 1), 1, 0, 1, (j, i) => mix(mix(i % 2 ? milk : 0xffffff, skin, 0.22), stalkHex, smooth(3, 9, j) * 0.8));
  tunic.userData.clear = true;
  tunic.userData.opacity = 0.46;
  parts.push(stalk([0.2, 0.34, 0.49, 0.64], 0.925, 0.008, 0.74, (j, i) => mix(mix(mix(flesh, 0x8f735c, 0.62), deep, (i + j) % 2 ? 0.1 : 0), mix(stalkHex, milk, [8, 10].includes(i) ? 0.95 : 0.4 - (j % 2) * 0.12), smooth(0, 7, j)), true));
  // 出水孔：袋の背の後ろ寄りから上へ立つ短い管
  const [ox, oy] = [C[0] - 0.12, C[1] + 0.172];
  parts.push(body(spine([[ox + 0.012, oy - 0.02, 0], [ox - 0.012, oy + 0.035, 0], [ox - 0.03, oy + 0.075, 0]], [0.043, 0.033, 0.029], 5), (j) => mix(milk, skin, 0.5 - j * 0.1), 9));
  parts.push(rod(solid, 0.021, 0.02, [ox - 0.0305, oy + 0.0745, 0], [ox - 0.0325, oy + 0.0785, 0], deep, 8));
  // 付いている岩と、柄の根もとの根のような突起
  const rock = new THREE.IcosahedronGeometry(1, 1);
  const P = rock.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)];
    const k = 1 + 0.16 * Math.sin(x * 5.1 + z * 3.3) * Math.cos(z * 4.7 - y * 2.9);
    P.setXYZ(i, x * k * 0.19, Math.max(-0.45, y) * k * 0.052, z * k * 0.165);
  }
  parts.push(solid(rock, 0x4a4844, at(0.01, 0.0225, 0)));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.4;
    parts.push(rod(solid, 0.014, 0.004, [Math.cos(a) * 0.032, 0.062, Math.sin(a) * 0.032], [Math.cos(a) * (0.09 + 0.02 * (i % 2)), 0.045, Math.sin(a) * (0.085 + 0.015 * (i % 2))], stalkHex, 4));
  }
  const all = [...parts, tunic, outer];
  wound(all);
  all.forEach((g) => { g.userData.photo = true; });
  return all;
}
