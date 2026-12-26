import * as THREE from 'three';
import { softParts } from '../../expedition/creatureBuilder.js';
import { tracedParts } from '../../expedition/creatureTraced.js';
import { clamp, cross, lerp, mix, norm, rand, smooth, sub } from './kit.js';
import { calm, paintPoly, bandPolys, spotPoly } from './paint.js';
import { reduce, subdivide, weld } from './reduce.js';

/**
 * 成体の立体モデルから子どもを作る（哺乳類・爬虫類・組み立てで作った魚）。面を 3,000 未満に減らし、部位の比率と色・模様だけを子のものにする。
 * 座標は成体のもの（全長1、頭 +x、上 y）。比率は、論文や図鑑で分かる向きに、小さな倍率だけを掛ける（誇張しない）。
 *   sub 1〜2 粗い成体を先になめらかに細かくする / drop [[x0, x1, y0, y1], …] この箱に収まる部品を外す（牙など） / dropPart [番号, …] / dropSmall [x0, x1] その範囲の小さな部品（斑・傷あと）を外す / cut [番号, x0, x1, y0] その部品の y0 より上の面を外す（甲羅の線） / dropFew 面がこの数以下の部品を外す
 *   head [x, 倍率, y, 足の高さ] x から先（頭）を等倍で大きくする（足の高さより下は動かさない） / snout [x, 倍率] x から先の前後だけ縮める
 *   up・low・out [[x0, x1, 境, 倍率], …] 境より上（背びれ）・下（脚）・外（胸びれ・翼）の長さ / tail [x, 倍率] x より後ろの長さ / shift { 番号: [dx, dy, dz] } 部品の位置
 *   c [背, 体側, 腹]（面の向きで塗る）・fc ひれの色 / part { 番号: 色 } / ramp [暗, 中, 明] 成体の濃淡を保って色を置きかえる / tint [色, 強さ] 成体の色に混ぜる
 *   dark 成体でこの明るさより暗い面（目・鼻・爪・口の線）はそのまま残す / keep [[x0, x1, y0, y1], …] 成体の色を残す範囲 / eye [x, y, 半径] 目の色を残す / eyes [[番号, …], 倍率] 目の部品（色を残して大きさだけ変える）
 *   z・s・d 帯・斑・点々（fish.js と同じ書き方。t は 0 尾の先 → 1 吻端。rev: 1 なら fish.js と同じ 0 吻端 → 1 尾、v は 0 背 → 1 腹） / fins 1 ひれにも塗る / op 体の透け具合
 */
const MAX = 2850;
const C = new THREE.Color();
const lumOf = (h) => (0.3 * ((h >> 16) & 255) + 0.59 * ((h >> 8) & 255) + 0.11 * (h & 255)) / 255;

/** 部品を三角形の並びにする。裏返った面は外へ向ける */
function soup(parts) {
  const out = [];
  parts.forEach((g0, part) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const { position: P, color: K, aFin: F, aFinT: T, aPoseA: A, aPoseB: B } = g.attributes;
    const u = g0.userData;
    const layer = u.glow ? 'glow' : u.clear ? 'clear' : 'body';
    for (let i = 0; i < P.count; i += 3) {
      const v = [0, 1, 2].map((k) => ({ x: [P.getX(i + k), P.getY(i + k), P.getZ(i + k)], t: T ? T.getX(i + k) : 0, ...(A && { A: [A.getX(i + k), A.getY(i + k), A.getZ(i + k)] }), ...(B && { B: [B.getX(i + k), B.getY(i + k), B.getZ(i + k)] }) }));
      if (!u.wound) {
        const n = cross(sub(v[1].x, v[0].x), sub(v[2].x, v[0].x));
        const m = [0, 1, 2].map((q) => (v[0].x[q] + v[1].x[q] + v[2].x[q]) / 3);
        if (n[1] * m[1] + n[2] * m[2] < 0) v.reverse();
      }
      C.setRGB(K.getX(i), K.getY(i), K.getZ(i));
      out.push({ p: v, hex: C.getHex(), fin: F ? F.getX(i) : 0, part, layer, alpha: u.opacity });
    }
  });
  return out;
}

const boxOf = (faces) => { const b = [9, 9, 9, -9, -9, -9]; for (const f of faces) for (const v of f.p) for (let q = 0; q < 3; q++) { b[q] = Math.min(b[q], v.x[q]); b[q + 3] = Math.max(b[q + 3], v.x[q]); } return b; };
const group = (l, k) => { const m = new Map(); for (const f of l) { if (!m.has(f[k])) m.set(f[k], []); m.get(f[k]).push(f); } return m; };

/** 部位ごとの比率。境目で必ずつながる倍率だけを使う */
function warper(S) {
  return ([x, y, z]) => {
    const s = Math.sign(z);
    let w = Math.abs(z);
    for (const [x0, x1, y0, k] of S.up ?? []) if (x > x0 && x < x1 && y > y0) y = y0 + (y - y0) * k;
    for (const [x0, x1, y0, k] of S.low ?? []) if (x > x0 && x < x1 && y < y0) y = y0 + (y - y0) * k;
    for (const [x0, x1, z0, k] of S.out ?? []) if (x > x0 && x < x1 && w > z0) w = z0 + (w - z0) * k;
    if (S.snout && x > S.snout[0]) x = S.snout[0] + (x - S.snout[0]) * S.snout[1];
    if (S.head) {
      const [x0, k, y0 = 0, foot = -9] = S.head;
      const f = smooth(foot - 0.06, foot + 0.06, y); // 前足は動かさない
      const g = 1 + (k - 1) * smooth(x0 - 0.07, x0 + 0.05, x) * f;
      y = y0 + (y - y0) * g;
      w *= g;
      if (x > x0) x = x0 + (x - x0) * (1 + (k - 1) * f);
    }
    if (S.tail && x < S.tail[0]) x = S.tail[0] + (x - S.tail[0]) * S.tail[1];
    return [x, y * (S.h ?? 1), s * w * (S.w ?? 1)];
  };
}

export function derive(c, S, anatomy) {
  const src = anatomy ? { parts: tracedParts(c, anatomy), mode: anatomy.mode } : softParts(c);
  let faces = soup(src.parts);
  src.parts.forEach((g) => g.dispose());
  // いらない部品（牙・いぼなど）を外す
  const out = new Set(S.dropPart ?? []);
  for (const [part, l] of group(faces, 'part')) { const b = boxOf(l); if ((S.drop ?? []).some(([x0, x1, y0, y1]) => b[0] >= x0 && b[3] <= x1 && b[1] >= y0 && b[4] <= y1)) out.add(part); }
  faces = faces.filter((f) => !out.has(f.part));
  if (S.cut) faces = faces.filter((f) => !(f.part === S.cut[0] && f.p.every(({ x: [x, y] }) => x > S.cut[1] && x < S.cut[2] && y > S.cut[3])));
  const small = new Set();
  for (const [part, l] of group(faces, 'part')) { const b = boxOf(l); if (Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) < (S.tiny ?? 0.05)) small.add(part); }
  if (S.dropFew) { const few = new Set([...group(faces, 'part')].filter(([, l]) => l.length <= S.dropFew).map(([p]) => p)); faces = faces.filter((f) => !few.has(f.part)); }
  if (S.dropSmall) faces = faces.filter((f) => !(small.has(f.part) && f.p[0].x[0] > S.dropSmall[0] && f.p[0].x[0] < S.dropSmall[1]));
  const inBox = ([x, y], l) => (l ?? []).some(([x0, x1, y0, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const eye = S.eye ? [].concat(S.eye.length === 3 && !Array.isArray(S.eye[0]) ? [S.eye] : S.eye) : [];
  for (const f of faces) {
    f.kept = f.layer !== 'body' || small.has(f.part) || lumOf(f.hex) < (S.dark ?? 0) || f.p.every((v) => inBox(v.x, S.keep) || eye.some(([x, y, r]) => Math.hypot(v.x[0] - x, v.x[1] - y) < r));
    if (S.eyes?.[0].includes(f.part)) f.kept = true;
    if (S.part?.[f.part] != null) { f.hex = S.part[f.part]; f.kept = true; }
  }
  for (let i = 0; i < (S.sub ?? 0); i++) faces = [...group(faces, 'part').values()].flatMap((l) => (l.length > 3 ? subdivide(l) : l));
  if (S.eyes) for (const part of S.eyes[0]) { const l = faces.filter((f) => f.part === part); const b = boxOf(l); const o = [0, 1, 2].map((q) => (b[q] + b[q + 3]) / 2); const seen = new Set(l.flatMap((f) => f.p)); for (const v of seen) v.x = v.x.map((n, q) => o[q] + (n - o[q]) * S.eyes[1]); }
  for (const [part, d] of Object.entries(S.shift ?? {})) { const seen = new Set(); for (const f of faces) if (f.part === +part) for (const v of f.p) if (!seen.has(v)) { seen.add(v); v.x = v.x.map((n, i) => n + d[i]); } }
  // 比率を変えて、全長1・頭の先 0.5・床の高さをそろえる
  const warp = warper(S);
  const old = boxOf(faces);
  const memo = new Map();
  for (const f of faces) f.p = f.p.map((v) => { if (!memo.has(v)) memo.set(v, { ...v, x: warp(v.x) }); return memo.get(v); });
  const now = boxOf(faces);
  const k = (old[3] - old[0]) / (now[3] - now[0]);
  const floor = Math.abs(old[1]) < 0.02 ? now[1] * k - old[1] : 0;
  const fit = new Set();
  for (const f of faces) for (const v of f.p) if (!fit.has(v)) { fit.add(v); v.x = [old[0] + (v.x[0] - now[0]) * k, v.x[1] * k - floor, v.x[2] * k]; for (const q of ['A', 'B']) if (v[q]) v[q] = v[q].map((n) => n * k); }
  paintBase(faces, S);
  // 面を減らす。大きい部品は多めに、目や爪など小さい部品はそのまま
  const add = (S.z?.length ?? 0) * 60 + (S.s?.length ?? 0) * 26 + (S.d ?? []).reduce((n, d) => n + d[0] * 22, 0);
  let goal = MAX - Math.min(1000, add);
  let res;
  for (let i = 0; i < 6; i++) {
    res = pattern(thin(faces, goal, small, eye, S.eyes?.[0]), S, old);
    if (res.length <= MAX) break;
    goal -= (res.length - MAX) * 1.05 + 20;
  }
  if ((S.op ?? 1) < 0.9 && res.some((f) => f.kept)) {
    for (const f of res) if (f.layer === 'body' && !f.kept) Object.assign(f, { layer: 'clear', alpha: S.op });
    return { parts: pack(res, S), mode: S.mode ?? src.mode ?? 0, opacity: 1, rest: src.rest ?? 0 };
  }
  return { parts: pack(res, S), mode: S.mode ?? src.mode ?? 0, opacity: S.op ?? src.opacity ?? 1, rest: src.rest ?? 0 };
}

/** 成体の模様を消して、子の地の色にする */
function paintBase(faces, S) {
  if (S.tint) for (const f of faces) if (!f.kept) f.hex = mix(f.hex, S.tint[0], S.tint[1]);
  if (S.ramp) {
    const l = faces.filter((f) => !f.kept).map((f) => lumOf(f.hex)).sort((a, b) => a - b);
    const [lo, hi] = [l[Math.floor(l.length * 0.04)], l[Math.floor(l.length * 0.96)]];
    for (const f of faces) if (!f.kept) { const u = clamp((lumOf(f.hex) - lo) / Math.max(0.02, hi - lo)); f.hex = u < 0.5 ? mix(S.ramp[0], S.ramp[1], u * 2) : mix(S.ramp[1], S.ramp[2], u * 2 - 1); }
  }
  for (const l of group(faces, 'part').values()) {
    // v：面の向き（0 上 → 1 下）を点ごとにならした値
    const { verts, idx } = weld(l);
    const N = verts.map(() => [0, 0, 0]);
    idx.forEach((t) => { const [a, b, c] = t.map((i) => verts[i].x); const n = cross(sub(b, a), sub(c, a)); for (const i of t) for (let q = 0; q < 3; q++) N[i][q] += n[q]; });
    const V = N.map((n) => Math.acos(clamp(norm(n)[1], -1, 1)) / Math.PI);
    l.forEach((f, i) => { f.v = idx[i].map((j) => V[j]); });
    if (S.fc != null && l[0].fin) { for (const f of l) if (!f.kept) f.hex = S.fc; continue; }
    if (!S.c) continue;
    const [b, s = b, u = s] = [S.c].flat();
    for (const f of l) if (!f.kept) {
      const v = (f.v[0] + f.v[1] + f.v[2]) / 3;
      const q = (x) => Math.round(x * 7) / 7; // 段を分けて、面を減らすときの境目を作りすぎない
      f.hex = v < 0.55 ? mix(b, s, q(smooth(0.12, 0.5, v))) : mix(s, u, q(smooth(0.55, 0.8, v)));
    }
  }
}

function thin(faces, goal, small, eye, eyes = []) {
  if (faces.length <= goal) return faces;
  const parts = [...group(faces, 'part')];
  const stay = (p, l) => eyes.includes(p) || (small.has(p) && l.length <= 40);
  const fixed = parts.filter(([p, l]) => stay(p, l)).reduce((n, [, l]) => n + l.length, 0);
  const free = faces.length - fixed;
  const k = Math.max(0.15, (goal - fixed) / free);
  const near = (x) => (eye.some(([ex, ey, r]) => Math.hypot(x[0] - ex, x[1] - ey) < r * 1.4) ? 60 : x[0] > 0.28 ? 3 : 1);
  return parts.flatMap(([p, l]) => (stay(p, l) ? l : reduce(l, Math.max(8, Math.round(l.length * k)), near)));
}

/** 帯・斑・点々で面を切り分けて塗る */
function pattern(faces, S, box) {
  if (!S.z && !S.s && !S.d) return faces;
  const [x0, x1] = [box[0], box[3]];
  const T = (x) => (S.rev ? (x1 - x) / (x1 - x0) : (x - x0) / (x1 - x0));
  const ok = (f) => f.layer === 'body' && !f.kept && (S.fins || !f.fin);
  const rest = faces.filter((f) => !ok(f));
  let tris = faces.filter(ok).map((f) => ({ f, hex: f.hex, side: f.p[0].x[2] + f.p[1].x[2] + f.p[2].x[2] >= 0 ? 1 : -1, p: f.p.map((v, i) => [...v.x, T(v.x[0]), f.v[i], v.t, ...(v.A ?? [0, 0, 0]), ...(v.B ?? [0, 0, 0])]) }));
  const H = S.H ?? 0.26;
  for (const z of S.z ?? []) for (const q of bandPolys(z, H, 1, 4)) tris = paintPoly(tris, q, z[4], z[6] ?? 0);
  for (const [t, v, r, hex, r2, hex2] of S.s ?? []) for (const [rr, hx] of r2 ? [[r, hex], [r2, hex2]] : [[r, hex]]) tris = paintPoly(tris, spotPoly(t, v, rr, x1 - x0, H * 1.4, 8), hx);
  (S.d ?? []).forEach(([n, r, hex, t0 = 0.1, t1 = 0.95, v0 = 0.08, v1 = 0.7], g) => {
    for (let i = 0; i < n; i++) tris = paintPoly(tris, spotPoly(lerp(t0, t1, (i + 0.5 + (rand(i, g) - 0.5) * 0.7) / n), lerp(v0, v1, (i * 0.618 + 0.3) % 1), r * (0.75 + rand(i, g + 9) * 0.5), x1 - x0, H * 1.4, 6), hex, i % 2 ? 1 : -1);
  });
  return [...rest, ...tris.map(({ f, hex, p }) => ({ ...f, hex, p: p.map((q) => ({ x: q.slice(0, 3), t: q[5], ...(f.p[0].A && { A: q.slice(6, 9) }), ...(f.p[0].B && { B: q.slice(9, 12) }) })) }))];
}

/** 層（体・透ける膜・発光器）ごとに1つの形にまとめる */
function pack(faces, S) {
  return [...group(faces, 'layer')].map(([layer, l]) => {
    const g = new THREE.BufferGeometry();
    const [P, K, F, T, A, B] = [[], [], [], [], [], []];
    const pose = l.some((f) => f.p[0].A);
    const poseB = l.some((f) => f.p[0].B);
    const tex = S.tex ?? 0.03;
    l.forEach((f, i) => {
      const tone = f.kept || !S.c ? 1 : 1 + (rand(i, f.part + 1) - 0.5) * 2 * tex;
      C.set(calm(f.hex, tone));
      for (const v of f.p) { P.push(...v.x); K.push(C.r, C.g, C.b); F.push(f.fin); T.push(v.t); if (pose) A.push(...(v.A ?? [0, 0, 0])); if (poseB) B.push(...(v.B ?? [0, 0, 0])); }
    });
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    g.setAttribute('aFin', new THREE.Float32BufferAttribute(F, 1));
    g.setAttribute('aFinT', new THREE.Float32BufferAttribute(T, 1));
    if (pose) g.setAttribute('aPoseA', new THREE.Float32BufferAttribute(A, 3));
    if (poseB) g.setAttribute('aPoseB', new THREE.Float32BufferAttribute(B, 3));
    const alpha = l.find((f) => f.alpha != null)?.alpha;
    Object.assign(g.userData, { wound: true, photo: true, ...(layer === 'clear' && { clear: true, ...(alpha != null && { opacity: alpha }) }), ...(layer === 'glow' && { glow: true }) });
    return g;
  });
}
