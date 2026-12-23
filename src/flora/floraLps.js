import * as THREE from 'three';
import { Unit, V, at, rgb, mix, stick, disc } from './floraKit.js';
import { TAU, clamp, smooth, perp, star, featherStar, limb, dome, curvePts } from './floraParts.js';
import { noise3 } from '../tanks/rockNoise.js';

/**
 * ポリプ（軟体部）の目立つサンゴの1群体の形。
 *   ハナガササンゴ（Goniopora）… 長いポリプが骨格から密に伸びる。触手は24本
 *   ミズタマサンゴ（Plerogyra sinuosa）… 昼は水滴形の袋（気胞）をふくらませる。袋には細い筋がある
 *   アザミサンゴ（Galaxea fascicularis）… 筒状の莢の集まり。縁から隔壁がとげのように突き出す
 *   オオバナサンゴ（Trachyphyllia geoffroyi）… 砂地に置かれる、肉厚で大きなひだの単体〜数口の群体
 *   クダサンゴ（Tubipora musica）… 赤い管がパイプオルガンのように並び、横の板でつながる。ポリプは羽状の触手8本
 */

export function goniopora(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.45, 0.55);
  const R = S / 2;
  const skel = rgb(0x8c7458);
  const stalk = rgb([0x7c9c5c, 0xb06878, 0x9c7c54][pal]);
  const tent = rgb([0xa8d878, 0xf4a0b4, 0xd4b478][pal]);
  const oral = rgb([0xf4ffcc, 0xfff0d0, 0xf8f4e0][pal]);
  dome(u, R * 0.6, 0.7, 4, (n) => 1 + noise3(n.x * 4, n.y * 4, n.z * 4, 7) * 0.12, () => skel);
  const n = Math.round(46 + 70 * lv);
  const len = 0.014 + R * 0.4;
  const pr = 0.0055 + R * 0.055;
  const sw = (v) => 0.24 * len * clamp((v.length() - R * 0.5) / len) ** 1.5;
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 0.95;
    const a = i * 2.39996;
    const out = V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
    const p0 = V(out.x * R * 0.55, out.y * R * 0.4, out.z * R * 0.55);
    const dir = out.clone().add(V((r() - 0.5) * 0.35, 0.3 + (r() - 0.5) * 0.3, (r() - 0.5) * 0.35)).normalize();
    const L = len * (0.75 + r() * 0.45);
    const pts = curvePts(p0, dir, L, perp(dir, r() * TAU).multiplyScalar(0.15));
    limb(u, pts, 0.0016 + R * 0.016, 0.0012 + R * 0.012, 3, stalk, { cap: 0, sway: sw });
    const end = pts[2];
    // 24本の触手：長短2列
    star(u, end, dir, pr, 12, stalk, { tip: tent, lift: 0.15, w: 0.14, sway: sw });
    star(u, end, dir, pr * 0.66, 12, tent, { tip: tent, lift: 0.55, w: 0.18, sway: sw, spin: TAU / 24 });
    star(u, end.clone().addScaledVector(dir, pr * 0.06), dir, pr * 0.24, 4, oral, { lift: 0.5, w: 0.7, sway: sw });
  }
  return u;
}

export function plerogyra(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.4, 0.66);
  const R = S / 2;
  const skel = rgb(0xc4b496);
  const c0 = rgb([0xd8d4c0, 0xb8d8b0, 0xd8c4d0][pal]);
  const c1 = rgb([0xfaf8ec, 0xe8fce0, 0xfcecf4][pal]);
  u.add(stick(R * 0.32, R * 0.62, R * 0.4, 10), skel);
  const g = new THREE.SphereGeometry(1, 9, 6);
  const n = Math.round(26 + 24 * lv);
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 0.9;
    const a = i * 2.39996;
    const out = V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
    const br = R * (0.17 + r() * 0.08) * (1.2 - 0.3 * lv);
    const p = V(out.x * R * 0.72, R * 0.38 + out.y * R * 0.5, out.z * R * 0.72);
    // 水滴形：先がふくらみ、縦の細い筋が入る
    u.add(g, (k, q) => {
      const stripe = Math.round((Math.atan2(q.getZ(k), q.getX(k)) / TAU) * 9) % 2 ? 0.25 : 0;
      return mix(c0, c1, clamp(0.55 + q.getY(k) * 0.45 - stripe));
    }, at(p, out, [br, br * (1.2 + r() * 0.35), br]), br * 0.05);
  }
  g.dispose();
  return u;
}

export function galaxea(S, lv, r, pal) {
  const u = new Unit().shade(0.018, 0.55);
  const skel = rgb([0x6c5c3c, 0x3c5c44, 0x6c3c4c][pal]);
  const wall = rgb([0xa89464, 0x64a070, 0xac6478][pal]);
  const tipC = rgb([0xfcfcdc, 0xd8ffd8, 0xffd8e8][pal]);
  u.add(disc(0.022, 9, 1, (t) => 0.006 * (1 - t * t)), skel);
  for (let k = 0; k < 6; k++) {
    const d = k ? 0.0145 : 0;
    const a = k * (TAU / 5) + r() * 0.4;
    const base = V(Math.cos(a) * d, 0.002, Math.sin(a) * d);
    const dir = V(Math.cos(a) * d * 16 + (r() - 0.5) * 0.2, 1, Math.sin(a) * d * 16 + (r() - 0.5) * 0.2).normalize();
    const h = 0.008 + r() * 0.012;
    const rr = 0.0042 + r() * 0.0014;
    const top = base.clone().addScaledVector(dir, h);
    limb(u, [base, top], rr * 0.85, rr, 6, (t) => mix(skel, wall, t), { cap: 0 });
    // 縁から突き出す隔壁のとげと、そのあいだの触手
    star(u, top, dir, rr * 1.25, 12, wall, { tip: tipC, lift: 0.55, w: 0.13 });
    star(u, top, dir, rr * 1.9, 6, wall, { tip: tipC, lift: 1.1, w: 0.07, sway: 0.0012, spin: 0.3 });
    star(u, top, dir, rr * 0.85, 6, mix(wall, [0, 0, 0], 0.35), { lift: 0.05, w: 0.55 });
  }
  return u;
}

export function trachyphyllia(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.25, 0.55);
  const R = S / 2;
  const c0 = rgb([0xb4263c, 0x2c8c5c, 0x8c3c8c][pal]);
  const c1 = rgb([0x50c878, 0xf4845c, 0x60b4d8][pal]);
  const mouth = rgb([0xc8f4a8, 0xfcd878, 0xbcecfc][pal]);
  const skel = rgb(0xcfc4ac);
  const H = S * 0.2;
  u.add(stick(R * 0.24, R * 0.72, H, 12), skel);
  const ph = r() * 6;
  // 外形は大きく2〜3つにくびれたひだ。中心から縁へ、肉厚に盛り上がってから折り返す
  const rim = (a) => R * (0.86 + 0.14 * Math.cos(a * 2 + ph) + 0.08 * Math.cos(a * 5 + ph * 2));
  const NA = 44;
  const prof = [[0, 0.42], [0.16, 0.34], [0.34, 0.5], [0.52, 0.86], [0.7, 1.05], [0.86, 0.92], [1, 0.55], [0.93, 0.1], [0.72, -0.02]];
  const pt = (i, j) => {
    const a = (i / NA) * TAU;
    const [rr, y] = prof[j];
    const fold = Math.sin(a * 9 + ph) * 0.11 * Math.sin(rr * Math.PI);
    return V(Math.cos(a) * rim(a) * rr, H + (y * 0.55 + fold) * R * 0.5, Math.sin(a) * rim(a) * rr * 0.78);
  };
  const colorOf = (i, j) => {
    if (j === 0) return mouth;
    const stripe = Math.sin((i / NA) * TAU * 14 + j) > 0.45;
    if (j <= 2) return mix(c1, mouth, stripe ? 0.5 : 0);
    if (j >= prof.length - 3) return mix(c0, [0, 0, 0], (j - 6) * 0.14);
    return stripe ? mix(c0, c1, 0.55) : c0;
  };
  for (let i = 0; i < NA; i++) for (let j = 0; j < prof.length - 1; j++) {
    const c = colorOf(i, j);
    const sw = j > 2 && j < 6 ? 0.012 * S : 0;
    u.tri(pt(i, j), pt(i + 1, j), pt(i, j + 1), c, sw);
    u.tri(pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), c, sw);
  }
  return u;
}

export function tubipora(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.4, 0.55);
  const R = S / 2;
  const red = rgb([0xa82c24, 0xb83c2c, 0x8c2030][pal]);
  const redL = mix(red, [1, 0.8, 0.7], 0.25);
  const stem = rgb([0x748c70, 0x8c7c90, 0x6c8890][pal]);
  const pol = rgb([0xa8d0a0, 0xc4b4d8, 0x9cd4d4][pal]);
  const n = Math.round(42 + 40 * lv);
  const pr = 0.006 + R * 0.05;
  const H = R * 0.72;
  // 横の板（ストロン板）：管を何段かでつなぐ
  for (const [y, k] of [[0.32, 0.72], [0.62, 0.55]]) u.add(disc(R * k, 16, 2, (t, a) => H * y - t * t * H * 0.2 + Math.sin(a * 5) * R * 0.02), redL);
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt((i + 0.5) / n);
    const a = i * 2.39996;
    const out = V(Math.cos(a) * t * 0.62, 1 - t * 0.3, Math.sin(a) * t * 0.62).normalize();
    const base = V(Math.cos(a) * t * R * 0.4, 0, Math.sin(a) * t * R * 0.4);
    const L = H * (1.1 - 0.18 * t + (r() - 0.5) * 0.16);
    const top = base.clone().addScaledVector(out, L);
    limb(u, [base, top], 0.0014 + R * 0.015, 0.0016 + R * 0.021, 5, (q) => mix(red, redL, q), { cap: 0 });
    const head = top.clone().addScaledVector(out, pr * 0.55);
    limb(u, [top, head], 0.001 + R * 0.01, 0.001 + R * 0.01, 3, stem, { cap: 0 });
    featherStar(u, head, out, pr * (0.85 + r() * 0.3), mix(stem, pol, 0.5), { tip: pol, lift: 0.3, sway: 0.002 });
  }
  return u;
}
