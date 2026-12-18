import * as THREE from 'three';
import { mulberry32 } from './random.js';
import { fbm, noise3 } from './rockNoise.js';
import { rockMaterial } from './rockMaterial.js';
import { STAGE_COLORS, FLOE_FREE } from './landData.js';

/**
 * 陸・流氷の形（landData.js の land）。底が y=0、中心が x=z=0。すき間なく閉じた1つの形で、面ごとに平らに塗る。
 * 輪（上から見て時計と反対回りの頂点の列）を下から上へ重ねてつなぎ、上と下をふさぐ（stack）。
 * 上から見た輪郭（outline。凸）と上の面の高さは、当たり判定（expedition/landSolid.js）にも使う。
 */
const C = (hex) => new THREE.Color(hex);
const SNOW = C(0xf4f9fc);
const ICE = [C(0xd6eef7), C(0x9fd6ea), C(0x5fb4d3), C(0x3c8fb5)]; // 上ほど白く、水の中ほど青い
const ROCK = [C(0x9a8f80), C(0x85796a), C(0x6b6157)];
const ROCK_LOOK = { scale: 6, bump: 0.005, pit: 0.35, mottle: 0.4, speck: 0.15 };
/** 坂の急さの上限（高さ/奥行）。これより高い陸では、坂の下の端は底まで届かず、水の中で終わる */
const SLOPE = 0.5;

/** 輪を重ねて閉じた形にする。rings[k][i] = [x, y, z, 色] */
function stack(rings) {
  const pos = [];
  const col = [];
  const tri = (...v) => v.forEach(([x, y, z, c]) => (pos.push(x, y, z), col.push(c.r, c.g, c.b)));
  const mid = (ring) => {
    const n = ring.length;
    const s = ring.reduce((a, [x, y, z]) => [a[0] + x / n, a[1] + y / n, a[2] + z / n], [0, 0, 0]);
    return [...s, ring[0][3]];
  };
  const n = rings[0].length;
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [a, b, c, d] = [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]];
    tri(a, b, c);
    tri(a, c, d);
  }
  const lo = rings[0];
  const hi = rings[rings.length - 1];
  const cl = mid(lo);
  const ch = mid(hi);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(cl, lo[j], lo[i]);
    tri(ch, hi[i], hi[j]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** 四角の輪郭を step ごとに区切った点（上から見て反時計回り。+X → -Z → -X → +Z の順に回る） */
function rectOutline(w, d, step) {
  const pts = [];
  const side = (ax, az, bx, bz) => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step));
    for (let i = 0; i < n; i++) pts.push([ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n]);
  };
  const [x, z] = [w / 2, d / 2];
  side(x, z, x, -z);
  side(x, -z, -x, -z);
  side(-x, -z, -x, z);
  side(-x, z, x, z);
  return pts;
}

/** 点の集まりを囲む凸の輪郭（同じ向き） */
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const q of list) {
      while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half(p.reverse())].reverse();
}

/** 輪郭の辺を、長さ step ほどに区切る */
function divide(pts, step) {
  return pts.flatMap(([ax, az], i) => {
    const [bx, bz] = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step));
    return Array.from({ length: n }, (_, k) => [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  });
}

const mix = (a, b, k) => a.clone().lerp(b, Math.min(1, Math.max(0, k)));
/** 氷の色（k：0 雪に近い白 〜 1 深い青） */
const iceAt = (k) => {
  const t = Math.min(0.999, Math.max(0, k)) * 3;
  return mix(ICE[Math.floor(t)], ICE[Math.floor(t) + 1], t % 1);
};

/** 箱形・坂の陸。topAt(z)：上の面の高さ、water：水面の高さ（形の座標。濡れた所の色に使う） */
function bodyOf(def, seed, h, topAt, c, water) {
  const { w, d } = def.size;
  const f = def.finish;
  const step = f === 'stage' ? Math.max(w, d) / 2 : Math.max(0.06, w / 9);
  const out = rectOutline(w, d, step);
  const rough = f === 'rock' ? Math.min(0.05, w * 0.06) : f === 'ice' ? Math.min(0.03, w * 0.035) : 0;
  const paint = C(STAGE_COLORS[c]?.hex ?? STAGE_COLORS[0].hex);
  const colorOf = (x, y, z, top) => {
    const wet = water !== null && y < water ? Math.min(1, (water - y) / 0.5) : 0;
    if (f === 'stage') return mix(top ? paint.clone().lerp(SNOW, 0.08) : paint.clone().multiplyScalar(0.86), C(0x0d2f55), wet * 0.25);
    if (f === 'ice') return top ? mix(SNOW, ICE[0], fbm(x * 5, 3, z * 5, seed) * 0.8) : iceAt(Math.min(1, 0.12 + 0.75 * (1 - y / h) + 0.25 * (noise3(x * 7, y * 5, z * 7, seed) - 0.5)));
    const n = fbm(x * 4, y * 4, z * 4, seed);
    return mix(mix(ROCK[0], ROCK[1], n * 1.6), ROCK[2], (top ? 0 : 0.35) + wet * 0.4);
  };
  // 側面：高さの段ごとに、内側へ少しずつ不ぞろいにへこませる（外へは出さない：隣の陸とぴったり並ぶ）
  const rows = f === 'stage' ? 1 : Math.max(2, Math.min(7, Math.round(h / 0.1)));
  const bevel = f === 'stage' ? 0.006 : Math.min(0.02, h * 0.2);
  const rings = [];
  const ringAt = (k, inset, dy, top) => out.map(([x, z]) => {
    const y = Math.max(0, (topAt(z) - bevel) * k) + dy;
    const dent = rough * (k > 0.98 ? 0.35 : 1) * fbm(x * 6, y * 6, z * 6, seed + 5);
    const sx = 1 - (inset + dent) / (w / 2);
    const sz = 1 - (inset + dent) / (d / 2);
    return [x * sx, y, z * sz, colorOf(x, y, z, top)];
  });
  for (let k = 0; k <= rows; k++) rings.push(ringAt(k / rows, 0, 0, false));
  // 上の面：ふちを落とし、内側の輪へ。岩・氷はごく浅いうねり（足場は平らなまま）
  const wave = f === 'stage' ? 0 : Math.min(0.012, w * 0.015);
  const inner = f === 'stage' ? [1] : [1, 0.78, 0.5, 0.22];
  for (const s of inner) rings.push(out.map(([x0, z0]) => {
    const x = x0 * s * (1 - (bevel * 2) / w);
    const z = z0 * s * (1 - (bevel * 2) / d);
    const y = topAt(z) - (f === 'stage' ? 0 : wave * (0.5 + fbm(x * 5, 7, z * 5, seed)));
    return [x, Math.max(0.004, y), z, colorOf(x, y, z, true)];
  }));
  return { geo: stack(rings), outline: [[w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2], [-w / 2, d / 2]] };
}

/** 流氷：割れ口のまっすぐな多角形の板。水面のすぐ下が棚のように張り出し、底はすぼまる */
function floeOf(def, seed, h) {
  const { w, d } = def.size;
  const r = mulberry32(seed);
  const n = 7 + Math.floor(r() * 3);
  const corners = hull(Array.from({ length: n }, (_, i) => {
    const a = ((i + (r() - 0.5) * 0.7) / n) * Math.PI * 2;
    const k = 0.86 + r() * 0.14;
    return [(Math.cos(a) * w * k) / 2, (Math.sin(a) * d * k) / 2];
  }));
  const out = divide(corners, w / 7);
  const water = h * (1 - FLOE_FREE);
  const ring = (y, s, color, jag = 0) => out.map(([x, z]) => {
    const j = s * (1 - jag * fbm(x * 9, y * 9, z * 9, seed));
    return [x * j, y, z * j, color(x, z)];
  });
  const ice = (k) => (x, z) => iceAt(Math.min(1, Math.max(0, k + 0.25 * (noise3(x * 8, k * 5, z * 8, seed) - 0.5))));
  const snow = (x, z) => mix(SNOW, ICE[0], fbm(x * 6, 1, z * 6, seed) * 0.7);
  const bump = Math.min(0.015, h * 0.08);
  const top = (s) => ring(0, s, snow).map(([x, , z, c]) => [x, h - bump * (0.4 + fbm(x * 5, 2, z * 5, seed)), z, c]);
  return {
    geo: stack([ring(0, 0.6, ice(0.95), 0.1), ring(water * 0.45, 0.88, ice(0.75), 0.06), ring(water * 0.9, 1, ice(0.45)), ring(water, 0.955, ice(0.2), 0.02), ring(h * 0.93, 0.945, ice(0.05), 0.03), top(0.9), top(0.6), top(0.3)]),
    outline: corners.map(([x, z]) => [x * 0.95, z * 0.95]),
  };
}

/** 氷のかたまり：割れた氷の板が、傾いて積み重なった形 */
function chunkOf(def, seed) {
  const { w, h, d } = def.size;
  const r = mulberry32(seed);
  const pos = [];
  const col = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  for (let k = 0; k < 6; k++) {
    const s = k === 0 ? 1 : 0.45 + r() * 0.35;
    const n = 5 + Math.floor(r() * 2);
    const base = hull(Array.from({ length: n }, (_, i) => {
      const a = ((i + r() * 0.5) / n) * Math.PI * 2;
      return [Math.cos(a) * w * 0.26 * s, Math.sin(a) * d * 0.26 * s];
    }));
    const t = h * (0.5 + 0.35 * r()) * s;
    const shade = (y) => (x, z) => mix(iceAt(0.1 + 0.55 * (1 - y) + 0.2 * noise3(x * 9, y * 4 + k, z * 9, seed)), SNOW, y > 0.9 ? 0.75 : 0);
    const ring = (y, f) => base.map(([x, z]) => [x * f, y * t - t / 2, z * f, shade(y)(x, z)]);
    const g = stack([ring(0, 0.9), ring(0.35, 1), ring(1, 0.78)]);
    q.setFromEuler(new THREE.Euler((r() - 0.5) * (k ? 1.1 : 0.3), r() * 6.28, (r() - 0.5) * (k ? 1.1 : 0.3)));
    const a = (k / 5) * Math.PI * 2 + r();
    const R = k ? 0.22 + 0.06 * r() : 0;
    m.compose(new THREE.Vector3(Math.cos(a) * w * R, t * 0.42 + (k ? 0 : h * 0.1), Math.sin(a) * d * R), q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    pos.push(...g.attributes.position.array);
    col.push(...g.attributes.color.array);
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? Math.max(0, v) : v)), 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return { geo, outline: null };
}

export function landMaterial(finish) {
  if (finish === 'rock') return rockMaterial(ROCK_LOOK);
  if (finish === 'ice') return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: 0x1d4a5e, emissiveIntensity: 0.35 }); // 中まで光が回った明るさ
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
}

/**
 * 陸・流氷の見た目。h：高さ（block・ramp）、c：ステージの色の番号、water：水面の高さ（底からの m。水の無い所では null）
 */
export function buildLand(g, def, { seed = 1, h = def.size.h, c = 0, water = null } = {}) {
  const drop = Math.min(h - 0.01, def.size.d * SLOPE);
  const topAt = def.land === 'ramp' ? (z) => h - drop * Math.min(1, Math.max(0, z / def.size.d + 0.5)) : () => h;
  const { geo, outline } = def.land === 'floe' ? floeOf(def, seed, h) : def.land === 'chunk' ? chunkOf(def, seed) : bodyOf(def, seed, h, topAt, c, water);
  const mesh = new THREE.Mesh(geo, landMaterial(def.finish));
  // 重ねて置くと上の面が同じ高さになる。仕上げ・色ごとに奥行きを少しずらし、ちらつかせない（平らなステージを手前に。うねる氷・岩がまだらに出ないように）
  const rank = { stage: c, ice: STAGE_COLORS.length, rock: STAGE_COLORS.length + 1 }[def.finish];
  Object.assign(mesh.material, { polygonOffset: true, polygonOffsetFactor: rank * 0.25, polygonOffsetUnits: rank * 4 });
  mesh.name = 'land';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (def.land !== 'chunk') {
    mesh.userData.solid = true; // すき間なく閉じた形（tankClip.js：切り口をふたでふさげる）
    mesh.userData.landShape = { outline, h, drop: def.land === 'ramp' ? drop : 0, d: def.size.d }; // 当たり判定（expedition/landSolid.js）
  }
  g.add(mesh);
}
