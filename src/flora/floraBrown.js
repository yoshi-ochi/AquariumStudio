import * as THREE from 'three';
import { Unit, V, at, rgb, mix, stick, tube, disc, bead, swayBy as baseSway } from './floraKit.js';
import { TAU, clamp, smooth, perp, leaf, limb, curvePts } from './floraParts.js';

/**
 * 褐藻の1株の形（S は高さ m）。高さを上げると、葉を引き伸ばすのではなく節・葉の枚数が増える。
 *   カジメ（Ecklonia cava）… 円柱の茎の先の中央葉から、左右に側葉が羽状に出て垂れる
 *   アラメ（Eisenia bicyclis）… 太い茎が先で二又に分かれ、それぞれに羽状の葉の束
 *   ジャイアントケルプ（Macrocystis）… 長い茎に、付け根に浮き袋を持つしわと鋸歯のある葉が片側ずつ並ぶ
 *   コンブ（Saccharina）… 付着根・短い茎・縁の波打つ帯状の葉。中央の帯（中帯部）が厚く濃い
 *   ワカメ（Undaria pinnatifida）… 中肋の通る葉が羽状に深く裂ける。根元にひだ状の胞子葉（めかぶ）
 *   ホンダワラ（Sargassum）… 主枝から出る側枝に、鋸歯のある小さな葉と丸い気胞
 *   ヒジキ（Sargassum fusiforme）… 枝に、こん棒形のふくらんだ葉がびっしり付く
 *   ウミウチワ（Padina）… 扇形の葉に同心円状の白い石灰の縞。縁は内へ巻く
 */
/** 海藻の揺れの大きさ（各種の値に掛ける）。大きく揺れると落ち着かないので控えめにする */
export const WEED_SWAY = 0.5;
export const swayBy = (H, amp, pow) => baseSway(H, amp * WEED_SWAY, pow);
/** 葉の向き：tilt だけ倒し、yaw だけ回す */
export const lean = (tilt, yaw) => [tilt, yaw, 0, 'YXZ'];

/** 付着根：根元から下へ広がる枝分かれした根 */
function holdfast(u, r, R, color) {
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU + r() * 0.5;
    const out = V(Math.cos(a), 0, Math.sin(a));
    limb(u, [V(0, R * 1.1, 0), out.clone().multiplyScalar(R * 0.8).setY(R * 0.45), out.clone().multiplyScalar(R * (1.4 + r() * 0.5)).setY(0)], R * 0.34, R * 0.14, 4, color, { cap: 0.5 });
  }
}

export function kajime(S, lv, r, pal, lite) {
  const u = new Unit().shade(S * 0.6, 0.6);
  const sw = swayBy(S, S * 0.1, 2);
  const sh = S * 0.62;
  const stem = rgb(0x4c3416);
  holdfast(u, r, 0.008 + S * 0.014, stem);
  limb(u, [V(), V(S * 0.01, sh * 0.5, 0), V(0, sh, 0)], 0.005 + S * 0.008, 0.0038 + S * 0.0055, 7, stem, { cap: 0, sway: sw });
  const mid = rgb(0x4c3810);
  const edge = () => rgb(0x8c6424, 0.9 + r() * 0.2);
  // 中央葉（2枚）と、その左右の側葉。先は重みで外へ垂れる
  for (let b = 0; b < 3; b++) {
    const len = S * (0.36 + r() * 0.08);
    const m = at([0, sh * 0.98, 0], lean(0.4 + r() * 0.3, (b / 3) * TAU + r() * 0.5));
    const e = edge();
    const droop = 0.7 + r() * 0.25;
    leaf(u, m, len, S * 0.075 + 0.008, { segs: lite ? 4 : 7, bend: droop, ruffle: S * 0.008, waves: 4, mid, edge: e, sway: sw, shape: (t) => Math.sin(Math.PI * (0.12 + t * 0.82)) });
    for (let k = 0; k < (lite ? 3 : 8); k++) {
      const t = 0.12 + (lite ? 0.26 : 0.095) * k;
      const s = k % 2 ? 1 : -1;
      const side = new THREE.Matrix4().makeTranslation(0, len * t, droop * t * t * len).multiply(new THREE.Matrix4().makeRotationX(droop * t * 1.6)).multiply(new THREE.Matrix4().makeRotationZ(-s * (0.75 + r() * 0.25)));
      leaf(u, m.clone().multiply(side), len * (0.62 - 0.3 * t), S * 0.04 + 0.006, { segs: lite ? 2 : 4, bend: 0.35, ruffle: S * 0.007, waves: 2, mid: e, edge: edge(), sway: sw, phase: k });
    }
  }
  return u;
}

export function arame(S, lv, r) {
  const u = new Unit().shade(S * 0.65, 0.6);
  const sw = swayBy(S, S * 0.1, 2);
  const sh = S * 0.52;
  const stem = rgb(0x44301a);
  holdfast(u, r, 0.01 + S * 0.018, stem);
  limb(u, [V(), V(0, sh * 0.5, 0), V(0, sh, 0)], 0.007 + S * 0.014, 0.006 + S * 0.01, 8, stem, { cap: 0, sway: sw });
  const yaw = r() * TAU;
  for (const s of [-1, 1]) {
    const out = V(Math.cos(yaw) * s, 0, Math.sin(yaw) * s);
    const fork = curvePts(V(0, sh, 0), V(out.x * 0.55, 1, out.z * 0.55).normalize(), S * 0.16, out.clone().multiplyScalar(0.25));
    limb(u, fork, 0.006 + S * 0.009, 0.004 + S * 0.006, 7, stem, { cap: 0.5, sway: sw });
    // 二又の先の葉の束
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + r() * 0.4;
      const len = S * (0.3 + r() * 0.14);
      const col = rgb(k % 3 ? 0x74561e : 0x8c6c28, 0.9 + r() * 0.2);
      leaf(u, at(fork[2], lean(0.55 + r() * 0.65, a)), len, S * 0.045 + 0.007, { segs: 7, bend: 0.55 + r() * 0.35, ruffle: S * 0.01, waves: 5, serrate: 0.22, mid: rgb(0x4c3a12), edge: col, sway: sw, phase: k });
    }
  }
  return u;
}

export function kelp(S, lv, r, pal, lite) {
  const u = new Unit().shade(S * 0.3, 0.6);
  const sw = swayBy(S, S * 0.16, 1.5);
  const stipe = rgb(0x6c5422);
  holdfast(u, r, 0.014 + S * 0.005, rgb(0x54401c));
  const bl = clamp(0.1 + S * 0.075, 0.12, 0.4);
  // 長さの違う茎を2本。節ごとに浮き袋と葉（背が高いほど節が増える。葉の大きさは変えない）
  for (const [f, hk] of [[0, 1], [1, 0.62]]) {
    const ph = r() * 6 + f * 2;
    const lx = (r() - 0.5) * 0.16 + (f ? 0.12 : -0.02);
    const lz = (r() - 0.5) * 0.16 + (f ? -0.07 : 0.02);
    const H = S * hk;
    const P = (t) => V((lx * t + Math.sin(t * 5 + ph) * 0.026 * Math.min(1, t * 3)) * H, t * H, (lz * t + Math.cos(t * 4 + ph) * 0.026 * Math.min(1, t * 3)) * H);
    u.add(tube([0, 0.08, 0.17, 0.27, 0.37, 0.48, 0.59, 0.7, 0.8, 0.9, 1].map(P), (t) => 0.0028 + S * 0.0011 * (1 - t * 0.6), 4), stipe, null, sw);
    const nodes = Math.round((4 + (H / 0.22) * 0.85) * (lite ? 0.6 : 1));
    const leafSway = (v) => sw(v) + bl * 0.045 * WEED_SWAY;
    for (let k = 0; k < nodes; k++) {
      const t = 0.12 + 0.82 * (k / nodes);
      const p = P(t);
      const yaw = ph + k * 0.55 + (k % 3) * 0.3; // 葉は片側へ寄って順に回る
      const out = V(Math.cos(yaw), 0.55, -Math.sin(yaw)).normalize();
      const neck = p.clone().addScaledVector(out, bl * 0.2);
      // 水滴形の浮き袋
      limb(u, [p, neck], bl * 0.018, bl * 0.018, 3, stipe, { cap: 0, sway: sw });
      u.add(bead(), rgb(0xac8c34), at(p.clone().lerp(neck, 0.55), out, [bl * 0.05, bl * 0.11, bl * 0.05]), sw);
      const col = rgb(0x94702a, 0.88 + r() * 0.24);
      leaf(u, at(neck, lean(0.75 + r() * 0.55, yaw + Math.PI / 2)), bl * (0.85 + r() * 0.35), bl * 0.2, { segs: lite ? 2 : 4, bend: 0.25 + r() * 0.3, ruffle: bl * 0.022, waves: 3, serrate: 0.14, mid: mix(col, [0, 0, 0], 0.22), edge: col, sway: leafSway, phase: k, shape: (q) => Math.sin(Math.PI * (0.1 + q * 0.88)) ** 0.7 });
    }
    // 先端の若い葉（鎌形）
    leaf(u, at(P(1), lean(0.25, ph)), bl * 0.7, bl * 0.1, { segs: 5, bend: 0.3, mid: rgb(0x8c6c28), edge: rgb(0xb4923c), sway: leafSway });
  }
  return u;
}

export function konbu(S, lv, r, pal, lite) {
  const u = new Unit().shade(S * 0.25, 0.65);
  const sw = swayBy(S, S * 0.18, 1.7);
  const dark = rgb(0x3c2a0c);
  const pale = rgb(0x84642a);
  holdfast(u, r, 0.008 + S * 0.007, rgb(0x3c2c14));
  const sh = 0.02 + S * 0.03;
  limb(u, [V(), V(0, sh, 0)], 0.0045 + S * 0.002, 0.0038, 6, rgb(0x4a3418), { cap: 0, sway: sw });
  // 帯状の葉：中央の帯は厚く濃く、縁は薄く波打つ。若い葉を1枚添える
  for (const [k, w] of [[1, 1], [0.55, 0.65]]) {
    const width = clamp(S * 0.12, 0.034, 0.3) * w;
    const yaw = r() * TAU;
    leaf(u, at([0, sh, 0], lean(0.05 + r() * 0.1 + (1 - k) * 0.4, yaw)), S * 0.95 * k, width, { segs: lite ? 7 : 16, bend: 0.1 + r() * 0.14, ruffle: width * 0.17, waves: 4.5, twist: 0.5 + r() * 0.5, mid: dark, edge: pale, sway: sw, phase: r() * 6, shape: (t) => Math.min(1, t * 6 + 0.12) * (t > 0.82 ? 1 - (t - 0.82) * 4.4 : 1) });
  }
  return u;
}

export function wakame(S, lv, r) {
  const u = new Unit().shade(S * 0.35, 0.62);
  const sw = swayBy(S, S * 0.17, 1.6);
  const stem = rgb(0x6c5c1c);
  holdfast(u, r, 0.006 + S * 0.008, stem);
  const bendX = (r() - 0.5) * 0.12;
  const P = (t) => V(bendX * t * t * S, t * S * 0.94, Math.sin(t * 3) * S * 0.035);
  limb(u, [0, 0.16, 0.34, 0.52, 0.7, 0.86, 1].map(P), 0.0038 + S * 0.0065, 0.0016, 5, rgb(0xa89438), { cap: 0.5, sway: sw });
  // 中肋の左右へ羽状に裂けた葉。裂片は中ほどが長い
  const n = 7;
  for (let k = 0; k < n; k++) {
    for (const s of [-1, 1]) {
      const t = 0.27 + 0.66 * ((k + (s > 0 ? 0.45 : 0)) / n);
      const len = S * 0.34 * Math.sin(Math.PI * (0.2 + 0.7 * ((t - 0.27) / 0.68)));
      const col = rgb(0x6c6c1c, 0.88 + r() * 0.26);
      const m = at(P(t), [(r() - 0.5) * 0.3, (r() - 0.5) * 0.25, -s * (0.95 + r() * 0.3), 'YXZ']);
      leaf(u, m, len, S * 0.082 + 0.007, { segs: 4, bend: (r() - 0.5) * 0.3, ruffle: S * 0.012, waves: 1.5, mid: mix(col, [0.6, 0.55, 0.15], 0.25), edge: col, sway: sw, phase: k + s, shape: (q) => (q > 0.9 ? 0.34 : 0.55 + 0.45 * q) });
    }
  }
  leaf(u, at(P(0.96), lean(0.1, 0)), S * 0.14, S * 0.09 + 0.008, { segs: 4, mid: stem, edge: rgb(0x7c7c24), sway: sw, ruffle: S * 0.008 });
  // めかぶ：茎の下の厚いひだ
  for (let k = 0; k < 4; k++) {
    const h = S * (0.04 + 0.038 * k);
    leaf(u, at(P(h / S / 0.94), lean(1.15, k * 1.9 + r())), S * 0.09, S * 0.075, { segs: 5, bend: 0.5, ruffle: S * 0.022, waves: 2.5, mid: stem, edge: rgb(0x8c7424), sway: sw, phase: k });
  }
  return u;
}

export function hondawara(S, lv, r) {
  const u = new Unit().shade(S * 0.5, 0.6);
  const sw = swayBy(S, S * 0.14, 1.6);
  const P = (t) => V(Math.sin(t * 3) * S * 0.04, t * S, Math.cos(t * 2.3) * S * 0.03);
  holdfast(u, r, 0.006 + S * 0.006, rgb(0x4c3814));
  limb(u, [0, 0.2, 0.4, 0.6, 0.8, 1].map(P), 0.003 + S * 0.004, 0.0015, 5, rgb(0x5c4618), { cap: 1, sway: sw });
  const n = 7 + Math.round(S / 0.15);
  const ves = new THREE.OctahedronGeometry(1, 0);
  for (let k = 0; k < n; k++) {
    const t = 0.1 + 0.86 * (k / n);
    const p = P(t);
    const a = k * 2.4;
    const bl = S * 0.17 * (1.2 - t);
    const dir = V(Math.cos(a), 0.75, Math.sin(a)).normalize();
    limb(u, [p, p.clone().addScaledVector(dir, bl)], 0.0017 + S * 0.0012, 0.001, 3, rgb(0x6c5422), { cap: 0, sway: sw });
    // 側枝に鋸歯のある細い葉と、柄の付いた丸い気胞（浮き）
    for (let s = 1; s <= 3; s++) {
      const q = p.clone().addScaledVector(dir, (bl * s) / 3);
      const col = rgb(0x94702a, 0.85 + r() * 0.3);
      leaf(u, at(q, lean(0.5 + r() * 0.9, r() * TAU)), 0.028 + S * 0.026, 0.007 + S * 0.006, { segs: 2, serrate: 0.3, bend: 0.2, mid: mix(col, [0, 0, 0], 0.3), edge: col, sway: sw });
      if (s < 3) {
        const c = q.clone().add(V((r() - 0.5) * 0.008, 0.007 + S * 0.003, (r() - 0.5) * 0.008));
        u.tri(q, c, q.clone().add(V(0.0015, 0, 0)), col, sw);
        u.add(ves, rgb(0xb49c3c), at(c, V(0, 1, 0), 0.0042 + S * 0.0022), sw);
      }
    }
  }
  ves.dispose();
  return u;
}

export function hijiki(S, lv, r) {
  const u = new Unit().shade(S * 0.45, 0.6);
  const sw = swayBy(S, S * 0.13, 1.5);
  const stem = rgb(0x5c4418);
  for (let b = 0; b < 3; b++) {
    const h = S * (0.68 + r() * 0.32);
    const dx = Math.cos(b * 2.1) * S * 0.09;
    const dz = Math.sin(b * 2.1) * S * 0.09;
    const ph = r() * 6;
    const P = (t) => V(dx * t + Math.sin(t * 5 + ph) * S * 0.025, t * h, dz * t + Math.cos(t * 4 + ph) * S * 0.025);
    limb(u, [0, 0.25, 0.5, 0.75, 1].map(P), 0.0016 + S * 0.005, 0.001 + S * 0.002, 4, stem, { cap: 1, sway: sw });
    const n = 14;
    for (let k = 0; k < n; k++) {
      const p = P(0.1 + 0.88 * (k / n));
      const a = k * 2.39996;
      const dir = V(Math.cos(a) * 0.8, 0.75 + r() * 0.4, Math.sin(a) * 0.8).normalize();
      const len = (0.01 + S * 0.075) * (0.7 + r() * 0.6);
      const col = rgb([0x74561a, 0x8c6c24, 0x645020][k % 3], 0.9 + r() * 0.2);
      // こん棒形の葉：付け根が細く、先の手前がふくらむ
      const q = (t) => p.clone().addScaledVector(dir, len * t);
      const g = tube([0, 0.72, 1].map(q), (t) => (0.001 + S * 0.009) * [0.3, 1, 0.5][Math.round(t * 2)], 3, 1.2);
      u.add(g, col, null, sw);
      g.dispose();
    }
  }
  return u;
}

export function umiuchiwa(S, lv, r) {
  const u = new Unit().shade(S * 0.5, 0.65);
  const sw = swayBy(S, S * 0.05, 1.5);
  const base = rgb(0xac8448);
  const pale = rgb(0xcca868);
  const chalk = rgb(0xf0e8d4);
  const NA = 12;
  // 扇の段ごとの色：白い石灰の細い縞が2本、外の縁は巻いて白っぽい
  const bands = [[0.1, base], [0.28, base], [0.42, pale], [0.47, chalk], [0.62, base], [0.71, chalk], [0.84, pale], [0.95, pale], [1, chalk]];
  for (let k = 0; k < 2; k++) {
    const R = S * (0.48 + r() * 0.16) * (k ? 0.82 : 1);
    const half = 0.85 + r() * 0.2;
    const foot = V((r() - 0.5) * 0.024, 0, (r() - 0.5) * 0.024);
    const neck = S * (0.18 + r() * 0.14);
    limb(u, [foot, foot.clone().add(V(0, neck, 0))], 0.0018 + S * 0.008, 0.0018 + S * 0.006, 4, base, { cap: 0, sway: sw });
    const m = at(foot.add(V(0, neck * 0.92, 0)), [r() * 0.3 - 0.08, k * 2.2 + r(), (r() - 0.5) * 0.5, 'YXZ']);
    const pt = (i, j) => {
      const a = (i / NA) * half * 2 - half;
      const t = bands[j][0];
      const curl = smooth(0.82, 1, t);
      return V(Math.sin(a) * t * R, Math.cos(a * 0.55) * t * R - curl * R * 0.035, (t * t * 0.14 + a * a * 0.2 * t + curl * 0.09 + Math.sin(a * 7 + k) * 0.012) * R).applyMatrix4(m);
    };
    for (let j = 0; j < bands.length - 1; j++) for (let i = 0; i < NA; i++) {
      const c = mix(bands[j + 1][1], [0, 0, 0], i % 2 ? 0.06 : 0);
      u.tri(pt(i, j), pt(i + 1, j), pt(i, j + 1), c, sw);
      u.tri(pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), c, sw);
    }
  }
  return u;
}
