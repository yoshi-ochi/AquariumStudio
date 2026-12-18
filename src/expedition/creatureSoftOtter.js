import * as THREE from 'three';
import { rod, mix, lump, spine, body, basis, blade, wound } from './creatureKit.js';
import { skin, skinLoft } from './creatureSkin.js';
import { setPose, turnXY } from './creaturePose.js';

/**
 * ラッコ（c.kind = 'otter'）。全長（鼻先〜尾の先）を1、+X が頭、y=0 が水面。仰向けで浮く（+Y が腹）。
 *
 * 尾の先から鼻先まで、一枚の皮で作る（creatureSkin）。体の芯の線と、芯から背・腹までの厚みを並べ、
 * 胸から首・頭へは芯の線を起こしていく。首と頭のあいだに継ぎ目もくびれも無い。
 *
 * 体のつくり：
 *   胴は長い円筒形で、皮膚がゆるく毛が密なので輪郭は丸い。首は短くずんぐりして、頭とほぼ同じ太さ。
 *   頭骨は短く幅広い（幅は長さの8割ほど）。頭頂は平たく、吻はごく短く、ひげの生える頬のふくらみが大きい。
 *   鼻は大きな黒いひし形で、吻の先の上寄りにある。目は小さく、鼻のすぐ後ろで左右に離れる。耳は小さく、頭の脇の低い所。
 *   前足は短く、腕の上半分は胴の皮の中にある。外に出るのは前腕と、指の分かれないミトンのような手。浮かぶときは胸の上にのせる。
 *   後ろ足は胴のいちばん後ろ、尾の付け根の両脇から後ろへ出る。腿は胴の皮の中にあり、外に出るのは脛と大きな水かきのひれ。
 *   ひれは外側の指がいちばん長い。浮かぶときは尾の両脇で水面に広げ、先を少し持ち上げる。
 *   尾は全長の4分の1ほどで、上下に平たく、幅がほぼ変わらず先が丸い。
 * 浮かぶ姿勢：背を下に水面に横たわり、頭を水から起こす。後頭部が進む側の端になり、顔は上（空）を向いて、鼻先が少し足の方へ傾く。
 * 色：体は焦げ茶で、白っぽい差し毛がまじる。頭・のど・胸は淡く、年をとるほど白くなる（メイン画像は白い頭の成獣）
 */
// 体の芯：[x, y, 芯から背（水の側・頭では頭頂）まで, 芯から腹（頭ではあご）まで, 半幅, いちばん広い所, 角の丸み]
const CORE = [
  [-0.5, -0.03, 0.004, 0.004, 0.012], [-0.47, -0.03, 0.012, 0.012, 0.03], [-0.38, -0.03, 0.018, 0.018, 0.036], [-0.3, -0.03, 0.028, 0.03, 0.045], // 尾
  [-0.25, -0.024, 0.054, 0.054, 0.07], [-0.17, -0.018, 0.077, 0.078, 0.088], [-0.05, -0.012, 0.088, 0.087, 0.092], [0.07, -0.01, 0.09, 0.09, 0.09], [0.16, -0.008, 0.087, 0.088, 0.085], // 腰〜胸
  [0.23, -0.002, 0.08, 0.08, 0.078], [0.285, 0.014, 0.073, 0.068, 0.07], [0.325, 0.044, 0.068, 0.06, 0.068], // 肩〜首（太いまま起き上がる）
  [0.346, 0.078, 0.068, 0.056, 0.074, 0.5, 0.9], [0.348, 0.108, 0.066, 0.056, 0.078, 0.5, 0.86], // 後頭部〜頬（幅がいちばん広い。頭は球に近い）
  [0.342, 0.134, 0.058, 0.054, 0.072, 0.5, 0.84], [0.335, 0.154, 0.046, 0.05, 0.058, 0.5, 0.8], // 目〜吻（ごく短く太い）
  [0.33, 0.168, 0.034, 0.044, 0.046, 0.5, 0.8], [0.328, 0.176, 0.016, 0.024, 0.026, 0.5, 0.9], [0.3275, 0.179, 0.003, 0.004, 0.005], // 吻の前の面（丸く閉じる）〜鼻先
];
/** 芯の線に直角な断面へ直す。背は進む向きの右（頭へ進むとき下＝水の側） */
const SECTIONS = CORE.map(([x, y, rb, rf, ...rest], k) => {
  const a = CORE[Math.max(0, k - 1)];
  const b = CORE[Math.min(CORE.length - 1, k + 1)];
  const d = new THREE.Vector2(b[0] - a[0], b[1] - a[1]).normalize();
  return [x + d.y * rb, y - d.x * rb, x - d.y * rf, y + d.x * rf, ...rest];
});

function otter(c, { solid }) {
  const { body: brown, belly: pale } = c.colors;
  const cream = mix(pale, 0xf2f2f2, 0.55);
  const dark = mix(brown, 0x1a1210, 0.45);
  const sk = skin(SECTIONS, { sub: 2 });
  const parts = [skinLoft(sk, (u, k, j, i) => {
    if (u > 14.8) return mix(cream, 0xffffff, 0.4); // 吻（頬のふくらみ）
    if (u > 10) return cream; // 首と頭
    if (u > 8.5) return k >= 4 ? mix(cream, pale, 0.5) : mix(pale, brown, 0.6); // 胸は淡い
    if (u < 3.6) return k <= 3 ? dark : mix(brown, 0x1a1210, 0.25); // 尾
    const grizzle = (j * 7 + i * 5) % 6 === 0; // 白っぽい差し毛
    return k <= 1 ? dark : grizzle ? mix(brown, pale, 0.45) : (j + i) % 2 ? brown : mix(brown, 0x2a1c14, 0.2);
  })];
  const D = Math.PI / 180;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // 鼻（大きな黒いひし形）：吻の先の、鼻すじ（頭頂）の側
  const nz = sk.at(16.75, 0, 0.001);
  parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.02, 0.01, 0.026), 0x18120f, basis(nz.p.toArray(), nz.n.toArray(), [0, 1, 0])));
  for (const s of [-1, 1]) {
    // 目：鼻のすぐ後ろで左右に離れる。耳：頭の脇の低い所で、目より後ろ
    const e = sk.at(14.15, s * 46 * D, 0);
    parts.push(lump(solid, 0.0095, 0x0c1014, new THREE.Matrix4().setPosition(e.p)));
    const ear = sk.at(12.8, s * 82 * D, 0.002);
    parts.push(solid(new THREE.SphereGeometry(1, 5, 4).scale(0.012, 0.007, 0.012), mix(pale, brown, 0.45), basis(ear.p.toArray(), ear.n.toArray())));
    // ひげ：頬のふくらみから外へ
    for (const [u, a, len] of [[15.7, 78, 0.06], [15.7, 104, 0.055], [16.2, 90, 0.05]]) {
      const w = sk.at(u, s * a * D, 0);
      parts.push(rod(solid, 0.0018, 0.0008, w.p.toArray(), w.p.clone().addScaledVector(w.n, len).add(V(-0.01, 0.006, 0)).toArray(), 0xf2f2f2, 3));
    }
    // 前足：胸の脇の腹寄りから前腕だけが出て、胸の上へ曲がる。付け根は皮の中に埋める。手は指の分かれない丸いミトン
    const sh = sk.at(9.1, s * 128 * D, -0.03).p;
    const el = sk.at(9.3, s * 138 * D, 0.012).p;
    const wr = sk.at(8.7, s * 160 * D, 0.02).p;
    const arm = spine([sh.toArray(), el.toArray(), wr.toArray()], [0.036, 0.029, 0.022], 6);
    parts.push(body(arm, (j) => (j < 2 ? mix(pale, brown, 0.6) : brown), 6));
    const hand = sk.at(8.45, s * 166 * D, 0.016);
    parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.026, 0.015, 0.02), dark, basis(hand.p.toArray(), hand.n.toArray(), [1, 0, s * 0.5])));
    // 後ろ足：尾の付け根の両脇から後ろへ。脛は胴の皮の中から出て、その先が大きな水かきのひれ。水面に広げ、先を少し上げる
    const hip = sk.at(4.6, s * 96 * D, -0.035).p;
    const knee = sk.at(3.9, s * 96 * D, 0.006).p.add(V(0, 0.004, s * 0.012));
    const ank = V(-0.335, -0.004, s * 0.086);
    const leg = spine([hip.toArray(), knee.toArray(), ank.toArray()], [0.05, 0.04, 0.024], 6);
    parts.push(body(leg, () => brown, 6));
    const dir = V(-0.88, 0.2, s * 0.43).normalize();
    const fan = [0, 0.25, 0.55, 0.82, 1].map((f) => ank.clone().addScaledVector(dir, 0.165 * f).add(V(0, 0.012 * f * f, s * 0.018 * f * f)).toArray());
    const wdir = V(0, 1, 0).cross(dir).normalize().add(V(0, s * -0.18, 0)).normalize(); // ひれの面はほぼ水平で、外のふちが少し下がる
    const sole = mix(brown, 0xb89a80, 0.5);
    parts.push(blade(fan, [0.02, 0.034, 0.05, 0.052, 0.024], [0.014, 0.011, 0.008, 0.006, 0.004], wdir.toArray(), (j, side) => (side === 0 ? sole : dark)));
  }
  // 潜るとき：空を向いていた頭を前へ伸ばし、鼻先を進む向き（+X）へ向ける（creaturePose.js）
  const ahead = (p) => {
    const t = Math.min(1, Math.max(0, ((p.x - 0.27) * 0.6 + (p.y - 0.0) * 0.8) / 0.11));
    if (p.x > 0.2) turnXY(p, 0.29, 0.005, -78 * D * t * t * (3 - 2 * t));
  };
  wound(parts).forEach((g) => setPose(g, 'aPoseA', ahead));
  parts.forEach((g) => { g.userData.photo = true; }); // 毛の色は写真から決めたので、陰影で色相を動かさない
  return parts;
}

export const otterKind = (c, helpers) => (c.kind === 'otter' ? otter(c, helpers) : null);
