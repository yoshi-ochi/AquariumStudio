import * as THREE from 'three';
import { fbm, noise3, rand } from '../../../src/decor/wood/noise.js';
import { spaceColonySkeleton } from './spaceColony.js';
import { barkTextures } from '../../../src/decor/wood/barkTexture.js';
import { fitToSize } from '../deform.js';

/**
 * 水槽用の流木らしい質感の形（開発用の試作）。
 * 骨組みは Space colonization。そこへ
 *   ・断面：楕円＋ねじれながら走る深い溝（風化で柔らかい部分が削れた跡）
 *   ・中心線のうねり、節のこぶ、枝の付け根のふくらみ
 *   ・先端：折れてささくれた切り口（明るい木口）か、削れて細った先
 *   ・木目の画像（繊維・ひび・虫食い。その場で描く）を枝に沿って貼る
 * 色は頂点色：溝の奥は暗く、出っ張りは擦れて明るく、底砂の近くは湿って暗い。
 */

const TILE = 0.11; // 木目の画像1枚が覆う枝まわりの長さ（幅1の箱の単位）
const PAL = { dark: new THREE.Color(0x2e2016), mid: new THREE.Color(0x5e412b), light: new THREE.Color(0xb39272), end: new THREE.Color(0xb88e62) };

const smooth01 = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

/** 中心線を一定の間隔で取り直し、うねりを足す */
function resample(pts, seed) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => q.p), false, 'centripetal');
  const L = curve.getLength();
  const rAvg = pts.reduce((s, q) => s + q.r, 0) / pts.length;
  const n = Math.max(3, Math.ceil(L / THREE.MathUtils.clamp(rAvg * 0.55, 0.006, 0.025)));
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPointAt(t);
    const f = t * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f));
    const r = THREE.MathUtils.lerp(pts[k].r, pts[k + 1].r, f - k);
    // うねり：付け根（i=0）は親の中なので動かさない
    const w = smooth01(0, 0.15, t) * r * 0.7, q = 7;
    p.x += w * noise3(p.x * q, p.y * q, p.z * q, seed + 1);
    p.y += w * noise3(p.x * q, p.y * q, p.z * q, seed + 2);
    p.z += w * noise3(p.x * q, p.y * q, p.z * q, seed + 3);
    out.push({ p, r, s: t * L });
  }
  return out;
}

/** 1本の枝を作って配列へ足す */
function addBranch(ch, r, seed, buf) {
  const ring = resample(ch.pts, seed);
  const n = ring.length, L = ring[n - 1].s, r0 = ring[0].r;
  const seg = THREE.MathUtils.clamp(Math.round(7 + r0 * 150), 7, 20);
  // 枝ごとの癖
  const ell = 0.08 + r() * 0.2, psi = r() * Math.PI;
  const nf = 3 + Math.floor(r() * 4), depth = 0.12 + r() * 0.16, phi = r() * 6.28;
  const tw = (r() - 0.5) * 14; // 1単位の長さあたりのねじれ（ラジアン）
  const kh = THREE.MathUtils.clamp(r0 / 0.06, 0.4, 1); // 細い枝のこぶは小さく
  const knots = Array.from({ length: Math.floor(r() * 2.5) }, () => ({ s: (0.2 + r() * 0.7) * L, a: r() * 6.28, h: (0.2 + r() * 0.3) * kh }));
  const broken = ch.capStart ? false : r() < 0.65; // 折れた先（それ以外は削れて細る）
  const rep = Math.max(1, Math.round((2 * Math.PI * r0) / TILE));
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), tmp = new THREE.Vector3();
  const base = buf.pos.length / 3;

  T.subVectors(ring[1].p, ring[0].p).normalize();
  N.set(0, 1, 0);
  if (Math.abs(T.dot(N)) > 0.9) N.set(1, 0, 0);
  N.sub(tmp.copy(T).multiplyScalar(T.dot(N))).normalize();
  const frames = [];
  for (let i = 0; i < n; i++) {
    const a = ring[Math.max(0, i - 1)].p, b = ring[Math.min(n - 1, i + 1)].p;
    T.subVectors(b, a).normalize();
    N.sub(tmp.copy(T).multiplyScalar(T.dot(N))).normalize();
    B.crossVectors(T, N);
    frames.push({ T: T.clone(), N: N.clone(), B: B.clone() });
    const { p, s } = ring[i];
    let rad = ring[i].r;
    // 付け根：親の中では細く、出たところでふくらむ（継ぎ目をなじませる）
    if (!ch.capStart) rad *= s < 1.2 * r0 ? THREE.MathUtils.lerp(0.7, 1.35, smooth01(0, 1.2 * r0, s)) : 1 + 0.35 * Math.exp(-(s - 1.2 * r0) / (2 * r0));
    else if (ring[0].p.y < 0.05) rad *= 1 + 0.3 * Math.exp(-s / (1.5 * r0)); // 床に付く根元だけ張らせる
    // 先：削れて細る
    const toEnd = L - s;
    if (!broken) rad *= THREE.MathUtils.lerp(0.45, 1, smooth01(0, 4 * r0, toEnd));
    else rad *= THREE.MathUtils.lerp(0.85, 1, smooth01(0, r0, toEnd));
    const dVar = 0.6 + 0.8 * (noise3(s * 9, 0, 0, seed + 5) * 0.5 + 0.5);
    for (let k = 0; k <= seg; k++) {
      const th = (k / seg) * Math.PI * 2, thw = th + tw * s;
      const groove = Math.pow(0.5 + 0.5 * Math.cos(nf * thw + phi + 1.4 * noise3(s * 6, 0, 0, seed + 7)), 5) * depth * dVar;
      let f = 1 + ell * Math.cos(2 * (th - psi)) - groove + 0.07 * noise3(Math.cos(th) * 2, Math.sin(th) * 2, s * 18, seed + 9);
      for (const kn of knots) {
        const da = Math.atan2(Math.sin(th - kn.a), Math.cos(th - kn.a));
        f += kn.h * Math.exp(-((s - kn.s) ** 2) / (2 * (r0 * 0.9) ** 2) - (da * da) / 0.35);
      }
      const c = Math.cos(th) * rad * f, sn = Math.sin(th) * rad * f;
      let x = p.x + N.x * c + B.x * sn, y = p.y + N.y * c + B.y * sn, z = p.z + N.z * c + B.z * sn;
      // 折れ口のささくれ：最後の輪を軸の向きにぎざぎざにずらす
      if (broken && i === n - 1) {
        const jag = (0.25 + 0.75 * Math.abs(noise3(Math.cos(th) * 3, Math.sin(th) * 3, 0, seed + 13))) * rad * 1.1;
        x += T.x * jag; y += T.y * jag; z += T.z * jag;
      }
      buf.pos.push(x, y, z);
      buf.uv.push((thw / (Math.PI * 2)) * rep, s / (TILE * 2));
      buf.groove.push(groove / (depth || 1), 0);
    }
  }
  const cols = seg + 1;
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const a = base + i * cols + k, b = a + 1, c = a + cols, d = b + cols;
      buf.idx.push(a, b, c, b, d, c);
    }
  }
  buf.seams.push({ base, n, cols });

  // 切り口：木口は明るく、ふちから少しへこんで中心がささくれる
  const cap = (i, outward) => {
    const { T: Tf } = frames[i], dir = outward ? 1 : -1, p = ring[i].p, rad = ring[i].r;
    const ci = buf.pos.length / 3;
    const cx = p.clone().addScaledVector(Tf, dir * (broken && outward ? (r() - 0.3) * rad * 0.9 : -0.1 * rad));
    buf.pos.push(cx.x, cx.y, cx.z);
    buf.uv.push(0.5, 0.5);
    buf.groove.push(0, 1);
    for (let k = 0; k < seg; k++) {
      const v = base + i * cols + k;
      buf.pos.push(buf.pos[v * 3], buf.pos[v * 3 + 1], buf.pos[v * 3 + 2]);
      const th = (k / seg) * Math.PI * 2;
      buf.uv.push(0.5 + Math.cos(th) * 0.4, 0.5 + Math.sin(th) * 0.4);
      buf.groove.push(0, 1);
    }
    for (let k = 0; k < seg; k++) {
      const a = ci + 1 + k, b = ci + 1 + ((k + 1) % seg);
      outward ? buf.idx.push(ci, a, b) : buf.idx.push(ci, b, a);
    }
  };
  cap(n - 1, true);
  if (ch.capStart && ring[0].p.y < 0.05) cap(0, false); // 株の中から出る根の付け根はふさがない（見えると円盤が浮く）
}

/** 頂点色：溝・出っ張り・まだら・上向き・底砂の近く・木口 */
function paint(geo, seed) {
  const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), gr = geo.getAttribute('groove');
  const col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const blotch = fbm(x * 6, y * 6, z * 6, seed + 3, 3);
    let f = 0.5 + 0.38 * blotch + 0.14 * nor.getY(i) - 0.5 * gr.getX(i);
    f -= Math.max(0, 0.06 - y) * 5;
    f = THREE.MathUtils.clamp(f, 0, 1);
    if (f > 0.5) c.lerpColors(PAL.mid, PAL.light, (f - 0.5) * 2);
    else c.lerpColors(PAL.dark, PAL.mid, f * 2);
    if (gr.getY(i) > 0.5) c.lerp(PAL.end, 0.65 + 0.2 * blotch);
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/** 形（branch / root / arch / log / twist）と seed から流木の網を作る。def.size に収める */
export function realWoodMesh(def, seed = 1) {
  const r = rand(seed * 104729 + 17);
  const buf = { pos: [], uv: [], groove: [], idx: [], seams: [] };
  const chains = spaceColonySkeleton(def.wood, seed, { smoothIter: 2 });
  chains.forEach((ch, i) => addBranch(ch, r, seed * 31 + i * 7, buf));
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  geo.setAttribute('groove', new THREE.Float32BufferAttribute(buf.groove, 2));
  geo.setIndex(buf.idx);
  fitToSize(geo, def.size);
  geo.computeVertexNormals();
  // 画像の継ぎ目（輪の最初と最後の頂点）の法線をそろえる
  const nor = geo.getAttribute('normal'), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const { base, n, cols } of buf.seams) {
    for (let i = 0; i < n; i++) {
      const p = base + i * cols, q = p + cols - 1;
      a.fromBufferAttribute(nor, p).add(b.fromBufferAttribute(nor, q)).normalize();
      nor.setXYZ(p, a.x, a.y, a.z);
      nor.setXYZ(q, a.x, a.y, a.z);
    }
  }
  paint(geo, seed);
  const { map, normalMap } = barkTextures();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map, normalMap, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.9 });
  return new THREE.Mesh(geo, mat);
}
