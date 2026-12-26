import { Mesh, both, lerp, mix, rand } from './kit.js';
import { LIMB, POSE_MODE } from '../../expedition/creaturePose.js';

const TAU = Math.PI * 2;
const legKind = (s, i) => ((i % 2 === 0) === (s > 0) ? LIMB.LEG : LIMB.LEG_R);
/** 甲・腹の輪：背が丸く腹が平たい断面 */
const ring = (x, y, up, dn, w, n = 8) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [x, y + Math.cos(a) * (Math.cos(a) > 0 ? up : dn), Math.sin(a) * w]; });
const joint = (m, pts, r, hex, k, n = 3) => m.tube(pts, r, hex, { n, k, cap0: false });

/** はさみ：掌と2本の指。o 手首、d 向き [x, y, z]、L 長さ、w 太さ */
function claw(m, o, d, L, w, hex, tip = hex, k = 0) {
  const l = Math.hypot(...d);
  const u = d.map((v) => v / l);
  const side = [-u[2], 0, u[0]];
  const at = (a, b, c = 0) => [o[0] + u[0] * a + side[0] * b, o[1] + u[1] * a + c, o[2] + u[2] * a + side[2] * b];
  m.tube([at(0, 0), at(L * 0.28, 0), at(L * 0.55, 0)], [w * 0.4, [w * 0.62, w], [w * 0.5, w * 0.8]], hex, { n: 5, k, tag: () => 1 });
  m.cone(at(L * 0.48, w * 0.4), at(L, w * 0.18), [w * 0.42, w * 0.42], tip, 4, k, 1, 1);
  m.cone(at(L * 0.48, -w * 0.45), at(L * 0.94, -w * 0.2), [w * 0.3, w * 0.3], tip, 4, k, 1, 1);
}

/**
 * エビ・ザリガニ・シャコの稚エビ。c [体, 帯, 脚] / bands 帯のある節 [0〜6]（0 甲の前・1 甲の後ろ・2〜6 腹の節） / size 甲の太さ / flat 平たさ（セミエビ・ウチワエビ）
 *   claw [長さ, 太さ, 色, 右の倍率] / ant 触角の長さ・antHex / hump 腹の曲がり / legs 脚の対の数・legR 太さ / eye 半径・eyeHex・stalk / plate 頭の前の板 [長さ, 幅, 色] / fan 尾扇の色
 *   ros 額角の長さ / d 斑 [[数, 半径, 色]] / op / raptor シャコの捕脚の色 / swim 腹肢の色（泳ぐエビ）
 */
export function shrimp(c, S) {
  const m = new Mesh();
  const [body, band = body, legHex = body] = [S.c].flat();
  const R = S.size ?? 0.075;
  const F = S.flat ?? 1; // 1 で円、大きいほど平たい
  const y0 = S.y ?? 0.13;
  const hump = S.hump ?? 0.03;
  const [w, h] = [R * F ** 0.6, R / F ** 0.6];
  const xs = [0.3, 0.24, 0.13, 0.0, -0.09, -0.17, -0.25, -0.33, -0.39];
  const ys = [0, 0.004, 0.01, 0.012, 0.5 * hump, hump, hump * 0.7, -hump * 0.2, -hump * 1.1].map((v) => y0 + v);
  const rs = [0.42, 0.8, 1.04, 1.02, 0.9, 0.84, 0.74, 0.6, 0.42];
  const on = new Set(S.bands ?? []);
  m.loft(xs.map((x, i) => ring(x, ys[i], h * rs[i] * 1.05, h * rs[i] * 0.85, w * rs[i])), (j, i) => {
    const seg = j < 2 ? 0 : j < 3 ? 1 : j - 1;
    const hex = on.has(seg) ? band : body;
    return i === 3 || i === 4 ? mix(hex, S.belly ?? 0xffffff, 0.25) : j > 3 && (i === 0 || i === 7) && j % 2 ? mix(hex, 0x000000, 0.08) : hex;
  });
  // 尾扇
  const [tx, ty] = [xs.at(-1), ys.at(-1)];
  const fan = S.fan ?? (on.has(6) ? band : legHex);
  const fw = S.fanW ?? 1;
  const pts = [-1, -0.55, 0, 0.55, 1].map((s) => [tx - 0.115 * (1 - Math.abs(s) * 0.35), ty - 0.02 - hump * 0.5, s * 0.095 * fw]);
  for (let i = 0; i < 4; i++) m.sheet([tx + 0.02, ty, (i - 1.5) * R * 0.3], pts[i], pts[i + 1], i % 3 === 0 ? mix(fan, 0xffffff, 0.12) : fan);
  // 額角・板
  if (S.ros) m.cone([0.27, y0 + h * 0.55, 0], [0.29 + S.ros, y0 + h * 0.75, 0], [0.012, 0.018], body, 3);
  if (S.plate) { const [pl, pw, ph] = S.plate; both((s) => m.strip([[0.27, y0 + 0.01, s * 0.005], [0.27, y0 + 0.01, s * w * 0.75]], [[0.29 + pl, y0 - 0.005, s * 0.02], [0.27 + pl * 0.75, y0 - 0.005, s * pw]], ph ?? body)); both((s) => m.sheet([0.27, y0 + 0.01, s * w * 0.75], [0.27 + pl * 0.75, y0 - 0.005, s * pw], [0.2, y0, s * pw * 0.9], ph ?? body)); }
  // 目
  const er = S.eye ?? 0.024;
  both((s) => {
    const o = [0.285, y0 + h * 0.62 + (S.stalk ?? 0), s * w * (S.eyeZ ?? 0.62)];
    if (S.stalk) joint(m, [[0.265, y0 + h * 0.3, s * w * 0.35], o], [er * 0.6, er * 0.5], body, 0);
    m.ball(o, [er, er, er], S.eyeHex ?? 0x14161c, { n: 6, m: 4 });
    m.tri([o[0] + er * 0.5, o[1] + er * 0.62, o[2] + s * er * 0.75], [o[0] + er * 0.1, o[1] + er * 0.62, o[2] + s * er * 0.95], [o[0] + er * 0.3, o[1] + er * 0.95, o[2] + s * er * 0.6], 0xffffff);
  });
  // 触角
  const al = S.ant ?? 0.45;
  if (al) both((s) => { m.tube([[0.29, y0, s * w * 0.35], [0.29 + al * 0.4, y0 + 0.09 + al * 0.12, s * (w + al * 0.18)], [0.29 + al * (S.antBack ? 0.1 : 0.85), y0 + 0.1 + al * 0.2, s * (w + al * 0.5)]], [S.antR ?? 0.009, 0.005, 0.0015], S.antHex ?? legHex, { n: 3 }); m.cone([0.3, y0 + 0.01, s * 0.014], [0.3 + Math.min(0.16, al * 0.5), y0 + 0.07, s * 0.04], 0.005, S.antHex ?? legHex, 3); });
  // 歩く脚
  const n = S.legs ?? 4;
  const lr = S.legR ?? 0.0085;
  for (let i = 0; i < n; i++) both((s) => {
    const x = lerp(0.17, -0.01, i / Math.max(1, n - 1));
    const k = legKind(s, i);
    const out = (S.reach ?? 0.17) * (0.9 + 0.1 * Math.sin(i * 2));
    joint(m, [[x, y0 - h * 0.45, s * w * 0.6], [x + 0.02 - i * 0.012, y0 * 0.95, s * (w * 0.6 + out * 0.55)], [x + 0.03 - i * 0.025, 0, s * (w * 0.6 + out)]], [lr, lr * 0.9, lr * 0.35], (j) => (S.legBand && j === 1 ? S.legBand : legHex), k);
  });
  // はさみ
  if (S.claw) both((s) => {
    const [cl, cw, chex = legHex, right = 1] = S.claw;
    const q = s < 0 ? right : 1;
    const o = [0.31, y0 * 0.8, s * (w + 0.075)];
    joint(m, [[0.2, y0 - h * 0.4, s * w * 0.6], [0.23, y0 * 0.95, s * (w + 0.09)], o], [lr * 1.5, lr * 1.6, lr * 1.6], S.armHex ?? legHex, 0, 4);
    claw(m, o, [1, S.clawUp ?? 0.05, -s * 0.12], cl * q, cw * q, chex, S.clawTip ?? chex);
  });
  if (S.raptor) both((s) => { joint(m, [[0.24, y0 - h * 0.3, s * w * 0.7], [0.36, y0 * 0.75, s * (w + 0.03)], [0.27, y0 * 0.62, s * (w + 0.05)]], [0.012, 0.024, 0.016], S.raptor, 0, 5); m.sheet([0.27, y0 + h * 0.2, s * w * 0.4], [0.37, y0 + 0.02, s * (w + 0.02)], [0.36, y0 + 0.02, s * (w + 0.08)], S.scale ?? S.raptor); });
  // 腹肢（泳ぐ脚）
  for (let i = 0; i < 5; i++) both((s) => { const x = lerp(-0.05, -0.31, i / 4); const y = lerp(ys[4], ys[7], i / 4) - h * 0.55; m.sheet([x + 0.012, y, s * w * 0.42], [x - 0.012, y, s * w * 0.42], [x + 0.015, y - (S.swim ? 0.065 : 0.035), s * w * 0.55], S.swim ?? legHex); });
  for (const [cnt, r, hex] of S.d ?? []) for (let i = 0; i < cnt; i++) {
    const u = 0.4 + ((i * 0.618) % 1) * 6.4;
    const j = Math.floor(u);
    const [x, y, q] = [lerp(xs[j], xs[j + 1], u - j), lerp(ys[j], ys[j + 1], u - j), lerp(rs[j], rs[j + 1], u - j)];
    const a = (rand(i, 3) - 0.5) * 2.6;
    m.ball([x, y + Math.cos(a) * h * q * 1.0, Math.sin(a) * w * q * 0.98], [r, r * 0.5, r], hex, { n: 5, m: 2 });
  }
  return { parts: [m.build()], mode: S.mode ?? (S.swim ? 0 : POSE_MODE.stilt), opacity: S.op ?? 1 };
}

/**
 * 稚ガニ。w 甲の半幅・l 甲の半長・h 厚み・y 甲の高さ / c [甲, 腹, 脚] / reach 脚の長さ・legs 脚の対 / claw [長さ, 太さ, 色, 右の倍率] / spine 甲のとげ [数, 長さ, 色]
 *   front 額の形（tri 三角・round 丸・sq 四角） / stalk 目の柄 / hair 毛の色 / d 斑 / legBand / shell 背負う貝殻の色 [殻, 筋]（ヤドカリ） / tail 腹部をのばす（コシオリエビ・タラバ）
 */
export function crab(c, S) {
  const m = new Mesh();
  const [top, belly = top, legHex = top] = [S.c].flat();
  const [w, l, h] = [S.w ?? 0.2, S.l ?? 0.17, S.h ?? 0.09];
  const y = S.y ?? 0.17;
  const N = 12;
  const shape = (a) => {
    const [cx, sz] = [Math.cos(a), Math.sin(a)];
    if (S.front === 'tri') return [cx > 0 ? l * cx * (1.1 + 0.25 * cx ** 3) : l * cx * 0.95, w * sz * (cx > 0 ? 1 - cx * 0.35 : 1)];
    if (S.front === 'sq') return [l * Math.sign(cx) * Math.abs(cx) ** 0.55, w * Math.sign(sz) * Math.abs(sz) ** 0.6];
    return [l * cx, w * sz];
  };
  const o = [S.shell ? 0.1 : 0, 0];
  const lay = (k, dy) => Array.from({ length: N }, (_, i) => { const [x, z] = shape((i / N) * TAU); return [o[0] + x * k, y + dy, z * k]; });
  m.loft([lay(0.45, h * 0.95), lay(0.82, h * 0.6), lay(1, 0), lay(0.78, -h * 0.5)], (j, i) => (j === 2 ? belly : S.top2 && j === 0 ? S.top2 : top));
  for (const [n, r, hex] of S.d ?? []) for (let i = 0; i < n; i++) { const a = i * 2.4; const k = 0.2 + ((i * 0.37) % 1) * 0.6; const [x, z] = shape(a); m.ball([o[0] + x * k, y + h * (k < 0.45 ? 0.97 : lerp(0.97, 0.6, (k - 0.45) / 0.37)), z * k], [r, r * 0.45, r], hex, { n: 5, m: 2 }); }
  if (S.spine) { const [n, len, hex = top] = S.spine; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.2; const [x, z] = shape(a); m.cone([o[0] + x * 0.93, y + h * 0.15, z * 0.93], [o[0] + x * (0.95 + len / l), y + h * 0.35, z * (0.95 + len / w)], 0.018, hex, 3); if (i % 2) m.cone([o[0] + x * 0.5, y + h * 0.85, z * 0.5], [o[0] + x * 0.56, y + h * 0.9 + len, z * 0.56], 0.018, hex, 3); } }
  if (S.hair) for (let i = 0; i < 26; i++) { const a = i * 2.4; const k = 0.25 + ((i * 0.41) % 1) * 0.7; const [x, z] = shape(a); const p = [o[0] + x * k, y + h * (1 - k * k) * 0.9 + 0.01, z * k]; m.cone(p, [p[0] + 0.012, p[1] + 0.03, p[2] * 1.04], 0.006, S.hair, 3); }
  if (S.ros) m.cone([o[0] + l * 0.95, y + 0.01, 0], [o[0] + l + S.ros, y + 0.02, 0], [0.012, 0.022], top, 3);
  if (S.crown) S.crown.forEach(([x, z, up, hex]) => m.cone([o[0] + x, y + h * 0.6, z], [o[0] + x + 0.02, y + h * 0.6 + up, z * 1.1], 0.03, hex, 4));
  // 目
  const er = S.eye ?? 0.026;
  const st = S.stalk ?? 0.03;
  both((s) => { const b = [o[0] + l * 0.86, y + h * 0.25, s * w * (S.eyeZ ?? 0.3)]; const t = [b[0] + 0.02, b[1] + st + er * 0.6, b[2] * 1.12]; joint(m, [b, t], [er * 0.5, er * 0.45], S.stalkHex ?? top, 0); m.ball(t, [er, er * (S.eyeTall ?? 1), er], S.eyeHex ?? 0x14161c, { n: 6, m: 4 }); m.tri([t[0] + er * 0.6, t[1] + er * 0.4, t[2] + s * er * 0.6], [t[0] + er * 0.8, t[1] + er * 0.4, t[2] + s * er * 0.2], [t[0] + er * 0.6, t[1] + er * 0.85, t[2] + s * er * 0.35], 0xffffff); });
  // 脚
  const n = S.legs ?? 4;
  const lr = S.legR ?? 0.016;
  const R = S.reach ?? 0.26;
  for (let i = 0; i < n; i++) both((s) => {
    const a = lerp(S.fan0 ?? 1.05, S.fan1 ?? 2.35, i / Math.max(1, n - 1));
    const [x, z] = shape(a);
    const d = [Math.cos(a) * 0.75, Math.sin(a)];
    const at = (q, yy) => [o[0] + x * 0.8 + d[0] * q, yy, s * (z * 0.8 + d[1] * q)];
    const L = R * (i === n - 1 ? S.last ?? 0.85 : 1);
    const pts = [at(0, y - h * 0.1), at(L * 0.45, y + (S.knee ?? 0.07)), at(L * 0.8, y * 0.55), at(L * 1.0, 0)];
    joint(m, pts, [lr, lr * 1.05, lr * 0.75, lr * 0.2], (j) => (S.legBand && j % 2 ? S.legBand : legHex), legKind(s, i), 4);
  });
  if (S.claw) both((s) => {
    const [cl, cw, hex = legHex, right = 1] = S.claw;
    const q = s < 0 ? right : 1;
    const e = [o[0] + l * 0.8, y * 0.95, s * (w + 0.05)];
    const wrist = [o[0] + l + 0.05, y * (S.clawY ?? 0.75), s * (w * 0.75 + 0.02)];
    joint(m, [[o[0] + l * 0.55, y, s * w * 0.62], e, wrist], [lr * 1.1, lr * 1.35, lr * 1.2], S.armHex ?? legHex, 0, 4);
    claw(m, wrist, [1, S.clawUp ?? 0, -s * (S.clawIn ?? 0.55)], cl * q, cw * q, s < 0 && S.bigHex ? S.bigHex : hex, S.clawTip ?? hex);
    if (S.pom) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const t = [wrist[0] + cl * 0.9, wrist[1], wrist[2] - s * cl * 0.5]; m.cone(t, [t[0] + 0.05 + Math.cos(a) * 0.05, t[1] + Math.sin(a) * 0.07 + 0.03, t[2] + Math.cos(a) * 0.05], 0.013, S.pom, 3); }
  });
  if (S.ant) both((s) => m.tube([[o[0] + l, y + h * 0.2, s * 0.03], [o[0] + l + S.ant * 0.5, y + 0.08, s * (0.06 + S.ant * 0.2)], [o[0] + l + S.ant, y + 0.05, s * (0.08 + S.ant * 0.5)]], [0.008, 0.005, 0.0015], S.antHex ?? legHex, { n: 3 }));
  if (S.tail) m.loft([0, 0.5, 1].map((u) => ring(o[0] - l * 0.85 - u * S.tail, y - u * 0.02, h * (0.75 - u * 0.4), h * 0.4, w * (0.62 - u * 0.2), 6)), (j) => (j % 2 ? belly : top));
  if (S.shell) {
    // 巻貝の殻：口を前に、らせんの先を後ろ上へ
    const [sh, line] = S.shell;
    const K = 13;
    const rings = Array.from({ length: K }, (_, j) => { const u = j / (K - 1); const th = u * TAU * 1.9; const r = 0.19 * (1 - u) ** 1.15 + 0.008; const q = 0.075 * (1 - u); const cen = [-0.02 - u * 0.36, y + 0.09 + u * 0.12 + Math.cos(th) * q, Math.sin(th) * q]; return Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * TAU; return [cen[0] - Math.sin(a) * r * 0.25, cen[1] + Math.cos(a) * r, cen[2] + Math.sin(a) * r]; }); });
    m.loft(rings, (j, i) => ((j + i) % 4 === 0 ? line : sh));
  }
  const g = m.build();
  return { parts: [g], mode: S.mode ?? POSE_MODE.scuttle };
}

/** グソクムシ類の子（マンカ）。c [背, 節の境, 脚] / segs 節の数 */
export function isopod(c, S) {
  const m = new Mesh();
  const [top, line, legHex] = S.c;
  const n = 11;
  const at = (u) => { const w = 0.17 * Math.sin(Math.PI * (0.13 + u * 0.8)) ** 0.55; return ring(0.44 - u * 0.78, 0.09, 0.115 * Math.sin(Math.PI * (0.12 + u * 0.8)) ** 0.6, 0.035, w); };
  const rings = [];
  for (let i = 0; i < n; i++) rings.push(at(i / n), at((i + 0.82) / n));
  m.loft(rings, (j, i) => (i === 3 || i === 4 ? legHex : j % 2 ? line : top));
  m.strip([[-0.33, 0.1, -0.1], [-0.33, 0.13, 0], [-0.33, 0.1, 0.1]], [[-0.47, 0.05, -0.08], [-0.5, 0.06, 0], [-0.47, 0.05, 0.08]], top);
  both((s) => { m.sheet([-0.34, 0.08, s * 0.1], [-0.36, 0.07, s * 0.06], [-0.46, 0.03, s * 0.15], line); m.eye([0.4, 0.115, s * 0.085], [0.7, 0.35, s * 0.8], 0.036, { iris: 0x3a3a42, pupil: S.eyeHex ?? 0xbfc6cc, k: 0.8 }); m.tube([[0.42, 0.08, s * 0.04], [0.48, 0.05, s * 0.12], [0.4, 0.03, s * 0.24]], [0.01, 0.006, 0.002], legHex, { n: 3 }); });
  for (let i = 0; i < 6; i++) both((s) => joint(m, [[0.3 - i * 0.075, 0.07, s * 0.1], [0.31 - i * 0.08, 0.055, s * 0.19], [0.3 - i * 0.09, 0, s * 0.215]], [0.012, 0.011, 0.004], legHex, legKind(s, i)));
  return { parts: [m.build()], mode: POSE_MODE.stilt };
}

/** カブトガニの幼生（1〜2齢）：丸い頭胸甲と、縁に棘の並ぶ短い腹甲、まだ短い尾。c [甲, 縁, 脚]・tail 尾の長さ */
export function horseshoe(c, S) {
  const m = new Mesh();
  const [top, rim, legHex] = S.c;
  const N = 14;
  const disc = (k, y) => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; const x = Math.cos(a); return [0.13 + (x > 0 ? x * 0.36 : x * 0.2 + (Math.abs(Math.sin(a)) > 0.75 ? -0.06 : 0)) * k, y, Math.sin(a) * 0.42 * k]; });
  m.loft([disc(0.4, 0.2), disc(0.78, 0.14), disc(1, 0.03)], (j) => (j ? top : mix(top, 0xffffff, 0.14)), { cap1: false });
  m.loft([disc(1, 0.03), disc(0.9, 0.02), disc(0.75, 0.05)], (j) => (j ? legHex : rim), { cap1: false });
  const tail = (k, y) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return [-0.2 + Math.cos(a) * 0.17 * k, y, Math.sin(a) * 0.27 * k * (Math.cos(a) < 0 ? 0.72 : 1)]; });
  m.loft([tail(0.35, 0.13), tail(0.8, 0.09), tail(1, 0.03)], (j) => (j ? rim : top));
  both((s) => { for (let i = 0; i < 6; i++) m.cone([-0.1 - i * 0.045, 0.035, s * (0.26 - i * 0.022)], [-0.16 - i * 0.05, 0.03, s * (0.33 - i * 0.022)], 0.012, rim, 3); m.eye([0.16, 0.176, s * 0.25], [0.1, 0.8, s * 0.6], 0.034, { iris: 0x4a3a2a }); m.strip([[0.38, 0.12, s * 0.12], [0.2, 0.196, s * 0.17], [0.0, 0.17, s * 0.21]], [[0.38, 0.122, s * 0.135], [0.2, 0.198, s * 0.195], [0.0, 0.168, s * 0.235]], rim); for (let i = 0; i < 4; i++) joint(m, [[0.22 - i * 0.07, 0.05, s * 0.08], [0.24 - i * 0.08, 0.04, s * 0.2], [0.23 - i * 0.09, 0, s * 0.26]], [0.013, 0.011, 0.004], legHex, 0); });
  m.strip([[0.4, 0.13, 0.009], [0.28, 0.21, 0.012], [0.02, 0.212, 0.012]], [[0.4, 0.13, -0.009], [0.28, 0.21, -0.012], [0.02, 0.212, -0.012]], rim);
  m.cone([-0.34, 0.06, 0], [-0.34 - (S.tail ?? 0.14), 0.05, 0], 0.03, rim, 4);
  return { parts: [m.build()], mode: 3 };
}
