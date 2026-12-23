import { Unit, V, at, rgb, mix, stick, tube, disc } from './floraKit.js';
import { TAU, clamp, perp, star, limb, dome, curvePts } from './floraParts.js';

/**
 * 面に広げる硬いサンゴの1個体（被覆・群生）。ブラシでなぞった岩・壁の面に、この形を向きを変えて繰り返す。
 *   キクメイシ … こんもりした塊に、壁で仕切られた丸い莢が並ぶ。莢の中に放射状の隔壁
 *   ウスカミサンゴ … 面から張り出す薄い板。放射状の筋があり、壁では棚のように重なる
 *   イボヤギ … 橙色の筒が寄り集まり、黄色い触手を開く。光合成しないので岩陰・壁に付く
 *   クサビライシ … 固着しない円盤形の単体サンゴ。長い口から縁へ、高低の隔壁が放射状に走る
 *   ナガレハナサンゴ（Euphyllia ancora）… 長い触手の先が錨・三日月の形にふくらむ
 */

export function kikumeishi(S, lv, r, pal) {
  const u = new Unit().shade(0.02, 0.6);
  const flesh = rgb([0x9c8858, 0x7c9470, 0x90746c][pal]);
  const wall = rgb([0xd8c48c, 0xbcd0a0, 0xd4b4ac][pal]);
  const pit = rgb([0x2c5c34, 0x1c5058, 0x602c40][pal]);
  const H = (t) => 0.02 * (1 - t * t);
  u.add(disc(0.042, 10, 2, H), flesh);
  // 莢：盛り上がった壁（多角形）と、その内側へ落ちる隔壁のしま
  for (let k = 0; k < 7; k++) {
    const d = k === 0 ? 0 : 0.0215;
    const a = k * (TAU / 6) + (r() - 0.5) * 0.2;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const n = V(x * 9, 1, z * 9);
    const m = at([x, H(d / 0.042) + 0.0008, z], n, 0.9 + r() * 0.22);
    const cup = disc(0.0112, 8, 3, (t) => [-0.001, 0.0002, 0.0042, 0.0004][Math.round(t * 3)], { inner: 0.02 });
    u.add(cup, (i, p) => {
      const t = Math.hypot(p.getX(i), p.getZ(i)) / 0.0112;
      if (t < 0.2) return pit;
      if (t > 0.5 && t < 0.85) return wall;
      return Math.round((Math.atan2(p.getZ(i), p.getX(i)) / TAU) * 10) % 2 ? mix(pit, wall, 0.6) : mix(pit, flesh, 0.45);
    }, m);
    cup.dispose();
  }
  return u;
}

export function usukami(S, lv, r, pal) {
  const u = new Unit().shade(0.035, 0.55);
  const c0 = rgb([0x6a4a30, 0x46583a, 0x663c4c][pal]);
  const c1 = rgb([0xd0b478, 0xb4cc88, 0xdca0b4][pal]);
  const edge = rgb([0xfaecc8, 0xecfcc8, 0xfce0ec][pal]);
  // 面から張り出す薄い半円の板を3枚ずらして重ねる。放射状の隔壁の筋
  for (let k = 0; k < 3; k++) {
    const pr = 0.047 - k * 0.008;
    const plate = disc(pr, 16, 3, (t, a) => t * t * 0.012 + Math.sin(a * 16) * 0.0011 * t + Math.sin(a * 3 + k) * 0.003 * t * t, { arc: Math.PI * 1.15, inner: 0.04 });
    u.add(plate, (i, p) => {
      const t = Math.hypot(p.getX(i), p.getZ(i)) / pr;
      if (t > 0.93) return edge;
      const rib = Math.round((Math.atan2(p.getZ(i), p.getX(i)) / TAU) * 32) % 2 ? 0.2 : -0.05;
      return mix(c0, c1, clamp(t * t + rib));
    }, at([(r() - 0.5) * 0.012, 0.004 + k * 0.011, (r() - 0.5) * 0.012], [0.1, k * 2.3 + r(), 0]));
    plate.dispose();
  }
  return u;
}

export function tubastraea(S, lv, r, pal) {
  const u = new Unit().shade(0.022, 0.55);
  const cupC = rgb([0xe4581c, 0xd03c24, 0x2c2c28][pal]);
  const tentC = rgb([0xfccc2c, 0xfc9c24, 0x8cac3c][pal]);
  const tipC = mix(tentC, [1, 1, 0.9], 0.35);
  for (let k = 0; k < 4; k++) {
    const a = k * 1.7 + r();
    const d = k === 0 ? 0 : 0.0115;
    const h = 0.012 + r() * 0.014;
    const dir = V(Math.cos(a) * d * 24, 1, Math.sin(a) * d * 24).normalize();
    const base = V(Math.cos(a) * d, 0, Math.sin(a) * d);
    const top = base.clone().addScaledVector(dir, h);
    limb(u, [base, base.clone().lerp(top, 0.5), top], 0.0052, 0.0066, 8, cupC, { cap: 0 });
    // 触手：長短2列の細い指。中央は口の盛り上がり
    star(u, top, dir, 0.0125, 11, cupC, { tip: tentC, lift: 0.4, w: 0.12, sway: 0.0016, spin: k });
    star(u, top, dir, 0.0095, 9, tentC, { tip: tipC, lift: 1.1, w: 0.14, sway: 0.0016, spin: k + 0.3 });
    star(u, top, dir, 0.0045, 6, mix(cupC, tentC, 0.5), { lift: 0.7, w: 0.6 });
  }
  return u;
}

export function fungia(S, lv, r, pal) {
  const u = new Unit().shade(0.018, 0.65);
  const R = 0.052;
  const c0 = rgb([0x9c7c4c, 0x5c7848, 0x8c5878][pal]);
  const c1 = mix(c0, [1, 1, 0.92], 0.42);
  const mouth = mix(c0, [0, 0, 0], 0.55);
  const lipC = rgb([0xc4e884, 0xd8f4a4, 0xf4bce0][pal]);
  // 楕円の円盤。中央が盛り上がり、隔壁は1本おきに高い（ぎざぎざの放射状のひだ）
  const N = 44;
  const prof = [0.06, 0.2, 0.5, 0.78, 1];
  const pt = (i, j) => {
    const a = (i / N) * TAU;
    const t = prof[j];
    const ridge = i % 2 ? 0 : (j > 0 && j < 4 ? 0.0042 : 0.0012) * (i % 4 ? 0.65 : 1);
    return V(Math.cos(a) * t * R, R * 0.3 * (1 - t * t) + 0.002 + ridge - (j === 0 ? 0.005 : 0), Math.sin(a) * t * R * (j === 0 ? 0.3 : 0.76));
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) {
    const c = j === 0 ? lipC : i % 2 ? c0 : mix(c1, c0, j === 3 ? 0.35 : 0);
    u.tri(pt(i, j), pt(i + 1, j), pt(i, j + 1), j === 0 ? [mouth, mouth, c] : c);
    u.tri(pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), j === 0 ? [mouth, c, c] : c);
  }
  return u;
}

export function euphyllia(S, lv, r, pal) {
  const u = new Unit().shade(0.06, 0.55);
  const skel = rgb(0xd8d2c0);
  const tent = rgb([0x3c8c60, 0x8c7448, 0x527ca4][pal]);
  const mid = rgb([0x6cc088, 0xc4ac74, 0x86b0d4][pal]);
  const tipC = rgb([0xf4f0a0, 0xfcd8e4, 0xe4fcfc][pal]);
  u.add(stick(0.011, 0.016, 0.02, 9), skel);
  const n = 10;
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996;
    const d = 0.0125 * Math.sqrt((k + 0.5) / n);
    const out = V(Math.cos(a), 0, Math.sin(a));
    const p0 = V(out.x * d, 0.019, out.z * d);
    const len = 0.03 + r() * 0.022;
    const spread = 0.2 + (d / 0.0125) * 0.45;
    const p1 = p0.clone().add(V(out.x * len * spread * 0.6, len * 0.55, out.z * len * spread * 0.6));
    const p2 = p1.clone().add(V(out.x * len * spread, len * (0.5 - spread * 0.25), out.z * len * spread));
    const sw = (v) => 0.016 * clamp((v.y - 0.02) / 0.05) ** 1.3;
    const g = tube([p0, p1, p2], (t) => 0.0036 - 0.0008 * t, 3);
    u.add(g, (i, p, v) => mix(tent, mid, clamp((v.y - 0.02) / 0.05)), null, sw);
    g.dispose();
    // 錨形の先：左右に張り出して、ゆるく下へ反る三日月
    const side = perp(p2.clone().sub(p1).normalize(), a * 1.7).multiplyScalar(0.0085);
    const drop = V(0, -0.003, 0);
    const arc = [p2.clone().sub(side).add(drop), p2.clone().addScaledVector(side, -0.5), p2.clone().add(V(0, 0.0014, 0)), p2.clone().addScaledVector(side, 0.5), p2.clone().add(side).add(drop)];
    limb(u, arc.slice(0, 3).reverse(), 0.0036, 0.0022, 4, tipC, { sway: sw });
    limb(u, arc.slice(2), 0.0036, 0.0022, 4, tipC, { sway: sw });
  }
  return u;
}
