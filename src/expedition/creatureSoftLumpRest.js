import * as THREE from 'three';
import { setPose } from './creaturePose.js';

/**
 * サクラダンゴウオの着底の姿勢（ユーザーの指摘から）。泳ぐときのまっすぐな形からのずれを頂点に持たせる。
 * 腹の形は変えない。腹のふくらみが終わる所（X0）から尾を体の右（+Z）へ曲げ、尾びれまで腹の側面に沿わせる。
 * aPoseA が途中（半分だけ曲げた形）、aPoseB が着底の形。uPose.x（0 泳ぐ → 1 着底）で、この2つを通る曲線に沿って動く（creatureBuilder.js）
 */
const X0 = -0.045; // 曲がり始め（腹のふくらみの終わり）
const STEP = 0.005;
const FLOOR = -0.242;
// 上から見た尾の中心線 [x, z]。腹の側面の輪郭から 0.03 ほど離し、尾びれの所は胸びれの外側を通す
const PATH = [[X0, 0], [-0.07, 0.001], [-0.096, 0.012], [-0.108, 0.04], [-0.096, 0.075], [-0.066, 0.118], [-0.03, 0.163], [0.014, 0.21], [0.075, 0.249], [0.145, 0.276], [0.215, 0.291]];
/** 中心線の向き（後ろ向きから右へ何ラジアン回ったか）を、X0 からの道のりごとに */
const TURN = (() => {
  const c = new THREE.CatmullRomCurve3(PATH.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const n = Math.round(c.getLength() / STEP);
  c.arcLengthDivisions = 600;
  c.updateArcLengths();
  const a = Array.from({ length: n }, (_, i) => { const t = c.getTangentAt((i + 0.5) / n); return Math.atan2(t.z, -t.x); }).map((v) => (v < -0.5 ? v + Math.PI * 2 : v));
  // 急な折れ目にならないよう、前後とならす
  for (let k = 0; k < 3; k++) for (let i = n - 2, b = [...a]; i > 0; i--) a[i] = (b[i - 1] + b[i] * 2 + b[i + 1]) / 4;
  a[0] = 0;
  return a;
})();
/** 曲げる割合 amount のときの中心線：{ x, z, a 向き, k 曲がりの強さ } */
function spineOf(amount) {
  const out = [];
  let [x, z] = [X0, 0];
  for (let i = 0; i < 0.75 / STEP; i++) {
    const a = amount * (TURN[i] ?? TURN.at(-1));
    out.push({ x, z, a, k: (amount * (TURN[i + 1] ?? TURN.at(-1)) - a) / STEP });
    x -= Math.cos(a) * STEP;
    z += Math.sin(a) * STEP;
  }
  return out;
}

function curlOf(amount) {
  const C = spineOf(amount);
  return (p) => {
    const t = X0 - p.x;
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

/**
 * 部品1つぶんの、着底の姿勢の動かし方 (p) => p を書き換える。w は曲げる割合（0.5 途中、1 着底）。
 * meta：{ role 役割（body 体・skin 体の面に沿う部品・rigid 小さな突起・eye 目・sucker 吸盤・fin ひれ）, fin ひれの種類, base 付け根の点, center 目の中心 }
 */
export function poseOf({ role, fin, base }, w) {
  const curl = curlOf(w);
  if (role !== 'fin' || !base?.length) return curl;
  const B = base.map((b) => new THREE.Vector3(...b));
  const mid = B.reduce((m, b) => m.add(b), new THREE.Vector3()).divideScalar(B.length);
  return (p) => {
    if (fin === 3) p.y = mid.y + (p.y - mid.y) * (1 - 0.15 * w); // 尾びれは少しすぼめる
    else if (fin < 3 && mid.x < X0) p.lerp(B.reduce((m, b) => (b.distanceToSquared(p) < m.distanceToSquared(p) ? b : m), B[0]), 0.25 * w); // 尾の背びれ・尻びれは寝かせる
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
