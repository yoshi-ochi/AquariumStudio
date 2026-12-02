import * as THREE from 'three';
import { at, rod, mix, lump, loft, spine, body, basis, mirrorAngles, stackH, ringOf, blade, wound } from './creatureKit.js';

/**
 * ラッコ（c.kind = 'otter'）。全長（鼻先〜尾の先）を1、+X が頭、y=0 が水面。仰向けで浮く（+Y が腹）。
 *
 * 体のつくり：
 *   胴は長い円筒形で、皮膚がゆるく毛が密なので輪郭は丸い。首は短く太く、頭は幅が広く平たい。
 *   吻は短く丸く、ひげの生える頬のふくらみが大きい。鼻は大きな黒いひし形。耳は小さく、頭の脇の低い所にある。
 *   前足は短く、指の分かれないミトンのような手。浮かぶときは胸の上にそろえる（体温を逃がさない）。
 *   後ろ足は大きな水かきのひれで、外側の指がいちばん長い。浮かぶときは水面から出して立てる。
 *   尾は全長の4分の1ほどで、上下に平たく、幅がほぼ変わらず先が丸い。
 * 浮かぶ姿勢：背を下に水面に横たわり、体の半分ほどが水の上。あごを引いて頭を起こし、顔は上〜足の方を向く。
 * 色：体は焦げ茶で、白っぽい差し毛がまじる。頭・のど・胸は淡く、年をとるほど白くなる（メイン画像は白い頭の成獣）
 */
const ANG = mirrorAngles([0, 30, 60, 90, 120, 150, 180]);
const N = ANG.length;

function otter(c, { solid }) {
  const { body: brown, belly: pale } = c.colors;
  const cream = mix(pale, 0xf2f2f2, 0.55);
  const dark = mix(brown, 0x1a1210, 0.45);
  const parts = [];
  // 胴：腰 → 腹 → 胸 → 首。[x, 下（背）, 上（腹）, 半幅]
  const rows = [[-0.275, -0.03, 0.01, 0.045], [-0.25, -0.065, 0.03, 0.085], [-0.17, -0.09, 0.058, 0.103], [-0.05, -0.1, 0.074, 0.11], [0.07, -0.1, 0.08, 0.11],
    [0.17, -0.09, 0.082, 0.102], [0.25, -0.07, 0.086, 0.088], [0.31, -0.05, 0.092, 0.074], [0.35, -0.03, 0.09, 0.06]];
  parts.push(loft(stackH(rows, ANG, 0.95), (j, i) => {
    const k = Math.min(i, N - 1 - i); // 0 腹（上）… 5 背（下）
    const x = (rows[j][0] + rows[j + 1][0]) / 2;
    if (x > 0.26) return cream; // 首
    if (x > 0.14) return k <= 2 ? mix(cream, pale, 0.5) : mix(pale, brown, 0.6); // 胸は淡い
    const grizzle = (j * 7 + i * 5) % 6 === 0; // 白っぽい差し毛
    return k >= 4 ? dark : grizzle ? mix(brown, pale, 0.45) : (j + i) % 2 ? brown : mix(brown, 0x2a1c14, 0.2);
  }));
  // 頭：鼻の向き（上で、やや足の方）を軸に、後頭部 → 頬 → 吻。幅が広く、吻は短く丸い
  const C = new THREE.Vector3(0.405, 0.088, 0);
  const nose = new THREE.Vector3(-0.3, 0.95, 0).normalize(); // 顔の向き
  const crown = new THREE.Vector3(0.95, 0.3, 0).normalize(); // 頭のてっぺんの向き
  const HEAD = [[-0.078, 0.02, 0.024], [-0.06, 0.05, 0.056], [-0.03, 0.066, 0.074], [0.005, 0.068, 0.077], [0.035, 0.058, 0.07], [0.058, 0.044, 0.058], [0.074, 0.032, 0.044], [0.084, 0.016, 0.022]];
  const HA = mirrorAngles([0, 36, 72, 108, 144, 180]);
  const hr = HEAD.map(([s, ru, rw]) => ringOf(C.clone().addScaledVector(nose, s).toArray(), crown.clone().multiplyScalar(ru).toArray(), [0, 0, rw], HA));
  parts.push(loft(hr, (j) => (j >= 4 ? mix(cream, 0xffffff, 0.35) : cream)));
  const face = (s, u, z) => C.clone().addScaledVector(nose, s).addScaledVector(crown, u).add(new THREE.Vector3(0, 0, z));
  // 鼻（大きな黒いひし形）、口の線、目、耳
  parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.02, 0.016, 0.03), 0x18120f, basis(face(0.082, 0.012, 0).toArray(), nose.toArray(), crown.toArray())));
  parts.push(rod(solid, 0.004, 0.004, face(0.08, -0.006, 0).toArray(), face(0.072, -0.03, 0).toArray(), mix(pale, brown, 0.5), 4));
  for (const s of [-1, 1]) {
    parts.push(lump(solid, 0.0095, 0x0c1014, new THREE.Matrix4().setPosition(face(0.052, 0.036, s * 0.04))));
    parts.push(solid(new THREE.SphereGeometry(1, 5, 4).scale(0.012, 0.007, 0.012), mix(pale, brown, 0.45), basis(face(-0.012, 0.03, s * 0.073).toArray(), [0, 0.3, s], crown.toArray())));
    // ひげ：頬のふくらみから外へ
    for (const [du, dn] of [[-0.012, 0.01], [-0.022, 0.0], [-0.03, -0.012]]) {
      const a = face(0.07, du, s * 0.03);
      parts.push(rod(solid, 0.0018, 0.0008, a.toArray(), a.clone().add(new THREE.Vector3(-0.01 + dn, 0.015 + dn, s * 0.065)).toArray(), 0xf2f2f2, 3));
    }
    // 前足：肩から胸の上へ曲げてそろえる。手は指の分かれない丸いミトン
    const arm = spine([[0.2, 0.03, s * 0.09], [0.205, 0.082, s * 0.1], [0.17, 0.112, s * 0.07], [0.135, 0.118, s * 0.032]], [0.034, 0.03, 0.026, 0.022], 7);
    parts.push(body(arm, (j) => (j < 2 ? mix(pale, brown, 0.6) : brown), 6));
    parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.03, 0.018, 0.024), dark, at(0.118, 0.118, s * 0.026, 0, s * 0.3, 0)));
    // 後ろ足：太い腿と脛、その先に大きな水かきのひれ。足の裏を上へ向けて水面から立てる。外側の指がいちばん長い
    const leg = spine([[-0.225, -0.01, s * 0.065], [-0.275, 0.02, s * 0.095], [-0.315, 0.055, s * 0.105]], [0.05, 0.04, 0.03], 5);
    parts.push(body(leg, () => brown, 6));
    const A = new THREE.Vector3(-0.315, 0.055, s * 0.105);
    const dir = new THREE.Vector3(-0.72, 0.62, s * 0.2).normalize();
    const fan = [0, 0.3, 0.62, 0.85, 1].map((f) => A.clone().addScaledVector(dir, 0.155 * f).add(new THREE.Vector3(0, 0, s * 0.02 * f * f)).toArray());
    parts.push(blade(fan, [0.024, 0.036, 0.05, 0.05, 0.022], [0.012, 0.01, 0.008, 0.006, 0.004], [0.15, 0.1, s], (j, side) => ((side === 0) === (s < 0) ? mix(brown, 0xb89a80, 0.5) : dark)));
    // 指の筋（足の裏側）
    for (const off of [-0.022, 0, 0.022]) parts.push(rod(solid, 0.003, 0.002, A.clone().addScaledVector(dir, 0.05).add(new THREE.Vector3(0.006, 0.008, s * off * 0.5)).toArray(), A.clone().addScaledVector(dir, 0.145).add(new THREE.Vector3(0.006, 0.008, s * (0.02 + off * 1.6))).toArray(), dark, 3));
  }
  // 尾：上下に平たく、幅がほぼ変わらず先が丸い。水面のすぐ下にまっすぐ伸ばす
  parts.push(blade([[-0.26, -0.03, 0], [-0.33, -0.032, 0], [-0.42, -0.03, 0], [-0.48, -0.028, 0], [-0.5, -0.027, 0]], [0.05, 0.047, 0.042, 0.034, 0.014], [0.032, 0.026, 0.02, 0.014, 0.008], [0, 0, 1], (j) => (j % 2 ? dark : mix(brown, 0x1a1210, 0.25))));
  wound(parts).forEach((g) => { g.userData.photo = true; }); // 毛の色は写真から決めたので、陰影で色相を動かさない
  return parts;
}

export const otterKind = (c, helpers) => (c.kind === 'otter' ? otter(c, helpers) : null);
