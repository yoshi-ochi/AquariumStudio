import { V, mix, rnd, tube, loft, finish } from './creatureSlugLoft.js';
import { comb } from './creatureSlugMantleHalgerda.js';
import { grid } from './creatureSlugMantleVerconia.js';

/**
 * 背に花形のえらが無い、外套と口の幕をもつ種（第12弾、2026-12-23、参照なし型）：フシエラガイ類とタテジマウミウシ類。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　　　記載の形と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   カメノコ Pleurobranchus peronii　　　　卵形で背がふくらみ、外套の前に切れ込み。鈍い低いいぼが密で、鮮赤の地にいぼごとに暗紫の輪と中央の点　　　　　　　いぼの数
 *   チギレ Tomoberthella martensi　　　　　平たい楕円。前縁の中央に深い切れ込み、触角は基部で癒合。外套は4区画に分かれ境に線／口の幕は台形で外套より広い　　白っぽい地に暗褐の斑の型
 *   ウミフクロウ Pleurobranchaea japonica　外套は卵形で足より狭い。黄灰に暗褐の網目、足・口の幕のふちと触角の先はクリーム色／口の幕は大きな台形／左右の触角は大きく離れる
 *   ハナオトメ Dermatobranchus ornatus　　平たい。灰〜緑灰に★頂の平たい橙のいぼが散り、黒い小点／外套・足・口の幕のふちは赤黄／触角は黒に白い縦ひだ　　　いぼの数
 *   オトメ D. otome　　　　　　　　　　　乳白に浅い縦溝、黒い小斑を淡褐の輪が囲み、前に弧の暗い横帯／触角は赤橙で先が白／口の幕と足は白　　　　　　　　　斑の数
 *   ダイオウタテジマ Armina major　　　　黒に白い縦線（口の幕にも）、外套・口の幕・足のふちは黄／触角のひだは朱色　　　　　　　　　　　　　　　　　　　　　線の数 片側9
 */
/** 外套が足の上へ張り出す断面（最後の帯が、外套の下から足のふちへ入る） */
const EAVE = [[0, 1], [0.4, 0.95], [0.72, 0.8], [0.92, 0.55], [1, 0.34], [0.93, 0.24]];

/** 口の幕（頭楯）：前へ広がる平たい半円〜台形。at(a, f)：a は -1（左）→ 1（右）、f は根元 0 → ふち 1 */
function veil(out, { x, rx, rz, h, y = 0.022, sq = 1, n = 12, paint, under }) {
  const at = (a, f) => {
    const g = a * 1.62;
    const [c, s] = [Math.cos(g), Math.sin(g)];
    const k = f / Math.max(Math.abs(c), Math.abs(s)) ** sq; // sq が大きいほど角ばる
    return V(x + rx * c * k, y + h * (1 - f * f), rz * s * k);
  };
  const fs = [0, 0.45, 0.88, 1];
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1];
    for (let k = 0; k < 3; k++) {
      const [p, q, r, w] = [at(a, fs[k]), at(a, fs[k + 1]), at(b, fs[k]), at(b, fs[k + 1])];
      out.push([p, q, w, paint(k, (a + b) / 2, rnd(i, k))]);
      if (k) out.push([p, w, r, paint(k, (a + b) / 2, rnd(i, k + 5))]);
    }
    const low = (g) => at(g, 1).setY(0.008).addScaledVector(V(-1, 0, 0), 0.004);
    out.push([at(a, 1), low(a), low(b), under], [at(a, 1), low(b), at(b, 1), under]);
  }
  return at;
}
const strip = (out, pts, w, hex, lift = 0.003) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const d = pts[i + 1].clone().sub(pts[i]).setY(0).normalize();
    const o = V(-d.z * w, 0, d.x * w);
    const [a, b] = [pts[i].clone().add(V(0, lift, 0)), pts[i + 1].clone().add(V(0, lift, 0))];
    out.push([a.clone().add(o), a.clone().sub(o), b.clone().add(o), hex], [a.clone().sub(o), b.clone().sub(o), b.clone().add(o), hex]);
  }
};
/** 縦ひだのある触角：柄 → 縦に色の分かれたこん棒 → 先 */
const pleated = (out, base, dir, len, r, [stem, a, b, tip]) => {
  const d = dir.clone().normalize();
  const x = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
  const z = d.clone().cross(x);
  const o = (u) => base.clone().addScaledVector(d, len * u);
  tube(out, [[base, r * 0.6, stem], [o(0.42), r * 0.62, stem]], 5);
  const ring = (u, k) => Array.from({ length: 10 }, (_, i) => { const g = (i / 10) * 6.2832; const e = r * k * (i % 2 ? 0.78 : 1); return o(u).addScaledVector(x, Math.cos(g) * e).addScaledVector(z, Math.sin(g) * e); });
  const R = [ring(0.4, 0.62), ring(0.62, 1), ring(0.88, 0.8)];
  for (let k = 0; k < 2; k++) for (let i = 0; i < 10; i++) { const j = (i + 1) % 10; const hex = i % 2 ? a : b; out.push([R[k][i], R[k][j], R[k + 1][i], hex], [R[k][j], R[k + 1][j], R[k + 1][i], hex]); }
  for (let i = 0; i < 10; i++) out.push([R[2][i], R[2][(i + 1) % 10], o(1), tip]);
};
/** フシエラガイ類の巻いた触角（左右の根元が寄る） */
const rolled = (out, x, y, z, s, len, r, cols) => { const b = V(x, y, s * z); const d = V(0.62, 0.62, s * 0.42).normalize(); const o = (u) => b.clone().addScaledVector(d, len * u); tube(out, [[b, r, cols[0]], [o(0.5), r * 0.92, cols[0]], [o(0.85), r * 0.95, cols[1]], [o(1), r * 0.7, cols[2]], [o(0.9), 0, 0x2a2024]], 5); };

const MAKE = {
  kamenokofushiera: (out) => {
    const B = loft(out, {
      x0: 0.4, w: [[0, 0.1], [0.1, 0.17], [0.35, 0.235], [0.6, 0.25], [0.82, 0.2], [0.95, 0.11], [1, 0.03]], h: [[0, 0.09], [0.12, 0.17], [0.4, 0.25], [0.65, 0.25], [0.88, 0.16], [1, 0.05]],
      foot: 0.86, sec: EAVE, n: 18, nose: -0.25, sole: 0xe88868, paint: (q) => (q.last ? mix(0xe87050, 0xd85c40, q.r) : q.k === 4 ? 0xe04a34 : mix(0xb02a24, 0x9c2024, q.r)),
    });
    const at = veil(out, { x: 0.36, rx: 0.1, rz: 0.115, h: 0.02, y: 0.035, sq: 0.6, paint: (k, a, r) => (k === 2 ? 0xf08060 : mix(0xe05a40, 0xcc4430, r)), under: 0xc84838 });
    for (let i = 0; i < 7; i++) { const p = at(-0.8 + 0.267 * i, 0.6); out.push([p.clone().add(V(0.006, 0.004, 0)), p.clone().add(V(-0.005, 0.004, 0.006)), p.clone().add(V(-0.005, 0.004, -0.006)), 0x5c1a3c]); }
    for (const [t, v, r] of grid(9, 4, rnd, 0.42)) { // 低いいぼ：暗紫の輪の中に鮮赤、中央に点
      if (t < 0.03 || t > 0.97) continue;
      const k = 0.017 + 0.009 * r;
      B.blob(t, v * 0.93, k * 1.2, 0x4c1838, { sides: 7, jag: 0.1, seed: t * 30 + v, lift: 0.002 });
      B.blob(t, v * 0.93, k, 0xe23a24, { sides: 7, jag: 0.1, seed: t * 30 + v, raise: 0.009, cap: 0.55, top: r > 0.7 ? 0xf4a07c : 0xee5434, lift: 0.0035 });
      B.blob(t, v * 0.93, 0.0042, 0x4c1838, { sides: 5, lift: 0.0125 });
    }
    B.blob(0.0, 0, 0.02, 0x4c1420, { sides: 6, sx: 1.4, sz: 0.7, lift: 0.005 }); // 前縁の切れ込み
    for (const s of [-1, 1]) rolled(out, 0.39, 0.075, 0.014, s, 0.105, 0.0165, [0xd84430, 0xf08060, 0xf4b090]);
  },
  chigirefushiera: (out) => {
    const B = loft(out, {
      x0: 0.38, w: [[0, 0.13], [0.08, 0.175], [0.3, 0.235], [0.6, 0.25], [0.84, 0.205], [0.96, 0.11], [1, 0.03]], h: [[0, 0.075], [0.12, 0.125], [0.4, 0.17], [0.65, 0.17], [0.88, 0.115], [1, 0.04]],
      foot: 0.92, sec: EAVE, n: 18, nose: -0.3, sole: 0xf0e6d6, paint: (q) => (q.last ? mix(0xf2e8d8, 0xe4d8c6, q.r) : mix(0xeee2ce, 0xdccdb6, q.r)),
    });
    veil(out, { x: 0.32, rx: 0.145, rz: 0.155, h: 0.02, y: 0.03, sq: 0.85, paint: (k, a, r) => (k === 2 ? 0xfaf4e8 : mix(0xf0e6d6, 0xe2d4c0, r)), under: 0xd8c8b0 });
    // 4区画の境の線（中央と、左右の前わき・後ろ）
    const L = { sub: 3, lift: 0.005 };
    for (const s of [-1, 1]) { B.streak([[0.02, s * 0.12, 0.0035], [0.14, s * 0.42, 0.0045], [0.35, s * 0.58, 0.0045], [0.6, s * 0.6, 0.0045], [0.8, s * 0.42, 0.0045], [0.86, 0, 0.0045]], 0x8a5a3a, L); B.streak([[0.72, s * 0.52, 0.0045], [0.76, s * 0.8, 0.0045], [0.78, s * 0.98, 0.003]], 0x8a5a3a, L); }
    for (const [t, v, r] of grid(8, 3, rnd, 0.8)) if (r > 0.22 && t > 0.05 && t < 0.95) B.blob(t, v * 0.9, 0.0095 + 0.015 * r * r, mix(0x4a3024, 0x643e2a, r), { sides: 8, jag: 0.4, seed: t * 40 + v, sx: 1.15 });
    for (let i = 0; i < 40; i++) B.blob(0.05 + 0.9 * rnd(i, 1), 0.9 * (rnd(i, 2) * 2 - 1), 0.004, i % 2 ? 0x7a5038 : 0xfcf8f0, { sides: 5, seed: i });
    B.blob(0.0, 0, 0.024, 0x7a5a44, { sides: 6, sx: 1.5, sz: 0.6, lift: 0.005 });
    for (const s of [-1, 1]) rolled(out, 0.37, 0.065, 0.012, s, 0.115, 0.0165, [0xeadcc6, 0xf6eee0, 0x8a6048]);
  },
  umifukuro: (out) => {
    const NET = 0x5e3c2e;
    const B = loft(out, {
      x0: 0.36, w: [[0, 0.12], [0.1, 0.145], [0.35, 0.175], [0.6, 0.18], [0.8, 0.13], [0.93, 0.07], [1, 0.02]], h: [[0, 0.1], [0.12, 0.155], [0.4, 0.225], [0.62, 0.22], [0.82, 0.13], [0.94, 0.06], [1, 0.02]],
      foot: [[0, 1.1], [0.4, 1.28], [0.7, 1.4], [0.88, 1.5], [1, 1.1]], sec: [[0, 1], [0.4, 0.95], [0.75, 0.78], [1, 0.48], [0.94, 0.24], [1.08, 0.12]], n: 18, nose: 0, sole: 0x3a2a34,
      paint: (q) => (q.last ? 0xf0e4c8 : mix(0xcdbb9a, 0xbba684, q.r)),
    });
    const V0 = veil(out, { x: 0.31, rx: 0.17, rz: 0.2, h: 0.055, y: 0.03, sq: 1, n: 14, paint: (k, a, r) => (k === 2 ? 0xf2e8cc : mix(0xc8b492, 0xb49e7c, r)), under: 0x8a7258 });
    const net = comb(7, 6, 0.55, 0.92, 5); // 暗褐色の網目
    net.edges.forEach(([i, j], k) => B.streak([[...net.pts[i], 0.0042], [(net.pts[i][0] + net.pts[j][0]) / 2, (net.pts[i][1] + net.pts[j][1]) / 2, 0.0024 + 0.002 * rnd(k, 1)], [...net.pts[j], 0.0042]], NET, { sub: 1, lift: 0.0035 }));
    for (let i = 0; i < 9; i++) { // 口の幕の網目
      const a = -0.86 + 0.215 * i;
      strip(out, [V0(a, 0.45), V0(a + 0.05, 0.66), V0(a - 0.02, 0.86)], 0.0028, NET);
      if (i < 8) strip(out, [V0(a + 0.05, 0.66), V0(a + 0.15, 0.6), V0(a + 0.265, 0.66)], 0.0026, NET);
    }
    for (let i = 0; i < 15; i++) { const p = V0(-0.9 + 0.1286 * i, 0.98); tube(out, [[p, 0.0065, 0xe8dabc], [p.clone().add(p.clone().sub(V(0.3, 0.02, 0)).setY(0.01).normalize().multiplyScalar(0.02)), 0, 0xfaf2dc]], 3); } // 前縁の小さな突起
    for (const s of [-1, 1]) { const b = V(0.33, 0.075, s * 0.105); const d = V(0.35, 0.45, s * 0.85).normalize(); const o = (u) => b.clone().addScaledVector(d, 0.105 * u); tube(out, [[b, 0.021, 0xb89e7c], [o(0.35), 0.0185, 0xa88c6a], [o(0.7), 0.0165, 0xc4ae8c], [o(1), 0.011, 0xf6ecd4], [o(0.92), 0, 0x5e4a3c]], 6); }
    tube(out, [[V(-0.4, 0.045, 0), 0.016, 0xbba684], [V(-0.47, 0.03, 0), 0.01, 0xd8c8a4], [V(-0.505, 0.018, 0), 0, 0xf0e4c8]], 4);
  },
  hanaotome: (out) => {
    const EDGE = 0xf28a20;
    const B = loft(out, {
      x0: 0.35, w: [[0, 0.115], [0.12, 0.15], [0.4, 0.172], [0.7, 0.14], [0.9, 0.07], [1, 0.012]], h: [[0, 0.075], [0.12, 0.115], [0.4, 0.145], [0.7, 0.12], [0.9, 0.06], [1, 0.016]],
      foot: 1.08, sec: EAVE, n: 18, nose: 0, sole: 0xdcdcd4, paint: (q) => (q.last ? EDGE : q.k === 4 ? mix(0xf49a30, EDGE, q.r) : q.v < 0.45 ? mix(0x8c9488, 0x7c8478, q.r) : mix(0xb4bcb0, 0xa2aa9e, q.r)),
    });
    const at = veil(out, { x: 0.32, rx: 0.12, rz: 0.17, h: 0.035, y: 0.03, sq: 0.5, n: 14, paint: (k, a, r) => (k === 2 ? EDGE : mix(0xb8c0b4, 0xa4aca0, r)), under: 0xe07c18 });
    for (let i = 0; i < 16; i++) { const p = at(-0.9 + 0.12 * i, 0.55 + 0.25 * rnd(i, 2)); strip(out, [p, p.clone().add(V(0.007, 0, 0.002))], 0.0035, 0x1c1c1c); }
    for (const [t, v, r] of grid(9, 3, rnd, 0.6)) if (t > 0.06 && t < 0.95) B.blob(t, v * 0.72, 0.0105 + 0.007 * r, 0xf09434, { sides: 7, jag: 0.12, raise: 0.012, cap: 0.72, top: r > 0.5 ? 0xf8b05c : 0xf6a040, seed: t * 40 + v, lift: 0.001 });
    for (let i = 0; i < 50; i++) B.blob(0.03 + 0.92 * rnd(i, 1), 0.74 * (rnd(i, 2) * 2 - 1), 0.0042, 0x1c1c1c, { sides: 5, seed: i, lift: 0.0025 });
    for (const s of [-1, 1]) pleated(out, V(0.35, 0.07, s * 0.026), V(0.35, 1, s * 0.3), 0.105, 0.019, [0xa4aca0, 0x141416, 0xf4f4f0, 0x141416]);
  },
  otomeumiushi: (out) => {
    const B = loft(out, {
      x0: 0.35, w: [[0, 0.1], [0.12, 0.135], [0.4, 0.158], [0.7, 0.13], [0.9, 0.065], [1, 0.012]], h: [[0, 0.075], [0.12, 0.115], [0.4, 0.14], [0.7, 0.115], [0.9, 0.055], [1, 0.016]],
      foot: 1.12, sec: EAVE, n: 18, nose: 0, sole: 0xfaf8f4, paint: (q) => (q.last ? 0xfcfaf6 : mix(0xf4e8dc, 0xe8d8c8, q.r)),
    });
    veil(out, { x: 0.32, rx: 0.11, rz: 0.15, h: 0.032, y: 0.028, sq: 0.5, n: 14, paint: (k, a, r) => (k === 2 ? 0xffffff : mix(0xfcf8f2, 0xeee6dc, r)), under: 0xe8e0d6 });
    for (let j = 0; j < 7; j++) { const v = -0.72 + 0.24 * j; B.streak([[0.03, v * 0.9, 0.0012], [0.25, v, 0.0032], [0.6, v, 0.0032], [0.95, v * 0.85, 0.001]], 0xc8ae98, { sub: 3 }); } // 浅い縦溝
    B.streak([[0.17, -0.72, 0.002], [0.115, -0.38, 0.0085], [0.095, 0, 0.0095], [0.115, 0.38, 0.0085], [0.17, 0.72, 0.002]], 0x4a342c, { sub: 2, lift: 0.0045 }); // 前の弧の横帯
    [[0.24, 0.12], [0.3, -0.36], [0.33, 0.48], [0.41, -0.06], [0.45, -0.6], [0.48, 0.3], [0.55, -0.32], [0.58, 0.6], [0.64, 0.06], [0.69, -0.52], [0.73, 0.36], [0.79, -0.14], [0.86, 0.22], [0.22, -0.62], [0.22, 0.64], [0.9, -0.2]].forEach(([t, v], i) => {
      const r = 0.0078 + 0.004 * rnd(i, 1);
      B.blob(t, v, r * 1.75, 0xc49c78, { sides: 8, jag: 0.15, seed: i, lift: 0.004 });
      B.blob(t, v, r, 0x1e1614, { sides: 7, jag: 0.2, seed: i, lift: 0.0055 });
    });
    for (const s of [-1, 1]) pleated(out, V(0.35, 0.07, s * 0.024), V(0.35, 1, s * 0.3), 0.105, 0.0185, [0xf4e4d8, 0xe84420, 0xf46a34, 0xffffff]);
  },
  daiotatejima: (out) => {
    const [K, W, Y] = [0x1a1a1e, 0xf6f6f0, 0xf4c42c];
    const B = loft(out, {
      x0: 0.34, w: [[0, 0.115], [0.12, 0.145], [0.4, 0.162], [0.7, 0.12], [0.9, 0.055], [1, 0.008]], h: [[0, 0.075], [0.12, 0.12], [0.4, 0.15], [0.7, 0.12], [0.9, 0.058], [1, 0.016]],
      foot: 1.16, sec: EAVE, n: 20, nose: 0, sole: 0xb8a090, paint: (q) => (q.last ? Y : q.k === 4 ? Y : mix(K, 0x26262c, q.r)),
    });
    const at = veil(out, { x: 0.31, rx: 0.15, rz: 0.175, h: 0.042, y: 0.03, sq: 0.35, n: 16, paint: (k, a, r) => (k === 2 ? Y : mix(K, 0x26262c, r)), under: 0xd8a820 });
    for (let j = -9; j <= 9; j++) { // 白い縦線：外側の線ほど前後が短い
      const v = j * 0.078;
      const e = Math.abs(j) / 9;
      B.streak([[0.02 + 0.03 * e, v, 0.0026], [0.3, v, 0.0034], [0.6, v, 0.0032], [0.97 - 0.1 * e, v, 0.0012]], W, { sub: 3 });
    }
    for (let i = 0; i < 15; i++) { const a = -0.92 + 0.1314 * i; strip(out, [at(a, 0.42), at(a, 0.65), at(a, 0.87)], 0.0028, W); }
    for (const s of [-1, 1]) pleated(out, V(0.34, 0.075, s * 0.024), V(0.4, 1, s * 0.25), 0.085, 0.0175, [0x2a2a30, 0xe8401c, 0xf26434, 0xf88a5c]);
  },
};
export const ARMINA = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
