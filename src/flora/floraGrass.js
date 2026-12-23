import * as THREE from 'three';
import { Unit, V, at, rgb, mix, stick } from './floraKit.js';
import { TAU, clamp, leaf, limb, dome, curvePts } from './floraParts.js';
import { swayBy, lean } from './floraBrown.js';
import { noise3 } from '../tanks/rockNoise.js';

/**
 * 海草（アマモ）・淡水の水草・川原の玉石の1株の形（S は高さ m）。
 *   アマモ（Zostera marina）… 白っぽい葉鞘から、平行脈のある帯状の葉が4〜5枚。先は丸い
 *   水草の茂み（有茎草）… 節ごとに対の葉が、向きを90°ずつ変えて付く。新芽は赤みを帯びる
 *   アマゾンソード（Echinodorus）… 長い葉柄の披針形の葉がロゼット状に広がる。中肋と弧を描く脈
 *   バリスネリア（Vallisneria）… 根元から伸びるリボン状の葉。ゆるくねじれる
 */

export function amamo(S, lv, r) {
  const u = new Unit().shade(S * 0.45, 0.6);
  const sw = swayBy(S, S * 0.2, 1.6);
  const sheath = S * 0.13;
  limb(u, [V(), V(0, sheath, 0)], 0.0034, 0.0022, 5, (t) => mix(rgb(0xb8a86c), rgb(0x8cb458), t), { cap: 0, sway: sw });
  for (let k = 0, n = 4 + Math.round(r()); k < n; k++) {
    const len = S * (0.5 + 0.45 * r());
    const old = r() < 0.25;
    const edge = rgb(old ? 0x84942c : 0x389430, 0.9 + r() * 0.2);
    leaf(u, at([(r() - 0.5) * 0.004, sheath * 0.8, (r() - 0.5) * 0.004], lean(0.05 + r() * 0.12, k * 2.4 + r())), len, 0.008 + r() * 0.003, {
      segs: 6, bend: 0.08 + r() * 0.24, twist: (r() - 0.5) * 1.1, mid: mix(edge, [0.6, 0.75, 0.3], 0.3), edge, sway: sw,
      shape: (t) => (t > 0.99 ? 0.3 : t > 0.82 ? 0.85 : 1),
    });
  }
  return u;
}

export function plants(S, lv, r) {
  const u = new Unit().shade(S * 0.7, 0.55);
  const sw = swayBy(S, S * 0.12, 1.6);
  const green = rgb([0x3c9c34, 0x5cbc40, 0x2c7c38][Math.floor(r() * 3)]);
  const young = rgb(0xb4a838);
  for (let b = 0; b < 3; b++) {
    const h = S * (0.6 + r() * 0.4);
    const dx = Math.cos(b * 2.1 + r()) * S * 0.16;
    const dz = Math.sin(b * 2.1 + r()) * S * 0.16;
    const P = (t) => V(dx * t * t, h * t, dz * t * t);
    limb(u, [0, 0.33, 0.66, 1].map(P), 0.0013 + S * 0.002, 0.0009, 3, mix(green, [0.4, 0.25, 0.1], 0.3), { cap: 0, sway: sw });
    const nodes = 8;
    for (let k = 1; k <= nodes; k++) {
      const t = k / nodes;
      const col = mix(green, young, clamp((t - 0.7) * 2.6));
      const len = (0.008 + S * 0.085) * (t > 0.85 ? 0.65 : 1);
      for (const s of [0, Math.PI]) {
        const m = at(P(t), lean(1.15 - t * 0.55, s + k * (Math.PI / 2) + b));
        leaf(u, m, len, len * 0.38, { segs: 2, bend: 0.2, fold: 0.1, mid: mix(col, [0.8, 0.9, 0.4], 0.25), edge: col, sway: sw, shape: (q) => (q < 0.25 ? 0.3 : q < 0.75 ? 1 : 0.04) });
      }
    }
  }
  return u;
}

export function amazonSword(S, lv, r) {
  const u = new Unit().shade(S * 0.6, 0.55);
  const sw = swayBy(S, S * 0.07, 1.8);
  // 根元から、長い葉柄の付いた披針形の葉がロゼット状に広がる。外側の古い葉ほど開く
  const n = 9 + Math.round(5 * lv);
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996 + r() * 0.3;
    const age = 1 - k / n;
    const tilt = 0.1 + age * 0.6;
    const pet = S * (0.2 + r() * 0.12);
    const col = rgb(age < 0.3 ? 0x6cb434 : age < 0.7 ? 0x449428 : 0x2c6c24, 0.92 + r() * 0.16);
    const m = at(V(), lean(tilt, a));
    limb(u, [V(), V(0, pet * 0.5, 0).applyMatrix4(m), V(0, pet, 0).applyMatrix4(m)], 0.0026, 0.0017, 4, mix(col, [0.6, 0.7, 0.3], 0.2), { cap: 0, sway: sw });
    const tip = V(0, pet, 0).applyMatrix4(m);
    const len = S * (0.5 + r() * 0.26);
    const mm = at(tip, lean(tilt * 1.15, a));
    const mid = mix(col, [0.75, 0.85, 0.4], 0.4);
    leaf(u, mm, len, S * 0.13 + 0.01, { segs: 6, bend: 0.25 + age * 0.2, fold: -0.1, ruffle: S * 0.006, waves: 3, mid, edge: col, sway: sw, phase: k, shape: (t) => Math.sin(Math.PI * (0.06 + 0.92 * t ** 0.85)) });
    // 弧を描く脈（中肋の左右に1本ずつ）
    for (const s of [-1, 1]) {
      const P = (t) => V(s * (S * 0.13 + 0.01) * 0.24 * Math.sin(Math.PI * t) ** 0.8, len * t, (0.25 + age * 0.2) * t * t * len + 0.0006).applyMatrix4(mm);
      for (let q = 0; q < 6; q++) u.tri(P(q / 6), P((q + 1) / 6), P(q / 6).add(V(0.0011, 0, 0.0004)), mid, sw);
    }
  }
  return u;
}

export function vallisneria(S, lv, r) {
  const u = new Unit().shade(S * 0.4, 0.6);
  const sw = swayBy(S, S * 0.18, 1.6);
  limb(u, [V(), V(0, 0.012, 0)], 0.004, 0.003, 5, rgb(0xb4bc7c), { cap: 0 });
  for (let k = 0; k < 7; k++) {
    const len = S * (0.55 + r() * 0.45);
    const edge = rgb(r() < 0.4 ? 0x74b834 : 0x48982c, 0.9 + r() * 0.2);
    leaf(u, at([(r() - 0.5) * 0.008, 0, (r() - 0.5) * 0.008], lean(0.03 + r() * 0.16, k * 2.39996 + r())), len, 0.0075 + r() * 0.0035, {
      segs: 10, bend: 0.06 + r() * 0.22, twist: 1.5 + r() * 2.2, ruffle: 0.0008, waves: 5, mid: mix(edge, [0.65, 0.8, 0.35], 0.35), edge, sway: sw,
      shape: (t) => (t > 0.99 ? 0.25 : t > 0.88 ? 0.75 : 1),
    });
  }
  return u;
}

export function cobble(S, lv, r) {
  const u = new Unit().shade(0.02, 0.6);
  const cols = [0x8a8580, 0x645e58, 0xa89c88, 0x7c6a54, 0x9c9c98, 0x8c5c48];
  for (let k = 0; k < 3; k++) {
    const R = 0.014 + r() * 0.016;
    const a = k * 2.1 + r();
    const d = k === 0 ? 0 : 0.028;
    const sy = 0.45 + r() * 0.2;
    const c0 = rgb(cols[Math.floor(r() * cols.length)], 0.9 + r() * 0.2);
    const c1 = mix(c0, r() < 0.5 ? [1, 1, 1] : [0, 0, 0], 0.22);
    const stone = new Unit();
    const seed = Math.floor(r() * 900);
    // 水にもまれた丸い石：ゆるい凹凸と、まだらの模様
    dome(stone, R, 1, 1, (n) => 1 + noise3(n.x * 1.8, n.y * 1.8, n.z * 1.8, seed) * 0.2, (n) => mix(c0, c1, clamp(noise3(n.x * 3.5, n.y * 3.5, n.z * 3.5, seed + 3) * 1.6)), { low: -2 });
    const m = at([Math.cos(a) * d, R * sy * 0.75, Math.sin(a) * d], [r() * 0.3, r() * 6, r() * 0.3], [1 + r() * 0.5, sy, 1]);
    for (let i = 0; i < stone.pos.length; i += 9) {
      const p = [0, 3, 6].map((o) => V(stone.pos[i + o], stone.pos[i + o + 1], stone.pos[i + o + 2]).applyMatrix4(m));
      u.tri(p[0], p[1], p[2], [0, 3, 6].map((o) => stone.col.slice(i + o, i + o + 3)));
    }
  }
  return u;
}
