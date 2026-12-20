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
 * 推定（数値の出典が見つからない）：柄の長さ（高さの約 1/3）と太さ、口の幅（高さの 55%）、出水孔の位置（背の後ろ寄り）、触手の数、色の濃さ、透け具合。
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
  // 柄：岩から立ち上がり、袋の後ろ下へ太くつながる。横に浅いしわ
  const stem = spine([[0.0, 0.035, 0], [-0.012, 0.13, 0.004], [-0.035, 0.25, 0.004], [-0.052, 0.36, 0], [-0.062, 0.42, 0], [-0.07, 0.47, 0]], [0.05, 0.034, 0.032, 0.042, 0.062, 0.076], 15);
  stem.forEach((s, k) => { if (k % 2 && k < 12) s.r = s.r.map((r) => r * 1.1); });
  parts.push(body(stem, (j, i, t) => mix(mix(stalkHex, milk, smooth(0.35, 1, t)), 0x8a7e70, (j % 2 ? 0.16 : 0) * (1 - t) + (i % 2 ? 0.05 : 0)), 10));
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
  wound([outer, ...parts]);
  [outer, ...parts].forEach((g) => { g.userData.photo = true; });
  return [...parts, outer];
}
