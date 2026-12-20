import * as THREE from 'three';
import { setPose } from './creaturePose.js';
import { smooth } from './creatureKit.js';

/**
 * サクラダンゴウオの着底の姿勢（写真と、ユーザーの指摘から）。泳ぐときのまっすぐな形からのずれを頂点に持たせる。
 * 胴の後ろから尾を体の右（+Z）へ丸め込み、腹はつぶれて横へふくらみ、吸盤は縮んで底に付く。ひれはたたむ。
 * aPoseA が途中（半分だけ曲げた形）、aPoseB が着底の形。uPose.x（0 泳ぐ → 1 着底）で、この2つを通る曲線に沿って動く（creatureBuilder.js）
 */
const S0 = 0.33; // 曲がり始め（口の先からの距離）
const STEP = 0.005;
/** 背骨：S0 から後ろへ STEP ごとの { x, z, a 向きの角度, k 曲がりの強さ } */
function spineOf(amount) {
  const out = [];
  let [x, z, a] = [0.5 - S0, 0, 0];
  for (let t = 0; t < 0.75; t += STEP) {
    const k = amount * (t < 0.46 ? 7.8 * smooth(0, 0.16, t) : 0.8);
    out.push({ x, z, a, k });
    a += k * STEP;
    x -= Math.cos(a) * STEP;
    z += Math.sin(a) * STEP;
  }
  return out;
}

function curlOf(amount) {
  const C = spineOf(amount);
  return (p) => {
    const t = 0.5 - S0 - p.x;
    if (t <= 0) return;
    const i = Math.min(C.length - 2, Math.floor(t / STEP));
    const f = t / STEP - i;
    const g = (n) => C[i][n] + (C[i + 1][n] - C[i][n]) * f;
    const [a, k] = [g('a'), g('k')];
    const R = k > 0.01 ? 0.92 / k : 1e3;
    const z = p.z > 0 ? R * (1 - Math.exp(-p.z / R)) : p.z; // 曲がりの内側の皮は寄って縮む
    p.x = g('x') + Math.sin(a) * z;
    p.z = g('z') + Math.cos(a) * z;
  };
}

/** 力を抜いて底に座る：頭が下がり、腹は底（FLOOR）まで垂れて横へふくらむ */
const FLOOR = -0.242;
const sag = (w) => (p) => {
  const s = 0.5 - p.x;
  p.y -= 0.01 * w * smooth(0.32, 0.02, s);
  const m = w * smooth(0.02, 0.2, s) * smooth(0.72, 0.54, s);
  const low = smooth(0.1, -0.12, p.y);
  p.z *= 1 + 0.17 * m * low * smooth(0.1, 0.3, s);
  p.y = Math.max(Math.min(p.y, FLOOR), p.y - 0.05 * m * low);
};

/**
 * 部品1つぶんの、着底の姿勢の動かし方 (p) => p を書き換える。w は丸め込みの割合（0.5 途中、1 着底）。
 * meta：{ role 役割（body 体・skin 体の面に沿う部品・rigid 小さな突起・eye 目・sucker 吸盤・fin ひれ）, fin ひれの種類, base 付け根の点, center 目の中心 }
 */
export function poseOf({ role, fin, base, center }, w) {
  const [curl, belly] = [curlOf(w), sag(w)];
  if (role === 'eye') { // 形を変えずに、置かれた所と一緒に動く
    const c = new THREE.Vector3(...center);
    const d = c.clone();
    belly(d);
    curl(d);
    d.sub(c);
    return (p) => p.add(d);
  }
  if (role === 'sucker') return (p) => {
    p.y += (-0.228 + (p.y + 0.2) * 0.25 - p.y) * w;
    curl(p);
  };
  const B = role === 'fin' && base?.length ? base.map((b) => new THREE.Vector3(...b)) : null;
  const mid = B?.reduce((m, b) => m.add(b), new THREE.Vector3()).divideScalar(B.length);
  return (p) => {
    if (B && fin === 3) p.y = mid.y + (p.y - mid.y) * (1 - 0.35 * w); // 尾びれはすぼめる
    else if (B && fin < 3) p.lerp(B.reduce((m, b) => (b.distanceToSquared(p) < m.distanceToSquared(p) ? b : m), B[0]), 0.45 * w); // 背びれ・尻びれは寝かせる
    belly(p);
    if (fin === 5 && p.y < FLOOR) { // 腹びれ：底より下へ出る分は、外側へ広げて底に沿わせる
      p.z += Math.sign(p.z) * (FLOOR - p.y) * 0.8 * w;
      p.y += (FLOOR + 0.002 - p.y) * w;
    }
    curl(p);
  };
}

/** 部品（userData.meta を持つ）に、途中の形と着底の形を記録する */
export function restPose(parts) {
  for (const [name, w] of [['aPoseA', 0.5], ['aPoseB', 1]]) for (const g of parts) setPose(g, name, poseOf(g.userData.meta, w));
}
