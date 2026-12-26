import { fold, shield, sheetDot } from '../creatureSlugSheet.js';
import { V, mixHex, rnd, loft, feeler, eyes, finish } from './kit106.js';

/**
 * 第106弾：アオスジツバメガイ（Chelidonura varians）。黒〜濃紺のビロードの体を、電気のような青い線がふちどる。全長1（左の長い尾を含む）、+X が頭、y=0 が底、左は −Z。
 * 青い線：頭楯のふち・頭の正中・側足のふち・尾の外のふち・2本の尾の間。頭楯は左右へ大きく張り出し、前のふちに短い感覚毛。左の尾が右より明らかに長い。
 */
export function aosujitsubame() {
  const out = [];
  const [K, K2, BL] = [0x0e0e18, 0x1a1a2c, 0x1c74f4];
  const black = (k, u, s, h) => mixHex(K, K2, rnd(k + Math.floor(u * 30), s + h * 4));
  const B = loft(out, {
    x1: -0.2, w: [[0, 0.08], [0.06, 0.084], [0.3, 0.064], [0.55, 0.076], [0.8, 0.07], [1, 0.04]], h: [[0, 0.045], [0.06, 0.08], [0.3, 0.1], [0.6, 0.112], [0.85, 0.09], [1, 0.05]],
    n: 14, foot: 1.05, nose: 0.05, sole: 0x24243a, paint: (q) => mixHex(K, K2, q.r),
  });
  // 頭楯：前が広く、左右の角が張り出す。ふちは青
  const half = (u) => 1.32 - 0.62 * Math.sin(u * 1.9) - 0.12 * u ** 4;
  shield(out, B, { t: [0, 0.46], n: 10, half: (u) => Math.min(1, half(u)), lift: () => 0.012, hex: (k, u, s, h) => (k >= 2 ? BL : black(k, u, s, h)) });
  for (const s of [-1, 1]) { // 左右に張り出す角（平たい三角の葉）
    const [a, b] = [V(0.496, 0.03, s * 0.045), V(0.36, 0.064, s * 0.066)];
    const us = [0, 0.35, 0.7, 1];
    const lo = us.map((u) => a.clone().lerp(V(0.478, 0.044, s * 0.138), u).add(V(0.012 * Math.sin(u * 3.1), 0, 0)));
    const hi = us.map((u) => b.clone().lerp(V(0.42, 0.05, s * 0.142), u).add(V(-0.004 * Math.sin(u * 3.1), 0.004 * Math.sin(u * 3.1), 0)));
    for (let i = 0; i < 3; i++) {
      const quad = (p, q, r, w, hex) => out.push([p, q, r, hex], [q, w, r, hex]);
      const f = (i0, k) => lo[i0].clone().lerp(hi[i0], k);
      quad(f(i, 0.14), f(i, 0.86), f(i + 1, 0.14), f(i + 1, 0.86), mixHex(K, K2, rnd(i, s + 3)));
      quad(f(i, 0), f(i, 0.14), f(i + 1, 0), f(i + 1, 0.14), BL);
      quad(f(i, 0.86), f(i, 1), f(i + 1, 0.86), f(i + 1, 1), BL);
      const dn = V(0, -0.016, 0); // 裏
      out.push([lo[i], hi[i], lo[i + 1].clone().lerp(hi[i + 1], 0.5).add(dn), 0x14142a], [lo[i], lo[i + 1], lo[i].clone().lerp(hi[i], 0.5).add(dn), 0x14142a]);
    }
    out.push([lo[3], hi[3], lo[3].clone().lerp(hi[3], 0.5).add(V(0, 0, s * 0.02)), BL]);
    for (let i = 0; i < 7; i++) { // 前のふちの感覚毛
      const p = V(0.499 - 0.0004 * i * i, 0.043 - 0.0008 * i, s * (0.008 + 0.0165 * i));
      out.push([p.clone().add(V(0, 0, 0.0014)), p.clone().add(V(0, 0, -0.0014)), p.clone().add(V(0.015, 0.001, s * 0.003)), 0x8cb4f8]);
    }
  }
  // 頭の正中の青い線
  B.streak([[0.02, 0, 0.0036], [0.2, 0, 0.0044], [0.4, 0, 0.0036], [0.455, 0, 0.0016]], BL, { sub: 3, lift: 0.0155 });
  // 側足：背中へ折り返し、ふちが青い
  const at = fold(out, B, { t: [0.36, 0.97], v: 0.84, n: 14, fs: [0, 0.45, 0.915, 1], reach: (u) => 0.128 * Math.sin(Math.PI * (0.1 + 0.8 * u)) ** 0.55, th: [0.6, -0.9], wave: (u, s) => 0.004 * Math.sin(u * 11 + s), hex: (k, u, s, h) => (k === 2 ? BL : black(k, u, s, h)) });
  at.forEach((f, k) => { for (let i = 0; i < 7; i++) sheetDot(out, f, 0.1 + 0.8 * rnd(i, k + 5), 0.2 + 0.5 * rnd(i, k + 8), 0.0036, 0x2c58b8, { sides: 4 }); });
  // 外套楯の後ろ：二またの平たい尾。左が長い。外のふちと、尾の間に青い線
  const root = V(-0.17, 0.07, 0);
  for (const [s, l] of [[-1, 0.33], [1, 0.19]]) {
    const us = [0, 0.15, 0.32, 0.5, 0.68, 0.85, 1];
    const wd = [0.034, 0.036, 0.033, 0.028, 0.021, 0.013, 0.002];
    const c = us.map((u) => root.clone().add(V(-l * u, -0.03 * u - 0.012 * u * u, s * (0.034 + 0.034 * Math.sin(u * 2.4) - 0.012 * u))));
    const p = (i, k, y = 0) => c[i].clone().add(V(0, 0.012 * (1 - k * k) * (1 - us[i] * 0.6) + y, wd[i] * k));
    for (let i = 0; i < 6; i++) {
      const strip = (k0, k1, hex) => out.push([p(i, k0), p(i, k1), p(i + 1, k0), hex], [p(i, k1), p(i + 1, k1), p(i + 1, k0), hex]);
      strip(-0.72, 0, mixHex(K, K2, rnd(i, 21 + s)));
      strip(0, 0.72, mixHex(K, K2, rnd(i, 22 + s)));
      strip(-1, -0.72, BL);
      strip(0.72, 1, BL);
      const under = (j) => c[j].clone().add(V(0, -0.012 * (1 - us[j]), 0));
      out.push([p(i, -1), under(i), p(i + 1, -1), 0x16162a], [under(i), under(i + 1), p(i + 1, -1), 0x16162a], [p(i, 1), under(i), p(i + 1, 1), 0x16162a], [under(i), under(i + 1), p(i + 1, 1), 0x16162a]);
    }
  }
  // 2本の尾の間をふちどる青い線（U字）
  const u0 = Array.from({ length: 7 }, (_, i) => { const a = -1.4 + (2.8 * i) / 6; return V(-0.215 - 0.03 * (1 - Math.cos(a)) + 0.012, 0.072, 0.03 * Math.sin(a)); });
  for (let i = 0; i < 6; i++) { const w = V(0.008, 0.002, 0); out.push([u0[i], u0[i + 1], u0[i].clone().add(w), BL], [u0[i + 1], u0[i + 1].clone().add(w), u0[i].clone().add(w), BL]); }
  // 尾の根元をおおう外套楯の後ろ
  const cap = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return V(-0.165 - 0.035 * Math.sin(a), 0.078, 0.072 * Math.cos(a)); });
  for (let i = 0; i < 8; i++) out.push([cap[i], cap[i + 1], V(-0.1, 0.112, 0), mixHex(K, K2, rnd(i, 31))]);
  eyes(B, 0.05, 0.3, 0.0048, 0xd8e4f4);
  return finish(out);
}
