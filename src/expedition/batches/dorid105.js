import { V, mixHex, hornLine, quill } from './kit105.js';
import { frond } from '../creatureSlugMantleJorunna.js';

/**
 * 第105弾：シロタエイロウミウシ属・Diversidoris・クロシタナシウミウシ科・イボウミウシ科の4種（キヌハダモドキは kinuhada105.js）。
 * 項目は creatureSlugMantle.js、記載・出典・推定は docs/model/batches/105.md。
 */
const wart = (D, t, v, r, h, base, top, seed, o = {}) => D.blob(t, v, r, base, { sides: 7, jag: 0.14, raise: h, cap: 0.6, top, seed, lift: 0.001, ...o });

/** フチベニイロの四角錐のえら（輪に並び、後ろが少し空く） */
const quillGill = (D, { t, n, r, len, w, face, edge }) => {
  const c = D.P(t, 0).add(V(0, -0.006, 0));
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * (Math.PI * 2 - 1);
    const o = V(Math.cos(a), 0, Math.sin(a));
    quill(D.out, c.clone().addScaledVector(o, r), V(o.x * 0.45 - 0.2, 1, o.z * 0.5), len * (0.82 + 0.18 * Math.cos(a)) * (0.92 + 0.16 * D.rnd(i, 5)), w, face, edge, { bend: 0.55 });
  }
};

export const DORID105 = {
  // フチベニイロ：大きく張り出した外套。両わきの中ほどに、特に大きなひだが1つずつ立つ。ふちは幅広い赤〜橙赤、すぐ内側に不透明な白い帯。えらは四角錐で、4つの稜が褐色
  fuchibeniiro: {
    x1: -0.42, hw: 0.228, out: [[0, 0.9], [0.3, 1.02], [0.5, 1.04], [0.75, 1.02], [1, 0.88]], cap: [0.24, 0.26], H: [[0, 0.125], [0.35, 0.155], [0.75, 0.168], [1, 0.135]], E: [[0, 0.07], [0.5, 0.06], [1, 0.076]], dome: [3.4, 1.7], wave: [4.4, 0.05, 0.03], th: 0.011, n: 35,
    rim: [[0.019, 0xe2401c], [0.018, 0xffffff]], lanes: [0.6], under: 0xf6c4a8,
    paint: (q) => (q.rim === 0 ? mixHex(0xe8481e, 0xd63414, q.r) : q.rim === 1 ? mixHex(0xffffff, 0xf8f6f0, q.r) : q.lane ? mixHex(0xf4ead4, 0xecdfc4, q.r) : mixHex(0xf0e0c0, 0xe6d2ac, q.r)),
    // わきのひだ：体の中ほどのふちを、内へ寄せながら上へ折り上げる
    warp: (p) => {
      const a = Math.abs(p.z);
      const s = Math.sign(p.z);
      const c = s > 0 ? 0.035 : 0.005; // 左右で少し位置を変える
      const k = Math.exp(-(((p.x - c) / 0.078) ** 2)) * Math.max(0, (a - 0.1) / 0.13) ** 1.3;
      p.y += 0.1 * k;
      p.z -= s * 0.018 * k;
    },
    draw: (D) => { hornLine(D, 0xf08030, [1, -1], 0.0036); quillGill(D, { t: 0.79, n: 9, r: 0.026, len: 0.135, w: 0.0135, face: 0xfdfaf4, edge: 0x9a6238 }); },
    gill: false, bw: 0.105, foot: 1.16, body: (q) => (q.k === 1 ? 0xf09a70 : mixHex(0xfbf8f2, 0xeee8dc, q.r)),
    horn: { t: 0.17, v: 0.25, len: 0.145, cols: [0xf0e8da, 0xffffff, 0xe8e2d6, 0xffffff], fx: 0.25, out: 0.24, ridged: { r: 0.02, n: 6, sides: 5, stem: 0.34 } },
  },
  // ヤマブキ：外套が中ほどでくびれて、ひょうたん形。全身レモン色で、太さのふぞろいな赤い細線がふちを走り、ところどころでとぎれる
  yamabuki: {
    x1: -0.46, hw: 0.172, out: [[0, 1.02], [0.2, 1.06], [0.36, 0.86], [0.5, 0.68], [0.64, 0.84], [0.78, 1.02], [1, 0.96]], cap: [0.2, 0.22], H: [[0, 0.145], [0.25, 0.175], [0.5, 0.17], [0.78, 0.19], [1, 0.145]], capH: [0.18, 0.2], E: [[0, 0.036], [0.5, 0.052], [1, 0.036]], dome: [2.5, 1.1], wave: [1, 0.012, 0.004], th: 0.008, n: 21,
    rim: [[0.0076, 0xd8281c], [0.022, 0xfae858]], lanes: [0.5], under: 0xf8e04a,
    rimScale: (t, s) => 1 + 0.35 * Math.sin(t * 31 + s),
    paint: (q) => (q.rim === 0 ? ((q.i + (q.s > 0 ? 2 : 0)) % 7 === 5 ? 0xf8e24c : mixHex(0xe03020, 0xcc2016, q.r)) : q.rim === 1 ? mixHex(0xfcee6c, 0xf8e44a, q.r) : mixHex(0xf8d81e, 0xf2cc12, q.r)),
    bw: 0.105, foot: 1.06, body: (q) => mixHex(0xfae44c, 0xf0d42a, q.r),
    horn: { t: 0.17, v: 0.3, len: 0.16, cols: [0xfae86a, 0xf4d014, 0xfae858, 0xf0c80c], fx: 0.2, out: 0.24, ridged: { r: 0.0235, n: 5, sides: 5, stem: 0.32 } },
    gill: { t: 0.8, n: 7, r: 0.026, len: 0.1, back: 0.25, open: 0.8, splay: 0.35, fat: 1.25, cols: [0xf4d014, 0xfae858, 0xf0c80c] },
  },
  // ダイダイ：とても平たい卵形。朱赤で、ふちほど淡い。大きさのそろった丸いこぶ（ふちほど小さい）のあいだを、白い細い線の網目がつなぐ。えら5葉は前2・後ろ3
  daidaiumiushi: {
    x1: -0.49, hw: 0.262, out: [[0, 0.97], [0.45, 1.04], [1, 0.97]], cap: [0.42, 0.44], H: [[0, 0.095], [0.35, 0.128], [0.7, 0.128], [1, 0.095]], capH: [0.24, 0.26], E: 0.018, dome: [2.1, 1.05], wave: [3.2, 0.022, 0.006], th: 0.005, n: 17,
    rim: [[0.022, 0xf49a58]], lanes: [0.5, 0.82], under: 0xf0703a,
    paint: (q) => (q.rim === 0 ? mixHex(0xf6a466, 0xf09048, q.r) : [mixHex(0xe0501e, 0xd44414, q.r), mixHex(0xe65c28, 0xdc501e, q.r), mixHex(0xee7a3e, 0xe66c32, q.r)][q.lane]),
    draw: (D) => {
      // こぶの中心（千鳥。上から見た平面で並べ、位置をゆらす）と、そのあいだを通る網目
      const [PX, PZ] = [0.083, 0.088];
      const c = (i, j) => [0.47 - PX * i + 0.034 * (D.rnd(i * 7 + j, 40) - 0.5), (j + (((i % 2) + 2) % 2) * 0.5 - 0.25) * PZ + 0.036 * (D.rnd(i * 7 + j, 41) - 0.5)];
      const mid = (...p) => [0, 1].map((k) => p.reduce((a, q) => a + q[k], 0) / p.length);
      const T = ([x, z]) => { const t = (0.5 - x) / 0.99; return [t, z / Math.max(1e-6, D.W(Math.min(1, Math.max(0, t))))]; };
      const inside = ([t, v]) => t > 0.02 && t < 0.98 && Math.abs(v) < 0.93;
      const seg = (p, q, k) => {
        const [a, b] = [T(p), T(q)];
        if (inside(a) && inside(b) && D.rnd(k, 51) > 0.07) D.streak([[...a, 0.0018 + 0.0012 * D.rnd(k, 52)], [...b, 0.0018 + 0.0012 * D.rnd(k, 53)]], 0xfbeadc, { sub: 1, lift: 0.0036 });
      };
      for (let i = -1; i < 13; i++) for (let j = -4; j <= 4; j++) {
        const o = ((i % 2) + 2) % 2; // 奇数の列は半分ずれる
        const up = mid(c(i, j), c(i, j + 1), c(i + 1, j + o));
        const k = i * 40 + j * 3;
        seg(up, mid(c(i, j), c(i, j + 1), c(i - 1, j + o)), k);
        seg(up, mid(c(i, j), c(i + 1, j + o), c(i + 1, j + o - 1)), k + 1);
        seg(up, mid(c(i, j + 1), c(i + 1, j + 1 + o), c(i + 1, j + o)), k + 2);
      }
      for (let i = 0; i < 12; i++) for (let j = -3; j <= 3; j++) {
        const [t, v] = T(c(i, j));
        if (!inside([t, v]) || Math.abs(v) > 0.88 || Math.hypot((t - 0.8) * 0.99, v * D.W(t)) < 0.05 || Math.hypot((t - 0.15) * 0.99, (Math.abs(v) - 0.24) * D.W(t)) < 0.026) continue;
        const e = Math.min(1, Math.max(0, 1 - Math.hypot((t - 0.5) * 2, v * 0.95)) * 1.6); // ふちほど小さい
        const k = 0.0115 + 0.0095 * e;
        wart(D, t, v, k, k * 0.95, mixHex(0xee7c44, 0xe4582a, e), mixHex(0xf8b080, 0xf58a50, e), i * 9 + j, { sides: 5, jag: 0.06 });
      }
      // えら：3回羽状の5葉。前2・後ろ3
      const o = D.P(0.8, 0).add(V(0, -0.006, 0));
      for (const [a, l] of [[-0.6, 0.1], [0.6, 0.1], [-2.05, 0.098], [2.05, 0.098], [Math.PI, 0.09]]) {
        const d = V(Math.cos(a) * 0.75, 1, Math.sin(a) * 0.8);
        frond(D.out, o.clone().add(V(Math.cos(a) * 0.016, 0, Math.sin(a) * 0.016)), d, l, 0.036, [0xf07038, 0xd8380f, 0xe85a28], [0.12, 0.45, 0.75, 1]);
      }
    },
    gill: false, bw: 0.16, foot: 1.06, body: (q) => mixHex(0xe85a26, 0xda4a1a, q.r),
    horn: { t: 0.15, v: 0.24, len: 0.085, cols: [0xe86030, 0x8c2c10, 0xc04a20, 0xa83814], fx: 0.2, out: 0.22, ridged: { r: 0.0185, n: 6, sides: 5, stem: 0.12, taper: 0.72 } },
  },
  // ツノキイボ：黒い地を、青緑の盛り上がりが縦の3つの帯と周縁の帯になって押しのける。不ぞろいな小山は桃色で頂が黄。触角は短く太く黄色い。えらは背に無い（外套の裏）。足の裏に黒い正中線
  tsunokiibo: {
    x1: -0.485, hw: 0.172, out: [[0, 0.95], [0.4, 1.04], [0.75, 1], [1, 0.88]], cap: [0.32, 0.36], H: [[0, 0.115], [0.35, 0.15], [0.7, 0.15], [1, 0.11]], capH: [0.2, 0.22], E: 0.03, dome: [2.4, 1.05], th: 0.006, n: 19,
    rim: [[0.014, 0xc8b0b0]], under: 0xa8b0ac,
    // 背の帯：中央の盛り上がり → 黒 → わきの盛り上がり → 黒 → 周縁。境はゆるくうねり、前後の端で細くなる
    lanes: (t, s) => {
      const e = Math.sqrt(Math.min(1, Math.max(0.05, (t - 0.03) / 0.12), Math.max(0.05, (0.97 - t) / 0.12)));
      const a = (0.185 + 0.045 * Math.sin(t * 21 + s)) * e;
      const b = 0.36 + 0.03 * Math.sin(t * 17 + 2 * s);
      const c = 0.62 + 0.04 * Math.sin(t * 19 + s);
      return [a, b, c, c + 0.095 + 0.03 * Math.sin(t * 27)];
    },
    paint: (q) => (q.rim === 0 ? mixHex(0xa4ccbc, 0x88b4a6, q.r) : q.lane === 1 || q.lane === 3 ? mixHex(0x101014, 0x1c1b22, q.r) : mixHex(0x84baa6, 0x9ac8ba, q.r)),
    draw: (D) => {
      // 不ぞろいな小山：桃色で頂が黄。青緑の帯の上に、前後につながるほど近く並ぶ
      const hill = (t, v, r, i, sx = 1.25) => wart(D, t, v, r * 1.22, r * 1.05, mixHex(0xe29aa8, 0xccaaae, D.rnd(i, 5)), D.rnd(i, 6) < 0.3 ? 0xf6dc90 : 0xf4c838, i, { jag: 0.2, sx, sides: 6, cap: 0.5, lift: 0.002 });
      [[0.09, 0.013], [0.19, 0.019], [0.285, 0.0165], [0.385, 0.023], [0.49, 0.018], [0.59, 0.0235], [0.695, 0.0175], [0.79, 0.021], [0.885, 0.0145]].forEach(([t, r], i) => hill(t, 0.035 * (i % 2 ? -1 : 1), r, i + 10));
      const bridge = (t, v, r, i, sz = 1.5) => D.blob(t, v, r, mixHex(0x84baa6, 0x9ac8ba, D.rnd(i, 3)), { sides: 7, jag: 0.25, seed: i, sx: 0.85, sz, lift: 0.0026 }); // 黒い線をまたいで隣とつながる所
      for (const s of [-1, 1]) {
        [0.24, 0.5, 0.74].forEach((t, i) => bridge(t + 0.045 * s, s * 0.275, 0.018, i + 90 + s));
        [0.17, 0.375, 0.64, 0.86].forEach((t, i) => bridge(t - 0.03 * s, s * 0.665, 0.0125, i + 95 + s));
        [[0.235, 0.017], [0.33, 0.0145], [0.42, 0.0205], [0.52, 0.016], [0.615, 0.0205], [0.715, 0.015], [0.81, 0.016]].forEach(([t, r], i) => hill(t + 0.022 * s, s * (0.49 + 0.05 * (D.rnd(i, s + 8) - 0.5)), r, i + 30 + s * 4));
        for (let i = 0; i < 9; i++) { // 周縁：小さな山と、そのあいだの短い黒い放射線
          const t = 0.12 + 0.093 * i + 0.014 * s;
          hill(t, s * 0.865, 0.0095 + 0.004 * D.rnd(i, s + 2), i + 70 + s, 1.1);
          if (i < 8) D.streak([[t + 0.047, s * 0.72, 0.0052], [t + 0.05, s * 0.95, 0.0018]], 0x121216, { sub: 1 });
        }
      }
      // 足の裏の黒い正中線と、足のわきの黒い線
      D.out.push([V(0.42, -0.0008, 0.005), V(0.42, -0.0008, -0.005), V(-0.46, -0.0008, 0.003), 0x141418], [V(0.42, -0.0008, -0.005), V(-0.46, -0.0008, -0.003), V(-0.46, -0.0008, 0.003), 0x141418]);
      D.side.stripe(0.62, [0.06, 0.9], 0.0036, 0x18181c);
    },
    gill: false, bw: 0.108, foot: 1.08, body: (q) => mixHex(0xc8b8b4, 0xaab0a8, q.r),
    horn: { t: 0.15, v: 0.24, len: 0.1, cols: [0xd8c070, 0xeebc2c, 0xf8d864, 0xecb420], fx: 0.25, out: 0.22, ridged: { r: 0.0225, n: 5, sides: 5, stem: 0.16 } },
  },
};
