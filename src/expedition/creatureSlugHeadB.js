import { V, mix, loft, feeler, ceras, eyes, finish, rnd } from './creatureSlugLoft.js';
import { fold, sheetDot, shield } from './creatureSlugSheet.js';
import { dots, wing, siphon, tails } from './creatureSlugHead.js';

/**
 * 頭楯類の続き（第17弾、2026-12-23、参照なし型）。全長1に正規化、+X が頭、y=0 が底。左は -Z。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   クロフチ Siphopteron nigromarginatum 淡い黄白〜レモン黄、頭楯と内臓の塊に橙のまだら、頭楯の根元に白い所／水管の先・側足のふち・むち状の突起は黒／側足は前がいちばん広く、重ならない／むちは二叉
 *   キマダラ Siphopteron tigrinum　　　鮮やかな橙に、細長い青の斑（ふちは紫青）／足の背側に黄の三角／水管の先と円錐のむちは黒
 *   トウモン Sagaminopteron psychedelicum 淡い緑に、黒くふち取られた桃色の円斑／側足のふちは幅広い桃色で、境に黒い細線／水管の先は赤み／右に短いむち
 *   ミガキブドウ Lamprohaminoea cymbalum 青緑に大きな不定形の柑子色の斑（白い細線のふち）と、暗い橙・青紫の斑／殻は体の中で外から見えない／頭楯は丸く、後ろの中央に切れ込み
 *   ミョウジンツバメ Mariaglaja tsurugensis 光沢のある紫黒に黄〜金黄の不規則な斑／頭楯の前の両わきに白斑／後ろの葉は左が長く先細り、右は短く丸い
 */
const R = (k, u, s, h) => rnd(k + Math.floor(u * 30), s + h * 4);
const WING = { w: [[0, 0.075], [0.08, 0.1], [0.26, 0.095], [0.5, 0.16], [0.75, 0.14], [1, 0.03]], h: [[0, 0.09], [0.08, 0.15], [0.26, 0.17], [0.5, 0.29], [0.75, 0.245], [1, 0.03]] };
const petal = (a, p = 0.7) => (u) => a * Math.sin(Math.PI * Math.min(1, 0.1 + 0.88 * u ** 0.8)) ** p;

const MAKE = {
  kurofuchikocho(out) {
    const [Y, O, K, W] = [0xf8ec84, 0xf49a34, 0x17161a, 0xfdfcf2];
    const y = (r) => mix(Y, 0xf0e06c, r);
    const B = wing(out, { ...WING, sole: 0xfaf4c0, paint: (q) => (q.t > 0.26 && q.t < 0.34 && !q.last ? W : y(q.r)) });
    shield(out, B, { t: [0.01, 0.27], n: 7, half: (u) => 0.74 - 0.4 * u, lift: (u) => 0.012 + 0.04 * u ** 2, hex: (k, u, s, h) => (u > 0.78 ? W : y(R(k, u, s, h))) });
    dots(B, 14, [0.03, 0.2], 0.6, 0.0125, (i) => (i % 2 ? O : 0xf0b04c), 11, 0.018);
    dots(B, 30, [0.38, 0.92], 0.6, 0.016, (i) => (i % 2 ? O : 0xf0b04c), 15);
    siphon(out, B, 0.255, 0.12, [[0, Y], [0.62, K]]);
    const at = fold(out, B, { t: [0.2, 0.88], v: 0.76, n: 16, fs: [0, 0.35, 0.7, 0.94, 1], reach: petal(0.35), th: [1.15, 0.12], back: -0.14, wave: (u, s) => 0.014 * Math.sin(u * 13 + s), hex: (k, u, s, h) => (k === 3 ? K : y(R(k, u, s, h))) });
    at.forEach((f, k) => { for (let i = 0; i < 12; i++) sheetDot(out, f, 0.1 + 0.8 * rnd(i, k + 24), 0.12 + 0.6 * rnd(i, k + 26), 0.0085, O, { sides: 6 }); });
    const p = B.P(0.86, 0.1).add(V(0, -0.01, 0)); // むち：黒く、先が二叉
    feeler(out, [p, p.clone().add(V(-0.045, 0.045, 0.01)), p.clone().add(V(-0.08, 0.1, 0.012))], 0.0165, 0.0125, [[0, K]], { sides: 5 });
    for (const z of [-0.4, 0.5]) ceras(out, p.clone().add(V(-0.072, 0.088, 0.012)), V(-0.45, 1, z), 0.07, 0.0085, [[0, 1, K], [1, 0, K]], { sides: 4 });
    eyes(B, 0.12, 0.5, 0.006);
  },
  kimadarakocho(out) {
    const [O, BL, V1, K] = [0xf88c1c, 0x3c8cf0, 0x4a2cb0, 0x18161c];
    const o = (r) => mix(O, 0xf07c10, r);
    const B = wing(out, { ...WING, sole: 0xf8b050, paint: (q) => o(q.r) });
    shield(out, B, { t: [0.01, 0.27], n: 6, half: (u) => 0.76 - 0.42 * u, lift: (u) => 0.012 + 0.036 * u ** 2, hex: (k, u, s, h) => o(R(k, u, s, h)) });
    const bar = (t, v, l, w, lift, rot = 0) => { B.blob(t, v, w * 1.5, V1, { sides: 8, jag: 0.12, sx: l * 0.88, lift, rot }); B.blob(t, v, w, BL, { sides: 7, jag: 0.12, sx: l, lift: lift + 0.0022, rot }); };
    for (const [t, v] of [[0.055, 0.4], [0.055, -0.4], [0.1, 0], [0.15, 0.34], [0.15, -0.34]]) bar(t, v, 2.1, 0.0098, 0.017 + 0.03 * (t / 0.27) ** 2);
    for (const [t, v] of [[0.4, 0.2], [0.42, -0.24], [0.52, 0.02], [0.54, 0.44], [0.56, -0.44], [0.64, 0.22], [0.66, -0.2], [0.76, 0.42], [0.77, -0.42], [0.79, 0]]) bar(t, v, 2.2, 0.0125, 0.003);
    const at = fold(out, B, { t: [0.2, 0.88], v: 0.76, n: 16, fs: [0, 0.35, 0.72, 0.95, 1], reach: petal(0.35), th: [1.15, 0.1], back: -0.1, wave: (u, s) => 0.014 * Math.sin(u * 13 + s), hex: (k, u, s, h) => (k === 3 ? 0x5a3cc0 : o(R(k, u, s, h))) });
    at.forEach((f, k) => { for (let i = 0; i < 12; i++) { const [u, q] = [0.14 + 0.24 * (i % 4) + 0.06 * (Math.floor(i / 4) % 2) + 0.03 * rnd(i, k), 0.2 + 0.27 * Math.floor(i / 4) + 0.05 * rnd(i, k + 2)]; sheetDot(out, f, u, q, 0.0145, V1, { sides: 8, sx: 1.8 }); sheetDot(out, f, u, q, 0.0095, BL, { sides: 7, sx: 2.0, lift: 0.005 }); } });
    siphon(out, B, 0.255, 0.12, [[0, O], [0.55, K]]);
    const p = B.P(0.86, 0.12).add(V(0, -0.012, 0));
    ceras(out, p, V(-0.75, 0.9, 0.15), 0.13, 0.0225, [[0, 0.9, O], [0.25, 0.9, K], [0.7, 0.5, K], [1, 0, K]], { sides: 6 }); // 円錐形のむち
    const y = 0.034; // 足の後ろの背側、黄の三角
    out.push([V(-0.4, y, -0.035), V(-0.4, y, 0.035), V(-0.56, 0.006, 0), 0xf8e03c], [V(-0.4, 0, -0.035), V(-0.4, y, -0.035), V(-0.56, 0.006, 0), 0xf0d030], [V(-0.4, y, 0.035), V(-0.4, 0, 0.035), V(-0.56, 0.006, 0), 0xf0d030]);
    eyes(B, 0.12, 0.5, 0.006);
  },
  toumonkocho(out) {
    const [G, P, K] = [0xb8e4a4, 0xf47cb8, 0x18181a];
    const g = (r) => mix(G, 0xa4d890, r);
    const B = wing(out, { ...WING, sole: 0xd0f0c0, paint: (q) => g(q.r) });
    shield(out, B, { t: [0.01, 0.27], n: 6, half: (u) => 0.78 - 0.48 * u, lift: (u) => 0.012 + 0.036 * u ** 2, hex: (k, u, s, h) => g(R(k, u, s, h)) });
    const ring = (t, v, r, lift) => { B.blob(t, v, r * 1.28, K, { sides: 10, jag: 0.06, lift }); B.blob(t, v, r, P, { sides: 10, jag: 0.06, lift: lift + 0.0024 }); };
    for (const [t, v, r] of [[0.045, 0.42, 0.013], [0.05, -0.36, 0.011], [0.09, 0.02, 0.0125], [0.14, 0.4, 0.0115], [0.14, -0.38, 0.0135]]) ring(t, v, r, 0.018 + 0.032 * (t / 0.27) ** 2);
    for (const [t, v, r] of [[0.38, 0.1, 0.017], [0.43, -0.34, 0.022], [0.47, 0.38, 0.018], [0.54, 0.02, 0.025], [0.6, -0.46, 0.017], [0.62, 0.42, 0.023], [0.68, -0.12, 0.02], [0.76, 0.24, 0.018], [0.78, -0.4, 0.021], [0.87, 0.02, 0.015]]) ring(t, v, r, 0.003);
    const at = fold(out, B, { t: [0.22, 0.94], v: 0.76, n: 17, fs: [0, 0.35, 0.72, 0.83, 0.87, 1], reach: petal(0.34, 0.6), th: [1.1, 0.0], back: 0.12, wave: (u, s) => 0.016 * Math.sin(u * 14 + s), hex: (k, u, s, h) => (k === 4 ? mix(P, 0xf890c4, rnd(Math.floor(u * 17), s + h)) : k === 3 ? K : g(R(k, u, s, h))) });
    at.forEach((f, k) => { for (let i = 0; i < 9; i++) { const [u, q, r] = [0.12 + 0.092 * i, 0.2 + 0.36 * ((i * 0.618 + 0.4 * k) % 1), 0.012 + 0.007 * rnd(i, k + 5)]; sheetDot(out, f, u, q, r * 1.28, K, { sides: 9 }); sheetDot(out, f, u, q, r, P, { sides: 9, lift: 0.005 }); } });
    siphon(out, B, 0.255, 0.13, [[0, G], [0.62, 0xf0687c]]);
    const p = B.P(0.36, 0.5);
    feeler(out, [p, p.clone().add(V(-0.02, 0.05, 0.02)), p.clone().add(V(-0.045, 0.095, 0.03))], 0.0105, 0.006, [[0, G], [0.6, P]], { sides: 5 }); // 右の短いむち
    eyes(B, 0.12, 0.5, 0.006);
  },
  migakibudou(out) {
    const [T, O, W, D, U] = [0x34b49c, 0xf4a428, 0xfcfaf0, 0xc8641c, 0x5a50b8];
    const c = (r) => mix(T, 0x26a08c, r);
    const B = loft(out, { x0: 0.44, x1: -0.46, w: [[0, 0.09], [0.07, 0.115], [0.3, 0.1], [0.55, 0.135], [0.8, 0.12], [1, 0.035]], h: [[0, 0.05], [0.07, 0.085], [0.3, 0.12], [0.55, 0.19], [0.8, 0.155], [1, 0.03]], n: 18, foot: 1.06, nose: 0.12, sec: [[0, 1], [0.45, 0.94], [0.8, 0.74], [1, 0.42], [0.92, 0.14]], sole: 0x84d4c4, paint: (q) => c(q.r) });
    shield(out, B, { t: [0.0, 0.4], n: 9, half: (u) => 0.9 - 0.32 * u ** 2, lift: () => 0.013, hex: (k, u, s, h) => c(R(k, u, s, h)) });
    B.streak([[0.33, 0, 0.001], [0.41, 0, 0.012]], 0x146454, { sub: 1, lift: 0.016 }); // 後ろの中央の切れ込み
    const at = fold(out, B, { t: [0.36, 0.95], v: 0.84, n: 15, fs: [0, 0.45, 0.92, 1], reach: (u) => 0.13 * Math.sin(Math.PI * (0.1 + 0.8 * u)) ** 0.55, th: [0.45, -0.6], hex: (k, u, s, h) => (k === 2 ? 0x7cdcc8 : c(R(k, u, s, h))) });
    const patch = (t, v, r, lift, i) => { const o = { sides: 9, jag: 0.38, sx: 1.25, seed: i, rot: i }; B.blob(t, v, r * 1.22, W, { ...o, lift }); B.blob(t, v, r, O, { ...o, lift: lift + 0.0022 }); };
    [[0.07, 0.42, 0.024], [0.08, -0.36, 0.028], [0.19, 0.04, 0.03], [0.27, 0.5, 0.022], [0.29, -0.46, 0.024]].forEach(([t, v, r], i) => patch(t, v, r, 0.0155, i + 1));
    [[0.46, 0.05, 0.032], [0.54, -0.42, 0.034], [0.57, 0.4, 0.03], [0.68, 0.02, 0.036], [0.77, -0.4, 0.028], [0.8, 0.36, 0.03], [0.89, -0.02, 0.022]].forEach(([t, v, r], i) => patch(t, v, r, 0.003, i + 11));
    dots(B, 22, [0.05, 0.37], 0.58, 0.0062, (i) => (i % 2 ? D : U), 31, 0.019);
    dots(B, 40, [0.44, 0.95], 0.75, 0.0068, (i) => (i % 2 ? D : U), 35, 0.0075);
    at.forEach((f, k) => { for (let i = 0; i < 5; i++) { const [u, q] = [0.14 + 0.18 * i, 0.4 + 0.24 * rnd(i, k + 3)]; sheetDot(out, f, u, q, 0.0215, W, { sides: 8, sx: 1.2 }); sheetDot(out, f, u, q, 0.0172, O, { sides: 8, sx: 1.2, lift: 0.005 }); } for (let i = 0; i < 16; i++) sheetDot(out, f, 0.06 + 0.88 * rnd(i, k + 41), 0.15 + 0.7 * rnd(i, k + 43), 0.0062, i % 2 ? D : U, { lift: 0.007 }); });
    for (const s of [-1, 1]) B.blob(0.16, s * 0.17, 0.0062, 0x101014, { sides: 6, jag: 0, lift: 0.022 });
  },
  myojintsubame(out) {
    const [K, Y, W] = [0x241838, 0xf8c020, 0xfaf8f2];
    const c = (r) => mix(K, 0x34244c, r);
    const B = loft(out, { x1: -0.26, w: [[0, 0.08], [0.06, 0.092], [0.3, 0.074], [0.6, 0.086], [1, 0.048]], h: [[0, 0.05], [0.06, 0.085], [0.3, 0.11], [0.6, 0.115], [1, 0.055]], n: 15, foot: 1.05, nose: 0.1, sole: 0x443860, paint: (q) => c(q.r) });
    shield(out, B, { t: [0.0, 0.43], n: 8, half: (u) => 0.93 - 0.44 * Math.sin(u * 2.2) + 0.1 * u, lift: () => 0.012, hex: (k, u, s, h) => c(R(k, u, s, h)) });
    const at = fold(out, B, { t: [0.37, 0.96], v: 0.82, n: 13, fs: [0, 0.45, 1], reach: (u) => 0.135 * Math.sin(Math.PI * (0.1 + 0.8 * u)) ** 0.6, th: [0.55, -0.85], hex: (k, u, s, h) => c(R(k, u, s, h)) });
    const y = (i) => (i % 3 ? Y : 0xf4a81c);
    dots(B, 26, [0.04, 0.4], 0.66, 0.0082, y, 51, 0.0145);
    dots(B, 20, [0.46, 0.95], 0.45, 0.0085, y, 55);
    at.forEach((f, k) => { for (let i = 0; i < 20; i++) sheetDot(out, f, 0.06 + 0.88 * rnd(i, k + 61), 0.12 + 0.76 * rnd(i, k + 63), 0.005 + 0.006 * rnd(i, 65), y(i), { sides: 6 }); });
    for (const s of [-1, 1]) {
      B.blob(0.03, s * 0.66, 0.017, W, { sides: 8, jag: 0.2, sz: 1.3, lift: 0.0155 });
      feeler(out, [V(0.475, 0.03, s * 0.06), V(0.488, 0.034, s * 0.09), V(0.468, 0.036, s * 0.112)], 0.018, 0.011, [[0, K], [0.5, W]], { sides: 5 });
    }
    tails(out, B, [0.25, 0.095], 0.034, [[0, K], [0.3, 0x34244c]]);
    for (const [s, l, n] of [[-1, 0.25, 5], [1, 0.095, 2]]) for (let i = 0; i < n; i++) { // 尾の面の斑
      const u = 0.22 + (0.62 * i) / n;
      const r = 0.034 * (1 - 0.58 * u) * (0.85 + 0.4 * Math.sin(u * 3));
      ceras(out, B.P(0.95, s * 0.5).add(V(0.02 - l * u, r * 0.78 - 0.012 * (1 + u), s * (0.018 * Math.sin(Math.PI * u) + 0.007 * (i % 2 ? 1 : -1)))), V(0, 1, 0), r * 0.2 + 0.003, 0.0095, [[0, 1, y(i)], [0.9, 0.8, y(i)], [1, 0, y(i)]], { sides: 6 });
    }
    eyes(B, 0.05, 0.3, 0.005, 0xf8f8f4);
  },
};
/** 頭楯類の続き（id → 形） */
export const HEAD_B = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
