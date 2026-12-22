import { Faces, V } from './creatureZone.js';
import { eyeball, assemble, D } from './creatureReliefKit.js';
import { hash3 } from './creatureHerpKit.js';
import { mix } from './creatureKit.js';
import { FIN } from './finTag.js';

/**
 * チンアナゴ・ニシキアナゴ（第45弾。参照なし型）。一番広く見える横からの輪郭を最優先にした。
 *
 * | 項目 | 値 | 出典 |
 * |---|---|---|
 * | チンアナゴの太さ | 直径 約14mm・全長 40cm 前後。頭は体と同じ太さ | FishBase・Wikipedia（英） |
 * | 〃 模様 | 白地に細かい黒い点、大きな黒い斑（えら穴と胸びれ・体の中ほど・肛門のまわり） | FishBase・Wikipedia（英） |
 * | 〃 ひれ | 背びれはえら穴の少し前から始まる。胸びれはごく小さい | Gemini の要約・FishBase |
 * | ニシキアナゴの太さ | 直径 約10mm・全長 40cm | FishBase・Wikipedia（英） |
 * | 〃 模様 | 黄〜橙の体に白い帯 | FishBase・Wikipedia（英） |
 * | 〃 ひれ | 背びれの始まりは全長の 6.6〜7.5%、胸びれは小さい | Gemini の要約 |
 * | 砂から出る長さ（全長の約6割）、眼径、曲がり方、帯の数と幅 | — | 推定 |
 *
 * 体は砂の面 y = 0 から立ち上がり、頭を潮上（+X）へ向ける。u は砂の面 0 → 吻の先 1。
 */
const LEN = 0.86;
const SPEC = {
  chinanago: { r: 0.0205, head: 0.088, snout: 0.62, eye: 0.0098, rows: 62, k: 12 },
  nishikianago: { r: 0.0150, head: 0.070, snout: 0.66, eye: 0.0078, rows: 62, k: 12 },
};
/** 体の軸の向き（真上から前への傾き、度）。根元は少し後ろへ反り、首で前へ曲がって頭はほぼ水平になる */
const tilt = (u) => {
  const s = (a, b) => { const t = Math.min(1, Math.max(0, (u - a) / (b - a))); return t * t * (3 - 2 * t); };
  return -8 + 30 * s(0.05, 0.6) + 60 * s(0.66, 0.93);
};
function spine(n = 240) {
  const P = [V(-0.1, -0.03, 0)];
  for (let i = 1; i <= n; i++) { const a = tilt((i - 0.5) / n) * D; P.push(P[i - 1].clone().add(V(Math.sin(a), Math.cos(a), 0).multiplyScalar(LEN / n))); }
  return (u) => {
    const q = Math.min(n - 1e-6, Math.max(0, u * n)); const i = Math.floor(q); const a = tilt(u) * D;
    return { p: P[i].clone().lerp(P[i + 1], q - i), t: V(Math.sin(a), Math.cos(a), 0), up: V(-Math.cos(a), Math.sin(a), 0) };
  };
}

export function gardenEel(c) {
  const spot = c.id === 'chinanago';
  const Q = SPEC[c.id];
  const at = spine();
  const h0 = 1 - Q.head / LEN; // 頭の始まり（えら穴）
  /** 太さ：えらの所がわずかにふくらみ、吻は短く丸い。[上, 下, 横] */
  const girth = (u) => {
    const h = Math.max(0, (u - h0) / (1 - h0));
    const taper = h < Q.snout ? 1 + 0.07 * Math.sin((h / Q.snout) * Math.PI) : Math.sqrt(Math.max(0, 1 - ((h - Q.snout) / (1.0 - Q.snout)) ** 2.3));
    const base = Q.r * (0.94 + 0.06 * Math.min(1, u * 3));
    return [base * taper * (h > 0.45 ? 1 - 0.10 * (h - 0.45) : 1), base * taper * (h > 0.5 ? 0.94 : 1), base * taper * 0.94];
  };
  /** 体の面：deg は背 0° → 腹 180°、side は左右 */
  const S = (u, deg, side = 1, lift = 0) => {
    const { p, up } = at(u); const [a, b, w] = girth(u); const [k, s] = [Math.cos(deg * D), Math.sin(deg * D)];
    const n = up.clone().multiplyScalar(k).add(V(0, 0, side * s));
    return { p: p.clone().addScaledVector(up, k * (k > 0 ? a : b)).add(V(0, 0, side * s * w)).addScaledVector(n, lift), n };
  };

  // ---- 体の色
  const { body, belly, fin } = c.colors;
  const BIG = [[h0 - 0.004, 0.030, 92], [0.50, 0.040, 90]]; // 大きな黒い斑：えら穴、体の中ほど（3つめの肛門のまわりは砂の中）
  const RING = 11; // ニシキアナゴの白い帯の数
  const skin = (u, deg, i, j) => {
    if (spot) return mix(mix(body, belly, Math.min(1, deg / 130)), 0x8f8c78, 0.10 * hash3(i, j, 1) + 0.12 * (1 - Math.min(1, deg / 60)));
    const v = (u * (RING + 0.4)) % 1;
    if (u < h0 + 0.03 && v > 0.30 && v < 0.66) return mix(fin, 0xb9b4c4, 0.25 * hash3(i, j, 2));
    return mix(mix(body, 0xc87818, 0.35 * (1 - Math.min(1, deg / 70))), belly, 0.4 * Math.max(0, (deg - 90) / 90) + 0.12 * hash3(i, j, 3));
  };
  const f = new Faces();
  const us = Array.from({ length: Q.rows + 1 }, (_, i) => { const t = i / Q.rows; return t < 0.72 ? (t / 0.72) * h0 : h0 + (1 - h0) * Math.sin(((t - 0.72) / 0.28) * Math.PI / 2) * 0.9985; });
  for (let i = 0; i < Q.rows; i++) for (let j = 0; j < Q.k; j++) {
    const dg = (q) => { const d = (q / Q.k) * 360; return d <= 180 ? [d, 1] : [360 - d, -1]; };
    const [A, B] = [dg(j), dg(j + 1)];
    const [a, b, d, e] = [S(us[i], ...A), S(us[i], ...B), S(us[i + 1], ...A), S(us[i + 1], ...B)];
    const hex = skin((us[i] + us[i + 1]) / 2, (A[0] + B[0]) / 2, i, j < Q.k / 2 ? j : Q.k - 1 - j);
    const o = a.n.clone().add(b.n);
    if ((i + j) % 2) { f.tri(a.p, b.p, d.p, hex, o); f.tri(b.p, e.p, d.p, hex, o); } else { f.tri(a.p, b.p, e.p, hex, o); f.tri(a.p, e.p, d.p, hex, o); }
  }
  /** 体の面に貼る丸い斑（曲面に沿う） */
  const patch = (u, deg, side, ru, hex, n, lift = 0.0009, seed = 0) => {
    const pt = (k) => { const a = (k / n) * Math.PI * 2; const w = 0.86 + 0.28 * hash3(seed, k % n, 4); return S(u + (Math.cos(a) * ru * w) / LEN, deg + ((Math.sin(a) * ru * w) / Q.r) / D, side, lift); };
    const m = S(u, deg, side, lift * 1.5);
    for (let k = 0; k < n; k++) f.tri(m.p, pt(k).p, pt(k + 1).p, hex, m.n);
  };
  for (const s of [1, -1]) {
    if (spot) {
      for (const [u, r, deg] of BIG) patch(u, deg, s, r * 0.62, 0x17171a, 10, 0.0034, 5);
      let n = 0;
      for (let i = 0; i < 220 && n < 104; i++) { // 細かい黒い点：大きな斑を避けて、体じゅうに散らす
        const u = 0.045 + 0.925 * ((i * 0.618034) % 1); const deg = 14 + 140 * hash3(i, 3, 6);
        if (BIG.some(([bu, r]) => Math.abs(u - bu) * LEN < r * 0.75 && deg > 40 && deg < 140)) continue;
        if (u > h0 + 0.045 && deg > 20 && deg < 112 && u < 0.985) continue; // 目のまわりは空ける
        patch(u, deg, s, 0.0027 + 0.0022 * hash3(i, 1, 7), mix(0x1c1b1c, 0x3a352c, hash3(i, 2, 8)), 5, 0.0007, i); n++;
      }
    }
  }

  // ---- 口：短く、前の上寄りに開く。目のすぐ下まで
  const mu = (k) => h0 + (1 - h0) * (0.985 - 0.30 * k);
  const lipHex = spot ? 0x6d6858 : 0x9a6a2c;
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) {
    const q = (t, o, l) => S(mu(t), 96 + 12 * t + o, s, l);
    const [t0, t1] = [i / 5, (i + 1) / 5];
    const w = (t) => 7 * (1 - 0.6 * t);
    f.tri(q(t0, -w(t0), 0.0006).p, q(t1, -w(t1), 0.0006).p, q(t0, w(t0), 0.0006).p, 0x2a201c, S(mu(t0), 96, s).n);
    f.tri(q(t1, -w(t1), 0.0006).p, q(t1, w(t1), 0.0006).p, q(t0, w(t0), 0.0006).p, 0x2a201c, S(mu(t0), 96, s).n);
    f.tri(q(t0, w(t0), 0.0014).p, q(t1, w(t1), 0.0014).p, q(t0, w(t0) + 15, 0.0004).p, lipHex, S(mu(t0), 110, s).n);
    f.tri(q(t1, w(t1), 0.0014).p, q(t1, w(t1) + 15, 0.0004).p, q(t0, w(t0) + 15, 0.0004).p, lipHex, S(mu(t0), 110, s).n);
  }
  const parts = [f.build(true)];
  for (const s of [1, -1]) {
    const e = S(h0 + (1 - h0) * 0.60, 62, s, -0.0012);
    parts.push(...eyeball(e, Q.eye, spot ? { rim: 0x4a463a, iris: [0xd8d2b4, 0x8c8464], open: 0.62, m: 10, ring: 1.24 } : { rim: 0x9a6420, iris: [0xe6dcc0, 0x9a8a60], open: 0.62, m: 10, ring: 1.24 }));
  }

  // ---- ひれ：背びれは低い膜が背にそって続く。胸びれはごく小さい
  const fins = [];
  const df = new Faces(); const base = [];
  const u1 = spot ? h0 + 0.006 : h0 - 0.012; const N = 26;
  const top = (i) => { const u = 0.02 + (u1 - 0.02) * (i / N); const g = Q.r * 0.34 * Math.min(1, (N - i) / 3); const m = S(u, 0); return [m.p, m.p.clone().addScaledVector(m.n, g), u]; };
  for (let i = 0; i < N; i++) {
    const [[a, b, u], [d, e]] = [top(i), top(i + 1)]; base.push(a.toArray());
    const hex = spot ? (i % 2 ? 0xcfcab4 : 0xbab59e) : mix(skin(u + 0.01, 0, i, 0), 0xf0e4c8, 0.25);
    df.tri(a, d, b, hex, V(0, 0, 1)); df.tri(d, e, b, hex, V(0, 0, 1));
  }
  fins.push([df.build(true), FIN.DORSAL, base]);
  for (const s of [1, -1]) {
    const g = new Faces(); const L = Q.r * (spot ? 0.62 : 1.0); const R = [0, 1, 2, 3].map((i) => S(h0 - 0.012, 76 + 11 * i, s, 0.0012)); const back = at(h0).t.clone().negate();
    const tip = R.map((m, i) => m.p.clone().addScaledVector(back, L * [0.82, 1, 0.92, 0.6][i]).addScaledVector(m.n, L * 0.34));
    for (let i = 0; i < 3; i++) { const hex = spot ? (i % 2 ? 0x55524a : 0x6a665a) : (i % 2 ? 0xe8d8b0 : 0xd8c290); g.tri(R[i].p, R[i + 1].p, tip[i], hex, R[i].n); g.tri(R[i + 1].p, tip[i + 1], tip[i], hex, R[i].n); }
    fins.push([g.build(true), FIN.PAIRED, R.map((m) => m.p.toArray())]);
  }
  return assemble(parts, fins);
}
