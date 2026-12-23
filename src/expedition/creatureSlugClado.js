import { V, mix, loft, feeler, ceras, eyes, finish, rnd } from './creatureSlugLoft.js';
import { ridged } from './creatureSlugMantleParts.js';
import { tree, tuft } from './creatureSlugBornella.js';
import { blade } from './creatureSlugBlade.js';

/**
 * 背の両わきに突起が対で並ぶ種（第16弾、2026-12-23、参照なし型）。全長1に正規化、+X が頭、y=0 が底。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   ホムラユビ Bornella pele　　　　半透明の白に白い顆粒。突起とさやの内側に赤い縦線2本、頭に赤い印1対、最後の突起から尾の先まで正中に不規則な赤い帯。突起 3 対（とがった指 3 本、中央が最大）＋正中に 2 本／
 *   　　　　　　　　　　　　　　　　口触手は指 9〜13 本で赤くない／さやの前に長い指 3 本、後ろに高く二叉する突起
 *   ザクロスギノハ Dendronotus zakuro 鮮やかな赤〜赤褐に白い細斑。突起 6〜7 対は二次・三次に分枝／口幕 5〜7 本、さやの縁に約 5 本、触角のひだ 10〜11 枚　→ 7 対・6 本・5 本
 *   ユビノウハナガサ Tritoniopsis elegans 白・黄・橙（ここでは白）。背は平滑で白い小斑、樹枝状の突起が約 12 対／口幕の前と触角に細い指状の突起
 *   ムカデメリベ Melibe viridis　　　黄褐色に褐色の斑紋と白い細点。心臓の所が盛り上がる。頭巾は大きな円形、縁に円筒の触手が 2〜5 列／突起は 5〜9 対、嚢状で丸い結節　→ 触手 3 列・突起 7 対
 *   ライオンメリベ Melibe leonina　　半透明の淡黄〜緑がかる。体は滑らか。大きなフードの縁に糸状の触手（外側の列が長い）／突起は 4〜6 対、平たいパドル形　→ 5 対
 */
const SLIM = { x0: 0.46, w: [[0, 0.035], [0.06, 0.052], [0.25, 0.055], [0.5, 0.05], [0.75, 0.028], [1, 0.003]], h: [[0, 0.045], [0.06, 0.08], [0.25, 0.1], [0.5, 0.09], [0.75, 0.05], [1, 0.006]], n: 19, foot: 1.08 };
/** 円すい・管の面に、根元から先への縦線を貼る。side：面の向き */
const rib = (out, p, d, len, r0, r1, side, hex, w = 0.0032) => {
  const n = side.clone().addScaledVector(d, -side.dot(d)).normalize();
  const x = n.clone().cross(d).multiplyScalar(w);
  const at = (u, k) => p.clone().addScaledVector(d, len * u).addScaledVector(n, (r0 + (r1 - r0) * u) + 0.0018).addScaledVector(x, k * (1 - 0.6 * u));
  for (const [a, b] of [[0.05, 0.4], [0.4, 0.8]]) out.push([at(a, 1), at(a, -1), at(b, 1), hex], [at(a, -1), at(b, -1), at(b, 1), hex]);
};
/** メリベの頭巾：首の先から広がるおわん。rim = [[半径, 高さ], …]。返り値は縁の上の点 */
function hood(out, c, rim, N, [a, b], { tilt = 0.25, cx = 0.86, fx = 0.035 } = {}) {
  const at = ([r, y], k) => { const q = (k / N) * 6.2832; return c.clone().add(V(fx + Math.cos(q) * r * cx, y + tilt * 0.3 * Math.cos(q) * r, Math.sin(q) * r * 1.06)); };
  for (let i = 0; i < rim.length - 1; i++) for (let k = 0; k < N; k++) {
    const hex = mix(a, b, 0.5 * rnd(k, i + 2) + (0.5 * i) / rim.length);
    out.push([at(rim[i], k), at(rim[i], k + 1), at(rim[i + 1], k), hex], [at(rim[i], k + 1), at(rim[i + 1], k + 1), at(rim[i + 1], k), hex]);
  }
  for (let k = 0; k < N; k++) out.push([at(rim[0], k), at(rim[0], k + 1), c.clone().add(V(fx, rim[0][1] + 0.003, 0)), a]);
  return at;
}

const MAKE = {
  homurayubi(out) {
    const [W, R] = [0xfaf4ee, 0xe03c1c];
    const F = [[0, 0.9, W], [0.5, 0.8, W], [1, 0, 0xffffff]];
    const B = loft(out, { ...SLIM, sole: 0xf6f0ea, paint: (q) => mix(W, 0xeee4dc, q.r) });
    for (let i = 0; i < 36; i++) B.blob(0.03 + 0.92 * rnd(i, 1), 0.85 * (rnd(i, 2) * 2 - 1), 0.0045, 0xffffff, { sides: 5, seed: i });
    [[0.28, 1], [0.46, 0.92], [0.62, 0.74]].forEach(([t, k], i) => [-1, 1].forEach((s) => {
      const p = B.P(t, s * 0.5).add(V(0, -0.012, 0));
      const d = V(-0.12 - 0.08 * i, 1, s * 0.55).normalize();
      ceras(out, p, d, 0.12 * k, 0.021 * k, [[0, 1, W], [0.6, 0.95, W], [1, 0.85, W]], { sides: 6 });
      for (const x of [0.55, -0.55]) rib(out, p, d, 0.14 * k, 0.021 * k, 0.017 * k, V(x, 0.2, -s), R, 0.0042);
      const e = p.clone().addScaledVector(d, 0.108 * k);
      for (const [a, l] of [[0, 0.125], [0.85, 0.075], [-0.85, 0.075]]) ceras(out, e, d.clone().add(V(a, 0, 0)).normalize(), l * k, 0.0125 * k, F, { sides: 4 });
      for (const x of [0.02, -0.02]) tuft(out, p.clone().add(V(x, 0.03, s * 0.02)), s, 0xffffff);
    }));
    for (const [t, l] of [[0.74, 0.075], [0.83, 0.055]]) ceras(out, B.P(t, 0).add(V(0, -0.005, 0)), V(-0.4, 1, 0).normalize(), l, 0.0105, F, { sides: 5 });
    for (const [a, b, w] of [[0.62, 0.71, 0.006], [0.745, 0.82, 0.0075], [0.845, 0.985, 0.006]]) B.streak([[a, 0, 0.002], [(a + b) / 2, 0.06, w], [b, 0, 0.001]], R, { sub: 3, lift: 0.004 });
    for (const s of [-1, 1]) {
      B.streak([[0.0, s * 0.62, 0.002], [0.035, s * 0.5, 0.0062], [0.075, s * 0.42, 0.002]], R, { sub: 2, lift: 0.004 }); // 頭の赤い印
      const p = B.P(0.1, s * 0.5).add(V(0, -0.01, 0));
      const d = V(0.12, 1, s * 0.4).normalize();
      ceras(out, p, d, 0.1, 0.021, [[0, 0.8, W], [0.5, 0.78, W], [1, 1.05, W]], { sides: 6 });
      for (const x of [0.5, -0.5]) rib(out, p, d, 0.12, 0.0175, 0.021, V(x, 0.2, -s), R, 0.0042);
      const e = p.clone().addScaledVector(d, 0.093);
      for (const [dx, dz] of [[1, 0.1], [0.75, 0.75], [0.7, -0.6]]) ceras(out, e.clone().add(V(dx * 0.013, 0, s * dz * 0.013)), V(dx * 0.75, 0.8, s * dz * 0.7).normalize(), 0.08, 0.0092, F, { sides: 4 });
      const b = e.clone().add(V(-0.014, 0, 0));
      const bd = V(-0.3, 1, s * 0.12).normalize();
      ceras(out, b, bd, 0.085, 0.0135, [[0, 1, W], [1, 0.75, W]], { sides: 5 });
      for (const z of [-0.45, 0.45]) ceras(out, b.clone().addScaledVector(bd, 0.08), V(-0.2, 1, z).normalize(), 0.06, 0.0095, F, { sides: 4 }); // 後ろの二叉する突起
      ridged(out, e.clone().addScaledVector(d, -0.01), d, 0.07, 0.0125, [W, W, 0xe8dcd0, 0xffffff], { n: 6, sides: 5, stem: 0.1 });
      for (let i = 0; i < 11; i++) { const a = -0.35 + 1.75 * (i / 10); ceras(out, V(0.455 + 0.012 * Math.cos(a), 0.028 + 0.01 * (i % 3), s * (0.026 + 0.012 * Math.sin(a))), V(Math.cos(a), [-0.05, 0.2, 0.45][i % 3], s * Math.sin(a)).normalize(), 0.05 + 0.03 * rnd(i, s + 5), 0.0065, F, { sides: 3 }); }
    }
  },
  zakurosuginoha(out) {
    const R = 0xc42c2c;
    const B = loft(out, { x0: 0.44, w: [[0, 0.045], [0.06, 0.064], [0.25, 0.064], [0.5, 0.058], [0.78, 0.03], [1, 0.003]], h: [[0, 0.05], [0.06, 0.088], [0.25, 0.11], [0.5, 0.1], [0.78, 0.052], [1, 0.006]], n: 19, foot: 1.12, sole: 0xe89890, paint: (q) => (q.last ? mix(0xd4504a, 0xc84440, q.r) : mix(R, 0xa82424, q.r)) });
    for (let i = 0; i < 80; i++) B.blob(0.02 + 0.95 * rnd(i, 1), 0.9 * (rnd(i, 2) * 2 - 1), 0.0035 + 0.0045 * rnd(i, 3) ** 2, 0xfaf4ee, { sides: 5, jag: 0.4, seed: i });
    const hexOf = (dep, k) => (dep === 0 ? (k ? 0xf8dcd4 : 0xe05a50) : dep === 1 ? 0xd03c38 : k ? 0xc42c2c : 0xb42828);
    [[0.23, 0.98], [0.34, 1.06], [0.45, 1.05], [0.56, 0.95], [0.66, 0.8], [0.75, 0.62], [0.84, 0.45]].forEach(([t, k], i) => [-1, 1].forEach((s) => tree(out, B.P(t, s * 0.52).add(V(0, -0.01, 0)), V(-0.05 - 0.07 * i, 1, s * 0.6).normalize(), 0.092 * k, 0.0165 * k, i < 6 ? 2 : 1, hexOf, i * 7 + s + 4)));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) { const a = 0.2 + 0.55 * i; tree(out, V(0.448 - 0.014 * i, 0.055, s * (0.012 + 0.017 * i)), V(Math.cos(a), 0.3, s * Math.sin(a)).normalize(), 0.055 - 0.005 * i, 0.009, 1, hexOf, i * 5 + s + 3); }
      const p = B.P(0.1, s * 0.45).add(V(0, -0.01, 0));
      const d = V(0.12, 1, s * 0.35).normalize();
      ceras(out, p, d, 0.1, 0.02, [[0, 0.95, R], [0.6, 0.78, 0xd03c38], [1, 1, 0xd8504a]], { sides: 6 });
      tree(out, p.clone().addScaledVector(d, 0.05), V(-0.2, 0.7, s).normalize(), 0.032, 0.007, 1, hexOf, s + 21); // さやのわきの枝
      const e = p.clone().addScaledVector(d, 0.094);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + 0.6; tree(out, e.clone().add(V(Math.cos(a) * 0.014, 0, Math.sin(a) * 0.014)), V(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5).normalize(), 0.034, 0.006, 1, hexOf, i * 3 + s + 9); }
      ridged(out, e.clone().addScaledVector(d, -0.01), d, 0.07, 0.0125, [0xd8504a, 0xe88078, 0xc84440, 0xfaf4ee], { n: 6, sides: 5, stem: 0.1 });
    }
  },
  yubinouhanagasa(out) {
    const W = 0xf8f4ec;
    const B = loft(out, { x0: 0.45, w: [[0, 0.07], [0.06, 0.09], [0.3, 0.098], [0.6, 0.088], [0.85, 0.05], [1, 0.008]], h: [[0, 0.055], [0.06, 0.09], [0.3, 0.115], [0.6, 0.105], [0.85, 0.055], [1, 0.008]], n: 18, foot: 1.0, sole: 0xf6f0e6, sec: [[0, 1], [0.5, 0.97], [0.86, 0.9], [1, 0.76], [0.86, 0.2]], paint: (q) => (q.last ? mix(0xf4eee2, 0xeae2d4, q.r) : mix(W, 0xeee8dc, q.r)) });
    for (let i = 0; i < 40; i++) B.blob(0.04 + 0.9 * rnd(i, 1), 0.55 * (rnd(i, 2) * 2 - 1), 0.0055 + 0.005 * rnd(i, 3), 0xffffff, { sides: 6, jag: 0.35, seed: i });
    const hexOf = (dep, k) => (dep === 0 ? (k ? 0xffffff : 0xfcf0d0) : dep === 1 ? 0xf6e2b4 : 0xf2dcae);
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) {
      const u = i / 11;
      const k = (0.72 + 0.42 * Math.sin(Math.PI * (0.12 + 0.8 * u))) * (i % 2 ? 0.8 : 1);
      tree(out, B.P(0.16 + 0.76 * u, s * 0.68).add(V(0, -0.008, 0)), V(0.25 - 0.6 * u, 1, s * (i % 2 ? 1.15 : 0.7)).normalize(), 0.062 * k, 0.0125 * k, u < 0.85 ? 2 : 1, hexOf, i * 7 + s + 4);
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) { const a = 0.08 + 0.2 * i; ceras(out, V(0.462 - 0.004 * i, 0.05, s * (0.006 + 0.0105 * i)), V(Math.cos(a), 0.15 + 0.2 * (i % 2), s * Math.sin(a)).normalize(), 0.042 + 0.012 * (i % 2), 0.0062, [[0, 1, 0xf6e2b4], [1, 0, 0xffffff]], { sides: 3 }); } // 口幕の指
      const p = B.P(0.1, s * 0.42).add(V(0, -0.008, 0));
      const d = V(0.15, 1, s * 0.25).normalize();
      ceras(out, p, d, 0.05, 0.021, [[0, 0.8, W], [1, 1.1, 0xf4ead4]], { sides: 6 });
      const e = p.clone().addScaledVector(d, 0.045);
      ceras(out, e, d, 0.07, 0.0105, [[0, 1, W], [0.8, 0.7, 0xfcf0d0], [1, 0, 0xffffff]], { sides: 5 });
      for (let i = 0; i < 8; i++) { const a = i * 2.4; const o = e.clone().addScaledVector(d, 0.012 + 0.0055 * i); ceras(out, o, V(Math.cos(a), 0.9, Math.sin(a)).normalize(), 0.03, 0.005, [[0, 1, 0xf6e2b4], [1, 0, 0xffffff]], { sides: 3 }); }
    }
  },
  mukademeribe(out, film) {
    const [T, D] = [0xc4a068, 0x7c5a30];
    const B = loft(out, { x0: 0.28, w: [[0, 0.035], [0.08, 0.05], [0.28, 0.075], [0.5, 0.068], [0.78, 0.034], [1, 0.003]], h: [[0, 0.08], [0.08, 0.1], [0.24, 0.165], [0.36, 0.155], [0.55, 0.11], [0.78, 0.06], [1, 0.006]], n: 18, foot: 1.0, sole: 0xd8bc88, paint: (q) => mix(T, 0xb08c54, q.r) });
    for (let i = 0; i < 26; i++) B.blob(0.04 + 0.9 * rnd(i, 1), 0.9 * (rnd(i, 2) * 2 - 1), 0.011 + 0.012 * rnd(i, 3), mix(D, 0x94703c, rnd(i, 4)), { sides: 8, jag: 0.4, sx: 1.5, seed: i });
    for (let i = 0; i < 40; i++) B.blob(0.03 + 0.92 * rnd(i, 5), 0.9 * (rnd(i, 6) * 2 - 1), 0.0032, 0xfaf4e4, { sides: 4, seed: i, lift: 0.004 });
    const knob = (o, n, r, hex) => ceras(out, o, n, r * 1.5, r, [[0, 1, hex], [1, 0, hex]], { sides: 5 });
    for (let i = 0; i < 20; i++) { const [t, v] = [0.08 + 0.85 * rnd(i, 7), 0.75 * (rnd(i, 8) * 2 - 1)]; knob(B.P(t, v), B.N(t, v), 0.0085, 0xd8bc84); }
    const c = V(0.29, 0.095, 0);
    const N = 22;
    const at = hood(out, c, [[0.025, 0.05], [0.07, 0.062], [0.13, 0.05], [0.178, 0.012], [0.19, -0.035]], N, [0xc8a670, 0xdcc498]);
    for (let k = 0; k < N * 3; k++) { // 縁の円筒の触手：3列、内側ほど長い
      const j = k % 3;
      const o = at([0.19 - 0.012 * j, -0.034 + 0.002 * j], k / 3);
      const d = o.clone().sub(c).setY(0).normalize().add(V(0, -0.1 - 0.75 * j, 0)).normalize();
      ceras(out, o, d, [0.024, 0.03, 0.036][j], 0.0048, [[0, 1, 0xd8bc84], [1, 0, 0xf0e0bc]], { sides: 3 });
    }
    for (let i = 0; i < 22; i++) { const r = 0.05 + 0.1 * rnd(i, 9); const o = at([r, 0.062 - 0.25 * Math.max(0, r - 0.09)], N * rnd(i, 10)); knob(o, V(0, 1, 0), 0.0055, i % 3 ? 0xe4cc98 : D); }
    for (const s of [-1, 1]) {
      const p = c.clone().add(V(0.0, 0.056, s * 0.042));
      ceras(out, p, V(-0.05, 1, s * 0.3), 0.05, 0.014, [[0, 0.75, T], [0.7, 0.85, 0xd8bc84], [1, 1, 0xe4cc98]], { sides: 6 });
      ridged(out, p.clone().add(V(-0.002, 0.043, s * 0.013)), V(-0.05, 1, s * 0.3).normalize(), 0.034, 0.0085, [T, D, 0xe4cc98, 0xf4e8cc], { n: 4, sides: 5, stem: 0.1 });
    }
    [[0.17, 0.85], [0.28, 1.05], [0.39, 1.1], [0.5, 1], [0.61, 0.86], [0.72, 0.68], [0.83, 0.5]].forEach(([t, k], i) => [-1, 1].forEach((s) => {
      const kk = k * (0.92 + 0.16 * rnd(i, s + 3));
      const p = B.P(t, s * 0.48).add(V(0, -0.018, 0));
      const d = V(-0.1 - 0.06 * i, 1, s * 0.75).normalize();
      const L = 0.21 * kk;
      const w = 0.047 * kk;
      ceras(out, p, d, L, w, [[0, 0.36, T], [0.22, 0.62, T], [0.5, 0.95, mix(T, D, 0.35 * rnd(i, s))], [0.75, 1, 0xd0ae78], [0.92, 0.72, mix(T, D, 0.4)], [1, 0, 0xd8bc84]], { sides: 7 });
      const x = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
      const z = d.clone().cross(x);
      for (let j = 0; j < 12; j++) { const f = 0.3 + 0.66 * (j / 12); const a = j * 2.39996; const r = w * (f < 0.5 ? 0.62 + 1.1 * (f - 0.22) : f < 0.76 ? 0.96 : 0.82); const n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a)); knob(p.clone().addScaledVector(d, L * f).addScaledVector(n, r * 0.95), n, 0.0095 * kk, j % 3 ? 0xe0c690 : D); }
    }));
  },
  lionmeribe(out, film) {
    const [G, L] = [0xe4e6c4, 0xf4f4e0];
    const B = loft(out, { x0: 0.27, w: [[0, 0.03], [0.08, 0.042], [0.28, 0.06], [0.5, 0.054], [0.78, 0.028], [1, 0.003]], h: [[0, 0.085], [0.08, 0.1], [0.28, 0.13], [0.5, 0.11], [0.78, 0.055], [1, 0.005]], n: 17, foot: 1.1, sole: L, paint: (q) => mix(G, 0xd6dab0, q.r) });
    B.streak([[0.12, 0, 0.003], [0.3, 0, 0.012], [0.55, 0, 0.009], [0.8, 0, 0.002]], 0xc0a868, { sub: 4, lift: 0.002 }); // 透けて見える消化腺（推定）
    const c = V(0.28, 0.14, 0);
    const N = 24;
    const at = hood(film, c, [[0.03, 0.055], [0.08, 0.075], [0.145, 0.06], [0.195, 0.01], [0.2, -0.045]], N, [0xe4e6c4, 0xf2f4dc], { tilt: 0.7, cx: 0.92, fx: 0.05 });
    for (let k = 0; k < N; k++) { // 縁の太い輪と、透ける筋
      const [a, b] = [at([0.2, -0.045], k), at([0.2, -0.045], k + 1)];
      ceras(out, a, b.clone().sub(a), a.distanceTo(b), 0.0042, [[0, 1, L], [1, 1, L]], { sides: 3 });
      if (k % 2 === 0) for (const [p, q] of [[[0.03, 0.056], [0.08, 0.076]], [[0.08, 0.076], [0.145, 0.061]], [[0.145, 0.061], [0.195, 0.011]], [[0.195, 0.011], [0.2, -0.045]]]) { const [m, e] = [at(p, k), at(q, k)]; ceras(out, m, e.clone().sub(m), m.distanceTo(e), 0.0022, [[0, 1, 0xf6f6e4], [1, 1, 0xf6f6e4]], { sides: 3 }); }
    }
    for (let k = 0; k < N * 2; k++) { // 糸状の触手：外側の列は長い
      const j = k % 2;
      const o = at([0.2 - 0.012 * j, -0.044], k / 2);
      const d = o.clone().sub(c).setY(0).normalize();
      ceras(out, o, d.clone().add(V(0, j ? -1 : -0.35, 0)).normalize(), j ? 0.035 : 0.075, 0.0042, [[0, 1, L], [0.5, 0.7, L], [1, 0, 0xffffff]], { sides: 3, bend: j ? null : V(0, -0.35, 0) });
    }
    for (const s of [-1, 1]) {
      const p = c.clone().add(V(0.0, 0.066, s * 0.045));
      blade(out, p, V(-0.1, 1, s * 0.25), V(1, 0, 0), 0.062, 0.021, [G, L, 0xffffff], { bow: 0 }); // 葉のように開くさや
      ceras(out, p.clone().add(V(0.004, 0.02, 0)), V(0.05, 1, s * 0.25), 0.04, 0.007, [[0, 1, 0xd0c890], [1, 0, L]], { sides: 4 });
    }
    [[0.2, 0.95], [0.36, 1.08], [0.52, 1], [0.67, 0.78], [0.81, 0.54]].forEach(([t, k], i) => [-1, 1].forEach((s) => {
      const kk = k * (0.94 + 0.12 * rnd(i, s + 3));
      const p = B.P(t, s * 0.45).add(V(0, -0.01, 0));
      const d = V(-0.12 - 0.08 * i, 1, s * 0.62).normalize();
      blade(film, p, d, V(-0.2, 0, s), 0.235 * kk, 0.068 * kk, [G, L, 0xffffff], { bow: 0.12, seed: i });
      tree(out, p, d.clone().add(V(0, 0, s * 0.08)).normalize(), 0.12 * kk, 0.0052, 1, () => 0xc0a868, i + s + 3); // 中で枝分かれする消化腺
    }));
    eyes(B, 0.05, 0.4, 0.004);
  },
};
export const CLADO = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const [out, film] = [[], []]; make(out, film); return finish(out, film, 0.45); }]));
