import { Unit, V, at, rgb, mix, stick, disc } from './floraKit.js';
import { TAU, clamp, perp, bump, limb, fork, curvePts } from './floraParts.js';
import { noise3 } from '../tanks/rockNoise.js';

/**
 * 枝状・板状の造礁サンゴの1群体の形。S は大きさ（m）、lv は成長の度合い（0 若い〜1 最大）、
 * r は乱数、pal は色の型。成長は種ごとの実際の育ち方に合わせる：
 *   ミドリイシ（テーブル状）… 太い柄から主枝が水平に広がり、卓の上に短い小枝がびっしり立つ。枝先（軸サンゴ個体）は淡い
 *   ウミエダミドリイシ（枝状）… 円い枝が二又に分かれて伸び、側面に放射サンゴ個体の突起が並ぶ
 *   コモンサンゴ … 薄い板が渦を巻きながら外へ重なる。表面に小さないぼ、成長縁は白っぽい
 *   ハナヤサイサンゴ … 太く短い枝が半球状に分かれ、枝の表面はいぼ（疣状突起）で覆われる
 *   スリバチサンゴ … 柄の上のすり鉢。育つと縁が波打って巻き、何段にも重なる
 *   トゲサンゴ（Seriatopora hystrix）… 針のように細く尖った枝が、密な茂みになる
 * 塊状のサンゴは floraMassive.js、ポリプの大きいサンゴは floraLps.js、面に広げる種は floraEncrust.js。
 */

export function acropora(S, lv, r, pal, lite) {
  const u = new Unit().shade(0.015 + S * 0.16, 0.5);
  const R = S / 2;
  const base = rgb([0x8a8452, 0x4f7896, 0x9a7650][pal]);
  const mid = rgb([0xa89a6a, 0x6e9ac0, 0xc09a72][pal]);
  const tip = rgb([0xc8a8f0, 0xd8f4ff, 0xffe6c0][pal]);
  const H = 0.012 + R * 0.24;
  u.add(stick(R * 0.2 + 0.007, R * 0.13 + 0.006, H, 7), base);
  const top = (d) => H + R * 0.07 * d * d;
  // 主枝：水平に放射し、途中で1回分かれる（裏から見ると網目の卓になる）
  const nMain = Math.round(9 + 9 * lv);
  for (let i = 0; i < nMain; i++) {
    const a = (i / nMain) * TAU + r() * 0.4;
    const len = R * (0.78 + r() * 0.2);
    const P = (t, b = 0) => V(Math.cos(a + b) * len * t, top(t) - 0.002, Math.sin(a + b) * len * t);
    limb(u, [P(0), P(0.5), P(1)], 0.004 + R * 0.045, 0.002 + R * 0.012, 4, base);
    limb(u, [P(0.45), P(0.85, (r() < 0.5 ? -1 : 1) * 0.28)], 0.003 + R * 0.022, 0.002 + R * 0.01, 3, mid);
  }
  // 卓の面に立つ小枝（ひまわりの種の並び）。外側ほど外へ寝る
  const n = Math.round((90 + 190 * lv) * (lite ? 0.22 : 1));
  for (let i = 0; i < n; i++) {
    const d = Math.sqrt((i + 0.5) / n) * (0.97 + r() * 0.06);
    const a = i * 2.39996 + (r() - 0.5) * 0.2;
    const p = V(Math.cos(a) * d * R, top(d) - 0.004, Math.sin(a) * d * R);
    const h = (0.009 + R * 0.045) * (0.75 + r() * 0.6);
    const dir = V(Math.cos(a) * d * d * 0.9 + (r() - 0.5) * 0.4, 1, Math.sin(a) * d * d * 0.9 + (r() - 0.5) * 0.4).normalize();
    const w = (0.0028 + R * 0.006) * (lite ? 1.7 : 1); // 軽い版は少なく太く
    limb(u, [p, p.clone().addScaledVector(dir, h)], w, w * 0.72, 3, (t) => mix(mid, tip, t * t), { cap: 1.6 });
  }
  return u;
}

export function umieda(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.45, 0.55);
  const base = rgb([0xa88c58, 0x6f929c, 0x8c9c58][pal]);
  const tip = rgb([0xf8ecc0, 0xd0f0ff, 0xf0ffb8][pal]);
  const depth = 2 + Math.round(lv * 2);
  const len0 = S / (1.6 + 0.45 * depth);
  const rad = 0.0036 + S * 0.019;
  u.add(disc(rad * 2.6, 8, 1, (t) => rad * (1 - t * t)), base);
  const visit = (pts, r0, r1, d, last) => {
    const col = (t) => mix(base, tip, clamp((d + t - 0.4) / (depth + 0.6)) ** 1.6);
    limb(u, pts, r0, r1, 4, col, { cap: last ? 1.4 : 0 });
    // 放射サンゴ個体：枝の側面に、先を向いて開く小さな突起
    const axis = pts[2].clone().sub(pts[0]).normalize();
    for (let k = 0; k < 4; k++) {
      const t = (k + 0.5) / 4;
      const n = perp(axis, k * 2.4 + d);
      const rr = r0 + (r1 - r0) * t;
      const p = pts[0].clone().lerp(pts[2], t).addScaledVector(n, rr * 0.7);
      bump(u, p, n.clone().addScaledVector(axis, 0.8).normalize(), rr * 0.45, rr * 1.0, col(t + 0.15));
    }
  };
  const stems = 1 + Math.round(2 * lv);
  for (let s = 0; s < stems; s++) {
    const a = s * 2.4 + r() * 6;
    const lean = s ? 0.55 : 0.12;
    fork(r, V(), V(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize(), len0 * (s ? 0.85 : 1), rad, depth, visit, { open: 0.7, up: 0.3 });
  }
  return u;
}

export function montipora(S, lv, r, pal, lite) {
  const u = new Unit().shade(S * 0.2, 0.55);
  const R = S / 2;
  const lo = rgb([0x5c3258, 0x3e5830, 0x7a4426][pal]);
  const hi = rgb([0xc080d0, 0x98d068, 0xeca858][pal]);
  const edge = rgb([0xf4dcff, 0xe8ffc8, 0xfff0c8][pal]);
  const n = 3 + Math.round(8 * lv);
  u.add(stick(R * 0.14 + 0.004, R * 0.1 + 0.004, R * 0.34 + 0.006, 6), lo);
  for (let k = 0; k < n; k++) {
    const f = (k + 1) / n;
    const a = k * 2.4;
    const pr = R * (0.44 + 0.3 * f);
    const arc = Math.PI * (1.15 + 0.35 * r());
    // 固着点から渦を巻いて外へ。外の板ほど低く広く、縁は反り上がって波打つ
    const lift = (t, an) => t * t * pr * 0.26 + Math.sin(an * 4 + k) * pr * 0.06 * t * t;
    const plate = disc(pr, 14, 3, lift, { arc, inner: 0.05, center: true });
    const d = R * 0.3 * Math.sqrt(f);
    const m = at([Math.cos(a) * d, R * 0.2 + R * 0.42 * (1 - f) + 0.004, Math.sin(a) * d], [0, -a, 0.1 + 0.3 * (1 - f)]);
    u.add(plate, (i, p) => {
      const t = Math.hypot(p.getX(i), p.getZ(i)) / pr;
      return t > 0.93 ? edge : mix(lo, hi, clamp(t * t + noise3(p.getX(i) * 90, k, p.getZ(i) * 90, 4) * 0.25));
    }, m);
    // 表面のいぼ
    for (let j = 0; !lite && j < 14 + 10 * lv; j++) {
      const t = 0.2 + 0.68 * Math.sqrt(r());
      const an = (r() - 0.5) * arc * 0.9;
      const p = V(Math.cos(an) * t * pr, lift(t, Math.atan2(-Math.sin(an), Math.cos(an))), -Math.sin(an) * t * pr);
      bump(u, p.applyMatrix4(m), V(0, 1, 0), 0.0016 + R * 0.006, 0.0016 + R * 0.008, mix(hi, edge, 0.35));
    }
    plate.dispose();
  }
  return u;
}

export function pocillopora(S, lv, r, pal, lite) {
  const u = new Unit().shade(S * 0.3, 0.5);
  const R = S / 2;
  const c0 = rgb([0x8c545c, 0x7a6248, 0x667a4c][pal]);
  const c1 = rgb([0xf6acc0, 0xecc894, 0xcce498][pal]);
  const n = 7 + Math.round(10 * lv);
  const rad = R * 0.085 + 0.003;
  const verr = (a, b, w, col) => {
    const axis = b.clone().sub(a);
    const len = axis.length();
    axis.normalize();
    for (let k = 0; k < (lite ? 0 : 5); k++) {
      const nrm = perp(axis, k * 2.4 + len * 90);
      bump(u, a.clone().addScaledVector(axis, len * (0.25 + 0.16 * k)).addScaledVector(nrm, w * 0.85), nrm, w * 0.42, w * 0.6, col);
    }
  };
  for (let i = 0; i < n; i++) {
    // 上半球に均等に向ける
    const y = 1 - ((i + 0.5) / n) * 0.86;
    const a = i * 2.4;
    const dir = V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
    const end = dir.clone().multiplyScalar(R * (0.52 + r() * 0.14));
    limb(u, [V(), end], rad * 1.15, rad, lite ? 4 : 6, c0, { cap: 0 });
    verr(V(), end, rad, mix(c0, c1, 0.25));
    for (let k = 0; k < (lite ? 2 : 3); k++) {
      const d2 = dir.clone().add(V(r() - 0.5, r() - 0.3, r() - 0.5).multiplyScalar(0.95)).normalize();
      d2.y = Math.max(d2.y, 0.08); // 下へは伸びない
      const e2 = end.clone().addScaledVector(d2, R * (0.26 + r() * 0.14));
      // 枝先は太いまま丸く平たくつぶれる
      limb(u, [end, end.clone().lerp(e2, 0.6), e2], rad * 0.8, rad * 0.95, lite ? 4 : 6, (t) => mix(c0, c1, t * t), { cap: 0.6 });
      verr(end, e2, rad * 0.88, mix(c0, c1, 0.75));
    }
  }
  return u;
}

export function turbinaria(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.3, 0.55);
  const R = S / 2;
  const c0 = rgb([0x74742a, 0x56663a, 0x86682c][pal]);
  const c1 = rgb([0xc8c850, 0x9ab868, 0xd4b060][pal]);
  const edge = rgb([0xf4f4a8, 0xe0f8b8, 0xfce8a8][pal]);
  const tiers = 1 + Math.round(3 * lv);
  u.add(stick(R * 0.16 + 0.005, R * 0.22 + 0.006, R * 0.25, 9), c0);
  for (let k = 0; k < tiers; k++) {
    const f = k / Math.max(1, tiers - 1);
    const pr = R * (1 - 0.3 * f);
    const arc = k === 0 ? TAU : Math.PI * (1.3 + 0.4 * r());
    // すり鉢：縁へ向かって立ち上がり、ひだになって波打つ。上の段ほど小さく、切れ目のある巻いた板になる
    const cup = disc(pr, 24, 4, (t, a) => Math.pow(t, 1.4) * pr * 0.52 + (Math.sin(a * 5 + k) + 0.45 * Math.sin(a * 9 + k * 2)) * pr * 0.085 * t * t, { inner: 0.1, arc });
    const m = at([(r() - 0.5) * R * 0.2 * f, R * 0.22 + k * R * 0.16, (r() - 0.5) * R * 0.2 * f], [0.12 * f, k * 2.1 + r(), 0]);
    u.add(cup, (i, p) => {
      const t = Math.hypot(p.getX(i), p.getZ(i)) / pr;
      if (t > 0.93) return edge;
      return mix(c0, c1, clamp(t * t + noise3(p.getX(i) * 160, k, p.getZ(i) * 160, 8) * 0.5));
    }, m);
    cup.dispose();
  }
  return u;
}

export function seriatopora(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.4, 0.5);
  const c0 = rgb([0xb8946c, 0xc8607c, 0x7c9c5c][pal]);
  const c1 = rgb([0xfff0d4, 0xffc4d4, 0xe0ffb0][pal]);
  const depth = 2 + Math.round(lv * 1.4);
  const len0 = S / (1.9 + 0.42 * depth);
  const rad = 0.0022 + S * 0.008;
  u.add(disc(S * 0.14, 9, 1, (t) => S * 0.04 * (1 - t * t)), c0);
  const visit = (pts, r0, r1, d, last) => {
    const col = (t) => mix(c0, c1, clamp((d + t) / (depth + 1)));
    limb(u, pts, r0, last ? r1 * 0.45 : r1, 4, col, { cap: last ? 3.5 : 0 });
    const axis = pts[2].clone().sub(pts[0]).normalize();
    for (let k = 0; k < 2; k++) {
      const n = perp(axis, k * 3 + d * 1.7);
      bump(u, pts[0].clone().lerp(pts[2], 0.4 + 0.3 * k), n.addScaledVector(axis, 1.2).normalize(), r1 * 0.55, r1 * 3, col(0.8));
    }
  };
  const stems = 6 + Math.round(5 * lv);
  for (let s = 0; s < stems; s++) {
    const y = 1 - ((s + 0.5) / stems) * 0.75;
    const a = s * 2.4 + r() * 0.5;
    const dir = V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
    fork(r, curvePts(V(), dir, S * 0.06, V(), 2)[1], dir, len0, rad, depth, visit, { open: 0.72, up: 0.14, three: 0.1 });
  }
  return u;
}
