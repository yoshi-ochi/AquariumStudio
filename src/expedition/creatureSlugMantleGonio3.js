import { mixHex } from './creatureSlugMantleChromo.js';

/**
 * 輪切り式のドーリス類の値（第18弾、2026-12-23、参照なし型）：シロウミウシ属とフジイロウミウシ属の小型の種。項目は creatureSlugMantle.js の説明のとおり。
 * 記載は図鑑「世界のウミウシ」（seaslug.world/species/<学名>、2026-12-23 閲覧）。写真は計測していない。
 *   種（学名）　　　　　　　　　　　　　　記載の数値と色　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　　推定で決めた値
 *   セトイロ Goniobranchus setoensis　　　 黄白に不透明な白の縦線3本。中央線は体の中ほどで二またに分かれ、えらの後ろで合う／ふちはクロム黄、内側に途切れる赤紫／えら5葉・触角は白
 *   ボンボリイロ G. albonares　　　　　　　不透明な白、最外縁は透明、少し内側に幅広い橙の帯／前から3分の1の両側にひだ／えら8葉・触角は白
 *   フチドリウサギ G. preciosus　　　　　　白。外から水色の細線・暗赤の幅広い帯・黄の幅広い帯／触角は赤紫でひだのふちが白、えらは赤紫で軸が白　　　　　　　　えら 8 葉
 *   クラサキ Verconia varians　　　　　　　Rudman 1999（Sea Slug Forum noumvari）の生体：透明な外套に桃〜橙の内臓が映る、背の中央に途切れる白い線、ふちは幅広いクリーム橙、その内側に細い赤紫の線（前後では斑に分かれる）／触角は橙で芯が白、えらは透明で上半分が橙
 *   ユキウサギ V. hongkongiensis　　　　　 均一な白、すそは半透明／触角のひだとえらのふちが鮮やかな橙　　　　　　　　　　　　　　　　　　　　　　　　　　　　　 えら 7 葉
 */
const DOME = [2.8, 1.3];

export const GONIO3 = {
  setoiro: {
    x1: -0.39, hw: 0.148, out: [[0, 1.02], [0.3, 1.02], [0.7, 0.97], [1, 0.88]], cap: [0.25, 0.25], H: [[0, 0.12], [0.35, 0.155], [0.75, 0.165], [1, 0.13]], E: 0.044, dome: DOME, wave: [2.2, 0.03, 0.006], th: 0.008, n: 19,
    rim: [[0.0085, 0xf8c81c], [0.0105, 0xb82c7c], [0.008, 0xfbf6e6]], lanes: [0.5], under: 0xf8eed0,
    paint: (q) => (q.rim === 0 ? mixHex(0xf8cc24, 0xf2bc10, q.r) : q.rim === 1 ? (q.i % 2 ? 0xf8e8d8 : mixHex(0xb82c7c, 0x902078, q.r)) : q.rim === 2 ? 0xfcf8ea : mixHex(0xf4e2b4, 0xecd49c, q.r)),
    draw: ({ streak }) => {
      const L = { sub: 5, lift: 0.0045 };
      streak([[0.12, 0, 0.0025], [0.2, 0, 0.0092], [0.42, 0, 0.0092], [0.485, 0, 0.0088]], 0xffffff, L);
      for (const s of [-1, 1]) {
        streak([[0.465, 0, 0.0065], [0.54, s * 0.13, 0.0075], [0.7, s * 0.24, 0.0078], [0.83, s * 0.26, 0.0072], [0.915, s * 0.07, 0.0028]], 0xffffff, L);
        streak([[0.205, s * 0.44, 0.002], [0.29, s * 0.52, 0.009], [0.55, s * 0.55, 0.0098], [0.8, s * 0.56, 0.0088], [0.925, s * 0.34, 0.0058], [0.95, s * 0.09, 0.002]], 0xffffff, L);
      }
    },
    bw: 0.105, foot: 1.12, body: (q) => mixHex(0xfefcf6, 0xf2ecdf, q.r),
    horn: { t: 0.165, v: 0.33, len: 0.145, cols: [0xfaf6ec, 0xffffff, 0xe6decc, 0xffffff], fx: 0.25, out: 0.25, ridged: { r: 0.021, n: 5, sides: 5, stem: 0.32 } },
    gill: { t: 0.82, n: 5, r: 0.022, len: 0.1, back: 0.25, splay: 0.3, cols: [0xffffff, 0xf0eadc, 0xffffff] },
  },
  bonboriiro: {
    x1: -0.4, hw: 0.172, out: [[0, 1], [0.3, 1.04], [0.7, 1], [1, 0.9]], cap: [0.26, 0.26], H: [[0, 0.12], [0.35, 0.16], [0.75, 0.165], [1, 0.13]], E: 0.046, dome: [3, 1.4], wave: [1.5, 0.12, 0.03], th: 0.009, n: 19,
    rim: [[0.0055, 0xf0f2f0], [0.0165, 0xf48a1c], [0.008, 0xfdf0dc]], lanes: [0.5], under: 0xf6c890,
    paint: (q) => (q.rim >= 0 ? [mixHex(0xe8eeee, 0xf4f6f4, q.r), mixHex(0xf69228, 0xf07c10, q.r), 0xfdf0dc][q.rim] : mixHex(0xffffff, 0xf0f1f0, q.r)),
    bw: 0.105, foot: 1.12, body: (q) => mixHex(0xffffff, 0xeef0ee, q.r),
    horn: { t: 0.17, v: 0.31, len: 0.16, cols: [0xe8eeee, 0xffffff, 0xd8dedc, 0xffffff], fx: 0.25, out: 0.25, ridged: { r: 0.026, n: 6, sides: 6, stem: 0.32 } },
    gill: { t: 0.8, n: 8, r: 0.03, len: 0.12, back: 0.15, open: 0.4, splay: 0.05, cols: [0xffffff, 0xe0e6e4, 0xffffff] },
  },
  fuchidoriusagi: {
    x1: -0.38, hw: 0.145, out: [[0, 1.02], [0.3, 1.02], [0.7, 0.96], [1, 0.86]], cap: [0.24, 0.24], H: [[0, 0.12], [0.35, 0.155], [0.75, 0.165], [1, 0.13]], E: [[0, 0.042], [1, 0.055]], dome: DOME, wave: [2.4, 0.05, 0.01], th: 0.008, n: 19,
    rim: [[0.0055, 0x84d4ec], [0.0135, 0x9c1c34], [0.0145, 0xf6cc24]], lanes: [0.5], under: 0xf4e4d4,
    paint: (q) => (q.rim >= 0 ? [mixHex(0x84d4ec, 0x9ce0f0, q.r), mixHex(0xa42038, 0x8c1830, q.r), mixHex(0xf8d030, 0xf2bc18, q.r)][q.rim] : mixHex(0xfafafa, 0xefefef, q.r)),
    bw: 0.105, foot: 1.12, ...{ bwT: [[0, 0.5], [0.07, 0.9], [0.2, 1], [0.55, 1], [0.76, 0.8], [0.9, 0.44], [1, 0.06]] }, body: (q) => (q.k === 1 ? 0xf8d030 : mixHex(0xfafafa, 0xeeeeee, q.r)),
    horn: { t: 0.165, v: 0.34, len: 0.15, cols: [0xf0d0dc, 0xa81c5c, 0xfcf4f6, 0x981850], fx: 0.25, out: 0.25, ridged: { r: 0.0225, n: 6, sides: 5, stem: 0.3 } },
    gill: { t: 0.81, n: 8, r: 0.026, len: 0.115, back: 0.3, splay: 0.3, base: 0xffffff, cols: [0xb02464, 0xfaeef2, 0xa81c5c] },
  },
  kurasakiumiushi: {
    x1: -0.38, hw: 0.15, out: [[0, 1.04], [0.3, 1.02], [0.7, 0.97], [1, 0.9]], cap: [0.27, 0.27], H: [[0, 0.125], [0.35, 0.165], [0.7, 0.17], [1, 0.135]], E: 0.044, dome: [2.3, 0.95], wave: [2, 0.03, 0.006], th: 0.008, n: 18,
    rim: [[0.0165, 0xfae0b4], [0.0085, 0xa03c90]], lanes: [0.45, 0.8], under: 0xe8c8dc,
    paint: (q) => (q.rim === 0 ? mixHex(0xfce8c4, 0xf8d8a4, q.r) : q.rim === 1 ? ((q.i < 4 || q.i > 13) && q.i % 2 ? 0xf8dcc8 : mixHex(0xa03c90, 0x8c3098, q.r)) : [mixHex(0xf09070, 0xe88060, q.r), mixHex(0xf09880, 0xe88870, q.r), mixHex(0xf4ac9c, 0xec9c8c, q.r)][q.lane]),
    draw: ({ streak }) => [[[0.12, 0, 0.0035], [0.2, 0, 0.0095], [0.4, 0, 0.0095], [0.46, 0, 0.003]], [[0.5, 0, 0.003], [0.58, 0, 0.0095], [0.68, 0, 0.0085], [0.745, 0, 0.003]]].forEach((p) => streak(p, 0xffffff, { sub: 4, lift: 0.0045 })),
    bw: 0.1, foot: 1.12, tail: [[-0.38, 0.03], [-0.45, 0.02], [-0.5, 0.01]], body: (q) => mixHex(0xecd0e0, 0xdcbcd8, q.r),
    horn: { t: 0.17, v: 0.34, len: 0.16, cols: [0xf8e4d4, 0xf08838, 0xf8b880, 0xe87828], fx: 0.2, out: 0.25, ridged: { r: 0.0245, n: 6, sides: 5, stem: 0.32 } },
    gill: { t: 0.82, n: 5, r: 0.02, len: 0.085, back: 0.2, splay: 0.1, base: 0xf8ece4, cols: [0xf4a468, 0xf8c49c, 0xf09858] },
  },
  yukiusagi: {
    x1: -0.4, hw: 0.178, out: [[0, 1], [0.4, 1.04], [1, 0.92]], cap: [0.28, 0.28], H: [[0, 0.12], [0.35, 0.155], [0.7, 0.16], [1, 0.13]], E: 0.042, dome: [2.6, 1.2], wave: [2.2, 0.04, 0.008], th: 0.008, n: 18,
    rim: [[0.007, 0xffffff], [0.019, 0xe2e8ec]], lanes: [0.5], under: 0xeef2f4,
    paint: (q) => (q.rim === 0 ? 0xffffff : q.rim === 1 ? mixHex(0xe4eaee, 0xd8e0e6, q.r) : mixHex(0xfafafa, 0xefefef, q.r)),
    bw: 0.108, foot: 1.12, body: (q) => mixHex(0xffffff, 0xecf0f2, q.r),
    horn: { t: 0.17, v: 0.33, len: 0.155, cols: [0xe8eef0, 0xf0541c, 0xffffff, 0xf0541c], fx: 0.25, out: 0.25, ridged: { r: 0.0235, n: 6, sides: 5, stem: 0.34 } },
    gill: { t: 0.81, n: 7, r: 0.025, len: 0.1, back: 0.25, splay: 0.3, base: 0xffffff, cols: [0xf4642c, 0xffffff, 0xf0541c] },
  },
};
