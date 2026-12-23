import { V, mix, loft, feeler, ceras, rowsOf, eyes, finish, rnd } from './creatureSlugLoft.js';
import { fold, sheetLine, sheetDot } from './creatureSlugSheet.js';

/**
 * 嚢舌類（第9弾、2026-12-23、参照なし型）：海藻の汁を吸う種。全長1に正規化、+X が頭、y=0 が底。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   ウサギモ Costasiella usagi　　　頭と尾は無色透明、触角は黒／中央の突起は灰色・外側は黒、すべて白い先端の先がさらに黒い／約10列／足の裏は白
 *   クサイロモ C. paweli　　　　　　大きく隣り合う眼、長い触角は黒〜暗青／緑のふくらんだ突起が約10列、先は白、黒い細点／眼の後ろに暗色の紋（前は星形・後ろは細長い）
 *   テントウ Stiliger aureomarginatus 体と突起は黒〜暗青緑、突起の先に黄・橙の細点が密、その下に白い細点／触角は青・基部だけ白／尾は半透明に青い細点
 *   タマミル Sacoproteus smaragdinus　鮮やかな草緑、触角は耳形、口触手なし／突起は長い紡錘形〜円錐形で白い細点（海ぶどうにそっくり）
 *   クロミドリ Elysia atroviridis　　深緑に白い細点／側足のふちは細い白〜黄の線でゆるく波打つ／触角は黒みを帯びる
 *   コノハミドリ E. marginata　　　　オリーブ緑に黒と白の斑／側足は広げると長い心臓形、ふちは橙・白・黒の三重／触角の先は橙／内側に淡い線（左3・右2）
 * 推定：突起の数は、列の記載に合わせて見える大きさに間引いた（ウサギモ 42・クサイロモ 48・テントウ 36・タマミル 46）。体の幅と高さ
 */

/** 突起の外の面に、根元から先への縦の線を引く */
const stripe = (out, base, dir, len, r, side, hex, u1 = 0.72) => {
  const n = side.clone().addScaledVector(dir, -side.dot(dir)).normalize();
  const w = n.clone().cross(dir).multiplyScalar(0.0022);
  const p = (u, k) => base.clone().addScaledVector(dir, len * u).addScaledVector(n, r * k + 0.001);
  out.push([p(0.12, 0.72).add(w), p(0.12, 0.72).sub(w), p(0.45, 1.02).add(w), hex], [p(0.12, 0.72).sub(w), p(0.45, 1.02).sub(w), p(0.45, 1.02).add(w), hex], [p(0.45, 1.02).add(w), p(0.45, 1.02).sub(w), p(u1, 0.8), hex]);
};
/** 突起の面の細かい点 */
const speck = (out, base, dir, len, r, side, u, k, hex, w = 0.0028) => {
  const n = side.clone().addScaledVector(dir, -side.dot(dir)).normalize();
  const o = base.clone().addScaledVector(dir, len * u).addScaledVector(n, r * k + 0.0015);
  const x = n.clone().cross(dir).multiplyScalar(w);
  out.push([o.clone().add(x), o.clone().sub(x), o.clone().addScaledVector(dir, w * 1.7), hex]);
};

const COSTA = { w: [[0, 0.042], [0.05, 0.056], [0.14, 0.05], [0.4, 0.062], [0.65, 0.046], [0.85, 0.02], [1, 0.002]], h: [[0, 0.05], [0.05, 0.075], [0.14, 0.075], [0.4, 0.085], [0.65, 0.062], [0.85, 0.028], [1, 0.004]] };
const eye2 = (out, B, t, z, r) => [-1, 1].forEach((s) => {
  const c = B.P(t, 0).add(V(0, -0.002, s * z));
  ceras(out, c, V(0.25, 1, s * 0.25), r * 1.5, r, [[0, 1, 0x0c0c10], [0.55, 0.85, 0x0c0c10], [1, 0, 0x0c0c10]], { sides: 6 });
  out.push([c.clone().add(V(0.004, r * 1.45, s * 0.001)), c.clone().add(V(0.008, r * 1.25, s * 0.004)), c.clone().add(V(0.01, r * 1.2, -s * 0.001)), 0xffffff]); // 目の光
});

const MAKE = {
  usagimo(out) {
    const B = loft(out, { ...COSTA, n: 14, foot: 1.15, sole: 0xffffff, paint: (q) => (q.t < 0.2 || q.t > 0.8 ? mix(0xeef2f2, 0xdde6e8, q.r) : mix(0xb8c0c4, 0xa4aeb4, q.r)) });
    eye2(out, B, 0.105, 0.017, 0.0125);
    for (const s of [-1, 1]) {
      const p = B.P(0.085, s * 0.45);
      feeler(out, [p, p.clone().add(V(0.012, 0.09, s * 0.024)), p.clone().add(V(0.004, 0.185, s * 0.055))], 0.0115, 0.0065, [[0, 0x30343a], [0.2, 0x101216]], { sides: 5 });
      feeler(out, [V(0.49, 0.02, s * 0.03), V(0.485, 0.018, s * 0.065), V(0.465, 0.014, s * 0.09)], 0.009, 0.005, [[0, 0xe6ecee]], { sides: 4 }); // 触手形の足前角
    }
    rowsOf(B, [[0.29, 3, 0.8], [0.2, 3, 0.96], [0.11, 3, 1.06], [0.02, 3, 1.08], [-0.07, 3, 1], [-0.16, 3, 0.86], [-0.25, 3, 0.66]], { v: [0.18, 0.72], th: [0.16, 1.25], lean: [-0.1, 0.75], taper: 0.28 }, (o, d, k, q) => {
      const base = q.j === 0 ? mix(0x9aa4aa, 0x88939a, q.r) : mix(0x24282e, 0x15181c, q.r);
      const [l, r] = [0.165 * k, 0.0235 * k ** 0.6];
      ceras(out, o, d, l, r, [[0, 0.45, base], [0.32, 1, base], [0.66, 0.92, base], [0.86, 0.6, 0xf8fafa], [1, 0, 0x14161a]], { sides: 5, bend: V(0, 0.08, 0) });
      const side = V(0.2, 0.2, q.s);
      stripe(out, o, d, l, r, side, q.j === 0 ? 0xe4eaec : 0x8c979e);
      stripe(out, o, d, l, r, V(0.9, 0.3, q.s * 0.4), q.j === 0 ? 0xe4eaec : 0x8c979e, 0.62);
    });
  },
  kusairomo(out) {
    const DARK = 0x1c2434;
    const B = loft(out, { ...COSTA, n: 14, foot: 1.15, sole: 0xffffff, paint: (q) => (q.t < 0.02 ? DARK : q.t < 0.22 || q.t > 0.78 ? mix(0xfafaf2, 0xeef2e6, q.r) : mix(0xd4e4b0, 0xc4d89c, q.r)) });
    eye2(out, B, 0.105, 0.0155, 0.0125);
    B.blob(0.145, 0, 0.0125, DARK, { sides: 9, jag: 0.6, seed: 4, lift: 0.003 }); // 眼の後ろの星形の紋
    B.streak([[0.165, 0, 0.002], [0.2, 0, 0.0058], [0.26, 0, 0.001]], DARK, { sub: 3, lift: 0.003 });
    B.streak([[0.03, -0.8, 0.002], [0.02, 0, 0.004], [0.03, 0.8, 0.002]], DARK, { sub: 3, lift: 0.002 });
    for (const s of [-1, 1]) {
      const p = B.P(0.085, s * 0.45);
      feeler(out, [p, p.clone().add(V(0.022, 0.1, s * 0.02)), p.clone().add(V(0.02, 0.215, s * 0.05))], 0.0125, 0.007, [[0, 0xe8ece4], [0.14, 0x223050], [0.4, 0x151b2c]], { sides: 5 });
      feeler(out, [V(0.49, 0.02, s * 0.03), V(0.485, 0.018, s * 0.07), V(0.46, 0.014, s * 0.1)], 0.0095, 0.005, [[0, 0xf6f8ee]], { sides: 4 });
    }
    rowsOf(B, [[0.28, 3, 0.74], [0.2, 3, 0.92], [0.12, 3, 1.05], [0.04, 3, 1.1], [-0.04, 3, 1.08], [-0.12, 3, 0.98], [-0.2, 3, 0.82], [-0.27, 3, 0.62]], { v: [0.18, 0.74], th: [0.14, 1.28], lean: [-0.2, 0.85], taper: 0.22 }, (o, d, k, q) => {
      const g = mix(0x58b43c, 0x3f9a30, q.r);
      const [l, r] = [0.15 * k, 0.034 * k ** 0.7];
      ceras(out, o, d, l, r, [[0, 0.42, mix(g, 0xd4e4b0, 0.4)], [0.3, 0.95, g], [0.62, 1, g], [0.86, 0.6, mix(g, 0xc8ec8c, 0.4)], [1, 0, 0xffffff]], { sides: 5, bend: V(0, 0.1, 0) });
      for (let i = 0; i < 4; i++) speck(out, o, d, l, r, V(rnd(i, q.i) * 1.6 - 0.5, 0.5, q.s * (0.3 + rnd(i, q.j + 4))), 0.28 + 0.15 * i, 1.02, 0x14200f, 0.0026);
    });
  },
  tentoumiushi(out) {
    const B = loft(out, { w: [[0, 0.045], [0.05, 0.06], [0.15, 0.052], [0.4, 0.07], [0.62, 0.052], [0.82, 0.024], [1, 0.002]], h: [[0, 0.05], [0.05, 0.08], [0.15, 0.082], [0.4, 0.095], [0.62, 0.07], [0.82, 0.032], [1, 0.004]], n: 15, foot: 1.12, sole: 0x3c5458, paint: (q) => (q.t > 0.8 ? mix(0x9cb4bc, 0x84a0aa, q.r) : mix(0x16262c, 0x0f1c22, q.r)) });
    for (let i = 0; i < 14; i++) B.blob(0.8 + 0.17 * rnd(i, 41), 0.7 * (rnd(i, 42) * 2 - 1), 0.0036, 0x2c6cc0, { sides: 5, seed: i });
    eyes(B, 0.12, 0.42, 0.0062, 0xe8f0f0); eyes(B, 0.12, 0.42, 0.0042);
    for (const s of [-1, 1]) {
      const p = B.P(0.08, s * 0.48);
      feeler(out, [p, p.clone().add(V(0.03, 0.055, s * 0.025)), p.clone().add(V(0.045, 0.13, s * 0.06))], 0.0125, 0.007, [[0, 0xf4f8f8], [0.24, 0x2858b8], [0.8, 0x3c78d8]], { sides: 5 });
    }
    rowsOf(B, [[0.27, 3, 0.8], [0.17, 3, 1], [0.07, 3, 1.1], [-0.03, 3, 1.05], [-0.13, 3, 0.88], [-0.22, 3, 0.64]], { v: [0.18, 0.74], th: [0.18, 1.3], lean: [-0.15, 0.8], taper: 0.25 }, (o, d, k, q) => {
      const g = mix(0x15303a, 0x0e2028, q.r);
      const [l, r] = [0.155 * k, 0.04 * k ** 0.7];
      ceras(out, o, d, l, r, [[0, 0.4, g], [0.3, 0.95, g], [0.62, 1, mix(g, 0x1c4450, 0.4)], [0.82, 0.68, g], [0.93, 0.34, 0xf2b01c], [1, 0, 0xf8cc30]], { sides: 5 });
      for (let i = 0; i < 4; i++) { const w = V(Math.cos(i * 1.6 + q.r), 0.4, q.s * (0.4 + Math.sin(i * 1.6 + q.r))); speck(out, o, d, l, r, w, 0.76, 0.78, i % 2 ? 0xf08c1c : 0xf8c828, 0.0034); if (i < 2) speck(out, o, d, l, r, w, 0.6, 1.0, 0xf4f8f8, 0.0024); }
    });
  },
  tamamiru(out) {
    const B = loft(out, { w: [[0, 0.05], [0.05, 0.068], [0.16, 0.064], [0.4, 0.085], [0.62, 0.068], [0.82, 0.034], [1, 0.003]], h: [[0, 0.055], [0.05, 0.085], [0.16, 0.09], [0.4, 0.105], [0.62, 0.08], [0.82, 0.04], [1, 0.005]], n: 15, foot: 1.12, sole: 0xb4d880, paint: (q) => mix(0x74bc34, 0x62a82a, q.r) });
    eyes(B, 0.13, 0.42, 0.0065);
    const heart = B.P(0.21, 0); // 心嚢：小さな卵形のふくらみ
    ceras(out, heart.clone().add(V(0.02, -0.006, 0)), V(-1, 0.1, 0), 0.055, 0.02, [[0, 0.3, 0x9cd45c], [0.4, 1, 0xa8dc68], [1, 0, 0x9cd45c]], { sides: 6 });
    for (const s of [-1, 1]) { // 耳形の触角：外の面に縦の溝
      const p = B.P(0.075, s * 0.5);
      feeler(out, [p, p.clone().add(V(0.03, 0.05, s * 0.03)), p.clone().add(V(0.04, 0.12, s * 0.07))], 0.016, 0.011, [[0, 0x74bc34], [0.6, 0x90d04c]], { sides: 6, fat: (u) => 0.85 + 0.5 * Math.sin(u * 2.8) });
      const g = (u) => p.clone().add(V(0.004 + 0.036 * u, 0.02 + 0.085 * u, s * (0.021 + 0.055 * u)));
      out.push([g(0.1), g(0.55).add(V(0.004, 0, 0)), g(0.55).add(V(-0.004, 0, 0)), 0x3c7c1c], [g(0.55).add(V(0.004, 0, 0)), g(1), g(0.55).add(V(-0.004, 0, 0)), 0x3c7c1c]);
    }
    rowsOf(B, [[0.27, 3, 0.72], [0.19, 4, 0.94], [0.1, 4, 1.1], [0.01, 4, 1.14], [-0.08, 3, 1.05], [-0.17, 3, 0.86], [-0.26, 2, 0.64]], { v: [0.12, 0.76], th: [0.1, 1.32], lean: [-0.25, 0.9], taper: 0.2, jit: 0.24 }, (o, d, k, q) => {
      const g = mix(0x7ccc38, 0x5cb028, q.r);
      const [l, r] = [0.165 * k * (0.85 + 0.35 * rnd(q.i, q.j + 3)), 0.041 * k ** 0.6];
      ceras(out, o, d, l, r, [[0, 0.26, mix(g, 0xd4eca8, 0.35)], [0.3, 0.72, g], [0.62, 1, g], [0.84, 0.82, mix(g, 0xb8ec78, 0.35)], [1, 0, mix(g, 0xd8f8a4, 0.5)]], { sides: 6 });
      for (let i = 0; i < 3; i++) speck(out, o, d, l, r, V(rnd(i, q.i) * 1.8 - 0.6, 0.5, q.s * (0.3 + rnd(i, q.j + 4))), 0.42 + 0.17 * i, i === 2 ? 0.95 : 1.02, 0xf0fcdc, 0.0026);
    });
  },
  kuromidorigai(out) {
    const G = 0x1f5a30;
    const B = loft(out, { w: [[0, 0.05], [0.05, 0.066], [0.16, 0.058], [0.4, 0.078], [0.7, 0.05], [1, 0.004]], h: [[0, 0.055], [0.05, 0.085], [0.16, 0.095], [0.4, 0.105], [0.7, 0.06], [1, 0.006]], n: 16, foot: 1.08, sole: 0x3c7c48, paint: (q) => mix(G, 0x174a26, q.r) });
    eyes(B, 0.13, 0.5, 0.0055);
    for (let i = 0; i < 22; i++) B.blob(0.03 + 0.28 * rnd(i, 43), 0.85 * (rnd(i, 44) * 2 - 1), 0.0034, 0xf0f4e4, { sides: 5, seed: i });
    const sides = fold(out, B, { t: [0.2, 0.98], v: 0.6, n: 18, fs: [0, 0.35, 0.7, 0.955, 1], reach: (u) => 0.185 * Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * u ** 0.85)) ** 0.62 * (1 - 0.35 * u) + 0.004, th: [0.95, -0.62], wave: (u, s) => 0.02 * Math.sin(u * 15 + s) * Math.sin(Math.PI * u), back: 0.12, hex: (k, u, s, h) => (k === 3 ? (rnd(Math.floor(u * 40), s + 2) > 0.45 ? 0xf0e8a0 : 0xf8f8ec) : mix([0x174a26, G, 0x286c3a][k], 0x123c1e, rnd(k * 7 + Math.floor(u * 40), s + h * 3) * 0.55)) });
    sides.forEach((at, i) => { for (let k = 0; k < 38; k++) sheetDot(out, at, 0.05 + 0.88 * rnd(k, i + 45), 0.12 + 0.76 * rnd(k, i + 47), 0.0034, 0xf0f4e4, { sides: 4 }); });
    for (const s of [-1, 1]) {
      const p = B.P(0.075, s * 0.5).add(V(0, -0.006, 0));
      feeler(out, [p, p.clone().add(V(0.035, 0.045, s * 0.03)), p.clone().add(V(0.055, 0.095, s * 0.075))], 0.017, 0.0115, [[0, G], [0.12, 0xf0f4e4], [0.24, 0x1c3428], [0.6, 0x141f1c]], { sides: 6 });
    }
  },
  konohamidorigai(out) {
    const G = 0x7a8a34;
    const B = loft(out, { w: [[0, 0.046], [0.05, 0.06], [0.16, 0.05], [0.4, 0.056], [0.7, 0.036], [1, 0.003]], h: [[0, 0.05], [0.05, 0.08], [0.16, 0.09], [0.4, 0.09], [0.7, 0.05], [1, 0.005]], n: 16, foot: 1.08, sole: 0xa8b060, paint: (q) => mix(G, 0x66782a, q.r) });
    eyes(B, 0.13, 0.5, 0.0055);
    for (let i = 0; i < 26; i++) B.blob(0.03 + 0.26 * rnd(i, 51), 0.85 * (rnd(i, 52) * 2 - 1), 0.0042, i % 2 ? 0xf6f4e4 : 0x16180c, { sides: 5, seed: i });
    // 側足：広げると長い心臓形。ふちは外から黒・白・橙の三重で、大きく波打つ
    const sides = fold(out, B, { t: [0.17, 1], v: 0.42, n: 24, fs: [0, 0.3, 0.62, 0.86, 0.92, 0.965, 1], reach: (u) => 0.285 * Math.sin(Math.PI * Math.min(1, 0.14 + 0.86 * u ** 0.62)) ** 0.7 + 0.004, th: (u) => [1.2 - 0.25 * u, 0.62 - 0.4 * u], wave: (u, s) => 0.034 * Math.sin(u * 25 + s * 0.8) * Math.sin(Math.PI * Math.min(1, u + 0.05)) ** 0.6, back: 0.1, hex: (k, u, s, h) => (k === 5 ? 0x14150e : k === 4 ? 0xf8f6ea : k === 3 ? 0xf08c28 : mix([0x66782a, G, 0x8a9a40][k], 0x5a6c24, rnd(k * 7 + Math.floor(u * 50), s + h * 3) * 0.7)) });
    sides.forEach((at, i) => {
      for (let k = 0; k < 44; k++) sheetDot(out, at, 0.05 + 0.88 * rnd(k, i + 53), 0.1 + 0.7 * rnd(k, i + 55), 0.0042 + 0.0035 * rnd(k, 57), k % 2 ? 0xf6f4e4 : 0x16180c, { sides: 5 });
      const lines = i === 0 ? [0.14, 0.34, 0.56] : [0.2, 0.46]; // 内側の淡い線：左3・右2
      for (const u of lines) sheetLine(out, at, [[u, 0.04, 0.0038], [u + 0.05, 0.3, 0.003], [u + 0.13, 0.56, 0.0022], [u + 0.2, 0.76, 0.0006]], 0xc4d088, 0.002);
    });
    for (const s of [-1, 1]) {
      const p = B.P(0.075, s * 0.5).add(V(0, -0.006, 0));
      feeler(out, [p, p.clone().add(V(0.04, 0.05, s * 0.028)), p.clone().add(V(0.07, 0.115, s * 0.07))], 0.0165, 0.0125, [[0, G], [0.62, 0xf6f4e4], [0.74, 0xe88c34]], { sides: 6 });
    }
  },
};
/** 嚢舌類（id → 形） */
export const SAP = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
