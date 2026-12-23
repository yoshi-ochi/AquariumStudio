import { V, mix, rnd, tube, loft, feeler, eyes, finish } from './creatureSlugLoft.js';
import { fold, sheetDot, sheetLine } from './creatureSlugSheet.js';

/**
 * アメフラシ類（第12弾、2026-12-23、参照なし型）：細い首と頭 → ふくらんだ内臓塊 → 短い尾。背のわきから側足（大きなひだ）が立ち、頭に口触手と触角が1対ずつ。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　記載の形と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   アメフラシ Aplysia kurodai　　　　　後ろがふくらみ前は細く長い首。側足は前後とも離れる。褐色〜紫黒色に灰白の斑が密／★側足の内側のふちに白い斑　　　　斑の数
 *   クロヘリ A. japonica　　　　　　　　細長い。側足は広く後ろで癒合。赤みの褐色に白い点の房、側足のふちは赤くその内側に幅広い黒い帯（白点が並ぶ）。触角・口触手の先は赤くその内側が黒
 *   ジャノメ A. argus　　　　　　　　　灰緑〜黄褐に、暗色でふち取られた淡い眼状斑、★黒い網目の線、内側に白い大斑　　　　　　　　　　　　　　　　　　　　緑がかった型
 *   ジャンボ A. californica　　　　　　灰緑〜赤褐に白い斑点と褐色の筋、側足は大きなひれ状　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　赤褐の型
 *   タツナミガイ Dolabella auricularia　頭は小さく後ろほど太い。後端は斜めに切れた皿状で、中央に出水管。褐〜緑に白みを帯びた小突起　　　　　　　　　　　突起の数
 *   フウセン Notarchus indicus　　　　 風船のように丸い。側足は癒合。★橙黄に小さな黒点、短い尾　　　　　　　　　　　　　　　　　　　　　　　　　　　　　小突起の数
 * 体の高さ・側足の広がりは、記載の言葉（ふくらむ・大きい）から決めた推定。
 */
const SEC = [[0, 1], [0.42, 0.95], [0.78, 0.78], [1, 0.46], [0.92, 0.18]];

/** 巻いた触角：根元が細く、先へ開いて、先は斜めに切れる */
const ear = (out, base, dir, len, r, cols, bend = V(0, 0, 0)) => {
  const p = [0, 0.4, 0.75, 1].map((u) => base.clone().addScaledVector(dir.clone().normalize(), len * u).addScaledVector(bend, u * u));
  tube(out, [[p[0], r * 0.72, cols[0]], [p[1], r * 0.8, cols[0]], [p[2], r * 1.06, cols[1]], [p[3], r * 0.5, cols[2]], [p[3].clone().addScaledVector(dir.clone().normalize(), -len * 0.12), 0, cols[1]]], 5);
};

/** S = { w・h：幅と高さ, fold：側足の値, body(q)・sheet(k, u, s, h)：色, ear：[根元, 中, 先], tip：口触手の色, draw(B, 側足の面 [左, 右], out) } */
function hare(S) {
  const out = [];
  const B = loft(out, {
    w: S.w ?? [[0, 0.04], [0.08, 0.058], [0.22, 0.05], [0.38, 0.082], [0.6, 0.125], [0.8, 0.105], [0.93, 0.045], [1, 0.006]],
    h: S.h ?? [[0, 0.055], [0.08, 0.09], [0.22, 0.1], [0.38, 0.16], [0.6, 0.235], [0.8, 0.185], [0.93, 0.06], [1, 0.012]],
    foot: 1.1, sec: SEC, n: 18, nose: 0.4, paint: S.body, sole: S.sole,
  });
  const F = fold(out, B, { t: [0.3, 0.93], v: 0.5, n: 16, fs: [0, 0.35, 0.7, 0.9, 1], th: [0.75, -0.35], ...S.fold, hex: S.sheet });
  const e = S.ears ?? { t: 0.17, len: 0.085, r: 0.014 };
  for (const s of [-1, 1]) {
    ear(out, B.P(e.t, s * 0.34).add(V(0, -0.005, 0)), V(0.05, 1, s * 0.4), e.len, e.r, S.ear, V(-0.012, 0, s * 0.012)); // 触角
    const m = B.P(0.02, s * 0.62); // 口触手：頭の前から外へ広がる、折れたひだ
    ear(out, m.clone().add(V(-0.012, 0.004, 0)), V(0.75, 0.22, s * 0.85), e.len * 1.05, e.r * 1.35, S.ear, V(0, -0.012, 0));
  }
  eyes(B, e.t - 0.045, 0.42, 0.005, 0x0c0c10);
  S.draw?.(B, F, out);
  return finish(out);
}
/** 側足の出方：中ほどで最も広い */
const wide = (r, p = 0.6) => (u) => r * Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, u))) ** p;
/** 体と側足に、ふぞろいな斑を散らす */
const mottle = (B, F, out, n, m, pick, size) => {
  for (let i = 0; i < n; i++) { const [t, v] = [0.03 + 0.93 * rnd(i, 1), 0.86 * (rnd(i, 2) * 2 - 1)]; B.blob(t, v, size(i), pick(i), { sides: 6, jag: 0.45, seed: i, sx: 1.3 }); }
  F.forEach((at, k) => { for (let i = 0; i < m; i++) sheetDot(out, at, 0.06 + 0.88 * rnd(i, 3 + k), 0.12 + 0.68 * rnd(i, 5 + k), size(i + 50) * 1.1, pick(i + 30), { sx: 1.3 }); });
};

const MAKE = {
  amefurashi: () => hare({
    body: (q) => mix(0x40282c, 0x523a36, q.r), sole: 0x2c2024,
    sheet: (k, u, s, h) => (k === 3 ? mix(0x34222a, 0x2a1a20, h) : mix(0x4a3032, 0x5a403a, rnd(Math.round(u * 40) + k, h))),
    fold: { reach: wide(0.135), wave: (u) => 0.018 * Math.sin(u * 17) },
    ear: [0x4a3032, 0x5e443e, 0x3a262a],
    draw: (B, F, out) => mottle(B, F, out, 70, 34, (i) => (i % 4 ? 0xc8bcb0 : 0xe8e0d4), (i) => 0.0055 + 0.0075 * rnd(i, 7) ** 2),
  }),
  kuroheriamefurashi: () => hare({
    w: [[0, 0.036], [0.08, 0.05], [0.24, 0.046], [0.42, 0.078], [0.62, 0.108], [0.8, 0.085], [0.93, 0.036], [1, 0.005]],
    h: [[0, 0.05], [0.08, 0.08], [0.24, 0.09], [0.42, 0.145], [0.62, 0.2], [0.8, 0.15], [0.93, 0.05], [1, 0.012]],
    body: (q) => (q.last ? mix(0x8a4a34, 0x7a3e2c, q.r) : mix(0xa0603e, 0x8c5034, q.r)), sole: 0x8a4e38,
    sheet: (k, u, s, h) => (k === 3 ? 0xd83c2c : k === 2 ? 0x181416 : mix(0xa0603e, 0x90543a, rnd(Math.round(u * 40) + k, h))),
    fold: { fs: [0, 0.4, 0.72, 0.93, 1], reach: (u) => 0.12 * Math.sin(Math.PI * Math.min(0.9, Math.max(0.015, u * 0.92))) ** 0.55, wave: (u) => 0.016 * Math.sin(u * 19) },
    ears: { t: 0.17, len: 0.07, r: 0.0135 }, ear: [0xa0603e, 0x1c1618, 0xe04430],
    draw: (B, F, out) => {
      for (let i = 0; i < 16; i++) { const [t, v] = [0.06 + 0.86 * rnd(i, 1), 0.8 * (rnd(i, 2) * 2 - 1)]; for (let k = 0; k < 4; k++) B.blob(t + 0.014 * (rnd(i, k + 5) - 0.5) * 2, v + 0.12 * (rnd(i, k + 9) - 0.5) * 2, 0.0042, 0xf6eee2, { sides: 5, seed: k }); } // 白い点の房
      F.forEach((at, k) => {
        for (let i = 0; i < 12; i++) sheetDot(out, at, 0.08 + 0.076 * i, 0.83, 0.0042, 0xf8f4ec);
        for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) sheetDot(out, at, 0.1 + 0.09 * i + 0.02 * rnd(i, j + k), 0.2 + 0.4 * rnd(i, j + 3), 0.004, 0xf4e8d8);
      });
    },
  }),
  janomeamefurashi: () => hare({
    body: (q) => mix(0x8c8c5c, 0x787a50, q.r), sole: 0x6a6a4a,
    sheet: (k, u, s, h) => (k === 3 ? 0x54583c : mix(0x96966a, 0x808256, rnd(Math.round(u * 40) + k, h))),
    fold: { reach: wide(0.14, 0.5), wave: (u) => 0.02 * Math.sin(u * 15) },
    ear: [0x8c8c5c, 0xa0a074, 0x5c6040],
    draw: (B, F, out) => {
      const eye = (t, v, r, i) => { B.blob(t, v, r, 0x24241c, { sides: 9, jag: 0.12, seed: i }); B.blob(t, v, r * 0.68, 0xd8d8b4, { sides: 8, jag: 0.12, seed: i, lift: 0.005 }); };
      [[0.06, 0.1], [0.12, -0.45], [0.24, 0.3], [0.28, -0.25], [0.36, 0.05], [0.42, 0.75], [0.44, -0.78], [0.58, 0.8], [0.62, -0.8], [0.74, 0.78], [0.78, -0.76], [0.9, 0.3], [0.88, -0.4], [0.27, 0.8], [0.22, -0.75]].forEach(([t, v], i) => eye(t, v, 0.0105 + 0.007 * rnd(i, 4), i));
      F.forEach((at, k) => {
        for (let i = 0; i < 11; i++) { // 眼状斑：列と段をずらして散らす
          const [u, f] = [0.08 + 0.084 * i, [0.24, 0.58, 0.4][(i + k) % 3] + 0.1 * rnd(i, 11 + k)]; const r = 0.0125 + 0.008 * rnd(i, 13 + k);
          sheetDot(out, at, u, f, r, 0x24241c, { sides: 8 }); sheetDot(out, at, u, f, r * 0.66, 0xdcdcbc, { sides: 7, lift: 0.0045 });
        }
        for (let i = 0; i < 10; i++) { const u = 0.1 + 0.085 * i; sheetLine(out, at, [[u, 0.95, 0.0016], [u + 0.02 * (i % 2 ? 1 : -1), 0.8, 0.0014], [u + 0.035 * (i % 2 ? 1 : -1), 0.68, 0.0008]], 0x34342a); } // 黒い網目の線
      });
    },
  }),
  janboamefurashi: () => hare({
    body: (q) => mix(0x8a5442, 0x764636, q.r), sole: 0x5c3a30,
    sheet: (k, u, s, h) => (k === 3 ? 0x54302a : mix(0x94604a, 0x7e4e3c, rnd(Math.round(u * 40) + k, h))),
    fold: { reach: wide(0.175, 0.5), th: [0.95, -0.15], wave: (u) => 0.034 * Math.sin(u * 16) },
    ears: { t: 0.17, len: 0.092, r: 0.017 }, ear: [0x8a5442, 0xa0705a, 0x6a4034],
    draw: (B, F, out) => {
      mottle(B, F, out, 34, 16, () => 0xe0d0c0, (i) => 0.004 + 0.004 * rnd(i, 7));
      for (let i = 0; i < 16; i++) { const [t, v] = [0.1 + 0.8 * rnd(i, 21), 0.8 * (rnd(i, 22) * 2 - 1)]; B.streak([[t - 0.035, v, 0.0006], [t, v + 0.06, 0.004], [t + 0.04, v - 0.02, 0.0006]], 0x4a2a22, { sub: 1 }); } // 褐色の筋
      F.forEach((at, k) => { for (let i = 0; i < 9; i++) { const u = 0.08 + 0.1 * i + 0.02 * rnd(i, k); sheetLine(out, at, [[u, 0.15, 0.001], [u + 0.02, 0.45, 0.004], [u - 0.01, 0.8, 0.001]], 0x56322a); } });
    },
  }),
  tatsunamigai: () => {
    const out = [];
    const B = loft(out, {
      w: [[0, 0.045], [0.1, 0.066], [0.3, 0.098], [0.55, 0.15], [0.74, 0.185], [0.88, 0.172], [1, 0.06]],
      h: [[0, 0.055], [0.1, 0.09], [0.3, 0.15], [0.55, 0.232], [0.68, 0.25], [0.8, 0.205], [0.92, 0.115], [1, 0.03]],
      foot: 1.05, sec: SEC, n: 18, nose: 0.4, sole: 0x5a5438,
      paint: (q) => (q.t > 0.7 && q.v < 0.72 ? mix(0x9c9468, 0x8a8258, q.r) : mix(0x7c7650, 0x66623f, q.r)),
    });
    // 後端の皿：斜めに切れた面を囲むふち（小さな突起が並ぶ）と、中央の出水管のすき間
    const rim = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * 6.2832; return [0.83 - 0.145 * Math.cos(a), 0.72 * Math.sin(a)]; });
    rim.forEach(([t, v], i) => {
      const [t2, v2] = rim[(i + 1) % 26];
      const up = (x, y, l) => B.P(x, y).addScaledVector(B.N(x, y), l);
      const m = up((t + t2) / 2, (v + v2) / 2, 0.034);
      out.push([up(t, v, -0.002), up(t2, v2, -0.002), m, i % 2 ? 0x6a6644 : 0x78724c]);
      out.push([up(t, v, -0.002), m, up(t, v, 0.016), 0x8c865c], [m, up(t2, v2, -0.002), up(t2, v2, 0.016), 0x8c865c]);
    });
    B.streak([[0.76, 0, 0.002], [0.8, 0.03, 0.011], [0.86, 0.03, 0.011], [0.9, 0, 0.002]], 0x34301f, { sub: 2, lift: 0.004 });
    B.streak([[0.4, 0, 0.0015], [0.55, 0.02, 0.0045], [0.7, 0, 0.002]], 0x3c3824, { sub: 2 }); // 閉じた側足の合わせ目
    for (let i = 0; i < 90; i++) { // 白みを帯びた小突起
      const [t, v] = [0.05 + 0.63 * Math.sqrt(rnd(i, 1)), 0.9 * (rnd(i, 2) * 2 - 1)];
      B.blob(t, v, 0.0062 + 0.005 * rnd(i, 3), i % 3 ? 0x8e8860 : 0x5c5838, { sides: 4, jag: 0.1, raise: 0.012 + 0.014 * rnd(i, 4), top: 0xd8d4b8, seed: i, lift: 0 });
    }
    for (let i = 0; i < 26; i++) B.blob(0.1 + 0.6 * rnd(i, 11), 0.85 * (rnd(i, 12) * 2 - 1), 0.012 + 0.012 * rnd(i, 13), i % 2 ? 0x4c4c2e : 0xa49c72, { jag: 0.4, seed: i, sx: 1.3, lift: 0.002 });
    for (const s of [-1, 1]) {
      ear(out, B.P(0.16, s * 0.3).add(V(0, -0.005, 0)), V(0.1, 1, s * 0.4), 0.075, 0.014, [0x76704a, 0x8c865e, 0x5e5a3a]);
      ear(out, B.P(0.02, s * 0.6).add(V(-0.012, 0.004, 0)), V(0.75, 0.15, s * 0.8), 0.07, 0.018, [0x76704a, 0x8c865e, 0x5e5a3a]);
    }
    eyes(B, 0.12, 0.42, 0.005, 0x0c0c10);
    return finish(out);
  },
  fusenumiushi: () => {
    const out = [];
    const B = loft(out, {
      w: [[0, 0.045], [0.08, 0.062], [0.17, 0.06], [0.27, 0.13], [0.42, 0.205], [0.58, 0.222], [0.74, 0.18], [0.86, 0.085], [0.93, 0.03], [1, 0.005]],
      h: [[0, 0.055], [0.08, 0.088], [0.17, 0.1], [0.27, 0.23], [0.42, 0.37], [0.58, 0.4], [0.74, 0.31], [0.86, 0.13], [0.93, 0.045], [1, 0.012]],
      foot: [[0, 1.05], [0.25, 0.7], [0.6, 0.42], [0.85, 0.7], [1, 1.1]], sec: [[0, 1], [0.38, 0.95], [0.72, 0.8], [0.95, 0.56], [0.92, 0.28], [0.68, 0.08]], n: 20, nose: 0.4, sole: 0xe8b868,
      paint: (q) => mix(0xf2b84c, 0xe6a236, q.r),
    });
    B.streak([[0.34, 0, 0.002], [0.42, 0.01, 0.0095], [0.52, -0.01, 0.0085], [0.6, 0, 0.002]], 0x9a5c1c, { sub: 2 }); // 癒合した側足に残る、背の口
    for (const s of [-1, 1]) B.streak([[0.33, s * 0.035, 0.002], [0.44, s * 0.07, 0.006], [0.58, s * 0.04, 0.002]], 0xf8d490, { sub: 2 });
    for (let i = 0; i < 60; i++) B.blob(0.06 + 0.88 * rnd(i, 1), 0.9 * (rnd(i, 2) * 2 - 1), 0.0045 + 0.003 * rnd(i, 3), 0x241a14, { sides: 5, seed: i });
    for (let i = 0; i < 44; i++) B.blob(0.22 + 0.64 * rnd(i, 6), 0.85 * (rnd(i, 7) * 2 - 1), 0.0075, 0xf4c468, { sides: 4, raise: 0.013 + 0.008 * rnd(i, 8), top: 0xfae0a8, seed: i, lift: 0 }); // 小さな突起
    for (const s of [-1, 1]) {
      ear(out, B.P(0.12, s * 0.34).add(V(0, -0.005, 0)), V(0.25, 1, s * 0.45), 0.075, 0.0125, [0xeeb04a, 0xf4c468, 0xfae0a8]);
      ear(out, B.P(0.02, s * 0.6).add(V(-0.012, 0.004, 0)), V(0.75, 0.15, s * 0.85), 0.07, 0.0155, [0xeeb04a, 0xf4c468, 0xfae0a8]);
    }
    eyes(B, 0.085, 0.45, 0.006, 0x0c0c10);
    feeler(out, [V(-0.4, 0.03, 0), V(-0.46, 0.028, 0.01), V(-0.52, 0.02, 0.02)], 0.014, 0.004, [[0, 0xe6a236]], { sides: 4 });
    return finish(out);
  },
};
export const HARE = MAKE;
