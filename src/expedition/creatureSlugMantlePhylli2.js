import * as THREE from 'three';
import { mixHex } from './creatureSlugMantleChromo.js';
import { V, tube } from './creatureSlug.js';
import { grid } from './creatureSlugMantleVerconia.js';

/**
 * 輪切り式のドーリス類の値（第11弾、2026-12-23、参照なし型）：イボウミウシ科・クロシタナシウミウシ科と、イボウミウシに似るシモフリカメサン。項目は creatureSlugMantle.js の説明のとおり。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   ユキヤマ Reticulidia fungia　　　　黒い地に、幅広くなめらかな橙のうね（縁と基部は白）。正中のうねから蛇行して分かれ、前は二股で触角の後ろを通る／ふちは幅広の青灰／触角は橙　　枝の数 片側4
 *   ソライロイボ Phyllidia coelestis　　空色。背に黒い縦帯3本、中央の帯と両わきの青い帯に黄のいぼ、青い帯は 2〜3 か所でつながる／ふちに小さな灰のいぼ／長さ32・幅11・高さ7mm
 *   シモフリカメサン Aldisa albatrossae 青緑、白いいぼ（中央ほど大きい）から細い白線が放射／★前の黒斑から触角の間を通る細い黒線、えらを囲む黒い四角、角に黄橙　　　　　いぼの数 34
 *   マダラ Dendrodoris fumata　　　　　半透明の赤褐に暗い不定形の斑、ふちは薄く波打つ／触角の先は白、えらは大きく地と同じ色　　　　　　　　　　　　　　　　赤褐の型を選んだ
 *   クロシタナシ D. arborescens　　　　黒、細かな突起、ふちに肉色〜橙の線／触角の先は肉色／えらは5枚前後、大きな樹枝状で先が肉色
 *   ホンクロシタナシ D. nigra　　　　　黒に白い小斑（★白い大きな腺の斑を小さな斑が囲む）／触角の先は白／えらは小さな単羽状 5〜7 枚
 */
const DOME = [2.4, 1.05];
const SHAPE = { x1: -0.485, hw: 0.2, out: [[0, 0.96], [0.4, 1.04], [1, 0.94]], cap: [0.36, 0.38], H: [[0, 0.12], [0.35, 0.16], [0.7, 0.16], [1, 0.12]], capH: [0.2, 0.22], E: 0.03, dome: DOME, th: 0.006, n: 17, gill: false, bw: 0.125, foot: 1.08 };
const wart = (D, t, v, r, h, base, top, seed, o = {}) => D.blob(t, v, r, base, { sides: 7, jag: 0.12, raise: h, cap: 0.62, top, seed, lift: 0.001, ...o });

/** 幅のあるなめらかなうね：ctrl = [[t, v, 半幅], …] を通る。cols = [基部, わき, 頂] */
export const dune = (D, ctrl, h, cols, sub = 3) => {
  const c = new THREE.CatmullRomCurve3(ctrl.map(([t, v, w]) => V(t, v, w)));
  const p = c.getPoints((ctrl.length - 1) * sub);
  const rows = p.map((q, i) => {
    const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]];
    const W = Math.max(0.02, D.W(q.x));
    const [dx, dz] = [b.x - a.x, (b.y - a.y) * W];
    const d = Math.hypot(dx, dz) || 1;
    const end = i === 0 || i === p.length - 1 ? 0.25 : 1;
    const at = (k, up) => D.on(Math.max(0, Math.min(1, q.x - (dz * k * q.z * end) / d)), Math.max(-0.97, Math.min(0.97, q.y + (dx * k * q.z * end) / d / W)), up);
    return [at(1, 0.001), at(0.74, h * 0.45 * end), at(0.32, h * end + 0.002), at(-0.32, h * end + 0.002), at(-0.74, h * 0.45 * end), at(-1, 0.001)];
  });
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < 5; k++) {
    const hex = [cols[0], cols[1], cols[2], cols[1], cols[0]][k];
    D.out.push([rows[i][k], rows[i][k + 1], rows[i + 1][k], hex], [rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k], hex]);
  }
};
/** 木のように枝分かれする突起・えら：幹の先と途中から、短い枝を出す。cols = [幹, 枝, 先] */
export const branch = (out, base, dir, len, r, cols, { n = 6, twig = 0.42, sides = 4, seed = 0, spread = 0.95 } = {}) => {
  const d = dir.clone().normalize();
  const x = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
  const z = d.clone().cross(x);
  const at = (f) => base.clone().addScaledVector(d, len * f);
  tube(out, [[at(0), r, cols[0]], [at(0.5), r * 0.75, cols[0]], [at(0.86), r * 0.5, cols[1]], [at(1), 0, cols[2]]], sides);
  for (let i = 0; i < n; i++) {
    const f = 0.3 + (0.58 * i) / Math.max(1, n - 1);
    const a = i * 2.39996 + seed;
    const o = at(f);
    const e = d.clone().multiplyScalar(0.75).addScaledVector(x, Math.cos(a) * spread).addScaledVector(z, Math.sin(a) * spread).normalize();
    const l = len * twig * (1.1 - 0.45 * f);
    tube(out, [[o, r * 0.5, cols[1]], [o.clone().addScaledVector(e, l * 0.6), r * 0.46, cols[1]], [o.clone().addScaledVector(e, l), 0, cols[2]]], 3);
  }
};

export const PHYLLI2 = {
  yukiyama: {
    ...SHAPE, hw: 0.215, rim: [[0.03, 0x8ea6bc]], lanes: [0.5], under: 0xf0e0a8,
    paint: (q) => (q.rim === 0 ? mixHex(0x94acc4, 0x7e98b0, q.r) : mixHex(0x15141a, 0x24222c, q.r)),
    draw: (D) => {
      const C = [0xfaf4ea, 0xf29a28, 0xee8414];
      const go = (p, h = 0.024) => dune(D, p, h, C);
      go([[0.25, 0, 0.02], [0.42, 0.03, 0.024], [0.6, -0.03, 0.026], [0.78, 0.02, 0.024], [0.92, 0, 0.018]], 0.03);
      for (const s of [-1, 1]) {
        go([[0.26, 0, 0.02], [0.215, s * 0.24, 0.018], [0.2, s * 0.52, 0.018], [0.14, s * 0.76, 0.013]]); // 前の二股：触角の後ろを通ってふちへ
        go([[0.4, s * 0.06, 0.018], [0.36, s * 0.32, 0.019], [0.4, s * 0.55, 0.018], [0.37, s * 0.72, 0.013]]);
        go([[0.55, s * 0.05, 0.018], [0.56, s * 0.3, 0.02], [0.51, s * 0.52, 0.019], [0.56, s * 0.74, 0.013]]);
        go([[0.7, s * 0.05, 0.018], [0.74, s * 0.3, 0.019], [0.69, s * 0.52, 0.018], [0.75, s * 0.7, 0.012]]);
        go([[0.84, s * 0.05, 0.016], [0.88, s * 0.3, 0.015], [0.86, s * 0.55, 0.012]]);
        go([[0.09, s * 0.3, 0.012], [0.05, s * 0.05, 0.012]], 0.016);
      }
    },
    body: (q) => (q.k === 3 ? 0x1c1a20 : mixHex(0xf4e2a4, 0xeace80, q.r)),
    horn: { t: 0.15, v: 0.3, len: 0.115, cols: [0xf4a030, 0xee8a18, 0xf8b858, 0xe87c10], fx: 0.25, out: 0.25, ridged: { r: 0.019, n: 6, sides: 5, stem: 0.24 } },
  },
  sorairoibo: {
    ...SHAPE, hw: 0.18, H: [[0, 0.13], [0.35, 0.175], [0.7, 0.175], [1, 0.13]],
    rim: [[0.016, 0x8cc4ec]], lanes: [0.13, 0.36, 0.53, 0.78], under: 0x9cb4c4,
    paint: (q) => (q.rim === 0 ? mixHex(0x94ccf2, 0x7cb8e6, q.r) : q.lane === 0 || q.lane === 2 ? (q.t < 0.06 || q.t > 0.93 ? 0x7cbcec : 0x131318) : mixHex(0x74b8ec, 0x8cc8f4, q.r)),
    draw: (D) => {
      // 中央の黒い帯をまたぐ、青い帯のつながり（3か所）
      for (const t of [0.28, 0.5, 0.74]) D.streak([[t, -0.24, 0.014], [t, 0, 0.0115], [t, 0.24, 0.014]], 0x7cbcec, { sub: 2, lift: 0.0055 });
      [0.12, 0.28, 0.39, 0.5, 0.62, 0.74, 0.87].forEach((t, i) => wart(D, t, 0, i % 2 ? 0.0185 : 0.016, 0.021, 0xb0c878, 0xf8c81c, i));
      for (const s of [-1, 1]) {
        for (let i = 0; i < 8; i++) wart(D, 0.12 + 0.105 * i + 0.012 * s, s * 0.27, 0.0155, 0.018, 0xa8ccc0, i % 3 ? 0xf6c420 : 0xf8d458, i + 20, { sides: 6 });
        for (let i = 0; i < 7; i++) wart(D, 0.19 + 0.1 * i, s * 0.66, 0.0125, 0.013, 0x90c4e4, 0xeed468, i + 40, { sides: 6 });
        for (let i = 0; i < 18; i++) wart(D, 0.1 + 0.047 * i, s * (0.84 + 0.05 * (i % 2)), 0.0062, 0.0065, 0x9ab8cc, 0xb8c8d2, i + 60, { sides: 5 });
      }
    },
    body: (q) => mixHex(0xa8bccc, 0x8ea4b6, q.r),
    horn: { t: 0.15, v: 0.2, len: 0.115, cols: [0xf4c42c, 0xf0b414, 0xf8d450, 0xf0b414], fx: 0.25, out: 0.25, ridged: { r: 0.019, n: 5, sides: 5, stem: 0.24 } },
  },
  shimofurikamesan: {
    ...SHAPE, x1: -0.475, hw: 0.21, wave: [2.6, 0.03, 0.006],
    rim: [[0.012, 0xe4eee4]], lanes: [0.45, 0.78], under: 0xa8ccc0,
    paint: (q) => (q.rim === 0 ? mixHex(0xe8f2ea, 0xc4dcd0, q.r) : [mixHex(0x3c9a8c, 0x2e8878, q.r), mixHex(0x4aa898, 0x3a9686, q.r), mixHex(0x6cbcaa, 0x58aa9a, q.r)][q.lane]),
    draw: (D) => {
      const K = 0x14181a;
      const L = { sub: 3, lift: 0.0045 };
      // 黒い模様：前の斑 → 触角の間の細い線 → えらを囲んで閉じる四角
      D.blob(0.075, 0, 0.022, K, { sides: 8, sx: 0.8, sz: 1.5, jag: 0.12, lift: 0.0045 });
      D.streak([[0.08, 0, 0.004], [0.2, 0, 0.0042], [0.27, 0, 0.006]], K, L);
      D.streak([[0.27, -0.36, 0.011], [0.262, 0, 0.0095], [0.27, 0.36, 0.011]], K, L);
      for (const s of [-1, 1]) D.streak([[0.27, s * 0.35, 0.011], [0.5, s * 0.4, 0.0105], [0.75, s * 0.4, 0.0105], [0.9, s * 0.34, 0.01], [0.93, 0, 0.009]], K, L);
      for (const s of [-1, 1]) for (const [t, v] of [[0.245, 0.42], [0.92, 0.42]]) D.blob(t, s * v, 0.0125, 0xf4a824, { sides: 7, jag: 0.3, seed: t * 9, lift: 0.0055 });
      for (const [t, v, r] of grid(9, 3, D.rnd, 0.35)) {
        if (t < 0.05 || (Math.abs(t - 0.82) < 0.06 && Math.abs(v) < 0.24) || (Math.abs(t - 0.15) < 0.05 && Math.abs(Math.abs(v) - 0.3) < 0.13)) continue;
        const k = (0.0165 - 0.0095 * Math.abs(v)) * (0.85 + 0.3 * r);
        for (let i = 0; i < 5; i++) { const a = i * 1.2566 + r * 6; const q = (f) => [t + (Math.cos(a) * f) / 0.98, Math.max(-0.97, Math.min(0.97, v + (Math.sin(a) * f) / D.W(t)))]; D.streak([[...q(k * 0.8), 0.0018], [...q(k * 2.5), 0.0006]], 0xeef6f0, { sub: 1, lift: 0.0065 }); }
        wart(D, t, v, k, k * 1.1, 0xd4e8e0, 0xfcfefc, t * 40 + v, { sides: 6, lift: 0.0035 });
      }
    },
    body: (q) => mixHex(0x9ccabc, 0x84b8a8, q.r),
    horn: { t: 0.15, v: 0.3, len: 0.115, cols: [0x9cd0c4, 0xc8e4dc, 0x84c0b2, 0xffffff], fx: 0.2, out: 0.25, ridged: { r: 0.018, n: 6, sides: 5, stem: 0.26 } },
    gill: { t: 0.82, n: 7, r: 0.026, len: 0.085, back: 0.3, splay: 0.45, cols: [0x4aa898, 0x7cc4b4, 0xa8dccc] },
  },
  madaraumiushi: {
    x1: -0.45, hw: 0.215, out: [[0, 0.96], [0.4, 1.05], [1, 0.95]], cap: [0.3, 0.32], H: [[0, 0.12], [0.35, 0.155], [0.75, 0.16], [1, 0.125]], E: [[0, 0.036], [0.5, 0.03], [1, 0.036]], dome: [2.8, 1.45], wave: [4.4, 0.09, 0.024], th: 0.007, n: 31,
    rim: [[0.012, 0xe8b494], [0.022, 0xc87c58]], lanes: [0.45, 0.8], under: 0xd09a7c,
    paint: (q) => (q.rim >= 0 ? [mixHex(0xecbc9c, 0xe0a888, q.r), mixHex(0xcc8460, 0xbc7450, q.r)][q.rim] : [mixHex(0x9c4a30, 0x8c4028, q.r), mixHex(0xa85638, 0x984a30, q.r), mixHex(0xb86848, 0xa85a3c, q.r)][q.lane]),
    draw: ({ blob, W, rnd }) => {
      for (const [t, v, r] of grid(8, 3, rnd, 0.9)) if (r > 0.25) { // 暗い不定形の斑：小さな斑が寄り集まる
        const n = 1 + Math.floor(r * 3);
        for (let i = 0; i < n; i++) { const a = i * 2.2 + r * 9; blob(t + Math.cos(a) * 0.018 * (i ? 1 : 0), Math.max(-0.95, Math.min(0.95, v * 0.94 + (Math.sin(a) * 0.018 * (i ? 1 : 0)) / W(t))), 0.009 + 0.012 * rnd(i, t * 50), r < 0.6 ? 0x5c2418 : 0x481a14, { sides: 7, jag: 0.5, seed: i + t * 30, sx: 1.2 }); }
      }
    },
    bw: 0.12, foot: 1.12, body: (q) => mixHex(0xc88866, 0xb87858, q.r),
    horn: { t: 0.16, v: 0.27, len: 0.12, cols: [0xa85a3c, 0x883c26, 0xb4684a, 0xffffff], fx: 0.2, out: 0.25, ridged: { r: 0.02, n: 5, sides: 5, stem: 0.3 } },
    gill: { t: 0.84, n: 6, r: 0.032, len: 0.15, back: 0.3, splay: 0.55, fat: 1.5, fine: true, cols: [0xa85638, 0xc07c5c, 0xd8a284] },
  },
  kuroshitanashi: {
    x1: -0.455, hw: 0.205, out: [[0, 0.96], [0.4, 1.05], [1, 0.95]], cap: [0.3, 0.32], H: [[0, 0.13], [0.35, 0.165], [0.75, 0.17], [1, 0.13]], E: [[0, 0.036], [0.5, 0.03], [1, 0.036]], dome: [2.8, 1.4], wave: [3.8, 0.075, 0.02], th: 0.007, n: 27,
    rim: [[0.0085, 0xf4a878], [0.02, 0x2c2628]], lanes: [0.5], under: 0x4a4244,
    paint: (q) => (q.rim === 0 ? mixHex(0xf6b088, 0xee9864, q.r) : mixHex(0x1a171a, 0x2a262a, q.r)),
    draw: (D) => {
      grid(12, 4, D.rnd, 0.6).forEach(([t, v, r], i) => { if (t > 0.05 && !(Math.abs(t - 0.84) < 0.05 && Math.abs(v) < 0.22)) D.blob(t, v, 0.0072, 0x343036, { sides: 5, jag: 0.1, raise: 0.009 + 0.005 * r, seed: i, lift: 0.001 }); });
      const c = D.P(0.84, 0).add(V(0, -0.008, 0));
      for (let i = 0; i < 5; i++) { const a = -2 + i; branch(D.out, c.clone().add(V(Math.cos(a) * 0.022, 0, Math.sin(a) * 0.022)), V(Math.cos(a) * 0.75 - 0.1, 0.85, Math.sin(a) * 0.85), 0.135, 0.0125, [0x1e1a1e, 0x2c262a, 0xf4b490], { n: 8, seed: i, twig: 0.5 }); }
    },
    gill: false, bw: 0.12, foot: 1.1, body: (q) => (q.k === 1 ? 0xe8a07c : mixHex(0x2c282c, 0x3a3438, q.r)),
    horn: { t: 0.16, v: 0.27, len: 0.12, cols: [0x1c181c, 0x141216, 0x342e34, 0xfad8c4], fx: 0.2, out: 0.25, ridged: { r: 0.02, n: 5, sides: 5, stem: 0.3, taper: 0.4 } },
  },
  honkuroshitanashi: {
    x1: -0.465, hw: 0.19, out: [[0, 0.98], [0.4, 1.04], [1, 0.95]], cap: [0.32, 0.34], H: [[0, 0.13], [0.35, 0.165], [0.75, 0.165], [1, 0.13]], E: 0.03, dome: [2.6, 1.2], wave: [4, 0.06, 0.014], th: 0.006, n: 19,
    rim: [[0.014, 0x4a4448]], lanes: [0.5], under: 0x504a4e,
    paint: (q) => (q.rim === 0 ? mixHex(0x4e484c, 0x3a3438, q.r) : mixHex(0x161418, 0x242026, q.r)),
    draw: (D) => {
      [[0.3, 0.3], [0.44, -0.28], [0.58, 0.34], [0.7, -0.34], [0.36, -0.62], [0.5, 0.68], [0.24, 0.64], [0.68, 0.7], [0.9, 0.26]].forEach(([t, v], i) => { // 白い大きな腺の斑を、小さな斑が輪に囲む
        D.blob(t, v, 0.0105 + 0.003 * D.rnd(i, 1), 0xffffff, { sides: 7, jag: 0.14, seed: i });
        for (let k = 0; k < 6; k++) { const a = k * 1.047 + i; D.blob(t + Math.cos(a) * 0.025, v + (Math.sin(a) * 0.025) / D.W(t), 0.0036, 0xf4f2f0, { sides: 5, seed: k }); }
      });
      for (let i = 0; i < 40; i++) D.blob(0.05 + 0.9 * D.rnd(i, 8), 0.9 * (D.rnd(i, 9) * 2 - 1), 0.0036, 0xe8e6e4, { sides: 5, seed: i });
    },
    bw: 0.12, foot: 1.08, body: (q) => mixHex(0x2a262a, 0x3a3438, q.r),
    horn: { t: 0.16, v: 0.27, len: 0.115, cols: [0x1c181c, 0x121014, 0x342e34, 0xffffff], fx: 0.2, out: 0.25, ridged: { r: 0.02, n: 5, sides: 5, stem: 0.3, taper: 0.4 } },
    gill: { t: 0.84, n: 7, r: 0.024, len: 0.08, back: 0.2, splay: 0.4, cols: [0x1a171a, 0x342e34, 0x4a4448], collar: { r: 0.032, h: 0.01, hex: 0x242024 } },
  },
};
