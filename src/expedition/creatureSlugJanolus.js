import { V, mix, loft, feeler, ceras, eyes, finish, rnd } from './creatureSlugLoft.js';
import { ridged } from './creatureSlugMantleParts.js';

/**
 * 突起が背のふちに並ぶ種（第7弾、2026-12-23、参照なし型）：コヤナギ・ハナヤギ（コヤナギウミウシ科：さやが透けて中の管が見える）と、マツカサ（マツカサウミウシ科：松かさ形の突起）。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   コヤナギ Janolus toyamensis　　灰黄の半透明。突起は背のふちに 1〜2 列、紡錘形で先が細くとがり、後ろほど長い。中の管は濃緑、先の少し下にクロムイエローの斑、頂は赤褐。
 *   　　　　　　　　　　　　　　　　触角は太く短く、あいだに黒い隆起。不透明白の短い縦線、体側と足のふちに暗褐の点（突起の数 片側 11・内側 8 は推定）
 *   ハナヤギ Antiopella fusca　　　　半透明の黄白。触角の間の隆起から背の正中に橙の線、尾は白い線。突起は多く長く、触角の前にも並ぶ。中に褐色の管、先の手前に橙の帯、先は不透明な白。触角のひだ約 20 枚、先は白
 *   マツカサ Doto japonica　　　　　 半透明白に黒い小斑。突起 5〜6 対、表面は球状の小突起。触角は平滑で中ほどに黒い輪、根元にさや
 */

/** 透けるさやと中の管をもつ突起。film に半透明の面、out に管・先の色 */
function sheathed(out, film, base, dir, len, r, { skin, gut, band, tip, fleck, at: [t1, t2] = [0.78, 0.9] }, bend) {
  ceras(film, base, dir, len * 0.93, r, [[0, 0.35, skin], [0.3, 0.95, skin], [0.62, 0.9, skin], [1, 0.14, skin]], { sides: 4, bend });
  ceras(out, base, dir, len, r, [[0, 0.26, gut], [t1, 0.28, gut], [t2, 0.3, band], [1, 0, tip]], { sides: 3, bend });
  if (fleck != null) { // さやの面の、不透明白の短い縦線
    const d = dir.clone().normalize();
    const n = V(0, d.x, 0).add(V(0.3, 0.5, Math.sign(base.z || 1))).normalize();
    for (const f of [0.35, 0.58]) {
      const c = base.clone().addScaledVector(d, len * f).addScaledVector(n, r * 0.98);
      if (bend) c.addScaledVector(bend, f * f);
      const q = d.clone().cross(n).normalize().multiplyScalar(r * 0.12);
      out.push([c.clone().add(q), c.clone().sub(q), c.clone().addScaledVector(d, len * 0.13), fleck]);
    }
  }
}

const JANOLUS = {
  koyanagi: {
    w: [[0, 0.05], [0.06, 0.088], [0.25, 0.1], [0.55, 0.096], [0.8, 0.055], [1, 0.004]], h: [[0, 0.04], [0.06, 0.075], [0.25, 0.1], [0.55, 0.1], [0.8, 0.055], [1, 0.006]],
    paint: (q) => (q.last ? mix(0xe4dcb8, 0xd8cfa6, q.r) : mix(0xdcd4b0, 0xccc49c, q.r)), sole: 0xe6dfc0,
    ceras: { skin: 0xe6e2c4, gut: 0x2a5230, band: 0xf6cc14, tip: 0xa04424, fleck: 0xffffff }, r: 0.03, len: (u) => 0.14 + 0.12 * u,
    rows: [{ n: 11, v: 0.78, a: 1.05, k: 1 }, { n: 8, v: 0.52, a: 0.55, k: 0.9 }], from: 0.1, to: 0.93,
    rhino: { len: 0.1, r: 0.02, cols: [0x5a4432, 0xc4b88c, 0xe0d8b4, 0xf6cc14], n: 3 }, oral: [[0, 0x5a4432], [0.5, 0xf0c828], [0.75, 0xe0d8b4]],
    draw: (B, out) => {
      for (let i = 0; i < 34; i++) B.blob(0.05 + 0.9 * rnd(i, 71), 0.62 * (rnd(i, 72) * 2 - 1), 0.0045, 0xffffff, { sides: 5, sx: 2.6, sz: 0.6, seed: i });
      for (const s of [-1, 1]) for (let i = 0; i < 15; i++) B.blob(0.05 + 0.06 * i, s * (0.72 + 0.2 * rnd(i, 73)), 0.006, 0x4a3420, { sides: 5, seed: i });
      B.streak([[0.075, -0.3, 0.003], [0.07, 0, 0.0085], [0.075, 0.3, 0.003]], 0x1c1814, { sub: 2, lift: 0.008 }); // 触角の間の黒い隆起
    },
  },
  hanayagi: {
    w: [[0, 0.05], [0.06, 0.08], [0.25, 0.09], [0.55, 0.085], [0.8, 0.045], [1, 0.003]], h: [[0, 0.04], [0.06, 0.07], [0.25, 0.09], [0.55, 0.088], [0.8, 0.045], [1, 0.005]],
    paint: (q) => mix(0xf2ead2, 0xe6dcc0, q.r), sole: 0xf0e8d4,
    ceras: { skin: 0xf4efe0, gut: 0x8a5a34, band: 0xf0861c, tip: 0xffffff }, r: 0.022, len: (u) => 0.19 + 0.05 * Math.sin(u * 3.1),
    rows: [{ n: 15, v: 0.86, a: 1.2, k: 0.82 }, { n: 13, v: 0.68, a: 0.8, k: 1 }, { n: 11, v: 0.5, a: 0.42, k: 1.02 }], from: 0.02, to: 0.92,
    rhino: { len: 0.13, r: 0.018, cols: [0xf0e6cc, 0xe0c8a0, 0xf6eedc, 0xffffff], n: 7 }, oral: [[0, 0xf0e6cc], [0.6, 0xffffff]],
    draw: (B) => {
      B.streak([[0.05, 0, 0.004], [0.1, 0, 0.009], [0.4, 0, 0.007], [0.66, 0, 0.004]], 0xee7c18, { sub: 4, lift: 0.004 });
      B.streak([[0.66, 0, 0.004], [0.85, 0, 0.005], [0.99, 0, 0.002]], 0xffffff, { sub: 3, lift: 0.004 });
      B.blob(0.075, 0, 0.018, 0xf08a28, { sides: 7, raise: 0.014, jag: 0.15, sz: 1.5 });
    },
  },
};

export function janolus(c) {
  const S = JANOLUS[c.id];
  const [out, film] = [[], []];
  const B = loft(out, { x0: 0.44, x1: -0.5, w: S.w, h: S.h, foot: 1.12, n: 18, paint: S.paint, sole: S.sole });
  S.draw(B, out);
  S.rows.forEach(({ n, v, a, k }, j) => {
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const u = (i + (j % 2) * 0.5) / n;
      const t = S.from + (S.to - S.from) * u + (rnd(i, j + s) - 0.5) * 0.02;
      const base = B.P(t, s * v).addScaledVector(B.N(t, s * v), -0.006);
      const turn = 1.35 - 2.5 * u; // 前の突起は前へ、後ろの突起は後ろへ開く
      const th = a + (rnd(i, j + s + 5) - 0.5) * 0.25;
      const dir = V(Math.sin(th) * Math.sin(turn) * 0.9 - 0.12, Math.cos(th) + 0.12, s * Math.sin(th) * Math.cos(turn * 0.9)).normalize();
      const len = S.len(u) * k * (0.86 + 0.26 * rnd(i, j + s + 8)) * (u > 0.85 ? 0.8 : 1);
      sheathed(out, film, base, dir, len, S.r * (0.85 + 0.3 * u * (c.id === 'koyanagi' ? 1 : 0)), S.ceras, V(-0.12 * len, 0.05 * len, 0));
    }
  });
  for (const s of [-1, 1]) {
    ridged(out, B.P(0.085, s * 0.34).add(V(0, -0.005, 0)), V(0.2, 1, s * 0.3).normalize(), S.rhino.len, S.rhino.r, S.rhino.cols, { n: S.rhino.n, sides: 5, stem: 0.28 });
    const m = V(0.43, 0.03, s * 0.035);
    feeler(out, [m, m.clone().add(V(0.03, 0.004, s * 0.022)), m.clone().add(V(0.05, 0, s * 0.05))], 0.012, 0.006, S.oral, { sides: 4 });
  }
  return finish(out, film, 0.3);
}

export function doto() {
  const out = [];
  const B = loft(out, { x0: 0.45, x1: -0.5, w: [[0, 0.045], [0.06, 0.06], [0.2, 0.05], [0.5, 0.052], [0.8, 0.034], [1, 0.003]], h: [[0, 0.035], [0.06, 0.06], [0.2, 0.066], [0.5, 0.07], [0.8, 0.045], [1, 0.005]], foot: 1.1, n: 16, paint: (q) => mix(0xf6f4ec, 0xe8e4d8, q.r), sole: 0xf4f0e6 });
  for (let i = 0; i < 46; i++) B.blob(0.03 + 0.92 * rnd(i, 81), 0.78 * (rnd(i, 82) * 2 - 1), 0.0045 + 0.005 * rnd(i, 83), 0x1c1a1a, { sides: 5, jag: 0.4, seed: i, lift: 0.002 });
  // 松かさ形の突起：6対。太い芯に、丸い小突起の輪が4段（先に1つ）
  const at = [[0.24, 0.8], [0.36, 1], [0.49, 1.05], [0.62, 0.95], [0.74, 0.76], [0.85, 0.54]];
  at.forEach(([t, k], i) => [-1, 1].forEach((s) => {
    const kk = k * (0.94 + 0.12 * rnd(i, s + 4));
    const base = B.P(t, s * 0.62).add(V(0, -0.008, 0));
    const dir = V(0.12 - 0.09 * i, 1, s * 0.75).normalize();
    const [x] = [V(1, 0, 0).addScaledVector(dir, -dir.x).normalize()];
    const z = dir.clone().cross(x);
    const L = 0.165 * kk;
    ceras(out, base, dir, L, 0.045 * kk, [[0, 0.34, 0xf0e6da], [0.3, 0.85, 0xe8bca4], [0.6, 0.9, 0xe6b49a], [0.85, 0.55, 0xeac4ae], [1, 0, 0xf6e8dc]], { sides: 6 });
    [[0.26, 5, 0.82], [0.52, 6, 0.96], [0.78, 5, 0.72]].forEach(([f, n, w], ring) => {
      for (let j = 0; j < n; j++) {
        const a = ((j + ring * 0.5) / n) * 6.2832;
        const d = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a)).addScaledVector(dir, 0.35).normalize();
        const c = base.clone().addScaledVector(dir, L * f).addScaledVector(d, 0.045 * kk * w * 0.72);
        ceras(out, c, d, 0.032 * kk, 0.0165 * kk, [[0, 0.8, 0xf4e6da], [0.6, 0.95, mix(0xfaf0e6, 0xf2dccc, rnd(j, ring))], [1, 0, 0xffffff]], { sides: 4 });
      }
    });
    ceras(out, base.clone().addScaledVector(dir, L * 0.92), dir, 0.03 * kk, 0.018 * kk, [[0, 0.7, 0xf4e6da], [0.55, 1, 0xfaf0e6], [1, 0, 0xffffff]], { sides: 4 });
  }));
  for (const s of [-1, 1]) {
    // 触角：らっぱ形のさやから、平滑で細い触角が立つ（中ほどに黒い輪）
    const o = B.P(0.09, s * 0.42).add(V(0, -0.006, 0));
    const d = V(0.12, 1, s * 0.35).normalize();
    ceras(out, o, d, 0.06, 0.024, [[0, 0.5, 0xf4f0e6], [0.6, 0.62, 0xf4f0e6], [1, 1, 0xfaf8f2], [0.9, 0.5, 0xd8d2c4]], { sides: 6 });
    ceras(out, o, d, 0.17, 0.0095, [[0.2, 1, 0xf6f4ec], [0.52, 0.95, 0xf6f4ec], [0.64, 0.9, 0x1c1a1a], [1, 0, 0xfaf8f2]], { sides: 5 });
    B.blob(0.02, s * 0.5, 0.02, 0xf4f0e6, { sides: 6, raise: 0.012, jag: 0.1 });
  }
  eyes(B, 0.13, 0.5, 0.006);
  return finish(out);
}
