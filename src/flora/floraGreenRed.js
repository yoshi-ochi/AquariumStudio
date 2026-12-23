import * as THREE from 'three';
import { Unit, V, at, rgb, mix, stick, tube, disc, bead } from './floraKit.js';
import { TAU, clamp, smooth, perp, leaf, bump, limb, fork, curvePts } from './floraParts.js';
import { swayBy, lean } from './floraBrown.js';

/**
 * 緑藻・紅藻の1株の形（S は高さ m）。
 *   ミル（Codium fragile）… 円柱の枝が二又に分かれ続ける。フェルトのような濃い緑で先は丸い
 *   サボテングサ（Halimeda）… 石灰質の平たい扇形の節が鎖のようにつながり、枝分かれする
 *   ウミブドウ（Caulerpa lentillifera）… 匍匐枝から立つ枝に、球状の小枝がびっしり付く
 *   タカノハヅタ（Caulerpa sertularioides）… 匍匐枝から羽根のような葉状体が立つ
 *   カサノリ（Acetabularia）… 白い柄の先の小さな傘。傘は放射状の部屋に分かれる
 *   アオサ（Ulva）… 薄く波打つ明るい緑のシート
 *   テングサ（Gelidium）… 平たい枝が同じ平面で羽状に何度も分かれる紅藻
 *   トサカノリ（Meristotheca）… 肉厚で不規則に裂け、縁に突起のある紅藻
 *   ピリヒバ（Corallina）… 石灰質の節がつながる有節サンゴモ。桃色で節の継ぎ目が白い
 */

export function miru(S, lv, r) {
  const u = new Unit().shade(S * 0.55, 0.55);
  const sw = swayBy(S, S * 0.06, 1.5);
  const depth = S > 0.22 ? 4 : 3;
  const rad = 0.0038 + S * 0.007;
  const green = rgb(0x2c5c24);
  u.add(disc(rad * 2.2, 8, 1, (t) => rad * (1 - t * t)), green);
  const visit = (pts, r0, r1, d, last) => limb(u, pts, r0, r1, 6, mix(green, rgb(0x508c34), d / (depth + 0.5)), { cap: last ? 0.85 : 0, sway: sw });
  fork(r, V(), V((r() - 0.5) * 0.25, 1, (r() - 0.5) * 0.25).normalize(), (S / (depth + 1)) * 1.3, rad, depth, visit, { open: 0.55, up: 0.22, shrink: 0.86, thin: 0.93, three: 0 });
  return u;
}

export function saboten(S, lv, r) {
  const u = new Unit().shade(S * 0.55, 0.55);
  const sw = swayBy(S, S * 0.05, 1.5);
  const size = 0.0075 + S * 0.036;
  // 腎臓・扇形の節：縁に3つの切れ込み。中央を少し厚くする
  const outline = [[-0.14, 0], [-0.66, 0.5], [-0.44, 0.98], [-0.18, 0.84], [0, 1.04], [0.18, 0.84], [0.44, 0.98], [0.66, 0.5], [0.14, 0]];
  const segment = (p, dir, yaw, col) => {
    const m = at(p, dir, size).multiply(new THREE.Matrix4().makeRotationY(yaw));
    const pale = mix(col, rgb(0xf0f4d0), 0.4);
    for (const s of [-1, 1]) {
      const c = V(0, 0.55, s * 0.09).applyMatrix4(m);
      for (let k = 0; k < outline.length - 1; k++) {
        u.tri(c, V(outline[k][0], outline[k][1], 0).applyMatrix4(m), V(outline[k + 1][0], outline[k + 1][1], 0).applyMatrix4(m), [col, pale, pale], sw);
      }
    }
  };
  const n = Math.min(7, Math.max(3, Math.round(S / (size * 1.25))));
  const grow = (p, dir, k) => {
    if (k >= n) return;
    const col = rgb(k === n - 1 ? 0x94cc5c : k % 2 ? 0x5c9c40 : 0x70ac48, 0.9 + r() * 0.2);
    segment(p, dir, r() * 1.6, col);
    const end = p.clone().addScaledVector(dir, size * 0.95);
    const branches = k && r() < 0.34 ? 2 : 1;
    for (let b = 0; b < branches; b++) grow(end, dir.clone().addScaledVector(perp(dir, r() * TAU), 0.25 + b * 0.55).add(V(0, 0.18, 0)).normalize(), k + 1);
  };
  for (let c = 0; c < 3; c++) grow(V((r() - 0.5) * 0.018, 0, (r() - 0.5) * 0.018), V(Math.cos(c * 2.1) * 0.5, 1, Math.sin(c * 2.1) * 0.5).normalize(), 0);
  return u;
}

export function umibudou(S, lv, r) {
  const u = new Unit().shade(S * 0.5, 0.65);
  const sw = swayBy(S, S * 0.08, 1.5);
  const stem = rgb(0x4c8c38);
  // 砂・岩の上を這う匍匐枝（となりの株と spec.link でつながる）から、粒に覆われた直立枝が立つ
  u.add(bead(), stem, at([0, 0.002, 0], V(0, 1, 0), [0.0045, 0.0022, 0.0045]));
  const grain = new THREE.OctahedronGeometry(1, 0);
  for (let k = 0; k < 2; k++) {
    const h = S * (0.55 + r() * 0.45);
    const x = (k - 0.5) * 0.015;
    const z = (r() - 0.5) * 0.006;
    const tx = (r() - 0.5) * 0.25;
    limb(u, [V(x, 0, z), V(x + tx * h, h, z)], 0.0016, 0.0012, 3, stem, { cap: 0, sway: sw });
    const rg = Math.min(0.0042, 0.0022 + S * 0.016);
    let i = 0;
    for (let y = h * 0.14; y < h; y += rg * 0.72, i++) {
      const a = i * 2.39996;
      u.add(grain, rgb(0x5cc444, 0.82 + r() * 0.36), at([x + tx * y + Math.cos(a) * rg * 1.15, y, z + Math.sin(a) * rg * 1.15], [r(), r() * 6, 0], rg), sw);
      if (i > 11) break;
    }
    u.add(grain, rgb(0x7cd450), at([x + tx * h, h, z], V(0, 1, 0), rg * 1.1), sw);
  }
  grain.dispose();
  return u;
}

export function iwazuta(S, lv, r) {
  const u = new Unit().shade(S * 0.55, 0.65);
  const sw = swayBy(S, S * 0.12, 1.5);
  const stem = rgb(0x3c7c24);
  u.add(bead(), stem, at([0, 0.002, 0], V(0, 1, 0), [0.004, 0.002, 0.004]));
  for (let f = 0; f < 3; f++) {
    const len = S * (0.62 + r() * 0.38);
    const m = at([Math.cos(f * 2.1) * 0.008, 0, Math.sin(f * 2.1) * 0.008], lean(0.12 + r() * 0.3, f * 2.1 + r()));
    const bend = 0.15 + r() * 0.25;
    const P = (t) => V(0, len * t, bend * t * t * len).applyMatrix4(m);
    limb(u, [0, 0.33, 0.66, 1].map(P), 0.0014, 0.0007, 3, stem, { cap: 1, sway: sw });
    // 軸の両側に、先の反り上がる細い小枝が対になって並ぶ
    const n = 15;
    for (let k = 1; k <= n; k++) {
      const t = 0.14 + 0.82 * (k / n);
      const w = len * 0.2 * Math.sin(Math.PI * Math.min(0.92, t * 0.9 + 0.08));
      const col = rgb(t > 0.8 ? 0x94d440 : 0x5cb030, 0.9 + r() * 0.2);
      for (const s of [-1, 1]) {
        const a = P(t);
        const tip = V(s * w, len * t + w * 0.75, bend * t * t * len + w * 0.12).applyMatrix4(m);
        u.tri(a, tip, P(Math.min(1, t + 0.042)), [stem, col, col], sw);
      }
    }
  }
  return u;
}

export function kasanori(S, lv, r) {
  const u = new Unit().shade(S * 0.7, 0.7);
  const sw = swayBy(S, S * 0.14, 1.5);
  const stalk = rgb(0xdce8c4);
  const c0 = rgb(0x64bc68);
  const c1 = rgb(0xa4e490);
  u.add(bead(), rgb(0x8c9c64), at([0, 0.0015, 0], V(0, 1, 0), [0.005, 0.002, 0.005]));
  for (let k = 0; k < 6; k++) {
    const a = k * 2.39996;
    const h = S * (0.5 + r() * 0.5);
    const base = V(Math.cos(a) * 0.004 * (k % 3), 0, Math.sin(a) * 0.004 * (k % 3));
    const top = base.clone().add(V(Math.cos(a) * h * 0.28, h, Math.sin(a) * h * 0.28));
    limb(u, [base, base.clone().lerp(top, 0.5).add(V(0, h * 0.04, 0)), top], 0.0007, 0.0006, 3, stalk, { cap: 0, sway: sw });
    const R = S * (0.15 + r() * 0.07);
    const n = 16;
    const rim = (i) => {
      const b = (i / n) * TAU;
      return top.clone().add(V(Math.cos(b) * R, R * 0.28 + (i % 2) * R * 0.04, Math.sin(b) * R));
    };
    for (let i = 0; i < n; i++) u.tri(top, rim(i), rim(i + 1), [mix(c0, [1, 1, 1], 0.2), i % 2 ? c0 : c1, i % 2 ? c0 : c1], sw);
  }
  return u;
}

export function aosa(S, lv, r) {
  const u = new Unit().shade(S * 0.55, 0.6);
  const sw = swayBy(S, S * 0.15, 1.3);
  // 薄く不規則に波打つシートを根元から4枚
  for (let k = 0; k < 4; k++) {
    const len = S * (0.65 + r() * 0.35);
    const col = rgb(k % 2 ? 0x6cc43c : 0x8cdc54, 0.9 + r() * 0.2);
    const ph = r() * 6;
    leaf(u, at([0, 0.002, 0], lean(0.35 + r() * 0.75, k * 1.6 + r())), len, len * (0.6 + r() * 0.3), { segs: 10, bend: (r() - 0.35) * 0.5, ruffle: len * 0.085, waves: 2.2, phase: ph, mid: mix(col, [0, 0.2, 0], 0.25), edge: col, sway: sw, shape: (t) => Math.sin(Math.PI * (0.05 + t * 0.85)) ** 0.6 * (1 + 0.16 * Math.sin(t * 13 + ph)) });
  }
  return u;
}

export function tengusa(S, lv, r) {
  const u = new Unit().shade(S * 0.55, 0.55);
  const sw = swayBy(S, S * 0.08, 1.5);
  for (let f = 0; f < 6; f++) {
    const len = S * (0.62 + r() * 0.38);
    const m = at([(r() - 0.5) * 0.012, 0, (r() - 0.5) * 0.012], lean(0.12 + r() * 0.55, f * 1.1 + r()));
    const c = rgb([0xa4242c, 0x84182c, 0xbc4440][f % 3]);
    const tip = rgb([0xe4707c, 0xd45c74, 0xec8c74][f % 3]);
    const w = len * 0.022 + 0.0009;
    /** 平たい枝1本（先細りの三角形） */
    const strip = (x0, y0, x1, y1, width, c0, c1) => {
      const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
      const nx = (-dy / L) * width, ny = (dx / L) * width;
      const z = (y) => 0.22 * (y / len) ** 2 * len;
      u.tri(V(x0 + nx, y0 + ny, z(y0)).applyMatrix4(m), V(x1, y1, z(y1)).applyMatrix4(m), V(x0 - nx, y0 - ny, z(y0)).applyMatrix4(m), [c0, c1, c0], sw);
    };
    strip(0, 0, 0, len, w, c, tip);
    for (let k = 1; k <= 7; k++) {
      const t = k / 8.4;
      const s = k % 2 ? 1 : -1;
      const x = s * len * 0.34 * (1.08 - t);
      const y = len * t + len * 0.19 * (1.1 - t);
      strip(0, len * t, x, y, w * 0.6, c, tip);
      // さらに小さい枝を羽のように
      for (const q of [0.4, 0.68]) {
        const bx = x * q;
        const by = len * t + (y - len * t) * q;
        strip(bx, by, bx + s * len * 0.015, by + len * 0.09 * (1.1 - t), w * 0.34, mix(c, tip, 0.5), tip);
        strip(bx, by, bx + s * len * 0.085 * (1.1 - t), by - len * 0.004, w * 0.34, mix(c, tip, 0.5), tip);
      }
    }
  }
  return u;
}

export function tosakanori(S, lv, r) {
  const u = new Unit().shade(S * 0.6, 0.55);
  const sw = swayBy(S, S * 0.1, 1.5);
  for (let f = 0; f < 4; f++) {
    const len = S * (0.6 + r() * 0.4);
    const col = rgb([0xd4283c, 0xb81c40, 0xe4484c][f % 3], 0.92 + r() * 0.16);
    const m = at([(r() - 0.5) * 0.01, 0, (r() - 0.5) * 0.01], lean(0.15 + r() * 0.6, f * 1.6 + r()));
    const mid = mix(col, [0, 0, 0], 0.22);
    const lobe = (mm, L, W, phase) => {
      leaf(u, mm, L, W, { segs: 5, bend: 0.2 + r() * 0.2, ruffle: W * 0.16, waves: 2, serrate: 0.2, mid, edge: col, sway: sw, phase, shape: (t) => (0.2 + 0.8 * Math.sin(Math.PI * Math.min(0.9, t * 0.92))) * (1 + 0.2 * Math.sin(t * 9 + phase)) });
    };
    lobe(m, len, len * 0.3, f);
    for (const [t, s] of [[0.32, 1], [0.55, -1], [0.72, 1]]) {
      const side = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, len * t, 0.2 * t * t * len)).multiply(new THREE.Matrix4().makeRotationZ(-s * (0.6 + r() * 0.4)));
      lobe(side, len * (0.62 - 0.4 * t), len * 0.17, f + t * 7);
    }
    // 縁や表面の小さな突起
    for (let k = 0; k < 8; k++) {
      const t = 0.3 + r() * 0.65;
      const s = k % 2 ? 1 : -1;
      const p = V(s * len * 0.13 * Math.sin(Math.PI * t), len * t, 0.22 * t * t * len).applyMatrix4(m);
      bump(u, p, V(s, 0.4, (r() - 0.5)).normalize(), len * 0.02, len * 0.05, mix(col, [1, 0.8, 0.8], 0.2), sw);
    }
  }
  return u;
}

export function pirihiba(S, lv, r) {
  const u = new Unit().shade(S * 0.7, 0.55);
  const sw = swayBy(S, S * 0.05, 1.5);
  const pink = rgb(0xd87c9c);
  const tip = rgb(0xf4c4d4);
  const joint = rgb(0xfcf0f0);
  u.add(disc(S * 0.22, 8, 1, (t) => S * 0.06 * (1 - t * t)), mix(pink, [1, 1, 1], 0.2));
  for (let f = 0; f < 5; f++) {
    const len = S * (0.6 + r() * 0.4);
    const m = at([(r() - 0.5) * S * 0.2, 0, (r() - 0.5) * S * 0.2], lean(0.15 + r() * 0.6, f * 2.39996));
    const n = 5;
    for (let k = 0; k < n; k++) {
      const y0 = (len * k) / n;
      const y1 = (len * (k + 0.86)) / n;
      const col = mix(pink, tip, (k / n) ** 2);
      const w = len * 0.035;
      // 節：上ほど幅の広いくさび形。継ぎ目は白い
      limb(u, [V(0, y0, 0).applyMatrix4(m), V(0, y1, 0).applyMatrix4(m)], w * 0.55, w, 4, col, { cap: k === n - 1 ? 1.2 : 0.2, sway: sw });
      u.tri(V(-w, y1, 0).applyMatrix4(m), V(0, y1 + len * 0.025, w).applyMatrix4(m), V(w, y1, 0).applyMatrix4(m), joint, sw);
      if (k && k < n - 1) {
        for (const s of [-1, 1]) {
          u.tri(V(0, y1 - len * 0.05, 0).applyMatrix4(m), V(s * len * 0.13, y1 + len * 0.08, 0).applyMatrix4(m), V(0, y1 + len * 0.01, 0).applyMatrix4(m), [col, tip, col], sw);
        }
      }
    }
  }
  return u;
}
