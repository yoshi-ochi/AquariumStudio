import { V, mix, rnd, loft, ceras, feeler, eyes, finish } from './creatureSlugLoft.js';
import { ridged } from './creatureSlugMantleParts.js';

/**
 * 葉のような平たい突起・背のふちを囲む突起をもつ種（第15弾、2026-12-23、参照なし型）。全長1に正規化、+X が頭、y=0 が底。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   オオコノハミノ Phyllodesmium longicirrum　黄みの体に褐色の丸い小斑。平たい葉状の突起が左右対称に 8〜9 列、内側の2本が最大で体長のほぼ半分。基部で締まり先はやや尖る（各列 4 本は間引き）
 *   ショウジョウ Madrella ferruginosa　　　　 暗褐〜赤褐に白い細点と斑。外套のふちから細長い突起が多数、ふだんは巻き、基部は黒い。触角は半分より先がふくらみ粒状の突起、先は細い棒（突起 片側 20×2 列は推定）
 *   アケボノ Dirona pellucida　　　　　　　　橙〜赤橙に白い細点。先細りの紡錘形の突起が密で、ふちに白い線、先は白く尖る（突起 片側 11・9・7 は推定）
 */
/** 平たい葉：両面、中央に稜、ふちに別の色。face は葉の表の向き、bow は反り */
export function blade(out, base, dir, face, len, w, [body, light, edge], { bow = 0.12, seed = 0, spots = null } = {}) {
  const d = dir.clone().normalize();
  const f = face.clone().addScaledVector(d, -face.dot(d)).normalize();
  const z = d.clone().cross(f).normalize();
  const us = [0, 0.18, 0.42, 0.68, 0.88, 1];
  const ws = [0.22, 0.62, 1, 0.86, 0.42, 0];
  const at = (i, k, lift = 0) => base.clone().addScaledVector(d, len * us[i]).addScaledVector(z, w * ws[i] * k).addScaledVector(f, len * bow * us[i] ** 2 + w * 0.22 * ws[i] * (1 - Math.abs(k)) + lift);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (const [a, b, hex] of [[0, 0.74, 0], [0.74, 1, 1]]) {
    const c = hex ? edge : mix(body, light, 0.25 * i * 0.6 + 0.4 * rnd(i, seed + s));
    out.push([at(i, a * s), at(i, b * s), at(i + 1, a * s), c]);
    if (i < 4) out.push([at(i, b * s), at(i + 1, b * s), at(i + 1, a * s), c]);
  }
  if (spots) for (let i = 0; i < 4; i++) { // 両面に見える小斑
    const [u, k] = [1 + (i % 3) + 0.4, i % 2 ? 0.34 : -0.34];
    const i0 = Math.floor(u);
    for (const l of [0.003, -0.003]) { const c = at(i0, k, l).lerp(at(i0 + 1, k, l), u - i0); const r = w * 0.15; out.push([c.clone().addScaledVector(d, r * 1.4), c.clone().addScaledVector(z, r), c.clone().addScaledVector(z, -r), spots], [c.clone().addScaledVector(d, -r * 1.4), c.clone().addScaledVector(z, r), c.clone().addScaledVector(z, -r), spots]); }
  }
}
/** 背のふちを囲む突起の並び：前は前へ、後ろは後ろへ開く。put(基部, 向き, 外向き, 情報) */
const around = (B, rows, put) => rows.forEach(({ n, v, a, from = 0.03, to = 0.95 }, j) => {
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const u = (i + (j % 2) * 0.5) / (n - 0.5);
    const t = Math.min(0.97, from + (to - from) * u);
    const turn = 1.35 - 2.6 * u;
    const th = a + 0.25 * (rnd(i, j + s + 5) - 0.5);
    const side = V(Math.sin(turn), 0, s * Math.cos(turn));
    put(B.P(t, s * v).addScaledVector(B.N(t, s * v), -0.006), V(0, Math.cos(th), 0).addScaledVector(side, Math.sin(th)), side, { i, j, s, u, r: rnd(i * 3 + j, s + 11) });
  }
});
const BODY = { x0: 0.42, x1: -0.5, w: [[0, 0.06], [0.06, 0.1], [0.25, 0.122], [0.5, 0.125], [0.75, 0.085], [0.92, 0.035], [1, 0.004]], h: [[0, 0.045], [0.06, 0.08], [0.25, 0.11], [0.5, 0.115], [0.75, 0.075], [0.92, 0.03], [1, 0.006]], foot: 1.08, n: 18 };

const MAKE = {
  ookonohamino(out) {
    const [Y, BR] = [0xe4d294, 0x7a5a2c];
    const B = loft(out, { ...BODY, x0: 0.4, w: [[0, 0.03], [0.05, 0.06], [0.18, 0.07], [0.45, 0.084], [0.72, 0.06], [0.9, 0.024], [1, 0.003]], h: [[0, 0.03], [0.05, 0.062], [0.18, 0.076], [0.45, 0.09], [0.72, 0.06], [0.9, 0.024], [1, 0.004]], sole: 0xeadcac, paint: (q) => (q.k < 2 ? mix(0xf0e4b4, 0xe6d69c, q.r) : mix(Y, 0xd6c280, q.r)) });
    for (let i = 0; i < 50; i++) B.blob(0.03 + 0.9 * rnd(i, 1), 0.85 * (rnd(i, 2) * 2 - 1), 0.0062, BR, { sides: 6, jag: 0.15, seed: i });
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) for (let j = 0; j < 4; j++) {
      const t = 0.2 + 0.088 * i + 0.012 * j;
      const k = [0.75, 0.92, 1, 1.02, 1, 0.92, 0.8, 0.64, 0.46][i] * [1, 0.8, 0.58, 0.38][j];
      const a = 0.4 + 0.27 * j + 0.12 * (rnd(i, j + s) - 0.5);
      const lean = -0.25 + 0.14 * i + 0.2 * (rnd(i, j + s + 4) - 0.5);
      const dir = V(-Math.sin(lean), Math.cos(a) * Math.cos(lean), s * Math.sin(a) * Math.cos(lean));
      blade(out, B.P(t, s * (0.3 + 0.17 * j)), dir, V(0.75, -0.2, s * 0.5), 0.36 * k, 0.043 * (0.45 + 0.55 * k), [0xb89a58, 0xd8c284, 0xeedfae], { bow: -0.1, seed: i * 5 + j, spots: j < 2 ? BR : null });
    }
    for (const s of [-1, 1]) {
      feeler(out, [B.P(0.11, s * 0.35), B.P(0.11, s * 0.35).add(V(0.02, 0.07, s * 0.03)), B.P(0.11, s * 0.35).add(V(0.025, 0.135, s * 0.055))], 0.0145, 0.006, [[0, Y], [0.7, 0xf4ecc8]], { sides: 5 });
      feeler(out, [V(0.39, 0.035, s * 0.03), V(0.45, 0.04, s * 0.09), V(0.47, 0.045, s * 0.17)], 0.0145, 0.005, [[0, Y], [0.6, 0xf4ecc8]], { sides: 5 });
      feeler(out, [V(0.36, 0.012, s * 0.05), V(0.37, 0.012, s * 0.08), V(0.35, 0.012, s * 0.11)], 0.01, 0.004, [[0, Y]], { sides: 4 });
    }
  },
  shojoumiushi(out) {
    const [R, K] = [0x8a3422, 0x1e1210];
    const B = loft(out, { ...BODY, w: BODY.w.map(([t, w]) => [t, w * 1.08]), h: BODY.h.map(([t, h]) => [t, h * 0.85]), sole: 0xb86a50, paint: (q) => (q.last ? mix(0xa84c34, 0x98402a, q.r) : mix(R, 0x742a1c, q.r)) });
    for (let i = 0; i < 46; i++) B.blob(0.06 + 0.84 * rnd(i, 1), 0.6 * (rnd(i, 2) * 2 - 1), i % 5 ? 0.0046 : 0.0115, 0xf8ece0, { sides: i % 5 ? 5 : 7, jag: 0.4, seed: i });
    around(B, [{ n: 20, v: 0.74, a: 1.2 }, { n: 17, v: 0.62, a: 0.75 }], (p, d, side, q) => {
      const l = (0.15 + 0.03 * q.r) * (q.j ? 1 : 0.85) * (q.u > 0.85 ? 0.8 : 1);
      const at = (x, y) => p.clone().addScaledVector(d, l * x).addScaledVector(side, -l * y).add(V(0, l * y * 0.4, 0));
      feeler(out, [p, at(0.45, 0), at(0.85, 0.06), at(1, 0.3), at(0.82, 0.46)], 0.0105, 0.0052, [[0, K], [0.16, mix(R, 0xb04c30, q.r)], [0.7, 0xc86a48]], { sides: 3 }); // 先が内へ巻く
    });
    for (const s of [-1, 1]) {
      const p = B.P(0.1, s * 0.3).add(V(0, -0.005, 0));
      const d = V(0.25, 1, s * 0.3).normalize();
      ceras(out, p, d, 0.15, 0.0185, [[0, 0.6, R], [0.4, 0.62, R], [0.6, 1.05, 0x9c4028], [0.76, 0.8, 0xa84c34], [0.84, 0.3, 0xc88064], [1, 0, 0xf0d8c4]], { sides: 6 });
      for (let i = 0; i < 9; i++) { const a = i * 2.4; const c = p.clone().addScaledVector(d, 0.15 * (0.5 + 0.03 * i)); ceras(out, c.clone().add(V(Math.cos(a) * 0.014, 0, Math.sin(a) * 0.014)), V(Math.cos(a), 0.5, Math.sin(a)), 0.016, 0.005, [[0, 1, 0xb85c40], [1, 0, 0xe4a888]], { sides: 3 }); } // 粒状の突起
    }
    eyes(B, 0.07, 0.42, 0.005);
  },
  akebonoumiushi(out) {
    const [OR, L] = [0xf0702c, 0xf89c5c];
    const B = loft(out, { ...BODY, sole: 0xf4a474, paint: (q) => mix(OR, 0xe46020, q.r) });
    for (let i = 0; i < 80; i++) B.blob(0.02 + 0.95 * rnd(i, 1), 0.85 * (rnd(i, 2) * 2 - 1), 0.0048, 0xffffff, { sides: 5, seed: i });
    around(B, [{ n: 11, v: 0.8, a: 1.15 }, { n: 9, v: 0.62, a: 0.72, from: 0.1, to: 0.9 }, { n: 7, v: 0.42, a: 0.32, from: 0.18, to: 0.8 }], (p, d, side, q) => {
      const l = 0.19 * [0.78, 1, 0.95][q.j] * (0.86 + 0.28 * q.r) * (q.u > 0.85 || q.u < 0.08 ? 0.78 : 1);
      blade(out, p, d, side, l, 0.034 * (0.8 + 0.3 * q.r), [OR, L, 0xffffff], { bow: 0.08, seed: q.i * 3 + q.j });
    });
    for (const s of [-1, 1]) {
      ridged(out, B.P(0.09, s * 0.3).add(V(0, -0.005, 0)), V(0.25, 1, s * 0.28).normalize(), 0.12, 0.019, [OR, 0xe8641c, 0xf8a870, 0xffffff], { n: 6, sides: 5, stem: 0.26 });
      feeler(out, [V(0.41, 0.035, s * 0.05), V(0.455, 0.03, s * 0.09), V(0.46, 0.026, s * 0.135)], 0.0165, 0.007, [[0, OR], [0.75, 0xffffff]], { sides: 5 });
    }
  },
};
export const BLADE = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
