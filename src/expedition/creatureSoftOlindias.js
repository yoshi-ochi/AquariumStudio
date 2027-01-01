import { mix, smooth, TAU, V, Faces, hash3, bellOf, stripe, thread, polar, bell, limb, column, done, WHITE, GOLD } from './batches/kit91.js';

/**
 * ハナガサクラゲ（画像登録型。reference/fish/ハナガサクラゲ/main.jpg を計測）。傘の直径を1、+Y が上。
 * 画像の比（傘の直径 1,100px。傾き約7°を戻した値）：傘の高さ 0.31（頂はなだらか、縁の近くで急に立つ）、縁の淡い帯の幅 0.036、
 *   傘の触手の長さ 0.12〜0.18・太さ 0.02、縁の触手の長さ 約0.09、巻いた触手の長さ 0.11〜0.15・幅 0.04。
 * 見えている側の黒い筋は約22本（全周 40本とした）。筋の上端ごとに傘の触手が1本生え、根もとは筋と同じ黒、先は黄緑の輪と桃色の玉。
 * 巻いた褐色の触手は見えている側に約9本（全周12本。Animal Diversity Web の 10〜15本は Gemini の調査）。
 * 推定：縁の触手の数（88本。画像では半周に約70本）、裏側の並び、生殖腺（傘ごしの桃色の光だけが見える。6本の帯とした。原記載は6放射 △Gemini）
 */
const INK = 0x17161c;
const PINK = 0xf048c8;
const LIME = 0xd6f070;
const CREAM = 0xf1ead2;

/** 芯 P の位置の取り方を変えて、色の段（at）に輪を合わせる */
const steps = (P, at) => (t) => { const x = Math.min(1, Math.max(0, t)) * (at.length - 1); const i = Math.min(at.length - 2, Math.floor(x)); return P(at[i] + (at[i + 1] - at[i]) * (x - i)); };

export function olindias(c) {
  const { body, belly } = c.colors;
  const B = bellOf([[0, 0, 0.312], [0.16, 0.115, 0.302], [0.34, 0.24, 0.27], [0.52, 0.355, 0.216], [0.68, 0.44, 0.152], [0.84, 0.49, 0.068], [1, 0.5, -0.012]]);
  const In = bellOf([[0, 0, 0.2], [0.4, 0.27, 0.17], [0.75, 0.43, 0.07], [1, 0.482, -0.01]]);
  const glass = new Faces();
  const f = new Faces();
  const blue = mix(body, 0x3f86b4, 0.72);
  const rose = mix(belly, 0xe8a49c, 0.55);
  bell(glass, B, In, {
    n: 36, ss: [0.15, 0.33, 0.5, 0.66, 0.82, 1], inSs: [0.45, 0.8, 1],
    hex: (a, s, i, j) => mix(mix(blue, rose, smooth(0.36, 0.74, s + 0.05 * Math.sin(a * 3))), WHITE, 0.18 * hash3(i, j, 1)),
    inHex: (a, s, i, j) => mix(rose, blue, 0.9 * (1 - smooth(0.4, 0.9, s)) + 0.1 * hash3(i, j, 5)),
  });
  // 頂の側の白い粒と、縁の側の細い桃色の筋
  for (let i = 0; i < 70; i++) { const [a, s] = [i * GOLD, 0.1 + 0.5 * Math.sqrt((i + 0.5) / 70)]; const r = 0.004 + 0.003 * hash3(i, 1, 1); f.tri(B(a, s, 0.002), B(a + r / (0.05 + s * 0.6), s + r, 0.002), B(a - r / (0.05 + s * 0.6), s + r, 0.002), mix(WHITE, blue, 0.2), V(0, 1, 0)); }
  for (let k = 0; k < 18; k++) { const a = ((k + 0.3) / 18) * TAU; stripe(f, B, { ss: [0.58, 0.78, 0.96], ang: (s) => a + 0.03 * Math.sin(s * 17 + k), half: () => 0.0016, lift: 0.002, hex: () => mix(0xe87868, rose, 0.3) }); }

  // 生殖腺：傘ごしに見える桃色の帯6本と、短い口柄
  for (let k = 0; k < 6; k++) stripe(f, In, { ss: [0.14, 0.4, 0.64, 0.86], ang: (s) => (k / 6) * TAU + 0.03 * Math.sin(s * 14), half: (s) => 0.02 + 0.02 * Math.sin(Math.PI * s), lift: -0.004, hex: (s, i) => mix(0xf0a08c, belly, 0.35 + 0.2 * hash3(k, i, 2)) });
  column(f, [[0.05, 0.19], [0.032, 0.1], [0.045, 0.04]], { n: 8, hex: (i, j) => mix(rose, CREAM, 0.3 + 0.4 * hash3(i, j, 1)) });

  // 黒い筋：上端の高さは1本ずつ違い、そこから傘の触手が外へ曲がって出る
  const N = 40;
  for (let k = 0; k < N; k++) {
    const h = hash3(k, 1, 3);
    const a = ((k + 0.24 * (hash3(k, 2, 2) - 0.5)) / N) * TAU;
    const s0 = [0.1, 0.52, 0.3, 0.7, 0.2, 0.6, 0.4][k % 7] + 0.08 * (h - 0.5);
    const ang = (s) => a + (0.012 / (0.2 + s)) * Math.sin(s * 21 + k * 2);
    const m = s0 > 0.55 ? 3 : 4;
    stripe(f, B, { ss: Array.from({ length: m + 1 }, (_, i) => s0 + ((0.97 - s0) * i) / m), ang, half: (s) => 0.0044 - 0.0022 * smooth(0.5, 1, s), lift: 0.003, hex: () => mix(INK, blue, 0.06 + 0.12 * h) });
    const [o, top] = [B(ang(s0), s0), B(ang(s0), s0, 1)];
    const n = top.sub(o).normalize();
    const len = 0.12 + 0.06 * hash3(k, 5, 5);
    const side = polar(a + TAU / 4, (hash3(k, 6, 6) - 0.5) * 1.9, 0);
    const go = s0 < 0.45 && k % 3 === 0 ? -0.5 : 0.85; // 頂に近い触手の一部は、頂の側へ倒れる
    const out = polar(a, 1, 0);
    const P = (t) => o.clone().addScaledVector(n, 0.075 * Math.sin(t * 1.9) - 0.004).addScaledVector(out, len * go * t ** 1.3).addScaledVector(side, len * t * t).add(V(0, -0.05 * t * t * h, 0));
    limb(f, steps(P, [0, 0.36, 0.8, 0.86, 1]), { n: 4, sides: 3, ref: polar(a + TAU / 4, 1, 0), ph: k, w: (t) => (t > 0.99 ? 0 : t > 0.7 ? 0.0135 : 0.0105), hex: (t) => (t < 0.2 ? mix(INK, CREAM, 0.06) : t < 0.45 ? mix(CREAM, 0xb8b6b0, 0.35 * h) : t < 0.7 ? LIME : PINK) });
  }

  // 縁の淡い帯と、密に並ぶ短い触手。3本に1本を太い筒に
  for (let i = 0; i < 36; i++) { const at = (k, s) => B((k / 36) * TAU, s, 0.004); const [p, q, r, u] = [at(i, 0.93), at(i + 1, 0.93), at(i, 1), at(i + 1, 1)]; const o = V(p.x, 0.2, p.z); const h = mix(CREAM, rose, 0.25 * hash3(i, 1, 1)); f.tri(p, q, r, h, o); f.tri(q, u, r, h, o); }
  const R = 88;
  for (let i = 0; i < R; i++) {
    const h = hash3(i, 3, 1);
    const a = ((i + 0.5 * h) / R) * TAU;
    const o = B(a, 0.985);
    const len = 0.082 + 0.032 * hash3(i, 2, 7);
    const P = (t) => o.clone().add(polar(a + 0.5 * (h - 0.5), len * (0.25 + 0.7 * h) * Math.sin(t * 1.9), -len * (0.35 * t + 0.65 * t * t) * (1.1 - 0.4 * h)));
    const hex = (t) => (t < 0.3 ? mix(CREAM, rose, 0.2 * h) : t < 0.6 ? LIME : PINK);
    if (i % 3 === 0) limb(f, steps(P, [0, 0.72, 0.78, 1]), { n: 3, sides: 3, ref: polar(a + TAU / 4, 1, 0), ph: i, w: (t) => (t > 0.99 ? 0 : t > 0.5 ? 0.012 : 0.0085), hex });
    else thread(f, steps(P, [0, 0.74, 0.8, 1]), { n: 3, w: (t) => (t > 0.5 ? 0.0115 : 0.0075), ph: a + TAU / 4, twist: 0.6, hex });
  }

  // 長い触手：ふだんは縮めて、褐色の数珠のように巻いている
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.3 * hash3(k, 1, 9)) / 12) * TAU;
    const o = B(a, 0.97);
    const len = 0.13 + 0.06 * hash3(k, 2, 9);
    const P = (t) => V(o.x * 0.95 + 0.01 * Math.sin(t * 9 + k), o.y - 0.02 - len * t, o.z * 0.95 + 0.01 * Math.cos(t * 9 + k));
    limb(f, P, { n: 7, sides: 4, ref: polar(a, 1, 0), ph: k, w: (t) => (t > 0.99 ? 0 : (Math.round(t * 7) % 2 ? 0.021 : 0.0115) * (1 - 0.35 * t)), hex: (t, i, j) => mix(0x4a3026, 0x8a6248, (j % 2 ? 0.5 : 0) + 0.3 * hash3(i, j, k)) });
  }
  return done(glass, f, 0.72);
}
