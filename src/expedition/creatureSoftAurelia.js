import { mix, smooth, TAU, V, Faces, hash3, bellOf, stripe, thread, hang, polar, bell, bump, curtain, gonads, column, done, WHITE } from './batches/kit91.js';

/**
 * ミズクラゲ（参照なし型）。傘の直径を1、+Y が上。口腕は主軸（0・90・180・270°）、生殖腺はその間。
 * ◎＝出典のページを読んだ／△＝Gemini の調査だけ／推＝推定。◎の2つは近縁の *Aurelia aurita* の解説で、*A. coerulea* の記載は開けなかった。
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | 傘の形 | 平たい円盤。縁に8つの浅いくぼみ | ◎ Invertebrate Anatomy OnLine（R. Fox） |
 * | 傘の高さ÷直径 | 0.2〜0.3 → 0.25 | △ McHenry & Jed 2003、Xu & Dabiri 2020 |
 * | 感覚器 | 8（くぼみの奥） | ◎ Fox |
 * | 放射管 | 16本。主軸4・間軸4は枝分かれ、従軸8は枝なし | ◎ Fox。縁に近い側のつながり △ Lawley ほか 2021 |
 * | 生殖腺 | 4、馬蹄形で不透明 | ◎ Fox。開いた側が中心を向く △ MarLIN。位置と大きさ 推 |
 * | 口柄 | 短い柱 | ◎ Fox |
 * | 口腕 | 4本、レースのようなひだ | ◎ Fox。長さ 直径の0.4倍 △ NEMESIS |
 * | 縁の触手 | 多数・短い | ◎ Fox。1〜5cm（傘10〜35cm）→ 直径の0.1〜0.16倍 ◎ Animal Diversity Web。本数176 推（実物は数百本 △） |
 */
export function aurelia(c) {
  const { body, belly, fin } = c.colors;
  const pale = mix(body, WHITE, 0.55);
  const base = bellOf([[0, 0, 0.214], [0.18, 0.135, 0.207], [0.36, 0.262, 0.182], [0.54, 0.37, 0.136], [0.72, 0.45, 0.074], [0.87, 0.49, 0.014], [1, 0.497, -0.036]]);
  const B = (a, s, l = 0) => base(a, s * (1 - 0.04 * smooth(0.8, 1, s) * (0.5 + 0.5 * Math.cos(a * 8)) ** 6), l);
  const In = bellOf([[0, 0, 0.122], [0.35, 0.25, 0.108], [0.7, 0.42, 0.05], [1, 0.48, -0.03]]);
  const glass = new Faces();
  const f = new Faces();
  bell(glass, B, In, {
    n: 46, ss: [0.14, 0.29, 0.45, 0.61, 0.77, 0.91, 1], inSs: [0.3, 0.6, 0.85, 1],
    hex: (a, s, i, j) => mix(mix(body, WHITE, 0.3 * hash3(i, j, 1)), pale, smooth(0.78, 1, s)),
    inHex: (a, s, i, j) => mix(body, fin, hash3(i, j, 5)),
  });

  // 放射管：従軸の8本はまっすぐ、主軸・間軸の8本は 1→3→5→7 本と枝分かれし、縁に近い側でとなりとつながる
  const line = (a0, s0, a1, s1, w) => stripe(f, In, { ss: s1 - s0 > 0.3 ? [s0, (s0 + s1) / 2, s1] : [s0, s1], ang: (s) => a0 + ((a1 - a0) * (s - s0)) / (s1 - s0 || 1), half: () => w, lift: 0.003, hex: () => mix(pale, body, 0.3) });
  const LV = [[0.3, 0], [0.47, 1], [0.69, 2], [0.95, 3]];
  for (let k = 0; k < 8; k++) {
    const mid = (k / 8) * TAU;
    line(mid + TAU / 16, 0.3, mid + TAU / 16, 0.95, 0.0021);
    const at = (j, m) => mid + (m / 4) * (TAU / 16) * (j === 3 ? 1.06 : 1.1) + (m ? 0.03 * (hash3(k, j, m + 9) - 0.5) : 0);
    for (let j = 0; j < 3; j++) for (let m = -j; m <= j; m++) for (const q of m ? [m, m + Math.sign(m)] : [-1, 0, 1]) {
      if (Math.abs(m) < j && q !== m && m) continue;
      line(at(j, m), LV[j][0], at(j + 1, q), LV[j + 1][0], 0.0024 - 0.0004 * j);
    }
    for (const m of [-1, 1]) line(at(2, m), LV[2][0], at(3, m * 2), LV[3][0], 0.0014);
  }

  // 生殖腺4つと、その下の胃の袋
  gonads(f, { R: 0.132, r: 0.062, y: 0.126, w: 0.03, open: 1.8, n: 16, amp: 0.008, tilt: 0.1, hex: (i, k) => mix(mix(belly, 0xd9a2c4, 0.45), WHITE, 0.3 * hash3(i, k, 4)) });
  for (let k = 0; k < 4; k++) {
    const a = ((k + 0.5) / 4) * TAU;
    const o = polar(a, 0.132, 0.134);
    const p = (m) => o.clone().add(polar((m / 8) * TAU, 0.046, -0.004));
    for (let i = 0; i < 8; i++) glass.tri(o, p(i), p(i + 1), mix(belly, WHITE, 0.3), V(0, 1, 0));
  }
  for (let k = 0; k < 8; k++) bump(f, B, (k / 8) * TAU, 0.985, { r: 0.006, h: 0.007, hex: mix(belly, 0xb98a78, 0.5), k: 3 });

  // 口柄と、ひだの多い口腕4本。ゆるく外へ開いて垂れ、先へ細くなる
  column(f, [[0.066, 0.1], [0.05, 0.03], [0.044, -0.015]], { n: 8, rib: 0.3, hex: (i, j) => mix(pale, belly, 0.5 * hash3(i, j, 1)) });
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU;
    const L = 0.41 * (1 + 0.1 * (hash3(k, 1, 7) - 0.5));
    const P = (t) => polar(a + 0.45 * t * t, 0.034 + 0.13 * Math.sin(t * 1.7) + 0.014 * Math.sin(t * 7 + k * 2), 0.03 - L * t ** 1.08).add(V(0.018 * Math.sin(t * 6 + k * 1.3), 0, 0.022 * Math.sin(t * 5 + k)));
    const w = (t) => 0.07 * (0.55 + 0.45 * smooth(0, 0.18, t)) * (1 - 0.78 * smooth(0.4, 1, t));
    for (const e of [-0.8, 0.8]) curtain(f, P, { n: 22, dir: (t) => a + Math.PI + e + 0.9 * t, w, wave: 0.55, folds: 4.4, ph: k * 2 + e, hex: (t, m, i) => mix(m ? pale : body, belly, (m ? 0.25 : 0.5) * hash3(i, k, m)) });
  }

  // 縁の細く短い触手
  const N = 176;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU;
    const P = hang(B(a, 0.985, -0.004), 0.1 + 0.06 * hash3(i, 1, 1), { lean: polar(a, 0.1, 0), sway: 0.006, freq: 5, ph: i * 0.7, pull: 0.05 });
    thread(f, P, { n: 3, w: (t) => 0.0026 * (1 - 0.6 * t), ph: a + 1.57, twist: 1.2, hex: () => mix(pale, belly, 0.4 * hash3(i, 2, 2)) });
  }
  return done(glass, f, 0.58); // 明るい水槽でも傘が見える濃さ
}
