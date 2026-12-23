import { V, mix, rnd, loft, ceras, feeler, eyes, finish } from './creatureSlugLoft.js';
import { ridged } from './creatureSlugMantleParts.js';
import { plume, horns, lips, LIMA } from './creatureSlugTambja.js';
import { gills } from './creatureSlugPolyA.js';
import { grid } from './creatureSlugMantleVerconia.js';

/**
 * フジタウミウシ類・トラフウミウシ・ネコジタウミウシ類（第19弾、2026-12-23、参照なし型）。全長1に正規化、+X が頭、y=0 が底。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。高さ／幅は型の既定 0.85。
 *   種（学名）　　　　　　　　　　　　　　記載の形と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   クチナシツノザヤ Thecacera sp. 2　　　 半透明の紫に、橙の細い縦線が無数／さやは外へ大きく広がり、先は紫、縁は白／えらの外の突起は中ほど橙・先寄り紫・先端白／触角は紫、えらは紫で軸が橙　線 21 本
 *   トウモンリュウグウ Nembrotha livingstonei 赤褐色に緑の縦縞、触角の間に白い十字の紋／触角とえら4本は赤褐、さやと口触手は鮮やかな橙　　　　　　　　　　　　変異のうち赤褐の型を選んだ
 *   コソデ Polycera abei　　　　　　　　　 半透明の淡黄白に黒斑と橙斑／頭の前に指状の突起6本／触角と突起は黒、えら7枚は黄白で先が黒／背のふちに稜も突起も無い　　斑の数
 *   キイロトラフ Notodoris minor　　　　　 鮮黄に黒い虎斑、こぶ状の突起が散らばり、★えらの前の3つが大きくえらを隠す／触角は平滑な棒で黄　　　　　　　　　　　　　　　縞の走り方
 *   ホプキンスローズ Ceratodoris rosacea　　全身ばら色。平たい体に、細長く柔らかい突起が密生／★頭と足は一体で、口触手は無い　　　　　　　　　　　　　　　　　　　　　　突起 片側 47
 */
const SLIM = { w: [[0, 0.05], [0.05, 0.074], [0.16, 0.08], [0.42, 0.096], [0.62, 0.078], [0.82, 0.038], [1, 0.004]], h: [[0, 0.055], [0.05, 0.1], [0.16, 0.13], [0.42, 0.165], [0.6, 0.135], [0.82, 0.062], [1, 0.008]] };

const MAKE = {
  kuchinashitsuno(out) {
    const [PU, OR, W, DP] = [0xc4a4dc, 0xf08a28, 0xffffff, 0x7c3cb8];
    const B = loft(out, { ...SLIM, n: 20, foot: 1.14, sole: 0xe0d0ec, paint: (q) => (q.last ? mix(0xd8c4e8, 0xccb4e0, q.r) : mix(PU, 0xb492d0, q.r)) });
    for (let j = -10; j <= 10; j++) { // 橙の細い縦線：背からわきまで
      const v = j / 12.5;
      const [a, b] = [0.05 + 0.05 * rnd(j, 1) + 0.03 * Math.abs(v), 0.9 - 0.1 * rnd(j, 2)];
      const cut = Math.abs(v) < 0.3 ? 0.37 : 0.44 + 0.2 * rnd(j, 3);
      for (const [p, q] of [[a, cut], [cut + (Math.abs(v) < 0.3 ? 0.12 : 0.03), b]]) B.streak([[p, v, 0.0008], [p + (q - p) * 0.3, v + 0.012 * (rnd(j, 4) - 0.5), 0.0027], [p + (q - p) * 0.7, v, 0.0027], [q, v * 0.9, 0.0008]], OR, { sub: 3, lift: 0.003 });
    }
    for (const s of [-1, 1]) {
      // さや：外へ向けて大きく広がる。先は紫、縁は白
      const p = B.P(0.125, s * 0.5).add(V(0, -0.008, 0));
      const d = V(0.12, 1, s * 0.72).normalize();
      const o = V(0, 0, s).addScaledVector(d, -d.z * s).normalize();
      const f = d.clone().cross(o).normalize();
      const at = (u, a) => { const r = 0.021 + 0.034 * u ** 1.5; return p.clone().addScaledVector(d, (0.115 + 0.035 * Math.max(0, Math.cos(a))) * u).addScaledVector(o, Math.cos(a) * r).addScaledVector(f, Math.sin(a) * r * 0.85); };
      const us = [0, 0.4, 0.72, 0.93, 1];
      for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) {
        const [a, b] = [(k / 9) * 6.2832, ((k + 1) / 9) * 6.2832];
        const hex = i === 3 ? W : i === 2 ? DP : i === 1 ? mix(0xa878cc, DP, rnd(k, 6) * 0.5) : k % 2 ? OR : PU;
        out.push([at(us[i], a), at(us[i], b), at(us[i + 1], a), hex], [at(us[i], b), at(us[i + 1], b), at(us[i + 1], a), hex]);
      }
      ridged(out, p, V(0.2, 1, s * 0.5).normalize(), 0.165, 0.018, [PU, DP, 0xa06cd0, 0x6a2ca8], { n: 6, sides: 5, stem: 0.4 });
      // えらの外の突起
      const g = B.P(0.5, s * 0.46).add(V(0, -0.008, 0));
      feeler(out, [g, g.clone().add(V(-0.045, 0.085, s * 0.045)), g.clone().add(V(-0.105, 0.145, s * 0.1)), g.clone().add(V(-0.175, 0.18, s * 0.135))], 0.0195, 0.0125, [[0, PU], [0.22, OR], [0.6, DP], [0.86, W]], { sides: 6, fat: (u) => 1 + 0.3 * Math.sin(u * 3) });
      feeler(out, [V(0.47, 0.028, s * 0.045), V(0.5, 0.024, s * 0.08), V(0.495, 0.018, s * 0.112)], 0.0135, 0.006, [[0, 0xd4bce6], [0.6, DP]], { sides: 4 });
    }
    plume(B, out, 0.43, [[0.75, 0, 0.12], [0.3, 0.72, 0.115], [-0.4, 0.55, 0.1], [0.3, -0.72, 0.115], [-0.4, -0.55, 0.1]], 0.03, [OR, 0xc4a4dc, 0x8c50c4]);
  },
  toumonryugu(out) {
    const [R, G, OR, W] = [0x7a2e1c, 0x24583a, 0xf47418, 0xfaf6ea];
    const B = loft(out, { ...LIMA, n: 21, foot: 1.13, sole: 0x9c5434, paint: (q) => (q.last ? mix(0x8c3c24, 0x7c301c, q.r) : mix(R, 0x682414, q.r)) });
    for (let j = -4; j <= 4; j++) { // 緑の縦縞：途中で太さが変わる
      const v = j / 5.4;
      const a = Math.abs(j) < 2 ? 0.24 : 0.07 + 0.02 * (j & 1);
      const w = 0.0068 + 0.002 * rnd(j, 1);
      const e = Math.abs(j) < 2 ? 0.42 : 0.9 - 0.02 * Math.abs(j);
      B.streak([[a, v, 0.0015], [a + (e - a) * 0.22, v + 0.02 * (rnd(j, 2) - 0.5), w], [a + (e - a) * 0.5, v, w * 0.8], [a + (e - a) * 0.78, v, w], [e, v * 0.8, 0.0015]], G, { sub: 4, lift: 0.003 });
      if (Math.abs(j) < 2) B.streak([[0.53, v, 0.0015], [0.66, v, w], [0.8, v, w * 0.8], [0.93, v * 0.7, 0.001]], G, { sub: 3, lift: 0.003 });
    }
    // 触角の間の白い十字
    B.streak([[0.035, 0, 0.003], [0.09, 0, 0.0092], [0.16, 0, 0.0092], [0.225, 0, 0.003]], W, { sub: 3, lift: 0.0055 });
    B.streak([[0.122, -0.31, 0.0035], [0.124, -0.12, 0.0092], [0.124, 0.12, 0.0092], [0.122, 0.31, 0.0035]], W, { sub: 3, lift: 0.006 });
    for (const s of [-1, 1]) ceras(out, B.P(0.12, s * 0.47).add(V(0, -0.008, 0)), V(0.25, 1, s * 0.35), 0.036, 0.029, [[0, 0.95, OR], [0.7, 1, OR], [1, 1.05, 0xf8903c], [0.9, 0.6, 0xd85c10]], { sides: 8 }); // さや
    horns(B, out, 0.12, 0.47, 0.135, 0.021, [0x8c3018, 0x9c3018, 0xc0583c, 0x7c2410]);
    plume(B, out, 0.47, [[0.45, 0.45, 0.155], [0.45, -0.45, 0.155], [-0.3, 0.7, 0.14], [-0.3, -0.7, 0.14]], 0.042, [0x9c3820, 0x7a2816, 0xc06040]);
    lips(B, out, 0.052, 0.0155, [[0, OR]]);
  },
  kosodeumiushi(out) {
    const [W, K, OR] = [0xf6efd6, 0x1a1716, 0xf08c1c];
    const B = loft(out, { ...SLIM, w: SLIM.w.map(([t, w]) => [t, w * 0.96]), n: 20, foot: 1.14, sole: 0xf6f0dc, paint: (q) => mix(W, 0xeae0c0, q.r) });
    for (const [t, v, r] of grid(11, 3, rnd, 0.9)) { // 黒斑と橙斑が混じって散る
      if (t < 0.05 || t > 0.95 || Math.hypot((t - 0.55) * 11, v * 1.6) < 0.5) continue;
      const k = t > 0.75 ? 0.62 : 1;
      B.blob(t, v * 0.92, (r > 0.42 ? 0.0105 + 0.0065 * r : 0.0105) * k, r > 0.42 ? K : OR, { sides: 8, jag: 0.35, sx: 1.35, seed: t * 40 + v });
    }
    for (const a of [-1.25, -0.72, -0.24, 0.24, 0.72, 1.25]) { // 頭の前の6本
      const o = V(0.478 + 0.022 * Math.cos(a), 0.055, 0.052 * Math.sin(a));
      const d = V(Math.cos(a) * 0.9, 0.42, Math.sin(a)).normalize();
      feeler(out, [o, o.clone().addScaledVector(d, 0.05), o.clone().addScaledVector(d, 0.1).add(V(0, 0.012, 0))], 0.0105, 0.0055, [[0, W], [0.2, K]], { sides: 5 });
    }
    horns(B, out, 0.13, 0.42, 0.13, 0.0185, [0x2c2826, K, 0x45403c, K], { n: 7 });
    gills(B, out, 0.53, [[0.75, 0, 0.115], ...[-1, 1].flatMap((s) => [[0.5, s * 0.55, 0.112], [-0.05, s * 0.8, 0.105], [-0.55, s * 0.5, 0.095]])], 0.024, [0xf0e4b8, 0xfaf4dc, K]);
    eyes(B, 0.2, 0.42, 0.0045);
  },
  kiirotorafu(out) {
    const [Y, K] = [0xfcd81c, 0x15130f];
    const B = loft(out, { w: [[0, 0.075], [0.05, 0.1], [0.25, 0.115], [0.5, 0.13], [0.7, 0.112], [0.88, 0.06], [1, 0.012]], h: [[0, 0.05], [0.06, 0.1], [0.25, 0.16], [0.5, 0.21], [0.7, 0.17], [0.88, 0.075], [1, 0.016]], n: 20, foot: 0.98, sole: 0xf0cc30, sec: [[0, 1], [0.42, 0.95], [0.78, 0.78], [1, 0.42], [0.92, 0.2]], paint: (q) => mix(Y, q.k === 3 ? 0xeec414 : 0xf6cc14, q.r) });
    // 虎斑：縦に走る黒い線が、うねって太くなり、となりの線へ枝を出す
    const vs = [0, 0.2, -0.2, 0.42, -0.42, 0.64, -0.64, 0.85, -0.85];
    vs.forEach((v, j) => {
      const pts = Array.from({ length: 13 }, (_, i) => [0.035 + 0.078 * i, v + 0.05 * Math.sin(i * 2.1 + j * 1.7), i % 12 ? 0.0028 + 0.0042 * rnd(i, j + 1) : 0.0008]);
      const gap = 3 + Math.floor(rnd(j, 9) * 6); // 途中で1か所切れる
      B.streak(pts.slice(0, gap), K, { sub: 3, lift: 0.0035 });
      B.streak(pts.slice(gap).map((p, i) => (i ? p : [p[0], p[1], 0.0008])), K, { sub: 3, lift: 0.0035 });
      if (v) for (let i = 0; i < 5; i++) { const t = 0.1 + 0.165 * i + 0.06 * rnd(i, j); const w = Math.sign(v) * 0.21; B.streak([[t, v, 0.0045], [t + 0.02, v - w * 0.5, 0.003], [t + 0.05, v - w, 0.0045]], K, { sub: 2, lift: 0.0035 }); }
    });
    // こぶ：黄色い頭が黒い線のあいだから出る
    for (const [t, v, r] of grid(9, 2, rnd, 0.7)) if (t > 0.08 && t < 0.93 && Math.hypot((t - 0.6) * 7, v * 1.6) > 0.75 && r > 0.25) B.blob(t, v * 0.86, 0.0125 + 0.007 * r, 0xf6cc14, { sides: 7, jag: 0.15, raise: 0.017 + 0.012 * r, cap: 0.6, top: 0xfde84c, seed: t * 40 + v, lift: 0.002 });
    // えらの前の大きな3つ
    for (const [t, v, k] of [[0.545, 0, 1.15], [0.575, 0.34, 1], [0.575, -0.34, 1]]) ceras(out, B.P(t, v).add(V(0, -0.012, 0)), V(-0.3, 1, v * 0.8), 0.095 * k, 0.034 * k, [[0, 1, 0xf6cc14], [0.45, 0.85, K], [0.55, 0.82, Y], [0.85, 0.66, Y], [1, 0, 0xfde84c]], { sides: 8 });
    plume(B, out, 0.635, [[-0.3, 0, 0.082], [-0.5, 0.6, 0.078], [-0.5, -0.6, 0.078], [-0.9, 0.3, 0.07], [-0.9, -0.3, 0.07]], 0.028, [0xf0bc10, 0xfce45c, 0xf4cc20]);
    for (const s of [-1, 1]) ceras(out, B.P(0.16, s * 0.34).add(V(0, -0.006, 0)), V(0.22, 1, s * 0.32), 0.125, 0.0155, [[0, 1.3, Y], [0.2, 0.85, Y], [0.75, 0.9, 0xf8d41c], [0.94, 0.6, 0xf8dc3c], [1, 0, 0xfde84c]], { sides: 6 });
  },
  hopkinsrose(out) {
    const [R, D, L] = [0xf0527c, 0xe03868, 0xf88ca8];
    const B = loft(out, { x0: 0.43, x1: -0.45, w: [[0, 0.075], [0.06, 0.115], [0.25, 0.145], [0.55, 0.148], [0.8, 0.1], [0.94, 0.05], [1, 0.012]], h: [[0, 0.03], [0.06, 0.055], [0.25, 0.082], [0.55, 0.086], [0.8, 0.06], [1, 0.01]], n: 17, foot: 1.08, sole: 0xf490ac, sec: [[0, 1], [0.45, 0.95], [0.78, 0.76], [0.95, 0.45], [1, 0.2]], paint: (q) => mix(R, D, q.r) });
    const finger = (p, d, l, r, i) => ceras(out, p, d, l, r, [[0, 0.75, D], [0.35, 1, mix(R, D, rnd(i, 1) * 0.6)], [0.75, 0.75, mix(R, L, 0.3 + 0.4 * rnd(i, 2))], [1, 0, 0xfcb4c4]], { sides: 4, bend: V(0.1 * (rnd(i, 3) - 0.5), 0.06, 0.12 * (rnd(i, 4) - 0.5)).multiplyScalar(l * 4) });
    // ふちに沿う列（3周）：前は前へ、後ろは後ろへ開く
    [[21, 0.84, 1.15, 0.135], [15, 0.6, 0.72, 0.165], [9, 0.32, 0.3, 0.165]].forEach(([n, v, a, l], j) => {
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
        const u = (i + 0.5 * (j % 2) + 0.25) / n;
        const t = 0.015 + 0.95 * u;
        if (j && ((Math.abs(t - 0.13) < 0.05 && j === 2) || Math.hypot((t - 0.72) * 9, v * 1.5) < 0.62)) continue; // 触角とえらの所は空ける
        const turn = 1.4 - 2.75 * u;
        const th = a + 0.3 * (rnd(i, j + s + 5) - 0.5);
        finger(B.P(t, s * v).addScaledVector(B.N(t, s * v), -0.004), V(Math.sin(th) * Math.sin(turn), Math.cos(th), s * Math.sin(th) * Math.cos(turn)).normalize(), l * (0.82 + 0.36 * rnd(i, j + s + 9)), 0.0112, i + j * 30 + s);
      }
    });
    for (let i = 0; i < 2; i++) finger(B.P(0.3 + 0.17 * i, 0).add(V(0, -0.004, 0)), V(0.05, 1, 0.1 * (i - 0.5)), 0.15, 0.0112, i + 99);
    horns(B, out, 0.12, 0.3, 0.2, 0.0165, [R, D, L, 0xe83c70], { n: 9 });
    plume(B, out, 0.72, Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.2832; return [Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.1]; }), 0.022, [D, L, 0xfca4b8]);
  },
};
/** この作り方のウミウシ（id → 形） */
export const POLY_C = Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, () => { const out = []; make(out); return finish(out); }]));
