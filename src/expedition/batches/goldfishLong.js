import { C, calico, cap, plain, rokurin, sarasa } from './goldfishPaint.js';

/** 細長い体（和金型）の品種と、地金・オーロラ。数値は標準体長に対する比。出典と推定の区別は docs/model/batches/95.md */
const RED_FIN = [C.red, 0xf7b48e, { from: 0.1, to: 0.95 }];
const WHITE_FIN = [0xfaf3ea, 0xfdf9f4];
const inkBlot = (amount, seed) => ({ color: C.ink, amount, seed, scale: 7 });

export const LONG = {
  // コメット：細い流線形。深く切れ込む長い吹き流し尾。体高 0.35・尾 0.75（英国基準）。頭と背が赤い更紗
  comet: {
    shape: 'slim', D: 0.35, W: 0.6, paint: sarasa({ seed: 7, amount: 0.5, high: 0.62 }),
    fin: [0xf3ddd0, 0xfdf6ef], tailC: [0xe8663c, 0xfaeee4, { to: 0.7 }], dorC: [C.red, 0xf6c4a8],
    tail: { one: true, len: 0.8, mid: 0.24, up: 0.52, round: 0.07 },
    dor: { t0: 0.38, t1: 0.74, h: 0.21, back: 0.4, lean: 0.75 }, ana: { pair: false, h: 0.17, t: 0.76, w: 0.1 },
    pec: { h: 0.17 }, pel: { h: 0.17 },
  },
  // 朱文金：浅葱に赤と墨のキャリコ。コメットに似た長い一枚尾で、葉先は丸め
  shubunkin: {
    shape: 'slim', D: 0.38, W: 0.62, paint: calico({ seed: 3, blue: 0.95, red: 0.34, ink: 0.42 }),
    fin: [0xdfe6ea, 0xf4f6f6, { blot: [{ color: C.orange, amount: 0.3, seed: 4, scale: 3, k: 0.7 }, inkBlot(0.3, 2)] }],
    tail: { one: true, len: 0.62, mid: 0.24, up: 0.56, round: 0.12, droop: 0.03 },
    dor: { t0: 0.38, t1: 0.75, h: 0.2, back: 0.45, lean: 0.7 }, ana: { pair: false, h: 0.17, t: 0.76, w: 0.1 },
    pec: { h: 0.17 }, pel: { h: 0.17 }, eye: { iris: 0x4a4038 },
  },
  // ブリストル朱文金：大きく丸い葉のハート形の尾。青い地（体の25%以上）にひれまで墨が散る
  bristolshubunkin: {
    shape: 'slim', D: 0.39, W: 0.6, paint: calico({ seed: 12, blue: 1.15, red: 0.3, ink: 0.5, asagi: 0x5c82a6 }),
    fin: [0xcfdde6, 0xeaf0f2, { blot: [{ color: 0xe88a3c, amount: 0.3, seed: 8, scale: 3, k: 0.6 }, inkBlot(0.4, 5)] }],
    tail: { one: true, len: 0.62, mid: 0.4, up: 0.98, round: 0.2, n: 22, pleat: 0.016 },
    dor: { t0: 0.36, t1: 0.75, h: 0.27, back: 0.5, lean: 0.5 }, ana: { pair: false, h: 0.2, t: 0.75, w: 0.11 },
    pec: { h: 0.18 }, pel: { h: 0.19 }, eye: { iris: 0x4a4038 },
  },
  // 庄内金魚：和金型で厚みがあり、成魚の尾は長く垂れる（振袖）
  shonaikingyo: {
    shape: 'slim', D: 0.42, W: 0.68, paint: sarasa({ seed: 21, amount: 0.52, high: 0.4, red: 0xe0341a }),
    fin: [0xe8502c, 0xfbe6da, { from: 0.2, to: 0.85 }],
    tail: { one: true, len: 0.98, mid: 0.62, up: 0.46, round: 0.16, droop: 0.36, n: 22, pleat: 0.02 },
    dor: { t0: 0.36, t1: 0.76, h: 0.25, back: 0.5, lean: 0.75 }, ana: { pair: false, h: 0.28, t: 0.75, w: 0.11, droop: 0.05 },
    pec: { h: 0.2 }, pel: { h: 0.23 },
  },
  // 柳出目金：和金の体に、左右へ突き出した目。長めのフナ尾
  yanagidemekin: {
    shape: 'slim', D: 0.36, W: 0.68, paint: plain(0xf0a21e, 0xf8d878), contrast: 0.09,
    fin: [0xf2b23a, 0xfae6ae], tail: { one: true, len: 0.56, mid: 0.2, up: 0.58, round: 0.09 },
    dor: { t0: 0.38, t1: 0.74, h: 0.2, back: 0.42, lean: 0.7 }, ana: { pair: false, h: 0.16, t: 0.76, w: 0.1 },
    pec: { h: 0.17 }, pel: { h: 0.17 }, eye: { kind: 'tele', t: 0.14, a: 1.2, r: 0.048, out: 0.065, iris: 0xc8902c, pup: 0.5 },
  },
  // 地金：和金型でやや詰まる。後ろから見て X に開く孔雀尾。白い体に、口と各ひれが赤い六鱗
  jikin: {
    shape: 'slim', D: 0.46, W: 0.68, paint: rokurin({}), lip: C.red, lipSize: 1.7,
    fin: [C.red, 0xf0643a, { from: 0.2, to: 1 }], tail: { type: 'peacock', len: 0.42, fork: 0.9, rows: 4, n: 14, pleat: 0.02 },
    dor: { t0: 0.38, t1: 0.75, h: 0.2, back: 0.5, lean: 0.6 }, ana: { h: 0.15, t: 0.77, w: 0.09 }, pec: { h: 0.17 }, pel: { h: 0.17 },
  },
  // オーロラ：朱文金に近い体に、長く伸びる四つ尾。各ひれも長い
  kingyoaurora: {
    shape: 'slim', D: 0.42, W: 0.66, paint: calico({ seed: 31, blue: 0.85, red: 0.32, ink: 0.38, rouge: 0xee7a3a }),
    fin: [0xf0dccc, 0xfaf4f0, { blot: [{ color: 0xf08a4a, amount: 0.36, seed: 9, scale: 3, k: 0.65 }, inkBlot(0.26, 3)] }],
    tail: { type: 'long', len: 0.95, droop: 0.17, rows: 5, open: 0.9 },
    dor: { t0: 0.37, t1: 0.76, h: 0.32, back: 0.45, lean: 0.8 }, ana: { h: 0.27, t: 0.76, w: 0.1, droop: 0.04 },
    pec: { h: 0.23 }, pel: { h: 0.25 }, eye: { iris: 0x4a4038 },
  },
  // 丹頂：オランダ型で白く、頭頂の肉瘤だけ赤い
  kingyotancho: {
    shape: 'lion', D: 0.52, W: 0.84, paint: cap({ red: 0xe0301c }), fin: WHITE_FIN, lip: 0xf0c4b8,
    hood: { high: 1, cheek: 0.05, snout: 0.1, end: 0.27, amp: 0.075 },
    tail: { type: 'long', len: 0.81, droop: 0.2 }, dor: { t0: 0.35, t1: 0.76, h: 0.32, lean: 0.5 },
    ana: { h: 0.23, droop: 0.02 }, pec: { h: 0.2 }, pel: { h: 0.23 }, eye: { iris: 0xc8b8a0 },
  },
};
export { RED_FIN, WHITE_FIN, inkBlot };
