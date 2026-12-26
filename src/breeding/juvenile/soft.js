import { Mesh, both, clamp, lerp, mix, rand } from './kit.js';
import { FIN } from '../../expedition/finTag.js';

const TAU = Math.PI * 2;

/**
 * クラゲの幼体。S.type：ephyra エフィラ（縁弁のある星形）/ medusa 稚クラゲ / box 箱形 / float 浮き
 *   c [傘, 縁, 中央] / lobes 縁弁の数 / tents 触手 [数, 長さ, 色] / arms 口腕 [数, 長さ, 幅, 色] / h 傘の高さ / gut 胃の色 / rim 縁の点の色 / d 水玉 [数, 半径, 色]
 */
export function jelly(c, S) {
  const m = new Mesh();
  const core = new Mesh(); // 透けない中身（胃・口柄）は同じ入れ物に足す
  const [top, edge = top, mid = edge] = [S.c].flat();
  const tent = (a, r, y, len, w, hex, wob = 0.04) => {
    const pts = [0, 0.33, 0.66, 1].map((v) => [Math.cos(a) * (r - v * 0.05) + Math.sin(v * 6 + a * 3) * wob * v, y - v * len, Math.sin(a) * (r - v * 0.05) + Math.cos(v * 5 + a * 2) * wob * v]);
    m.tube(pts, [w, w * 0.8, w * 0.55, w * 0.15], hex, { n: 3, cap0: false });
  };
  if (S.type === 'ephyra') {
    const n = S.lobes ?? 8;
    const h = S.h ?? 0.1;
    // 中央の円盤（低い山）→ 縁弁の付け根 → 二股の先
    const ring = (r, y, off = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = ((i + off) / (n * 2)) * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
    const [r1, r2] = [ring(0.13, h), ring(0.25, h * 0.55)];
    for (let i = 0; i < n * 2; i++) {
      const j = (i + 1) % (n * 2);
      m.sheet([0, h * 1.15, 0], r1[i], r1[j], mid);
      m.sheet(r1[i], r1[j], r2[i], top);
      m.sheet(r1[j], r2[j], r2[i], top);
    }
    const cut = S.cut ?? 0.55; // 二股の深さ
    for (let i = 0; i < n; i++) {
      const a = ((i * 2 + 0.5) / (n * 2)) * TAU;
      const at = (r, da, y) => [Math.cos(a + da) * r, y, Math.sin(a + da) * r];
      const w = (TAU / n) * 0.5;
      const b = [r2[i * 2], r2[(i * 2 + 1) % (n * 2)]];
      const [l, r] = [at(0.39, -w * 0.5, h * 0.12), at(0.39, w * 0.5, h * 0.12)];
      m.sheet(b[0], b[1], l, edge); m.sheet(b[1], r, l, edge);
      const notch = at(0.5 - 0.11 * cut * 1.4, 0, -h * 0.25);
      m.sheet(l, notch, at(0.5, -w * 0.34, -h * 0.5), edge); m.sheet(r, at(0.5, w * 0.34, -h * 0.5), notch, edge); m.sheet(l, r, notch, edge);
      if (S.rim) core.ball(at(0.41, 0, -h * 0.1), [0.014, 0.014, 0.014], S.rim, { n: 4, m: 2 });
    }
    // 口柄（十字）と、伸び始めた口腕
    const L = S.stalk ?? 0.14;
    core.tube([[0, h * 0.9, 0], [0, h * 0.9 - L * 0.5, 0], [0, h * 0.9 - L, 0]], [0.06, 0.045, 0.055], S.gut ?? mid, { n: 4 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; m.sheet([0, h * 0.9 - L * 0.7, 0], [Math.cos(a) * 0.05, h - L * 1.2, Math.sin(a) * 0.05], [Math.cos(a) * 0.09, h - L * 1.5, Math.sin(a) * 0.09], S.gut ?? mid); }
  } else if (S.type === 'box') {
    const prof = [[0.02, 0.4], [0.2, 0.39], [0.29, 0.28], [0.31, 0], [0.28, -0.24]];
    const rings = prof.map(([r, y]) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU + TAU / 8; const k = i % 2 ? 0.8 : 1.04; return [Math.cos(a) * r * k, y, Math.sin(a) * r * k]; }));
    m.loft(rings, (j) => (j > 2 ? edge : top), { cap1: false });
    core.tube([[0, 0.3, 0], [0, 0.1, 0]], [0.06, 0.025], S.gut ?? mid, { n: 4 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 8; tent(a, 0.3, -0.22, S.tents?.[1] ?? 0.5, 0.022, S.tents?.[2] ?? edge); }
  } else if (S.type === 'float') {
    m.tube([[-0.24, 0.2, 0], [-0.14, 0.24, 0], [0.02, 0.26, 0], [0.17, 0.23, 0], [0.26, 0.17, 0]], [0.02, 0.1, 0.13, 0.09, 0.015], (j, i) => (i < 3 ? top : edge), { n: 6 });
    m.strip([[-0.12, 0.33, 0], [0, 0.38, 0], [0.12, 0.32, 0]], [[-0.14, 0.36, 0], [0, 0.44, 0], [0.13, 0.36, 0]], S.crest ?? mid);
    for (let i = 0; i < 4; i++) core.ball([-0.08 + i * 0.05, 0.11 - (i % 2) * 0.02, (i % 2 ? 1 : -1) * 0.02], [0.035, 0.05, 0.035], mid, { n: 5, m: 3 });
    tent(0, 0.02, 0.1, 0.75, 0.02, S.tents?.[2] ?? mid, 0.05);
    tent(2, 0.05, 0.1, 0.36, 0.015, S.tents?.[2] ?? mid, 0.05);
  } else {
    const n = S.sides ?? 12;
    const H = S.h ?? 0.34;
    const R = S.r ?? 0.5;
    const rings = [0.25, 0.55, 0.82, 1].map((v) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU;
      const p = v * Math.PI * 0.53;
      const wave = v === 1 ? 1 - (i % 2) * (S.wave ?? 0.07) : 1;
      return [Math.cos(a) * R * Math.sin(p) * wave, H * Math.cos(p) - (v === 1 ? (i % 2) * 0.02 : 0), Math.sin(a) * R * Math.sin(p) * wave];
    }));
    for (let i = 0; i < n; i++) m.sheet([0, H, 0], rings[0][i], rings[0][(i + 1) % n], S.cap ?? top);
    m.loft(rings, (j, i) => (S.stripe && i % (S.stripe[1] ?? 2) === 0 ? S.stripe[0] : j === 2 ? edge : top), { cap0: false, cap1: false });
    if (S.d) for (let i = 0; i < S.d[0]; i++) { const [a, v] = [i * 2.4, 0.3 + ((i * 0.37) % 1) * 0.5]; const p = v * Math.PI * 0.53; const o = [Math.cos(a) * R * Math.sin(p) * 1.01, H * Math.cos(p) * 1.02 + 0.004, Math.sin(a) * R * Math.sin(p) * 1.01]; m.ball(o, [S.d[1], S.d[1] * 0.5, S.d[1]], S.d[2], { n: 5, m: 2 }); }
    if (S.gut) core.ball([0, H * 0.45, 0], [S.gutR ?? 0.13, (S.gutR ?? 0.13) * 0.9, S.gutR ?? 0.13], S.gut, { n: 6, m: 4 });
    const [an = 0, al = 0.3, aw = 0.05, ah = mid] = S.arms ?? [];
    for (let i = 0; i < an; i++) {
      const a = (i / an) * TAU + 0.3;
      const rows = [0, 0.35, 0.7, 1].map((v) => { const r = 0.06 + v * (S.spread ?? 0.04); const w = aw * (S.club ? 0.5 + v : 1 - v * 0.8); const s = Math.sin(v * 7 + i) * 0.03 * v; return [[Math.cos(a) * r - Math.sin(a) * (w + s), H * 0.35 - v * al, Math.sin(a) * r + Math.cos(a) * (w + s)], [Math.cos(a) * r + Math.sin(a) * (w - s), H * 0.35 - v * al, Math.sin(a) * r - Math.cos(a) * (w - s)]]; });
      if (S.club) core.tube(rows.map(([p, q]) => p.map((v, k) => (v + q[k]) / 2)), [aw * 0.5, aw * 0.9, aw, aw * 0.5], ah, { n: 4 });
      else m.strip(rows.map((r) => r[0]), rows.map((r) => r[1]), ah);
    }
    const [tn = 0, tl = 0.4, th = edge] = S.tents ?? [];
    for (let i = 0; i < tn; i++) tent((i / tn) * TAU + 0.15, R * 0.93, -0.03, tl * (0.85 + rand(i) * 0.3), S.tw ?? 0.011, th);
    if (S.rim) for (let i = 0; i < (tn || 8); i++) { const a = (i / (tn || 8)) * TAU + 0.15; core.ball([Math.cos(a) * R * 0.97, -0.02, Math.sin(a) * R * 0.97], [0.02, 0.02, 0.02], S.rim, { n: 4, m: 2 }); }
  }
  return { parts: [m.build(), core.build()], mode: 2, opacity: S.op ?? 0.84 };
}

/**
 * イカ・タコの幼体。頭と腕が +X（rev なら外套が +X）、up なら外套を上にして漂う。
 *   mantle [長さ, 半径, 後ろの丸み] / head 半径 / arms [本数, 長さ, 太さ] / tent 触腕の長さ / fins [種類, 大きさ, 位置, 前後の長さ]（side 左右の丸いひれ・rim 縁どり・end 後端） / eye 目の半径
 *   c [外套, 頭, 腹] / d 色素胞 [[数, 半径, 色]] / fin ひれの色 / arm 腕の色 / web 腕の間の膜の色 / gut 透けて見える内臓の色 / shell オウムガイの殻の縞の色 / op 透け具合
 */
export function ceph(c, S) {
  const m = new Mesh();
  const [body, headC = body, belly = body] = [S.c].flat();
  const [L, R, tail = 0.5] = S.mantle;
  const hr = S.head;
  const [an, al, aw] = S.arms;
  const total = L + hr * 1.7 + al;
  const x0 = 0.5 * Math.min(1, total) - al - hr * 1.7; // 外套の前の縁
  const prof = [0, 0.22, 0.5, 0.78, 1].map((u) => [x0 - u * L, R * (u < 0.3 ? 0.86 + u * 0.47 : 1) * Math.max(0.02, (1 - Math.max(0, (u - 0.5) * 2) ** (2 + tail * 2)) ** 0.7)]);
  const n = 8;
  const flat = S.flat ?? 1;
  m.loft(prof.map(([x, r]) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * TAU; return [x, Math.cos(a) * r * flat, Math.sin(a) * r]; })), (j, i) => (S.stripe && j % 2 && (i < 2 || i > 5) ? S.stripe : Math.abs(i + 0.5 - n / 2) < 1.6 ? belly : body));
  const onMantle = (u, a, lift = 0.005) => { let i = 1; while (i < 4 && x0 - u * L < prof[i][0]) i++; const [p, q] = [prof[i - 1], prof[i]]; const k = clamp((p[0] - (x0 - u * L)) / Math.max(1e-6, p[0] - q[0])); const r = lerp(p[1], q[1], k) * 0.96 + lift; return [x0 - u * L, Math.cos(a) * r * flat, Math.sin(a) * r]; };
  // 頭と目
  const hx = x0 + hr * 0.72;
  m.ball([hx, 0, 0], [hr * 1.05, hr * 0.86 * Math.max(0.8, flat), hr], headC, { n: 6, m: 4, turn: ([x, y, z]) => [y, x, z] });
  both((s) => m.eye([hx + hr * 0.12, hr * 0.12, s * hr * 0.82], [0.15, 0.12, s], S.eye, { iris: S.iris ?? 0xb8c4c8, sides: 7 }));
  // 腕
  const ax = hx + hr * 0.7;
  const arc = S.curl ?? 0.35;
  const roots = [];
  for (let i = 0; i < an; i++) {
    const a = ((i + 0.5) / an) * TAU;
    const [cy, sz] = [Math.cos(a), Math.sin(a)];
    const o = [ax, cy * hr * 0.42, sz * hr * 0.48];
    const pts = [0, 0.4, 0.75, 1].map((v) => [o[0] + v * al * (1 - arc * 0.35 * v), o[1] + cy * al * arc * v * (1.2 - v * 0.7), o[2] + sz * al * arc * v * (1.35 - v * 0.7)]);
    m.tube(pts, [aw, aw * 0.8, aw * 0.5, aw * 0.12], (j) => (S.armBand && j % 2 ? S.armBand : S.arm ?? headC), { n: 4, cap0: false, k: S.up ? 0 : FIN.BODY });
    roots.push(pts);
  }
  if (S.web != null) for (let i = 0; i < an; i++) { const [p, q] = [roots[i], roots[(i + 1) % an]]; const mid = S.webK ?? 1; const kk = mid === 1 ? 1 : 2; m.sheet(p[0], q[0], p[kk], S.web); m.sheet(q[0], q[kk], p[kk], S.web); }
  if (S.tent) both((s) => m.tube([[ax, -hr * 0.1, s * hr * 0.3], [ax + S.tent * 0.5, -hr * 0.2, s * hr * 0.45], [ax + S.tent, -hr * 0.1, s * hr * 0.5]], [aw * 0.55, aw * 0.4, aw * 0.75], S.arm ?? headC, { n: 3 }));
  if (S.snout) m.tube([[ax, 0, 0], [ax + S.snout * 0.6, -0.01, 0], [ax + S.snout, -0.01, 0]], [aw * 1.1, aw * 0.8, aw * 0.9], S.arm ?? headC, { n: 4 });
  // 漏斗
  m.cone([x0 - 0.02, -R * 0.55 * flat, 0], [hx + hr * 0.1, -hr * 0.88, 0], hr * 0.2, belly, 5);
  // ひれ
  const fh = S.fin ?? mix(body, 0xffffff, 0.35);
  for (const [type, size, pos = 0.8, len = 0.3] of S.fins ?? []) both((s) => {
    const us = type === 'rim' ? [0.02, 0.22, 0.5, 0.78, 0.98] : [pos - len / 2, pos - len / 6, pos + len / 6, pos + len / 2];
    const base = us.map((u) => onMantle(Math.min(0.97, u), (s * Math.PI) / 2, -0.004));
    const tip = us.map((u, i) => { const w = type === 'rim' ? 0.75 + 0.25 * Math.sin(u * Math.PI) : Math.sin(((i + 0.55) / us.length) * Math.PI) ** 0.6; return [base[i][0] - (type === 'end' ? size * 0.35 : 0), base[i][1] + 0.004, base[i][2] + s * size * w]; });
    m.strip(base, tip, fh, FIN.PAIRED);
  });
  for (const [cnt, r, hex, onHead] of S.d ?? []) for (let i = 0; i < cnt; i++) {
    const a = onHead ? 0 : (i * 2.4) % TAU;
    const o = onHead ? [hx + hr * (i % 2 ? 0.38 : -0.12), hr * (i % 2 ? 0.72 : 0.84), (i / Math.max(1, cnt - 1) - 0.5) * hr * 0.9] : onMantle(0.1 + ((i * 0.37) % 1) * 0.78, a, 0);
    m.ball(o, [r, r * 0.8, r], hex, { n: 4, m: 2 });
  }
  if (S.papilla) for (let i = 0; i < 6; i++) { const u = 0.15 + Math.floor(i / 2) * 0.27; const o = onMantle(u, (i % 2 ? 1 : -1) * 0.6, -0.01); m.cone(o, [o[0] - 0.02, o[1] + 0.07, o[2] * 1.35], 0.03, S.papilla, 4); }
  if (S.gut) m.ball([x0 - L * 0.42, R * 0.1, 0], [L * 0.17, R * 0.36, R * 0.32], S.gut, { n: 6, m: 4 });
  const g = m.build();
  if (S.rev) g.rotateY(Math.PI);
  if (S.up) g.rotateZ(-(S.up === true ? 1.15 : S.up));
  return { parts: [g], mode: S.mode ?? (S.up ? 3 : 0), opacity: S.op ?? 1 };
}

/** オウムガイの幼体：巻いた殻（黒っぽい筋がうっすら）と短い触手。c [殻, 縞, 体] */
export function nautilus(c, S) {
  const m = new Mesh();
  const [shell, band, flesh] = S.c;
  // 巻きは上 → 後ろ → 下 → 前と進み、口は前を向く。外の巻きが内の巻きを包む
  const N = 17;
  const rings = Array.from({ length: N }, (_, j) => {
    const u = j / (N - 1);
    const a = -0.25 - (1 - u) * TAU * 1.12;
    const R = 0.2 * Math.exp((u - 1) * 1.45);
    const r = R * 0.98;
    const o = [Math.cos(a) * R - 0.1, Math.sin(a) * R + 0.04];
    return Array.from({ length: 8 }, (_, i) => { const b = (i / 8) * TAU; const q = Math.cos(b) * r; return [o[0] + Math.cos(a) * q, o[1] + Math.sin(a) * q, Math.sin(b) * r * 0.86]; });
  });
  m.loft(rings, (j, i) => (j < 13 && j % 2 && (i < 2 || i > 5) ? band : shell), { cap1: false });
  const e = [0.13, 0.03];
  m.ball([e[0] - 0.02, e[1], 0], [0.16, 0.15, 0.15], flesh, { n: 7, m: 4 });
  m.loft([[-0.14, 0.02], [0, 0.13], [0.12, 0.1], [0.2, 0.02]].map(([x, w]) => [[e[0] + x, e[1] + 0.17 - x * 0.35, 0], [e[0] + x, e[1] + 0.1 - x * 0.3, w], [e[0] + x, e[1] + 0.08 - x * 0.3, -0.0], [e[0] + x, e[1] + 0.1 - x * 0.3, -w]]), mix(band, flesh, 0.25));
  both((s) => m.eye([e[0] + 0.04, e[1] - 0.01, s * 0.14], [0.2, 0, s], 0.05, { iris: 0xf0e4d0, k: 0.42 }));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const o = [e[0] + 0.11, e[1] - 0.05 + Math.cos(a) * 0.06, Math.sin(a) * 0.08]; m.cone(o, [o[0] + 0.15 + (i % 3) * 0.025, o[1] + Math.cos(a) * 0.05 - 0.02, o[2] * 1.7], 0.017, flesh, 3); }
  return { parts: [m.build()], mode: 3 };
}

/** メンダコの子：平たい傘と丸い胴、耳のようなひれ。c [胴, 膜, 裏] / fin ひれの色 */
export function dumbo(c, S) {
  const m = new Mesh();
  const [body, web, under] = S.c;
  const N = 16;
  const lay = (r, y, lobe = 0) => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; const k = r * (i % 2 ? 1 - lobe : 1); return [Math.cos(a) * k, y + (i % 2 ? lobe * 0.09 : 0), Math.sin(a) * k]; });
  m.loft([lay(0.09, 0.44), lay(0.2, 0.39), lay(0.255, 0.28), lay(0.25, 0.17), lay(0.36, 0.09, 0.03), lay(0.5, 0.01, 0.12)], (j, i) => (j < 3 ? body : j === 3 ? mix(body, web, 0.5) : i % 2 ? web : mix(web, body, 0.4)), { cap1: false });
  m.loft([lay(0.5, 0.01, 0.12), lay(0.3, 0.03), lay(0.08, 0.07)], under, { cap0: false });
  both((s) => {
    m.eye([0.215, 0.235, s * 0.125], [1, 0.15, s * 0.7], S.eye ?? 0.055, { iris: S.iris ?? 0x6a7a88, sides: 8 });
    const base = [[0.04, 0.37, s * 0.17], [-0.03, 0.35, s * 0.2], [-0.1, 0.32, s * 0.2]];
    m.strip(base, [[0.05, 0.47, s * 0.25], [-0.05, 0.5, s * 0.33], [-0.14, 0.42, s * 0.31]], S.fin ?? body);
  });
  return { parts: [m.build()], mode: 3, opacity: S.op ?? 1 };
}
