/**
 * 第85弾の哺乳類15種で共有する組み立て（node だけで使う。ゲームは読まない）。
 * 種ごとの表（<id>.body.mjs）は、実物の cm で書く：x 前（+ が頭。0 が模型の原点）、y 足の裏から上、z 左の外。
 *   quad(表) → mammal85.mjs が読む定義。関節の点は [x, y, z, 太さ]（骨格と筋肉を一度に決める）
 * 皮（1枚の立体）にするのは胴・首・頭・脚の付け根から足首まで。尾・耳・角・蹄・細いすねは、ふちをきれいに出すために別の網目で足す（根元は皮の中に沈める）。
 */
import { ball, cast, gradient, group, loft, muscle, project, smax, smin } from '../../../tools/mammal/field.mjs';
import { headFrame } from '../../../tools/mammal/kit.mjs';

/** 部品の役（色は paint85.js）。30 以上は皮の塗り分け（zones の id + 30） */
export const R = { BLACK: 1, EYE: 2, GLINT: 3, RIM: 4, CLAW: 5, EAR: 6, EARIN: 7, TAIL: 8, TAIL2: 9, HORN: 10, HORN2: 11, QUILL: 12, QUILL2: 13, LEG: 14, HOOF: 15, MARK: 16, MARK2: 17, IRIS: 18, WHISKER: 19, SKIN: 20, FUR2: 21 };

export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
export const move = (p, n, k) => p.map((v, i) => v + n[i] * k);
export const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** 折れ線をなめらかに m 等分した点（各成分。太さも一緒に） */
export function smoothPath(P, m) {
  if (P.some((p) => p.length > 4)) P = P.map((p) => (p.length > 4 ? p : [...p, p[3]]));
  const at = (i) => P[Math.min(P.length - 1, Math.max(0, i))];
  return Array.from({ length: m + 1 }, (_, j) => {
    const s = (j / m) * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(s)); const t = s - i;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return b.map((v, k) => 0.5 * (2 * v + (c[k] - a[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t * t + (3 * v - a[k] - 3 * c[k] + d[k]) * t ** 3));
  });
}

export function quad(S) {
  const K = 1 / S.L; const X = S.dx ?? 0;
  const P = ([x, y, z = 0]) => [(x + X) * K, y * K, z * K]; // cm → 模型
  const cm = (f) => (x, y, z) => f(x / K - X, y / K, z / K) * K; // cm で書いた立体を模型の寸法に
  const w = (f) => f * S.L; // 溶け合う幅（全長比 → cm）
  const B = { torso: 0.04, limb: 0.05, head: 0.028, joint: 0.022, foot: 0.01, ...S.blend };
  const m = (a, b, o) => muscle(a, b, a[3], b[3], o);

  // 胴と首
  const trunkRows = loft(S.trunk);
  const necks = (S.neck ?? []).map(([a, b, o]) => m(a, b, o));
  const lumps = (S.lumps ?? []).map(([c, r, o]) => ball(c, r, o));
  const torso = (x, y, z) => { let d = trunkRows(x, y, z); for (const f of necks) d = smin(d, f(x, y, z), w(B.torso)); for (const f of lumps) d = smin(d, f(x, y, z), w(B.torso)); return d; };

  // 脚：関節の列。最初の2つ（肩甲骨・肩／腸骨・股）は左右につぶす
  const chain = (J, extra = []) => group([
    ...J.slice(1).map((b, i) => [m(J[i], b, { flat: i === 0 ? 0.8 : 1, belly: b[4] ?? 0 }), w(B.joint)]),
    ...extra.map(([a, b, o]) => [m(a, b, o), w(B.joint * 1.6)]),
  ]);
  const legs = ['fore', 'hind'].map((k) => {
    const L = S[k]; const bone = chain(L.J, L.muscles);
    const foot = L.foot ? group(L.foot.map((f) => [f, w(B.foot)])) : null;
    return foot ? (x, y, z) => smin(bone(x, y, z), foot(x, y, z), w(B.foot)) : bone;
  });

  // 頭（cm。u 後頭部から前、v 口の線から上、w 外）
  const H = headFrame(P(S.head.O), S.head.pitch, K * (S.head.scale ?? 1)); const hk = K * (S.head.scale ?? 1);
  const skull = loft(S.head.skull); const jaw = S.head.jaw ? loft(S.head.jaw) : null;
  const add = (S.head.add ?? []).map(([c, r, k, o]) => [ball(c, r, o), k]); const cut = (S.head.cut ?? []).map(([c, r, k, o]) => [ball(c, r, o), k]);
  const head = (x, y, z) => {
    const [u, v, q] = H.local(x, y, z);
    let d = skull(u, v, q); if (jaw) d = smin(d, jaw(u, v, q), S.head.jawBlend ?? 0.8);
    for (const [f, k] of add) d = smin(d, f(u, v, q), k); for (const [f, k] of cut) d = smax(d, -f(u, v, q), k);
    return d * hk;
  };
  const trunk = cm(torso); const [fore, hind] = legs.map(cm);
  const tail = S.tailBody ? cm(group(S.tailBody.slice(1).map((b, i) => [m(S.tailBody[i], b), w(0.01)]))) : null;
  const field = (x, y, zz) => {
    const z = Math.abs(zz);
    let d = smin(smin(trunk(x, y, z), fore(x, y, z), B.limb), hind(x, y, z), S.blend?.hind ?? B.limb);
    if (tail) d = smin(d, tail(x, y, z), B.tail ?? 0.03);
    d = smin(d, head(x, y, z), B.head);
    return smax(d, -y, 0.003);
  };

  // 三角形の大きさ：at は体の cm か、head: true で頭の cm。r0〜r1 は cm、a は辺の長さ（全長比）
  const near = (S.size.near ?? []).map(([c, r0, r1, a, isHead]) => [isHead ? H.toBody(c) : P(c), r0 * K, r1 * K, a]);
  const { base, leg = 0.02, low = 0.05, rise = 0.16 } = S.size;
  const size = (p) => {
    let s = Math.min(base, leg + rise * Math.max(0, p[1] - low));
    for (const [c, r0, r1, a] of near) { const d = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]); s = Math.min(s, a + (base - a) * Math.min(1, Math.max(0, (d - r0) / (r1 - r0)))); }
    return s;
  };
  const zones = (S.zones ?? []).map(({ id, f, soft }) => ({ id, soft, f: (x, y, z) => f([x / K - X, y / K, Math.abs(z) / K], H.local(x, y, z)) }));
  const pad = 0.02; const [lo, hi] = S.box.map(P);
  return {
    id: S.id, field, trunk, H, K, P, zones, size,
    box: [[lo[0] - pad, -0.012, 0], [hi[0] + pad, hi[1] + pad, hi[2] + pad]],
    step: S.step ?? 0.007, remesh: { safe: 12, calm: 0 }, limbReach: S.limbReach ?? 0.03, limbFree: S.limbFree ?? 0.04,
    limbs: [{ d: fore, front: true, top: S.fore.top * K, low: S.fore.low * K }, { d: hind, front: false, top: S.hind.top * K, low: S.hind.low * K }],
    face: { ...H, eye: S.eye, lips: S.lips, nose: S.nose },
    parts: (G) => S.parts?.(tools({ ...G, P, H, K, field })),
    view: { at: S.view?.at ?? [0, 0.25, 0], head: S.view?.head ?? [8, 1, 0], zoom: S.view?.zoom ?? 1, headZoom: S.view?.headZoom ?? 0.6 },
    preview: S.preview, markLift: S.markLift,
  };
}

/** parts で使う網目の道具。点はすべて体の cm（h() で頭の cm から直す）。左半分だけを作る */
function tools({ add, P, H, K, field: F }) {
  const h = (p) => { const q = H.toBody(p); return [q[0] / K - P([0, 0, 0])[0] / K, q[1] / K, q[2] / K]; };
  const hd = (d) => H.turn(d);
  const put = (pts, tris, role, leg = false) => add(pts.map(P), tris, role, leg);
  const facing = (pts, t, want) => (dot(cross(sub(pts[t[1]], pts[t[0]]), sub(pts[t[2]], pts[t[0]])), want) < 0 ? [t[0], t[2], t[1]] : t);
  /** 管：path [[x, y, z, 太さ, 横の太さ?], …]。half は体の真ん中の管（z ≥ 0 の半分だけ）。role(段, 列) か役の番号。先は1点に閉じる */
  function tube(path, n, role, { half = false, leg = false, up = [0, 1, 0], twist = 0, open = false } = {}) {
    let last = null; // 断面の向きは前の段から受け継ぐ（途中で急に回ると、面がねじれて裏表が食い違う）
    const rings = path.map((p, i) => {
      const d = unit(sub(path[Math.min(path.length - 1, i + 1)].slice(0, 3), path[Math.max(0, i - 1)].slice(0, 3)));
      const s = half ? [0, 0, 1] : last ? unit(move(last, d, -dot(last, d))) : unit(cross(d, Math.abs(dot(d, up)) > 0.95 ? [1, 0, 0] : up)); last = s; const t = cross(s, d);
      return Array.from({ length: half ? n / 2 + 1 : n }, (_, k) => { const a = (k / n) * Math.PI * 2 + twist * i; const [c, q] = [Math.cos(a), Math.sin(a)]; const r = p.slice(0, 3).map((v, j) => v + t[j] * c * p[3] + s[j] * q * (p[4] ?? p[3])); if (half && (k === 0 || k === n / 2)) r[2] = 0; return r; });
    });
    const roleOf = typeof role === 'function' ? role : () => role; const cols = half ? n / 2 : n;
    for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < cols; k++) {
      const j = (k + 1) % rings[0].length; const q = [rings[i][k], rings[i][j], rings[i + 1][k], rings[i + 1][j]];
      const c = q[0].map((_, a) => (q[0][a] + q[1][a] + q[2][a] + q[3][a]) / 4); const mid = lerp(path[i].slice(0, 3), path[i + 1].slice(0, 3), 0.5); const want = sub(c, mid);
      put(q, [facing(q, [0, 1, 2], want), facing(q, [1, 3, 2], want)], roleOf(i, k), leg);
    }
    if (!open) { const e = path[path.length - 1]; const b = path[path.length - 2]; const d = unit(sub(e.slice(0, 3), b.slice(0, 3))); const tip = move(e.slice(0, 3), d, e[3] * 0.7); const L = rings[rings.length - 1]; for (let k = 0; k < cols; k++) { const q = [L[k], L[(k + 1) % L.length], tip]; put(q, [facing(q, [0, 1, 2], d.map((v, a) => v + (q[0][a] + q[1][a]) / 2 - e[a]))], roleOf(path.length - 2, k), leg); } }
  }
  /** とげ・爪：3面の錐。根元は沈める */
  function spike(a, b, r, role = R.CLAW, leg = true) {
    const d = unit(sub(b, a)); const s = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); const t = cross(s, d);
    const q = [0, 1, 2].map((k) => { const g = Math.PI / 2 + (k * Math.PI * 2) / 3; return a.map((v, i) => v + (t[i] * Math.sin(g) + s[i] * Math.cos(g)) * r); });
    for (let k = 0; k < 3; k++) { const p = [q[k], q[(k + 1) % 3], b]; put(p, [facing(p, [0, 1, 2], sub(lerp(p[0], p[1], 0.5), a))], role, leg); }
  }
  /** 平たい毛・針：根元 a → 先 b。段ごとに役を分ける（cuts は 0〜1 の境）。side は幅の向き */
  function blade(a, b, width, side, roles, cuts = []) {
    const s = unit(side); const L = [0, ...cuts, 1]; const n = cross(sub(b, a), s); const half = (t) => width * (1 - t) ** 0.6 * 0.5;
    roles.forEach((role, i) => {
      const [p, q] = [lerp(a, b, L[i]), lerp(a, b, L[i + 1])]; const [u, v] = [half(L[i]), half(L[i + 1])];
      if (i === roles.length - 1) { const t = [move(p, s, u), move(p, s, -u), q]; put(t, [facing(t, [0, 1, 2], n)], role); } else { const t = [move(p, s, u), move(p, s, -u), move(q, s, v), move(q, s, -v)]; put(t, [facing(t, [0, 1, 2], n), facing(t, [1, 3, 2], n)], role); }
    });
  }
  /**
   * 耳：頭の cm で、付け根 base・伸びる向き up・開いた面の向き front。len 長さ、wid 半幅、prof 高さごとの幅（0〜1）、cup くぼみ（半幅に対する深さ）、n 横の分け方
   * role(段, 裏か) か、[外, 内]
   */
  function ear({ base, up, front, len, wid, prof = [0.7, 1, 0.8, 0.4], cup = 0.5, n = 2, thick = 0.16, roles = [R.EAR, R.EARIN], role = null, bend = 0 }) {
    const U = unit(up); const f0 = move(front, U, -dot(front, U)); const N = unit(f0); const S = cross(U, N); const rows = prof.length;
    const at = (i, k, back) => {
      const t = i / rows; const s = (k / n) * 2 - 1; const g = prof[i] * wid; const deep = cup * wid * (1 - s * s) * Math.min(1, prof[i] * 1.2);
      return h(base.map((v, j) => v + U[j] * len * t + S[j] * s * g + N[j] * (-deep - (back ? thick * wid * (1 - s * s) : 0) + bend * len * t * t)));
    };
    const tip = h(base.map((v, j) => v + U[j] * len + N[j] * bend * len));
    for (const back of [false, true]) {
      const want = hd(N).map((v) => (back ? -v : v)); const pick = (i) => (role ? role(i, back) : roles[back ? 0 : 1]);
      for (let i = 0; i < rows - 1; i++) for (let k = 0; k < n; k++) { const q = [at(i, k, back), at(i, k + 1, back), at(i + 1, k, back), at(i + 1, k + 1, back)]; put(q, [facing(q, [0, 1, 2], want), facing(q, [1, 3, 2], want)], pick(i)); }
      for (let k = 0; k < n; k++) { const q = [at(rows - 1, k, back), at(rows - 1, k + 1, back), tip]; put(q, [facing(q, [0, 1, 2], want)], pick(rows - 1)); }
    }
  }
  /** 皮の上の点（体の cm）。o から d の向きへ光線を当てる */
  const hit = (o, d) => { const q = cast(F, P(o), d); return [q[0] / K - P([0, 0, 0])[0] / K, q[1] / K, q[2] / K]; };
  const normal = (p) => gradient(F, P(p), 0.004).n;
  const snap = (p, lift = 0) => { const q = project(F, P(p), 5); const g = lift ? gradient(F, q, 0.003).n : null; const r = g ? move(q, g, lift * K) : q; return [r[0] / K - P([0, 0, 0])[0] / K, r[1] / K, r[2] / K]; };
  /** 皮に貼る斑：中心 p（面の上へ寄せる）、長い向き dir、半径 [長, 短]、角の数 n。lift は cm */
  function spot(p, dir, [a, b], role, n = 6, lift = 0.12) {
    const c = snap(p); const g = normal(c); const u = unit(sub(dir, g.map((v) => v * dot(dir, g)))); const v = cross(g, u);
    const ring = Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) / n) * Math.PI * 2; return snap(move(move(c, u, Math.cos(t) * a), v, Math.sin(t) * b), lift); });
    const pts = n > 4 ? [...ring, snap(c, lift * 1.1)] : ring; const T = n > 4 ? ring.map((_, i) => [i, (i + 1) % n, n]) : [[0, 1, 2], [0, 2, 3]];
    if (pts.some((q) => q[2] < 0)) for (const q of pts) q[2] = Math.max(0, q[2]);
    put(pts, T.map((t) => facing(pts, t, g)), role, 'mark');
  }
  /** 皮に沿う帯：list は面の近くの点の列（m を渡すとなめらかに m 等分）、wid(t) は幅の半分（cm。t は 0〜1） */
  function band(list, wid, role, { m = 0, lift = 0.12 } = {}) {
    const C = (m ? smoothPath(list, m) : list).map((p) => snap(p)); const L = [];
    C.forEach((p, i) => { const g = normal(p); const t = unit(sub(C[Math.min(C.length - 1, i + 1)], C[Math.max(0, i - 1)])); const b = unit(cross(t, g)); const r = typeof wid === 'function' ? wid(i / (C.length - 1)) : wid; for (const s of [1, -1]) { const q = snap(move(p, b, s * r), lift); q[2] = Math.max(0, q[2]); L.push(q); } });
    for (let i = 0; i < C.length - 1; i++) { const q = L.slice(i * 2, i * 2 + 4); const g = normal(C[i]); put(q, [facing(q, [0, 1, 2], g), facing(q, [1, 3, 2], g)], role, 'mark'); }
  }
  /** 蹄：1本ぶん。at 地面の中心、dir 前の向き（度。+ で外へ）、len・wid 半幅・hi 高さ */
  function hoof(at, yaw, len, wid, hi, role = R.HOOF, slope = 0.55) {
    const [c, s] = [Math.cos((yaw * Math.PI) / 180), Math.sin((yaw * Math.PI) / 180)]; const q = (f, y, o) => [at[0] + f * c - o * s, y, at[1] + f * s + o * c];
    const pts = [q(-len * 0.4, 0, -wid * 0.8), q(-len * 0.4, 0, wid * 0.8), q(len * 0.25, 0, wid), q(len * 0.6, 0, 0), q(len * 0.25, 0, -wid),
      q(-len * 0.42, hi * slope, -wid * 0.7), q(-len * 0.42, hi * slope, wid * 0.7), q(-len * 0.02, hi, wid * 0.7), q(len * 0.12, hi, 0), q(-len * 0.02, hi, -wid * 0.7)];
    const T = [[0, 1, 2], [0, 2, 4], [2, 3, 4], [5, 6, 7], [5, 7, 9], [7, 8, 9]]; for (let k = 0; k < 5; k++) { const j = (k + 1) % 5; T.push([k, j, k + 5], [j, j + 5, k + 5]); }
    const mid = [0, 1, 2].map((i) => pts.reduce((t, p) => t + p[i], 0) / pts.length);
    put(pts, T.map((t) => facing(pts, t, sub(lerp(lerp(pts[t[0]], pts[t[1]], 0.5), pts[t[2]], 1 / 3), mid))), role, true);
  }
  /**
   * 細長い足・手：足首が沈む平たい6角の板と、指（4角の細い棒）。皮に混ぜると薄くて消える種に使う。at [x, z] かかと、len 全長、wid 半幅、hi 足首の高さ
   * toes [[横の位置 −1〜1, 長さ（len 比）, 太さ（wid 比）], …]、ball 板の終わり（len 比）
   */
  function slab({ at, len, wid, hi, yaw = 0, ball: end = 0.6, toes, role = R.FUR2, claw = 0, y = 0 }) {
    const [c, s] = [Math.cos((yaw * Math.PI) / 180), Math.sin((yaw * Math.PI) / 180)]; const q = (f, h, o) => [at[0] + f * c - o * s, y + h, at[1] + f * s + o * c];
    const rows = [[-0.03, 0.55, 0.62], [0.1, 1, 0.92], [end * 0.62, 0.72, 0.95], [end, 0.5, 1.02]].map(([f, h, w]) => [[-1, 0], [1, 0], [1, 0.5], [0.45, 1], [-0.45, 1], [-1, 0.5]].map(([o, k]) => q(f * len, k * h * hi, o * w * wid)));
    const mid = (i) => q([-0.03, 0.1, end * 0.62, end][i] * len, hi * 0.3, 0);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { const j = (k + 1) % 6; const p = [rows[i][k], rows[i][j], rows[i + 1][k], rows[i + 1][j]]; const g = p[0].map((_, a) => (p[0][a] + p[1][a] + p[2][a] + p[3][a]) / 4); const want = sub(g, lerp(mid(i), mid(i + 1), 0.5)); put(p, [facing(p, [0, 1, 2], want), facing(p, [1, 3, 2], want)], role, true); }
    for (const [i, d] of [[0, -1], [3, 1]]) put(rows[i], [[0, 1, 2], [0, 2, 5], [5, 2, 3], [5, 3, 4]].map((t) => facing(rows[i], t, [c * d, 0, s * d])), role, true);
    for (const [o, l, w] of toes) {
      const r = wid * w; const a = q(end * len * 0.86, Math.max(r, hi * 0.24), o * wid * 0.74); const b = q(l * len, r * 0.8, o * wid * 0.98);
      tube([[...a, r * 1.05], [...b, r * 0.82]], 4, role, { leg: true, twist: 0 }); if (claw) spike(b, q(l * len + claw, r * 0.25, o * wid * 1.02), r * 0.72);
    }
  }
  /** 細いすね・前腕の管（6角）。皮は細い先が張り直しで縮むので、途中から先をこれで受け持つ。色は皮と同じ（paint85.js） */
  const shin = (path, m = 3) => tube(smoothPath(path, m), 6, R.LEG, { leg: true });
  /** 有蹄類のすね：手首・かかとから下の細い管（6角）と、2つに割れた蹄。path の最初は皮の中に沈める。hoofs { at, len, wid, hi, splay, gap } */
  function shank(path, m, { at, len, wid, hi, splay, gap }) {
    tube(smoothPath(path, m), 6, R.LEG, { leg: true });
    for (const s of [1, -1]) hoof([at[0], at[1] + s * gap], s * splay, len, wid, hi);
  }
  /** ひげ */
  const whisker = (a, b, r = 0.1, role = R.WHISKER) => { const q = [[a[0], a[1] + r, a[2]], [a[0], a[1] - r, a[2]], b]; put(q, [facing(q, [0, 1, 2], [0, 0, 1])], role); };
  return { put, tube, spike, blade, ear, spot, band, hoof, shank, shin, slab, whisker, h, hd, hit, snap, normal, facing, F, K };
}

/** 足（cm）：かかと寄りの甲から指先まで。at [x, z]、len 長さ、wid 半幅、hi 高さ、yaw 外へ開く角、toes 指の数。指は浅いでこぼこにする */
export function pawBlob({ at, len, wid, hi, yaw = 0, toes = 4, toe = 0.36 }) {
  const [c, s] = [Math.cos((yaw * Math.PI) / 180), Math.sin((yaw * Math.PI) / 180)]; const q = (f, y, o) => [at[0] + f * c - o * s, y, at[1] + f * s + o * c];
  const list = [muscle([...q(len * 0.16, hi * 0.5, 0)], [...q(len - hi * 0.42, hi * 0.42, 0)], hi * 0.5, hi * 0.42, { flat: wid / (hi * 0.5) * 0.92 })];
  const r = Math.max((wid / toes) * 1.1, hi * 0.3); const tips = [];
  for (let i = 0; i < toes; i++) { const o = ((i + 0.5) / toes) * 2 - 1; const f = len * (1 - 0.16 * o * o); list.push(muscle(q(f - len * toe, hi * 0.5, o * wid * 0.72), q(f - r, r * 0.95, o * wid * 0.84), r, r * 0.95)); tips.push([q(f - r * 0.9, r * 1.1, o * wid * 0.86), [c, 0, s]]); }
  return { list, tips, r };
}
export { ball, group, loft, muscle, smax, smin };
