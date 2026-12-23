import { V, mix, loft, feeler, ceras, rowsOf, eyes, finish, rnd } from './creatureSlugLoft.js';
import { fold, sheetLine, sheetDot } from './creatureSlugSheet.js';

/**
 * 嚢舌類の続き（第16弾、2026-12-23、参照なし型）：海藻の汁を吸う種。全長1に正規化、+X が頭、y=0 が底。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   ミドリアマモ Placida babai　　　　半透明の緑で、緑の消化腺が透ける／突起は細長い紡錘形、先寄りに白い細点が集まる／触角は細長く外に縦の溝（突起 片側 21 は推定）
 *   ヒラミルミドリ Elysia trisinuata　草緑、頭と側足の外に朱色の細点／触角と側足の外に円錐形の小乳突起／側足のふちに前・中・後の切れ込み、閉じると丸い開口が3つ
 *   ウチワミドリ Elysia pusilla　　　 草緑に白い細点、側足のふちに沿って白点が並ぶ／平たい／触角は短く太く、根元に黒い眼
 *   レタス Elysia crispata　　　　　　緑に円い白斑（大小）／側足はレタスのように縮れ、ふちから順に 細い橙 → 緑〜ターコイズ → 灰緑の太い帯／頭と首が前へ突き出る／触角の先は白
 *   チドリミドリ Plakobranchus ocellatus 薄い卵色に蛋白色の円斑が密、緑・青の眼状斑／扁平で、側足は背の正中で重なる／触角は左右に大きく張り出す
 *   スイートジェリー Thuridilla albopustulosa 明るい青、足と側足の根元に黒／側足に白〜クリームの斑と縦帯、ふちは白／触角は根元 1/3 が白、先は赤でその中央に白斑
 *   ハナミドリ Thuridilla splendens　 頭の正中は白、両わきに黒帯と黄の縦線／側足の外は黄緑に黄の細点、ふち近くに黒帯と黄の線 3〜4 本、ふちは朱／背と側足の内は黒／触角の先・足の前の角・尾の先は朱
 */
const arch = (u, p = 0.62) => Math.sin(Math.PI * Math.min(1, 0.06 + 0.92 * u)) ** p;
const LONG = { w: [[0, 0.046], [0.05, 0.06], [0.16, 0.05], [0.4, 0.06], [0.7, 0.04], [1, 0.003]], h: [[0, 0.05], [0.05, 0.08], [0.16, 0.088], [0.4, 0.09], [0.7, 0.052], [1, 0.005]], n: 17, foot: 1.08 };
/** 巻いた触角（外の面に溝） */
const rolled = (out, B, { t = 0.075, v = 0.5, to, r = [0.0165, 0.012], cols, groove }) => { for (const s of [-1, 1]) {
  const p = B.P(t, s * v).add(V(0, -0.006, 0));
  const e = p.clone().add(V(to[0], to[1], s * to[2]));
  const m = p.clone().lerp(e, 0.5).add(V(0.01, 0.004, -s * 0.006));
  feeler(out, [p, m, e], r[0], r[1], cols, { sides: 6, fat: (u) => 0.9 + 0.35 * Math.sin(u * 2.9) });
  if (groove) { const n = V(0.2, 0.25, s).normalize(); const w = V(0.0032, 0, 0); const g = (u) => p.clone().lerp(e, u).add(V(0.008 * Math.sin(u * 3), 0, 0)).addScaledVector(n, r[0] * 1.12); out.push([g(0.15), g(0.6).add(w), g(0.6).sub(w), groove], [g(0.6).add(w), g(0.95), g(0.6).sub(w), groove]); }
} };
const spots = (B, n, t, v, r, hexOf, seed = 1, lift = 0.003) => { for (let i = 0; i < n; i++) B.blob(t[0] + (t[1] - t[0]) * rnd(i, seed), v * (rnd(i, seed + 1) * 2 - 1), r * (0.7 + 0.6 * rnd(i, seed + 2)), hexOf(i), { sides: 6, jag: 0.15, seed: i, lift }); };
const corners = (out, hex, len = 0.05) => { for (const s of [-1, 1]) feeler(out, [V(0.475, 0.014, s * 0.03), V(0.478, 0.012, s * (0.03 + len * 0.6)), V(0.455, 0.01, s * (0.03 + len))], 0.0105, 0.005, [[0, hex]], { sides: 4 }); };

const MAKE = {
  midoriamamo(out) {
    const B = loft(out, { w: [[0, 0.045], [0.05, 0.06], [0.15, 0.052], [0.4, 0.066], [0.65, 0.048], [0.85, 0.02], [1, 0.002]], h: [[0, 0.05], [0.05, 0.078], [0.15, 0.08], [0.4, 0.09], [0.65, 0.064], [0.85, 0.028], [1, 0.004]], n: 15, foot: 1.12, sole: 0xd8ecc4, paint: (q) => (q.last || q.t > 0.82 ? mix(0xd4eabc, 0xc4e0a8, q.r) : mix(0x9ccc74, 0x88c060, q.r)) });
    for (const s of [-1, 1]) B.streak([[0.02, s * 0.4, 0.003], [0.12, s * 0.5, 0.006], [0.4, s * 0.45, 0.007], [0.75, s * 0.35, 0.004], [0.95, 0, 0.001]], 0x3a8c34, { sub: 4, lift: 0.003 }); // 透ける消化腺
    eyes(B, 0.125, 0.4, 0.0058);
    rolled(out, B, { to: [0.03, 0.15, 0.06], r: [0.0125, 0.008], cols: [[0, 0x9ccc74], [0.4, 0x6cb04c], [0.85, 0xc4e0a8]], groove: 0x2c7028 });
    rowsOf(B, [[0.28, 3, 0.7], [0.2, 3, 0.9], [0.12, 3, 1.04], [0.04, 3, 1.1], [-0.04, 3, 1.05], [-0.13, 3, 0.92], [-0.22, 3, 0.7]], { v: [0.18, 0.74], th: [0.12, 1.25], lean: [0.05, 0.95], taper: 0.25, jit: 0.24 }, (o, d, k, q) => {
      const g = mix(0x4ca43c, 0x358c30, q.r);
      const [l, r] = [0.17 * k, 0.026 * k ** 0.6];
      ceras(out, o, d, l, r, [[0, 0.35, 0xb4dc90], [0.3, 0.9, g], [0.55, 1, g], [0.82, 0.6, mix(g, 0xb4dc90, 0.4)], [1, 0, 0xf0f8e4]], { sides: 5, bend: V(-0.08, 0.04, 0) });
      const x = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
      const z = d.clone().cross(x);
      for (let i = 0; i < 6; i++) { const a = i * 2.4 + q.r * 6; const f = 0.6 + 0.055 * i; const n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a)); const c = o.clone().addScaledVector(d, l * f).add(V(-0.08, 0.04, 0).multiplyScalar(l * f * f)).addScaledVector(n, r * (1.55 - f) + 0.0012); const y = n.clone().cross(d).multiplyScalar(0.0034); out.push([c.clone().add(y), c.clone().sub(y), c.clone().addScaledVector(d, 0.006), 0xffffff]); }
    });
  },
  hiramirumidorigai(out) {
    const [G, R] = [0x5cac38, 0xf0502c];
    const g = (r) => mix(G, 0x4a9a30, r);
    const B = loft(out, { ...LONG, sole: 0x8ccc64, paint: (q) => g(q.r) });
    const cut = (u) => [0.17, 0.5, 0.82].reduce((k, c) => k * (1 - 0.62 * Math.exp(-(((u - c) / 0.06) ** 2))), 1);
    const sides = fold(out, B, { t: [0.18, 0.98], v: 0.66, n: 34, fs: [0, 0.4, 0.78, 1], reach: (u) => 0.18 * arch(u, 0.5) * (1 - 0.35 * u) * cut(u) + 0.004, th: [0.95, -1.15], hex: (k, u, s, h) => (k === 2 ? mix(G, 0x9cdc70, 0.5) : g(rnd(k + Math.floor(u * 34), s + h * 4))) });
    const cone = (p, n, l) => ceras(out, p, n, l, 0.0052, [[0, 1, G], [1, 0, 0xc8f0a0]], { sides: 3 });
    sides.forEach((at, i) => {
      const s = i ? 1 : -1;
      for (let k = 0; k < 34; k++) sheetDot(out, at, 0.05 + 0.9 * rnd(k, i + 1), 0.1 + 0.8 * rnd(k, i + 3), 0.0046, R, { sides: 5 });
      for (let k = 0; k < 30; k++) { const [u, f] = [0.04 + 0.92 * ((k * 0.618 + 0.3 * i) % 1), 0.12 + 0.8 * rnd(k, i + 7)]; cone(at(u, f), V(0, 0.3 + 0.7 * f, s).normalize(), 0.016); }
    });
    spots(B, 22, [0.0, 0.17], 0.85, 0.0046, () => R, 9);
    eyes(B, 0.135, 0.5, 0.0055);
    rolled(out, B, { to: [0.05, 0.11, 0.07], cols: [[0, G], [0.7, 0x74bc4c], [0.88, 0x3c4438]] });
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const o = B.P(0.075, s * 0.5).add(V(0.05 * (k / 6), 0.02 + 0.09 * (k / 6), s * 0.07 * (k / 6))); cone(o, V(Math.cos(k * 2), 0.3, s * 1.2).normalize(), 0.028); }
  },
  uchiwamidorigai(out) {
    const G = 0x50b038;
    const B = loft(out, { x0: 0.42, x1: -0.44, w: [[0, 0.07], [0.06, 0.1], [0.18, 0.11], [0.45, 0.2], [0.72, 0.17], [0.9, 0.09], [1, 0.012]], h: [[0, 0.045], [0.06, 0.065], [0.18, 0.075], [0.45, 0.095], [0.72, 0.075], [1, 0.01]], n: 18, foot: 1.0, sec: [[0, 1], [0.4, 0.95], [0.75, 0.74], [1, 0.36], [0.94, 0.1]], sole: 0x90d070, paint: (q) => mix(G, 0x3e9a2c, q.r) });
    const sides = fold(out, B, { t: [0.2, 0.99], v: 0.5, n: 20, fs: [0, 0.5, 1], reach: (u) => 0.105 * arch(u, 0.55) + 0.003, th: [0.35, -1.45], hex: (k, u, s, h) => mix(k ? 0x64c048 : G, 0x48a634, rnd(k + Math.floor(u * 20), s + h * 4)) });
    sides.forEach((at, i) => { for (let k = 0; k < 17; k++) sheetDot(out, at, 0.05 + 0.055 * k, 0.94, 0.0062, 0xffffff); for (let k = 0; k < 20; k++) sheetDot(out, at, 0.06 + 0.88 * rnd(k, i + 1), 0.1 + 0.65 * rnd(k, i + 3), 0.0045, 0xf4fce8); });
    spots(B, 90, [0.02, 0.97], 0.95, 0.0048, () => 0xf4fce8, 5);
    rolled(out, B, { t: 0.09, v: 0.5, to: [0.055, 0.05, 0.05], r: [0.026, 0.017], cols: [[0, G], [0.7, 0x84d060]] });
    for (const s of [-1, 1]) B.blob(0.155, s * 0.42, 0.0095, 0x101410, { sides: 7, jag: 0, lift: 0.004 });
  },
  lettuce(out) {
    const G = 0x7ec050;
    const B = loft(out, { x0: 0.46, w: [[0, 0.055], [0.05, 0.07], [0.16, 0.06], [0.24, 0.056], [0.45, 0.1], [0.72, 0.08], [1, 0.01]], h: [[0, 0.055], [0.05, 0.085], [0.2, 0.1], [0.45, 0.105], [0.72, 0.07], [1, 0.008]], n: 17, foot: 1.05, sole: 0xb4dc94, paint: (q) => mix(G, 0x68ac40, q.r) });
    // 側足：大きな波に細かい波を重ねて、レタスのように縮れる。左右で波をずらす
    const wave = (u, s) => (0.046 * Math.sin(u * 52 + s) + 0.018 * Math.sin(u * 31 + s * 2)) * (0.6 + 0.4 * Math.sin(Math.PI * u));
    const sides = fold(out, B, { t: [0.2, 0.99], v: 0.58, n: 84, fs: [0, 0.4, 0.68, 0.84, 0.95, 1], reach: (u) => 0.215 * arch(u, 0.42) * (1 - 0.22 * u) * (1 + 0.13 * Math.cos(u * 52 + 0.6)) + 0.004, th: [0.75, 0.0], wave, hex: (k, u, s, h) => (k === 4 ? 0xf09848 : k === 3 ? mix(0x3cc0b0, 0x54ccbc, rnd(Math.floor(u * 56), s + h)) : k === 2 ? mix(0x8cac78, 0x9cb888, rnd(Math.floor(u * 56), s + h)) : mix(G, 0x68ac40, rnd(k + Math.floor(u * 56), s + h * 4))) });
    sides.forEach((at, i) => { for (let k = 0; k < 46; k++) sheetDot(out, at, 0.04 + 0.92 * rnd(k, i + 1), 0.06 + 0.58 * rnd(k, i + 3), k % 3 ? 0.0055 : 0.0105, 0xf8f8ec, { sides: k % 3 ? 5 : 7 }); });
    spots(B, 34, [0.01, 0.26], 0.9, 0.0068, () => 0xf8f8ec, 5);
    eyes(B, 0.14, 0.5, 0.0058);
    rolled(out, B, { to: [0.075, 0.075, 0.08], r: [0.02, 0.015], cols: [[0, G], [0.6, 0xf8f8f0]] });
  },
  chidorimidorigai(out) {
    const [C, E] = [0xd8ccac, 0xf8f4e4];
    const c = (r) => mix(C, 0xc8bc98, r);
    const B = loft(out, { x0: 0.44, w: [[0, 0.1], [0.05, 0.125], [0.15, 0.115], [0.24, 0.1], [0.5, 0.145], [0.8, 0.1], [1, 0.025]], h: [[0, 0.03], [0.05, 0.05], [0.15, 0.06], [0.5, 0.07], [0.8, 0.05], [1, 0.012]], n: 18, foot: 1.0, nose: 0.12, sec: [[0, 1], [0.5, 0.95], [0.85, 0.74], [1, 0.42], [0.95, 0.12]], sole: 0xece4cc, paint: (q) => c(q.r) });
    // 側足：体のわきから背へ折り返し、正中で重なる（右が上）
    const sides = fold(out, B, { t: [0.2, 0.99], v: 0.9, n: 20, fs: [0, 0.3, 0.65, 0.93, 1], reach: (u, s) => (0.2 + (s > 0 ? 0.03 : 0)) * arch(u, 0.4) * (1 - 0.3 * u) + 0.004, th: (u, s) => [0.35, s > 0 ? -2.3 : -2.55], wave: (u, s) => 0.006 * Math.sin(u * 15 + s), hex: (k, u, s, h) => (k === 3 ? E : c(rnd(k + Math.floor(u * 20), s + h * 4))) });
    sides.forEach((at, i) => {
      for (let k = 0; k < 56; k++) sheetDot(out, at, 0.04 + 0.92 * ((k * 0.618 + 0.2 * i) % 1), 0.14 + 0.74 * rnd(k, i + 3), 0.006 + 0.005 * rnd(k, 4), E, { sides: 6 });
      for (let k = 0; k < 10; k++) { const [u, f] = [0.09 + 0.088 * k, 0.24 + 0.52 * rnd(k, i + 5)]; sheetDot(out, at, u, f, 0.014, k % 2 ? 0x3c8c50 : 0x7a5a38, { sides: 8, lift: 0.0045 }); sheetDot(out, at, u, f, 0.0088, k % 2 ? 0x4c8cdc : 0x3c9c58, { sides: 7, lift: 0.006 }); } // 眼状斑
    });
    spots(B, 34, [0.01, 0.2], 0.95, 0.0085, () => E, 7);
    for (const [t, v] of [[0.06, 0.45], [0.09, -0.5], [0.15, 0.1]]) { B.blob(t, v, 0.0125, 0x7a5a38, { sides: 8, lift: 0.004 }); B.blob(t, v, 0.0078, 0x3c9c58, { sides: 7, lift: 0.0055 }); }
    for (const s of [-1, 1]) {
      B.blob(0.11, s * 0.09, 0.0058, 0x101010, { sides: 6, jag: 0, lift: 0.005 });
      const p = B.P(0.04, s * 0.72);
      feeler(out, [p.clone().add(V(0, 0.004, -s * 0.01)), p.clone().add(V(0.022, 0.016, s * 0.045)), p.clone().add(V(0.02, 0.032, s * 0.1))], 0.021, 0.013, [[0, C], [0.62, 0x7a5cac]], { sides: 6 });
    }
  },
  sweetjelly(out) {
    const [BL, K, W] = [0x4cb4f0, 0x18202c, 0xfcf8ec];
    const b = (r) => mix(BL, 0x38a0e4, r);
    const B = loft(out, { ...LONG, sole: 0x84ccf4, paint: (q) => (q.last ? mix(K, 0x24405c, q.r * 0.7) : b(q.r)) });
    const sides = fold(out, B, { t: [0.18, 1], v: 0.66, n: 22, fs: [0, 0.14, 0.5, 0.9, 1], reach: (u) => 0.165 * arch(u, 0.5) * (1 - 0.3 * u) + 0.004, th: [0.85, -1.0], wave: (u, s) => 0.012 * Math.sin(u * 17 + s), hex: (k, u, s, h) => (k === 3 ? 0xffffff : k === 0 ? mix(K, 0x24507c, rnd(Math.floor(u * 22), s + h)) : b(rnd(k + Math.floor(u * 22), s + h * 4))) });
    sides.forEach((at, i) => {
      for (let k = 0; k < 6; k++) { const u = 0.08 + 0.15 * k; const f = k % 2 ? 0.42 : 0.66; sheetLine(out, at, [[u, f, 0.001], [u + 0.045, f + 0.03, 0.0058], [u + 0.1, f, 0.001]], W); }
      for (let k = 0; k < 26; k++) sheetDot(out, at, 0.05 + 0.9 * rnd(k, i + 1), 0.24 + 0.56 * rnd(k, i + 3), 0.005 + 0.004 * rnd(k, 5), k % 3 ? 0xffffff : W, { sides: 6 });
    });
    spots(B, 16, [0.02, 0.18], 0.7, 0.0055, () => W, 6);
    for (const s of [-1, 1]) B.streak([[0.0, s * 0.55, 0.004], [0.07, s * 0.86, 0.008], [0.16, s * 0.82, 0.002]], K, { sub: 3 });
    eyes(B, 0.135, 0.45, 0.0055);
    rolled(out, B, { to: [0.06, 0.1, 0.07], cols: [[0, W], [0.34, 0xe83828], [0.58, W], [0.72, 0xe83828]] });
    corners(out, BL, 0.045);
  },
  hanamidorigai(out) {
    const [G, K, Y, R] = [0xa4bc3c, 0x14161a, 0xf8dc3c, 0xf0482c];
    const B = loft(out, { ...LONG, sole: 0xc0d068, paint: (q) => (q.t > 0.95 ? R : q.last ? mix(G, 0x90a830, q.r) : q.t < 0.18 && q.v < 0.2 ? 0xfaf8f0 : mix(K, 0x22262c, q.r)) });
    for (const s of [-1, 1]) for (const [v, w] of [[0.42, 0.0048], [0.66, 0.0036]]) B.streak([[0.0, s * v, 0.002], [0.09, s * v, w], [0.2, s * v * 0.9, 0.0015]], Y, { sub: 3 });
    const sides = fold(out, B, { t: [0.18, 0.99], v: 0.66, n: 22, fs: [0, 0.3, 0.56, 0.93, 1], reach: (u) => 0.175 * arch(u, 0.5) * (1 - 0.3 * u) + 0.004, th: [0.85, -0.85], wave: (u, s) => 0.012 * Math.sin(u * 17 + s), hex: (k, u, s, h) => (k === 3 ? R : k === 2 ? mix(K, 0x22262c, rnd(Math.floor(u * 22), s + h)) : mix(G, 0x90a830, rnd(k + Math.floor(u * 22), s + h * 4))) });
    sides.forEach((at, i) => {
      for (const f of [0.62, 0.73, 0.84]) sheetLine(out, at, Array.from({ length: 13 }, (_, j) => [0.03 + 0.078 * j, f, j % 12 ? 0.0034 : 0.001]), Y, 0.004);
      for (let k = 0; k < 40; k++) sheetDot(out, at, 0.04 + 0.92 * rnd(k, i + 1), 0.06 + 0.42 * rnd(k, i + 3), 0.0048, Y);
    });
    spots(B, 24, [0.02, 0.9], 0.96, 0.0034, () => Y, 6);
    eyes(B, 0.14, 0.52, 0.005, 0xfaf8f0);
    rolled(out, B, { to: [0.06, 0.1, 0.07], cols: [[0, K], [0.3, 0x2c3038], [0.62, R]], groove: Y });
    corners(out, R);
  },
};
/** 嚢舌類の続き（id → 形） */
export const SAP_B = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
