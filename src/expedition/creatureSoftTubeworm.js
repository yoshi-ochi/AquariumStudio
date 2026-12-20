import * as THREE from 'three';
import { loft, mix, smooth } from './creatureKit.js';

/**
 * サツマハオリムシ（Lamellibrachia satsuma）。参考画像なし（参照なし型）。写真をなぞらず、下の表の数値と記載から作る。
 * 全長1＝束の高さ、原点が底（砂の面）、+Y が上。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | 棲管の長さ | 60〜1000mm（平均317mm、71本） | Miura, Tsukahara & Hashimoto 1997（原記載。Proc. Biol. Soc. Wash. 110: 447–456） |
 * | 棲管の太さ | 上端の開口 2.5〜8.7mm（平均5.6）、その下 平均3.9mm、基部 平均1.1mm（上ほど太い） | 同上。モデルは見えるように実寸の約2倍の太さにした |
 * | 棲管の形 | 成長の節（つば）がはっきりあり、明暗の帯が不規則に入る。上の部分はまっすぐ、下の部分は巻く。互いにからみ合って半球形の束になる | 同上 |
 * | 殻蓋（えらの中心の柱） | 長さ 平均5.2mm、幅 平均4.1mm | 同上 |
 * | えら | 血のように赤く、管の先で花のように開く。薄板が最大19対、まわりを最大4対の鞘が包む | 同上。モデルは薄板を6枚の色分けで表した（省略） |
 * | 色 | えらは赤。棲管の色は記載に数値がなく、淡い黄褐色〜白、下ほど暗い褐色とした（推定） | — |
 * | すむ所 | 鹿児島湾の奥、水深82〜110mの火山ガスのわく海底 | 同上 |
 */
const TAU = Math.PI * 2;
const TUBES = 16;
const SIDES = 4;
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** 中心線 path(v) に沿った輪の列（向きをねじらず運ぶ）。radius(k) は k 番目の輪の半径 */
function ringsAlong(path, vs, radius) {
  const P = vs.map((v) => new THREE.Vector3(...path(v)));
  let n1 = null;
  return P.map((p, k) => {
    const d = P[Math.min(P.length - 1, k + 1)].clone().sub(P[Math.max(0, k - 1)]).normalize();
    n1 = (n1 ?? new THREE.Vector3(1, 0, 0)).clone().addScaledVector(d, -(n1 ?? new THREE.Vector3(1, 0, 0)).dot(d)).normalize();
    const n2 = new THREE.Vector3().crossVectors(d, n1).normalize();
    const ring = Array.from({ length: SIDES }, (_, i) => p.clone().addScaledVector(n1, Math.cos((i / SIDES) * TAU) * radius(k)).addScaledVector(n2, Math.sin((i / SIDES) * TAU) * radius(k)).toArray());
    return { ring, p, d, n1: n1.clone(), n2 };
  });
}

export function tubeworm(c) {
  const { body, belly, fin } = c.colors;
  const OLD = 0x4e4234; // 古い下の部分の暗い褐色
  const parts = [];
  for (let i = 0; i < TUBES; i++) {
    const ga = i * 2.39996;
    const br = 0.02 + 0.13 * Math.sqrt((i + 0.5) / TUBES); // 付け根は束の中心から外へ
    const h = i === 0 ? 1 : 0.48 + 0.48 * rnd(i, 1);
    const lean = (0.06 + 0.2 * (br / 0.17)) * (0.6 + 0.4 * rnd(i, 2)); // 外側の管ほど外へ傾く（半球形の束）
    const coil = 0.04 + 0.03 * rnd(i, 3);
    const turns = 0.45 + 0.4 * rnd(i, 4);
    const wav = 0.012 + 0.012 * rnd(i, 7); // 上の部分のゆるい曲がり
    const dir = rnd(i, 5) < 0.5 ? -1 : 1;
    // 下の部分は巻きながら低くはい、上の部分はまっすぐ立ち上がる
    const path = (v) => {
      const fade = 1 - smooth(0.05, 0.45, v);
      const ang = ga + 1.3 + dir * (v / 0.45) * turns * TAU;
      const out = lean * h * v * v + Math.sin(v * 5 + i) * wav * smooth(0.3, 0.6, v);
      return [Math.cos(ga) * (br + out) + Math.cos(ang) * coil * fade, h * (0.06 * v + 0.94 * v ** 1.8), Math.sin(ga) * (br + out) + Math.sin(ang) * coil * fade];
    };
    const vs = [0, 0.06, 0.12, 0.18, 0.25, 0.33, 0.43, 0.55, 0.68, 0.82, 0.965, 1];
    const last = vs.length - 1;
    // 基部は細く、上ほど太い。先はつば状に開く。成長の節は1つおきに少し太らせる
    const radius = (k) => (k === last ? 0.0145 : (0.0045 + 0.0055 * smooth(0, 0.55, vs[k])) * (k % 2 && k < last - 1 ? 1.16 : 1));
    const R = ringsAlong(path, vs, radius);
    parts.push(loft(R.map((r) => r.ring), (j) => {
      if (j >= last - 1) return mix(belly, 0xffffff, 0.15); // 先のつばは新しくて淡い
      const band = rnd(i * 13 + j, 6) < 0.45 ? 0.6 : 0.12; // 明暗の帯（不規則）
      return mix(mix(body, belly, band), OLD, 0.7 * (1 - smooth(0.05, 0.55, vs[j])));
    }));
    // えら（赤い房）と殻蓋：管の先から、管の向きへ開く。2本は半分引っ込めた姿
    const { p, d, n1, n2 } = R[last];
    const k = i === 5 || i === 9 || i === 14 ? 0.45 : 1;
    const hoop = (n, r, lift) => Array.from({ length: n }, (_, a) => p.clone().addScaledVector(d, lift).addScaledVector(n1, Math.cos((a / n) * TAU) * r).addScaledVector(n2, Math.sin((a / n) * TAU) * r).toArray());
    parts.push(loft([hoop(6, 0.007, -0.004), hoop(6, 0.008 + 0.009 * k, 0.02 * k), hoop(6, 0.01 + 0.013 * k, 0.036 * k)], (j, a) => (a % 2 ? mix(fin, 0x5a0c12, 0.35) : mix(fin, 0xff5a4a, j ? 0.3 : 0)), { capStart: false, capEnd: false }));
    parts.push(loft([hoop(4, 0.0062, -0.002), hoop(4, 0.0052, 0.024 * k)], () => mix(fin, 0xf0b4a4, 0.45), { capStart: false }));
  }
  return parts;
}
