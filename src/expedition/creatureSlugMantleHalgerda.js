import { V } from './creatureSlug.js';
import { rnd } from './creatureSlugMantleParts.js';
import { mixHex } from './creatureSlugMantleChromo.js';
import { frond, ridge } from './creatureSlugMantleJorunna.js';

/**
 * 輪切り式のドーリス類の値（第10弾、2026-12-23、参照なし型）：カンテンウミウシ属（Halgerda）。背に稜線が立ち、交点が突起になる。項目は creatureSlugMantle.js の説明のとおり。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   モザイク Halgerda tessellata　　　網目の鋭い稜線とふちは鮮やかな黄、あいだは茶褐色に白い細点（ふちほど細かく密）、正中に黒褐の縦線／触角とえらは白に黒褐の縦線　網目の数
 *   キスジカンテン H. diaphana　　　　半透明の白。左右それぞれ3点を成す三角形の橙の稜線、背中線に低いこぶ4つ／くぼみに細い橙の線／ふちは橙の帯、外側は白／触角・えらは白に黒い細点　　三角形の数 片側3
 *   コンペイトウ H. carlsoni　　　　　高く隆起。交点のとがったこぶは先が鮮赤で白い輪が囲む、赤い小斑が密／ふちは白に大きな赤いこぶと小斑 1〜3／えら6枚、黄白に黒斑　　こぶの数 31
 *   ミヤマ H. labyrinthus　　　　　　 青みの白。細い黒線と黄線がつながる迷路、低い黄〜橙の隆起／ふちは黄帯、内側に黒と黄の直角の線／えら4枚が各6枝　　　　　　　　　迷路の並び
 *   マーマレイド H. terramtuentis　　 半透明の白。先が淡黄〜白の低い結節と稜線、あいだに金橙の細線の網目／ふちの内側に橙の線／触角・えらは白に黒い細点　　　　　　　　　結節の数 27
 */
const L = 0.92;
/** 六角の網目：中心の並び（nt×nv）から、頂点と辺（頂点の番号の組）、区画（中心と頂点の番号）を作る。外にはみ出す所は切る */
const comb = (nt, nv, jit = 0.2, vm = 0.86, seed = 0) => {
  const [key, pts, edges, cells] = [new Map(), [], new Map(), []];
  const [dt, dv] = [0.94 / nt, (2 * vm) / nv];
  const add = (t, v) => {
    const k = `${Math.round(t * 200)}:${Math.round(v * 60)}`;
    if (!key.has(k)) { const i = pts.length; key.set(k, i); pts.push([t + (rnd(i, 71 + seed) - 0.5) * jit * dt, v + (rnd(i, 72 + seed) - 0.5) * jit * dv]); }
    return key.get(k);
  };
  const inside = (t, v) => ((t - 0.5) / 0.475) ** 2 + (v / 1.15) ** 2 < 1 && Math.abs(v) <= vm + 0.04;
  for (let i = -1; i <= nt; i++) for (let j = -nv; j <= nv; j++) {
    const [t, v] = [0.03 + (i + 0.5) * dt, (j + (((i % 2) + 2) % 2) * 0.5) * dv];
    const ring = [[2 / 3, 0], [1 / 3, 0.5], [-1 / 3, 0.5], [-2 / 3, 0], [-1 / 3, -0.5], [1 / 3, -0.5]].map(([a, b]) => [t + a * dt, v + b * dv]);
    const ok = ring.map(([a, b]) => inside(a, b));
    if (!ok.some(Boolean)) continue;
    const id = ring.map(([a, b], k) => (ok[k] ? add(a, b) : -1));
    for (let k = 0; k < 6; k++) { const [a, b] = [id[k], id[(k + 1) % 6]]; if (a >= 0 && b >= 0) edges.set(a < b ? `${a}:${b}` : `${b}:${a}`, [a, b]); }
    if (ok.every(Boolean)) cells.push({ t, v, id });
  }
  return { pts, edges: [...edges.values()], cells };
};
/** 近い点どうしをつなぐ辺 */
const links = (P, pts, dmax, drop = () => false) => {
  const p = pts.map(([t, v]) => P(t, v));
  const e = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (p[i].distanceTo(p[j]) < dmax && !drop(i, j)) e.push([i, j]);
  return e;
};
/** 触角・えらの表面の黒い細点。base から dir へ len、半径 r の円すい面にちらす */
const pepper = (out, base, dir, len, r, n, seed, hex = 0x15120f, w = 0.0032) => {
  const d = dir.clone().normalize();
  const x = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
  const z = d.clone().cross(x);
  for (let i = 0; i < n; i++) {
    const [f, a] = [0.1 + 0.8 * rnd(i, seed), rnd(i, seed + 1) * 6.2832];
    const k = r * Math.sin(Math.PI * Math.min(1, f * 0.8 + 0.12)) + 0.002;
    const c = base.clone().addScaledVector(d, len * f).addScaledVector(x, Math.cos(a) * k).addScaledVector(z, Math.sin(a) * k);
    const q = x.clone().multiplyScalar(-Math.sin(a)).addScaledVector(z, Math.cos(a)).multiplyScalar(w);
    out.push([c.clone().add(q), c.clone().sub(q), c.clone().addScaledVector(d, w * 1.8), hex]);
  }
};
/** えら：list = [[前後, 左右, 長さ], …] の羽を立て、黒い細点を入れる */
const plumes = (D, t, list, w, cols, dots = 0) => {
  const c = D.P(t, 0).add(V(0, -0.006, 0));
  list.forEach(([fx, fz, l], i) => {
    const o = c.clone().add(V(fx * 0.014, 0, fz * 0.02));
    frond(D.out, o, V(fx, 1, fz), l, w, cols);
    if (dots) pepper(D.out, o, V(fx - 0.12, 1, fz), l, w * 0.7, dots, i * 3 + 5);
  });
};
const hornDots = (D, h, n) => { for (const s of [-1, 1]) pepper(D.out, D.P(h.t, s * h.v), V(h.fx, 1, s * h.out), h.len, h.ridged.r * 1.05, n, 41 + s); };
const wart = (D, t, v, r, h, base, top, seed, o = {}) => D.blob(t, v, r, base, { sides: 7, jag: 0.1, raise: h, cap: 0.5, top, seed, lift: 0.004, ...o });

const SHAPE = { x1: -0.42, hw: 0.21, out: [[0, 0.92], [0.35, 1.04], [0.75, 0.98], [1, 0.86]], cap: [0.34, 0.36], H: [[0, 0.15], [0.35, 0.19], [0.7, 0.19], [1, 0.15]], capH: [0.2, 0.22], E: 0.03, dome: [2, 1], wave: [3, 0.03, 0.008], th: 0.009, n: 15, gill: false, bw: 0.13, foot: 1.08 };
const HORN = { t: 0.16, v: 0.34, len: 0.15, fx: 0.1, out: 0.3 };
const six = (l) => [[0.75, 0.3, l], [0.75, -0.3, l], [0, 0.8, l], [0, -0.8, l], [-0.75, 0.35, l * 0.92], [-0.75, -0.35, l * 0.92]];

export const HALGERDA = {
  mozaiku: {
    ...SHAPE, rim: [[0.013, 0xf8d020]], lanes: [0.5], under: 0xeadfb0,
    paint: (q) => (q.rim === 0 ? mixHex(0xfad42a, 0xf4c414, q.r) : mixHex(0x74452a, 0x5e3520, q.r)),
    draw: (D) => {
      const { pts, edges } = comb(8, 5, 0.3, 0.88);
      D.streak([[0.06, 0, 0.002], [0.2, 0, 0.006], [0.55, 0, 0.0065], [0.9, 0, 0.004], [0.97, 0, 0.001]], 0x1c100a, { sub: 3, lift: 0.0045 });
      for (const [i, j] of edges) ridge(D, pts[i], pts[j], 0.0125, 0.015, 0xe0ac1c, (i + j) % 3 ? 0xfcd830 : 0xf8cc1c, L, 1);
      pts.forEach(([t, v], i) => D.blob(t, v, 0.0135, 0xf8cc20, { sides: 5, jag: 0.12, raise: 0.017, seed: i, lift: 0.006 }));
      for (let i = 0; i < 120; i++) { // 白い細点：ふちほど細かく密に
        const [k, a] = [Math.sqrt((i + 0.5) / 120), i * 2.39996];
        D.blob(0.5 + 0.45 * k * Math.cos(a), 0.94 * k * Math.sin(a), 0.0062 - 0.0034 * k, 0xf8f4e8, { sides: 5, seed: i, lift: 0.0035 });
      }
      plumes(D, 0.83, six(0.12), 0.026, [0x2a1810, 0xf8f4e8, 0xe8dfca]);
    },
    body: (q) => (q.k === 1 ? 0xf4cc34 : mixHex(0xf4ecd0, 0xe8dcb4, q.r)),
    horn: { ...HORN, cols: [0xf8f4e8, 0x20140e, 0xf8f4e8, 0x20140e], ridged: { r: 0.022, n: 6, sides: 5, stem: 0.26 } },
  },
  kisujikanten: {
    ...SHAPE, hw: 0.2, rim: [[0.007, 0xffffff], [0.011, 0xf68a18], [0.012, 0xeef0ee]], lanes: [0.45, 0.8], under: 0xeef0ec,
    paint: (q) => (q.rim >= 0 ? [0xffffff, mixHex(0xf89422, 0xf27e10, q.r), mixHex(0xf2f4f2, 0xe6eae8, q.r)][q.rim] : [mixHex(0xe0dad6, 0xd2c8c4, q.r), mixHex(0xeceeea, 0xe0e4e2, q.r), mixHex(0xf2f4f2, 0xe6eae8, q.r)][q.lane]),
    draw: (D) => {
      const mid = [[0.24, 0], [0.4, 0], [0.56, 0], [0.7, 0]];
      const OR = [0xf0d8bc, 0xf68c1c];
      for (let i = 0; i < 3; i++) ridge(D, mid[i], mid[i + 1], 0.011, 0.012, ...OR, L, 2);
      for (const s of [-1, 1]) [[0.21, 0.33], [0.42, 0.44], [0.64, 0.4]].forEach(([t, v], k) => { // 左右それぞれ、3点の三角形
        const tri = [[t - 0.045, s * v], [t + 0.08, s * (v + 0.02)], [t + 0.015, s * (v + 0.36)]];
        tri.forEach((a, i) => { ridge(D, a, tri[(i + 1) % 3], 0.012, 0.016, ...OR, L, 2); D.blob(a[0], a[1], 0.013, 0xf6a040, { sides: 6, jag: 0.1, raise: 0.022, seed: i + k, lift: 0.004 }); });
        ridge(D, tri[k ? 0 : 1], mid[k], 0.01, 0.01, ...OR, L, 2);
        D.streak([[t - 0.01, s * (v + 0.09), 0.0006], [t + 0.015, s * (v + 0.13), 0.0024], [t + 0.045, s * (v + 0.1), 0.0006]], 0xf0801c, { sub: 2, lift: 0.004 }); // くぼみの細い線
        D.streak([[t + 0.085, s * (v + 0.18), 0.0006], [t + 0.115, s * (v + 0.26), 0.0026], [t + 0.12, s * (v + 0.38), 0.0006]], 0xf0801c, { sub: 2, lift: 0.004 });
      });
      mid.forEach(([t, v], i) => D.blob(t, v, 0.016, 0xf6a040, { sides: 7, jag: 0.08, raise: 0.016, seed: i, lift: 0.004 }));
      plumes(D, 0.83, [[0.55, 0.6, 0.15], [0.55, -0.6, 0.15], [-0.5, 0.65, 0.14], [-0.5, -0.65, 0.14]], 0.036, [0xe8e8e4, 0xfafaf8, 0xe4e6e4], 14);
      hornDots(D, { ...HORN, len: 0.165, ridged: { r: 0.022 } }, 22);
    },
    body: (q) => (q.k === 1 ? 0xf8a040 : mixHex(0xf2f4f2, 0xe4e8e6, q.r)),
    horn: { ...HORN, len: 0.165, cols: [0xf0f2f0, 0xfafaf8, 0xdee2e0, 0xf6f6f4], ridged: { r: 0.022, n: 6, sides: 5, stem: 0.3 } },
  },
  konpeito: {
    ...SHAPE, hw: 0.225, H: [[0, 0.17], [0.35, 0.235], [0.7, 0.235], [1, 0.17]], rim: [[0.02, 0xffffff]], lanes: [0.4, 0.75], under: 0xffffff,
    paint: (q) => (q.rim === 0 ? mixHex(0xffffff, 0xf4f4f4, q.r) : [mixHex(0xb0909c, 0xa07e8c, q.r), mixHex(0xe2d2d4, 0xd4c0c4, q.r), mixHex(0xf4eeec, 0xeae0e0, q.r)][q.lane]),
    draw: (D) => {
      const { pts, edges } = comb(5, 3, 0.16, 0.76);
      for (const [i, j] of edges) { // 鋭い稜線と、その上の小さなこぶ
        ridge(D, pts[i], pts[j], 0.0135, 0.026, 0xe4d2d4, 0xfffcfa, L, 1);
        D.blob((pts[i][0] + pts[j][0]) / 2, (pts[i][1] + pts[j][1]) / 2, 0.0065, 0xfaf4f0, { sides: 4, jag: 0, raise: 0.012, lift: 0.024 });
      }
      pts.forEach(([t, v], i) => { wart(D, t, v, 0.023, 0.04, 0xffffff, 0xffffff, i, { cap: 0.52, sides: 7 }); D.blob(t, v, 0.0115, 0xe02418, { sides: 6, jag: 0.06, raise: 0.019, seed: i, lift: 0.036 }); });
      for (let i = 0; i < 90; i++) D.blob(0.05 + 0.9 * rnd(i, 81), 0.9 * (rnd(i, 82) * 2 - 1), 0.0038, 0xe03c2c, { sides: 4, seed: i, lift: 0.0035 });
      for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { // ふちの大きな赤いこぶと、あいだの小斑
        const t = 0.06 + 0.095 * i;
        wart(D, t, s * 0.95, 0.0115, 0.013, 0xe84030, 0xe02418, i, { sides: 6 });
        for (let k = 0; k < 1 + (i % 3); k++) D.blob(t + 0.032 + 0.018 * k, s * 0.95, 0.0042, 0xe03020, { sides: 5, seed: k });
      }
      plumes(D, 0.84, six(0.135), 0.03, [0xf2ead0, 0xf8f2da, 0xe8dfc4], 9);
      hornDots(D, { ...HORN, len: 0.18, ridged: { r: 0.016 } }, 12);
    },
    body: (q) => (q.k === 1 ? 0xee6a40 : 0xffffff),
    horn: { ...HORN, len: 0.18, cols: [0xf8f4ec, 0xe8dcd0, 0xfcf8f2, 0x3a2420], ridged: { r: 0.018, n: 4, sides: 5, stem: 0.45, taper: 0.7 } },
  },
  miyamaumiushi: {
    ...SHAPE, hw: 0.215, rim: [[0.013, 0xf6bc24], [0.02, 0xe6eef2]], lanes: [0.5], under: 0xe8eef0,
    paint: (q) => (q.rim === 0 ? mixHex(0xf8c434, 0xf2b01c, q.r) : mixHex(0xe8f0f6, 0xd6e2ec, q.r)),
    draw: (D) => {
      const { pts, edges, cells } = comb(6, 4, 0.34, 0.8, 3);
      for (const [i, j] of edges) if ((i * 7 + j * 3) % 6) ridge(D, pts[i], pts[j], 0.0125, 0.0115, 0xf6e4b0, (i + j) % 2 ? 0xf4a81c : 0xf6bc30, L, 1); // ところどころで途切れる
      cells.forEach(({ t, v, id }, n) => { // 迷路：稜線の内側をめぐる黒い細線。端で黄色い線につながり、中央へ曲がりこむ
        const at = (k, f) => { const [a, b] = pts[id[(k + n) % 6]]; return [t + (a - t) * f, v + (b - v) * f]; };
        D.streak([0, 1, 2, 3, 4].map((k) => [...at(k, 0.66), 0.0032]), 0x1a1614, { sub: 1, lift: 0.003 });
        D.streak([[...at(4, 0.66), 0.003], [...at(5, 0.6), 0.003], [...at(5, 0.12), 0.0024], [...at(2, 0.22), 0.0008]], 0xf0a818, { sub: 1, lift: 0.0032 });
      });
      for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const t = 0.045 + 0.0435 * i; D.streak([[t, s * 0.8, 0.0008], [t + 0.002, s * 0.93, 0.003]], i % 2 ? 0xf0a818 : 0x1a1614, { sub: 1, lift: 0.003 }); }
      plumes(D, 0.83, [[0.55, 0.55, 0.16], [0.55, -0.55, 0.16], [-0.55, 0.6, 0.15], [-0.55, -0.6, 0.15]].flatMap(([x, z, l]) => [[x, z, l], [x * 1.7, z * 0.5, l * 0.72], [x * 0.4, z * 1.8, l * 0.72]]), 0.026, [0xe8d47c, 0xf6ecb8, 0xe8d88c], 6);
      hornDots(D, { ...HORN, len: 0.17, ridged: { r: 0.022 } }, 12);
    },
    body: (q) => (q.k === 1 ? 0xf4b830 : mixHex(0xe8f0f4, 0xd8e2e8, q.r)),
    horn: { ...HORN, len: 0.17, cols: [0xeef2f4, 0xf4f6f6, 0xdce4e8, 0x1c1816], ridged: { r: 0.022, n: 6, sides: 5, stem: 0.28, taper: 0.62 } },
  },
  marmalade: {
    ...SHAPE, hw: 0.2, rim: [[0.009, 0xf6f6f2], [0.007, 0xf69a18], [0.012, 0xf4f4f0]], lanes: [0.5], under: 0xf0f0ec,
    paint: (q) => (q.rim === 1 ? mixHex(0xf8a01c, 0xf28e10, q.r) : q.lane === 0 ? mixHex(0xe8e2da, 0xdcd4cc, q.r) : mixHex(0xf6f6f2, 0xe8eae6, q.r)),
    draw: (D) => {
      const net = comb(8, 5, 0.34, 0.86, 7);
      const pts = net.cells.map(({ t, v }) => [t, v]);
      for (const [i, j] of links(D.P, pts, 0.135)) ridge(D, pts[i], pts[j], 0.0125, 0.0055, 0xeceae2, 0xfdfbf2, L, 1);
      pts.forEach(([t, v], i) => D.blob(t, v, 0.018, 0xfaf8f0, { sides: 7, jag: 0.1, raise: 0.02, cap: 0.55, top: i % 3 ? 0xf8ecb0 : 0xfdf8e4, seed: i, lift: 0.004 }));
      net.edges.forEach(([i, j], k) => D.streak([[...net.pts[i], 0.003], [...net.pts[j], 0.003]], k % 2 ? 0xf6a01c : 0xf08c10, { sub: 1, lift: 0.0075 })); // 金橙の細線の網目
      plumes(D, 0.83, six(0.13), 0.03, [0xeceae4, 0xfcfcfa, 0xe8e8e4], 9);
      hornDots(D, { ...HORN, len: 0.16, ridged: { r: 0.022 } }, 20);
    },
    body: (q) => (q.k === 1 ? 0xf8a83c : mixHex(0xf6f6f2, 0xe6e8e4, q.r)),
    horn: { ...HORN, len: 0.16, cols: [0xf4f4f0, 0xfcfcfa, 0xe0e2de, 0xf8f8f4], ridged: { r: 0.022, n: 6, sides: 5, stem: 0.28 } },
  },
};
export { comb, links, pepper, plumes, wart };
