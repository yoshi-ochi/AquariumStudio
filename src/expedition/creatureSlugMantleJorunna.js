import { V, tube } from './creatureSlug.js';
import { mixHex } from './creatureSlugMantleChromo.js';

/**
 * 輪切り式のドーリス類の値（第6弾、2026-12-23、参照なし型）：外套が腹部を覆うツヅレウミウシ科と、ミカドウミウシ科。項目は creatureSlugMantle.js の説明のとおり。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   ミカド Hexabranchus lacer　　　　赤い背に赤と白の不定形斑／外套のふちは大きく内へ巻く／えら6本が別々に出る、白で軸は赤　　幅／長さ 0.56
 *   ブチ Jorunna funebris　　　　　　白〜クリーム、大小の黒い輪の斑と小さな斑点／えらは白く軸に黒い条／60〜70mm　　　　　　　　　輪の数 13
 *   ブッシュドノエル J. rubescens　　灰みの淡赤、青黒い短くふぞろいな縦の条／外套が足を覆い 8mm 張り出す（全長110mm）／えら7枚　条の数 約 60
 *   パイナップル Halgerda willeyi　　半透明白、黄〜橙の稜線と交点の突起、谷に黒褐と橙の線、ふちに黒褐の短い放射線／えらは2枚が3分枝　稜線の並び（六角）
 */

/** 羽のえら：軸の両側に羽板を十字に2枚重ねる（どこから見ても羽に見える）。hex = [軸, 羽板, 羽板のしま] */
const frond = (out, c, dir, len, w, [ax, a, b], fs = [0.14, 0.32, 0.5, 0.68, 0.84, 1]) => {
  const d = dir.clone().normalize();
  const fore = V(d.y, -d.x, 0).normalize();
  const wide = d.clone().cross(fore).normalize();
  const at = (f) => c.clone().addScaledVector(d, len * f).add(V(-0.12 * len * f * f, 0, 0));
  tube(out, [[at(0), len * 0.07, ax], [at(0.5), len * 0.05, ax], [at(1), 0, ax]], 3);
  for (const [side, k] of [[fore, 1], [fore, -1], [wide, 0.85], [wide, -0.85]]) {
    const edge = fs.map((f) => at(f + 0.06).addScaledVector(side, k * w * Math.sin(Math.PI * Math.min(1, f) ** 0.75)));
    for (let i = 0; i < fs.length - 1; i++) {
      const hex = i % 2 ? b : a;
      out.push([at(fs[i]), at(fs[i + 1]), edge[i + 1], hex], [at(fs[i]), edge[i + 1], edge[i], hex]);
    }
  }
};

/** 稜線：2点のあいだに立つ、断面が三角の低い尾根（すそは地の色、頂の線は top） */
const ridge = ({ on, W, out }, [ta, va], [tb, vb], w, h, side, top, L = 0.92, n = 2) => {
  const pts = Array.from({ length: n + 1 }, (_, i) => [ta + ((tb - ta) * i) / n, va + ((vb - va) * i) / n]);
  const ww = W((ta + tb) / 2);
  const [dx, dz] = [(tb - ta) * L, (vb - va) * ww];
  const d = Math.hypot(dx, dz) || 1;
  const clampV = (v) => Math.max(-0.98, Math.min(0.98, v));
  const rows = pts.map(([t, v], i) => {
    const hh = h * (1 - 0.45 * Math.sin((Math.PI * i) / n)); // 交点で高く、中ほどで低い
    const off = (k) => [Math.max(0, Math.min(1, t - (dz * k) / d / L)), clampV(v + (dx * k) / d / ww)];
    return [on(...off(w), 0.0005), on(...off(w * 0.34), hh * 0.82), on(t, v, hh), on(...off(-w * 0.34), hh * 0.82), on(...off(-w), 0.0005)];
  });
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const hex = k === 0 || k === 3 ? side : top;
    out.push([rows[i][k], rows[i][k + 1], rows[i + 1][k], hex], [rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k], hex]);
  }
};

const NODES = [[0.27, 0], [0.45, 0.03], [0.62, -0.02]];
for (const s of [1, -1]) NODES.push([0.13, s * 0.3], [0.33, s * 0.42], [0.53, s * 0.45], [0.72, s * 0.38], [0.2, s * 0.74], [0.42, s * 0.8], [0.62, s * 0.79], [0.8, s * 0.7]);

export const JORUNNA = {
  mikado: {
    x1: -0.47, hw: 0.28, out: [[0, 0.92], [0.4, 1.05], [1, 0.95]], cap: [0.34, 0.38], H: [[0, 0.12], [0.35, 0.165], [0.7, 0.165], [1, 0.12]], E: [[0, 0.075], [0.5, 0.085], [1, 0.075]], dome: [2.6, 1.5], wave: [6.5, 0.1, 0.034], curl: 0.03, th: 0.014, n: 31,
    rim: [[0.02, 0xe8503c], [0.03, 0xf6e6dc]], lanes: [0.36, 0.7], under: 0xf0907c,
    paint: (q) => (q.rim === 0 ? mixHex(0xe4402e, 0xd83022, q.r) : q.rim === 1 ? mixHex(0xf8ece4, 0xf2b8a8, q.r * 0.8) : [mixHex(0xc82420, 0xd43228, q.r), mixHex(0xd0302a, 0xe04a3a, q.r), mixHex(0xd83a30, 0xe8604c, q.r)][q.lane]),
    draw: ({ blob, P, out, rnd }) => {
      // 赤と白の不定形の斑：大きさも形もふぞろいに
      for (let i = 0; i < 46; i++) {
        const k = Math.sqrt((i + 0.5) / 46) * 0.86;
        const a = i * 2.39996;
        const [t, v] = [0.5 + 0.44 * k * Math.cos(a), 0.92 * k * Math.sin(a)];
        blob(t, v, 0.01 + 0.012 * rnd(i, 3), i % 3 === 2 ? 0xa81418 : mixHex(0xfaf0ea, 0xf4c4b8, rnd(i, 4)), { jag: 0.5, sx: 0.8 + rnd(i, 5), sz: 0.7 + 0.7 * rnd(i, 6), seed: i, sides: 6, rot: i });
      }
      // えら：肛門のまわりの6か所から、別々に木のように枝分かれして立つ
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.2832 + 0.52;
        const [t, v] = [0.76 - 0.05 * Math.cos(a), 0.24 * Math.sin(a)];
        const c = P(t, v).add(V(0, -0.006, 0));
        const o = V(Math.cos(a) * 0.55, 1, Math.sin(a) * 0.6);
        frond(out, c, o, 0.12, 0.036, [0xd83a30, 0xfaf0ea, 0xf4d0c6]);
        frond(out, c.clone().addScaledVector(o.clone().normalize(), 0.035), o.clone().add(V(0.1, 0, 0.75 * Math.sign(Math.sin(a)))), 0.075, 0.024, [0xd83a30, 0xf8e8e0, 0xf0bcb0], [0.14, 0.42, 0.7, 1]);
      }
    },
    gill: false, bw: 0.12, foot: 1.2,
    body: (q) => (q.k <= 1 ? mixHex(0xf4a090, 0xee8674, q.r) : mixHex(0xe4553f, 0xd84432, q.r)),
    horn: { t: 0.15, v: 0.3, len: 0.115, cols: [0xe06a58, 0xd02c24, 0xfaece4, 0xc82420], fx: 0.2, out: 0.25, ridged: { r: 0.021, n: 6, sides: 5, stem: 0.3 } },
  },
  buchiumiushi: {
    x1: -0.485, hw: 0.225, out: [[0, 0.95], [0.4, 1.04], [1, 0.95]], cap: [0.36, 0.38], H: [[0, 0.17], [0.35, 0.235], [0.7, 0.24], [1, 0.17]], capH: [0.24, 0.26], E: 0.022, dome: [2.2, 0.95], wave: [2.4, 0.03, 0.006], th: 0.005, n: 15,
    rim: [[0.02, 0xfbf8f0]], lanes: [0.45, 0.8], under: 0xf6f0e4,
    paint: (q) => mixHex(0xfdfbf5, 0xf2ece0, q.r),
    draw: ({ blob, rnd }) => {
      // 輪の斑：黒い突起が輪に集まる。輪の中は地の色で、小さな黒褐の点が入る。中央寄りに大きいもの
      const rings = [[0.3, 0.06, 0.05], [0.49, -0.14, 0.055], [0.62, 0.2, 0.046], [0.42, 0.36, 0.042], [0.3, -0.36, 0.046], [0.67, -0.34, 0.044], [0.13, 0.12, 0.032], [0.18, 0.58, 0.032], [0.54, 0.68, 0.034], [0.49, -0.64, 0.036], [0.76, 0.58, 0.03], [0.17, -0.62, 0.028], [0.91, -0.3, 0.028]];
      rings.forEach(([t, v, r], i) => {
        const o = { sides: 13, seed: i, sx: 1 + 0.2 * rnd(i, 2), rot: i };
        blob(t, v, r, mixHex(0x17130f, 0x2a211c, rnd(i, 1)), { ...o, jag: 0.2 });
        blob(t, v, r * 0.56, mixHex(0xf0e8da, 0xe2d6c6, rnd(i, 3)), { ...o, jag: 0.26, lift: 0.0055 });
        for (let k = 0; k < (r > 0.04 ? 4 : 2); k++) blob(t + Math.cos(k * 1.7 + i) * r * 0.26, v + Math.sin(k * 1.7 + i) * r * 1.1, 0.0045, 0x3a2c24, { sides: 5, seed: k, lift: 0.0072 });
      });
      // あいだの小さな黒褐の点（ふちにも）
      for (let j = 0; j < 90; j++) {
        const k = Math.sqrt((j + 0.5) / 90) * 0.97;
        const a = j * 2.39996;
        const [t, v] = [0.5 + 0.47 * k * Math.cos(a), 0.99 * k * Math.sin(a)];
        if (rings.some(([rt, rv, r]) => Math.hypot(t - rt, (v - rv) * 0.225) < r * 1.35)) continue;
        blob(t, v, 0.0042 + 0.0035 * rnd(j, 7), 0x2c221c, { sides: 5, seed: j, lift: 0.003 });
      }
    },
    bw: 0.13, foot: 1.1, body: (q) => mixHex(0xf8f2e6, 0xeee4d4, q.r),
    horn: { t: 0.17, v: 0.34, len: 0.14, cols: [0xf6f0e4, 0x3a2c26, 0xf2eadc, 0x241c18], fx: 0.15, out: 0.25, ridged: { r: 0.024, n: 6, sides: 5, stem: 0.28 } },
    gill: { t: 0.8, n: 7, r: 0.03, len: 0.15, back: 0.25, open: 0.9, splay: 0.45, fat: 1.3, fine: true, cols: [0xfaf6ec, 0x2c241f, 0xf6f0e4] },
  },
  buchedenoel: {
    x1: -0.485, hw: 0.165, out: [[0, 0.95], [0.4, 1.03], [1, 0.95]], cap: [0.3, 0.32], H: [[0, 0.18], [0.35, 0.225], [0.7, 0.23], [1, 0.17]], capH: [0.2, 0.22], E: 0.025, dome: [2.6, 0.85], wave: [3, 0.04, 0.008], th: 0.006, n: 17,
    rim: [[0.02, 0xd8aca0]], lanes: [0.45, 0.8], under: 0xc49a90,
    paint: (q) => mixHex(0xdcb2a6, 0xc89c92, q.r),
    draw: ({ streak, blob, rnd }) => {
      // 青黒い、短くふぞろいな縦の条：列ごとに始まりと長さをずらす
      for (let row = -6; row <= 6; row++) for (let i = 0; i < 6; i++) {
        const v = row / 6.6 + 0.05 * (rnd(i, row + 20) - 0.5);
        const t = 0.05 + (i + 0.7 * rnd(i, row + 40)) * 0.155;
        const l = 0.05 + 0.1 * rnd(i, row + 60);
        if (rnd(i, row + 80) < 0.14 || t + l > 0.97) continue;
        const w = 0.0028 + 0.0036 * rnd(i, row + 90);
        streak([[t, v, 0.0004], [t + l * 0.4, v + 0.03 * (rnd(i, row + 95) - 0.5), w], [t + l, v + 0.05 * (rnd(i, row + 97) - 0.5), 0.0004]], mixHex(0x2a2a40, 0x43405a, rnd(i, row + 99)), { sub: 2 });
      }
      for (let j = 0; j < 60; j++) blob(0.5 + 0.46 * Math.sqrt((j + 0.5) / 60) * Math.cos(j * 2.4), 0.96 * Math.sqrt((j + 0.5) / 60) * Math.sin(j * 2.4), 0.004, 0xeed0c6, { sides: 5, seed: j, lift: 0.003 }); // 細かい顆粒
    },
    bw: 0.115, foot: 1.08, body: (q) => mixHex(0xc49a90, 0xb48a82, q.r),
    horn: { t: 0.15, v: 0.36, len: 0.12, cols: [0x4a4256, 0x6a5a68, 0xc8a8a4, 0x3a3448], fx: 0.15, out: 0.2, sheath: 0x3a3448, ridged: { r: 0.02, n: 7, sides: 5, stem: 0.22 } },
    gill: { t: 0.84, n: 7, r: 0.03, len: 0.125, back: 0.25, splay: 0.45, fat: 1.35, fine: true, cols: [0xc8a09a, 0x4a4256, 0x8a7480], collar: { r: 0.042, h: 0.012, hex: 0x3a3448 } },
  },
  pineapple: {
    x1: -0.42, hw: 0.205, out: [[0, 0.92], [0.35, 1.04], [0.75, 0.98], [1, 0.86]], cap: [0.32, 0.34], H: [[0, 0.15], [0.35, 0.195], [0.7, 0.195], [1, 0.15]], capH: [0.2, 0.22], E: 0.032, dome: [2, 1], wave: [3, 0.03, 0.008], th: 0.009, n: 15,
    rim: [[0.01, 0xf2a02c], [0.02, 0xf4eeda]], lanes: [0.5], under: 0xf0e8d0,
    paint: (q) => (q.rim === 0 ? mixHex(0xf4aa34, 0xee961e, q.r) : mixHex(0xf8f4e4, 0xeee6d0, q.r)),
    draw: (D) => {
      const { streak, blob, P, W, out } = D;
      const pos = NODES.map(([t, v]) => P(t, v));
      NODES.forEach((a, i) => NODES.forEach((b, j) => {
        const d = pos[i].distanceTo(pos[j]);
        if (j <= i || d > 0.2 || (i * 5 + j * 3) % 7 === 1) return; // 稜線は、ところどころで途切れる
        ridge(D, a, b, 0.019, 0.026, 0xf6eed4, i % 2 ? 0xf4b428 : 0xf0a020);
        // 谷の線：稜線の両わきに平行に走る黒褐と橙の線
        const w = W((a[0] + b[0]) / 2);
        const [dx, dz] = [((b[0] - a[0]) * 0.92) / d, ((b[1] - a[1]) * w) / d];
        const at = (f, off) => [a[0] + (b[0] - a[0]) * f - (dz * off) / 0.92, Math.max(-0.95, Math.min(0.95, a[1] + (b[1] - a[1]) * f + (dx * off) / w))];
        for (const s of [1, -1]) {
          streak([[...at(0.3, s * 0.03), 0.0008], [...at(0.5, s * 0.034), 0.0058], [...at(0.7, s * 0.03), 0.0008]], (i + j + s) % 3 ? 0x2a1812 : 0xe88a1c, { sub: 1, lift: 0.003 });
        }
      }));
      for (const [t, v] of NODES) blob(t, v, 0.02, 0xf6bc34, { sides: 7, jag: 0.08, raise: 0.032, cap: 0.5, top: 0xf08c14, seed: t * 9, lift: 0.008 });
      // ふちへ下る稜線と、ふちの黒褐の短い放射線
      for (const s of [1, -1]) for (let i = 0; i < 13; i++) {
        const t = 0.07 + 0.072 * i;
        streak([[t, s * 0.79, 0.0008], [t + 0.004, s * 0.96, 0.0036]], i % 3 === 2 ? 0xe88a1c : 0x2a1812, { sub: 1, lift: 0.003 });
      }
      for (const [t, v] of [[0.03, 0.2], [0.03, -0.2], [0.97, 0.25], [0.97, -0.25]]) blob(t, v, 0.007, 0x2a1812, { sides: 5, sx: 1.8, sz: 0.6 });
      // 触角の後ろの黒褐の縦の縞
      for (const s of [1, -1]) {
        const c = P(0.16, s * 0.34);
        const dir = V(0.1, 1, s * 0.3).normalize();
        out.push([c.clone().add(V(-0.014, 0.02, 0.004)), c.clone().add(V(-0.014, 0.02, -0.004)), c.clone().addScaledVector(dir, 0.13).add(V(-0.022, 0, 0)), 0x24140e]);
      }
      // えら：2枚の主な葉がそれぞれ3つに分かれる。白に褐色のしま
      const c = P(0.83, 0).add(V(0, -0.006, 0));
      for (const s of [1, -1]) for (const [fx, fz, l] of [[0.45, 0.45, 0.13], [-0.2, 0.75, 0.145], [-0.8, 0.3, 0.13]]) frond(out, c.clone().add(V(0, 0, s * 0.012)), V(fx, 1, s * fz), l, 0.034, [0x3a221a, 0xf4ecd8, 0x6a4030]);
    },
    gill: false, bw: 0.13, foot: 1.08, body: (q) => (q.k === 1 ? 0xf0a838 : mixHex(0xf6f0de, 0xeae0c8, q.r)),
    horn: { t: 0.16, v: 0.34, len: 0.15, cols: [0xf6f0de, 0xd8c8a8, 0xf6f0de, 0x24140e], fx: 0.1, out: 0.3, ridged: { r: 0.023, n: 6, sides: 5, stem: 0.24 } },
  },
};
export { frond, ridge };
