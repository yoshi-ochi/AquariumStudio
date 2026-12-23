import { Mesh, both, lerp, mix, rand } from './kit.js';
import { skin, eyesOn, mouthOn } from './skin.js';
import { FIN } from '../../expedition/finTag.js';

const TAU = Math.PI * 2;

/**
 * 曲がった背骨に沿う魚の幼体（タツノオトシゴ・シードラゴン・チンアナゴ・シギウナギ・フクロウナギ・ミツマタヤリウオの仔魚など）。
 *   st [[x, y, 背の厚み, 腹の厚み, 半幅], …] 尾 → 口先 / c・z・s・d は skin.js / eye [t, v, 半径]・iris
 *   dorsal・anal [t0, t1, 高さ, 色]（背びれ・しりびれ） / tail [長さ, 高さ, 色] / leaf 皮弁 [[t, 背 1・腹 -1, 長さ, 幅, 色]] / spike 背のとげ [数, 長さ, 色] / pec 胸びれ [t, 長さ, 色]
 *   stalk 眼の柄 [長さ, 色]（眼はその先に付く） / bill 上下に開く細い顎 [長さ, 開き, 色] / lure 誘引突起 [長さ, 色]
 */
export function spine(c, S) {
  const m = new Mesh();
  const sk = skin(m, S.st, S, { sub: S.sub ?? 1, rows: S.rows ?? [0, 0.3, 0.68, 1], gap: 0.012 });
  const fin = (v, sg, [t0, t1, h, hex, n = 6], kind) => {
    const us = Array.from({ length: n + 1 }, (_, i) => i / n);
    const a = us.map((u) => sk.at(lerp(t0, t1, u), v, 1, -0.002));
    const b = us.map((u, i) => { const p = a[i]; const q = sk.seat(lerp(t0, t1, u)); const d = [p[0] - q[0], p[1] - q[1]]; const l = Math.hypot(...d) || 1; const k = h * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.08)) ** 0.5; return [p[0] + (d[0] / l) * k, p[1] + (d[1] / l) * k, 0]; });
    m.strip(a.map((p) => [p[0], p[1], 0]), b, hex, kind);
  };
  if (S.dorsal) fin(0, 1, S.dorsal, FIN.DORSAL);
  if (S.anal) fin(1, -1, S.anal, FIN.ANAL);
  if (S.tail) { const [L, H, hex] = S.tail; const [e, q] = [S.st[0], S.st[1]]; const a = Math.atan2(e[1] - q[1], e[0] - q[0]); const p = (u, w) => [e[0] + Math.cos(a) * u - Math.sin(a) * w, e[1] + Math.sin(a) * u + Math.cos(a) * w, 0]; m.strip([p(-0.01, 0.004), p(0, 0), p(-0.01, -0.004)], [p(L, H / 2), p(L * 0.8, 0), p(L, -H / 2)], hex, FIN.CAUDAL); }
  for (const [t, sg, len, wd, hex, side = 0] of S.leaf ?? []) for (const s of side ? [1, -1] : [1]) {
    const o = sk.at(t, sg > 0 ? 0 : 1, 1, -0.003);
    const q = sk.seat(t);
    const d = [o[0] - q[0], o[1] - q[1]];
    const l = Math.hypot(...d) || 1;
    const [ux, uy] = [d[0] / l, d[1] / l];
    const at = (u, w) => [o[0] + ux * len * u - uy * w - len * u * 0.35, o[1] + uy * len * u + ux * w, s * side * len * u * 0.5];
    m.strip([at(0, 0.004), at(0.55, wd * 0.5), at(1, wd * 0.12)], [at(0, -0.004), at(0.55, -wd * 0.5), at(1, -wd * 0.12)], hex);
  }
  if (S.spike) for (let i = 0; i < S.spike[0]; i++) { const t = lerp(0.3, 0.84, i / (S.spike[0] - 1)); const o = sk.at(t, 0.04, 1, -0.003); const q = sk.seat(t); m.cone([o[0], o[1], 0], [o[0] + (o[0] - q[0]) * S.spike[1], o[1] + (o[1] - q[1]) * S.spike[1], 0], 0.009, S.spike[2], 3); }
  if (S.pec) both((s) => { const o = sk.at(S.pec[0], 0.5, s, -0.003); const L = S.pec[1]; m.strip([[o[0], o[1] + L * 0.25, o[2]], [o[0], o[1] - L * 0.25, o[2]]], [[o[0] - L * 0.8, o[1] + L * 0.4, o[2] + s * L * 0.6], [o[0] - L * 0.8, o[1] - L * 0.4, o[2] + s * L * 0.6]], S.pec[2], FIN.PAIRED); });
  if (S.stalk) both((s) => {
    const o = sk.at(S.eye[0], S.eye[1], s, -0.002);
    const L = S.stalk[0];
    const pts = [0, 0.35, 0.7, 1].map((u) => [o[0] + L * u * 0.25, o[1] + L * 0.28 * Math.sin(u * 2.6), o[2] + s * L * u * 0.9]);
    m.tube(pts, [0.006, 0.0045, 0.0045, 0.006], S.stalk[1], { n: 3 });
    const e = pts.at(-1);
    m.ball(e, [S.eye[2] * 1.3, S.eye[2], S.eye[2]], (u, a) => (Math.cos(a) > 0.2 ? 0x101418 : S.iris ?? 0xb8c0c4), { n: 6, m: 4 });
  });
  else if (S.eye) eyesOn(m, sk, S.eye, { iris: S.iris ?? 0xc8b890, k: S.pk ?? 0.65 });
  if (S.bill) { const [L, g, hex] = S.bill; const e = S.st.at(-1); for (const s of [1, -1]) m.tube([0, 0.4, 0.75, 1].map((u) => [e[0] - 0.01 + L * u, e[1] + s * (0.004 + g * u ** 2.2), 0]), [0.009, 0.006, 0.004, 0.0015], hex, { n: 3, cap0: false }); }
  if (S.lure) { const e = sk.at(0.9, 0, 1); m.tube([[e[0], e[1], 0], [e[0] + S.lure[0] * 0.4, e[1] + S.lure[0] * 0.7, 0], [e[0] + S.lure[0] * 0.9, e[1] + S.lure[0] * 0.75, 0]], [0.004, 0.003, 0.002], S.c.at(0), { n: 3 }); m.ball([e[0] + S.lure[0] * 0.95, e[1] + S.lure[0] * 0.75, 0], [0.014, 0.014, 0.014], S.lure[1], { n: 5, m: 3 }); }
  if (S.mouth) mouthOn(m, sk, S.mouth[0], S.mouth[1], S.mouth[2] ?? 0x2a2220, 0.03);
  return { parts: [m.build()], mode: S.mode ?? 0, opacity: S.op ?? 1 };
}

/**
 * マンタの子とアカグツ（上から見て平たい魚）。span 体盤の半幅・len 体盤の長さ・thick 厚み / wing 1 で菱形の翼、0 で円盤 / c [背, 腹] / horn 頭のひれ [長さ, 色] / tail [長さ, 太さ] / d 点々 [[数, 半径, 色]] / patch 肩の斑 [[x, z, 前後の半径, 左右の半径, 色]]
 *   legs アカグツの歩くひれの色 / spine 縁のとげ [数, 長さ, 色] / eye [x, z, 半径]
 */
export function disc(c, S) {
  const m = new Mesh();
  const [top, belly, rim = top] = S.c;
  const N = 20;
  const W = S.span;
  const L = S.len2 ?? 0.24;
  const T = S.thick ?? 0.07;
  const edge = (i) => {
    const a = (i / N) * TAU;
    const [cx, sz] = [Math.cos(a), Math.sin(a)];
    if (!S.wing) return [cx * L, sz * W];
    const z = Math.sign(sz) * Math.abs(sz) ** 1.25 * W;
    const k = Math.abs(z) / W;
    return [(cx > 0 ? cx ** 0.8 * L * (1 - k * 0.55) + k * 0.02 : cx * L * (1 - k) ** 0.75) - k * k * L * 0.5, z];
  };
  const X = S.x ?? 0.16;
  const lay = (k, h) => Array.from({ length: N }, (_, i) => { const [x, z] = edge(i); const r = Math.abs(z * k) / W; return [X + x * k, h * (S.wing ? 1 - r * 0.7 : 1) + (S.wing ? r * r * 0.05 : 0), z * k]; });
  m.loft([lay(0.3, T), lay(0.62, T * 0.72), lay(1, 0)], (j) => (j === 1 && rim !== top ? mix(top, rim, 0.45) : top));
  m.loft([lay(1, 0), lay(0.6, -T * 0.4), lay(0.25, -T * 0.55)], belly, { cap0: false });
  const h = (x, z) => { const r = Math.min(1, Math.hypot((x - X) / L, z / W)); return (r < 0.3 ? T : r < 0.62 ? lerp(T, T * 0.72, (r - 0.3) / 0.32) : lerp(T * 0.72, 0, (r - 0.62) / 0.38)) * (S.wing ? 1 - (Math.abs(z) / W) * 0.7 : 1) + (S.wing ? (z / W) ** 2 * 0.05 : 0); };
  const blot = (x, z, rx, rz, hex) => { const p = (i) => { const a = (i / 7) * TAU; const [u, w] = [x + Math.cos(a) * rx, z + Math.sin(a) * rz]; return [u, h(u, w) + 0.006, w]; }; for (let i = 0; i < 7; i++) m.sheet([x, h(x, z) + 0.009, z], p(i), p(i + 1), hex); };
  for (const [x, z, rx, rz, hex] of S.patch ?? []) both((s) => blot(x, s * z, rx, rz, hex));
  for (const [n, r, hex] of S.d ?? []) for (let i = 0; i < n; i++) { const a = i * 2.4; const k = 0.25 + ((i * 0.37) % 1) * 0.5; blot(X + Math.cos(a) * L * k, Math.sin(a) * W * k, r * (0.8 + rand(i) * 0.4), r, hex); }
  if (S.horn) both((s) => m.tube([[X + L * 0.86, 0, s * 0.075], [X + L + S.horn[0] * 0.5, -0.008, s * 0.095], [X + L + S.horn[0], -0.012, s * 0.07]], [[0.03, 0.012], [0.024, 0.01], [0.01, 0.006]], S.horn[1], { n: 4, cap0: false }));
  const [tl, tw = 0.012] = S.tail;
  m.tube([[X - L * 0.8, 0.012, 0], [X - L - tl * 0.45, 0.008, 0], [X - L - tl, 0.004, 0]], [tw * 1.7, tw, tw * 0.2], top, { n: 5 });
  if (S.wing) { const x = X - L * 0.82; both((s) => m.sheet([x + 0.03, 0.02, s * 0.006], [x - 0.02, 0.018, s * 0.006], [x - 0.035, 0.05, 0], top)); }
  if (S.fan) m.strip([[X - L - tl * 0.9, 0.01, 0], [X - L - tl * 0.9, 0.0, 0]], [[X - L - tl * 1.25, 0.035, 0], [X - L - tl * 1.25, -0.03, 0]], S.fan, FIN.CAUDAL);
  if (S.legs) both((s) => { m.tube([[X - L * 0.55, 0, s * W * 0.72], [X - L * 0.75, -0.01, s * W * 1.12], [X - L * 0.5, -0.045, s * W * 1.3]], [[0.03, 0.02], [0.022, 0.016], [0.03, 0.008]], S.legs, { n: 4 }); m.tube([[X + L * 0.25, -T * 0.4, s * 0.05], [X + L * 0.3, -0.06, s * 0.09]], [0.016, 0.014], S.legs, { n: 4 }); });
  if (S.spine) for (let i = 0; i < S.spine[0]; i++) { const [x, z] = edge((i / S.spine[0]) * N); m.cone([X + x * 0.96, 0.004, z * 0.96], [X + x * (1 + S.spine[1]), 0.012, z * (1 + S.spine[1])], 0.012, S.spine[2], 3); }
  const [ex, ez, er] = S.eye;
  both((s) => { if (S.wing) m.eye([ex, 0.002, s * ez], [0.3, 0.25, s], er, { iris: 0x3a3c42 }); else { m.ball([ex, h(ex, ez) + er * 0.3, s * ez], [er, er, er], S.iris ?? 0xc8a060, { n: 6, m: 4 }); m.eye([ex + er * 0.3, h(ex, ez) + er * 0.75, s * (ez + er * 0.5)], [0.3, 0.7, s * 0.8], er * 0.7, { iris: 0x26221f }); } });
  return { parts: [m.build()], mode: S.wing ? 1 : 3 };
}

/** マンボウの稚魚：丸い体に太いとげが並ぶ金平糖の形。c [背, 体側, 腹] / spine とげの色 / fin ひれの色 */
export function puffstar(c, S) {
  const m = new Mesh();
  const [back, side, belly] = S.c;
  const [rx, ry, rz] = [0.3, 0.29, 0.19];
  const o = [0.06, 0, 0];
  m.ball(o, [rx, ry, rz], (j) => (j === 0 ? back : j > 2 ? belly : side), { n: 10, m: 5 });
  const on = (a, b, k = 1) => [o[0] + Math.cos(a) * Math.cos(b) * rx * k, o[1] + Math.sin(a) * Math.cos(b) * ry * k, Math.sin(b) * rz * k];
  for (let i = 0; i < 13; i++) { const a = 0.35 + (i / 13) * TAU; if (Math.abs(Math.sin(a / 2)) < 0.24) continue; m.cone(on(a, 0, 0.93), on(a, 0, 1.38), 0.042, S.spine, 4); }
  both((s) => { for (const [a, b] of [[0.9, 0.6], [2.1, 0.55], [3.3, 0.5], [4.5, 0.6], [5.5, 0.6], [2.8, 1.05]]) m.cone(on(a, b * s, 0.9), on(a, b * s, 1.42), 0.036, S.spine, 4); });
  both((s) => {
    const p = on(0.35, s * 0.72, 0.99);
    m.eye(p, [0.45, 0.2, s], 0.052, { iris: S.iris, sides: 8 });
    const q = on(-0.5, s * 1.0, 0.96);
    m.strip([[q[0], q[1] + 0.05, q[2]], [q[0], q[1] - 0.04, q[2]]], [[q[0] - 0.13, q[1] + 0.07, q[2] + s * 0.09], [q[0] - 0.12, q[1] - 0.06, q[2] + s * 0.09]], S.fin, FIN.PAIRED);
  });
  const fin = (x, y, dx, dy, w, kind) => m.strip([[x + w, y, 0], [x - w, y, 0]], [[x + dx + w * 0.5, y + dy, 0], [x + dx - w * 0.6, y + dy * 0.85, 0]], S.fin, kind);
  fin(-0.14, 0.2, -0.09, 0.15, 0.05, FIN.DORSAL);
  fin(-0.14, -0.2, -0.09, -0.15, 0.05, FIN.ANAL);
  m.strip([[-0.22, 0.06, 0], [-0.235, 0, 0], [-0.22, -0.06, 0]], [[-0.36, 0.09, 0], [-0.38, 0, 0], [-0.36, -0.09, 0]], S.fin, FIN.CAUDAL);
  m.ball([o[0] + rx * 0.99, -0.02, 0], [0.018, 0.024, 0.022], 0x7a8688, { n: 5, m: 3 });
  return { parts: [m.build()], mode: 0 };
}
