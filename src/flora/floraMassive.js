import * as THREE from 'three';
import { Unit, V, at, rgb, mix, stick, tube, disc } from './floraKit.js';
import { TAU, clamp, smooth, dome, perp } from './floraParts.js';
import { noise3 } from '../tanks/rockNoise.js';

/**
 * 塊状・柱状のサンゴとシャコガイの1群体の形。
 *   ハマサンゴ … こぶ（葉片）を増やしながら半球に育つ。表面は細かな莢でざらつく
 *   ノウサンゴ … 迷路状に曲がりくねる畝と溝
 *   アオサンゴ（Heliopora coerulea）… 平たい指・板の形に立つ。生きた表面は灰青色〜緑褐色で、先は淡い
 *   オオシャコガイ（Tridacna gigas）… 5本の大きなひだで噛み合う2枚の殻。褐色〜緑の外套膜に青緑の斑、出水管
 */

export function porites(S, lv, r, pal, lite) {
  const u = new Unit().shade(S * 0.22, 0.6);
  const R = S / 2;
  const c0 = rgb([0xb0924e, 0x7c8e66, 0x9c7c84][pal]);
  const c1 = rgb([0xe4d492, 0xbccc98, 0xdcbcc4][pal]);
  // こぶは育つほど増える
  const lobes = Array.from({ length: 5 + Math.round(11 * lv) }, () => V(r() - 0.5, r() * 0.9 + 0.08, r() - 0.5).normalize());
  const hill = (n) => {
    let f = 0;
    for (const l of lobes) f = Math.max(f, (n.dot(l) - 0.74) / 0.26);
    return Math.sqrt(Math.max(0, f));
  };
  dome(u, R, 0.76, lite ? 6 : 9, (n) => 0.78 + 0.28 * hill(n) + 0.035 * noise3(n.x * 11, n.y * 11, n.z * 11, 5), (n) =>
    mix(c0, c1, clamp(0.12 + hill(n) * 0.8 + noise3(n.x * 6, n.y * 6, n.z * 6, 9) * 0.3)));
  return u;
}

export function brain(S, lv, r, pal, lite) {
  const u = new Unit().shade(S * 0.2, 0.62);
  const R = S / 2;
  const ridge = rgb([0xb4c078, 0xd4b080, 0x8cbcac][pal]);
  const groove = rgb([0x385c2c, 0x6c4a2a, 0x22585a][pal]);
  const seed = 1 + Math.floor(r() * 500);
  // なめらかなノイズの等高線を畝にすると、曲がりくねった迷路になる
  const wave = (n) => Math.sin((noise3(n.x * 2.5, n.y * 2.5, n.z * 2.5, seed) + 0.45 * noise3(n.x * 5, n.y * 5, n.z * 5, seed + 9)) * 17);
  dome(u, R, 0.72, lite ? 10 : 17, (n) => 0.96 + 0.075 * smooth(-0.5, 0.5, wave(n)), (n) => mix(groove, ridge, smooth(-0.35, 0.3, wave(n))));
  return u;
}

export function heliopora(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.45, 0.55);
  const R = S / 2;
  const c0 = rgb([0x2c5474, 0x41685c, 0x45488c][pal]);
  const c1 = rgb([0x5c98bc, 0x74a488, 0x7c80cc][pal]);
  const tip = rgb([0xb8e4f4, 0xd4f0cc, 0xd0d0fc][pal]);
  u.add(disc(R * 0.85, 12, 2, (t) => R * 0.18 * (1 - t * t)), c0);
  const n = 7 + Math.round(11 * lv);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r() * 0.5;
    const d = i ? R * 0.68 * Math.sqrt(i / n) : 0;
    const H = R * (0.7 - 0.25 * (d / R) + r() * 0.55);
    const w = R * (0.09 + r() * 0.065);
    const yaw = a + Math.PI / 2 + (r() - 0.5);
    const lean = (d / R) * 0.22;
    // 平たい指：上ほど幅が広がり、先は丸い切れ込みで分かれる
    const pts = [0, 0.3, 0.55, 0.78, 0.92, 1].map((t) => V(0, H * t, 0));
    const g = tube(pts, (t) => w * (0.85 + 0.45 * t) * (t > 0.95 ? 0.5 : t > 0.85 ? 0.85 : 1), 9, 0.3);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k) / H;
      const x = p.getX(k) * 1.75;
      p.setXYZ(k, x, p.getY(k) + Math.sin((x / w) * 2.9 + i) * w * 1.1 * smooth(0.62, 1, y), p.getZ(k) * 0.48 + Math.sin(y * 4 + i) * w * 0.25);
    }
    u.add(g, (k, q) => {
      const t = q.getY(k) / H;
      return t > 0.9 ? mix(c1, tip, (t - 0.9) * 8) : mix(c0, c1, clamp(t + noise3(q.getX(k) * 120, q.getY(k) * 120, i, 6) * 0.3));
    }, at([Math.cos(a) * d, 0, Math.sin(a) * d], [Math.sin(yaw) * lean, yaw, Math.cos(yaw) * lean]));
    g.dispose();
  }
  return u;
}

export function shakogai(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.2, 0.55);
  const L = S;
  const shell = rgb(0xe4ddc8);
  const shellD = rgb(0xa89c80);
  const m0 = rgb([0x34582c, 0x6a5226, 0x205068][pal]);
  const m1 = rgb([0x40e0d0, 0x78d8f0, 0xb4f060][pal]);
  const prof = (t) => Math.sin(Math.PI * clamp(t, 0.015, 0.985)) ** 0.55;
  const tooth = (t) => Math.abs(Math.sin(t * Math.PI * 5)); // 大きなひだ
  const rimY = (t) => (0.35 + tooth(t) * 0.085) * L * prof(t);
  const rimZ = (t) => (0.2 + tooth(t) * 0.05) * L * prof(t);
  // 2枚の殻：ちょうつがい（下）から、ひだの波打つ縁（上）へ。成長線が帯になる
  const NU = 30;
  const NV = 6;
  const pt = (s, i, j) => {
    const t = i / NU;
    const v = j / NV;
    const fold = tooth(t) * v;
    return V((t - 0.5) * L * (0.86 + 0.14 * v), (Math.sin(v * Math.PI * 0.5) * 0.35 + fold * 0.085) * L * prof(t), s * (0.035 + 0.165 * Math.sin(v * Math.PI * 0.55) + fold * 0.055) * L * prof(t));
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const c = mix(shellD, shell, clamp((j % 2 ? 0.3 : 0.75) + tooth((i + 0.5) / NU) * 0.45 - 0.2));
      const [a, b, d, e] = [pt(s, i, j), pt(s, i + 1, j), pt(s, i, j + 1), pt(s, i + 1, j + 1)];
      u.tri(a, b, d, c);
      u.tri(b, e, d, c);
    }
  }
  // 外套膜：殻の縁を覆って波打ち、中央は入水管の溝。斑は面ごとに塗る
  const MW = 8;
  const MU = 60;
  const mp = (i, j) => {
    const t = i / MU;
    const v = (j / MW) * 2 - 1;
    const edge = Math.abs(v) ** 2;
    return V((t - 0.5) * L * 0.95, rimY(t) + (0.045 * (1 - edge) - 0.015 * edge) * L * prof(t) + Math.sin(t * 44 + v * 3) * 0.008 * L * Math.abs(v), v * rimZ(t) * 0.95);
  };
  const sw = (p) => 0.004 * L * clamp(Math.abs(p.z) / (0.2 * L));
  for (let i = 0; i < MU; i++) for (let j = 0; j < MW; j++) {
    const spot = noise3(i * 0.83, j * 1.9, pal, 12);
    const blotch = noise3(i * 0.19, j * 0.4, pal + 3, 5);
    const ground = mix(m0, rgb(0x6c5a24), Math.max(0, blotch));
    const c = j === MW / 2 - 1 || j === MW / 2 ? mix(ground, [0, 0, 0], 0.3) : spot > 0.55 ? mix(ground, m1, 0.8) : (j === 0 || j === MW - 1) && i % 3 === 0 ? mix(ground, m1, 0.6) : mix(ground, m1, Math.max(0, spot) * 0.25);
    u.tri(mp(i, j), mp(i + 1, j), mp(i, j + 1), c, sw);
    u.tri(mp(i + 1, j), mp(i + 1, j + 1), mp(i, j + 1), c, sw);
  }
  // 出水管：中央寄りに立つ円い筒
  const base = V(-0.13 * L, rimY(0.37) + 0.02 * L, 0);
  u.add(stick(0.05 * L, 0.026 * L, 0.06 * L, 10), mix(m0, m1, 0.3), at(base));
  const mouth = new THREE.RingGeometry(0.012 * L, 0.03 * L, 10, 1).rotateX(-Math.PI / 2);
  u.add(mouth, m1, at(base.clone().add(V(0, 0.06 * L, 0))));
  mouth.dispose();
  return u;
}
