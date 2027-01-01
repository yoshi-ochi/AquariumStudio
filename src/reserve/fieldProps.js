import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * 保護区のフィールドに置く草木と物の形（三角形の組み立て・頂点の色）。原点が根元、+Y が上、単位は m。
 * 1種類は1つの形にまとめ、まとめて描く（fieldExtras.js の InstancedMesh）。
 *   mangrove ヤエヤマヒルギ（タコ足の支柱根）  spikes 呼吸根  pandanus アダン  reed ヨシ  cattail ガマ
 *   tuft 草の株  lily スイレンの葉と花  broadleaf 広葉樹  conifer 針葉樹  willow 柳  fern シダ  chimney 熱水の煙突  log 流木  nest ウミガメの産卵の跡  seanest 海鳥の巣  stack 海に立つ岩
 */
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** 形に色を塗る（頂点ごとに少しむらを付ける）。結合できるように属性をそろえる */
function paint(geo, hex, r, jit = 0.12) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const base = new THREE.Color(hex);
  const col = new Float32Array(n * 3);
  let k = 1;
  for (let i = 0; i < n; i++) {
    if (i % 3 === 0) k = 1 + (r() - 0.5) * jit * 2;
    col.set([base.r * k, base.g * k, base.b * k], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

/** 点列に沿う先細りの管 */
function limb(pts, r0, r1, sides = 5) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const seg = Math.max(3, pts.length * 3);
  const g = new THREE.TubeGeometry(curve, seg, 1, sides, false);
  const p = g.attributes.position;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const rad = r0 + (r1 - r0) * (i / seg);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(rad).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** 細い葉：根元 a から、向き d（水平）へ長さ len、立ち上がり up、先が droop だけ垂れる */
function blade(a, d, len, up, droop, w) {
  const pos = [];
  const side = V(-d.z, 0, d.x);
  const at = (t) => V(a.x + d.x * len * t, a.y + up * t - droop * t * t, a.z + d.z * len * t);
  const N = 4;
  for (let i = 0; i < N; i++) {
    const [p, q] = [at(i / N), at((i + 1) / N)];
    const [wp, wq] = [w * (1 - i / N), w * (1 - (i + 1) / N)];
    const l0 = p.clone().addScaledVector(side, wp);
    const r0 = p.clone().addScaledVector(side, -wp);
    const l1 = q.clone().addScaledVector(side, wq);
    const r1 = q.clone().addScaledVector(side, -wq);
    pos.push(l0, r0, l1, r0, r1, l1);
  }
  const g = new THREE.BufferGeometry().setFromPoints(pos);
  g.computeVertexNormals();
  return g;
}

const dirOf = (a) => V(Math.cos(a), 0, Math.sin(a));

/** でこぼこの球（葉の茂み・岩） */
function lump(rx, ry, rz, r, rough = 0.25, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!seen.has(key)) seen.set(key, 1 + (r() - 0.5) * rough * 2);
    const k = seen.get(key);
    p.setXYZ(i, p.getX(i) * rx * k, p.getY(i) * ry * k, p.getZ(i) * rz * k);
  }
  g.computeVertexNormals();
  return g;
}

const BUILD = {
  mangrove(r) {
    const parts = [];
    const bark = 0x6b5440;
    parts.push(paint(limb([V(0, 1.1, 0), V(0.08, 2, 0.03), V(0.02, 3, -0.05)], 0.14, 0.08, 6), bark, r));
    for (let i = 0; i < 9; i++) {
      const d = dirOf((i / 9) * Math.PI * 2 + r() * 0.5);
      const y = 0.8 + r() * 0.9;
      const out = 0.55 + y * 0.5 + r() * 0.3;
      parts.push(paint(limb([V(0, y + 0.25, 0), V(d.x * out * 0.55, y + 0.15, d.z * out * 0.55), V(d.x * out * 0.9, y * 0.45, d.z * out * 0.9), V(d.x * out, -0.15, d.z * out)], 0.055, 0.03), bark, r));
    }
    for (let i = 0; i < 4; i++) {
      const d = dirOf((i / 4) * Math.PI * 2 + r());
      const tip = V(d.x * (0.7 + r() * 0.5), 3.1 + r() * 0.6, d.z * (0.7 + r() * 0.5));
      parts.push(paint(limb([V(0, 2.3 + r() * 0.5, 0), tip], 0.07, 0.025), bark, r));
      parts.push(paint(lump(0.85, 0.45, 0.85, r, 0.3).translate(tip.x, tip.y + 0.2, tip.z), 0x2f6b34, r, 0.3));
    }
    parts.push(paint(lump(1.1, 0.6, 1.1, r, 0.3).translate(0, 3.6, 0), 0x3d7c3a, r, 0.3));
    return parts;
  },
  spikes(r) {
    return Array.from({ length: 34 }, () => {
      const h = 0.1 + r() * 0.22;
      const d = dirOf(r() * Math.PI * 2).multiplyScalar(Math.sqrt(r()) * 0.9);
      return paint(new THREE.ConeGeometry(0.022, h, 4).translate(d.x, h / 2, d.z), 0x5a4a37, r, 0.2);
    });
  },
  pandanus(r) {
    const parts = [];
    const bark = 0x8a775a;
    const heads = [V(0.2, 2.6, 0), V(-0.9, 2, 0.5), V(0.7, 1.8, -0.8)];
    parts.push(paint(limb([V(0, 0, 0), V(0.1, 1.2, 0), heads[0]], 0.16, 0.09, 6), bark, r));
    for (const h of heads.slice(1)) parts.push(paint(limb([V(0.05, 0.8, 0), V(h.x * 0.6, 1.5, h.z * 0.6), h], 0.09, 0.06), bark, r));
    for (let i = 0; i < 5; i++) {
      const d = dirOf((i / 5) * Math.PI * 2);
      parts.push(paint(limb([V(0, 0.7, 0), V(d.x * 0.35, 0.3, d.z * 0.35), V(d.x * 0.55, -0.05, d.z * 0.55)], 0.05, 0.035), bark, r));
    }
    for (const h of heads) {
      for (let i = 0; i < 30; i++) parts.push(paint(blade(h, dirOf(r() * Math.PI * 2), 0.7 + r() * 0.5, 0.55 * r() + 0.2, 0.7, 0.055), i % 7 ? 0x4f8a3c : 0x9a9a4a, r));
    }
    return parts;
  },
  reed(r) {
    const parts = [];
    for (let i = 0; i < 26; i++) {
      const a = V((r() - 0.5) * 1.1, 0, (r() - 0.5) * 1.1);
      const h = 1.5 + r() * 1.1;
      parts.push(paint(blade(a, dirOf(r() * Math.PI * 2), 0.12 + r() * 0.3, h, 0.12, 0.022), r() < 0.35 ? 0xb3a45f : 0x74954a, r));
      if (i % 6 === 0) parts.push(paint(limb([a, V(a.x, h * 0.6, a.z), V(a.x + 0.04, h * 1.12, a.z)], 0.012, 0.008, 3), 0xa79a63, r), paint(lump(0.045, 0.16, 0.045, r, 0.4, 0).translate(a.x + 0.05, h * 1.17, a.z), 0x8d7458, r));
    }
    return parts;
  },
  cattail(r) {
    const parts = [];
    for (let i = 0; i < 7; i++) {
      const a = V((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6);
      const h = 1.3 + r() * 0.5;
      parts.push(paint(limb([a, V(a.x, h, a.z)], 0.014, 0.009, 3), 0x7d9148, r));
      parts.push(paint(new THREE.CylinderGeometry(0.034, 0.034, 0.22, 6).translate(a.x, h - 0.14, a.z), 0x6e4426, r));
    }
    for (let i = 0; i < 12; i++) parts.push(paint(blade(V((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6), dirOf(r() * Math.PI * 2), 0.2 + r() * 0.3, 1 + r() * 0.5, 0.15, 0.03), 0x6f9446, r));
    return parts;
  },
  tuft(r, o) {
    return Array.from({ length: 16 }, () => paint(blade(V((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25), dirOf(r() * Math.PI * 2), 0.1 + r() * 0.22, 0.18 + r() * 0.28, 0.08, 0.018), o.color ?? 0x7da04e, r, 0.25));
  },
  lily(r) {
    const parts = [];
    for (let i = 0; i < 6; i++) {
      const rad = 0.14 + r() * 0.16;
      const x = (r() - 0.5) * 1.2;
      const z = (r() - 0.5) * 1.2;
      parts.push(paint(new THREE.CircleGeometry(rad, 14, r() * 6.28, Math.PI * 1.85).rotateX(-Math.PI / 2).translate(x, 0.012 + i * 0.001, z), 0x4f8f3e, r, 0.18));
    }
    if (r() < 0.8) {
      for (let i = 0; i < 9; i++) parts.push(paint(blade(V(0.1, 0.02, 0.05), dirOf((i / 9) * Math.PI * 2), 0.11, 0.09, 0.02, 0.028), 0xf2b4cc, r, 0.08));
      parts.push(paint(new THREE.SphereGeometry(0.03, 6, 4).translate(0.1, 0.06, 0.05), 0xf2cc4a, r));
    }
    return parts;
  },
  broadleaf(r) {
    const bark = 0x6a5a48;
    const parts = [paint(limb([V(0, -0.3, 0), V(0.1, 1.6, 0.05), V(0, 3.4, -0.1)], 0.2, 0.1, 6), bark, r)];
    for (let i = 0; i < 5; i++) {
      const d = dirOf((i / 5) * Math.PI * 2 + r());
      const out = 0.9 + r() * 0.7;
      const tip = V(d.x * out, 3 + r() * 1.6, d.z * out);
      parts.push(paint(limb([V(0, 1.9 + r() * 0.8, 0), tip], 0.08, 0.03, 4), bark, r));
      parts.push(paint(lump(1.05 + r() * 0.3, 0.75, 1.05 + r() * 0.3, r, 0.3).translate(tip.x, tip.y + 0.3, tip.z), i % 2 ? 0x4a7f35 : 0x5d9440, r, 0.3));
    }
    parts.push(paint(lump(1.2, 0.95, 1.2, r, 0.3).translate(0, 4.7, 0), 0x6aa148, r, 0.3));
    return parts;
  },
  conifer(r) {
    const parts = [paint(limb([V(0, -0.3, 0), V(0, 3, 0), V(0, 7.4, 0)], 0.19, 0.03, 6), 0x66503c, r)];
    for (let i = 0; i < 7; i++) {
      const w = 1.45 - i * 0.18;
      parts.push(paint(new THREE.ConeGeometry(w, 1.5, 9, 1, true).rotateY(r() * 6).translate((r() - 0.5) * 0.1, 2 + i * 0.86, (r() - 0.5) * 0.1), i % 2 ? 0x2f5f38 : 0x386b3e, r, 0.28));
    }
    return parts;
  },
  willow(r) {
    const bark = 0x72634e;
    const parts = [paint(limb([V(0, -0.3, 0), V(0.25, 1.3, 0.1), V(0.1, 2.9, 0)], 0.26, 0.14, 6), bark, r)];
    for (let i = 0; i < 6; i++) {
      const d = dirOf((i / 6) * Math.PI * 2 + r() * 0.6);
      const tip = V(d.x * (1.2 + r() * 0.6), 3.9 + r() * 0.8, d.z * (1.2 + r() * 0.6));
      parts.push(paint(limb([V(0.1, 2.5, 0), V(tip.x * 0.5, 3.6, tip.z * 0.5), tip], 0.09, 0.03, 4), bark, r));
      parts.push(paint(lump(0.85, 0.45, 0.85, r, 0.3).translate(tip.x, tip.y, tip.z), 0x86a24a, r, 0.25));
      // 枝垂れる葉
      for (let k = 0; k < 15; k++) parts.push(paint(blade(V(tip.x + (r() - 0.5) * 1.3, tip.y + 0.1, tip.z + (r() - 0.5) * 1.3), dirOf(Math.atan2(d.z, d.x) + (r() - 0.5) * 1.6), 0.25 + r() * 0.4, 0.15, 2 + r() * 1.3, 0.07), k % 3 ? 0x8fae52 : 0x769644, r, 0.2));
    }
    return parts;
  },
  fern(r) {
    return Array.from({ length: 12 }, (_, i) => paint(blade(V(0, 0, 0), dirOf((i / 12) * Math.PI * 2 + r() * 0.4), 0.45 + r() * 0.25, 0.55 + r() * 0.2, 0.55, 0.075), i % 2 ? 0x4f8a38 : 0x619c45, r, 0.25));
  },
  chimney(r) {
    // 硫化物が積もった、でこぼこの細い塔。先の口の縁は明るい
    const parts = [];
    let y = 0;
    let [x, z] = [0, 0];
    for (let i = 0; i < 9; i++) {
      const w = 0.5 - i * 0.038 + (r() - 0.5) * 0.1;
      parts.push(paint(lump(w, 0.34, w * (0.85 + r() * 0.3), r, 0.35).translate(x, y + 0.15, z), i % 3 === 1 ? 0x7d6a52 : 0x5b5750, r, 0.25));
      if (i > 1 && r() < 0.45) parts.push(paint(lump(0.13, 0.3, 0.13, r, 0.3, 0).translate(x + w * 0.9 * (r() < 0.5 ? -1 : 1), y + 0.35, z), 0x8d7a5c, r, 0.2));
      x += (r() - 0.5) * 0.12;
      z += (r() - 0.5) * 0.12;
      y += 0.35;
    }
    parts.push(paint(new THREE.CylinderGeometry(0.11, 0.17, 0.3, 7, 1, true).translate(x, y + 0.1, z), 0xb09a72, r, 0.2));
    return parts;
  },
  log(r) {
    const col = 0x8c806d;
    const parts = [paint(limb([V(-1.2, 0.12, 0), V(-0.3, 0.18, 0.12), V(0.5, 0.14, -0.05), V(1.3, 0.09, 0.1)], 0.17, 0.08, 7), col, r)];
    for (let i = 0; i < 3; i++) {
      const x = (r() - 0.5) * 1.8;
      parts.push(paint(limb([V(x, 0.15, 0), V(x + 0.2, 0.35 + r() * 0.3, (r() - 0.5) * 0.7)], 0.06, 0.015), col, r));
    }
    return parts;
  },
  nest(r) {
    // 掘って埋め戻した跡：低い砂の盛り上がりと、水ぎわ（-x）へ続く左右の前脚の跡
    const parts = [paint(lump(0.9, 0.1, 0.8, r, 0.2, 2), 0xe6d3a4, r, 0.06), paint(new THREE.TorusGeometry(0.55, 0.07, 4, 18).rotateX(Math.PI / 2).translate(0, 0.06, 0), 0xcdb783, r)];
    for (let i = 0; i < 18; i++) {
      for (const s of [-1, 1]) parts.push(paint(new THREE.CircleGeometry(0.16, 8).scale(0.45, 1, 1).rotateX(-Math.PI / 2).rotateY(s * 0.6).translate(-1 - i * 0.38, 0.012, s * (0.36 + Math.sin(i * 0.5) * 0.05)), 0xc4ad79, r, 0.05));
      parts.push(paint(new THREE.PlaneGeometry(0.3, 0.07).rotateX(-Math.PI / 2).translate(-1 - i * 0.38, 0.01, Math.sin(i * 0.5) * 0.05), 0xd0ba86, r, 0.05));
    }
    return parts;
  },
  seanest(r) {
    const parts = [paint(new THREE.TorusGeometry(0.2, 0.07, 5, 11).rotateX(Math.PI / 2).translate(0, 0.06, 0), 0x8c7750, r, 0.35)];
    // 岩に付いた白いふん
    parts.push(paint(new THREE.CircleGeometry(0.5, 9).scale(1, 0.6 + r() * 0.4, 1).rotateX(-Math.PI / 2).translate(0, 0.008, 0), 0xdfdcd0, r, 0.1));
    return parts;
  },
  stack(r) {
    const parts = [];
    let y = -0.5;
    let x = 0;
    for (let i = 0; i < 6; i++) {
      const w = 2.1 - i * 0.24 + r() * 0.3;
      const h = 1.25 + r() * 0.5;
      x += (r() - 0.5) * 0.5;
      parts.push(paint(lump(w, h, w * (0.8 + r() * 0.3), r, 0.22).translate(x, y + h * 0.7, (r() - 0.5) * 0.4), i % 2 ? 0x6f6962 : 0x7c756b, r, 0.14));
      y += h * 1.25;
    }
    parts.push(paint(lump(0.9, 0.3, 0.8, r, 0.3).translate(x, y + 0.25, 0), 0xd8d5c8, r, 0.1));
    return parts;
  },
};

/** 種類 kind の形を1つ作る。r は乱数、o は指定（color） */
export function buildProp(kind, r, o = {}) {
  const parts = BUILD[kind](r, o);
  const geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return geo;
}
