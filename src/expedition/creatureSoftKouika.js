import { mix, smooth } from './creatureKit.js';
import { curve, hash3 } from './creatureHerpKit.js';
import { eyeRings } from './creatureCephKit.js';
import { V, D, Faces, arm, rings, papilla, blotch } from './creatureCephArm.js';

/**
 * コウイカ（第47弾。参照なし型）。頭と腕が +X、原点は体軸の中ほど。外套の後ろの端〜腕の先を1とする。外套長 ML = 0.6。
 * 出典の表は docs/model/creature.md の第47弾。外套の幅は ML の半分より大きく中央で最大、背の前縁の三角は ML の 1/7、頭の幅は ML の 30%、
 * 第4腕（最長）は ML の 50%、ひれは片側が外套幅の 13% で外套の脇の 90% を縁どり、後ろの端で左右のあいだがあく。触腕はしまってある姿。
 */
const ML = 0.6;
const XB = -0.5;
const TIP = ML / 7;
const HW = curve([[0, 0.012], [0.03, 0.05], [0.08, 0.082], [0.18, 0.124], [0.33, 0.153], [0.5, 0.163], [0.68, 0.158], [0.84, 0.143], [0.95, 0.126], [1, 0.116]]);
const TOP = curve([[0, 0.01], [0.05, 0.034], [0.18, 0.066], [0.4, 0.088], [0.6, 0.09], [0.82, 0.08], [1, 0.066]]);
const BOT = curve([[0, 0.008], [0.05, 0.024], [0.2, 0.046], [0.5, 0.06], [0.8, 0.056], [1, 0.05]]);
const HALF = [0, 14, 29, 45, 60, 73, 84, 92, 108, 142, 180];
const DEG = [...HALF, ...HALF.slice(1, -1).reverse().map((d) => 360 - d)];
/** 外套の面の点。t：後ろの端 0 → 前の端 1 */
const mantle = (t, deg, lift = 0) => {
  const a = deg * D;
  const c = Math.cos(a);
  const span = ML - TIP * (1 - Math.max(0, 1 - Math.min(deg, 360 - deg) / 52) ** 1.3) * smooth(0.55, 1, t); // 前の端：背の中央だけ三角に出る
  return V(XB + span * t, (c > 0 ? c * TOP(t) : -(Math.abs(c) ** 0.75) * BOT(t)) + lift * c, Math.sin(a) * (HW(t) + lift));
};

export function kouika(c) {
  const { body: tan, belly, fin: pale } = c.colors;
  const stripe = c.mark;
  const f = new Faces();
  const h3 = (p) => hash3(p.x * 8, p.y * 9, p.z * 10 + 0.4);

  // ---- 外套：背に虎斑（横の帯）。帯のふちに輪切りを置き、帯ごとに太さと曲がりを変える ----
  const BANDS = 12;
  const us = [0, 0.018];
  for (let k = 0; k < BANDS; k++) { const m = 0.055 + (k + 0.5) * (0.92 / BANDS); const w = (0.92 / BANDS) * (0.13 + 0.17 * hash3(k, 2, 1)); const e = (hash3(k, 5, 2) - 0.5) * 0.016; us.push(m + e - w, m + e + w); }
  us.push(1);
  const R = us.map((t, j) => DEG.map((d) => {
    const a = Math.min(d, 360 - d);
    const wob = j > 1 && j < us.length - 1 ? (0.008 * Math.sin(d * 0.1 + Math.floor(j / 2) * 1.9) + 0.009 * (hash3(d, j, 4) - 0.5)) * (1 - smooth(70, 92, a)) : 0;
    return mantle(t + wob, d);
  }));
  rings(f, R, (p, j, i) => {
    const d0 = (DEG[i] + (i + 1 < DEG.length ? DEG[i + 1] : 360)) / 2;
    const a = Math.min(d0, 360 - d0);
    const h = h3(p);
    if (a > 92) return mix(belly, tan, a < 108 ? 0.16 : 0.04 * h);
    if (a > 84) return mix(0xf4f8f6, belly, 0.3 * h); // ひれの付け根に沿う銀色の線
    const base = mix(mix(tan, stripe, 0.18 + 0.2 * blotch(p, 0.06)), pale, 0.22 * h);
    if (a > 73) return mix(base, stripe, 0.18);
    const band = j >= 2 && j < us.length - 1 && j % 2 === 0;
    if (!band) return base;
    const gap = hash3(Math.floor(j / 2), Math.floor(d0 / 30), 3); // ところどころで帯がうすれる
    return gap < 0.24 ? mix(base, stripe, 0.2 + 0.2 * h) : mix(stripe, tan, 0.1 + 0.25 * h);
  });
  // 後ろの端に、甲のとげがわずかに出る
  papilla(f, V(XB + 0.004, 0, 0), V(-1, 0, 0), 0.0065, 0.024, mix(belly, 0xffffff, 0.4), { k: 5 });
  // 銀色の線の内側に、黄色の細長い突起が断続して並ぶ
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) {
    const t = 0.12 + k * 0.105;
    const d = s > 0 ? 76 : 284;
    const p = mantle(t, d);
    papilla(f, p, V(0, 0.45, s), 0.0105, 0.0045, mix(0xc9a748, tan, 0.4), { k: 4, flat: 0.4, tip: mix(0xdcbc5c, tan, 0.25) });
  }

  // ---- 頭：外套の幅より狭い。目が両脇に張り出す ----
  const X = [0.0, 0.045, 0.09, 0.135, 0.175, 0.205];
  const W = [0.082, 0.084, 0.088, 0.086, 0.07, 0.056];
  const T = [0.05, 0.053, 0.054, 0.05, 0.043, 0.036];
  const HD = [0, 32, 62, 90, 125, 180, 235, 270, 298, 328];
  rings(f, X.map((x, k) => HD.map((d) => V(x, 0.002 + Math.cos(d * D) * T[k] * (Math.cos(d * D) < 0 ? 0.88 : 1), Math.sin(d * D) * W[k]))), (p, j, i) => {
    const up = p.y > 0.012;
    const h = h3(p);
    return up ? mix(mix(tan, stripe, 0.2 + 0.45 * smooth(0.45, 0.7, blotch(p, 0.045))), pale, 0.2 * h) : mix(belly, tan, 0.2 * h);
  });
  rings(f, [[0.02, -0.042, 0.034], [0.062, -0.052, 0.028], [0.1, -0.054, 0.017]].map(([x, y, r]) => Array.from({ length: 8 }, (_, i) => V(x, y + Math.cos((i / 8) * 2 * Math.PI) * r * 0.6, Math.sin((i / 8) * 2 * Math.PI) * r))), (p, j) => mix(belly, tan, 0.1 + 0.08 * j)); // 漏斗

  // ---- 目：W字のひとみ。上のまぶたが少しかぶさる ----
  const parts = [];
  for (const s of [-1, 1]) {
    const E = V(0.112, 0.014, s * 0.078);
    const n = V(0.12, 0.22, s).normalize();
    const r = 0.03;
    parts.push(eyeRings(E, n, [[r * 1.45, -0.013, mix(tan, stripe, 0.35)], [r * 1.12, 0.0085, (i) => (i < 5 ? mix(tan, stripe, 0.55) : mix(tan, belly, 0.45))], [r * 0.84, 0.0125, mix(0xa88d58, stripe, 0.25)], [r * 0.6, 0.0145, mix(0xb99d64, stripe, 0.12)]], { k: 10, stretch: 1.12 }));
    const e1 = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const e2 = n.clone().cross(e1);
    const q = (a, b) => E.clone().addScaledVector(n, 0.0145 + r * 0.14).addScaledVector(e2, a * r).addScaledVector(e1, b * r);
    const w = [[-0.64, 0.16], [-0.34, -0.1], [0, 0.04], [0.34, -0.1], [0.64, 0.16]];
    for (let k = 0; k < 4; k++) {
      const [a, b] = [w[k], w[k + 1]];
      const H = [0.09, 0.19, 0.17, 0.19, 0.09];
      const [A, B, C, E2] = [q(a[0], a[1] + H[k]), q(b[0], b[1] + H[k + 1]), q(a[0], a[1] - H[k]), q(b[0], b[1] - H[k + 1])];
      f.tri(A, B, C, 0x0b0c10, n);
      f.tri(B, E2, C, 0x0b0c10, n);
    }
  }

  // ---- 腕8本：そろえて前へ伸ばす。第4腕（腹側）が一番長く、幅広い。背側に淡い紅色の条 ----
  const cups = new Faces();
  for (const s of [-1, 1]) [[24, 0.275, 0.0215], [70, 0.255, 0.021], [114, 0.265, 0.022], [156, 0.3, 0.026]].forEach(([deg, L, r], q) => {
    const ts = [0, 0.14, 0.32, 0.52, 0.72, 0.88, 1];
    const P = ts.map((t) => {
      const rho = 0.032 + 0.02 * Math.sin(t * 2.4) - 0.012 * t + 0.004 * Math.sin(t * 6 + q * 2 + s);
      const a = deg * D;
      return V(0.198 + L * t, Math.cos(a) * rho * 0.85 - 0.034 * t ** 1.6, s * Math.sin(a) * rho * 1.25);
    });
    arm(f, cups, { P, r: ts.map((t) => r * (1 - 0.9 * t ** 1.35)), oral: P.map((p, j) => V(0, -0.034 * ts[j] ** 1.6 - p.y, -p.z)), half: [0, 60, 128],
      skin: (p, side) => { const h = h3(p); return side > 0.6 ? mix(belly, tan, 0.12) : side < 0.24 ? mix(mix(0xc98474, tan, 0.4), stripe, 0.3 * h) : mix(mix(tan, stripe, 0.2 + 0.4 * h), belly, q === 3 ? 0.35 : 0.1); },
      cups: { from: 0.15, to: 0.85, n: 5, size: 0.24, hex: 0xffffff, k: 3 } });
  });

  // ---- ひれ：外套の脇を縁どる、ほぼ同じ幅の薄い膜。ふちが波打つ ----
  const fins = [];
  for (const s of [-1, 1]) {
    const g = new Faces();
    const K = 18;
    const pt = (i, w) => {
      const u = i / K;
      const t = 0.035 + 0.93 * u;
      const p = mantle(t, s > 0 ? 88 : 272);
      const wide = 0.044 * (1.12 - 0.2 * u) * Math.min(1, u * 9 + 0.25, (1 - u) * 7) ** 0.6;
      p.z += s * w * wide;
      p.x -= w * 0.02 * smooth(0.3, 0, u);
      p.y += w * 0.011 * Math.sin(u * Math.PI * 7 + s * 0.6);
      return p;
    };
    for (let i = 0; i < K; i++) for (const [a0, a1] of [[0, 0.5], [0.5, 1]]) {
      const [a, b, d, e] = [pt(i, a0), pt(i + 1, a0), pt(i, a1), pt(i + 1, a1)];
      const hex = (k) => mix(pale, tan, (a0 ? 0.08 : 0.3) + 0.2 * hash3(i, a0 * 5, k));
      g.tri(a, b, d, hex(0), V(0, 1, 0));
      g.tri(b, e, d, hex(1), V(0, 1, 0));
    }
    const G = g.build(true);
    G.userData.clear = true;
    G.userData.opacity = 0.85;
    fins.push(G);
  }
  return [f.build(true), cups.build(true), ...parts, ...fins].map((g) => { g.userData.photo = true; return g; });
}
