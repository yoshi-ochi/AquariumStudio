import * as THREE from 'three';
import { fbm, noise3, rand } from './noise.js';
import { barkTextures } from './barkTexture.js';
import { WOOD_SPECIES } from './woodSpecies.js';

/**
 * 流木の種類（woodSpecies.js）の骨組みに肉付けして、三角形の数を目標（既定 3000）に合わせた網を作る。
 * 断面：楕円＋ねじれながら走る溝＋こぶ / 付け根のふくらみ / 先：折れ口・削れ・とがり
 * 木目は画像（その場で描く）を枝に沿って貼る。色は頂点色（溝の奥は暗く、出っ張りは明るく）。
 * 本体の大型流木（decorBuilders.js の buildBigwood）と、開発用の流木ラボ（tools/driftwood-lab/species.html）が使う。
 */

const smooth01 = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

function resample(pts, res, seed) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => q.p), false, 'centripetal');
  const L = curve.getLength();
  const rAvg = pts.reduce((s, q) => s + q.r, 0) / pts.length;
  const n = Math.max(2, Math.ceil(L / THREE.MathUtils.clamp((rAvg * 1.1) / res, 0.004, 0.08)));
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPointAt(t);
    const f = t * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f));
    const r = THREE.MathUtils.lerp(pts[k].r, pts[k + 1].r, f - k);
    const w = smooth01(0, 0.15, t) * r * 0.35, q = 9;
    p.x += w * noise3(p.x * q, p.y * q, p.z * q, seed + 1);
    p.y += w * noise3(p.x * q, p.y * q, p.z * q, seed + 2);
    p.z += w * noise3(p.x * q, p.y * q, p.z * q, seed + 3);
    out.push({ p, r, s: t * L });
  }
  return out;
}

function addBranch(ch, S, res, seed, buf) {
  const r = rand(seed * 7 + 1);
  const pick = ([a, b]) => a + r() * (b - a);
  const ring = resample(ch.pts, res, seed);
  const n = ring.length, L = ring[n - 1].s, r0 = Math.max(...ring.map((q) => q.r));
  const segMin = r0 >= 0.04 ? 10 : r0 >= 0.02 ? 7 : 5; // 太い幹が角柱に見えないよう、太さに応じた下限
  const seg = THREE.MathUtils.clamp(Math.round((4 + r0 * 110) * res), segMin, 18);
  const ellR = pick(S.ell), psiR = r() * Math.PI, nf = Math.round(pick(S.nf)), depth = pick(S.depth), phi = r() * 6.28;
  const slab = ch.ell != null, ell = ch.ell ?? ellR; // 枝に ell の指定があれば板状（本当の楕円）にする
  let psi = psiR;
  const tw = (r() - 0.5) * 2 * S.twist;
  const kh = THREE.MathUtils.clamp(r0 / 0.05, 0.4, 1);
  const knots = Array.from({ length: Math.floor(r() * (S.knots + 0.6)) }, () => ({ s: (0.15 + r() * 0.75) * L, a: r() * 6.28, h: (0.5 + r() * 0.5) * S.knotH * kh }));
  const tip = ch.tip ?? 'broken';
  const rep = Math.max(1, Math.round((2 * Math.PI * r0) / S.tile));
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), tmp = new THREE.Vector3();
  const base = buf.pos.length / 3, frames = [];
  T.subVectors(ring[1].p, ring[0].p).normalize();
  const baseFlare = ch.capStart && ring[0].p.y < 0.06 + ring[0].r * 0.55 && T.y > 0.5; // 床から立ち上がる根元だけ裾を広げる（寝た幹は除く）
  N.set(0, 1, 0);
  if (Math.abs(T.dot(N)) > 0.9) N.set(1, 0, 0);
  N.sub(tmp.copy(T).multiplyScalar(T.dot(N))).normalize();
  if (ch.wide) psi = Math.atan2(ch.wide.dot(B.crossVectors(T, N)), ch.wide.dot(N)); // 板の広い向きを指定の向きに合わせる
  const ea = 1 + ell, eb = 1 - ell;
  for (let i = 0; i < n; i++) {
    T.subVectors(ring[Math.min(n - 1, i + 1)].p, ring[Math.max(0, i - 1)].p).normalize();
    N.sub(tmp.copy(T).multiplyScalar(T.dot(N))).normalize();
    B.crossVectors(T, N);
    frames.push(T.clone());
    const { p, s } = ring[i];
    let rad = ring[i].r;
    if (ch.swell === false) rad *= THREE.MathUtils.lerp(0.7, 1, smooth01(0, 1.2 * r0, s)); // 相手の中から出るだけで、ふくらませない
    else if (!ch.capStart) rad *= s < 1.2 * r0 ? THREE.MathUtils.lerp(0.7, 1.3, smooth01(0, 1.2 * r0, s)) : 1 + 0.3 * Math.exp(-(s - 1.2 * r0) / (2 * r0));
    else if (baseFlare) rad *= 1 + 0.25 * Math.exp(-s / (1.5 * r0)); // 輪ごとの高さで判定すると最初の輪だけ広がってつばになる
    const toEnd = L - s;
    if (tip === 'taper') rad *= THREE.MathUtils.lerp(0.5, 1, smooth01(0, 3 * r0, toEnd));
    else if (tip === 'sharp') rad *= i === n - 1 ? 0.01 : THREE.MathUtils.lerp(0.15, 1, smooth01(0, 6 * r0, toEnd)); // 最後の輪は1点に集める
    const dVar = 0.6 + 0.8 * (noise3(s * 9, 0, 0, seed + 5) * 0.5 + 0.5);
    for (let k = 0; k <= seg; k++) {
      const th = (k / seg) * Math.PI * 2, thw = th + tw * s;
      const g = Math.pow(0.5 + 0.5 * Math.cos(nf * thw + phi + 1.4 * noise3(s * 6, 0, 0, seed + 7)), 4) * dVar;
      const shape = slab ? (ea * eb) / Math.hypot(eb * Math.cos(th - psi), ea * Math.sin(th - psi)) : 1 + ell * Math.cos(2 * (th - psi));
      let f = shape - g * depth * (slab ? Math.min(1, shape) : 1) + S.bump * noise3(Math.cos(th) * 2, Math.sin(th) * 2, s * 18, seed + 9);
      for (const kn of knots) {
        const da = Math.atan2(Math.sin(th - kn.a), Math.cos(th - kn.a));
        f += kn.h * Math.exp(-((s - kn.s) ** 2) / (2 * (r0 * 0.9) ** 2) - (da * da) / 0.35);
      }
      const c = Math.cos(th) * rad * f, sn = Math.sin(th) * rad * f;
      let x = p.x + N.x * c + B.x * sn, y = p.y + N.y * c + B.y * sn, z = p.z + N.z * c + B.z * sn;
      if (tip === 'broken' && i === n - 1) {
        const jag = (0.2 + 0.8 * Math.abs(noise3(Math.cos(th) * 3, Math.sin(th) * 3, 0, seed + 13))) * rad;
        x += T.x * jag; y += T.y * jag; z += T.z * jag;
      }
      if (baseFlare && i === 0) y = 0; // 立った幹の根元は中心が床から r*0.55 上にあり、底が浮いて板のように見えるので床まで下ろす
      buf.pos.push(x, y, z);
      buf.uv.push((thw / (Math.PI * 2)) * rep, s / (S.tile * 2));
      buf.groove.push(g, 0);
    }
  }
  const cols = seg + 1;
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const a = base + i * cols + k, b = a + 1;
      buf.idx.push(a, b, a + cols, b, b + cols, a + cols);
    }
  }
  buf.seams.push({ base, n, cols });
  const cap = (i, outward) => {
    const dir = outward ? 1 : -1, p = ring[i].p, rad = ring[i].r, ci = buf.pos.length / 3;
    const out = tip === 'broken' && outward ? (r() - 0.3) * rad * 0.9 : -0.1 * rad;
    const cx = p.clone().addScaledVector(frames[i], dir * out);
    buf.pos.push(cx.x, cx.y, cx.z);
    buf.uv.push(0.5, 0.5);
    buf.groove.push(0, 1);
    for (let k = 0; k < seg; k++) {
      const v = base + i * cols + k;
      buf.pos.push(buf.pos[v * 3], buf.pos[v * 3 + 1], buf.pos[v * 3 + 2]);
      buf.uv.push(0.5 + Math.cos((k / seg) * 6.28) * 0.4, 0.5 + Math.sin((k / seg) * 6.28) * 0.4);
      buf.groove.push(0, 1);
    }
    for (let k = 0; k < seg; k++) {
      const a = ci + 1 + k, b = ci + 1 + ((k + 1) % seg);
      outward ? buf.idx.push(ci, a, b) : buf.idx.push(ci, b, a);
    }
  };
  if (tip !== 'sharp' && tip !== 'join') cap(n - 1, true); // とがった先は細いので、join は相手に埋まるので、ふさがない（裏は見えない）
  if (ch.capStart) cap(0, false); // 床から浮いた根元も切り口でふさぐ（開いた穴が見えないように）
}

function paint(geo, S, seed) {
  const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), gr = geo.getAttribute('groove');
  const col = new Float32Array(pos.count * 3), c = new THREE.Color();
  const P = Object.fromEntries(Object.entries(S.pal).map(([k, v]) => [k, new THREE.Color(v)]));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const blotch = fbm(x * 6, y * 6, z * 6, seed + 3, 3);
    let f = 0.52 + 0.34 * blotch + 0.14 * nor.getY(i) - S.groove * (gr.getX(i) - 0.3);
    if (S.twoTone) f = smooth01(0.38, 0.72, f) * 0.92 + 0.04; // モパニ：明るい面と暗いくぼみの境をはっきり
    f -= Math.max(0, 0.05 - y) * 5;
    f = THREE.MathUtils.clamp(f, 0, 1);
    if (f > 0.5) c.lerpColors(P.mid, P.light, (f - 0.5) * 2);
    else c.lerpColors(P.dark, P.mid, f * 2);
    if (gr.getY(i) > 0.5) c.lerp(P.end, 0.6 + 0.2 * blotch);
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

function meshOnce(chains, S, res, seedBase) {
  const buf = { pos: [], uv: [], groove: [], idx: [], seams: [] };
  chains.forEach((ch, i) => addBranch(ch, S, res, seedBase + i * 13, buf));
  return buf;
}

/**
 * 骨組みの奥行き（z）が置き場所の奥行き/幅の比より広いと、fitToSize で全体が小さく縮んでしまう。
 * そのときは骨組みの中心線だけを z 方向に寄せる（枝の太さは変えない）
 */
function fitDepth(chains, ratio) {
  const all = chains.flatMap((c) => c.pts.map((q) => q.p));
  const xs = all.map((p) => p.x), zs = all.map((p) => p.z);
  const w = Math.max(...xs) - Math.min(...xs), zMin = Math.min(...zs), d = Math.max(...zs) - zMin;
  if (!(d > w * ratio)) return;
  const k = (w * ratio) / d, zc = zMin + d / 2;
  for (const p of all) p.z = zc + (p.z - zc) * k;
}

/** size の箱に収める（底を y=0・中心を原点に）。縦横比のゆがみは 1.15 倍まで。動かした量 { t, k } を返す */
function fit(geo, { w, h, d }, maxStretch = 1.15) {
  geo.computeBoundingBox();
  const b = geo.boundingBox, s = b.getSize(new THREE.Vector3());
  const r = [w / s.x, h / s.y, d / s.z], u = Math.min(...r);
  const k = new THREE.Vector3(...r.map((x) => Math.min(x, u * maxStretch)));
  const t = new THREE.Vector3(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  geo.translate(t.x, t.y, t.z).scale(k.x, k.y, k.z);
  return { t, k };
}

/**
 * 当たり判定用：枝の中心線に沿った球の列 [x, y, z, r, …]（solidShape.js の tubeBalls が読む）。
 * 生き物ごとに毎フレーム全部の球を調べるので数を抑える：太さの 1.4 倍おき、半径 6mm より細い小枝には付けない
 */
function ballsOf(chains, { t, k }) {
  const out = [], kr = Math.cbrt(k.x * k.y * k.z), p = new THREE.Vector3();
  for (const { pts } of chains) {
    let last = null;
    for (const q of pts) {
      if (q.r * kr < 0.006 || (last && last.distanceTo(q.p) < q.r * 1.4)) continue;
      last = q.p;
      p.copy(q.p).add(t).multiply(k);
      out.push(p.x, Math.max(p.y, 0), p.z, q.r * kr);
    }
  }
  return new Float32Array(out);
}

/** 材質は種類ごとに1つを使い回す。水槽に入れると tankClip.js が水槽ごとに1つ複製する（tankShared） */
const MATS = new Map();
function woodMaterial(id, S) {
  if (!MATS.has(id)) {
    const { map, normalMap } = barkTextures(S.tex);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, normalMap, normalScale: new THREE.Vector2(1.3, 1.3), roughness: S.rough });
    m.userData.shared = m.userData.tankShared = true;
    MATS.set(id, m);
  }
  return MATS.get(id);
}

/** 種類 id・大きさ（def.size）・seed から流木を作る。三角形は target の ±8% に合わせる。userData.balls に当たり判定の球 */
export function woodSpeciesMesh(id, size, seed = 1, { target = 3000 } = {}) {
  const sp = WOOD_SPECIES[id], S = sp.surface;
  const chains = [];
  chains.seedBase = seed * 1000;
  sp.skeleton(rand(seed * 104729 + 17), chains);
  fitDepth(chains, size.d / size.w);
  let res = 1, buf;
  for (let it = 0; it < 6; it++) {
    buf = meshOnce(chains, S, res, seed * 31);
    const tris = buf.idx.length / 3;
    if (Math.abs(tris / target - 1) < 0.08) break;
    res *= Math.pow(target / tris, 0.6);
  }
  for (let i = 1; i < buf.pos.length; i += 3) buf.pos[i] = Math.max(buf.pos[i], 0); // 床（y=0）より下は埋まっている扱い。床を基準に置けるようにする
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  geo.setAttribute('groove', new THREE.Float32BufferAttribute(buf.groove, 2));
  geo.setIndex(buf.idx);
  const moved = fit(geo, size);
  geo.computeVertexNormals();
  const nor = geo.getAttribute('normal'), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const { base, n, cols } of buf.seams) {
    for (let i = 0; i < n; i++) {
      const p = base + i * cols, q = p + cols - 1;
      a.fromBufferAttribute(nor, p).add(b.fromBufferAttribute(nor, q)).normalize();
      nor.setXYZ(p, a.x, a.y, a.z);
      nor.setXYZ(q, a.x, a.y, a.z);
    }
  }
  paint(geo, S, seed);
  geo.deleteAttribute('groove'); // 色を塗るためだけの値
  const mesh = new THREE.Mesh(geo, woodMaterial(id, S));
  mesh.userData.balls = ballsOf(chains, moved);
  return mesh;
}
