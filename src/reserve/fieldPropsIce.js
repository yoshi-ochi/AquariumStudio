import * as THREE from 'three';
import { noise2 } from './fieldIce.js';

/**
 * 南極の氷原に置く氷の形（決まりは fieldProps.js と同じ。単位 m）。o.i は作る順の番号（0〜2）で、形を変える。
 *   iceberg  氷山（水面が原点）。0 卓状（平らな頂と切り立った壁）・1 とがった峰・2 傾いて丸く溶けた塊
 *   serac    棚氷のすそに崩れ落ちた氷塊の山（上に雪が積もる）
 *   pressure 押し上げられた氷の列（海氷どうしがぶつかって立った板）
 * 色は面の向きと高さから決める：上は雪の白、壁は古い氷ほど青く、水ぎわは明るい青緑
 */
const C = (h) => new THREE.Color(h);
const [SNOW, SHADE, WHITE_ICE, BLUE, AQUA, DEEP] = [0xfafdff, 0xd9e8f3, 0xd5eaf4, 0x86c0dc, 0x6fd0de, 0x2f8fae].map(C);
const clamp = (v) => Math.min(1, Math.max(0, v));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** 三角形ごとに、向きと高さで色を付ける。blue は氷の青さ、sea は水に浸かる氷か */
function icePaint(geo, { blue = 0.5, sea = false, seed = 0 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z, up] = [p.getX(i), p.getY(i), p.getZ(i), n.getY(i)];
    const a = Math.atan2(z, x);
    // 積もった雪の層と、縦に溶けた筋
    const band = 0.5 + 0.5 * Math.sin(y * 11 + noise2(a * 2 + seed, y) * 5);
    const rib = noise2(a * 7 + seed, y * 0.6);
    c.copy(WHITE_ICE).lerp(BLUE, clamp(blue * (0.35 + 0.75 * rib) + 0.16 * (band - 0.5)));
    if (sea) c.lerp(AQUA, 0.75 * (1 - step(0.02, 0.42, y))).lerp(DEEP, 1 - step(-0.6, -0.02, y));
    const snow = step(0.35, 0.72, up) * (sea ? step(0.1, 0.4, y) : 1);
    c.lerp(rib > 0.6 ? SHADE : SNOW, snow);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** まわりの形 plan(角度)・頂の高さ top(角度, 中心からの割合)・壁の張り出し wall(角度, 高さの割合) から塊を作る */
function massif(plan, top, wall, { sides = 40, floor = -1.1 } = {}) {
  const rows = [];
  const ring = (fn) => rows.push(Array.from({ length: sides }, (_, i) => fn((i / sides) * Math.PI * 2)));
  for (const k of [0.02, 0.3, 0.55, 0.78, 0.93, 1]) ring((a) => [Math.cos(a) * plan(a) * k, top(a, k), Math.sin(a) * plan(a) * k]);
  for (const t of [0.86, 0.68, 0.5, 0.32, 0.17, 0.06, 0]) ring((a) => {
    const r = plan(a) * wall(a, t);
    return [Math.cos(a) * r, 0.02 + top(a, 1) * t, Math.sin(a) * r];
  });
  ring((a) => [Math.cos(a) * plan(a) * 1.1, floor, Math.sin(a) * plan(a) * 1.1]);
  const pos = [];
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < sides; i++) {
    const [a, b, c, d] = [rows[j][i], rows[j][(i + 1) % sides], rows[j + 1][i], rows[j + 1][(i + 1) % sides]];
    pos.push(...a, ...b, ...c, ...b, ...d, ...c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** 角ばった氷塊：箱の角を切り、向きを崩す */
function block(r, w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2).toNonIndexed();
  const p = g.attributes.position;
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)];
    const key = v.map((t) => Math.round(t * 90)).join();
    if (!seen.has(key)) seen.set(key, [r(), r(), r()]);
    const q = seen.get(key);
    const corner = v.filter((t, k) => Math.abs(t) > [w, h, d][k] * 0.4).length; // 角ほど内へ
    p.setXYZ(i, ...v.map((t, k) => t * (1 - 0.11 * corner * q[k]) + (q[k] - 0.5) * [w, h, d][k] * 0.14));
  }
  return g;
}

export const ICE = {
  iceberg(r, { i = 0 } = {}) {
    const seed = r() * 90;
    const lobe = (a, k) => noise2(Math.cos(a) * k + seed, Math.sin(a) * k + seed);
    const cliff = (a, t) => 1 + 0.07 * (noise2(a * 9 + seed, t * 2.5) - 0.5) - 0.05 * step(0.12, 0.02, t) + 0.04 * (1 - t);
    if (i === 0) {
      const tilt = r() * 6.28;
      return [icePaint(massif((a) => 2.9 * (0.72 + 0.5 * lobe(a, 1.1) + 0.12 * lobe(a, 4)), (a, k) => 1.25 + 0.1 * k * Math.cos(a - tilt) + 0.06 * lobe(a * k, 5), cliff), { blue: 0.34, sea: true, seed })];
    }
    if (i === 1) {
      // 峰2つと、あいだの鞍
      const peaks = [[0.5, 0.2, 3.3, 1.3], [-1.1, -0.4, 2.1, 1.0], [0.2, -1.2, 1.5, 0.8]];
      const plan = (a) => 2.5 * (0.7 + 0.55 * lobe(a, 1.4));
      return [icePaint(massif(plan, (a, k) => {
        const [x, z] = [Math.cos(a) * plan(a) * k, Math.sin(a) * plan(a) * k];
        const h = Math.max(...peaks.map(([px, pz, ph, w]) => ph * Math.exp(-((((x - px) ** 2 + (z - pz) ** 2) / (w * w)) ** 0.75))));
        return 0.3 + h * (0.82 + 0.36 * noise2(x * 2.4 + seed, z * 2.4)) * (1 - 0.25 * k);
      }, cliff, { sides: 52 }), { blue: 0.62, sea: true, seed })];
    }
    const lean = r() * 6.28;
    return [icePaint(massif((a) => 2.2 * (0.78 + 0.4 * lobe(a, 1)), (a, k) => 0.35 + (1.7 + 0.9 * Math.cos(a - lean) * k) * (1 - 0.72 * k * k) + 0.16 * lobe(a * 2 * k, 3), (a, t) => cliff(a, t) - 0.03 * Math.sin(t * 9 + a)), { blue: 0.78, sea: true, seed })];
  },
  serac(r) {
    const parts = [];
    for (let k = 0; k < 9; k++) {
      const s = k < 2 ? 0.9 + r() * 0.6 : 0.22 + r() ** 2 * 0.6;
      const [a, d] = [r() * 6.28, k < 2 ? k * 0.9 : 0.5 + r() * 1.5];
      const g = block(r, s * (0.8 + r() * 0.7), s * (0.7 + r() * 0.8), s * (0.7 + r() * 0.6));
      g.rotateZ((r() - 0.5) * 0.9).rotateX((r() - 0.5) * 0.9).rotateY(r() * 6.28).translate(Math.cos(a) * d, s * 0.22, Math.sin(a) * d);
      parts.push(icePaint(g, { blue: 0.3 + r() * 0.5, seed: k * 3 }));
    }
    return parts;
  },
  pressure(r) {
    const parts = [];
    for (let k = 0; k < 13; k++) {
      const x = (k / 12 - 0.5) * 6;
      const s = (0.45 + r() * 0.6) * (1 - 0.5 * Math.abs(x / 3) ** 2);
      const g = block(r, s * (1 + r() * 0.9), 0.16 + r() * 0.12, s * (0.8 + r() * 0.6));
      g.rotateZ((r() - 0.5) * 0.7).rotateX((r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.75)).rotateY((r() - 0.5) * 0.8).translate(x, s * 0.18, (r() - 0.5) * 0.7);
      parts.push(icePaint(g, { blue: 0.35 + r() * 0.45, seed: k * 5 }));
    }
    return parts;
  },
};
