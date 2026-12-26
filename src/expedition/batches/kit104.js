import * as THREE from 'three';
import { mix } from '../creatureKit.js';
import { V } from '../creatureSpineKit.js';

/** 第104弾（鳥）の共通の部品。寸法の表から組み立てる本体は creatureBirdBuild.js（buildBird）、ペンギンは penguinKit104.js */
export const snow = (h) => mix(0xf7f8f8, 0xd2d8dc, h * 0.35);
/** カモの平たいくちばし（長さ方向の割合・上・下・半幅。k は付け根の高さ） */
export const duck = (k, w) => [[0, 0.62 * k, 0.45 * k, 0.85 * w], [0.45, 0.33 * k, 0.32 * k, 0.86 * w], [0.8, 0.22 * k, 0.24 * k, w], [0.94, 0.18 * k, 0.2 * k, 0.78 * w], [1, 0.08 * k, 0.1 * k, 0.42 * w]];
export const spear = (t, b, w) => [[0, t, b, w], [0.35, t * 0.68, b * 0.7, w * 0.66], [0.75, t * 0.34, b * 0.34, w * 0.34], [1, 0.08, 0.08, 0.08]];

/** buildBird の、たたんだ翼の表の面 [u, 上の縁, 下の縁, 浮き]（creatureBirdBuild.js の wings と同じ値） */
const WING = [[0.13, 7, 97, 0.085], [0.3, 7, 108, 0.095], [0.5, 8, 116, 0.1], [0.68, 12, 119, 0.1], [0.85, 22, 118, 0.085], [0.96, 40, 111, 0.055], [1.03, 62, 96, 0.012]];
/**
 * たたんだ翼の上に斑や線を置くための面 S(u, k, side)。k は角度の代わりで、0 が上の縁 → 100 が下の縁。
 * creatureZone.js の line・oval にそのまま渡せる。lift は翼の面からの浮き（翼は粗い升目なので、1.5mm ほど浮かせないと沈む）
 */
export function wingFace({ on, sOf, K }, spec, lift = 0.0026) {
  const { low = 0, high = 0 } = spec.wing;
  return (u, k, side = 1) => {
    const x = Math.min(1.029, Math.max(0.131, u));
    let i = 0;
    while (i < WING.length - 2 && x > WING[i + 1][0]) i++;
    const f = (x - WING[i][0]) / (WING[i + 1][0] - WING[i][0]);
    const [a, b, l] = [1, 2, 3].map((m) => WING[i][m] + (WING[i + 1][m] - WING[i][m]) * f);
    const r = Math.min(100, Math.max(0, k)) / 100;
    const up = l * spec.body[0] * K * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(0.92, Math.max(0.12, r))));
    return on(sOf(x), a + high + (b + low - a - high) * r, side, up + lift).p;
  };
}

/** 三角形の重心 c とその色から、塗り直す色を返す（返さなければそのまま）。脚と指の色を分けるときに使う */
export function repaint(parts, fn) {
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  const hex = new THREE.Color();
  for (const g of parts) {
    const { position: p, color: q } = g.attributes;
    for (let i = 0; i < p.count; i += 3) {
      c.set(0, 0, 0);
      let top = -1;
      for (let k = 0; k < 3; k++) c.add(v.fromBufferAttribute(p, i + k)), (top = Math.max(top, v.y));
      const to = fn(c.divideScalar(3), top);
      if (to === undefined) continue;
      hex.set(to);
      for (let k = 0; k < 3; k++) q.setXYZ(i + k, hex.r, hex.g, hex.b);
    }
  }
}

/** 脚の部品だけ（LIMB の印 7・8） */
export const legsOf = (parts) => parts.filter((g) => g.attributes.aFin?.getX(0) >= 7);

/** ずらした格子に n 個置く。fn(u, 角度, 番号) */
export function lattice(cols, rows, [u0, u1], [d0, d1], fn) {
  return Array.from({ length: cols * rows }, (_, i) => {
    const [c, r] = [i % cols, Math.floor(i / cols)];
    return fn(u0 + ((u1 - u0) * (c + 0.25 + 0.5 * (r % 2))) / cols, d0 + ((d1 - d0) * (r + 0.5)) / rows, i);
  }).flat();
}

/** 頭の面の点 p から、世界の向き [後ろ, 上, 外] × 長さで羽の点列を作る（冠羽。頭と一緒に動く） */
export const trail = (p, side, K, steps) => steps.map(([x, y, z]) => p.clone().add(V(x * K, y * K, side * z * K)));

/**
 * 1本の辺を3枚以上の面が分け合う部品（creatureBirdKit.js の webLeg の指と水かき）を、同じ向きの辺が重ならない組に分ける。
 * 1つの部品のままだと、検査が「となりと表裏が食い違う」と数えるため（形も色も変わらない）
 */
export function untangle(parts) {
  return parts.flatMap((g) => {
    if (!(g.attributes.aFin?.getX(0) >= 7)) return [g];
    const p = g.attributes.position.array;
    const at = (i) => [0, 1, 2].map((k) => Math.round(p[i * 3 + k] * 1e5)).join();
    const bins = [];
    for (let t = 0; t < p.length / 9; t++) {
      const [a, b, c] = [at(t * 3), at(t * 3 + 1), at(t * 3 + 2)];
      const edges = [`${a}>${b}`, `${b}>${c}`, `${c}>${a}`];
      let bin = bins.find((x) => edges.every((e) => !x.used.has(e)));
      if (!bin) bins.push((bin = { used: new Set(), tris: [] }));
      edges.forEach((e) => bin.used.add(e));
      bin.tris.push(t);
    }
    if (bins.length === 1) return [g];
    return bins.map(({ tris }) => {
      const out = new THREE.BufferGeometry();
      for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, new THREE.Float32BufferAttribute(tris.flatMap((t) => Array.from(a.array.slice(t * 3 * a.itemSize, (t + 1) * 3 * a.itemSize))), a.itemSize));
      Object.assign(out.userData, g.userData);
      return out;
    });
  });
}

/** 首を下ろした姿勢（aPoseA）で、後頭の長い飾り羽が首を突き抜けないよう、付け根を軸に首に沿う向きへ起こす。飾り羽の userData.lay＝起こす角度（度） */
export function layPlumes(parts) {
  for (const g of parts) {
    if (!g.userData.lay) continue;
    const [p, a] = [g.attributes.position.array, g.attributes.aPoseA.array];
    let root = 0;
    for (let i = 3; i < p.length; i += 3) if (p[i] > p[root]) root = i; // 付け根はいちばん前の点
    const [ox, oy] = [p[root] + a[root], p[root + 1] + a[root + 1]];
    const t = -(g.userData.lay * Math.PI) / 180;
    for (let i = 0; i < p.length; i += 3) {
      const [x, y] = [p[i] + a[i] - ox, p[i + 1] + a[i + 1] - oy];
      a[i] = ox + x * Math.cos(t) - y * Math.sin(t) - p[i];
      a[i + 1] = oy + x * Math.sin(t) + y * Math.cos(t) - p[i + 1];
    }
  }
  return parts;
}
/** 飾り羽に、起こす角度を付ける */
export const lay = (g, deg) => { g.userData.lay = deg; return g; };
