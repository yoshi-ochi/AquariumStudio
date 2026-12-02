import * as THREE from 'three';
import { at, rod, mix, lump, spine, body, basis, blade, wound } from './creatureKit.js';
import { skin, skinLoft } from './creatureSkin.js';

/**
 * ラッコ（c.kind = 'otter'）。全長（鼻先〜尾の先）を1、+X が頭、y=0 が水面。仰向けで浮く（+Y が腹）。
 *
 * 尾の先から鼻先まで、一枚の皮で作る（creatureSkin）。背（水の側）の線と腹（上）の線を結ぶ断面を並べ、
 * 胸から首・頭へは断面を扇のように起こしていく。首と頭のあいだに継ぎ目もくびれも無い。
 *
 * 体のつくり：
 *   胴は長い円筒形で、皮膚がゆるく毛が密なので輪郭は丸い。首は短くずんぐりして、頭とほぼ同じ太さ。
 *   頭骨は深く短く幅広い。頭頂は平たく、吻は短く丸く、ひげの生える頬のふくらみが大きい。鼻は大きな黒いひし形。
 *   耳は小さく、頭の脇の低い所にある。前足は短く、指の分かれないミトンのような手。浮かぶときは胸の上にそろえる。
 *   後ろ足は大きな水かきのひれで、外側の指がいちばん長い。浮かぶときは水面から出して立てる。
 *   尾は全長の4分の1ほどで、上下に平たく、幅がほぼ変わらず先が丸い。
 * 浮かぶ姿勢：背を下に水面に横たわり、あごを引いて頭を起こし、自分の腹の方を見る。鼻先は斜め上の足の方を向く。
 * 色：体は焦げ茶で、白っぽい差し毛がまじる。頭・のど・胸は淡く、年をとるほど白くなる（メイン画像は白い頭の成獣）
 */
// 断面：[背x, 背y, 腹x, 腹y, 半幅, いちばん広い所, 角の丸み]。頭では「背」が頭頂、「腹」があごの側
const SECTIONS = [
  [-0.5, -0.035, -0.5, -0.025, 0.012], [-0.47, -0.042, -0.47, -0.018, 0.03], [-0.38, -0.048, -0.38, -0.012, 0.036], [-0.3, -0.058, -0.3, 0, 0.045], // 尾
  [-0.25, -0.078, -0.255, 0.03, 0.07], [-0.17, -0.095, -0.17, 0.06, 0.088], [-0.05, -0.1, -0.05, 0.075, 0.092], [0.07, -0.1, 0.07, 0.08, 0.09], [0.16, -0.095, 0.16, 0.08, 0.085], // 腰〜胸
  [0.235, -0.08, 0.225, 0.082, 0.076], [0.295, -0.048, 0.253, 0.09, 0.066], [0.342, -0.002, 0.272, 0.103, 0.06], // 肩〜首（斜め上へ立ち上がる）
  [0.374, 0.055, 0.283, 0.12, 0.06, 0.5, 0.9], [0.386, 0.11, 0.284, 0.138, 0.063, 0.5, 0.86], [0.372, 0.163, 0.276, 0.155, 0.065, 0.5, 0.84], // うなじ〜後頭部〜頭頂（幅がいちばん広い）
  [0.338, 0.198, 0.266, 0.17, 0.06, 0.5, 0.84], [0.303, 0.214, 0.258, 0.186, 0.05, 0.5, 0.86], [0.277, 0.217, 0.255, 0.2, 0.038, 0.5, 0.9], [0.262, 0.213, 0.256, 0.207, 0.018], // 額と目〜吻（短く丸い）〜鼻先
];

function otter(c, { solid }) {
  const { body: brown, belly: pale } = c.colors;
  const cream = mix(pale, 0xf2f2f2, 0.55);
  const dark = mix(brown, 0x1a1210, 0.45);
  const sk = skin(SECTIONS, { sub: 2 });
  const parts = [skinLoft(sk, (u, k, j, i) => {
    if (u > 15.6) return mix(cream, 0xffffff, 0.4); // 吻（頬のふくらみ）
    if (u > 10) return cream; // 首と頭
    if (u > 8.5) return k >= 4 ? mix(cream, pale, 0.5) : mix(pale, brown, 0.6); // 胸は淡い
    if (u < 3.6) return k <= 3 ? dark : mix(brown, 0x1a1210, 0.25); // 尾
    const grizzle = (j * 7 + i * 5) % 6 === 0; // 白っぽい差し毛
    return k <= 1 ? dark : grizzle ? mix(brown, pale, 0.45) : (j + i) % 2 ? brown : mix(brown, 0x2a1c14, 0.2);
  })];
  const D = Math.PI / 180;
  // 鼻（大きな黒いひし形）：吻の先の、鼻すじ（頭頂）の側
  const nz = sk.at(17.6, 0, 0.001);
  parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.02, 0.012, 0.028), 0x18120f, basis(nz.p.toArray(), nz.n.toArray(), [-0.9, 0.1, 0])));
  for (const s of [-1, 1]) {
    // 目：吻の付け根の上、鼻すじの両側。耳：頭の脇の低い所で、目より後ろ
    const e = sk.at(15.3, s * 42 * D, 0);
    parts.push(lump(solid, 0.0095, 0x0c1014, new THREE.Matrix4().setPosition(e.p)));
    const ear = sk.at(13.7, s * 78 * D, 0.002);
    parts.push(solid(new THREE.SphereGeometry(1, 5, 4).scale(0.012, 0.007, 0.012), mix(pale, brown, 0.45), basis(ear.p.toArray(), ear.n.toArray())));
    // ひげ：頬のふくらみから外へ
    for (const [u, a, len] of [[16.4, 80, 0.07], [16.4, 105, 0.065], [16.9, 92, 0.06]]) {
      const w = sk.at(u, s * a * D, 0);
      parts.push(rod(solid, 0.0018, 0.0008, w.p.toArray(), w.p.clone().addScaledVector(w.n, len).add(new THREE.Vector3(0, 0.012, 0)).toArray(), 0xf2f2f2, 3));
    }
    // 前足：肩から胸の上へ曲げてそろえる。手は指の分かれない丸いミトン
    const sh = sk.at(9.2, s * 115 * D, -0.02).p;
    const arm = spine([sh.toArray(), [0.2, 0.082, s * 0.09], [0.17, 0.108, s * 0.066], [0.135, 0.112, s * 0.03]], [0.036, 0.03, 0.026, 0.022], 7);
    parts.push(body(arm, (j) => (j < 2 ? mix(pale, brown, 0.6) : brown), 6));
    parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.03, 0.018, 0.024), dark, at(0.118, 0.112, s * 0.025, 0, s * 0.3, 0)));
    // 後ろ足：太い腿と脛、その先に大きな水かきのひれ。足の裏を上へ向けて水面から立てる。外側の指がいちばん長い
    const hip = sk.at(4.5, s * 110 * D, -0.025).p;
    const leg = spine([hip.toArray(), [-0.275, 0.02, s * 0.085], [-0.315, 0.055, s * 0.098]], [0.048, 0.04, 0.03], 5);
    parts.push(body(leg, () => brown, 6));
    const A = new THREE.Vector3(-0.315, 0.055, s * 0.098);
    const dir = new THREE.Vector3(-0.72, 0.62, s * 0.2).normalize();
    const fan = [0, 0.3, 0.62, 0.85, 1].map((f) => A.clone().addScaledVector(dir, 0.155 * f).add(new THREE.Vector3(0, 0, s * 0.02 * f * f)).toArray());
    parts.push(blade(fan, [0.024, 0.036, 0.05, 0.05, 0.022], [0.012, 0.01, 0.008, 0.006, 0.004], [0.15, 0.1, s], (j, side) => ((side === 0) === (s < 0) ? mix(brown, 0xb89a80, 0.5) : dark)));
    for (const off of [-0.022, 0, 0.022]) parts.push(rod(solid, 0.003, 0.002, A.clone().addScaledVector(dir, 0.05).add(new THREE.Vector3(0.006, 0.008, s * off * 0.5)).toArray(), A.clone().addScaledVector(dir, 0.145).add(new THREE.Vector3(0.006, 0.008, s * (0.02 + off * 1.6))).toArray(), dark, 3));
  }
  wound(parts).forEach((g) => { g.userData.photo = true; }); // 毛の色は写真から決めたので、陰影で色相を動かさない
  return parts;
}

export const otterKind = (c, helpers) => (c.kind === 'otter' ? otter(c, helpers) : null);
