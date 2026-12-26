import { V, mixHex, rnd, loft, feeler, ceras, rowsOf, finish } from './kit106.js';

/**
 * 第106弾：嚢舌類3種。全長1、+X が頭、y=0 が底。
 *   オオアリモ：黒いアリのような体。触角の間に白い斑、触手のように長くとがる足の前の角、先が白い紡錘形の突起が6列、細長い心嚢のふくらみ
 *   アリモ：体が細く頭が大きい。黒く、足のふち・頭の前・眼のまわりが灰色。突起は密で、内側ほど太く長く、先は褐色
 *   カンラン：前が広い卵形の体。半透明の褐色に細かい点。うちわ形の側葉（ふちは淡黄、内側に黄色い乳頭）が重なる。心膜が真っ白
 */
export function ooarimo() {
  const out = [];
  const K = 0x17151b;
  const B = loft(out, {
    w: [[0, 0.04], [0.05, 0.056], [0.14, 0.046], [0.4, 0.062], [0.65, 0.046], [0.85, 0.02], [1, 0.002]], h: [[0, 0.046], [0.05, 0.074], [0.14, 0.072], [0.4, 0.084], [0.65, 0.062], [0.85, 0.028], [1, 0.004]],
    n: 14, foot: 1.14, sole: 0xe8e8e2, paint: (q) => mixHex(K, 0x26232c, q.r),
  });
  B.blob(0.095, 0, 0.0235, 0xf8f8f2, { sides: 9, jag: 0.14, sx: 1.25, lift: 0.004, seed: 2 }); // 触角の間の白い斑
  for (const s of [-1, 1]) {
    const e = B.P(0.105, s * 0.17);
    ceras(out, e, V(0.2, 1, s * 0.2), 0.0145, 0.0088, [[0, 1, 0x0a0a0e], [0.6, 0.85, 0x0a0a0e], [1, 0, 0x0a0a0e]], { sides: 6 }); // 寄り合う眼
    const p = B.P(0.085, s * 0.5).add(V(0, -0.004, 0));
    feeler(out, [p, p.clone().add(V(0.02, 0.085, s * 0.03)), p.clone().add(V(0.012, 0.17, s * 0.075))], 0.0125, 0.0065, [[0, 0x2a2630], [0.3, K]], { sides: 5 });
    feeler(out, [V(0.482, 0.016, s * 0.028), V(0.5, 0.015, s * 0.075), V(0.482, 0.013, s * 0.135)], 0.0115, 0.0045, [[0, 0x2c2832], [0.4, 0x3a3640], [0.8, 0xa8a4a8]], { sides: 4 }); // 長くとがる足の前の角
  }
  // 心嚢のふくらみ：触角の後ろから背の中ほどまで、細長い
  ceras(out, B.P(0.15, 0).add(V(0, -0.012, 0)), V(-1, 0.02, 0), 0.31, 0.022, [[0, 0.15, 0x2e2a36], [0.2, 0.85, 0x34303e], [0.6, 1, 0x3a3644], [1, 0, 0x2e2a36]], { sides: 6 });
  rowsOf(B, [[0.27, 3, 0.74], [0.175, 4, 0.98], [0.08, 4, 1.1], [-0.02, 4, 1.08], [-0.12, 3, 0.92], [-0.22, 3, 0.68]], { v: [0.32, 0.8], th: [0.2, 1.32], lean: [-0.12, 0.85], taper: 0.3, jit: 0.2, arch: 0.02 }, (o, d, k, q) => {
    const g = mixHex(0x201d26, 0x141218, q.r);
    ceras(out, o, d, 0.185 * k, 0.0245 * k ** 0.6, [[0, 0.38, g], [0.3, 0.95, mixHex(g, 0x4a4656, 0.25)], [0.6, 0.92, g], [0.84, 0.5, g], [1, 0, 0xfafaf6]], { sides: 4, bend: V(-0.04, 0.05, 0) });
  });
  return finish(out);
}

export function arimoumiushi() {
  const out = [];
  const [K, GR] = [0x171416, 0x8c888a];
  const B = loft(out, {
    w: [[0, 0.064], [0.05, 0.078], [0.11, 0.074], [0.2, 0.05], [0.42, 0.058], [0.68, 0.044], [0.86, 0.022], [1, 0.002]], h: [[0, 0.05], [0.05, 0.084], [0.11, 0.09], [0.2, 0.078], [0.42, 0.082], [0.68, 0.058], [0.86, 0.028], [1, 0.004]],
    n: 15, foot: 1.12, nose: 0.12, sole: 0xa09c9c, paint: (q) => (q.last ? mixHex(GR, 0x787476, q.r) : mixHex(K, 0x242022, q.r)),
  });
  B.streak([[0.012, -0.86, 0.003], [0.002, -0.4, 0.0048], [0.014, 0, 0.004], [0.002, 0.4, 0.0048], [0.012, 0.86, 0.003]], 0x747072, { sub: 3, lift: 0.003 }); // 頭の前のふち（中央がわずかにくぼむ）
  for (const s of [-1, 1]) {
    B.blob(0.125, s * 0.42, 0.02, 0x5c585a, { sides: 8, jag: 0.3, sx: 1.35, lift: 0.003 });
    B.blob(0.125, s * 0.42, 0.0072, 0x0a0a0c, { sides: 7, jag: 0, lift: 0.0055 });
    const p = B.P(0.075, s * 0.46).add(V(0, -0.004, 0));
    feeler(out, [p, p.clone().add(V(0.05, 0.07, s * 0.035)), p.clone().add(V(0.085, 0.155, s * 0.085))], 0.0105, 0.0068, [[0, K], [0.55, 0x2c2628], [0.88, 0x6c5a50]], { sides: 5 }); // 細長い棒の触角
  }
  rowsOf(B, [[0.235, 2, 0.72], [0.165, 3, 0.95], [0.09, 3, 1.08], [0.015, 3, 1.12], [-0.06, 3, 1.05], [-0.14, 2, 0.9], [-0.22, 2, 0.72], [-0.3, 1, 0.52]], { v: [0.18, 0.78], th: [0.16, 1.35], lean: [0.1, 0.95], taper: 0.45, jit: 0.24 }, (o, d, k, q) => {
    const g = mixHex(0x221e20, 0x131113, q.r);
    ceras(out, o, d, 0.17 * k, 0.034 * k ** 0.75, [[0, 0.32, g], [0.26, 0.92, g], [0.52, 1, mixHex(g, 0x4c4648, 0.22)], [0.84, 0.5, g], [1, 0, 0xa06a3c]], { sides: 5 });
  });
  return finish(out);
}

/** うちわ形の側葉。base から dir へ伸び、face が背の内側（黄色い乳頭の付く面）の向き */
function fan(out, film, base, dir, face, len, wide, seed, warts) {
  const d = dir.clone().normalize();
  const f = face.clone().addScaledVector(d, -face.dot(d)).normalize();
  const z = d.clone().cross(f).normalize();
  const hw = (u) => 0.16 + 0.84 * Math.sin(Math.PI * Math.min(1, u) ** 0.85 * 0.62) ** 0.9;
  const at = (u, k, lift = 0) => {
    const p = base.clone().addScaledVector(d, len * u * (1 - 0.24 * k * k)).addScaledVector(z, wide * hw(u) * k).addScaledVector(f, wide * (-0.42 * u * u + 0.24 * k * k * u + 0.07 * Math.sin(k * 5 + seed) * u * u) + lift);
    return p.setY(Math.max(0.004, p.y)); // 底より下へ垂れない
  };
  const ks = [-1, -0.62, 0, 0.62, 1];
  const us = [0, 0.4, 0.92, 1];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    const [a, b, c, e] = [at(us[i], ks[j]), at(us[i], ks[j + 1]), at(us[i + 1], ks[j]), at(us[i + 1], ks[j + 1])];
    const hex = i === 2 ? 0xeee4b0 : i === 0 ? mixHex(0xe8e0cc, 0xcab894, rnd(j, seed)) : mixHex(0xae9468, 0x9a8056, rnd(j + 4 * i, seed));
    (i === 2 ? out : film).push([a, b, c, hex], [b, e, c, hex]);
  }
  for (const s of [-1, 1]) { const [p, q] = [at(0.4, s * 0.93), at(0.4, s)]; const [r, t] = [at(0.92, s * 0.93), at(0.92, s)]; out.push([p, q, r, 0xeee4b0], [q, t, r, 0xeee4b0]); } // わきのふち
  for (let i = 0; i < 6; i++) { // 肉桂色の斑（両面に見える）
    const c = at(0.3 + 0.55 * ((i * 0.618 + 0.1 * seed) % 1), 0.72 * (((i * 0.37 + rnd(i, seed)) % 1) * 2 - 1));
    const r = wide * (0.055 + 0.05 * rnd(i, seed + 2));
    const [x, y] = [d.clone().multiplyScalar(r), z.clone().multiplyScalar(r)];
    for (const l of i % 2 ? [0.0035] : [-0.0035]) { const o = c.clone().addScaledVector(f, l); out.push([o.clone().add(x), o.clone().add(y), o.clone().sub(y), 0x6a4626], [o.clone().sub(x), o.clone().add(y), o.clone().sub(y), 0x6a4626]); }
  }
  if (warts) for (const [u, k, r] of [[0.52, 0.1, 0.15], [0.3, -0.05, 0.09]]) ceras(out, at(u, k), f.clone().addScaledVector(d, 0.3), wide * r * 2, wide * r, [[0, 1, 0xf4c828], [0.6, 0.8, 0xf8d848], [1, 0, 0xfae470]], { sides: 4 }); // 黄色い乳頭：大と小
}

export function kanranumiushi() {
  const [out, film] = [[], []];
  const C = 0xa48a60;
  const B = loft(out, {
    x0: 0.48, x1: -0.5, w: [[0, 0.075], [0.06, 0.105], [0.2, 0.115], [0.42, 0.125], [0.7, 0.09], [0.9, 0.04], [1, 0.006]], h: [[0, 0.045], [0.06, 0.072], [0.2, 0.09], [0.42, 0.1], [0.7, 0.075], [0.9, 0.034], [1, 0.006]],
    n: 15, foot: 1.06, sole: 0xcab894, paint: (q) => (q.last ? mixHex(0xc4b08a, 0xb49e76, q.r) : mixHex(C, 0x8e744e, q.r)),
  });
  for (let i = 0; i < 80; i++) B.blob(0.02 + 0.94 * rnd(i, 1) ** 1.3, 0.94 * (rnd(i, 2) * 2 - 1), 0.0042, 0x4a3420, { sides: 4, seed: i, lift: 0.0025 }); // 細かい暗褐の点
  // 真っ白な心膜
  ceras(out, B.P(0.27, 0).add(V(0, -0.014, 0)), V(-1, 0.02, 0), 0.17, 0.034, [[0, 0.3, 0xfcfcf8], [0.3, 1, 0xffffff], [0.7, 0.85, 0xfcfcf8], [1, 0, 0xf4f0e4]], { sides: 7 });
  for (const s of [-1, 1]) {
    // 二又の触角：先は丸い。淡褐の縦線
    const p = B.P(0.075, s * 0.42).add(V(0, -0.006, 0));
    const m = p.clone().add(V(0.03, 0.07, s * 0.03));
    feeler(out, [p, p.clone().lerp(m, 0.5).add(V(0.004, 0, 0)), m], 0.0165, 0.0135, [[0, 0xb8a07a], [0.5, 0xc8b48e]], { sides: 6, m: 1, fat: (u) => (u > 0.9 ? 0 : 1) });
    for (const [e, r] of [[V(0.058, 0.062, s * 0.02), 0.0125], [V(-0.012, 0.075, s * 0.05), 0.0125]]) ceras(out, p.clone().lerp(m, 0.42), e.clone().add(V(0.012, 0.03, s * 0.012)), 0.112, r, [[0, 0.8, 0xc8b48e], [0.5, 0.9, 0xc0aa82], [0.88, 0.85, 0xcab894], [1, 0, 0xdccca8]], { sides: 6 });
    out.push([p.clone().add(V(0.004, 0.012, s * 0.0165)), m.clone().add(V(0.004, 0, s * 0.0145)), p.clone().add(V(0.01, 0.012, s * 0.016)), 0x6a4c2c]);
    feeler(out, [V(0.465, 0.03, s * 0.055), V(0.49, 0.027, s * 0.078), V(0.5, 0.022, s * 0.1)], 0.0135, 0.006, [[0, 0xb8a07a]], { sides: 5, m: 1 }); // 短くとがる口触手
    B.blob(0.15, s * 0.3, 0.0068, 0x14100c, { sides: 6, jag: 0, lift: 0.004 });
    // 側葉：[t, 外側の v, 大きさ] の列。前の列ほど前へ、後ろの列ほど後ろへ開く。内側に小さめの葉を重ねる
    [[0.2, 0.62], [0.34, 0.92], [0.49, 1], [0.64, 0.9], [0.79, 0.66]].forEach(([t, k], i) => {
      const lean = -0.35 + 0.32 * i;
      const put = (dt, v, a, kk, warts, sd) => {
        const base = B.P(t + dt, s * v).addScaledVector(B.N(t + dt, s * v), -0.006);
        const l = lean + 0.12 * (rnd(i, sd) - 0.5);
        const dir = V(-Math.sin(l), Math.cos(a) * Math.cos(l), s * Math.sin(a) * Math.cos(l));
        const face = V(-0.45, Math.sin(a), -s * Math.cos(a) * 0.9);
        fan(out, film, base, dir, face, 0.27 * kk, 0.135 * kk, i * 7 + sd + (s > 0 ? 3 : 0), warts);
      };
      put(0, 0.8, 1.08, k, false, 1);
      put(0.045, 0.5, 0.62, k * 0.86, true, 2);
    });
  }
  // 頭のすぐ後ろの小さな葉
  for (const s of [-1, 1]) fan(out, film, B.P(0.17, s * 0.62), V(0.35, 0.55, s * 0.75), V(-0.6, 0.6, -s * 0.5), 0.13, 0.068, 40 + s, false);
  return finish(out, film, 0.86);
}
