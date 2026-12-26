import { mix } from '../creatureKit.js';
import { dot, eyeRings } from '../creatureCephKit.js';
import { rings } from '../creatureCephArm.js';
import { V, D, Faces, normalOf, photo, sack, smoothPath } from './kit77.js';
import { hash3 } from './kit79.js';
import { tube, webOf } from './tube94.js';

/**
 * ガラスダコ（参照なし型）。外套の先から腕の先までを1とし、外套が +X・やや上、腕を −X へ流して漂う姿。原点は全体の中ほど。
 * 皮膚・腕・膜は透ける面（userData.clear）。透けないのは、筒形の目・視神経・細長い消化腺・1列の吸盤・まばらな色素胞だけ。
 * 値と出典は docs/model/batches/94.md
 */
const clear = (g, opacity) => { Object.assign(g.userData, { clear: true, opacity }); return g; };
const TILT = 0.34; // 体軸の傾き（外套が上）
const turn = (p) => V(p.x * Math.cos(TILT) - p.y * Math.sin(TILT), p.x * Math.sin(TILT) + p.y * Math.cos(TILT), p.z);

export function glassoctopus(c) {
  const { body, belly, fin } = c.colors;
  const glass = mix(body, 0xcfe4ee, 0.4);
  const bright = mix(belly, 0xffffff, 0.5);
  const gut = mix(fin, 0xc8742c, 0.7);
  const skin = new Faces(); // 透ける皮
  const f = new Faces(); // 中の透けないもの
  const tone = (p) => mix(glass, bright, 0.8 * hash3(p.x * 9, p.y * 9, p.z * 9));

  // ---- 外套と頭：ひと続きの袋。頭は少しくびれる。[体軸, 高さ, 半幅, 半高] ----
  const S = sack([[0.47, 0.0, 0.012, 0.012], [0.435, 0.0, 0.06, 0.056], [0.36, 0.0, 0.092, 0.086], [0.28, 0.0, 0.098, 0.09], [0.21, 0.002, 0.082, 0.074], [0.165, 0.006, 0.07, 0.06], [0.12, 0.008, 0.074, 0.062], [0.075, 0.004, 0.062, 0.056], [0.045, 0.0, 0.05, 0.05]]);
  rings(skin, S.rings([0, 0.07, 0.15, 0.25, 0.36, 0.47, 0.57, 0.66, 0.75, 0.85, 0.93, 1], 16).map((r) => r.map(turn)), tone, { end: false });
  // 漏斗
  rings(skin, [[0.215, -0.052, 0.032], [0.165, -0.06, 0.026], [0.115, -0.066, 0.018], [0.085, -0.07, 0.015]].map(([x, y, r]) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return turn(V(x, y + Math.cos(a) * r * 0.7, Math.sin(a) * r)); })), () => bright, { end: false });

  // ---- 腕8本：上の3対は外套長の約2.5倍、第4対はやや短い。[向き（上が 0°）, 長さ, 開き, 先の曲がり] ----
  const ARMS = [[22, 0.6, 0.2, 0.13], [66, 0.62, 0.3, -0.12], [112, 0.61, 0.3, 0.12], [157, 0.5, 0.2, -0.1]];
  const list = [1, -1].flatMap((s) => ARMS.map(([deg, L, open, curl], q) => ({ a: s * deg * D, L, open, curl: curl * (s > 0 ? 1 : 0.7), q })));
  const order = list.sort((p, q) => p.a - q.a);
  const paths = order.map(({ a, L, open, curl, q }) => {
    const pts = [[0.07, 0.03], [0.01, 0.052], [-0.06, 0.052 + open * 0.26], [-0.06 - (L - 0.13) * 0.36, 0.052 + open * 0.66], [-0.06 - (L - 0.13) * 0.68, 0.05 + open * 0.94], [0.07 - L, 0.05 + open * 1.02]].map(([x, r], k) => {
      const w = a + (curl * k * k) / 14 + 0.12 * Math.sin(k * 1.7 + q);
      return turn(V(x, Math.cos(w) * r, Math.sin(w) * r)).toArray();
    });
    return smoothPath(pts, 90);
  });
  const R = (t) => 0.0185 * (1 - 0.86 * t ** 1.1);
  const axis = (t) => turn(V(0.07 - 0.55 * t, 0, 0));
  paths.forEach((at, i) => {
    const T = Array.from({ length: 11 }, (_, k) => k / 10);
    tube(skin, T.map((t) => at(t).toArray()), R, (t, k, j) => mix(glass, bright, 0.3 + 0.5 * hash3(i, j, k)), { n: 6, steps: 13 });
    // 腕の芯（神経）は、ごく細い白い筋として見える
    tube(f, T.filter((_, k) => k % 2 === 0).map((t) => at(Math.min(0.97, t)).toArray()), (t) => 0.0024 * (1 - 0.7 * t), () => mix(bright, glass, 0.35), { n: 3, steps: 9 });
    // 吸盤：離れて並ぶ1列。内側（体軸の側）に置く
    for (let k = 0; k < 13; k++) {
      const t = 0.12 + 0.84 * (k / 12) ** 0.92;
      const p = at(t);
      const d = at(Math.min(1, t + 0.01)).sub(at(t - 0.01)).normalize();
      const n = axis(t).sub(p);
      n.addScaledVector(d, -n.dot(d)).normalize();
      const r = 0.0062 * (1 - 0.55 * t);
      dot(f, p.addScaledVector(n, R(t) * 0.95), n, r, mix(bright, 0xf4e6d0, 0.5), { k: 6, h: r * 0.9 });
    }
  });
  for (let i = 0; i < 8; i++) webOf(skin, paths[i], paths[(i + 1) % 8], { depth: 0.46, hex: (p, j) => mix(glass, bright, j === 3 ? 0.9 : 0.3 + 0.3 * hash3(p.x * 9, p.y * 9, p.z * 9)) });

  // ---- 目：横から見ると長方形の筒。頭の両脇で上を向く ----
  const parts = [];
  for (const s of [-1, 1]) {
    const o = V(0.12, -0.012, s * 0.046);
    const up = V(-0.12, 1, s * 0.2).normalize();
    const e1 = V(1, 0.12, 0).addScaledVector(up, -V(1, 0.12, 0).dot(up)).normalize();
    const e2 = up.clone().cross(e1);
    const ring = (h, r) => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return turn(o.clone().addScaledVector(up, h).addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r * 0.9)); });
    const HEX = [0x3a2c24, 0x9c8a62, 0xc8b88a, 0x9c8a62];
    rings(f, [ring(-0.026, 0.0135), ring(-0.021, 0.0185), ring(-0.004, 0.0185), ring(0.016, 0.0178), ring(0.03, 0.0172)], (p, j, i) => mix(HEX[Math.min(3, j)], 0xe8dcb4, 0.3 * (i % 2)));
    const lens = o.clone().addScaledVector(up, 0.029);
    const n = turn(up).normalize();
    parts.push(eyeRings(turn(lens), n, [[0.0172, 0, 0x2a2420], [0.0135, 0.004, 0x14181c], [0.0085, 0.0095, 0x223038]], { k: 10, glint: 0.0036 }));
    // 視神経と、頭の中央の脳
    tube(f, [o.clone().addScaledVector(up, -0.02), V(0.135, -0.016, s * 0.022), V(0.146, 0.002, 0)].map((p) => turn(p).toArray()), (t) => 0.0062 - 0.001 * t, () => mix(0xf2e2c4, gut, 0.12), { n: 5, steps: 5 });
  }
  const blob = (o, r, hex, n = 8, m = 6) => rings(f, Array.from({ length: m }, (_, j) => { const a = (0.08 + (0.84 * j) / (m - 1)) * Math.PI; return Array.from({ length: n }, (__, i) => { const b = (i / n) * Math.PI * 2; return turn(V(o[0] - Math.cos(a) * r[0], o[1] + Math.sin(a) * Math.cos(b) * r[1], o[2] + Math.sin(a) * Math.sin(b) * r[2])); }); }), hex);
  blob([0.15, 0.004, 0], [0.02, 0.013, 0.02], () => 0xf0dcba);
  // ---- 消化腺：外套の中の細長い紡錘形。先に胃と腸の細い筋 ----
  blob([0.292, 0.012, 0], [0.1, 0.019, 0.021], (p, j, i) => mix(gut, i % 2 ? 0xf0b070 : 0x8a4420, 0.3 + 0.15 * hash3(j, i, 1)), 8, 9);
  tube(f, [[0.2, 0.01, 0], [0.175, 0.006, 0], [0.155, 0.002, 0], [0.09, -0.002, 0], [0.05, 0, 0]].map((p) => turn(V(...p)).toArray()), () => 0.0036, () => mix(gut, bright, 0.45), { n: 4, steps: 7 }); // 食道
  tube(f, [[0.38, 0.008, 0], [0.4, -0.012, 0.008], [0.36, -0.03, 0.004], [0.28, -0.032, 0], [0.215, -0.036, 0]].map((p) => turn(V(...p)).toArray()), (t) => 0.0068 - 0.003 * t, () => mix(gut, 0x7a3a20, 0.4), { n: 5, steps: 9 }); // 腸
  { const g = turn(V(0.055, 0, 0)); dot(f, g, turn(V(-1, 0, 0)), 0.012, 0x4a3426, { k: 6, h: 0.012 }); } // 口（くちばし）
  // ---- まばらな色素胞：黄・緑・赤みの小さな点 ----
  for (let i = 0; i < 54; i++) {
    const [u, deg] = [0.1 + 0.78 * hash3(i, 1, 2), 360 * hash3(i, 2, 2)];
    const n = turn(normalOf(S.at, u, deg));
    dot(f, turn(S.at(u, deg, 0.0012)), n, 0.0026 + 0.0014 * hash3(i, 3, 2), [0xd89a3a, 0xb04a2c, 0x9aa050][i % 3], { k: 4 });
  }
  return photo([f.build(true), ...parts, clear(skin.build(true), 0.27)]).map((g) => g.translate(0.02, 0.1, 0)); // 原点を全体の中ほどへ
}
