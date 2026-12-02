import * as THREE from 'three';
import { at, rod, mix, lump, spine, onSpine, body, basis, blade, wound } from './creatureKit.js';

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
 *   首は頭とほぼ同じ太さのまま胸から立ち上がるので、胴と頭のあいだにくびれは無い。
 * 色：体は焦げ茶で、白っぽい差し毛がまじる。頭・のど・胸は淡く、年をとるほど白くなる（メイン画像は白い頭の成獣）
 */
const N = 12;

function otter(c, { solid }) {
  const { body: brown, belly: pale } = c.colors;
  const cream = mix(pale, 0xf2f2f2, 0.55);
  const dark = mix(brown, 0x1a1210, 0.45);
  const parts = [];
  /**
   * 胴・首・頭は、背骨に沿った一続きの形にする（頭を首の先に載せた球にしない）。
   * 首は短く太く、頭の幅とほとんど変わらない。胸から首が上へ曲がり、そのまま後頭部 → 頭 → 吻へ続く。
   * 頭を起こしてあごを引くので、鼻先は上（やや足の方）を向き、頭のてっぺんが前（+X）を向く。
   * [x, y]：背骨の通る点、[腹〜背の半径, 左右の半径]
   */
  const PATH = [[-0.265, -0.012], [-0.18, -0.015], [-0.06, -0.013], [0.06, -0.01], [0.16, -0.004], [0.24, 0.012], [0.3, 0.04], [0.338, 0.082], [0.352, 0.128], [0.346, 0.166], [0.334, 0.19], [0.327, 0.2]];
  const RAD = [[0.045, 0.06], [0.08, 0.103], [0.088, 0.11], [0.09, 0.11], [0.087, 0.105], [0.08, 0.096], [0.072, 0.086], [0.07, 0.08], [0.068, 0.08], [0.052, 0.066], [0.032, 0.046], [0.012, 0.02]];
  const sp = spine(PATH.map(([x, y]) => [x, y, 0]), RAD, 30);
  // 輪の i=0 が腹（上）の側、N/2 が背の側。t は腰 0 → 鼻先 1
  parts.push(body(sp, (j, i, t) => {
    const k = Math.min(i, N - i); // 0 腹 … 6 背
    if (t > 0.9) return mix(cream, 0xffffff, 0.4); // 吻（頬のふくらみ）
    if (t > 0.6) return cream; // 首と頭
    if (t > 0.48) return k <= 3 ? mix(cream, pale, 0.5) : mix(pale, brown, 0.6); // 胸は淡い
    const grizzle = (j * 7 + i * 5) % 6 === 0; // 白っぽい差し毛
    return k >= 5 ? dark : grizzle ? mix(brown, pale, 0.45) : (j + i) % 2 ? brown : mix(brown, 0x2a1c14, 0.2);
  }, N));
  // 顔の部品は頭の面の上に置く：at(背骨の位置 k, まわりの角度, 浮かせる量)。角度 π が頭のてっぺん（鼻すじ）の側
  const on = (k, phi, lift = 0) => onSpine(sp, k, phi, lift);
  const K = sp.length - 1;
  // 鼻（大きな黒いひし形）：吻の先の、鼻すじの側
  const nz = on(K - 1, Math.PI, 0.002);
  parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.02, 0.012, 0.028), 0x18120f, basis(nz.p.toArray(), nz.n.toArray(), sp[K].p.clone().sub(sp[K - 2].p).toArray())));
  for (const s of [-1, 1]) {
    // 目：吻の付け根の上、鼻すじの両側。耳：頭の脇の低い所で、目より後ろ
    const e = on(K - 6, Math.PI - s * 0.62, 0.001);
    parts.push(lump(solid, 0.0095, 0x0c1014, new THREE.Matrix4().setPosition(e.p)));
    const ear = on(K - 9, Math.PI - s * 1.35, 0.002);
    parts.push(solid(new THREE.SphereGeometry(1, 5, 4).scale(0.012, 0.007, 0.012), mix(pale, brown, 0.45), basis(ear.p.toArray(), ear.n.toArray())));
    // ひげ：頬のふくらみから外へ
    for (const [dk, a, len] of [[2, 1.55, 0.07], [2, 1.9, 0.065], [3, 1.3, 0.06]]) {
      const w = on(K - dk, s * a, 0);
      parts.push(rod(solid, 0.0018, 0.0008, w.p.toArray(), w.p.clone().addScaledVector(w.n, len).add(new THREE.Vector3(0, 0.012, 0)).toArray(), 0xf2f2f2, 3));
    }
    // 前足：肩から胸の上へ曲げてそろえる。手は指の分かれない丸いミトン
    const arm = spine([[0.19, 0.02, s * 0.085], [0.2, 0.075, s * 0.098], [0.17, 0.108, s * 0.07], [0.135, 0.114, s * 0.032]], [0.036, 0.03, 0.026, 0.022], 7);
    parts.push(body(arm, (j) => (j < 2 ? mix(pale, brown, 0.6) : brown), 6));
    parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.03, 0.018, 0.024), dark, at(0.118, 0.114, s * 0.026, 0, s * 0.3, 0)));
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
