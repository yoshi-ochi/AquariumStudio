import { Unit, V, at, rgb, mix, stick, tube, disc, swayBy } from './floraKit.js';
import { TAU, clamp, smooth, perp, star, bump, limb, fork, curvePts, dome } from './floraParts.js';
import { noise3 } from '../tanks/rockNoise.js';

/**
 * ソフトコーラル・ヤギ類の1群体の形。
 *   トサカ（Dendronephthya）… 骨片の透ける太い幹から枝が分かれ、枝先にポリプの房。野生では高さ1m超（最大1.8m）
 *   アカヤギ（ウミウチワ状）… 1平面の中で枝分かれを繰り返す扇。枝の両側にポリプが並ぶ。流れに直角に広がる
 *   リュウキュウミゾヤギ（鞭状）… 枝分かれしない群体が根元から束になって立つ。縦の溝があり、両側にポリプ
 *   ウミキノコ（Sarcophyton）… 太い柄と、縁が厚く波打つ傘。傘の上面に長いポリプ。径は60cm〜1mに達する
 *   カタトサカ（Sinularia）… 岩を覆う土台から、指のような突起が多数立つ革質の群体
 * トサカ・ヤギ類は骨軸・体がしっかりしていて水流でもほとんどなびかないので揺らさない。
 */

export function tosaka(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.4, 0.66);
  const trunk = rgb(0xf6dce0);
  const vein = rgb([0xe89cac, 0xf4b890, 0xe4a0cc][pal]);
  const poly = [rgb([0xe4343c, 0xf4801c, 0xd02c90][pal]), rgb([0xfc7424, 0xfcc030, 0xf47cc4][pal])];
  const H = S * 0.5;
  const skin = (i, p, v) => (noise3(v.x * 60 / S * 0.2, v.y * 14 / S * 0.2, v.z * 60 / S * 0.2, 11) > 0.12 ? vein : trunk);
  u.add(tube([V(), V(S * 0.02, H * 0.3, 0), V(S * 0.015, H * 0.66, S * 0.01), V(0, H, S * 0.02)], (t) => S * (0.08 - 0.035 * t) + 0.003, 9, 0.6), skin);
  /** 枝先の房：小さなポリプ（とげの束）のかたまり */
  const tuft = (c, out, R) => {
    for (let k = 0; k < 6; k++) {
      const y = 1 - (k + 0.5) / 6 * 1.3;
      const d = V(Math.cos(k * 2.4) * Math.sqrt(1 - y * y), y, Math.sin(k * 2.4) * Math.sqrt(1 - y * y)).addScaledVector(out, 0.5).normalize();
      const p = c.clone().addScaledVector(d, R * 0.7);
      const col = poly[(k + (r() < 0.5 ? 1 : 0)) % 2];
      bump(u, p, d, R * 0.34, R * 0.7, col);
      star(u, p.clone().addScaledVector(d, R * 0.35), d, R * 0.55, 4, col, { tip: mix(col, [1, 1, 1], 0.45), lift: 0.6, w: 0.3, spin: k });
    }
  };
  const n = 5 + Math.round(5 * lv);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r();
    const y0 = H * (0.42 + 0.56 * (i / n));
    const out = V(Math.cos(a), 0.7 + r() * 0.7, Math.sin(a)).normalize();
    const len = S * (0.19 + r() * 0.12);
    const p0 = V(0, y0, 0);
    const pts = curvePts(p0, out, len, V(0, 0.12, 0));
    limb(u, pts, S * 0.032 + 0.002, S * 0.02 + 0.0015, 5, trunk, { cap: 0.6 });
    tuft(pts[2], out, S * 0.062);
    for (let k = 0; k < 2; k++) {
      const d2 = out.clone().add(perp(out, a + k * Math.PI + r()).multiplyScalar(0.85)).normalize();
      const q = p0.clone().addScaledVector(out, len * (0.45 + 0.2 * k));
      const q2 = q.clone().addScaledVector(d2, len * 0.45);
      limb(u, [q, q2], S * 0.016 + 0.001, S * 0.012 + 0.001, 4, vein, { cap: 0 });
      tuft(q2, d2, S * 0.046);
    }
  }
  tuft(V(0, H * 1.04, S * 0.02), V(0, 1, 0), S * 0.07);
  return u;
}

export function akayagi(S, lv, r, pal, lite) {
  const u = new Unit();
  const c = rgb([0xb82820, 0xe0701c, 0xe0c02c][pal]);
  const c2 = mix(c, [1, 1, 1], 0.22);
  const polyp = rgb([0xfce8dc, 0xfcf0c4, 0xfcfce0][pal]);
  const depth = 3 + Math.round(lv * 2) - (lite ? 1 : 0);
  const len0 = S / (1.6 - Math.pow(0.8, depth));
  // 1平面（XY）の中で二又に分かれ続ける。枝どうしは重ならないよう外へ開く
  const grow = (p, ang, len, rad, d) => {
    const dir = V(Math.sin(ang), Math.cos(ang), (r() - 0.5) * 0.1).normalize();
    const end = p.clone().addScaledVector(dir, len);
    const mid = p.clone().lerp(end, 0.5).addScaledVector(V(dir.y, -dir.x, 0), (r() - 0.5) * len * 0.16);
    const col = d >= depth - 1 ? c2 : c;
    limb(u, [p, mid, end], rad, rad * 0.8, d < 2 && !lite ? 5 : 3, col, { cap: d === depth ? 1.5 : 0 });
    // ポリプ：枝の左右に交互に並ぶ白い小さな突起
    const side = V(dir.y, -dir.x, 0).normalize();
    for (let k = 0; k < (lite ? 0 : 3); k++) {
      const s = k % 2 ? 1 : -1;
      const q = p.clone().lerp(end, 0.22 + 0.3 * k).addScaledVector(side, s * rad * 0.7);
      bump(u, q, V().copy(side).multiplyScalar(s).add(V(0, 0, (k - 1) * 0.8)).normalize(), rad * 0.55, rad * 0.95 + 0.0012, mix(col, polyp, d / depth));
    }
    if (d === depth) return;
    const spread = 0.4 + r() * 0.16;
    grow(end, ang - spread * (0.6 + r() * 0.5), len * (0.72 + r() * 0.12), rad * 0.76, d + 1);
    grow(end, ang + spread * (0.6 + r() * 0.5), len * (0.72 + r() * 0.12), rad * 0.76, d + 1);
    // 大きな扇は、途中からも側枝が出て網の目を埋める
    if (d > 0 && d < depth - 1 && r() < 0.45) grow(mid, ang + (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.3), len * 0.5, rad * 0.5, depth - 1);
  };
  grow(V(), 0, len0 * 0.36, 0.003 + S * 0.014, 0);
  u.add(disc(0.006 + S * 0.035, 8, 1, (t) => 0.004 + S * 0.012 * (1 - t)), c);
  return u;
}

export function junceella(S, lv, r, pal, lite) {
  const u = new Unit();
  const c0 = rgb([0xc8743c, 0xd4bc94, 0xb8443c][pal]);
  const c1 = rgb([0xf4e0c0, 0xf8f0e0, 0xf0b4a0][pal]);
  const n = 3 + Math.round(8 * lv);
  u.add(disc(0.012 + S * 0.035, 9, 1, (t) => (0.006 + S * 0.012) * (1 - t * t)), c0);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r();
    const h = S * (0.55 + r() * 0.45);
    const lean = 0.08 + r() * 0.16;
    const d = i ? 0.008 + S * 0.018 * Math.sqrt(i / n) : 0;
    const wave = r() * 6;
    const P = (t) => V(Math.cos(a) * (d + lean * h * t * t) + Math.sin(t * 5 + wave) * h * 0.012, h * t, Math.sin(a) * (d + lean * h * t * t) + Math.cos(t * 4 + wave) * h * 0.012);
    const rad = 0.0028 + S * 0.0065;
    const pts = (lite ? [0, 0.35, 0.7, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1]).map(P);
    const g = tube(pts, (t) => rad * (1 - t * 0.45), lite ? 4 : 5, 2);
    // 縦の溝：片側だけ暗い筋
    u.add(g, (k, p, v) => mix(mix(c0, c1, clamp(v.y / h)), [0, 0, 0], v.x - P(clamp(v.y / h)).x > rad * 0.25 ? 0.22 : 0));
    g.dispose();
    const m = Math.round((12 + 10 * lv) * (lite ? 0.25 : 1));
    for (let k = 0; k < m; k++) {
      const t = 0.1 + 0.88 * ((k + 0.5) / m);
      const s = k % 2 ? 1 : -1;
      const nrm = V(-Math.sin(a) * s, 0.5, Math.cos(a) * s).normalize();
      bump(u, P(t).addScaledVector(V(-Math.sin(a) * s, 0, Math.cos(a) * s), rad * (1 - t * 0.45) * 0.8), nrm, rad * 0.6, rad * 1.25, mix(c1, [1, 1, 1], 0.25));
    }
  }
  return u;
}

export function sarcophyton(S, lv, r, pal, lite) {
  const u = new Unit().shade(S * 0.4, 0.6);
  const R = S / 2;
  const stalk = rgb([0xdccfb4, 0xcdbb98, 0xdcc8c4][pal]);
  const cap = rgb([0xbca474, 0x9c8a58, 0xbc9894][pal]);
  const stem = rgb([0xdcd4a0, 0xc0cc8c, 0xecd8d0][pal]);
  const tipC = rgb([0xfcf8cc, 0xecfcb8, 0xfcf0ec][pal]);
  const H = S * 0.42;
  const sw = swayBy(H * 1.3, S * 0.03, 2);
  u.add(tube([V(), V(0, H * 0.14, 0), V(0, H * 0.55, 0), V(0, H, 0)], (t) => R * (0.46 - 0.34 * t + 0.3 * t * t) + 0.003, 14), stalk, null, sw);
  const ph = r() * 6;
  const fold = (a) => Math.sin(a * 5 + ph) * 0.13 + Math.sin(a * 3 + ph * 2) * 0.07;
  /** 傘の断面：裏の付け根 → 厚い縁 → 上面の中央（rr 半径の割合、y 傘の高さ R の割合） */
  const prof = [[0.36, -0.1], [0.78, -0.08], [0.96, -0.01], [1, 0.07], [0.93, 0.13], [0.7, 0.14], [0.42, 0.13], [0.2, 0.11], [0.01, 0.1]];
  const NA = lite ? 18 : 30;
  const pt = (i, j) => {
    const a = (i / NA) * TAU;
    const [rr, y] = prof[j];
    return V(Math.cos(a) * rr * R, H + y * R + fold(a) * rr * rr * R, Math.sin(a) * rr * R);
  };
  for (let i = 0; i < NA; i++) for (let j = 0; j < prof.length - 1; j++) {
    const c = j < 2 ? mix(stalk, cap, 0.4) : j < 4 ? mix(cap, tipC, 0.2) : cap;
    u.tri(pt(i, j), pt(i + 1, j), pt(i, j + 1), c, sw);
    u.tri(pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), c, sw);
  }
  // 傘の上面に開いたポリプ（中央の禿げた部分を残す）
  const n = Math.round((55 + 75 * lv) * (lite ? 0.3 : 1));
  const h = 0.007 + R * 0.09;
  for (let k = 0; k < n; k++) {
    const t = 0.24 + 0.7 * Math.sqrt((k + 0.5) / n);
    const a = k * 2.39996;
    const p = V(Math.cos(a) * t * R, H + (0.125 + fold(a) * t * t) * R, Math.sin(a) * t * R);
    const dir = V((r() - 0.5) * 0.6 + Math.cos(a) * t * t * 0.5, 1, (r() - 0.5) * 0.6 + Math.sin(a) * t * t * 0.5).normalize();
    const top = p.clone().addScaledVector(dir, h * (0.7 + r() * 0.5));
    const move = (v) => sw(v) + 0.3 * h * clamp((v.y - p.y) / h);
    limb(u, [p, top], h * 0.09, h * 0.08, 3, stem, { cap: 0, sway: move });
    star(u, top, dir, h * (lite ? 0.55 : 0.36), lite ? 5 : 8, stem, { tip: tipC, lift: 0.35, w: lite ? 0.35 : 0.22, sway: move });
  }
  return u;
}

export function sinularia(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.34, 0.55);
  const R = S / 2;
  const c0 = rgb([0x94845c, 0x6c8c5c, 0x9c7c84][pal]);
  const c1 = rgb([0xdcccA0, 0xb4d498, 0xdcc0c4][pal]);
  const sw = swayBy(R, S * 0.012, 2);
  dome(u, R * 0.72, 0.42, 5, (n) => 1 + noise3(n.x * 3, n.y * 3, n.z * 3, 21) * 0.22, (n) => mix(c0, c1, clamp(n.y * 0.4)));
  const n = 13 + Math.round(22 * lv);
  for (let i = 0; i < n; i++) {
    const d = Math.sqrt((i + 0.5) / n);
    const a = i * 2.39996;
    const base = V(Math.cos(a) * d * R * 0.62, R * 0.28 * Math.sqrt(Math.max(0, 1 - d * d * 0.8)), Math.sin(a) * d * R * 0.62);
    const dir = V(Math.cos(a) * d * 0.75 + (r() - 0.5) * 0.3, 1, Math.sin(a) * d * 0.75 + (r() - 0.5) * 0.3).normalize();
    const len = R * (0.34 + r() * 0.28);
    const w = R * (0.075 + r() * 0.035);
    const col = (t) => mix(mix(c0, c1, t * t), [0, 0, 0], r() * 0.04);
    const pts = curvePts(base, dir, len, perp(dir, r() * TAU).multiplyScalar(0.18));
    limb(u, pts, w * 1.15, w * 0.8, 8, col, { cap: 0.75, sway: sw });
    // 指の途中から出る小さなこぶ
    if (r() < 0.6) {
      const side = dir.clone().add(perp(dir, r() * TAU)).normalize();
      limb(u, [pts[1], pts[1].clone().addScaledVector(side, len * 0.34)], w * 0.8, w * 0.55, 6, col, { cap: 0.8, sway: sw });
    }
  }
  return u;
}
