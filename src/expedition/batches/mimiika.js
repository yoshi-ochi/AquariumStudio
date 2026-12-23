import { mix, smooth } from '../creatureKit.js';
import { hash3 } from '../creatureHerpKit.js';
import { dot } from '../creatureCephKit.js';
import { arm, blotch, rings } from '../creatureCephArm.js';
import { FIN, tagFin } from '../finTag.js';
import { V, D, Faces, carry, normalOf, octoEye, photo, sack } from './kit77.js';

/**
 * ミミイカ（Euprymna morsei。第77弾、参照なし型）。頭と腕が +X、原点は体の中ほど。外套の後ろの端〜触腕の先を1とする。外套長は 0.5。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 大きさ | 外套長 40mm まで | 全体 5cm（種のデータ）で外套長 25mm | FAO Vol.1（検索結果の要旨） |
 * | 外套 | ずんぐりしたドーム形。背で頭とつながる | 幅は長さの 0.84 倍。背は頭まで一枚の面 | 同上。比は推定 |
 * | ひれ | 幅広く丸い半円。前も後ろも外套からはみ出さず、左右は離れる | 付け根の長さは外套長の 0.5 倍、片側の幅は 0.4 倍 | 同上。比は推定 |
 * | 腕 | 8本＋触腕2本。腕の吸盤は4列 | 腕は外套長の 0.4〜0.48 倍、吸盤は見える2列だけ | △Gemini の調査。長さは推定 |
 * | 目 | 頭の両脇に大きく張り出す | 径は外套長の 0.28 倍 | △。径は推定 |
 * | 色 | 金〜紫の虹色の地に、大きな黒い色素胞 | 褐色の地に濃い点、脇に虹色の帯と点 | FAO Vol.1（要旨） |
 */
const ROWS = [[-0.5, 0, 0.02, 0.02], [-0.47, 0, 0.1, 0.09], [-0.4, 0, 0.165, 0.145], [-0.3, 0, 0.202, 0.176], [-0.18, 0, 0.212, 0.184], [-0.07, 0, 0.202, 0.175], [0.0, -0.002, 0.184, 0.158], [0.07, -0.004, 0.176, 0.148], [0.14, -0.006, 0.158, 0.132], [0.2, -0.01, 0.118, 0.104], [0.235, -0.012, 0.078, 0.074]];

export function mimiika(c) {
  const { body, belly, fin } = c.colors;
  const gold = mix(body, 0xc9a25e, 0.45);
  const ink = mix(fin, 0x1c1210, 0.6);
  const pale = mix(belly, 0xffffff, 0.2);
  const h3 = (p) => hash3(p.x * 7, p.y * 7, p.z * 7 + 0.5);
  const f = new Faces();
  const cups = new Faces();
  const S = sack(ROWS, { flat: 0.92 });

  // ---- 外套から頭まで一枚の皮。背は金を帯びた褐色、脇は虹色、腹は淡い ----
  const N = 20;
  const US = [0, 0.05, 0.11, 0.18, 0.25, 0.32, 0.4, 0.48, 0.56, 0.63, 0.7, 0.77, 0.84, 0.9, 0.95, 1];
  rings(f, S.rings(US, N), (p, j, i) => {
    const a = Math.min(i + 0.5, N - i - 0.5) * (360 / N);
    const h = h3(p);
    const back = mix(mix(gold, body, 0.35 + 0.5 * blotch(p, 0.11)), fin, 0.2 * h);
    const sheen = mix(mix(0x8f7fc4, 0x5fb3a6, smooth(-0.35, 0.15, p.x)), gold, 0.35 + 0.25 * h);
    const side = mix(back, sheen, 0.75 * smooth(58, 92, a));
    return mix(side, pale, smooth(92, 128, a) * 0.9);
  });
  // 腹側の外套の口：頭の下に一段かぶさる縁
  const lip = [];
  for (let k = 0; k <= 10; k++) lip.push(100 + k * 16);
  for (let k = 0; k < 10; k++) {
    const q = (d, x, l) => { const p = S.at(0.6, d, l); p.x = x + 0.018 * Math.cos((d - 180) * D * 2); return p; };
    const [a, b, d, e, m, n] = [q(lip[k], -0.06, 0), q(lip[k + 1], -0.06, 0), q(lip[k], 0.012, 0.012), q(lip[k + 1], 0.012, 0.012), q(lip[k], 0.012, -0.03), q(lip[k + 1], 0.012, -0.03)];
    const out = a.clone().setX(0);
    const hex = mix(pale, body, 0.12 + 0.1 * (k % 2));
    f.tri(a, b, d, hex, out); f.tri(b, e, d, hex, out);
    f.tri(d, e, m, mix(pale, fin, 0.35), V(1, 0, 0)); f.tri(e, n, m, mix(pale, fin, 0.35), V(1, 0, 0));
  }
  // 漏斗
  rings(f, [[0.02, -0.13, 0.05], [0.09, -0.15, 0.038], [0.15, -0.147, 0.022]].map(([x, y, r]) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return V(x, y + Math.cos(a) * r * 0.65, Math.sin(a) * r); })), (p) => mix(pale, body, 0.15 + 0.12 * h3(p)));

  // ---- 色素胞：大小の濃い点。背に多く、腹へ少なくなる。脇に虹色の点 ----
  for (let k = 0; k < 230; k++) {
    const u = 0.05 + 0.9 * ((k * 0.61803) % 1);
    const deg = (k % 2 ? 1 : -1) * 150 * hash3(k, 3, 1) ** 1.15;
    const a = Math.abs(deg);
    if (a > 100 && hash3(k, 7, 2) < 0.55) continue;
    const n = normalOf(S.at, u, deg);
    const bright = a > 62 && a < 104 && k % 3 === 0;
    dot(f, S.at(u, deg, 0.0026), n, (bright ? 0.0058 : 0.0052) + 0.0068 * hash3(k, 5, 4) ** 2, bright ? mix(0x7fe0cc, 0xb79cf0, hash3(k, 2, 2)) : mix(ink, fin, 0.4 * hash3(k, 9, 3)), { k: 5, turn: k });
  }

  // ---- 目：両脇に大きく張り出す ----
  const parts = [];
  for (const s of [-1, 1]) {
    const E = V(0.116, 0.038, s * 0.142);
    const n = V(0.14, 0.2, s).normalize();
    const r = 0.066;
    const rim = (i) => (i % 2 ? mix(0x74c6c0, gold, 0.4) : mix(0x9a8ad2, gold, 0.4));
    const iris = mix(0xd9c088, body, 0.2);
    // 球に近い丸みで盛り上げる（まぶた → 虹色の輪 → 虹彩）
    parts.push(...octoEye(E, n, r, { layers: [[r * 1.42, -r * 0.95, mix(gold, body, 0.6)], [r * 1.32, -r * 0.3, mix(gold, fin, 0.35)], [r * 1.1, r * 0.2, rim], [r * 0.84, r * 0.48, iris], [r * 0.5, r * 0.66, iris]], lift: 0.765, bar: [0.52, 0.25] }));
  }

  // ---- 腕8本と触腕2本 ----
  const T = [0, 0.15, 0.32, 0.5, 0.68, 0.85, 1];
  const skin = (p, side) => (side > 0.6 ? pale : mix(mix(gold, body, 0.4 + 0.4 * h3(p)), fin, side < 0.3 ? 0.25 : 0));
  for (const s of [-1, 1]) {
    [[24, 0.2, 0.03, 0.05], [68, 0.225, 0.033, 0.045], [112, 0.24, 0.034, 0.03], [156, 0.22, 0.032, -0.01]].forEach(([deg, L, r, rise], q) => {
      const [ca, sa] = [Math.cos(deg * D), Math.sin(deg * D)];
      const P = T.map((t) => { const rho = 0.052 + 0.05 * Math.sin(t * 2.5) - 0.022 * t; return V(0.205 + L * t, -0.012 + ca * rho * 0.95 + rise * t * t + 0.008 * Math.sin(t * 5 + q + s), s * sa * rho * 1.3); });
      arm(f, cups, { P, r: T.map((t) => r * (1 - 0.86 * t ** 1.4)), oral: carry(P, V(0, -ca, -s * sa)), half: [0, 60, 125], skin, cups: { from: 0.14, to: 0.9, n: 7, size: 0.26, hex: mix(pale, 0xffffff, 0.6), k: 4 } });
      for (let k = 0; k < 4; k++) { const t = 0.12 + 0.2 * k; const i = Math.floor(t * 6); const o = V(0, ca, s * sa).normalize(); dot(f, P[i].clone().lerp(P[i + 1], t * 6 - i).addScaledVector(o, r * (1 - 0.86 * t ** 1.4) * 1.03), o, 0.0055, ink, { k: 5 }); }
    });
    const Q = [0, 0.15, 0.3, 0.45, 0.6, 0.74, 0.87, 1].map((t) => V(0.2 + 0.3 * t, -0.028 - 0.045 * Math.sin(t * 2.6), s * (0.056 + 0.035 * Math.sin(t * 2.4))));
    arm(f, cups, { P: Q, r: [0.014, 0.0125, 0.0115, 0.011, 0.0125, 0.018, 0.015, 0.003], oral: carry(Q, V(0, 0.5, -s)), half: [0, 60, 125], skin: (p, side) => (side > 0.6 ? 0xffffff : mix(pale, gold, 0.25)), cups: { from: 0.62, to: 0.95, n: 6, size: 0.3, hex: mix(pale, body, 0.3), k: 4 } });
  }

  // ---- ひれ：耳のような半円。縁は薄く淡い ----
  const fins = [];
  for (const s of [-1, 1]) {
    const g = new Faces();
    const K = 10;
    const [U0, U1] = [0.27, 0.49];
    const pt = (i, w) => {
      const t = i / K;
      const base = S.at(U0 + (U1 - U0) * t, s * 66, -0.006);
      const c0 = S.at((U0 + U1) / 2, s * 66, -0.006);
      const a = Math.PI * (1.07 - 1.14 * t); // 後ろ → 前へ、半円より少し長く回る
      const rim = V(c0.x - 0.012 + Math.cos(a) * 0.148, c0.y + 0.03 + 0.012 * Math.sin(t * 9), c0.z + s * (0.072 + 0.135 * Math.sin(a)));
      return base.lerp(rim, w).add(V(0, 0.016 * Math.sin(Math.PI * w), 0));
    };
    const WS = [0, 0.4, 0.75, 1];
    for (let i = 0; i < K; i++) for (let j = 0; j < 3; j++) {
      const [a, b, d, e] = [pt(i, WS[j]), pt(i + 1, WS[j]), pt(i, WS[j + 1]), pt(i + 1, WS[j + 1])];
      const hex = (k) => mix(mix(gold, body, 0.3 + 0.4 * hash3(i, j, k)), pale, [0.05, 0.3, 0.62][j]);
      g.tri(a, b, d, hex(1), V(0, 1, 0));
      g.tri(b, e, d, hex(2), V(0, 1, 0));
    }
    for (let k = 0; k < 15; k++) {
      const [i, w] = [1 + 8 * hash3(k, 1, 6), 0.15 + 0.62 * hash3(k, 2, 6)];
      const p = pt(i, w);
      const n = pt(i + 0.3, w).sub(p).cross(pt(i, w + 0.08).sub(p)).normalize();
      if (n.y < 0) n.negate();
      dot(g, p.addScaledVector(n, 0.004), n, 0.005 + 0.005 * hash3(k, 3, 6), ink, { k: 5, turn: k });
    }
    fins.push(tagFin(g.build(true), FIN.PAIRED, Array.from({ length: K + 1 }, (_, i) => pt(i, 0).toArray())));
  }
  return photo([f.build(true), cups.build(true), ...parts, ...fins]);
}
