import { Mesh, both, clamp, lerp, lerp3, mix } from './kit.js';
import { skin, eyesOn, mouthOn, leg, flipZ } from './skin.js';
import { FIN } from '../../expedition/finTag.js';
import { LIMB } from '../../expedition/creaturePose.js';

const TAU = Math.PI * 2;
const gait = (s, front) => ((s > 0) === front ? LIMB.LEG : LIMB.LEG_R);

/** オタマジャクシ。c [背, 体側, 腹] / fin 尾びれの色・finSpot / fat 体の太さ / tail 尾の長さ・th 尾びれの高さ / legs 後ろ脚の色（あれば） / eye 半径・ex 目の位置（v） */
export function tadpole(c, S) {
  const m = new Mesh();
  const f = S.fat ?? 0.15;
  const tl = S.tail ?? 0.56;
  const bx = 0.5 - (1 - tl);
  const sk = skin(m, [[-0.5, 0, 0.004, 0.004, 0.004], [bx - tl * 0.45, 0, f * 0.2, f * 0.2, f * 0.14], [bx - 0.02, 0, f * 0.42, f * 0.45, f * 0.36], [bx + 0.09, 0, f * 0.86, f * 0.95, f * 0.95], [bx + 0.22, 0, f * 0.95, f, f * 1.12], [0.42, 0, f * 0.72, f * 0.72, f * 0.9], [0.5, 0, f * 0.28, f * 0.26, f * 0.4]], S);
  const th = S.th ?? 0.12;
  const xs = [0.03, -0.1, -0.24, -0.38, -0.5].map((x) => x + (bx + 0.06));
  const X = xs.map((x, i) => (i === 4 ? -0.5 : Math.max(-0.49, x)));
  const k = [0.1, 0.9, 1, 0.66, 0.05];
  for (const [s, kind, w] of [[1, FIN.DORSAL, 1], [-1, FIN.ANAL, 0.85]]) m.strip(X.map((x) => [x, s * 0.012, 0]), X.map((x, i) => [x - 0.02, s * (0.02 + th * k[i] * w), 0]), S.fin, kind);
  if (S.finSpot) for (let i = 0; i < 7; i++) both((s) => { const x = lerp(X[1], X[3], i / 6); const y = (i % 2 ? 1 : -1) * th * 0.55; m.ball([x, y, s * 0.003], [0.016, 0.016, 0.002], S.finSpot, { n: 5, m: 2 }); });
  eyesOn(m, sk, [S.et ?? 0.88, S.ex ?? 0.3, S.eye ?? 0.03], { iris: S.iris ?? 0xc8a050 });
  mouthOn(m, sk, 0.965, 0.6, mix(sk.hexAt(0.95, 0.6), 0x201008, 0.6), 0.05);
  if (S.legs) both((s) => leg(m, flipZ([[bx + 0.03, -f * 0.3, f * 0.4], [bx - 0.03, -f * 0.6, f * 1.25], [bx - 0.12, -f * 0.75, f * 0.9]], s), [0.026, 0.02, 0.012], S.legs, { toes: 3, toe: 0.045, dir: [-1, 0, s * 0.4], n: 4 }));
  return { parts: [m.build()], mode: 0, opacity: S.op ?? 1 };
}

/**
 * 有尾類の幼生・幼体。gill 外鰓の色（あれば3対）・gillL 長さ / fin 尾びれの色・finH / slim 胴の太さ / legs 脚の色・legL 長さ・hind 後ろ脚の有無 / toes
 * 泳ぐ姿勢（mode 0）。stand なら足が y=0
 */
export function newt(c, S) {
  const m = new Mesh();
  const f = S.slim ?? 0.062;
  const hw = S.headW ?? f * 1.45;
  const y = S.stand ? f + 0.055 : 0;
  const long = S.trunk ?? 1; // 胴の長さ（ホライモリは長い）
  const h0 = lerp(0.3, 0.36, long - 1);
  const sk = skin(m, [[-0.5, y - (S.stand ? 0.05 : 0), 0.003, 0.003, 0.003], [-0.3, y - (S.stand ? 0.03 : 0), f * 0.42, f * 0.42, f * 0.3], [-0.12, y - 0.004, f * 0.75, f * 0.75, f * 0.7], [0.04, y, f, f, f * 1.05], [0.18, y, f * 0.95, f * 0.95, f], [h0 - 0.05, y, f * 0.85, f * 0.8, f * 0.85], [h0 + 0.05, y + 0.004, f * 1.02, f * 0.85, hw], [0.44, y, f * 0.72, f * 0.62, hw * 0.88], [0.5, y - 0.006, f * 0.3, f * 0.28, hw * 0.42]], S);
  if (S.fin != null) {
    const H = S.finH ?? 0.055;
    const top = [[S.finTo ?? 0.2, 0.05], [0, 0.55], [-0.2, 0.95], [-0.38, 0.8], [-0.51, 0.06]];
    m.strip(top.map(([x]) => [x, y + (x > -0.1 ? f * 0.8 : f * 0.3), 0]), top.map(([x, k]) => [x - 0.01, y + (x > -0.1 ? f * 0.85 : f * 0.35) + H * k, 0]), S.fin, FIN.DORSAL);
    const low = [[-0.12, 0.05], [-0.24, 0.8], [-0.38, 0.75], [-0.51, 0.06]];
    if (!S.stand) m.strip(low.map(([x]) => [x, y - f * 0.35, 0]), low.map(([x, k]) => [x - 0.01, y - f * 0.4 - H * k * 0.8, 0]), S.fin, FIN.ANAL);
  }
  if (S.gill) for (let i = 0; i < 3; i++) both((s) => {
    const L = (S.gillL ?? 0.12) * (1 - i * 0.12);
    const o = [h0 + 0.005 - i * 0.014, y + f * (0.55 - i * 0.35), s * hw * 0.8];
    const d = [-0.62 - i * 0.06, 0.62 - i * 0.42, s * (0.62 + i * 0.12)];
    const p = [0, 0.5, 1].map((u) => [o[0] + d[0] * L * u, o[1] + d[1] * L * u + (S.stand ? 0 : 0.01 * u), o[2] + d[2] * L * u]);
    m.tube(p, [0.011, 0.009, 0.003], S.stem ?? S.gill, { n: 3 });
    for (let q = 1; q < 6; q++) { const b = lerp3(p[0], p[2], q / 6); for (const e of [1, -1]) m.sheet([b[0] + 0.008, b[1], b[2]], [b[0] - 0.008, b[1], b[2]], [b[0] - 0.02, b[1] - L * 0.2 * (1 - q * 0.1), b[2] + e * L * 0.12], S.gill); }
  });
  const lh = S.legs ?? [S.c].flat()[0];
  const L = S.legL ?? 0.1;
  for (const [x, front] of [[h0 - 0.075, true], [-0.09, false]]) if (front || S.hind !== false) both((s) => {
    const foot = S.stand ? 0 : y - f - L * 0.42;
    leg(m, flipZ([[x, y - f * 0.35, f * 0.75], [x + (front ? -0.012 : 0.012), y - f * 0.4, f + L * 0.62], [x + (front ? 0.035 : -0.03), foot + 0.008, f + L * 0.85]], s), [0.017, 0.013, 0.0085].map((r) => r * (S.legR ?? 1)), lh, { toes: S.toes ?? 4, toe: 0.034, spread: 0.75, dir: [front ? 0.8 : -0.1, 0, s], k: S.stand ? gait(s, front) : 0 });
  });
  if (S.eye) eyesOn(m, sk, [S.et ?? 0.915, S.ex ?? 0.27, S.eye], { iris: S.iris ?? 0xc8a860, k: S.pk ?? 0.7, pupil: S.pupil });
  mouthOn(m, sk, 0.93, 0.56, mix(sk.hexAt(0.95, 0.4), 0x301418, 0.55), 0.045);
  return { parts: [m.build()], mode: S.stand ? 3 : 0, opacity: S.op ?? 1 };
}

/** 子ガエル（直接発生・上陸したての子）。c [背, 体側, 腹] / legs 脚の色 / flat 平たい（コモリガエル） / pad 吸盤の色 */
export function froglet(c, S) {
  const m = new Mesh();
  const F = S.flat ?? 1;
  const y = 0.15 / F;
  const sk = skin(m, [[-0.4, y * 0.7, 0.02, 0.02, 0.03], [-0.26, y * 0.95, 0.11 / F, 0.09 / F, 0.15], [-0.02, y * 1.25, 0.14 / F, 0.13 / F, 0.2], [0.2, y * 1.5, 0.12 / F, 0.12 / F, 0.2], [0.4, y * 1.5, 0.08 / F, 0.08 / F, 0.14 * (F > 1 ? 0.75 : 1)], [0.5, y * 1.42, 0.025, 0.025, 0.04]], S);
  const lh = S.legs;
  both((s) => {
    leg(m, flipZ([[0.16, y * 1.1, 0.16], [0.13, y * 0.75, 0.3], [0.24, 0.018, 0.29]], s), [0.045, 0.034, 0.024], lh, { toes: S.star ? 4 : 4, toe: 0.085, spread: 0.8, dir: [0.9, 0, s * 0.6], pad: S.pad ? 0.02 : 0, toeHex: S.pad ?? lh, k: gait(s, true) });
    m.tube(flipZ([[-0.25, y * 0.85, 0.1], [-0.08, y * 0.95, 0.27], [0.02, y * 0.7, 0.33]], s), [0.075, 0.066, 0.036], lh, { n: 5, k: gait(s, false) });
    m.tube(flipZ([[0.02, y * 0.75, 0.33], [-0.14, y * 0.42, 0.36], [-0.27, 0.035, 0.3]], s), [0.04, 0.042, 0.026], lh, { n: 4, k: gait(s, false) });
    leg(m, flipZ([[-0.27, 0.035, 0.3], [-0.16, 0.02, 0.38], [-0.08, 0.016, 0.44]], s), [0.026, 0.024, 0.02], lh, { toes: 4, toe: 0.13, spread: 0.55, dir: [0.7, 0, s * 0.8], web: S.web ?? lh, pad: S.pad ? 0.018 : 0, toeHex: S.pad ?? lh, k: gait(s, false) });
  });
  eyesOn(m, sk, [S.et ?? 0.77, S.ex ?? 0.2, S.eye ?? 0.055], { iris: S.iris ?? 0xd8b050 });
  mouthOn(m, sk, 0.82, 0.55, mix(sk.hexAt(0.9, 0.4), 0x201008, 0.5), 0.05);
  return { parts: [m.build()], mode: 3 };
}

/**
 * トカゲ・ヤモリ・ワニの子。tail 尾の割合・tr 尾の太さ / f 胴の太さ / head [長さ, 幅, 高さ] / legL 脚の長さ・legR / pad 指下板の色 / crest 背の突起 [数, 高さ, 色] / croc ワニの口と背の鱗板
 */
export function lizard(c, S) {
  const m = new Mesh();
  const f = S.f ?? 0.055;
  const T = S.tail ?? 0.48;
  const tx = -0.5 + T;
  const [hl, hw, hh] = S.head ?? [0.17, 0.066, 0.05];
  const LL = S.legL ?? 0.12;
  const y = f * 0.95 + (S.lift ?? 0.035);
  const nx = 0.5 - hl;
  const tr = S.tr ?? 0.62;
  const up = S.neck ?? 0.02;
  const sk = skin(m, [[-0.5, 0.012, 0.004, 0.004, 0.004], [lerp(-0.5, tx, 0.45), 0.02 + f * 0.2, f * tr * 0.55, f * tr * 0.45, f * tr * 0.55], [lerp(-0.5, tx, 0.8), y * 0.72, f * tr * 0.95, f * tr * 0.8, f * tr * 0.95], [tx, y * 0.95, f * 0.8, f * 0.7, f * 0.85], [lerp(tx, nx, 0.45), y, f, f, f * 1.25], [lerp(tx, nx, 0.8), y + up * 0.3, f * 0.95, f * 0.9, f * 1.1], [nx, y + up * 0.8, hh * 0.86, hh * 0.76, hw * 0.78], [nx + hl * 0.35, y + up, hh * 1.05, hh * 0.8, hw], ...(S.croc ? [[nx + hl * 0.55, y + up * 0.85, hh * 0.62, hh * 0.6, hw * 0.62], [nx + hl * 0.8, y + up * 0.75, hh * 0.42, hh * 0.45, hw * 0.48]] : [[nx + hl * 0.72, y + up * 0.9, hh * 0.72, hh * 0.6, hw * 0.74]]), [0.5, y + up * 0.75, hh * 0.22, hh * 0.26, hw * (S.croc ? 0.36 : 0.32)]], S, { gap: 0.013 });
  const lh = S.legs ?? [S.c].flat()[0];
  const r = S.legR ?? 0.018;
  for (const [x, front] of [[nx - 0.045, true], [tx + 0.035, false]]) both((s) => {
    const k = front ? 1 : 1.12;
    leg(m, flipZ([[x, y - f * 0.2, f * 0.8], [x + (front ? -0.02 : 0.03), y * 0.75, f + LL * 0.6 * k], [x + (front ? 0.04 : -0.012), 0.01, f + LL * 0.85 * k]], s), [r * 1.25, r, r * 0.65], S.legBand ? (j) => (j ? S.legBand : lh) : lh, { toes: S.toes ?? 5, toe: S.toe ?? 0.036, spread: S.pad ? 1.1 : 0.7, dir: [0.9, 0, s * 0.7], toeHex: S.pad ?? lh, pad: S.pad ? 0.009 : 0, k: gait(s, front) });
  });
  const ridge = (t0, t1, n, h, hex, v = 0) => { for (let i = 0; i < n; i++) { const t = lerp(t0, t1, i / (n - 1)); const a = sk.at(t, v, 1); const b = sk.at(Math.min(1, t + 0.022), v, 1); const tip = [a[0] - 0.012, a[1] + h, a[2]]; for (const s of v ? [1, -1] : [1]) { m.sheet([a[0], a[1], a[2] * s + 0.006], [b[0], b[1], b[2] * s], [tip[0], tip[1], tip[2] * s], hex); m.sheet([a[0], a[1], a[2] * s - 0.006], [b[0], b[1], b[2] * s], [tip[0], tip[1], tip[2] * s], hex); } } };
  if (S.croc) { ridge(0.3, 0.72, 9, 0.012, S.croc, 0.18); ridge(0.06, 0.28, 8, 0.018, S.croc); both((s) => m.ball(sk.at(0.855, 0.14, s, -0.004), [0.018, 0.016, 0.013], [S.c].flat()[0], { n: 5, m: 3 })); }
  if (S.crest) ridge(0.42, 0.78, S.crest[0], S.crest[1], S.crest[2]);
  if (S.beard) for (let i = 0; i < 8; i++) both((s) => { const t = 0.79 + (i % 4) * 0.022; const v = i < 4 ? 0.55 : 0.75; const a = sk.at(t, v, s); m.cone(a, [a[0] - 0.014, a[1] - 0.004, a[2] * 1.35], 0.008, S.beard, 3); });
  eyesOn(m, sk, [S.et ?? (S.croc ? 0.875 : 0.905), S.ex ?? 0.26, S.eye ?? 0.02], { iris: S.iris ?? 0xc8a050, k: S.pk ?? 0.6 });
  mouthOn(m, sk, S.croc ? 0.87 : 0.92, 0.55, mix(sk.hexAt(0.95, 0.5), 0x201008, 0.5), 0.035);
  return { parts: [m.build()], mode: 3 };
}

/** ヘビの子。体を波の形に置く。amp 波の幅・waves 数・f 太さ / paddle 尾の板の色（ウミヘビ） / bands [数, 色, 割合] */
export function snake(c, S) {
  const m = new Mesh();
  const f = S.f ?? 0.022;
  const n = S.seg ?? 26;
  const wave = (u) => Math.sin(u * TAU * (S.waves ?? 1.2)) * (S.amp ?? 0.1) * clamp(u * 3 + 0.2) * clamp((1 - u) * 5);
  const [b, s0 = b, l = s0] = [S.c].flat();
  const hw = S.headW ?? 1.25;
  const thick = (u) => (u < 0.5 ? 0.35 + u * 1.3 : u < 0.9 ? 1 : u < 0.93 ? 0.85 : hw * (1 - ((u - 0.955) / 0.05) ** 2 * 0.55));
  const y = S.y ?? 0;
  const at = (u) => [-0.5 + u, y, wave(u)];
  const bandN = S.bands?.[0] ?? 0;
  const rings = Array.from({ length: n + 1 }, (_, j) => { const u = j / n; const p = at(u); const d = Math.atan2(wave(u + 0.01) - wave(u - 0.01), 0.02); const pad = S.paddle && u < 0.14 ? 1.9 : 1; const r = f * thick(u) * (j === 0 ? 0.4 : 1); return Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU; const [c1, s1] = [Math.cos(a) * r * pad, Math.sin(a) * r * (pad > 1 ? 0.35 : 1)]; return [p[0] - Math.sin(d) * s1, p[1] + c1, p[2] + Math.cos(d) * s1]; }); });
  m.loft(rings, (j, i) => {
    const u = (j + 0.5) / n;
    if (S.paddle && u < 0.14) return j % 2 ? S.paddle[1] ?? b : S.paddle[0];
    if (u > 0.955 && S.snout) return S.snout;
    if (u > 0.92 && S.head) return S.head;
    if (bandN && (u * bandN) % 1 < (S.bands[2] ?? 0.45)) return S.bands[1];
    return i === 2 || i === 3 ? l : i === 0 || i === 5 ? b : s0;
  });
  for (const [cnt, r, hex, v = 0.2] of S.d ?? []) for (let i = 0; i < cnt; i++) { const u = 0.12 + (i / cnt) * 0.78; const q = f * thick(u); both((s) => m.ball([at(u)[0], y + Math.cos(v * Math.PI) * q * 0.94, at(u)[2] + s * Math.sin(v * Math.PI) * q * 0.94], [r, r * 0.35, r * 0.7], hex, { n: 5, m: 2 })); }
  const h = at(0.965);
  both((s) => m.eye([h[0], h[1] + f * 0.45, h[2] + s * f * hw * 0.78], [0.2, 0.4, s], S.eye ?? f * 0.42, { iris: S.iris ?? 0x8a6a3a, shine: true }));
  return { parts: [m.build()], mode: S.mode ?? 0 };
}

/**
 * カメの子。shell [長さ, 幅, 高さ] 半分の寸法 / keel 背のすじの色 / scute [甲板の縁, 中央] / head 半径 / limb 'foot' | 'flipper' / edge 甲の縁の色・saw ぎざぎざ / tail 尾の長さ
 * 幼体は甲が丸く、頭と目が大きい
 */
export function turtle(c, S) {
  const m = new Mesh();
  const [top, sc, belly = 0xe8d8a0] = [S.c].flat();
  const [L, W, H] = S.shell;
  const x0 = S.x ?? -0.08;
  const swim = S.limb === 'flipper';
  const y = swim ? 0 : S.stand ?? 0.1;
  const N = 14;
  const lay = (k, h) => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; const saw = S.saw && k > 0.95 && Math.cos(a) < 0.2 ? 1 + (i % 2) * S.saw : 1; return [x0 + Math.cos(a) * L * k * saw, y + h, Math.sin(a) * W * k * saw * (S.taper && Math.cos(a) < 0 ? 1 + Math.cos(a) * S.taper : 1)]; });
  // 甲板：中央・肋・縁の3段。継ぎ目の色を1つおきに変えて甲板に見せる
  m.loft([lay(0.3, H), lay(0.62, H * 0.86), lay(0.88, H * 0.48), lay(1, H * 0.14)], (j, i) => (j === 2 ? S.edge ?? mix(top, belly, 0.35) : (i + j * 7) % 3 === 0 && S.seam ? S.seam : j === 0 ? mix(top, sc, 0.4) : top), { cap1: false });
  for (let i = 0; i < 4; i++) { const x = x0 + L * (0.55 - i * 0.37); const h = y + H * (1.01 - Math.abs(0.12 - (x - x0) / L) ** 2 * 0.62); const r = L * 0.15; const pts = [0, 1, 2, 3, 4, 5].map((q) => [x + Math.cos((q / 6) * TAU) * r, h - 0.004, Math.sin((q / 6) * TAU) * r * 1.15]); for (let q = 0; q < 6; q++) m.sheet([x, h + (S.pyramid ?? 0.012), 0], pts[q], pts[(q + 1) % 6], q % 2 ? sc : mix(sc, top, 0.35)); }
  if (S.ribs) for (let i = 0; i < 4; i++) both((s) => { const x = x0 + L * (0.42 - i * 0.3); const z = W * 0.6; const h = y + H * 0.84; const r = L * 0.12; for (let q = 0; q < 5; q++) { const p = (k) => [x + Math.cos((k / 5) * TAU) * r, h + (Math.sin((k / 5) * TAU) < 0 ? 0.35 : -0.35) * r, s * (z + Math.sin((k / 5) * TAU) * r)]; m.out([x, y, 0], [x, h + 0.014, s * (z + 0.006)], p(q), p(q + 1), S.ribs); } });
  if (S.keel) for (const k of S.keels === 3 ? [-1, 0, 1] : [0]) for (let i = 0; i < 6; i++) { const x = x0 + L * (0.72 - i * 0.29); const e = clamp(1 - ((x - x0) / L) ** 2 - (k * 0.45) ** 2 * 0.7, 0.05); const h = y + H * e ** 0.5; m.cone([x, h - 0.012, k * W * 0.45], [x - L * 0.12, h + (S.keelH ?? 0.03), k * W * 0.45], [0.02, 0.012], S.keel, 4); }
  if (S.lines) for (const k of S.lines[1]) for (let i = 0; i < 5; i++) { const at = (u) => { const x = x0 + L * (0.9 - u * 1.8); const e = clamp(1 - ((x - x0) / L) ** 2 - (k * k) * 0.75, 0.03); return [x, y + H * e ** 0.5 + 0.006, k * W * (0.75 + 0.25 * Math.sin(u * Math.PI))]; }; m.strip([at(i / 5), at((i + 1) / 5)].map((p) => [p[0], p[1], p[2] - 0.007]), [at(i / 5), at((i + 1) / 5)].map((p) => [p[0], p[1], p[2] + 0.007]), S.lines[0]); }
  m.loft([lay(1, H * 0.14), lay(0.86, -H * 0.12), lay(0.55, -H * 0.2)], (j) => (j ? S.plastron ?? belly : S.edge2 ?? belly), { cap0: false });
  if (S.plastronSpot) m.ball([x0, y - H * 0.2, 0], [L * 0.5, 0.006, W * 0.42], S.plastronSpot, { n: 8, m: 2 });
  // 首と頭
  const hr = S.head ?? 0.085;
  const hx = x0 + L + hr * (S.neck ?? 0.9);
  const hy = y + H * (S.headY ?? 0.3);
  const sk2 = S.skin ?? sc;
  m.tube([[x0 + L * 0.7, y + H * 0.1, 0], [hx - hr * 0.6, hy - hr * 0.2, 0]], [hr * 0.62, hr * 0.68], sk2, { n: 6 });
  m.ball([hx, hy, 0], [hr * 1.15, hr * 0.86, hr * 0.92], S.headHex ? (u) => (u > 0.45 ? S.headHex : sk2) : sk2, { n: 8, m: 5 });
  m.cone([hx + hr * 0.75, hy - hr * 0.1, 0], [hx + hr * 1.45, hy - hr * 0.3, 0], [hr * 0.5, hr * 0.5], S.beak ?? sk2, 5);
  both((s) => m.eye([hx + hr * 0.45, hy + hr * 0.2, s * hr * 0.78], [0.35, 0.25, s], hr * (S.eye ?? 0.34), { iris: S.iris ?? 0x3a2c20 }));
  if (S.cheek) both((s) => m.strip([[hx + hr * 0.5, hy - hr * 0.1, s * hr * 0.88], [hx - hr * 0.6, hy - hr * 0.05, s * hr * 0.9]], [[hx + hr * 0.5, hy - hr * 0.28, s * hr * 0.84], [hx - hr * 0.6, hy - hr * 0.28, s * hr * 0.86]], S.cheek));
  // あし
  const fl = S.limbHex ?? sk2;
  if (swim) {
    both((s) => {
      const f = S.flip ?? 1;
      const p = [[x0 + L * 0.72, y, s * W * 0.62], [x0 + L * 0.85, y + 0.015, s * (W + 0.13 * f)], [x0 + L * 0.5, y + 0.01, s * (W + 0.26 * f)], [x0 + L * 0.12, y, s * (W + 0.33 * f)]];
      const q = [[x0 + L * 0.35, y, s * W * 0.7], [x0 + L * 0.48, y, s * (W + 0.1 * f)], [x0 + L * 0.2, y, s * (W + 0.2 * f)], [x0 + L * 0.08, y - 0.002, s * (W + 0.32 * f)]];
      const e = S.flipEdge;
      if (e != null) m.strip(p.map((v, i) => (i ? [v[0] + 0.012, v[1], v[2] + s * 0.012] : v)), p, e);
      m.strip(p, q, fl);
      m.strip([[x0 - L * 0.78, y - 0.005, s * W * 0.3], [x0 - L * 0.95, y - 0.01, s * (W * 0.62)], [x0 - L * 1.32, y - 0.015, s * W * 0.72]], [[x0 - L * 0.92, y - 0.005, s * W * 0.16], [x0 - L * 1.12, y - 0.01, s * W * 0.34], [x0 - L * 1.36, y - 0.015, s * W * 0.52]], fl);
    });
  } else for (const [x, front] of [[0.62, true], [-0.62, false]]) both((s) => {
    const r = S.legR ?? 0.04;
    leg(m, flipZ([[x0 + L * x, y, W * 0.6], [x0 + L * x * 1.12, y * 0.65, W * 0.98], [x0 + L * x * 1.2, 0.012, W * (S.column ? 0.9 : 1.08)]], s), S.column ? [r, r * 1.05, r] : [r, r * 0.85, r * 0.6], fl, { toes: 4, toe: S.column ? r * 1.25 : 0.05, spread: 0.7, dir: [front ? 0.9 : -0.2, 0, s * (S.column ? 0.2 : 0.7)], toeHex: S.claw ?? fl, web: S.column ? null : fl, k: gait(s, front) });
  });
  const tl = S.tail ?? 0.08;
  m.cone([x0 - L * 0.88, y - 0.005, 0], [x0 - L - tl, y - (swim ? 0.01 : 0.03), 0], [0.026, 0.022], sk2, 5);
  if (S.tailSaw) for (let i = 0; i < 4; i++) { const u = i / 5; m.cone([lerp(x0 - L * 0.95, x0 - L - tl, u), y + 0.02 * (1 - u), 0], [lerp(x0 - L * 0.95, x0 - L - tl, u) - 0.01, y + 0.045 * (1 - u) + 0.006, 0], 0.012, S.tailSaw, 3); }
  return { parts: [m.build()], mode: swim ? 4 : 3 };
}
