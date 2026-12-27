import { V, mix, rnd, ceras, feeler, eyes, finish } from './creatureSlugLoft.js';
import { fold, sheetDot, shield } from './creatureSlugSheet.js';
import { wing, dots } from './creatureSlugHead.js';

/**
 * ウミコチョウ類とベニヤカタガイ（第21弾、2026-12-23、参照なし型）。全長1に正規化、+X が頭、y=0 が底。左は -Z。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　　　記載の形と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   アマミウミコチョウ Gastropteron sp. 1　　白・橙・黒の三色。頭楯と内臓の塊の中央が白い、側足に橙が入る／後ろの突起は短く先がとがる　　　　　　　　　　　側足の橙の幅、地の黒
 *   シラタマウミコチョウ Siphopteron makisig 半透明の白。頭楯は三角形で後ろへ細くなり、前の正中に黄の縦条、わきは赤橙のふち／水管の後ろに白い隆起、頂は赤橙／側足は黄と橙のふち／内臓の塊は不透明な白で後ろに赤橙の輪／むちの突起は先が橙赤／足の中央に黄の縦条／えら4葉（右）
 *   ベニヤカタガイ Aplustrum amplustre　　　殻は象牙色、薄紅の幅広い帯2本を黒い線がふち取る／体は半透明の白でふちが白い／殻長 15mm（全長 20mm の約 6 割）　　　ひれの波
 */
const MAKE = {
  amamikocho(out) {
    const [K, W, OR] = [0x1c1a20, 0xfcfaf4, 0xf47c18];
    const B = wing(out, { w: [[0, 0.08], [0.08, 0.108], [0.26, 0.1], [0.5, 0.17], [0.75, 0.145], [1, 0.03]], h: [[0, 0.09], [0.08, 0.15], [0.26, 0.17], [0.5, 0.3], [0.75, 0.25], [1, 0.03]], paint: (q) => (q.last ? mix(0x34303a, 0x24222a, q.r) : q.k <= 1 && q.t > 0.36 && q.t < 0.86 ? mix(W, 0xf0ece4, q.r) : mix(K, 0x2a2730, q.r)), sole: 0x4c4852 });
    // 頭楯：前が広い三角。中央が白く、ふちは橙と黒
    shield(out, B, { t: [0.01, 0.31], n: 8, half: (u) => 0.86 - 0.52 * u, lift: (u) => 0.013 + 0.045 * u ** 2, hex: (k, u, s, h) => (k === 3 || u > 0.9 ? K : k === 2 || u < 0.13 ? OR : k === 1 ? (u > 0.7 ? K : mix(W, 0xf0ece4, rnd(k + Math.floor(u * 30), s + h))) : W) });
    const o = V(B.X(0.29), B.H(0.29) + 0.01, 0);
    feeler(out, [o, o.clone().add(V(-0.012, 0.045, 0)), o.clone().add(V(-0.034, 0.095, 0))], 0.034, 0.021, [[0, K], [0.55, OR]], { sides: 7 });
    const sides = fold(out, B, { t: [0.22, 0.9], v: 0.76, n: 16, fs: [0, 0.3, 0.55, 0.88, 1], reach: (u) => 0.36 * Math.sin(Math.PI * Math.min(1, 0.09 + 0.87 * u ** 0.85)) ** 0.7, th: [1.12, 0], back: -0.05, wave: (u, s) => 0.016 * Math.sin(u * 13 + s), hex: (k, u, s, h) => (k === 3 ? K : k === 2 ? mix(OR, 0xf89434, rnd(Math.floor(u * 30), s + h)) : k === 1 && rnd(Math.floor(u * 16), s + 3) > 0.12 ? mix(OR, 0xe86c10, rnd(Math.floor(u * 16), h)) : mix(K, 0x2c2932, rnd(k + Math.floor(u * 30), s + h * 4))) });
    sides.forEach((f, k) => { for (let i = 0; i < 16; i++) sheetDot(out, f, 0.08 + 0.84 * rnd(i, k + 4), 0.1 + 0.36 * rnd(i, k + 6), 0.0062, i % 3 ? W : OR); });
    dots(B, 14, [0.34, 0.9], 0.5, 0.0075, (i) => (i % 2 ? OR : K), 11, 0.0045);
    ceras(out, B.P(0.84, 0).add(V(0, -0.012, 0)), V(-0.85, 0.5, 0), 0.095, 0.03, [[0, 1, W], [0.45, 0.72, W], [1, 0, OR]], { sides: 6 }); // 後ろの短くとがる突起
    for (let i = 0; i < 4; i++) { const p = B.P(0.5 + 0.06 * i, 0.7); for (const e of [-1, 1]) out.push([p.clone(), p.clone().add(V(e * 0.017, 0.022, 0.034)), p.clone().add(V(0, 0.036, 0.058)), e > 0 ? 0xf4e8dc : 0xe4d4c8]); }
    eyes(B, 0.12, 0.52, 0.006, 0xf8f8f4);
  },
  shiratamakocho(out) {
    const [T, W, R, Y] = [0xf8f0ec, 0xffffff, 0xf0481c, 0xf8d024];
    const B = wing(out, { w: [[0, 0.07], [0.08, 0.095], [0.26, 0.088], [0.5, 0.155], [0.74, 0.14], [1, 0.03]], h: [[0, 0.085], [0.08, 0.14], [0.26, 0.16], [0.5, 0.29], [0.74, 0.25], [1, 0.03]], paint: (q) => (q.t > 0.35 && !q.last && q.k < 3 ? (q.t > 0.84 && q.t < 0.92 ? R : mix(W, 0xf4f2f0, q.r)) : mix(T, 0xf0e4de, q.r)), sole: Y });
    // 頭楯：後ろへ細くなる三角形。わきは赤橙、前の正中に黄の縦条
    shield(out, B, { t: [0.01, 0.3], n: 9, half: (u) => 0.84 * (1 - u) ** 0.8 + 0.2, lift: (u) => 0.012 + 0.05 * u ** 2, hex: (k, u, s, h) => (k >= 2 ? R : k === 0 && u < 0.5 ? mix(T, W, 0.5) : mix(T, 0xf4e8e2, rnd(k + Math.floor(u * 30), s + h))) });
    B.streak([[0.02, 0, 0.004], [0.08, 0, 0.0095], [0.15, 0, 0.007], [0.19, 0, 0.001]], Y, { sub: 3, lift: 0.025 });
    const o = V(B.X(0.28), B.H(0.28) + 0.012, 0);
    feeler(out, [o, o.clone().add(V(-0.01, 0.06, 0)), o.clone().add(V(-0.028, 0.125, 0))], 0.033, 0.021, [[0, T], [0.45, R]], { sides: 7 });
    ceras(out, o.clone().add(V(-0.022, 0, 0)), V(-0.2, 1, 0), 0.165, 0.017, [[0, 1, W], [0.66, 0.85, W], [1, 0, R]], { sides: 5 }); // 水管の後ろの白い隆起。頂は両わきより高い
    const sides = fold(out, B, { t: [0.2, 0.88], v: 0.76, n: 16, fs: [0, 0.4, 0.8, 0.91, 1], reach: (u) => 0.37 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.88 * u ** 0.8)) ** 0.72, th: [1.15, 0.05], back: -0.16, wave: (u, s) => 0.018 * Math.sin(u * 13 + s), hex: (k, u, s, h) => (k === 3 ? R : k === 2 ? Y : mix(T, 0xf8f0ec, rnd(k + Math.floor(u * 30), s + h * 4))) });
    sides.forEach((f, k) => { for (let i = 0; i < 18; i++) sheetDot(out, f, 0.08 + 0.84 * rnd(i, k + 4), 0.12 + 0.56 * rnd(i, k + 6), 0.004, W, { sides: 4 }); });
    const g = B.P(0.8, 0.42).add(V(0, -0.006, 0)); // むちの突起（右後ろ）
    feeler(out, [g, g.clone().add(V(-0.05, 0.06, 0.03)), g.clone().add(V(-0.125, 0.09, 0.055)), g.clone().add(V(-0.2, 0.075, 0.07))], 0.0125, 0.0055, [[0, T], [0.68, R]], { sides: 5 });
    for (let i = 0; i < 4; i++) { const p = B.P(0.48 + 0.065 * i, 0.7); for (const e of [-1, 1]) out.push([p.clone(), p.clone().add(V(e * 0.018, 0.024, 0.04)), p.clone().add(V(0, 0.04, 0.066)), e > 0 ? 0xfaf0e8 : 0xecdcd2]); }
    eyes(B, 0.13, 0.52, 0.006);
  },
  beniyakata(out) {
    const [IV, PK, K, FL, ED] = [0xf8efdc, 0xf09aa0, 0x1c1416, 0xe4e8ec, 0xffffff];
    const N = 40;
    const skirt = (cx, L, W, y0, amp, nw, ph) => { // 平たい足と、その上の外套のすそ
      const ring = (k, y, w) => Array.from({ length: N }, (_, i) => { const a = (i / N) * 6.2832; const e = 1 + 0.045 * Math.sin(a * 4 + ph) * k ** 3; return V(cx + L * Math.cos(a) * k * e, Math.max(0.003, y + w * Math.sin(a * nw + ph)), W * Math.sin(a) * k * e); });
      const rs = [[0.4, y0 + 0.05, 0], [0.72, y0 + 0.03, amp * 0.3], [0.93, y0 + 0.018, amp * 0.8], [1, y0 + 0.02, amp]].map((r) => ring(...r));
      for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) { const j = (i + 1) % N; const hex = r === 2 ? ED : mix(FL, 0xd0d8e0, rnd(i, r + ph)); out.push([rs[r][i], rs[r + 1][i], rs[r][j], hex], [rs[r + 1][i], rs[r + 1][j], rs[r][j], hex]); }
      for (let i = 0; i < N; i++) out.push([rs[0][i], rs[0][(i + 1) % N], V(cx, y0 + 0.062, 0), FL]);
    };
    skirt(-0.01, 0.49, 0.225, 0, 0.012, 7, 1);
    skirt(-0.05, 0.35, 0.19, 0.045, 0.016, 6, 3);
    // 頭：前へ2枚・殻の前へ2枚の、耳のような張り出し
    const leaf = (o, d, l, w, up) => {
      const side = V(-d.z, 0, d.x).normalize();
      const at = (u, f) => o.clone().addScaledVector(d, l * u).addScaledVector(side, w * f * Math.sin(Math.PI * (0.22 + 0.62 * u))).add(V(0, up * u + 0.012 * Math.sin(f * 4 + u * 5) * u, 0));
      const [us, fs] = [[0, 0.45, 0.9, 1], [-1, -0.45, 0.45, 1]];
      for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const hex = i === 2 ? ED : mix(FL, 0xd0d8e0, rnd(i, k)); out.push([at(us[i], fs[k]), at(us[i + 1], fs[k]), at(us[i], fs[k + 1]), hex], [at(us[i + 1], fs[k]), at(us[i + 1], fs[k + 1]), at(us[i], fs[k + 1]), hex]); }
    };
    for (const s of [-1, 1]) {
      leaf(V(0.33, 0.07, s * 0.025), V(0.8, 0, s * 0.5).normalize(), 0.15, 0.058, 0.012);
      leaf(V(0.31, 0.085, s * 0.04), V(-0.3, 0, s).normalize(), 0.125, 0.055, 0.06);
      feeler(out, [V(0.365, 0.085, s * 0.022), V(0.378, 0.102, s * 0.027)], 0.0068, 0.0045, [[0, 0x101014]], { sides: 5, m: 1 });
    }
    feeler(out, [V(0.2, 0.09, 0), V(0.32, 0.088, 0), V(0.42, 0.065, 0)], 0.058, 0.036, [[0, FL]], { sides: 8 });
    const soft = out.length;
    // 殻：薄い卵形。殻頂は後ろ。色の帯は巻く向き（前後の位置 t）で決まる
    const [xf, xa, R, cy] = [0.275, -0.34, 0.178, 0.195];
    const M = 22;
    const rad = (t) => R * Math.sin(Math.PI * (0.035 + 0.925 * t)) ** 0.62;
    const at = (t, a, lift = 0) => V(xf + (xa - xf) * t, cy + (rad(t) + lift) * Math.cos(a), (rad(t) + lift) * Math.sin(a));
    const bands = [[0.17, 0.39], [0.57, 0.79]]; // 幅の広い薄紅の帯2本
    const ts = [0, 0.05, 0.11, 0.17, 0.28, 0.39, 0.48, 0.57, 0.68, 0.79, 0.87, 0.94, 1];
    for (let i = 0; i < ts.length - 1; i++) {
      const m = (ts[i] + ts[i + 1]) / 2;
      const [a0, b0] = bands.some(([p, q]) => m > p && m < q) ? [PK, 0xe88890] : [IV, 0xf0e4cc];
      for (let k = 0; k < M; k++) { const [a, b] = [(k / M) * 6.2832, ((k + 1) / M) * 6.2832]; const hex = mix(a0, b0, rnd(i * 21 + k, 7)); out.push([at(ts[i], a), at(ts[i], b), at(ts[i + 1], a), hex], [at(ts[i], b), at(ts[i + 1], b), at(ts[i + 1], a), hex]); }
    }
    for (let k = 0; k < M; k++) { const [a, b] = [(k / M) * 6.2832, ((k + 1) / M) * 6.2832]; out.push([at(1, a), at(1, b), V(xa + 0.01, cy, 0), PK], [at(0, a), at(0, b), V(xf - 0.03, cy, 0), IV]); }
    for (const [t, w] of [[0.045, 0.007], ...bands.flatMap(([p, q]) => [[p, 0.009], [q, 0.009]]), [0.93, 0.007]]) for (let k = 0; k < 28; k++) { // 境の黒い線
      const [a, b] = [-2.35 + (4.7 * k) / 28, -2.35 + (4.7 * (k + 1)) / 28];
      out.push([at(t - w, a, 0.0035), at(t - w, b, 0.0035), at(t + w, a, 0.0035), K], [at(t - w, b, 0.0035), at(t + w, b, 0.0035), at(t + w, a, 0.0035), K]);
    }
    const heart = V((xf + xa) / 2, cy, 0); // 面の向きをそろえる（平たいひれは位置から推し量ると裏返る）
    out.forEach((f, i) => { const n = f[1].clone().sub(f[0]).cross(f[2].clone().sub(f[0])); if (n.dot(i < soft ? V(0, 1, 0) : f[0].clone().sub(heart)) < 0) [f[1], f[2]] = [f[2], f[1]]; });
    return true; // 面の向きは決めてある
  },
};
/** 頭楯類（id → 形） */
export const HEAD_C = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; const wound = make(out); const g = finish(out); if (wound) g[0].userData.wound = true; return g; }]));
