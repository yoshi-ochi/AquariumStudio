import { loft, mix, smooth } from '../creatureKit.js';
import { curve, hash3 } from '../creatureHerpKit.js';
import { Faces, V } from '../creatureZone.js';
import { FIN } from '../finTag.js';
import { assemble, eyeball, rayedFin, spike } from '../creatureReliefKit.js';

/**
 * ビッグベリーシーホース（Hippocampus abdominalis）。第81弾・参照なし型。立ち姿の高さがおよそ1、顔が +X。
 *
 * | 項目 | 値 | 出典・確かさ（◎ 自分でページを開いた／推 推定） |
 * |---|---|---|
 * | 体輪 | 胴 12〜13・尾 44〜48（モデルは胴 12・尾 24。細かい尾の輪は2つを1つにまとめた） | ◎ fishesofaustralia.net.au（species/3332） |
 * | 頭 | 小さく、体に対して直角。吻は中くらいの長さ | ◎ 同 |
 * | 頂冠 | 低い三角 | ◎ 同 |
 * | こぶ・皮弁 | 目の上と背びれの下の胴にやや大きいこぶ。頭の棘に長い皮弁 | ◎ 同 |
 * | ひれ | 背びれ 25〜33条（胴輪4＋尾輪1で支える）・尻びれ 4・胸びれ 14〜16 | ◎ 同（モデルの条は 16・4・9 に減らした） |
 * | 色 | 頭と胴に暗い斑、尾にうすい帯 | ◎ 同 |
 * | 腹のふくらみの深さ・体幅・尾の巻き・条の色 | — | 推 |
 */
const D = Math.PI / 180;
/** 体の芯：[長さの割合 t, x, y]。首 → 胴 → 尾の先（前へ巻く） */
const P = [[0, -0.05, 0.36], [0.06, -0.062, 0.31], [0.13, -0.058, 0.245], [0.2, -0.045, 0.175], [0.27, -0.035, 0.105], [0.34, -0.04, 0.035], [0.41, -0.058, -0.035], [0.48, -0.072, -0.11], [0.55, -0.078, -0.19], [0.62, -0.068, -0.27], [0.69, -0.034, -0.345], [0.755, 0.022, -0.395], [0.815, 0.086, -0.4], [0.87, 0.13, -0.36], [0.915, 0.132, -0.31], [0.955, 0.1, -0.285], [0.985, 0.072, -0.3], [1, 0.066, -0.322]];
const [CX, CY] = [curve(P.map(([t, x]) => [t, x])), curve(P.map(([t, , y]) => [t, y]))];
const FRONT = curve([[0, 0.034], [0.05, 0.044], [0.1, 0.07], [0.16, 0.105], [0.22, 0.128], [0.28, 0.136], [0.33, 0.126], [0.38, 0.09], [0.42, 0.05], [0.47, 0.033], [0.6, 0.026], [0.75, 0.019], [0.88, 0.012], [1, 0.004]]);
const BACK = curve([[0, 0.034], [0.06, 0.036], [0.16, 0.042], [0.28, 0.046], [0.38, 0.04], [0.47, 0.031], [0.6, 0.025], [0.75, 0.018], [0.88, 0.011], [1, 0.004]]);
const WIDE = curve([[0, 0.032], [0.06, 0.042], [0.14, 0.058], [0.24, 0.068], [0.32, 0.064], [0.39, 0.044], [0.47, 0.031], [0.6, 0.025], [0.75, 0.018], [0.88, 0.011], [1, 0.004]]);
const END = 0.4; // 胴と尾の境

/** 芯の t の断面で、角度 a（0 = 腹の側、180 = 背）の点と外向きの法線 */
function at(t, a, k = 1) {
  const e = 0.006;
  const d = V(CX(Math.min(1, t + e)) - CX(Math.max(0, t - e)), CY(Math.min(1, t + e)) - CY(Math.max(0, t - e)), 0).normalize();
  const f = V(-d.y, d.x, 0); // 腹の向き（首では +X、尾が巻くと内側）
  const c = Math.cos(a * D);
  const [r, w] = [(c > 0 ? FRONT(t) : BACK(t)) * k, WIDE(t) * k];
  const o = f.clone().multiplyScalar(c * r).add(V(0, 0, Math.sin(a * D) * w));
  return { p: V(CX(t), CY(t), 0).add(o), n: f.multiplyScalar(c * w).add(V(0, 0, Math.sin(a * D) * r)).normalize() };
}

export function bigbelly(c) {
  const { body, belly, fin } = c.colors;
  const [parts, fins] = [[], []];
  const f = new Faces();
  const deep = mix(body, 0x6a4a18, 0.5);
  // 胴 12輪・尾 24輪。輪ごとに、張り出した稜とくぼんだ谷を交互に置く
  const ts = [];
  for (let i = 0; i < 12; i++) ts.push([(END * i) / 12, 0.955], [(END * (i + 0.5)) / 12, 1.03]);
  for (let i = 0; i < 24; i++) ts.push([END + ((1 - END) * i) / 24, 0.9], [END + ((1 - END) * (i + 0.5)) / 24, 1.1]);
  ts.push([1, 0.9]);
  const angs = [0, 38, 76, 118, 156, 204, 242, 284, 322];
  const band = (t) => (t > END ? smooth(0.35, 0.8, Math.sin((t - END) * 62)) : 0);
  const skin = (t, i, j) => {
    const front = Math.min(i, 8 - i); // 0 が腹の正中に近い面
    let k = mix(body, belly, front === 0 ? 0.75 * smooth(0.02, 0.1, t) * (1 - smooth(0.42, 0.5, t)) : front === 1 ? 0.25 : 0);
    k = mix(k, deep, (front >= 3 ? 0.28 : 0.08) + 0.14 * hash3(i, j, 1) + (j % 2 ? 0 : 0.16));
    return mix(k, belly, 0.6 * band(t));
  };
  parts.push(loft(ts.map(([t, k]) => angs.map((a) => at(t, a, k).p.toArray())), (j, i) => skin(ts[j][0], i, j)));

  // 頭：後頭から吻の先へ。体に対して直角
  const H = [[-0.088, 0.372, 0.018, 0.016, 0.014], [-0.072, 0.374, 0.044, 0.044, 0.032], [-0.03, 0.378, 0.052, 0.056, 0.043], [0.012, 0.374, 0.046, 0.05, 0.041], [0.05, 0.366, 0.036, 0.036, 0.032], [0.08, 0.358, 0.022, 0.024, 0.02], [0.12, 0.349, 0.0165, 0.0175, 0.015], [0.162, 0.34, 0.0165, 0.0175, 0.015], [0.188, 0.335, 0.021, 0.022, 0.018], [0.204, 0.332, 0.014, 0.016, 0.012]];
  const head = (k, a, l = 0) => { const [x, y, t, b, w] = H[k]; const c1 = Math.cos(a * D); return V(x, y + c1 * ((c1 > 0 ? t : b) + l), Math.sin(a * D) * (w + l)); };
  parts.push(loft(H.map((_, k) => Array.from({ length: 10 }, (_, i) => head(k, i * 36).toArray())), (j, i) => {
    const low = i > 2 && i < 7;
    return j === 8 ? mix(deep, 0x3a2410, 0.5) : mix(mix(body, belly, low ? 0.5 : 0.05), deep, 0.06 + 0.2 * hash3(i, j, 4) + (j === 6 || j === 7 ? (j % 2) * 0.18 : 0));
  }));

  // 頂冠：低い三角。5つの小さなとがり
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const b = V(-0.058 + Math.cos(a) * 0.012, 0.408, Math.sin(a) * 0.012); spike(f, b, b.clone().add(V(-0.012 + Math.cos(a) * 0.01, 0.032, Math.sin(a) * 0.01)), 0.0135, (k) => mix(body, deep, 0.15 + 0.12 * k), 4); }
  /** 皮弁：2枚に分かれた細い膜 */
  const cirrus = (p, d, l) => { for (const q of [-1, 1]) { const s = V(d.y, -d.x, 0).multiplyScalar(0.004); const m = p.clone().addScaledVector(d, l * 0.55).addScaledVector(s, q); f.tri(p, p.clone().addScaledVector(s, q * 1.4), m, mix(body, fin, 0.4), V(0, 0, 1)); f.tri(m.clone().sub(s), m.clone().add(s), p.clone().addScaledVector(d, l).addScaledVector(s, q * 2.6), mix(body, fin, 0.55), V(0, 0, 1)); } };
  for (const side of [1, -1]) {
    parts.push(...eyeball({ p: V(0.026, 0.384, side * 0.0365), n: V(0.12, 0.12, side).normalize() }, 0.0165, { rim: deep, ring: 1.36, iris: [0xe0b850, 0x8a5c20], open: 0.56, m: 10 }));
    const E = V(0.02, 0.41, side * 0.026); // 目の上のこぶと皮弁
    spike(f, E, E.clone().add(V(-0.002, 0.026, side * 0.012)), 0.0125, (k) => mix(body, deep, 0.1 + 0.12 * k), 5);
    cirrus(E.clone().add(V(-0.002, 0.022, side * 0.01)), V(-0.35, 0.93, side * 0.1).normalize(), 0.05);
    cirrus(V(-0.066, 0.434, side * 0.01), V(-0.6, 0.8, 0), 0.05);
    const J = head(2, 180 - side * 52); spike(f, J, J.clone().add(V(-0.006, -0.018, side * 0.01)), 0.01, () => deep, 4); // ほおの棘
    // 胴の稜のこぶ（背びれの下の2つを大きく）と、尾の角
    for (let i = 1; i < 12; i++) for (const a of [118, 76]) { const { p, n } = at((END * (i + 0.5)) / 12, side * a, 0.99); const big = a === 118 && (i === 6 || i === 8); spike(f, p, p.clone().addScaledVector(n, big ? 0.024 : 0.011), big ? 0.013 : 0.0085, (k) => mix(belly, body, 0.25 + 0.18 * k), 4); }
    for (let i = 0; i < 18; i += 2) { const t = END + (0.6 * (i + 0.5)) / 24; const { p, n } = at(t, side * 138, 1.05); spike(f, p, p.clone().addScaledVector(n, 0.012 * (1 - i / 26)), 0.0075, (k) => mix(belly, body, 0.25 + 0.18 * k), 4); }
    // 暗い斑：頭と胴。面から少し浮かせた六角の斑
    for (let i = 0; i < 26; i++) {
      const [t, a] = [0.03 + 0.35 * ((i * 0.618) % 1), side * (34 + 118 * hash3(i, 3.3, side))];
      const r = 0.0062 + 0.0046 * hash3(i, 7.7, 1);
      const q = Array.from({ length: 6 }, (_, k) => { const g = (k / 6) * Math.PI * 2; const m = at(t + (Math.cos(g) * r) / 1.55, a + (Math.sin(g) * r * 57) / Math.max(0.045, FRONT(t)), 1.03); return m.p.addScaledVector(m.n, 0.0024); });
      const m = at(t, a, 1.03); m.p.addScaledVector(m.n, 0.003);
      for (let k = 0; k < 6; k++) f.tri(m.p, q[k], q[(k + 1) % 6], mix(fin, 0x4a3010, 0.55), m.n);
    }
    // 胸びれ：えらのすぐ後ろの小さな扇
    const b = [[-0.05, 0.372], [-0.058, 0.352], [-0.06, 0.33]].map(([x, y]) => [x, y, side * 0.041]);
    const tip = [[-0.082, 0.405, 0.066], [-0.118, 0.378, 0.074], [-0.12, 0.338, 0.072], [-0.09, 0.306, 0.062]].map(([x, y, z]) => [x, y, side * z]);
    fins.push([rayedFin(b, tip, 9, (i, r) => mix(i % 2 ? 0xf2dfa8 : mix(body, fin, 0.3), belly, r * 0.3), { notch: 0.92, fold: 0.002 }), FIN.PAIRED, b]);
  }
  parts.push(f.build(true));

  // 背びれ：胴の終わりの4輪と尾の1輪。暗い縁の帯
  const db = [0.275, 0.31, 0.345, 0.38, 0.425].map((t) => at(t, 180, 0.96).p.toArray());
  const dt = [[-0.168, 0.118], [-0.19, 0.075], [-0.196, 0.03], [-0.188, -0.015], [-0.158, -0.052]].map(([x, y]) => [x, y, 0]);
  fins.push([rayedFin(db, dt, 16, (i, r) => (r ? mix(fin, 0x5a3c14, i % 2 ? 0.1 : 0.4) : mix(i % 2 ? 0xf0dca0 : body, fin, 0.2)), { notch: 0.95, fold: 0.0025 }), FIN.DORSAL, db]);
  const ab = [0.405, 0.425].map((t) => at(t, 0, 0.95).p.toArray()); // 尻びれ：4条のごく小さなひれ
  fins.push([rayedFin(ab, [[ab[0][0] + 0.03, ab[0][1] - 0.012, 0], [ab[1][0] + 0.03, ab[1][1] - 0.022, 0]], 4, (i) => mix(body, fin, i % 2 ? 0.1 : 0.4)), FIN.ANAL, ab]);
  const all = assemble(parts, fins);
  all.forEach((g) => g.scale(1.1, 1.1, 1.1)); // 立ち姿の高さをおよそ1にそろえる
  return { parts: all, mode: 3 };
}
