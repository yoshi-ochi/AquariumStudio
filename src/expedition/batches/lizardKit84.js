import { Faces, V, curve, eyeOn, headKeys, leanLeg, pathFrame, pit, settle, skin, surface, tongue, trunk } from './reptile84.js';

/**
 * 第84弾のトカゲ・ヤモリ・ワニの組み立て。全長1（s = 0 尾の先 〜 1 鼻先）、+X が頭、y = 0 が地面。
 * path：[x, z, y] 体の中心の通り道（座標そのまま。長さがほぼ1になるように並べる）
 * R：[[s, 背, 腹, 半幅, 腹の丸み, 背の丸み]]（1/1000。丸みは小さいほど平たい）
 * legs：{ f, b }＝{ s 付け根の位置, pts [[付け根からの前後, 高さ, 外へ]…], radii, toes [[向き, 長さ]…], opt }
 */
export const FRONT = [[-38, 0.7], [-14, 0.95], [8, 1], [30, 0.92], [58, 0.62]];
export const HIND = [[-18, 0.48], [0, 0.72], [16, 0.9], [34, 1], [70, 0.6]];
export const scaleToes = (list, len) => list.map(([a, k]) => [a, k * len]);

export function lizard(spec) {
  const { path, R, head, rings, zones, eye, legs, lipHex = 0x1a1410, ear } = spec;
  const hs = 1 - head.L;
  const col = (k, d) => curve(R.map((r) => [r[0], r[k] ?? d]));
  const [top, bot, w, pb, pt] = [col(1), col(2), col(3), col(4, 0.9), col(5, 0.95)];
  const frame = pathFrame(path, undefined, false, true);
  const { S, on, mouth } = surface(frame, [...R.map((r) => [r[0], trunk(r[1], r[2], r[3], r[4] ?? 0.9, r[5] ?? 0.95)]), ...headKeys(hs, 1, head.w, head.t, head.b, head.type ?? 'lizard', head.opt)]);
  const h = (k) => hs + head.L * k;
  const ctx = { S, on, h, hs, frame, parts: [], rad: { top, bot, w, pb, pt } };
  const { parts } = ctx;
  parts.push(skin(S, [...rings, ...(head.rings ?? [0.1, 0.24, 0.38, 0.52, 0.66, 0.79, 0.9, 1]).map(h)], zones(ctx)));
  for (const q of [1, -1]) {
    if (eye) parts.push(...eyeOn(on(h(eye.k), eye.deg, q), eye.r / 1000, eye));
    if (eye) { const nose = head.nose ?? [0.94, 56]; parts.push(pit(on(h(nose[0]), nose[1], q, 0.0002), (eye.r * 0.24) / 1000, eye.lid, 0x0e0b09, 5)); }
    if (ear) parts.push(pit(on(h(ear.k), ear.deg, q, 0.0003), ear.r / 1000, ear.rim, ear.hex ?? 0x14100c, 7, 0.75));
    for (const [key, l] of Object.entries(legs ?? {})) {
      const o = frame(l.s).o;
      const pts = l.pts.map(([x, y, z]) => [o.x + x, y, o.z + q * z]);
      parts.push(...leanLeg(pts, l.radii, l.hex, q, l.toes, { steps: 7, seg: 6, ...l.opt, ...(l.opt.dress && { dress: (g, p) => l.opt.dress(g, p, q, key) }) }));
    }
  }
  if (head.mouth !== false) parts.push(mouth([[1, 102], [h(0.94), 102], [h(0.8), 102], [h(0.62), 101], [h(0.44), 101], [h(head.gape ?? 0.3), 97]], head.w * 0.00007, lipHex, head.w * 0.000025));
  if (spec.tongue) { const f = frame(1); parts.push(tongue(on(h(0.98), 118, 1).p.add(on(h(0.98), 118, -1).p).multiplyScalar(0.5), f.t, f.n, spec.tongue.len, spec.tongue.w, spec.tongue.hex)); }
  spec.dress?.(ctx);
  return settle(parts, { fit: spec.fit ?? true });
}

/** 体の面に立つ、うろこの峰・とげの1本ずつ（spikes の要素）。len・w・h は全長比 */
export const scale = (on, s, deg, side, { len, w, h, lean = -0.5, hex, sink = 0.0012 }) => { const q = on(s, deg, side, -sink); return { p: q.p, n: q.n, long: q.f, len, w, h, lean, hex }; };

/** 膜（帆・えり・葉の尾）：輪郭の点の列 rows（同じ点の数）を面に張り、裏も張る。t 厚み（面の法線方向） */
export function sheet(rows, hexFn, t = 0.0012) {
  const f = new Faces();
  const N = rows.map((r, j) => r.map((p, i) => {
    const a = r[Math.min(r.length - 1, i + 1)].clone().sub(r[Math.max(0, i - 1)]);
    const b = rows[Math.min(rows.length - 1, j + 1)][i].clone().sub(rows[Math.max(0, j - 1)][i]);
    return a.cross(b).normalize();
  }));
  for (const s of [1, -1]) {
    const P = rows.map((r, j) => r.map((p, i) => p.clone().addScaledVector(N[j][i], s * t)));
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < rows[0].length - 1; i++) {
      const [a, b, c, d] = [P[j][i], P[j + 1][i], P[j][i + 1], P[j + 1][i + 1]];
      const hex = hexFn(j, i, s);
      if (s > 0) { f.tri(a, c, b, hex); f.tri(c, d, b, hex); } else { f.tri(a, b, c, hex); f.tri(c, b, d, hex); } // 向きは並びで決める
    }
  }
  return f.build(true);
}
export { Faces, V };
