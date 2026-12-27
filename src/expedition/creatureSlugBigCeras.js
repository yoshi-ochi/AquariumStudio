import { V, mix, rnd, loft, ceras, feeler, eyes, finish } from './creatureSlugLoft.js';
import { ridged } from './creatureSlugMantleParts.js';
import { blade } from './creatureSlugBlade.js';

/**
 * 突起の形に特徴のある種と、角のあるニシキウミウシの仲間（第23弾、2026-12-23、参照なし型）。全長1に正規化、+X が頭、y=0 が底。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　　　記載の形と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   ドーナツマツカサ Doto greenamyeri　　　　突起は4〜5対で背をおおい、同心の輪が3〜5段（重ねたパンケーキ）。輪は灰〜黒褐で金橙のふち／触角は暗褐で先が灰、さやは基部が白・上が黒／正中に暗褐の帯、体側に金橙の帯　輪 4段・5対
 *   カナサンコヤナギ Janolus savinkini　　　クリーム黄〜薄橙。平滑な紡錘形の突起が 100 本以上、先寄りに幅広い紫の輪、頂は不透明な青／触角も同じ配色、間に襞のある隆起　　突起 84 本に間引き
 *   キッカミノ Phyllodesmium magnum　　　　半透明の白に褐色（褐虫藻）、突起は大きく平たく、先は乳黄で少し内へ巻く。菊の花びらのよう／触角は平滑で口触手の約半分　　　　　　列 8、片側 26 枚
 *   テヌウニシキ Ceratosoma tenue　　　　　 高く細長い体。頭の細いひさし、くびで途切れて小さな葉、えらの前に大きな葉、その後ろに長く曲がる角／橙褐色の地（リザード島の型）に白いしみと白いふち、白い所に橙黄色の斑が密、外套のふちに破線の紫線、足のふちに紫斑
 */
const MAKE = {
  donutsmatsukasa(out) {
    const [DK, GO, GY, W] = [0x2c2422, 0xf0a828, 0x8c857e, 0xf6f2e8];
    const B = loft(out, { x0: 0.44, x1: -0.48, w: [[0, 0.05], [0.06, 0.066], [0.2, 0.06], [0.5, 0.064], [0.8, 0.042], [1, 0.004]], h: [[0, 0.04], [0.06, 0.068], [0.2, 0.074], [0.5, 0.08], [0.8, 0.052], [1, 0.006]], foot: 1.1, n: 17, sole: 0xe8e2d6, paint: (q) => (q.k <= 1 ? mix(DK, 0x3a302c, q.r) : q.k === 2 ? mix(GO, 0xe89c1c, q.r) : mix(0xb8b0a6, 0xa49c92, q.r)) });
    [[0.27, 0.86], [0.42, 1.04], [0.57, 1.06], [0.71, 0.88], [0.84, 0.62]].forEach(([t, k], i) => [-1, 1].forEach((s) => {
      const kk = k * (0.95 + 0.1 * rnd(i, s + 4));
      const d = V(0.1 - 0.13 * i, 1, s * 0.62).normalize();
      const base = B.P(t, s * 0.55).add(V(0, -0.01, 0));
      const nodes = [[0, 0.3, 0xe8dcc8], [0.14, 0.42, 0xd8ccb8]];
      // 重ねたパンケーキ：細い金橙のふち → 灰〜黒褐の輪 → 金橙 → くびれ
      [0.88, 1, 0.92, 0.68].forEach((w, j) => { const u = 0.17 + 0.195 * j; nodes.push([u, w * 0.8, 0x5c524c], [u + 0.018, w, GO], [u + 0.105, w, j % 2 ? DK : 0x7c746c], [u + 0.128, w * 0.86, GO], [u + 0.16, w * 0.62, 0xa89e92]); });
      nodes.push([0.96, 0.3, GO], [1, 0, GY]);
      ceras(out, base, d, 0.205 * kk, 0.082 * kk, nodes, { sides: 9 });
    }));
    for (const s of [-1, 1]) {
      const o = B.P(0.1, s * 0.42).add(V(0, -0.006, 0));
      const d = V(0.15, 1, s * 0.32).normalize();
      ceras(out, o, d, 0.07, 0.02, [[0, 0.7, W], [0.55, 0.75, W], [0.9, 1.05, DK], [1, 1.1, GO], [0.88, 0.55, DK]], { sides: 7 }); // さや
      ceras(out, o, d, 0.175, 0.0105, [[0.25, 1, GO], [0.45, 1, GO], [0.82, 0.8, 0x3a2c26], [1, 0, 0xa8a29c]], { sides: 5 });
      B.streak([[0.05, s * 0.6, 0.001], [0.03, s * 0.42, 0.0034], [0.055, s * 0.24, 0.0034], [0.085, s * 0.4, 0.001]], GO, { sub: 3, lift: 0.003 }); // 触角の下の金色のループ
      ceras(out, V(0.43, 0.03, s * 0.045), V(0.5, 0.15, s), 0.05, 0.022, [[0, 0.9, 0xb8b0a6], [0.55, 1, DK], [0.85, 0.7, GO], [1, 0, W]], { sides: 6 }); // 耳形の口幕
    }
    eyes(B, 0.14, 0.45, 0.005);
  },
  kanasankoyanagi(out) {
    const [C, D, PU, BL] = [0xf8dc9c, 0xf4c878, 0x8c3cc4, 0x5cb4f8];
    const B = loft(out, { x0: 0.42, x1: -0.48, w: [[0, 0.05], [0.06, 0.084], [0.25, 0.1], [0.55, 0.098], [0.8, 0.055], [1, 0.004]], h: [[0, 0.04], [0.06, 0.075], [0.25, 0.098], [0.55, 0.098], [0.8, 0.055], [1, 0.006]], foot: 1.12, n: 18, sole: 0xf8ecd0, paint: (q) => mix(C, 0xf4d08c, q.r) });
    // 突起：背のふちを囲む4列。前は前へ、後ろは後ろへ開く
    [[13, 0.86, 1.25, 0.78], [12, 0.72, 0.92, 0.95], [10, 0.56, 0.6, 1], [7, 0.4, 0.3, 1]].forEach(([n, v, a, k], j) => {
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
        const u = (i + (j % 2) * 0.5) / n;
        const t = 0.03 + (j === 3 ? 0.14 + 0.66 * u : 0.92 * u) + (rnd(i, j + s) - 0.5) * 0.02;
        const turn = 1.35 - 2.6 * u;
        const th = a + (rnd(i, j + s + 5) - 0.5) * 0.28;
        const d = V(Math.sin(th) * Math.sin(turn) - 0.08, Math.cos(th) + 0.1, s * Math.sin(th) * Math.cos(turn * 0.9)).normalize();
        const l = 0.195 * k * (0.84 + 0.3 * rnd(i, j + s + 8)) * (u > 0.85 || u < 0.08 ? 0.8 : 1);
        const c = mix(C, D, rnd(i, j + s + 2));
        ceras(out, B.P(t, s * v).addScaledVector(B.N(t, s * v), -0.006), d, l, 0.0235, [[0, 0.4, c], [0.3, 0.95, c], [0.62, 1, mix(c, 0xfaf0c8, 0.4)], [0.84, 0.72, PU], [0.93, 0.4, BL], [1, 0, BL]], { sides: 5, bend: V(-0.1 * l, 0.06 * l, 0) });
      }
    });
    for (const s of [-1, 1]) {
      const p = B.P(0.09, s * 0.26).add(V(0, -0.005, 0));
      const d = V(0.25, 1, s * 0.3).normalize();
      ridged(out, p, d, 0.125, 0.019, [C, 0xf0b858, 0xfae8b8, PU], { n: 6, sides: 5, stem: 0.24 });
      ceras(out, p.clone().addScaledVector(d, 0.112), d, 0.03, 0.0125, [[0, 0.9, PU], [0.45, 0.8, PU], [1, 0, BL]], { sides: 5 });
      const m = V(0.41, 0.03, s * 0.035);
      feeler(out, [m, m.clone().add(V(0.03, 0.004, s * 0.025)), m.clone().add(V(0.055, 0, s * 0.055))], 0.0125, 0.006, [[0, C], [0.6, 0xfaf0d0]], { sides: 4 });
    }
    B.blob(0.085, 0, 0.022, 0xf0b858, { sides: 8, jag: 0.3, raise: 0.02, cap: 0.6, top: 0xfae0a0 }); // 触角の間の襞のある隆起
  },
  kikkamino(out) {
    const [Y, BR, T] = [0xe4d4b0, 0xa8845c, 0xf8ecc0];
    const B = loft(out, { x0: 0.4, w: [[0, 0.03], [0.05, 0.058], [0.18, 0.062], [0.42, 0.07], [0.68, 0.046], [0.88, 0.02], [1, 0.003]], h: [[0, 0.03], [0.05, 0.056], [0.18, 0.066], [0.42, 0.074], [0.68, 0.048], [0.88, 0.02], [1, 0.004]], n: 18, foot: 1.3, sole: 0xf0e8d4, paint: (q) => (q.last ? mix(T, 0xf0e2b4, q.r) : mix(Y, 0xd4c094, q.r)) });
    for (let i = 0; i < 60; i++) B.blob(0.04 + 0.92 * rnd(i, 1), 0.8 * (rnd(i, 2) * 2 - 1), 0.0042, BR, { sides: 5, jag: 0.3, seed: i });
    for (const v of [0, 0.3, -0.3]) B.streak([[0.12, v, 0.001], [0.35, v, 0.0034], [0.7, v * 0.9, 0.0026], [0.95, 0, 0.001]], 0x8c9cd8, { sub: 4, lift: 0.003 }); // 光を受けて光る青紫
    // 菊の花びらのような平たい突起：中ほどが広く、先は内へ巻く
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) for (let j = 0; j < (i < 7 ? 3 : 2); j++) {
      const t = 0.17 + 0.085 * i + 0.014 * j;
      const k = [0.72, 0.9, 1, 1.04, 1.02, 0.95, 0.84, 0.68, 0.5][i] * [1, 0.86, 0.66][j];
      const a = 0.42 + 0.36 * j + 0.12 * (rnd(i, j + s) - 0.5);
      const lean = -0.2 + 0.15 * i + 0.22 * (rnd(i, j + s + 4) - 0.5);
      const d = V(-Math.sin(lean), Math.cos(a) * Math.cos(lean), s * Math.sin(a) * Math.cos(lean));
      blade(out, B.P(t, s * (0.36 + 0.2 * j)).add(V(0, -0.005, 0)), d, V(0.55, -0.35, s * 0.75), 0.27 * k, 0.047 * (0.5 + 0.5 * k), [mix(0xa88c78, 0x94786c, rnd(i, j)), 0xc0b0dc, T], { bow: -0.22, seed: i * 5 + j });
    }
    for (const s of [-1, 1]) {
      const p = B.P(0.11, s * 0.35);
      feeler(out, [p, p.clone().add(V(0.02, 0.055, s * 0.025)), p.clone().add(V(0.028, 0.11, s * 0.05))], 0.0125, 0.0058, [[0, Y], [0.66, T]], { sides: 5 });
      feeler(out, [V(0.39, 0.035, s * 0.028), V(0.45, 0.045, s * 0.09), V(0.485, 0.05, s * 0.17)], 0.0135, 0.0045, [[0, Y], [0.6, T]], { sides: 5 });
      feeler(out, [V(0.36, 0.012, s * 0.055), V(0.365, 0.012, s * 0.085), V(0.345, 0.012, s * 0.115)], 0.01, 0.004, [[0, T]], { sides: 4 });
    }
    eyes(B, 0.13, 0.5, 0.0045);
  },
  tenuunishiki(out) {
    const [W, BR, OR, PU, DP] = [0xf8f0e0, 0xb0682c, 0xf6b43c, 0x9c5cd0, 0x6828b8];
    const B = loft(out, { w: [[0, 0.045], [0.05, 0.062], [0.2, 0.058], [0.42, 0.074], [0.6, 0.06], [0.82, 0.042], [1, 0.006]], h: [[0, 0.055], [0.05, 0.09], [0.2, 0.125], [0.42, 0.195], [0.52, 0.215], [0.62, 0.17], [0.82, 0.1], [1, 0.012]], n: 22, foot: 1.28, sole: 0xf4e4d4, paint: (q) => (q.last ? (q.i % 2 ? PU : mix(W, 0xf0dcd0, q.r)) : mix(BR, 0x985420, q.r)) });
    // 背の正中とわきの白いしみ、その上に散る橙黄の斑
    for (let i = 0; i < 26; i++) { const t = 0.05 + 0.9 * ((i * 0.618) % 1); B.blob(t, i % 2 ? 0.16 * (rnd(i, 11) * 2 - 1) : 0.72 * Math.sign(rnd(i, 12) - 0.5) + 0.1 * rnd(i, 13), 0.017 * (0.75 + 0.6 * rnd(i, 14)) * (t > 0.85 ? 0.55 : 1), mix(W, 0xf0dcc0, rnd(i, 15)), { sides: 9, jag: 0.4, sx: 1.6, seed: i + 90, lift: 0.0022 }); }
    for (let i = 0; i < 84; i++) { const [t, v] = [0.03 + 0.94 * ((i * 0.618 + 0.05 * rnd(i, 1)) % 1), 0.84 * (rnd(i, 2) * 2 - 1)]; B.blob(t, v, 0.0072 * (0.8 + 0.5 * rnd(i, 3)) * (t > 0.85 ? 0.6 : 1), mix(OR, 0xf8c860, rnd(i, 4)), { sides: 8, jag: 0.28, sx: 1.25, seed: i, lift: 0.003 }); }
    // 外套の葉：体の線 v から外へ張り出す棚。ふちは破線の紫
    const flap = (s, [t0, t1], v, reach, up, n) => {
      const at = (u, f, y = 0) => { const p = B.P(t0 + (t1 - t0) * u, s * v); const r = reach * Math.sin(Math.PI * (0.03 + 0.94 * u)) ** 0.55; return p.add(V(0, up * r * f + 0.35 * r * f * (1 - f) + y - 0.004 * (1 - f), s * r * f)); };
      const fs = [0, 0.5, 0.93, 1];
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
        const [a, b] = [i / n, (i + 1) / n];
        const hex = k === 2 ? (i % 3 === 2 ? W : DP) : k ? mix(W, 0xf0dcc4, rnd(i, k)) : mix(BR, 0xa05c28, rnd(i, k));
        for (const y of [0, -0.007]) out.push([at(a, fs[k], y), at(a, fs[k + 1], y), at(b, fs[k], y), y ? W : hex], [at(a, fs[k + 1], y), at(b, fs[k + 1], y), at(b, fs[k], y), y ? W : hex]);
        if (k === 2) out.push([at(a, 1), at(b, 1), at(a, 1, -0.007), hex], [at(b, 1), at(b, 1, -0.007), at(a, 1, -0.007), hex]);
      }
      for (let i = 0; i < n - 3; i++) { const c = at(0.14 + (0.72 * i) / (n - 4), 0.38 + 0.34 * (i % 2), 0.005); const r = reach * (0.075 + 0.05 * rnd(i, s + 8)); out.push([c.clone().add(V(r, 0, 0)), c.clone().add(V(0, 0, r)), c.clone().add(V(-r, 0, 0)), OR], [c.clone().add(V(r, 0, 0)), c.clone().add(V(-r, 0, 0)), c.clone().add(V(0, 0, -r)), OR]); }
    };
    for (const s of [-1, 1]) {
      flap(s, [0.0, 0.17], 0.5, 0.042, 0.05, 8); // 頭のひさし
      flap(s, [0.25, 0.33], 0.46, 0.038, 0.1, 6); // くびの後ろの小さな葉
      flap(s, [0.35, 0.53], 0.44, 0.135, 0.12, 10); // えらの前の大きな葉
    }
    { // ひさしの前のふち
      const m = (a, r, y) => V(0.482 + 0.05 * Math.cos(a) * r, 0.062 + y, 0.075 * Math.sin(a) * r);
      for (let i = 0; i < 8; i++) { const [a, b] = [-1.57 + (3.1416 * i) / 8, -1.57 + (3.1416 * (i + 1)) / 8]; for (const [r0, r1, h] of [[0.3, 0.9, W], [0.9, 1, i % 3 === 2 ? W : DP]]) out.push([m(a, r0, 0.004), m(a, r1, 0), m(b, r0, 0.004), h], [m(a, r1, 0), m(b, r1, 0), m(b, r0, 0.004), h]); }
    }
    // 後ろの角：背の正中から立ち、先は前へ曲がる
    const o = B.P(0.565, 0).add(V(0, -0.02, 0));
    const path = [o, o.clone().add(V(-0.04, 0.09, 0)), o.clone().add(V(-0.052, 0.165, 0)), o.clone().add(V(-0.02, 0.225, 0)), o.clone().add(V(0.035, 0.235, 0))];
    feeler(out, path, 0.05, 0.019, (u) => (u > 0.86 ? PU : Math.floor(u * 11) % 4 === 1 ? W : Math.floor(u * 11) % 2 ? 0xbc7434 : BR), { sides: 8, m: 3 });
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const p = path[Math.min(3, Math.floor(i / 2))].clone().lerp(path[Math.min(4, Math.floor(i / 2) + 1)], (i % 2) * 0.5); const r = 0.05 - 0.0042 * i; const c = p.add(V(0.35 * r, 0.1 * r, s * r * 0.93)); out.push([c.clone().add(V(0.0095, 0, 0)), c.clone().add(V(0, 0.012, 0)), c.clone().add(V(-0.0095, 0, 0)), OR], [c.clone().add(V(0.0095, 0, 0)), c.clone().add(V(-0.0095, 0, 0)), c.clone().add(V(0, -0.012, 0)), OR]); }
    for (const s of [-1, 1]) ridged(out, B.P(0.12, s * 0.36).add(V(0, -0.006, 0)), V(0.35, 1, s * 0.28).normalize(), 0.105, 0.0175, [0xf0e0cc, 0xb8845c, 0xe0c0a0, DP], { n: 6, sides: 5, stem: 0.28 });
    const g = B.P(0.49, 0).add(V(0, -0.008, 0));
    for (let i = 0; i < 9; i++) { const a = -2.1 + (4.2 * i) / 8; const d = V(Math.cos(a) * 0.8, 1, Math.sin(a) * 0.85); feeler(out, [g.clone().add(V(Math.cos(a) * 0.016, 0, Math.sin(a) * 0.02)), g.clone().addScaledVector(d, 0.045), g.clone().addScaledVector(d, 0.075).add(V(-0.012, 0.012, 0))], 0.0095, 0.006, [[0, 0x9c2c44], [0.55, 0xe8c0a8]], { sides: 4, m: 1 }); }
  },
};
/** この作り方のウミウシ（id → 形） */
export const BIG_CERAS = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
