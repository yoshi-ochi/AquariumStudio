import { mix, smooth } from './creatureKit.js';
import { curve, hash3 } from './creatureHerpKit.js';
import { eyeRings } from './creatureCephKit.js';
import { V, D, Faces, arm, rings } from './creatureCephArm.js';
import { FIN, tagFin } from './finTag.js';

/**
 * スルメイカ（第47弾。参照なし型）。+X が外套の後ろ（ひれの側。イカは後ろ向きにも泳ぐ）、原点は体軸の中ほど。
 * 外套の後ろの端〜腕の先を1とする。外套長 ML = 0.6。出典の表は docs/model/creature.md の第47弾。
 * ひれ：長さは ML の 40〜50%（モデル 43%）、左右を合わせた幅は 60〜85%（72%）、後ろのふちと体軸の角度は 46〜65°（50°）。合わせるとひし形。
 */
const ML = 0.6;
const X0 = 0.5;
const XM = X0 - ML;
const R = curve([[0, 0.003], [0.025, 0.013], [0.07, 0.028], [0.14, 0.045], [0.23, 0.057], [0.34, 0.062], [0.46, 0.063], [0.56, 0.0615], [ML, 0.0605]]); // 後ろの端からの距離 → 半径
const HALF = [0, 11, 30, 54, 80, 108, 142, 180];
const DEG = [...HALF, ...HALF.slice(1, -1).reverse().map((d) => 360 - d)];
const FL = 0.43 * ML;
const FW = 0.36 * ML;
const PEAK = 0.7; // ひれの一番広い所（後ろの端 0 → 前の端 1）
const ARMS = [[24, 0.225, 0.0125], [68, 0.255, 0.0135], [114, 0.25, 0.015], [157, 0.235, 0.0135]]; // 角度・長さ・太さ

export function surume(c) {
  const { body: red, belly, fin: dark } = c.colors;
  const f = new Faces();
  // 色素の粒：背は赤褐色で濃く、脇から腹へ淡くなる。背の中央に暗い帯
  const skin = (p, deg, w = 1) => {
    const h = hash3(p.x * 7, p.y * 11, p.z * 9 + 0.3);
    const a = Math.min(deg, 360 - deg);
    if (a < 11 && w) return mix(dark, red, 0.15 + 0.3 * h);
    const pale = smooth(18, 118, a) * 0.86;
    const col = mix(mix(red, dark, 0.32 * h), belly, pale);
    return h > 0.82 ? mix(col, red, 0.28) : h < 0.18 ? mix(col, belly, 0.35) : col;
  };
  const ring = (x, r, k = 0.95) => DEG.map((d) => V(x, Math.cos(d * D) * r * k, Math.sin(d * D) * r));
  const midDeg = (i) => (DEG[i] + (i + 1 < DEG.length ? DEG[i + 1] : 360)) / 2;

  // ---- 外套：後ろへすぼまる筒。口のふちは、背の中央が前へ少し出る ----
  const mant = [0, 0.02, 0.05, 0.09, 0.135, 0.19, 0.25, 0.31, 0.37, 0.43, 0.49, 0.55, ML].map((d) => ring(X0 - d, R(d)));
  mant.at(-1).forEach((p) => { p.x -= p.y > 0.05 ? 0.014 : p.y < -0.04 ? -0.008 : 0; });
  rings(f, mant, (p, j, i) => skin(p, midDeg(i)), { end: false });
  // ---- 頭：外套の口から出て、目の所で広がる ----
  const HEAD = [[XM + 0.03, 0.054], [XM + 0.004, 0.044], [XM - 0.018, 0.0445], [XM - 0.042, 0.05], [XM - 0.064, 0.0475], [XM - 0.086, 0.037], [XM - 0.1, 0.03]];
  rings(f, HEAD.map(([x, r]) => ring(x, r, 0.9)), (p, j, i) => (j === 0 ? mix(dark, 0x2a100c, 0.4) : skin(p, midDeg(i), 0)));
  // 漏斗：頭の腹側のくぼみから前へ
  rings(f, [[XM + 0.012, -0.04, 0.022], [XM - 0.016, -0.05, 0.018], [XM - 0.042, -0.052, 0.011]].map(([x, y, r]) => Array.from({ length: 8 }, (_, i) => V(x, y + Math.cos((i / 8) * 2 * Math.PI) * r * 0.8, Math.sin((i / 8) * 2 * Math.PI) * r))), (p, j) => mix(belly, red, 0.12 + 0.1 * j));

  // ---- 目：頭の両脇に大きい。丸いひとみ ----
  const parts = [];
  for (const s of [-1, 1]) {
    const n = V(-0.08, 0.06, s).normalize();
    parts.push(eyeRings(V(XM - 0.05, 0.002, s * 0.0455), n, [[0.0245, -0.007, mix(red, belly, 0.45)], [0.0205, 0.004, mix(belly, red, 0.2)], [0.0172, 0.0065, 0xc3ccd0], [0.0132, 0.0078, 0x0c0e14]], { k: 10, glint: 0.0028 }));
  }

  // ---- 腕8本：そろえて前へ伸ばし、先を少し開く。吸盤は口側に2列 ----
  const cups = new Faces();
  const cup = mix(belly, 0xffffff, 0.5);
  const XA = XM - 0.082;
  for (const s of [-1, 1]) {
    ARMS.forEach(([deg, L, r], q) => {
      const ts = [0, 0.14, 0.32, 0.52, 0.72, 0.88, 1];
      const P = ts.map((t) => {
        const rho = 0.021 + 0.03 * Math.sin(t * 2.2) + 0.006 * Math.sin(t * 6 + q * 1.9 + s);
        const a = deg * D + 0.12 * Math.sin(t * 4 + q);
        return V(XA - L * t, Math.cos(a) * rho * 0.9, s * Math.sin(a) * rho);
      });
      arm(f, cups, { P, r: ts.map((t) => r * (1 - 0.92 * t ** 1.15)), oral: P.map((p) => V(0, -p.y, -p.z)), flat: q === 2 ? 1.15 : 1, half: [0, 66, 132],
        skin: (p, side) => mix(skin(p, 40 + deg * 0.6, 0), belly, side * 0.7), cups: { from: 0.12, to: 0.82, n: 6, size: 0.3, hex: cup, k: 4 } });
    });
    // 触腕2本：腕の間から出て、腕より少し先まで。先は広がって吸盤が並ぶ
    const ts = [0, 0.2, 0.42, 0.62, 0.74, 0.86, 0.95, 1];
    const P = ts.map((t) => V(XA - 0.318 * t, -0.012 - 0.03 * Math.sin(t * 2.4), s * (0.018 + 0.05 * t ** 1.4)));
    arm(f, cups, { P, r: [0.0085, 0.0072, 0.0066, 0.0068, 0.0115, 0.012, 0.0072, 0.001], oral: P.map(() => V(0, -0.35, -s)), half: [0, 70, 132], skin: (p, side) => mix(belly, red, side > 0.6 ? 0.05 : 0.2 + 0.3 * hash3(p.x * 9, p.y * 9, p.z)), cups: { from: 0.6, to: 0.94, n: 6, size: 0.36, hex: 0xffffff, k: 4 } });
  }

  // ---- ひれ：外套の後ろの背寄りに付く三角のひれ。左右でひし形になる ----
  const fins = [];
  for (const s of [-1, 1]) {
    const g = new Faces();
    const K = 10;
    const W = [0, 0.4, 0.75, 1];
    const pt = (i, w) => {
      const t = i / K;
      const d = 0.002 + FL * t;
      const reach = FW * (t < PEAK ? (t / PEAK) ** 0.96 : Math.max(0, 1 - ((t - PEAK) / (1 - PEAK)) ** 1.9));
      const base = R(d) * 0.55;
      return V(X0 - d + 0.012 * w * smooth(0.7, 1, t), R(d) * 0.72 * (1 - w) + 0.012 * w, s * (base + Math.max(0, Math.max(reach, base + 0.002) - base) * w));
    };
    for (let i = 0; i < K; i++) for (let j = 0; j < 3; j++) {
      const [a, b, d, e] = [pt(i, W[j]), pt(i + 1, W[j]), pt(i, W[j + 1]), pt(i + 1, W[j + 1])];
      for (const q of (i + j) % 2 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]]) {
        const m = q[0].clone().add(q[1]).add(q[2]).divideScalar(3);
        g.tri(...q, mix(mix(red, dark, 0.35 * hash3(m.x * 9, 1, m.z * 9)), belly, 0.2 + 0.2 * j), V(0, 1, 0));
      }
    }
    const G = g.build(true);
    tagFin(G, FIN.PAIRED, Array.from({ length: K + 1 }, (_, i) => pt(i, 0).toArray()));
    fins.push(G);
  }
  return [f.build(true), cups.build(true), ...parts, ...fins].map((g) => { g.userData.photo = true; return g; });
}
