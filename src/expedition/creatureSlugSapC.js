import { V, mix, rnd, loft, ceras, feeler, rowsOf, eyes, finish } from './creatureSlugLoft.js';
import { fold, sheetDot } from './creatureSlugSheet.js';

/**
 * 嚢舌類（第22弾、2026-12-23、参照なし型）：イワヅタの上の殻のある2種と、アリモウミウシの仲間。全長1に正規化、+X が頭、y=0 が底。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　　 記載の形と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   ナギサノツユ Oxynoe viridis　　　　　　 草緑に濃い雲状の斑、褐色の細斑。側葉はふちが丸く、背で触れ合わない。側葉のふちと首に黒い輪の青い小点／上面に突起が多い／薄い卵形の殻／尾は長い（自切する）　尾の長さ 体の半分
 *   フリソデミドリガイ Lobiger viridis　　　草緑。頭・側足・尾に黄褐の小突起、側足2対が長く伸び、ふちはギザギザで先が巻いてこぶ状・桃色／触角の先は黄褐〜桃／殻に青い筋のある個体と無い個体　　　　　　　筋のある型を選んだ
 *   オオアリモ Costasiella formicaria　　　 黒アリに似る。黒、触角の間に白斑、突起の先は必ず白／突起は紡錘形で5〜7列・各3〜4本／足の前角は長くとがる触手状　　　　　　　　　　　6列
 */
/** 面に立つ小さな突起 */
const papilla = (B, out, t, v, l, r, a, b) => { const n = B.N(t, v); ceras(out, B.P(t, v).addScaledVector(n, -0.004), n.clone().add(V(0, 0.3, 0)), l, r, [[0, 1, a], [0.5, 0.8, a], [1, 0, b]], { sides: 4 }); };
/** 溝のある筒形の触角 */
const rolled = (B, out, t, v, l, r, cols, fx = 0.35) => [-1, 1].forEach((s) => { const p = B.P(t, s * v).add(V(0, -0.006, 0)); feeler(out, [p, p.clone().add(V(l * fx * 0.5, l * 0.45, s * l * 0.2)), p.clone().add(V(l * fx, l * 0.88, s * l * 0.5))], r, r * 0.8, cols, { sides: 6, fat: (u) => 0.85 + 0.35 * Math.sin(u * 2.6) }); });
/** 背の薄い殻：前後に長い卵形 */
const shellOf = (out, c, L, W, H, hexOf, m = 12) => {
  const at = (i, k) => { const [u, a] = [i / 8, -1.75 + (3.5 * k) / m]; const r = Math.sin(Math.PI * (0.04 + 0.92 * u)) ** 0.6; return V(c.x + L * (0.5 - u), c.y + H * r * Math.cos(a), W * r * Math.sin(a)); };
  for (let i = 0; i < 8; i++) for (let k = 0; k < m; k++) out.push([at(i, k), at(i, k + 1), at(i + 1, k), hexOf(i, k, 0)], [at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), hexOf(i, k, 1)]);
  return at;
};

const MAKE = {
  nagisanotsuyu(out) {
    const [G, D, L] = [0x74b43c, 0x4c8c2c, 0xa4d468];
    const B = loft(out, { w: [[0, 0.04], [0.05, 0.054], [0.16, 0.046], [0.28, 0.07], [0.42, 0.075], [0.54, 0.042], [0.75, 0.03], [0.92, 0.016], [1, 0.003]], h: [[0, 0.045], [0.05, 0.072], [0.16, 0.078], [0.28, 0.11], [0.42, 0.115], [0.54, 0.062], [0.75, 0.045], [0.92, 0.024], [1, 0.005]], n: 20, foot: 1.05, sole: 0xb8dc88, paint: (q) => mix(G, 0x64a432, q.r) });
    const c = B.P(0.35, 0).add(V(0, -0.045, 0));
    shellOf(out, c, 0.27, 0.088, 0.096, (i, k, h) => mix(0xd8ecb4, 0xc0e090, rnd(i * 13 + k, h))); // 側葉のあいだからのぞく殻
    for (let i = 0; i < 26; i++) B.blob(0.03 + 0.94 * rnd(i, 1), 0.8 * (rnd(i, 2) * 2 - 1), 0.009 + 0.007 * rnd(i, 3), D, { sides: 7, jag: 0.5, sx: 1.5, seed: i, lift: 0.0024 });
    const sides = fold(out, B, { t: [0.19, 0.53], v: 0.66, n: 14, fs: [0, 0.3, 0.62, 0.92, 1], reach: (u) => 0.158 * Math.sin(Math.PI * (0.06 + 0.88 * u)) ** 0.5, th: [0.85, -0.8], wave: (u, s) => 0.007 * Math.sin(u * 12 + s), hex: (k, u, s, h) => (k === 3 ? L : rnd(k * 7 + Math.floor(u * 9), s + 2) > 0.68 ? D : mix(G, 0x84c048, rnd(k + Math.floor(u * 30), s + h * 4))) });
    const eye = (put) => { put(0.0082, 0x16201c, 0.0032); put(0.0052, 0x3c9cf0, 0.0052); };
    sides.forEach((f, j) => {
      for (let i = 0; i < 8; i++) eye((r, hex, lift) => sheetDot(out, f, 0.1 + 0.115 * i, 0.8 - 0.1 * (i % 2), r, hex, { sides: 7, lift }));
      for (let i = 0; i < 12; i++) sheetDot(out, f, 0.08 + 0.84 * rnd(i, j + 7), 0.12 + 0.5 * rnd(i, j + 9), 0.0036, 0x7a4a20, { sides: 4 });
      // 側葉のふちの小さな突起
      for (let i = 0; i < 11; i++) { const p = f(0.06 + 0.088 * i, 0.98); ceras(out, p, V(0, 1, (j ? 1 : -1) * 0.3), 0.016, 0.0055, [[0, 1, G], [1, 0, 0xe8f4c8]], { sides: 4 }); }
    });
    for (const s of [-1, 1]) for (const [t, v] of [[0.13, 0.45], [0.17, 0.75]]) eye((r, hex, lift) => B.blob(t, s * v, r, hex, { sides: 7, jag: 0.05, lift }));
    for (let i = 0; i < 34; i++) { const t = i < 24 ? 0.56 + 0.4 * rnd(i, 21) : 0.03 + 0.15 * rnd(i, 21); papilla(B, out, t, 0.75 * (rnd(i, 22) * 2 - 1), 0.02 + 0.012 * rnd(i, 23), 0.0062, G, 0xe8f4c8); }
    eyes(B, 0.125, 0.4, 0.0062);
    rolled(B, out, 0.07, 0.5, 0.11, 0.0155, [[0, G], [0.55, 0x8cc850], [0.86, 0xb4dc80]]);
  },
  furisodemidori(out) {
    const [G, D, YB, PK] = [0x6cb438, 0x54982c, 0xc89c3c, 0xf088a4];
    const B = loft(out, { w: [[0, 0.042], [0.05, 0.056], [0.16, 0.048], [0.3, 0.068], [0.46, 0.066], [0.6, 0.04], [0.8, 0.026], [1, 0.003]], h: [[0, 0.045], [0.05, 0.075], [0.16, 0.08], [0.3, 0.105], [0.46, 0.1], [0.6, 0.06], [0.8, 0.036], [1, 0.005]], n: 19, foot: 1.05, sole: 0xacd87c, paint: (q) => mix(G, 0x5ca430, q.r) });
    // 殻：緑の体が透ける。青い筋が前後に走る
    const c = B.P(0.38, 0).add(V(0, -0.04, 0));
    const at = shellOf(out, c, 0.33, 0.1, 0.105, (i, k, h) => mix(0xb4e07c, 0x98d060, rnd(i * 13 + k, h)), 14);
    for (let k = 2; k <= 12; k += 2) for (let i = 1; i < 7; i++) { const lift = V(0, 0.0035, 0); const [p, q] = [at(i, k).add(lift), at(i + 1, k).add(lift)]; const w = V(0, 0.001, 0.0024); out.push([p.clone().add(w), p.clone().sub(w), q.clone().add(w), 0x2c8cd8], [p.clone().sub(w), q.clone().sub(w), q.clone().add(w), 0x2c8cd8]); }
    // 振り袖：長く伸びた2対の側足。ふちはギザギザで、先は巻いてこぶになる
    for (const s of [-1, 1]) for (const [t, fx, l] of [[0.24, 0.5, 0.3], [0.5, -0.62, 0.27]]) {
      const o = B.P(t, s * 0.62);
      const d = V(fx, 0.62, s).normalize();
      const w = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
      const n = 9;
      const spine = (u) => o.clone().addScaledVector(d, l * u).add(V(-0.03 * u * u * Math.sign(fx), 0.05 * u * u, 0));
      const half = (u, i) => 0.03 * (0.75 + 0.35 * Math.sin(u * 3)) * (i % 2 ? 1.35 : 0.8); // ギザギザ
      for (let i = 0; i < n; i++) {
        const [a, b] = [i / n, (i + 1) / n];
        const [pa, pb] = [spine(a), spine(b)];
        for (const e of [-1, 1]) {
          const [qa, qb] = [pa.clone().addScaledVector(w, e * half(a, i)).add(V(0, 0.012 * Math.sin(i * 2 + e), 0)), pb.clone().addScaledVector(w, e * half(b, i + 1)).add(V(0, 0.012 * Math.sin((i + 1) * 2 + e), 0))];
          const hex = i > 6 ? mix(G, YB, 0.6) : mix(G, D, rnd(i, e + s));
          out.push([pa, qa, pb, hex], [qa, qb, pb, mix(hex, 0x9cd060, 0.35)]);
          if (i % 2 === 0 && i > 0) ceras(out, qa, V(0, 0.8, 0).addScaledVector(w, e * 0.5), 0.02, 0.011, [[0, 0.7, G], [0.5, 1, mix(YB, PK, 0.6)], [1, 0, PK]], { sides: 5 }); // 巻いたこぶ
        }
      }
      ceras(out, spine(0.97), d.clone().add(V(0, 0.5, 0)), 0.04, 0.02, [[0, 0.7, YB], [0.45, 1, PK], [1, 0, 0xf8b4c4]], { sides: 6 });
    }
    for (let i = 0; i < 34; i++) { const t = i < 20 ? 0.6 + 0.36 * rnd(i, 21) : 0.03 + 0.17 * rnd(i, 21); papilla(B, out, t, 0.8 * (rnd(i, 22) * 2 - 1), 0.016 + 0.008 * rnd(i, 23), 0.006, YB, 0xe4c878); }
    eyes(B, 0.125, 0.4, 0.0062);
    rolled(B, out, 0.07, 0.5, 0.11, 0.015, [[0, G], [0.6, 0x8cc850], [0.86, PK]]);
  },
  ooarimo(out) {
    const [K, W] = [0x16161c, 0xfbfbf8];
    const B = loft(out, { w: [[0, 0.042], [0.05, 0.056], [0.13, 0.046], [0.4, 0.058], [0.65, 0.042], [0.85, 0.018], [1, 0.002]], h: [[0, 0.05], [0.05, 0.075], [0.13, 0.072], [0.4, 0.082], [0.65, 0.06], [0.85, 0.026], [1, 0.004]], n: 15, foot: 1.12, sole: 0xe4e4e0, paint: (q) => mix(K, 0x24242c, q.r) });
    B.blob(0.06, 0, 0.021, W, { sides: 9, jag: 0.12, sx: 1.25, lift: 0.0035 }); // 触角の間の白斑
    B.streak([[0.17, 0, 0.004], [0.24, 0, 0.0095], [0.4, 0, 0.0085], [0.5, 0, 0.002]], 0x34343e, { sub: 3, lift: 0.0055 }); // 細長い心嚢の隆起
    for (const s of [-1, 1]) {
      const p = B.P(0.085, s * 0.5);
      feeler(out, [p, p.clone().add(V(0.018, 0.085, s * 0.028)), p.clone().add(V(0.022, 0.175, s * 0.068))], 0.0115, 0.0062, [[0, 0x202028], [0.3, K]], { sides: 5 });
      feeler(out, [V(0.485, 0.02, s * 0.03), V(0.49, 0.018, s * 0.075), V(0.465, 0.012, s * 0.12)], 0.0095, 0.004, [[0, 0x202028], [0.7, 0x5c5c66]], { sides: 4 });
      B.blob(0.13, s * 0.34, 0.0052, 0x8c8c98, { sides: 6, jag: 0, lift: 0.003 }); // 目のまわりの淡い所
    }
    eyes(B, 0.13, 0.34, 0.0036);
    rowsOf(B, [[0.28, 3, 0.82], [0.175, 4, 1], [0.07, 4, 1.1], [-0.035, 4, 1.06], [-0.14, 4, 0.9], [-0.24, 3, 0.66]], { v: [0.24, 0.78], th: [0.16, 1.3], lean: [0, 0.85], taper: 0.24, arch: 0.02 }, (o, d, k, q) => {
      const c = mix(K, 0x282830, q.r);
      ceras(out, o, d, 0.165 * k, 0.0275 * k ** 0.6, [[0, 0.42, c], [0.3, 0.95, c], [0.6, 1, mix(c, 0x3a3a46, 0.4)], [0.84, 0.6, c], [1, 0, W]], { sides: 5, bend: V(0, 0.08, 0) });
      ceras(out, o.clone().addScaledVector(d, 0.165 * k * 0.8).add(V(0, 0.165 * k * 0.05, 0)), d, 0.165 * k * 0.24, 0.0275 * k ** 0.6 * 0.72, [[0, 0.92, W], [0.4, 0.75, W], [1, 0, W]], { sides: 5 });
    });
  },
};
/** 嚢舌類（id → 形） */
export const SAP_C = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
