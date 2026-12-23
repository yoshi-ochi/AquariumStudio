import { mixHex } from './creatureSlugMantleChromo.js';
import { V, tube } from './creatureSlug.js';
import { grid } from './creatureSlugMantleVerconia.js';
import { bumps } from './creatureSlugMantleChromo2.js';
import { frond } from './creatureSlugMantleJorunna.js';
import { branch } from './creatureSlugMantlePhylli2.js';

/**
 * 輪切り式のドーリス類の値（第11弾、2026-12-23、参照なし型）：大型のドーリス類とミカドウミウシ科、ハナデンシャ。項目は creatureSlugMantle.js の説明のとおり。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）と Sea Slug Forum（★）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　　記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   サングイネウス Hexabranchus sanguineus 赤、ふちの内側に赤い帯、白い斑点が背に集まる／触角の前面に白い線、薄板に白点／外套のふちは内へ巻く　　　　　　　西太平洋の成体の型
 *   ヤマト Homoiodoris japonica　　　　　　黄褐〜土色、厚みがある。くびれた柄のある球状の突起が密、頂は黒褐〜紫褐／えら5葉、触角も地と同じ色　　　　　　　　突起の数 約 70
 *   クモガタ Platydoris ellioti　　　　　　平たく革質、淡褐〜橙に暗褐の小点が密、中央に肌色・茶褐の不定形の大斑／外縁は黒褐〜暗緑灰／えら6葉、灰褐に白点　　大斑の数 9
 *   エゾカスリ Diaulula odonoghuei　　　　 灰白〜淡黄褐にチョコ色の斑（輪と塗りつぶし）がふちまで／細かな絨毛／えら6枚、触角は淡黄　　　　　　　　　　　　　　斑の数 27
 *   アトゥロマクラータ Peltodoris atromaculata 乳白に黒〜暗褐の大きな円・角の斑、革のように硬い／触角は淡黄白、えら6枚は白く軸の内側が黒　　　　　　　　　　斑の数 21
 *   ノビリス P. nobilis　　　　　　　　　　淡黄〜橙、大小のこぶが密。こぶの間に濃褐の斑点（こぶの上には無い）／えらは先が白っぽい、★触角は黄
 *   ハナデンシャ Kalinga ornata　　　　　　広い卵形、白〜黄白に小房状の突起（中央が薔薇色）／前縁に白い分岐突起 12〜14 本、両わきの隆条に深紅で先が黄の突起 6〜7 本／触角は深紅と白／えら5葉は離れ、白に深紅の脈
 */
const FLAT = { x1: -0.485, out: [[0, 0.96], [0.4, 1.04], [1, 0.95]], cap: [0.38, 0.4], capH: [0.22, 0.24], th: 0.006, n: 17 };

/** 柄のある丸い突起：くびれた柄 → ふくらみ → 色のついた小さな先 */
const knob = (D, t, v, r, cols) => {
  const c = D.on(t, v, -0.003);
  const n = D.on(t, v, 1).sub(D.on(t, v, 0)).normalize();
  const at = (u) => c.clone().addScaledVector(n, r * u);
  tube(D.out, [[at(0), r * 0.5, cols[0]], [at(0.6), r * 0.46, cols[0]], [at(1.5), r, cols[1]], [at(2.2), r * 0.55, cols[1]], [at(2.7), 0, cols[2]]], 5);
};

export const DORID = {
  sanguineus: {
    x1: -0.475, hw: 0.275, out: [[0, 0.92], [0.4, 1.05], [1, 0.95]], cap: [0.34, 0.38], H: [[0, 0.12], [0.35, 0.16], [0.7, 0.16], [1, 0.12]], E: [[0, 0.08], [0.5, 0.092], [1, 0.08]], dome: [2.6, 1.6], wave: [5.6, 0.1, 0.034], curl: 0.034, th: 0.014, n: 37,
    rim: [[0.012, 0xfaf0e8], [0.034, 0xc81818]], lanes: [0.4, 0.75], under: 0xf49070,
    paint: (q) => (q.rim === 0 ? mixHex(0xfcf4ee, 0xf6d8c8, q.r) : q.rim === 1 ? mixHex(0xcc1c1a, 0xb41216, q.r) : [mixHex(0xe03a20, 0xd43018, q.r), mixHex(0xe44426, 0xda381c, q.r), mixHex(0xec5a34, 0xe24a28, q.r)][q.lane]),
    draw: ({ blob, P, out, W, rnd }) => {
      for (let i = 0; i < 110; i++) { // 白い斑点：背の中央ほど密に集まる
        const k = ((i + 0.5) / 110) ** 0.72 * 0.86;
        const a = i * 2.39996;
        blob(0.48 + 0.44 * k * Math.cos(a), 0.9 * k * Math.sin(a), 0.0042 + 0.0055 * rnd(i, 3) * (1.1 - k), i % 5 ? 0xfcf2ea : 0xf8d0b8, { sides: 5, jag: 0.35, seed: i, sx: 1.2 });
      }
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) blob(0.22 + 0.13 * i, s * 0.68, 0.022, 0xc41a18, { sides: 8, jag: 0.35, seed: i + s, sx: 1.4, sz: 0.8, lift: 0.0028 }); // 背のわきの赤い斑
      for (let i = 0; i < 6; i++) { // えら：6か所から別々に、枝分かれして立つ
        const a = (i / 6) * 6.2832 + 0.52;
        const [t, v] = [0.76 - 0.055 * Math.cos(a), 0.25 * Math.sin(a)];
        const c = P(t, v).add(V(0, -0.006, 0));
        const o = V(Math.cos(a) * 0.55, 1, Math.sin(a) * 0.6);
        const cols = [0xfaf0e8, 0xe8482c, 0xf47c54];
        frond(out, c, o, 0.125, 0.036, cols);
        for (const e of [-1, 1]) frond(out, c.clone().addScaledVector(o.clone().normalize(), 0.035), o.clone().add(V(0.35 * e, -0.1, 0.55 * e)), 0.078, 0.024, cols, [0.14, 0.42, 0.7, 1]);
      }
    },
    gill: false, bw: 0.12, foot: 1.2, body: (q) => (q.k <= 1 ? mixHex(0xf4a484, 0xee8c68, q.r) : mixHex(0xe85a34, 0xdc4824, q.r)),
    horn: { t: 0.15, v: 0.3, len: 0.115, cols: [0xe86a44, 0xd43420, 0xfcf0e6, 0xfcf0e6], fx: 0.2, out: 0.25, ridged: { r: 0.021, n: 6, sides: 5, stem: 0.3 } },
  },
  yamatoumiushi: {
    ...FLAT, hw: 0.215, H: [[0, 0.17], [0.35, 0.225], [0.7, 0.225], [1, 0.16]], E: 0.025, dome: [2.3, 0.95], wave: [2.4, 0.03, 0.006],
    rim: [[0.02, 0xb08a50]], lanes: [0.45, 0.8], under: 0xc4a878,
    paint: (q) => mixHex(mixHex(0xa88048, 0x94703c, q.r), 0xbc9860, q.rim === 0 ? 0.6 : 0),
    draw: (D) => bumps(D, 11, 3, 0.85, (t, v, r) => { const k = (0.0085 + 0.0115 * r * r) * (1 - 0.3 * Math.abs(v)); knob(D, t, v, k, [0xa07a44, mixHex(0xc09a5c, 0xb08848, r), r > 0.25 ? 0x4a2a34 : 0x6a4a3c]); }),
    bw: 0.13, foot: 1.1, body: (q) => mixHex(0xc8a86c, 0xb49458, q.r),
    horn: { t: 0.16, v: 0.32, len: 0.125, cols: [0xb08a50, 0x9c7840, 0xc4a064, 0xa88048], fx: 0.15, out: 0.22, sheath: 0xa07a44, ridged: { r: 0.021, n: 6, sides: 5, stem: 0.24 } },
    gill: { t: 0.82, n: 5, r: 0.032, len: 0.125, back: 0.2, splay: 0.55, fat: 1.5, fine: true, cols: [0xa88048, 0xc09a5c, 0xb89050], collar: { r: 0.044, h: 0.012, hex: 0xa07a44 } },
  },
  kumogata: {
    ...FLAT, hw: 0.27, H: [[0, 0.09], [0.35, 0.125], [0.7, 0.125], [1, 0.09]], E: 0.02, dome: [2.2, 1.2], wave: [3.4, 0.035, 0.01], n: 21,
    rim: [[0.013, 0x4c5044], [0.02, 0xb8844c]], lanes: [0.5], under: 0xe8b83c,
    paint: (q) => (q.rim === 0 ? (q.r < 0.3 ? 0x8a8a70 : mixHex(0x3c3c34, 0x5a6050, q.r)) : mixHex(0xc68a4c, 0xb87a3e, q.r)),
    draw: ({ blob, W, rnd }) => {
      // 雲形の大斑：肌色と茶褐の、ふぞろいな円を重ねる
      [[0.3, 0.02], [0.44, -0.3], [0.5, 0.26], [0.62, -0.06], [0.7, -0.44], [0.72, 0.38], [0.24, 0.46], [0.3, -0.52], [0.88, 0.1]].forEach(([t, v], i) => {
        for (let k = 0; k < 4; k++) { const a = k * 1.7 + i; const r = 0.024 + 0.02 * rnd(i, k + 2); blob(t + Math.cos(a) * 0.026, v + (Math.sin(a) * 0.03) / W(t), r, i % 3 === 1 ? mixHex(0x7c4a2a, 0x8c5832, rnd(i, k)) : mixHex(0xf0cfa8, 0xe6bf94, rnd(i, k)), { sides: 9, jag: 0.3, seed: i * 5 + k, lift: 0.0025 + 0.0003 * k }); }
      });
      for (let i = 0; i < 190; i++) { const [k, a] = [Math.sqrt((i + 0.5) / 190) * 0.96, i * 2.39996]; blob(0.5 + 0.48 * k * Math.cos(a), 0.96 * k * Math.sin(a), 0.0026 + 0.002 * rnd(i, 9), 0x5a3018, { sides: 5, seed: i, lift: 0.0046 }); } // 暗褐の小点
    },
    bw: 0.14, foot: 1.08, body: (q) => mixHex(0xecbc44, 0xdcA834, q.r),
    horn: { t: 0.15, v: 0.26, len: 0.085, cols: [0xd8b080, 0xb88a58, 0xe0bc90, 0xc8a070], fx: 0.15, out: 0.2, ridged: { r: 0.017, n: 7, sides: 5, stem: 0.2 } },
    gill: { t: 0.84, n: 6, r: 0.032, len: 0.105, back: 0.2, splay: 0.6, fat: 1.45, fine: true, cols: [0x7c7862, 0x989078, 0xe8e4d4], collar: { r: 0.042, h: 0.006, hex: 0x8a5c34 } },
  },
  ezokasuri: {
    ...FLAT, hw: 0.23, H: [[0, 0.12], [0.35, 0.165], [0.7, 0.165], [1, 0.12]], E: 0.024, dome: [2.3, 1.05], wave: [2.6, 0.025, 0.006],
    rim: [[0.02, 0xece2cc]], lanes: [0.5], under: 0xece4d2,
    paint: (q) => mixHex(0xeee6d2, 0xdfd4bc, q.r),
    draw: (D) => {
      grid(7, 2, D.rnd, 0.6).concat([-1, 1].flatMap((s) => [0.14, 0.3, 0.46, 0.63, 0.8].map((t, i) => [t, s * 0.92, D.rnd(i, s + 9)]))).forEach(([t, v, r], i) => {
        const k = 0.012 + 0.017 * D.rnd(i, 44) * (1 - 0.35 * Math.abs(v));
        const c = mixHex(0x5a3420, 0x6c4028, r);
        D.blob(t, v, k, c, { sides: 9, jag: 0.24, seed: i, sx: 1.15 });
        if (k > 0.0165 && i % 3) D.blob(t, v, k * 0.5, 0xe4d8c0, { sides: 7, jag: 0.24, seed: i, sx: 1.15, lift: 0.005 }); // 輪の形の斑
      });
      bumps(D, 13, 4, 0.9, (t, v, r, i) => D.blob(t, v, 0.0042, 0xfaf4e4, { sides: 4, jag: 0, raise: 0.0065, seed: i, lift: 0.003 })); // 細かな絨毛
    },
    bw: 0.135, foot: 1.08, body: (q) => mixHex(0xf0e8d6, 0xe0d6c0, q.r),
    horn: { t: 0.16, v: 0.3, len: 0.115, cols: [0xf0e4bc, 0xe4d094, 0xf4ecd0, 0xf0e4bc], fx: 0.15, out: 0.22, ridged: { r: 0.02, n: 6, sides: 5, stem: 0.26 } },
    gill: { t: 0.82, n: 6, r: 0.03, len: 0.11, back: 0.2, splay: 0.55, fat: 1.45, fine: true, cols: [0xeee4c8, 0xfaf4e2, 0xe4d8b4], collar: { r: 0.042, h: 0.008, hex: 0xe4d8c0 } },
  },
  atromaculata: {
    ...FLAT, hw: 0.23, H: [[0, 0.12], [0.35, 0.165], [0.7, 0.165], [1, 0.12]], E: 0.028, dome: [2.4, 1.2], wave: [3, 0.035, 0.009],
    rim: [[0.02, 0xfaf6ec]], lanes: [0.5], under: 0xf4eee0,
    paint: (q) => mixHex(0xfcf9f0, 0xf0eade, q.r),
    draw: ({ blob, rnd }) => {
      [[0.29, 0.1, 0.04], [0.42, -0.24, 0.05], [0.5, 0.26, 0.045], [0.64, -0.1, 0.048], [0.67, 0.46, 0.036], [0.3, -0.56, 0.032], [0.34, 0.6, 0.036], [0.55, -0.6, 0.04], [0.72, -0.52, 0.03], [0.07, 0.05, 0.026], [0.17, 0.62, 0.022], [0.19, -0.02, 0.018], [0.94, 0.12, 0.028], [0.86, 0.58, 0.026], [0.86, -0.46, 0.028], [0.5, 0.78, 0.02], [0.43, -0.86, 0.016], [0.66, -0.88, 0.014], [0.25, 0.9, 0.012], [0.12, -0.74, 0.016], [0.56, 0.04, 0.014]].forEach(([t, v, r], i) => blob(t, v, r, mixHex(0x2a1a14, 0x3c261c, rnd(i, 1)), { sides: 11, jag: 0.24, seed: i, sx: 0.9 + 0.5 * rnd(i, 2), rot: i }));
    },
    bodyDots: { hex: 0x2a1a14, n: 9, r: 0.013 },
    bw: 0.135, foot: 1.1, body: (q) => mixHex(0xfaf6ec, 0xeae4d6, q.r),
    horn: { t: 0.16, v: 0.3, len: 0.12, cols: [0xfaf6ea, 0xf4ecd0, 0xffffff, 0xf4e8c0], fx: 0.15, out: 0.22, ridged: { r: 0.02, n: 7, sides: 5, stem: 0.24 } },
    gill: { t: 0.82, n: 6, r: 0.03, len: 0.12, back: 0.2, splay: 0.55, fat: 1.4, fine: true, cols: [0x221814, 0xffffff, 0xfaf6ee], collar: { r: 0.04, h: 0.01, hex: 0xf4eee0 } },
  },
  nobilis: {
    ...FLAT, hw: 0.225, H: [[0, 0.14], [0.35, 0.19], [0.7, 0.19], [1, 0.14]], E: 0.024, dome: [2.3, 1], wave: [2.4, 0.03, 0.006],
    rim: [[0.02, 0xf6c040]], lanes: [0.5], under: 0xf4cc60,
    paint: (q) => mixHex(0xf2ac20, 0xe89c14, q.r),
    draw: (D) => {
      // 濃褐の斑点は、こぶの間だけに入る（小さな点の寄り集まり）
      [[0.32, 0.12], [0.46, -0.3], [0.52, 0.3], [0.64, -0.04], [0.7, 0.5], [0.34, 0.62], [0.3, -0.5], [0.6, -0.6], [0.74, -0.36], [0.92, 0.1], [0.1, 0]].forEach(([t, v], i) => { for (let k = 0; k < 6; k++) { const a = k * 2.4 + i; const d = 0.007 + 0.006 * k; D.blob(t + Math.cos(a) * d, v + (Math.sin(a) * d) / D.W(t), 0.0075 - 0.0006 * k, 0x4c2812, { sides: 6, jag: 0.4, seed: k + i, lift: 0.0025 }); } });
      bumps(D, 13, 4, 0.75, (t, v, r, i) => Math.abs(v) < 0.88 && t > 0.05 && t < 0.95 && D.blob(t, v, 0.0072 + 0.0075 * r, mixHex(0xf6b830, 0xf0a81c, r), { sides: 6, jag: 0.1, raise: 0.011 + 0.008 * r, cap: 0.6, top: 0xfcd060, seed: i, lift: 0.002 }));
    },
    bw: 0.135, foot: 1.08, body: (q) => mixHex(0xf6bc3c, 0xeaa824, q.r),
    horn: { t: 0.16, v: 0.3, len: 0.115, cols: [0xf4b42c, 0xeca01c, 0xf8c858, 0xf0a820], fx: 0.15, out: 0.22, ridged: { r: 0.02, n: 6, sides: 5, stem: 0.24 } },
    gill: { t: 0.82, n: 6, r: 0.032, len: 0.14, back: 0.2, splay: 0.6, fat: 1.55, fine: true, cols: [0xf4d080, 0xfaeed0, 0xffffff], collar: { r: 0.044, h: 0.01, hex: 0xeea41c } },
  },
  hanadensha: {
    ...FLAT, x1: -0.49, hw: 0.27, out: [[0, 0.92], [0.4, 1.02], [0.7, 1.06], [1, 0.98]], H: [[0, 0.15], [0.35, 0.2], [0.7, 0.21], [1, 0.15]], E: 0.045, dome: [2.4, 1.05], wave: [2, 0.02, 0.004],
    rim: [[0.02, 0xf4eee2]], lanes: [0.45, 0.8], under: 0xf0eadc,
    paint: (q) => (q.t < 0.3 && q.r > 0.6 ? mixHex(0xe8ecd4, 0xf4d8dc, (q.r - 0.6) * 2.5) : mixHex(0xf6f2e6, 0xe6e0d2, q.r)),
    draw: (D) => {
      const { P, out, rnd } = D;
      bumps(D, 9, 3, 0.8, (t, v, r, i) => { // 小房状の柔らかい突起：白で、中央が薔薇色のものが混じる
        if (Math.abs(v) > 0.82 || (Math.abs(Math.abs(v) - 0.62) < 0.1 && t > 0.2)) return;
        const c = P(t, v).add(V(0, -0.003, 0));
        const n = D.on(t, v, 1).sub(P(t, v)).normalize();
        branch(out, c, n, 0.032 + 0.018 * r, 0.0062, [0xfaf6ee, 0xffffff, i % 3 ? 0xffffff : 0xe04a68], { n: i % 2 ? 2 : 1, twig: 0.55, sides: 3, seed: i });
        if (i % 3 === 0) D.blob(t, v, 0.012, 0xe87088, { sides: 6, jag: 0.2, seed: i, lift: 0.003 });
      });
      for (let i = 0; i < 13; i++) { // 頭の前縁：白い分岐突起
        const a = -1.35 + (2.7 * i) / 12;
        const [t, v] = [0.075 - 0.055 * Math.cos(a), 0.92 * Math.sin(a)];
        branch(out, P(t, v).add(V(0, -0.004, 0)), V(Math.cos(a), 0.45, Math.sin(a) * 1.1), 0.082, 0.0085, [0xf8f4ea, 0xffffff, 0xffffff], { n: 4, sides: 3, seed: i, twig: 0.4 });
      }
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { // 両わきの隆条：深紅で先が黄色の突起
        const t = 0.2 + 0.115 * i;
        const l = 0.095 + 0.02 * rnd(i, s);
        branch(out, P(t, s * (0.66 - 0.05 * (i > 5 ? 2 : 0))).add(V(0, -0.004, 0)), V(0.25 - 0.1 * i, 1, s * 0.85), l, 0.0105, [0xd8344c, 0xc41c38, 0xf8cc30], { n: 5, sides: 3, seed: i + s, twig: 0.42 });
      }
      for (let i = 0; i < 5; i++) { // えら：互いに少し離れて立つ5葉。白に深紅の脈
        const a = -2.1 + 1.05 * i;
        const c = P(0.77 - 0.05 * Math.cos(a), 0.2 * Math.sin(a)).add(V(0, -0.006, 0));
        const o = V(Math.cos(a) * 0.6, 1, Math.sin(a) * 0.7);
        frond(out, c, o, 0.15, 0.045, [0xc81c3c, 0xffffff, 0xf4d8dc]);
        for (const e of [-1, 1]) frond(out, c.clone().addScaledVector(o.clone().normalize(), 0.04), o.clone().add(V(0.4 * e, -0.15, 0.5 * e)), 0.09, 0.028, [0xc81c3c, 0xfffafa, 0xf0c8d0], [0.14, 0.42, 0.7, 1]);
      }
      for (const s of [-1, 1]) { const c = P(0.17, s * 0.3); for (let k = 0; k < 6; k++) { const a = k * 1.047; tube(out, [[c.clone().add(V(Math.cos(a) * 0.02, -0.002, Math.sin(a) * 0.02)), 0.0048, 0xf4e8e0], [c.clone().add(V(Math.cos(a) * 0.03, 0.026, Math.sin(a) * 0.03)), 0, 0xd02848]], 3); } } // 触角の鞘のふちの房毛
    },
    gill: false, bw: 0.18, foot: 1.16, body: (q) => mixHex(0xf8f4ea, 0xe8e2d4, q.r),
    horn: { t: 0.17, v: 0.3, len: 0.095, cols: [0xd02848, 0xffffff, 0xf4d8dc, 0xffffff], fx: 0.15, out: 0.22, ridged: { r: 0.019, n: 5, sides: 5, stem: 0.3 } },
  },
};
