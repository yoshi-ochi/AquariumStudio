import { Unit, V, at, rgb, mix, stick, tube, disc } from './floraKit.js';
import { TAU, clamp, smooth, perp, star, featherStar, bump, limb, curvePts } from './floraParts.js';

/**
 * イソギンチャクと、面に広げる小さなソフトコーラル・スナギンチャクの1個体の形。どれも水流でなびく（aSway）。
 *   センジュイソギンチャク（Heteractis magnifica）… 鮮やかな体壁にいぼの列。先の丸くふくらむ指状の触手
 *   ハタゴイソギンチャク（Stichodactyla）… 縁が深く波打つ平らな口盤を、短い触手が絨毯状に覆う
 *   タマイタダキ（Entacmaea quadricolor）… 触手の先の手前が玉状にふくらみ、先端がとがる
 *   スターポリプ（Briareum）… 紫のマットから、羽状の触手8本のポリプが開く
 *   ウミアザミ（Xenia）… 柄の先のポリプが、羽状の触手8本を開閉する
 *   イソギンチャクモドキ（Discosoma）… 円盤形で、短いいぼと放射状の筋
 *   タマイワスナギンチャク（Zoanthus）… 共肉でつながる筒の上に、口盤と2列の短い触手
 */

export function heteractis(S, lv, r, pal) {
  const u = new Unit().shade(S * 0.42, 0.55);
  const R = S / 2;
  const column = rgb([0xc41c34, 0x6c2ca0, 0x2c50c0][pal]);
  const verruca = mix(column, [1, 1, 1], 0.45);
  const disk = rgb(0xb49c58);
  const tc = [rgb(0xa8bc5c), rgb(0xd4c884)];
  const tip = rgb([0xf4f4cc, 0xf4d4f4, 0xd4ecfc][pal]);
  const H = S * 0.3;
  u.add(tube([V(), V(0, H * 0.18, 0), V(0, H * 0.6, 0), V(0, H, 0)], (t) => R * (0.66 - 0.16 * Math.sin(t * Math.PI) + 0.2 * t), 18), column);
  for (let k = 0; k < 54; k++) {
    const a = (k % 18) * (TAU / 18) + 0.09;
    const t = 0.35 + 0.22 * Math.floor(k / 18);
    const rr = R * (0.66 - 0.16 * Math.sin(t * Math.PI) + 0.2 * t);
    const n = V(Math.cos(a), 0, Math.sin(a));
    bump(u, V(n.x * rr, H * t, n.z * rr), n, R * 0.035, R * 0.035, verruca);
  }
  u.add(disc(R * 0.87, 20, 3, (t, a) => H + Math.sin(a * 3) * R * 0.05 * t * t + (t < 0.2 ? R * 0.05 : 0)), (i, p, v) => (Math.hypot(v.x, v.z) < R * 0.14 ? mix(disk, column, 0.5) : disk));
  const n = 90 + Math.round(70 * lv);
  const len = 0.028 + 0.048 * lv;
  const rad = 0.0028 + 0.0038 * lv;
  const sw = (v) => 0.3 * len * clamp((v.y - H) / len) ** 1.4;
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996;
    const d = (0.14 + 0.86 * Math.sqrt((k + 0.5) / n)) * R * 0.84;
    const out = V(Math.cos(a), 0, Math.sin(a));
    const lean = 0.2 + (d / R) * 1.25;
    const L = len * (0.8 + r() * 0.4);
    // 指状の触手：根元は外へ、先は上へ曲がり、先端が少しふくらんで丸い
    const p0 = V(out.x * d, H, out.z * d);
    const p1 = p0.clone().add(V(out.x * lean, 1, out.z * lean).normalize().multiplyScalar(L * 0.52));
    const p2 = p1.clone().add(V(out.x * lean * 0.35 + (r() - 0.5) * 0.5, 1, out.z * lean * 0.35 + (r() - 0.5) * 0.5).normalize().multiplyScalar(L * 0.34));
    const p3 = p2.clone().add(p2.clone().sub(p1).normalize().multiplyScalar(L * 0.14));
    const g = tube([p0, p1, p2, p3], (t) => rad * (t > 0.99 ? 0.9 : t > 0.6 ? 1.15 : 1 - t * 0.3), 4, 0.9);
    u.add(g, (i, p, v) => mix(tc[k % 2], tip, smooth(0.6, 1, clamp(v.distanceTo(p0) / L))), null, sw);
    g.dispose();
  }
  return u;
}

export function stichodactyla(S, lv, r, pal) {
  const u = new Unit().shade(0.02 + S * 0.1, 0.6);
  const R = S / 2;
  const base = rgb([0x4c7c3c, 0x7c5c3c, 0x6c3c7c][pal]);
  const tent = rgb([0x8cc860, 0xc89c68, 0xb884d8][pal]);
  const tip = rgb([0xe0fcb0, 0xf4dcb0, 0xf0d0fc][pal]);
  const ph = r() * 6;
  // 縁が深く波打つ平らな口盤
  const H = 0.015 + R * 0.22;
  const top = (t, a) => H + (Math.sin(a * 5 + ph) * 0.2 + Math.sin(a * 8 + ph * 2) * 0.07) * R * t * t * t;
  u.add(stick(R * 0.34, R * 0.46, H, 12), mix(base, [1, 0.9, 0.7], 0.35));
  u.add(disc(R, 36, 5, top, { inner: 0.02 }), (i, p, v) => (Math.hypot(v.x, v.z) < R * 0.09 ? mix(tip, base, 0.4) : base));
  const n = 210 + Math.round(230 * lv);
  const h = 0.0075 + 0.005 * lv;
  for (let k = 0; k < n; k++) {
    const t = 0.11 + 0.87 * Math.sqrt((k + 0.5) / n);
    const a = k * 2.39996;
    const p = V(Math.cos(a) * t * R, top(t, a) - 0.001, Math.sin(a) * t * R);
    const dir = V((r() - 0.5) * 0.7 + Math.cos(a) * t * 0.3, 1, (r() - 0.5) * 0.7 + Math.sin(a) * t * 0.3).normalize();
    const col = k % 6 ? tent : mix(tent, base, 0.5);
    bump(u, p, dir, h * 0.3, h * (0.8 + r() * 0.4), [col, col, tip], 0.0025);
  }
  return u;
}

export function gsp(S, lv, r, pal) {
  const u = new Unit().shade(0.008, 0.7);
  const mat = rgb(0x74408c);
  const pol = [rgb([0x58ec58, 0x9cf0dc, 0xe4e058][pal]), rgb([0x30b848, 0x60c8bc, 0xbcb43c][pal])];
  const center = rgb(0xf4fce4);
  // 紫のマット（となりの個体と重なって岩を覆う）と、その上に開く羽状の触手8本のポリプ
  u.add(disc(0.04, 11, 2, (t, a) => 0.0045 * (1 - t * t) + Math.sin(a * 5) * 0.0006 * t), mat);
  for (let k = 0; k < 6; k++) {
    const a = k * 2.39996 + r();
    const d = 0.033 * Math.sqrt((k + 0.5) / 6);
    const h = 0.005 + r() * 0.005;
    const p = V(Math.cos(a) * d, 0.0035, Math.sin(a) * d);
    const dir = V((r() - 0.5) * 0.6, 1, (r() - 0.5) * 0.6).normalize();
    const top = p.clone().addScaledVector(dir, h);
    const sw = (v) => 0.004 * clamp((v.y - 0.003) / h);
    limb(u, [p, top], 0.0014, 0.0017, 4, mat, { cap: 0, sway: sw });
    featherStar(u, top, dir, 0.0105, pol[k % 2], { tip: mix(pol[k % 2], center, 0.3), lift: 0.35, sway: 0.004, spin: r() });
    star(u, top, dir, 0.0024, 4, center, { lift: 0.5, w: 0.6, sway: 0.004 });
  }
  return u;
}

export function xenia(S, lv, r, pal) {
  const u = new Unit().shade(0.04, 0.6);
  const stem = rgb(0xe4dcd0);
  const pet = rgb([0xf4b4ce, 0xb4d0f4, 0xf0e4b8][pal]);
  const petL = mix(pet, [1, 1, 1], 0.55);
  limb(u, [V(), V(0.001, 0.012, 0), V(0, 0.022, 0)], 0.0085, 0.007, 8, stem, { cap: 0 });
  for (let k = 0; k < 5; k++) {
    const a = k * (TAU / 5) + r();
    const out = V(Math.cos(a) * 0.75, 1, Math.sin(a) * 0.75).normalize();
    const p0 = V(Math.cos(a) * 0.004, 0.02, Math.sin(a) * 0.004);
    const p1 = p0.clone().addScaledVector(out, 0.021 + r() * 0.014);
    const sw = (v) => 0.008 * clamp((v.y - 0.02) / 0.03);
    limb(u, [p0, p1], 0.0022, 0.0019, 5, stem, { cap: 0, sway: sw });
    featherStar(u, p1, out, 0.0145, pet, { tip: petL, lift: 0.55 + r() * 0.5, sway: 0.009, spin: r() });
  }
  return u;
}

export function discosoma(S, lv, r, pal) {
  const u = new Unit().shade(0.012, 0.65);
  const c0 = rgb([0xa82c40, 0x2c4cac, 0x2c844c, 0x84289c][pal]);
  const c1 = rgb([0xf46c80, 0x7ca8f4, 0x8ce46c, 0xe484f4][pal]);
  const R = 0.033;
  const ph = r() * 6;
  u.add(stick(R * 0.3, R * 0.45, 0.007, 9), c0);
  // 皿のようにくぼんだ円盤。縁はゆるく波打ち、中央に口、放射状の筋
  const top = (t, a) => 0.007 + t * t * R * 0.26 + Math.sin(a * 5 + ph) * 0.0024 * t * t;
  u.add(disc(R, 28, 4, top, { inner: 0.02 }), (i, p, v) => {
    const t = Math.hypot(v.x, v.z) / R;
    if (t < 0.12) return mix(c1, [1, 1, 0.9], 0.5);
    if (t > 0.92) return c1;
    return Math.round((Math.atan2(v.z, v.x) / TAU) * 14) % 2 && t > 0.3 ? mix(c0, c1, 0.6) : c0;
  }, null, (v) => 0.003 * clamp(Math.hypot(v.x, v.z) / R));
  for (let k = 0; k < 26; k++) {
    const t = 0.2 + 0.68 * Math.sqrt((k + 0.5) / 26);
    const a = k * 2.39996;
    bump(u, V(Math.cos(a) * t * R, top(t, a), Math.sin(a) * t * R), V(0, 1, 0), 0.0022, 0.0028, mix(c0, c1, 0.75), 0.002);
  }
  return u;
}

export function tama(S, lv, r, pal) {
  const u = new Unit().shade(0.012, 0.6);
  const mat = rgb(0x6c5c40);
  const c0 = rgb([0x2cc45c, 0xf47c28, 0xe42c6c, 0x30b4dc][pal]);
  const c1 = rgb([0xf4941c, 0x40d498, 0xfce04c, 0xf0f490][pal]);
  // 共肉（ポリプをつなぐ薄い膜）のマットの上に、径1cmほどのポリプが7つ六角形にすき間なく並ぶ。
  // マットは隣の個体と重なり、つなぎの帯（spec.link）と合わせて岩を一面に覆う
  u.add(disc(0.019, 10, 1, (t) => 0.003 * (1 - t * t)), mat);
  for (let k = 0; k < 7; k++) {
    const a = k * (TAU / 6) + 0.3;
    const d = k === 0 ? 0 : 0.0115;
    const h = 0.006 + r() * 0.006;
    const p = V(Math.cos(a) * d, 0.002, Math.sin(a) * d);
    const top = p.clone().add(V(0, h, 0));
    limb(u, [p, top], 0.0036, 0.0053, 7, (t) => mix(mat, mix(mat, c0, 0.45), t), { cap: 0 });
    u.add(disc(0.0046, 8, 1, (t) => 0.0006 * t), c0, at(top), 0.0006);
    u.add(disc(0.0017, 6, 1, () => 0.0009), c1, at(top), 0.0006);
    star(u, top, V(0, 1, 0), 0.0072, 12, c0, { tip: mix(c0, [1, 1, 1], 0.3), lift: 0.28, w: 0.11, sway: 0.0012 });
  }
  return u;
}

export function entacmaea(S, lv, r, pal) {
  const u = new Unit().shade(0.055, 0.55);
  const column = rgb(0xa82850);
  const body = rgb([0x8c7040, 0x5c8440, 0xb0503c][pal]);
  const tipC = rgb(0xf04ca0);
  const pale = rgb(0xf4e4c8);
  const R = 0.034;
  const H = 0.025;
  limb(u, [V(), V(0, H * 0.5, 0), V(0, H, 0)], R * 0.78, R * 0.92, 12, column, { cap: 0 });
  u.add(disc(R * 0.93, 14, 2, (t) => H + 0.002 * (1 - t)), body);
  // 触手は褐色〜緑。先の手前が玉のようにふくらみ、先は細くとがる
  const n = 20;
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996;
    const d = Math.sqrt((k + 0.5) / n) * R * 0.86;
    const dir = V(Math.cos(a) * (d / R) * 1.1 + (r() - 0.5) * 0.3, 1, Math.sin(a) * (d / R) * 1.1 + (r() - 0.5) * 0.3).normalize();
    const len = 0.036 + r() * 0.02;
    const p0 = V(Math.cos(a) * d, H, Math.sin(a) * d);
    const bend = perp(dir, r() * TAU).multiplyScalar(0.1 * len);
    const at_ = (t) => p0.clone().addScaledVector(dir, len * t).addScaledVector(bend, Math.sin(t * Math.PI));
    const pts = [0, 0.45, 0.7, 0.85, 1].map(at_);
    const radius = [0.0036, 0.0036, 0.008, 0.0045, 0.0012];
    const g = tube(pts, (t) => radius[Math.round(t * 4)], 5, 1);
    const sw = (v) => 0.01 * clamp((v.y - H) / 0.05);
    u.add(g, (i, q, v) => {
      const t = clamp(v.distanceTo(p0) / len);
      if (t > 0.92) return tipC;
      if (t > 0.8) return mix(body, pale, 0.32);
      return mix(body, pale, smooth(0.45, 0.75, t) * 0.12);
    }, null, sw);
    g.dispose();
  }
  return u;
}
