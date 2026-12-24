import { gaitLeg } from '../creatureHerpKit.js';
import { EDGE, bigScutes, carapace, ring } from './shell73.js';
import { Faces, V, curve, eyeOn, hash3, headKeys, leanLeg, mix, pathFrame, pipe, pit, settle, skin, smooth, span, surface, thorns, trunk } from './reptile84.js';

const pick = (hex, ...a) => (typeof hex === 'function' ? hex(...a) : hex);

/**
 * 第84弾のカメ5種の組み立て。口先から尾の先までを1、+X が頭、y = 0 が地面。
 * 甲板の並びは shell73.js（椎5・肋4対・縁11対・臀・項）。種ごとに、甲の輪郭と高さ（shellForm）・塗り方（段か放射）・首と頭・あし（水かきか柱か）を変える。
 */

/**
 * 甲羅の形。L 甲長、W 幅／長さ、y0 腹甲の下面、top 甲の頂の高さ、cx 前後の中心、pn 上から見た角ばり、e1・e2 ドームの丸み（e1 が大きいほど頂が平たく、e2 が小さいほど脇が立つ）、
 * rim 縁の高さ（腹甲から）、back 後ろの幅の広がり、lift 前と後ろの縁の持ち上がり [前, 後ろ]、flare 縁の反り
 */
export function shellForm({ L, W, y0, top, cx, pn = 2.1, e1 = 2.2, e2 = 0.7, rim, back = 0.05, lift = [0.02, 0.01], flare = 0.02, ridge = 0 }) {
  const [A, B] = [L / 2, (L * W) / 2];
  const rimY = (X) => y0 + rim + lift[0] * smooth(0.5, 1, X) + lift[1] * smooth(0.5, 1, -X);
  const dome = (X, Z) => {
    const th = Math.atan2(Z, X);
    const rho = Math.pow(Math.abs(Math.cos(th)) ** pn + Math.abs(Math.sin(th)) ** pn, -1 / pn);
    const r = Math.min(1.25, Math.hypot(X, Z));
    const h = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, r), e1)), e2);
    const out = smooth(0.84, 1.02, r);
    const k = rho * (1 + flare * out);
    return V(cx + X * A * k, rimY(X) + (top - rimY(X)) * (h + ridge * h * Math.max(0, 1 - Math.abs(Z) / 0.2)), Z * B * k * (1 - back * X));
  };
  return { dome, A, B, cx, y0, top, rimY };
}

/** 全部の甲板。saw(k)：縁甲板 k（0 前 〜 10 後ろ、11 臀）の外の角の突き出し。nuchal：項甲板があるか */
export function plates({ saw = () => 0, nuchal = true } = {}) {
  const out = bigScutes();
  const [p, q] = [ring(0), ring(EDGE[1])];
  const in5 = (s) => [p[0] + (q[0] - p[0]) * 0.45, s * q[1] * 0.45];
  for (let k = 0; k < 11; k++) {
    const [a0, a1] = [EDGE[k], EDGE[k + 1]];
    const from = k === 0 && nuchal ? 5 : a0;
    const w = saw(k);
    out.push({ kind: 'm', k, pts: [k === 0 && nuchal ? in5(1) : ring(a0), ring(from, 1), ...(w ? [ring(from + (a1 - from) * 0.72, 1 + w)] : []), ring(a1, 1), ring(a1)] });
  }
  const w = saw(11);
  out.push({ kind: 'm', k: 11, pts: [ring(169), ring(169, 1), ...(w ? [ring(174.5, 1 + w)] : []), ring(180, 1), ring(180)] });
  if (nuchal) out.push({ kind: 'n', mid: true, pts: [in5(-1), ring(-5, 1), ring(5, 1), in5(1), ring(0)] });
  return out;
}

/** 放射模様の甲羅：甲板の中心の淡い丸から、縁へ向かって色 a・b のくさびが交互に広がる。rays(sc) 本数、wide 明るい線の幅の割合 */
export function starShell(list, dome, { rays, wide = 0.3, light, dark, seam, up = 0.006, core = 0.2, hump = 0, shift = () => [0, 0] }) {
  const f = new Faces();
  for (const sc of list) for (const s of sc.mid ? [1] : [1, -1]) {
    const P = sc.pts.map(([x, z]) => [x, z * s]);
    const n = P.length;
    const [dx, dz] = shift(sc);
    const c = P.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n], [dx, dz * s]);
    const big = sc.kind === 'v' || sc.kind === 'c';
    const N = rays(sc);
    // 縁を一周する位置 0〜n（辺の番号＋割合）に、角と、くさびの境を並べる
    const cuts = P.map((_, i) => i);
    for (let i = 0; i < N; i++) for (const e of [-1, 1]) cuts.push((((i + 0.5 + (e * wide) / 2) * n) / N) % n);
    cuts.sort((a, b) => a - b);
    const on = (u) => { const i = Math.floor(u) % n; const w = u - Math.floor(u); const [a, b] = [P[i], P[(i + 1) % n]]; return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]; };
    const at = ([x, z], k, h) => dome(c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k).add(V(0, h, 0));
    const mid = at(c, 0, up * 1.25 + hump);
    const inner = up * 1.2 + hump * 0.9; // hump：甲板のまん中を盛り上げる高さ
    const flip = P.reduce((m, p, i) => m + p[0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * p[1], 0) > 0; // 面の向きは多角形の回り方から決める
    const tri = (a, b, k, hex) => (flip ? f.tri(a, k, b, hex) : f.tri(a, b, k, hex));
    for (let i = 0; i < cuts.length; i++) {
      const [u, v] = [cuts[i], i + 1 < cuts.length ? cuts[i + 1] : n];
      if (v - u < 1e-4) continue;
      const m = (((u + v) / 2) * N) / n;
      const lit = Math.abs((m % 1) - 0.5) < wide / 2;
      const hex = lit ? light : dark;
      const [a, b] = [on(u), on(v % n)];
      const h = hash3(u, c[0], c[1]);
      const tone = mix(hex, lit ? 0xfff0b0 : 0x000000, 0.14 * h);
      if (big) {
        tri(at(a, 1, 0), at(b, 1, 0), at(a, 0.93, up), seam);
        tri(at(b, 1, 0), at(b, 0.93, up), at(a, 0.93, up), seam);
        tri(at(a, 0.93, up), at(b, 0.93, up), at(a, core, inner), tone);
        tri(at(b, 0.93, up), at(b, core, inner), at(a, core, inner), tone);
        tri(at(a, core, inner), at(b, core, inner), mid, light);
      } else tri(at(a, 1, 0), at(b, 1, 0), at(c, 0, up * 0.7), tone);
    }
  }
  return f.build(true);
}

/** 甲羅の下：縁から腹甲の縁へ下がる面と、平らな腹甲。橋（脇）は腹甲の色、前後の開口は皮の色 */
export function bowl({ dome, cx, A, B, y0 }, { hex, skinHex, seam, plan = [0.88, 0.62], n = 16, up = 0 }) {
  const f = new Faces();
  const loop = Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * Math.PI * 2);
  const R = loop.map((a) => dome(Math.cos(a) * 0.96, Math.sin(a) * 0.96).add(V(0, -0.012, 0)));
  const P = loop.map((a) => V(cx + Math.cos(a) * A * plan[0], y0 + up * Math.abs(Math.cos(a)) ** 3, Math.sin(a) * B * plan[1]));
  const mid = V(cx, y0 + 0.001, 0);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a = loop[i] + Math.PI / n;
    const side = Math.abs(Math.sin(a)) > 0.72;
    const out = V(Math.cos(a), -0.6, Math.sin(a));
    const c = side ? hex : skinHex;
    f.tri(R[i], R[j], P[i], c, out);
    f.tri(R[j], P[j], P[i], c, out);
    f.tri(P[i], P[j], mid, i % 2 ? hex : mix(hex, seam, 0.35), V(0, -1, 0));
  }
  return f.build(true);
}

/** 縁甲板の裏：甲の縁から内へ折れ返る帯 */
export function brim(dome, hex, { n = 24, in: k = 0.93, down = 0.02 } = {}) {
  const f = new Faces();
  const P = Array.from({ length: n }, (_, i) => { const [x, z] = [Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)]; return [dome(x, z), dome(x * k, z * k).setY(dome(x, z).y - down), V(x, -0.8, z)]; });
  P.forEach(([a, b, out], i) => { const [c, d] = P[(i + 1) % n]; f.tri(a, c, b, pick(hex, i), out); f.tri(c, d, b, pick(hex, i), out); });
  return f.build(true);
}

/** 首と頭。path：[x, z, y] 甲羅の中の付け根 → 口先（座標そのまま）、R：[[割合, 半径 1/1000]]、head { L 首と頭の長さに対する割合, w, t, b, type } */
export function neckHead({ path, R, head, zones, eye, lipHex, n = 6, beak = null, nose = [0.95, 40] }) {
  const hs = 1 - head.L;
  const r = curve([...R, [hs, head.neck]]);
  const { S, on, mouth } = surface(pathFrame(path, undefined, false, true), [...R.map(([s]) => [s, trunk(r(s), r(s) * 0.98, r(s) * (head.wide ?? 1))]), [hs, trunk(head.neck, head.neck, head.neck * (head.wide ?? 1))], ...headKeys(hs, 1, head.w, head.t, head.b, head.type ?? 'beak', head.opt)]);
  const h = (k) => hs + head.L * k;
  const parts = [skin(S, [...span(0, hs, n), ...[0.1, 0.24, 0.4, 0.56, 0.72, 0.86, 0.95, 1].map(h)], zones({ hs, h }), { caps: [false, true] })];
  for (const q of [1, -1]) {
    parts.push(...eyeOn(on(h(eye.k), eye.deg, q), eye.r / 1000, eye));
    parts.push(pit(on(h(nose[0]), nose[1], q, 0.0002), (eye.r * 0.2) / 1000, eye.lid, 0x100c0a, 5));
  }
  parts.push(mouth([[1, 102], [h(0.94), 102], [h(0.8), 101], [h(0.62), 101], [h(0.44), 99], [h(0.32), 95]], head.w * 0.00007, lipHex, head.w * 0.00003));
  if (beak) { const p = on(h(0.985), 92, 1).p.setZ(path[path.length - 1][1]); parts.push(thorns([{ p, n: V(1, 0.1, 0), dir: V(0.1, -1, 0), len: beak.len, w: beak.w, hex: beak.hex }])); }
  return { parts, S, on, h, hs };
}

/** 柱のようなあし（リクガメ）。pts 付け根 → 足の裏、前面と外側に厚いうろこ、爪は短い蹄の形 */
export function column(pts, radii, side, { hex, scaleHex, nailHex, nails, scales = 8, size = 0.016 }) {
  const f = pts[pts.length - 1];
  const rf = Array.isArray(radii[radii.length - 1]) ? radii[radii.length - 1][0] : radii[radii.length - 1];
  const list = [];
  for (let k = 0; k < nails; k++) {
    const a = ((k - (nails - 1) / 2) * 34 * Math.PI) / 180;
    const d = V(Math.cos(a), 0, Math.sin(a) + side * 0.12).normalize();
    list.push({ p: V(f[0], rf * 0.36, f[2]).addScaledVector(d, rf * 0.84), n: V(0, 1, 0), dir: d.clone().add(V(0, -0.55, 0)), len: rf * 0.55, w: rf * 0.2, hex: nailHex });
  }
  const [k0, k1] = [pts[pts.length - 2], f];
  for (let k = 0; k < scales; k++) {
    const u = ((k % 4) + 0.6) / 4.6;
    const a = (((k >> 2) * 46 - 26 + (k % 2) * 20) * side * Math.PI) / 180;
    const d = V(Math.cos(a), 0, Math.sin(a));
    const p = V(k0[0] + (k1[0] - k0[0]) * u, k0[1] + (k1[1] - k0[1]) * u, k0[2] + (k1[2] - k0[2]) * u).addScaledVector(d, rf * 0.86);
    list.push({ p, n: d, dir: V(0, -1, 0).addScaledVector(d, 0.55), len: size * 1.15, w: size * 0.55, hex: typeof scaleHex === 'function' ? scaleHex(k) : scaleHex, flat: 0.6 });
  }
  return gaitLeg([pipe(pts, radii, hex, { steps: 6, seg: 8 }), thorns(list)], pts[0], f);
}

/** 尾：付け根から先へ細くなる管 */
export const tail = (pts, radii, hex, steps = 5, seg = 6) => pipe(pts, radii, hex, { steps, seg });
export { Faces, V, carapace, curve, hash3, leanLeg, mix, pipe, settle, smooth, span, thorns };
