import * as THREE from 'three';
import { V, paint, limb, blade, dirOf, lump } from './fieldPropKit.js';

/**
 * 保護区のフィールドに置く形の続き（熱帯の大河・熱帯雨林・干潟・南極の氷原・海底洞窟）。決まりは fieldProps.js と同じ（根元が原点・+Y が上・単位 m）。
 *   kapok 板根の大木（つるが下がる。高さ約13m）  palm ヤシ  banana 大きな葉の草（バナナ・ヘリコニア）  victoria オオオニバス
 *   burrow カニの巣穴と砂団子  iceberg 氷山（水面が原点）  spire 鍾乳石・石筍（上へ細くなる。鍾乳石は逆さに置く）
 */

/** 三角形の並び（点の列）から形を作る */
function tris(pts) {
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  g.computeVertexNormals();
  return g;
}

/** 羽のような葉：軸に沿って、両側へ細い小葉を並べる */
function frond(a, d, len, up, droop, wide) {
  const side = V(-d.z, 0, d.x);
  const at = (t) => V(a.x + d.x * len * t, a.y + up * t - droop * t * t, a.z + d.z * len * t);
  const pts = [];
  const N = 13;
  for (let i = 1; i < N; i++) {
    const t = i / N;
    const w = wide * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12));
    for (const s of [-1, 1]) {
      const tip = at(Math.min(1, t + 0.1)).addScaledVector(side, s * w);
      tip.y -= w * 0.35;
      pts.push(at(t - 0.035), at(t + 0.035), tip);
    }
  }
  return tris(pts);
}

export const WILD = {
  kapok(r) {
    const bark = 0x8b8270;
    const parts = [paint(limb([V(0, -0.5, 0), V(0.05, 4, 0.05), V(-0.1, 8, 0), V(0.1, 11, 0.1)], 0.5, 0.26, 8), bark, r)];
    // 板根：幹から張り出す薄い三角の板
    for (let i = 0; i < 6; i++) {
      const d = dirOf((i / 6) * Math.PI * 2 + r() * 0.4);
      const n = V(-d.z, 0, d.x).multiplyScalar(0.07);
      const out = 1.3 + r() * 0.8;
      const [top, foot, root] = [V(d.x * 0.3, 2.4 + r() * 1.2, d.z * 0.3), V(d.x * out, -0.3, d.z * out), V(0, -0.3, 0)];
      const at = (p, k) => p.clone().addScaledVector(n, k);
      parts.push(paint(tris([at(root, 1), at(foot, 0), at(top, 0.6), at(root, -1), at(top, -0.6), at(foot, 0)]), 0x7d7463, r));
    }
    for (let i = 0; i < 6; i++) {
      const d = dirOf((i / 6) * Math.PI * 2 + r() * 0.5);
      const out = 2.2 + r() * 1.3;
      const tip = V(d.x * out, 11 + r() * 1.6, d.z * out);
      parts.push(paint(limb([V(0, 8.6 + r(), 0), V(tip.x * 0.5, 10.6, tip.z * 0.5), tip], 0.17, 0.06, 5), bark, r));
      parts.push(paint(lump(1.9, 0.75, 1.9, r, 0.28).translate(tip.x, tip.y + 0.3, tip.z), i % 2 ? 0x2f6b31 : 0x3f8038, r, 0.3));
      // つる
      for (let k = 0; k < 3; k++) parts.push(paint(blade(V(tip.x * (0.5 + r() * 0.6), tip.y, tip.z * (0.5 + r() * 0.6)), dirOf(r() * 6.28), 0.15, 0.05, 2.5 + r() * 4, 0.035), 0x5d7a3a, r, 0.2));
    }
    parts.push(paint(lump(2.2, 0.95, 2.2, r, 0.28).translate(0, 12.4, 0), 0x4b8f3f, r, 0.3));
    return parts;
  },
  palm(r) {
    const h = 4.6 + r();
    const head = V(0.5, h, 0.2);
    const parts = [paint(limb([V(0, -0.3, 0), V(0.1, h * 0.5, 0), head], 0.15, 0.1, 6), 0x8a7b62, r, 0.2)];
    for (let i = 0; i < 12; i++) parts.push(paint(frond(head, dirOf((i / 12) * Math.PI * 2 + r() * 0.3), 1.9 + r() * 0.5, 0.5 + r() * 0.9, 1.5, 0.5), i % 3 ? 0x3f8a3b : 0x58a048, r, 0.2));
    return parts;
  },
  banana(r) {
    const parts = [];
    for (let i = 0; i < 9; i++) {
      const d = dirOf((i / 9) * Math.PI * 2 + r() * 0.5);
      const a = V(d.x * 0.1, 0.1, d.z * 0.1);
      const up = 1.3 + r() * 0.9;
      const g = blade(V(a.x + d.x * 0.15, 0.5 + up * 0.25, a.z + d.z * 0.15), d, 0.8 + r() * 0.5, up, 0.95, 0.2);
      parts.push(paint(limb([V(0, -0.1, 0), V(a.x + d.x * 0.1, 0.35, a.z + d.z * 0.1), V(a.x + d.x * 0.17, 0.55 + up * 0.25, a.z + d.z * 0.17)], 0.035, 0.02, 4), 0x6f9a4a, r));
      parts.push(paint(g, i % 3 ? 0x3c8b3a : 0x67aa4a, r, 0.14));
    }
    // 赤い苞（ヘリコニア）
    if (r() < 0.6) for (let k = 0; k < 5; k++) parts.push(paint(blade(V(0, 1.1 + k * 0.13, 0), dirOf(k % 2 ? 0.4 : 3.5), 0.2, 0.12, 0.02, 0.045), k % 2 ? 0xd9482f : 0xe8792c, r, 0.1));
    return parts;
  },
  victoria(r) {
    const parts = [];
    const put = [[0, 0], [1.9, 0.5], [-0.7, 1.9], [0.9, -1.8], [-1.9, -0.5]];
    put.forEach(([x, z], i) => {
      const rad = i ? 0.55 + r() * 0.35 : 0.95;
      const y = 0.02 + i * 0.002;
      parts.push(paint(new THREE.CircleGeometry(rad, 22).rotateX(-Math.PI / 2).translate(x, y, z), i % 2 ? 0x5c9a41 : 0x6fa84a, r, 0.1));
      // 立ち上がった縁（外側は赤みを帯びる）
      parts.push(paint(new THREE.CylinderGeometry(rad * 1.03, rad, 0.07, 22, 1, true).translate(x, y + 0.03, z), 0xb08a58, r, 0.14));
    });
    for (let i = 0; i < 14; i++) parts.push(paint(blade(V(0.95, 0.05, 1.3), dirOf((i / 14) * Math.PI * 2), 0.2, 0.16 + (i % 2) * 0.05, 0.03, 0.045), i % 2 ? 0xf7eef0 : 0xeeb6c9, r, 0.05));
    return parts;
  },
  burrow(r) {
    const parts = [];
    for (let k = 0; k < 4; k++) {
      const [cx, cz] = [(r() - 0.5) * 1.6, (r() - 0.5) * 1.6];
      parts.push(paint(new THREE.CircleGeometry(0.03, 8).rotateX(-Math.PI / 2).translate(cx, 0.03, cz), 0x2b241c, r, 0.05));
      parts.push(paint(new THREE.TorusGeometry(0.045, 0.018, 4, 9).rotateX(Math.PI / 2).translate(cx, 0.025, cz), 0x8d8069, r, 0.2));
      // 食べ跡の砂団子が、穴のまわりに放射状に散る
      for (let i = 0; i < 16; i++) {
        const d = dirOf(r() * 6.28).multiplyScalar(0.09 + r() * 0.3);
        parts.push(paint(new THREE.TetrahedronGeometry(0.012 + r() * 0.01).translate(cx + d.x, 0.03, cz + d.z), 0x9d907a, r, 0.2));
      }
    }
    return parts;
  },
  iceberg(r) {
    // 平らな頂の氷山：水面の下まで続くひと塊と、崩れた肩
    const parts = [];
    const slab = (w, h, d, x, y, z, c) => {
      const g = new THREE.BoxGeometry(w, h, d, 3, 2, 3).toNonIndexed();
      const p = g.attributes.position;
      const seen = new Map();
      for (let i = 0; i < p.count; i++) {
        const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 50)).join();
        if (!seen.has(key)) seen.set(key, [(r() - 0.5) * w * 0.16, (r() - 0.5) * h * 0.1, (r() - 0.5) * d * 0.16]);
        const [a, b, e] = seen.get(key);
        p.setXYZ(i, p.getX(i) + a, p.getY(i) + b, p.getZ(i) + e);
      }
      g.computeVertexNormals();
      parts.push(paint(g.translate(x, y, z), c, r, 0.05));
    };
    slab(5, 3.4, 4, 0, 0.5, 0, 0xe9f4fa);
    slab(2.6, 2, 3, 3, -0.1, 0.5, 0xcfe6f2);
    slab(2, 1.2, 2, -2.8, -0.1, -1.2, 0xbddcec);
    return parts;
  },
  spire(r) {
    const parts = [];
    const one = (x, z, h, w, c) => {
      const g = new THREE.CylinderGeometry(w * 0.03, w, h, 9, 8).toNonIndexed();
      const p = g.attributes.position;
      const ph = r() * 6;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / h + 0.5;
        // 先へ急に細くなり、節ごとにふくらむ。縦のひだ
        const a = Math.atan2(p.getZ(i), p.getX(i));
        const k = (1 - 0.45 * Math.sin(Math.PI * Math.min(1, y * 1.1))) * (1 + 0.1 * Math.sin(y * 19 + ph) + 0.09 * Math.sin(a * 3 + ph));
        p.setXYZ(i, p.getX(i) * k, p.getY(i) + h / 2 - 0.15, p.getZ(i) * k);
      }
      g.computeVertexNormals();
      parts.push(paint(g.translate(x, 0, z), c, r, 0.08));
    };
    one(0, 0, 3.2, 0.5, 0x84765a);
    for (let i = 0; i < 4; i++) {
      const d = dirOf(r() * 6.28).multiplyScalar(0.45 + r() * 0.7);
      one(d.x, d.z, 0.8 + r() * 1.4, 0.17 + r() * 0.14, i % 2 ? 0x6f624a : 0x95876a);
    }
    return parts;
  },
};
