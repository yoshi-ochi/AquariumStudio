import { V, mix, loft, feeler, ceras, finish, rnd } from './creatureSlugLoft.js';
import { ridged } from './creatureSlugMantleParts.js';
import { frond } from './creatureSlugMantleJorunna.js';

/**
 * フジタウミウシ類（第8弾、2026-12-23、参照なし型）：外套のふちが張り出さない、背の高い細長い体。全長1に正規化、+X が頭、y=0 が底。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。高さ／幅は型の既定 0.85。
 *   種（学名）　　　　　　　　　　　記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定
 *   サガミリュウグウ Tambja sagamiana　　紺青に黄の円斑が多数／触角は紺青、えらの軸と足のふちは緑／えら3葉で両わきは深く二叉　　斑 46
 *   コミドリリュウグウ T. amakusana　　　緑〜黄緑、明るい細点／口触手・触角・えら・尾の先が青紫　　　　　　　　　　　　　　　　色の型は緑を選んだ
 *   ミドリリュウグウ T. morosa　　　　　　黒。頭の前を青線が縁取り、背に途切れる青い縦条、足に青い縁条、尾の背に中央の縦条／えらは青緑で側枝が黒い
 *   アカフチリュウグウ Nembrotha kubaryana　暗紫、緑の大きな斑が縦列（前で帯に融合）／背のふち・触角・口・口触手・えらの軸は赤、足は青い
 *   カンナツノザヤ Thecacera pikachu　　淡い橙、背のふちに2列の黒点が尾で合流、足のふちにも1列／大きめの黒斑2つ／さやは卵形で内側が開く、えら5本、えらの外の突起は体長の約半分の円筒　突起は 0.4 にした
 *   シロイバラ Bermudella japonica　　　　黄白に蛋白色の細点、尾が長い／外套のふちの棍棒形の突起 片側 7〜9 本＋正中1本／えら5葉、口触手は大きな葉　　片側 8 本
 *   コネコ Pelagella joubini　　　　　　　暗褐色に黄〜橙の斑、外套のふちは持ち上がって橙黄の斑、白い細点　　　　　　　　　　　　　　　斑 13
 */

/** えら：羽のような葉を、中心から放射状に。list = [[前後, 左右, 長さ], …] */
export const plume = (B, out, t, list, w, cols, { lift = 1 } = {}) => {
  const c = B.P(t, 0).add(V(0, -0.008, 0));
  for (const [fx, fz, l] of list) frond(out, c.clone().add(V(fx * 0.012, 0, fz * 0.02)), V(fx, lift, fz), l, w, cols);
};
/** 外套のふちのひだ：面の線 v に沿って立つ帯 */
export const frill = (B, out, v, [t0, t1], n, h, spread, hexOf) => {
  for (const s of [-1, 1]) {
    const row = Array.from({ length: n + 1 }, (_, i) => {
      const t = t0 + ((t1 - t0) * i) / n;
      const k = Math.sin(Math.PI * Math.min(1, Math.max(0, (i + 0.35) / (n + 0.7)))) ** 0.4;
      const p = B.P(t, s * v);
      return [p, p.clone().add(V(0, h * k * (0.85 + 0.3 * rnd(i, s + 3)), s * spread * k))];
    });
    for (let i = 0; i < n; i++) out.push([row[i][0], row[i + 1][0], row[i][1], hexOf(i, 0, s)], [row[i + 1][0], row[i + 1][1], row[i][1], hexOf(i, 1, s)]);
  }
};
export const horns = (B, out, t, v, len, r, cols, o = {}) => [-1, 1].forEach((s) => ridged(out, B.P(t, s * v).add(V(0, -0.006, 0)), V(o.fx ?? 0.2, 1, s * (o.out ?? 0.3)).normalize(), len, r, cols, { n: 6, sides: 5, stem: 0.26, taper: 0.55, ...o }));
export const lips = (B, out, len, r, cols) => [-1, 1].forEach((s) => {
  const p = V(0.485, B.H(0.03) * 0.42, s * B.W(0.04) * 0.75);
  feeler(out, [p, p.clone().add(V(len * 0.5, -0.004, s * len * 0.4)), p.clone().add(V(len * 0.75, -0.012, s * len))], r, r * 0.6, cols, { sides: 5 });
});

export const LIMA = { w: [[0, 0.05], [0.05, 0.078], [0.14, 0.082], [0.4, 0.105], [0.62, 0.09], [0.82, 0.045], [1, 0.004]], h: [[0, 0.06], [0.05, 0.11], [0.14, 0.13], [0.42, 0.185], [0.6, 0.165], [0.82, 0.075], [1, 0.008]] };
export const GILL3 = [[0.75, 0, 0.15], [0.15, 0.75, 0.15], [-0.35, 0.62, 0.135], [0.15, -0.75, 0.15], [-0.35, -0.62, 0.135]];

const MAKE = {
  sagamiryugu(out) {
    const B = loft(out, { ...LIMA, n: 20, foot: 1.12, sole: 0x2f7a54, paint: (q) => (q.last ? mix(0x2c8258, 0x246c4c, q.r) : mix(0x1c2f86, 0x15246a, q.r)) });
    for (let i = 0; i < 50; i++) { // 10列×5行を、大きくずらして並べる
      const [t, v] = [0.05 + 0.092 * (Math.floor(i / 5) + 0.5 * (i % 2) + 0.7 * (rnd(i, 2) - 0.5)), 0.72 * (((i % 5) - 2) / 2) + 0.2 * (rnd(i, 3) - 0.5)];
      const r = (0.011 + 0.008 * rnd(i, 4)) * (t > 0.75 ? 0.7 : 1);
      B.blob(t, v, r * 1.32, 0x0c1024, { sides: 8, jag: 0.1, seed: i, lift: 0.0022 });
      B.blob(t, v, r, mix(0xf8cc20, 0xf4b020, rnd(i, 5)), { sides: 8, jag: 0.12, seed: i, lift: 0.0045 });
    }
    horns(B, out, 0.12, 0.42, 0.12, 0.021, [0x1c2f86, 0x15246a, 0x3048a4, 0x101a50]);
    plume(B, out, 0.46, GILL3, 0.038, [0x3a9a60, 0x203488, 0x3a54b0]);
    lips(B, out, 0.045, 0.013, [[0, 0x1c2f86]]);
  },
  komidoriryugu(out) {
    const B = loft(out, { ...LIMA, w: [[0, 0.045], [0.05, 0.07], [0.14, 0.074], [0.4, 0.09], [0.62, 0.074], [0.82, 0.036], [1, 0.004]], h: [[0, 0.055], [0.05, 0.1], [0.14, 0.115], [0.42, 0.155], [0.6, 0.135], [0.82, 0.06], [1, 0.008]], n: 20, foot: 1.12, sole: 0xa8cc6c, paint: (q) => (q.t > 0.92 ? mix(0x3c48b8, 0x5058c8, q.r) : q.last ? mix(0xa4cc58, 0x90bc48, q.r) : mix(0x6cac34, 0x5a9a2c, q.r)) });
    for (let i = 0; i < 60; i++) B.blob(0.04 + 0.84 * rnd(i, 11), 0.82 * (rnd(i, 12) * 2 - 1), 0.0045 + 0.003 * rnd(i, 13), i % 3 ? 0xe0f08c : 0xf4f8c8, { sides: 5, sx: 1.6, seed: i, lift: 0.0025 });
    for (const [v, a, b] of [[0, 0.16, 0.36], [0.5, 0.2, 0.62], [-0.5, 0.24, 0.66], [0, 0.6, 0.88]]) B.streak([[a, v, 0.0008], [(a + b) / 2, v * 1.06, 0.003], [b, v * 0.8, 0.0008]], 0xd4ec7c, { sub: 4, lift: 0.0025 });
    horns(B, out, 0.12, 0.42, 0.125, 0.02, [0x6cac34, 0x4a52c0, 0x6c78d8, 0x343ca4]);
    plume(B, out, 0.46, GILL3, 0.036, [0x6cac34, 0x90c44c, 0x4850c0]);
    lips(B, out, 0.045, 0.013, [[0, 0x6cac34], [0.5, 0x4a52c0]]);
  },
  midoriryugu(out) {
    const B = loft(out, { ...LIMA, n: 20, foot: 1.14, sole: 0x2468c0, paint: (q) => (mix(0x12151a, 0x1c2128, q.r)) });
    const blue = 0x2c7ce4;
    for (const s of [-1, 1]) B.streak([[0.04, s * 0.92, 0.003], [0.2, s * 0.92, 0.0065], [0.5, s * 0.92, 0.0075], [0.8, s * 0.92, 0.0055], [0.98, s * 0.9, 0.002]], blue, { sub: 5, lift: 0.003 }); // 足の上面の縁条
    B.streak([[0.075, -0.95, 0.003], [0.03, -0.55, 0.0058], [0.018, 0, 0.0064], [0.03, 0.55, 0.0058], [0.075, 0.95, 0.003]], blue, { sub: 4, lift: 0.004 }); // 頭の前を縁取る線
    // 背の途切れる青い縦条
    for (const [v, a, b] of [[0.42, 0.17, 0.33], [0.46, 0.39, 0.56], [0.4, 0.61, 0.7], [-0.4, 0.15, 0.27], [-0.47, 0.32, 0.5], [-0.42, 0.55, 0.72], [0, 0.18, 0.3], [0, 0.34, 0.39]]) B.streak([[a, v, 0.0012], [(a + b) / 2, v * 1.07, 0.0052], [b, v * 0.96, 0.0012]], blue, { sub: 3, lift: 0.004 });
    // 尾の背の中央の縦条：後ろで輪になる
    B.streak([[0.6, 0, 0.001], [0.68, 0, 0.0055], [0.78, 0, 0.005]], blue, { sub: 3, lift: 0.004 });
    for (const s of [-1, 1]) B.streak([[0.78, 0, 0.004], [0.84, s * 0.42, 0.0036], [0.92, s * 0.4, 0.003], [0.97, 0, 0.002]], blue, { sub: 3, lift: 0.004 });
    horns(B, out, 0.12, 0.42, 0.12, 0.021, [0x14181e, 0x1c2228, 0x2a3a44, 0x0c0e12]);
    plume(B, out, 0.46, GILL3, 0.04, [0x2aa088, 0x1a2a30, 0x2c8a7c]);
    lips(B, out, 0.05, 0.014, [[0, 0x181c22], [0.5, blue]]);
  },
  akafuchiryugu(out) {
    const RED = 0xee4420;
    const B = loft(out, { ...LIMA, n: 20, foot: 1.14, sole: 0x5878d8, paint: (q) => (q.last ? mix(0x4a64cc, 0x5c7cdc, q.r) : q.t < 0.02 && q.k >= 2 ? mix(RED, 0xe03818, q.r) : mix(0x231430, 0x2e1c3e, q.r)) });
    // 緑の斑の縦列：前は融合して帯、後ろは大きな斑
    for (const v of [0, 0.36, -0.36, 0.72, -0.72]) {
      const a = 0.06 + 0.03 * Math.abs(v);
      B.streak([[a, v * 0.9, 0.002], [a + 0.09, v, 0.008], [a + 0.2, v, 0.009], [a + 0.27, v, 0.003]], 0x3cb83c, { sub: 3, lift: 0.003 });
      for (let i = 0; i < 7; i++) B.blob(a + 0.33 + 0.085 * i + 0.02 * rnd(i, v * 10), v, (0.018 - 0.0013 * i) * (0.85 + 0.3 * rnd(i, v * 9)), i % 2 ? 0x48c648 : 0x36b03a, { sides: 7, jag: 0.22, sx: 1.7, sz: 0.85, seed: i + v * 7, lift: 0.003 });
    }
    for (const s of [-1, 1]) B.streak([[0.04, s * 0.3, 0.003], [0.08, s * 0.54, 0.004], [0.3, s * 0.55, 0.0036], [0.6, s * 0.55, 0.003], [0.8, s * 0.5, 0.001]], RED, { sub: 4, lift: 0.0042 }); // 背のふち
    horns(B, out, 0.12, 0.38, 0.125, 0.022, [0x2e1c3e, RED, 0xf47a50, 0xd83018]);
    plume(B, out, 0.46, GILL3, 0.042, [RED, 0x2c1c3a, 0x3aa840]);
    lips(B, out, 0.05, 0.016, [[0, RED]]);
  },
  kannatsunozaya(out) {
    const BLACK = 0x16130f;
    const B = loft(out, { w: [[0, 0.055], [0.05, 0.08], [0.2, 0.084], [0.4, 0.094], [0.62, 0.075], [0.82, 0.038], [1, 0.004]], h: [[0, 0.06], [0.05, 0.11], [0.2, 0.14], [0.4, 0.17], [0.6, 0.135], [0.82, 0.062], [1, 0.008]], n: 19, foot: 1.12, sole: 0xf8d8a4, paint: (q) => mix(0xf6b862, 0xf2aa50, q.r) });
    const dot = (t, v, r, o = {}) => B.blob(t, v, r, BLACK, { sides: 7, jag: 0.12, seed: t * 40, lift: 0.0032, ...o });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 13; i++) dot(0.1 + 0.066 * i, s * 0.52 * (i > 8 ? 1 - (i - 8) * 0.21 : 1), 0.0095); // 背のふちの列。尾で1本に合わさる
      for (let i = 0; i < 14; i++) dot(0.06 + 0.064 * i, s * 0.9, 0.0068); // 足のふちの列
      for (let i = 0; i < 8; i++) dot(0.12 + 0.08 * i, s * (0.7 + 0.03 * (i % 2)), 0.006);
    }
    dot(0.13, 0, 0.018, { sx: 1.25 }); dot(0.24, 0, 0.02, { sx: 1.25 });
    for (let i = 0; i < 5; i++) dot(0.46 + 0.075 * i, (i % 2 ? 0.16 : -0.16) * (1 - i * 0.15), 0.0075);
    for (const s of [-1, 1]) {
      // 触角とさや：さやは卵形で、内側が開く
      const p = B.P(0.12, s * 0.5).add(V(0, -0.006, 0));
      const d = V(0.2, 1, s * 0.42).normalize();
      ridged(out, p, d, 0.15, 0.019, [0xf6b862, 0xf4b25a, 0xe89a3c, BLACK], { n: 6, sides: 5, stem: 0.26, taper: 0.55 });
      const o = V(-0.1, 0, s).normalize();
      const f = d.clone().cross(o).normalize();
      const at = (u, a) => p.clone().addScaledVector(d, 0.115 * u).addScaledVector(o, Math.cos(a) * 0.03 * Math.sin(Math.PI * (0.22 + 0.7 * u)) ** 0.7).addScaledVector(f, Math.sin(a) * 0.03 * Math.sin(Math.PI * (0.22 + 0.7 * u)) ** 0.7);
      const us = [0, 0.3, 0.62, 0.86, 1];
      const as = [-1.7, -0.85, 0, 0.85, 1.7];
      for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
        const hex = i === 3 ? BLACK : mix(0xf8c070, 0xf4b054, rnd(i, k));
        out.push([at(us[i], as[k]), at(us[i], as[k + 1]), at(us[i + 1], as[k]), hex], [at(us[i], as[k + 1]), at(us[i + 1], as[k + 1]), at(us[i + 1], as[k]), hex]);
      }
      // えらの外の突起：長い円筒形。黒い点と、黒い先
      const g = B.P(0.4, s * 0.45).add(V(0, -0.01, 0));
      const q = (u, up = 0.62) => g.clone().add(V(-0.26 * u, 0.34 * up * Math.sin(u * 1.75), s * (0.09 * u + 0.05 * u * u)));
      feeler(out, [q(0), q(0.35), q(0.7), q(1)], 0.02, 0.014, [[0, 0xf4b25a], [0.3, 0xf8c070], [0.86, BLACK]], { sides: 6, fat: (u) => 1 + 0.35 * Math.sin(u * 3) });
      for (const u of [0.32, 0.56]) { const c = q(u).add(V(0.004, 0.017, s * 0.013)); out.push([c.clone().add(V(0.012, 0.003, 0)), c.clone().add(V(0, 0, s * 0.01)), c.clone().add(V(-0.012, 0.003, 0)), BLACK], [c.clone().add(V(0.012, 0.003, 0)), c.clone().add(V(-0.012, 0.003, 0)), c.clone().add(V(0, 0.003, -s * 0.01)), BLACK]); }
    }
    plume(B, out, 0.37, [[0.8, 0, 0.12], [0.4, 0.7, 0.12], [-0.4, 0.55, 0.105], [0.4, -0.7, 0.12], [-0.4, -0.55, 0.105]], 0.03, [0xf4a84c, 0xf8c880, BLACK]);
    B.streak([[0.02, -0.7, 0.002], [0.012, 0, 0.004], [0.02, 0.7, 0.002]], 0xf8d49a, { sub: 3, lift: 0.004 });
  },
  shiroibara(out) {
    const B = loft(out, { w: [[0, 0.045], [0.05, 0.062], [0.2, 0.058], [0.4, 0.06], [0.6, 0.044], [0.8, 0.02], [1, 0.003]], h: [[0, 0.045], [0.05, 0.075], [0.2, 0.09], [0.4, 0.1], [0.6, 0.068], [0.8, 0.03], [1, 0.005]], n: 18, foot: 1.16, sole: 0xf6f2e2, paint: (q) => mix(0xfaf6e8, 0xf0ead4, q.r) });
    for (let i = 0; i < 36; i++) B.blob(0.03 + 0.92 * rnd(i, 21), 0.85 * (rnd(i, 22) * 2 - 1), 0.0045, 0xffffff, { sides: 5, sx: 1.4, seed: i });
    const club = (p, d, l, bend) => ceras(out, p, d, l, 0.0145, [[0, 0.62, 0xf4eeda], [0.4, 0.68, mix(0xfaf6e8, 0xf2ecd8, rnd(l * 90, 2))], [0.74, 1, 0xfdfaf0], [0.92, 0.72, 0xffffff], [1, 0, 0xffffff]], { sides: 5, bend });
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
      const u = i / 7;
      const a = 1.15 - 2.2 * u; // 前の突起は前へ、後ろの突起は後ろへ
      club(B.P(0.035 + 0.5 * u, s * 0.62).add(V(0, -0.005, 0)), V(Math.sin(a) * 0.8, 0.75, s * Math.cos(a) * 0.85).normalize(), 0.135 * (0.85 + 0.3 * rnd(i, s + 6)), V(-0.01, 0.022, 0));
    }
    club(B.P(0.29, 0).add(V(0, -0.005, 0)), V(0.05, 1, 0), 0.12, V(-0.015, 0, 0)); // 正中の1本
    horns(B, out, 0.12, 0.36, 0.15, 0.0155, [0xf6f0dc, 0xfdfaf0, 0xe8e0c8, 0xffffff], { n: 5, out: 0.2 });
    plume(B, out, 0.5, [[0.7, 0, 0.09], [0.25, 0.7, 0.09], [-0.5, 0.45, 0.085], [0.25, -0.7, 0.09], [-0.5, -0.45, 0.085]], 0.022, [0xf4ecd4, 0xffffff, 0xf0ead6]);
    for (const s of [-1, 1]) { const c = V(0.5, 0.022, s * 0.03); out.push([V(0.485, 0.03, s * 0.012), c.clone().add(V(0.035, -0.008, s * 0.012)), c.clone().add(V(0.005, -0.008, s * 0.045)), 0xfaf6e8], [V(0.485, 0.03, s * 0.012), c.clone().add(V(0.005, -0.008, s * 0.045)), V(0.465, 0.024, s * 0.05), 0xf2ecd8]); } // 葉の形の口触手
  },
  konekoumiushi(out) {
    const B = loft(out, { w: [[0, 0.07], [0.05, 0.1], [0.2, 0.12], [0.45, 0.13], [0.68, 0.095], [0.85, 0.045], [1, 0.005]], h: [[0, 0.055], [0.05, 0.095], [0.2, 0.13], [0.45, 0.155], [0.68, 0.11], [0.85, 0.05], [1, 0.008]], n: 18, foot: 1.18, sole: 0x8a6248, sec: [[0, 1], [0.42, 0.98], [0.72, 0.9], [0.84, 0.55], [0.92, 0.22]], paint: (q) => (q.last ? mix(0x7c5238, 0x6a4430, q.r) : mix(0x5c3826, 0x4c2e20, q.r)) });
    B.streak([[0.1, 0, 0.003], [0.3, 0, 0.0065], [0.52, 0, 0.004]], 0x7a4e34, { sub: 4, lift: 0.006 }); // 背の正中の低い隆起
    for (let i = 0; i < 13; i++) B.blob(0.1 + 0.055 * i, 0.36 * (i % 2 ? 1 : -1) * (0.5 + 0.7 * rnd(i, 32)), 0.0095 + 0.007 * rnd(i, 33), i % 3 ? 0xf4b428 : 0xf09424, { sides: 7, jag: 0.35, seed: i, sx: 1.2, lift: 0.0035 });
    for (let i = 0; i < 70; i++) B.blob(0.02 + 0.95 * rnd(i, 34), 0.95 * (rnd(i, 35) * 2 - 1), 0.0036, i % 2 ? 0xfaf6ea : 0xf4e8b8, { sides: 5, seed: i });
    // 外套のふち：持ち上がったひだ。橙黄の斑が並び、上の線は白い
    frill(B, out, 0.55, [0.03, 0.72], 18, 0.032, 0.022, (i) => (i % 3 === 1 ? 0xf4b428 : i % 3 === 2 ? 0x8a5c3e : 0x744830));
    for (const s of [-1, 1]) B.streak([[0.05, s * 0.5, 0.001], [0.25, s * 0.5, 0.0035], [0.5, s * 0.5, 0.0035], [0.7, s * 0.5, 0.001]], 0xf6f0e2, { sub: 4, lift: 0.004 }); // ひだの内側の白い線
    horns(B, out, 0.12, 0.36, 0.13, 0.021, [0x6a4430, 0x5a3826, 0x8c6248, 0xe8d8b0], { n: 6 });
    plume(B, out, 0.58, [[0.7, 0.25, 0.1], [0.7, -0.25, 0.1], [0, 0.8, 0.1], [0, -0.8, 0.1], [-0.6, 0.4, 0.09], [-0.6, -0.4, 0.09]], 0.026, [0x6a4430, 0x8c6248, 0x5a3826]);
    lips(B, out, 0.05, 0.017, [[0, 0x6a4430], [0.6, 0xc89a68]]);
  },
};
/** この作り方のフジタウミウシ類（id → 形） */
export const TAMBJA = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
