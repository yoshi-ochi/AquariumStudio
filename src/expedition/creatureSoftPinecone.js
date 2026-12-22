import { mix, smooth } from './creatureKit.js';
import { hash3 } from './creatureHerpKit.js';
import { Faces, V, onSurf, oval, zoned } from './creatureZone.js';
import { FIN } from './finTag.js';
import { X, along, assemble, eyeball, jaws, rayedFin, ridge, shell, spike } from './creatureReliefKit.js';

/**
 * マツカサウオ（Monocentris japonica）。参照なし型（2026-12-22、第44弾）。
 * 「アニメ調にしない」の指示で、うろこを線で描くのをやめ、1枚ずつ中央の高い板と後ろ向きの棘として面から起こした。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 第1背びれ | 膜の無い離れた棘 5〜7、左右へ交互に傾く | 6 | FishBase・Wikipedia 日本語版 |
 * | 第2背びれ・尻びれ | 軟条 10〜12・9〜11。丸く、体の後ろ寄り | 11・10 | FishBase |
 * | 腹びれ | 太い棘1本と小さな軟条3 | 棘だけ | Wikipedia 日本語版 |
 * | うろこ | とても大きく厚い板。隆起が立ち、黒くふちどられる。側線 13〜17枚 | 1列 10枚前後 × 13列（少なくした） | FishBase・Wikipedia |
 * | 尾柄 | 板が無い | 同じ | Wikipedia 英語版（Monocentridae） |
 * | 頭 | 骨板でおおわれる | 隆起で表す | Wikipedia 日本語版 |
 * | 口 | 斜め。上あごは目の後ろの縁の下まで | 同じ | FishBase・Wikipedia 英語版 |
 * | 発光器 | 下あごの下、左右に1つずつ。黒い卵形 | 同じ | Wikipedia 日本語版 |
 * 推定：体高（標準体長の約 1/1.8）・体幅・目の径・頭の隆起の並び・色の濃淡。
 */
const SL = 0.8;
const B = shell({
  top: [[0, 0.008], [0.006, 0.038], [0.018, 0.07], [0.04, 0.107], [0.075, 0.147], [0.12, 0.183], [0.175, 0.21], [0.24, 0.227], [0.31, 0.228], [0.39, 0.214], [0.47, 0.184], [0.55, 0.142], [0.62, 0.099], [0.68, 0.066], [0.73, 0.05], [SL, 0.043]],
  bot: [[0, -0.046], [0.006, -0.07], [0.018, -0.096], [0.04, -0.126], [0.075, -0.158], [0.12, -0.184], [0.175, -0.204], [0.24, -0.216], [0.31, -0.217], [0.39, -0.205], [0.47, -0.176], [0.55, -0.134], [0.62, -0.092], [0.68, -0.061], [0.73, -0.046], [SL, -0.04]],
  wid: [[0, 0.026], [0.006, 0.05], [0.018, 0.071], [0.04, 0.091], [0.075, 0.108], [0.12, 0.12], [0.175, 0.127], [0.24, 0.13], [0.31, 0.127], [0.39, 0.117], [0.47, 0.099], [0.55, 0.076], [0.62, 0.054], [0.68, 0.037], [0.73, 0.027], [SL, 0.014]],
});
const { S } = B;
const HEAD = 0.258; // えらぶたの後ろの端
const PED = 0.692; // 板がおおう後ろの端

export function pinecone() {
  const parts = [];
  const fins = [];
  const gold = 0xc99a3a;
  const pale = 0xe2cd92;
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    if (s > HEAD && s < PED) return deg < 14 || deg > 166 ? mix(0x7a5a26, 0x5a4018, h) : mix(0x1c150d, 0x3a2a14, h); // 板のすき間
    const base = mix(mix(gold, 0xa67a2c, 0.5 * h), pale, smooth(95, 150, deg) * 0.75);
    const back = mix(base, 0x7a5a26, smooth(70, 10, deg) * 0.45);
    return s > PED ? mix(back, 0xd8b264, 0.4) : mix(back, 0x6a4a20, Math.max(0, Math.sin(s * 61 + deg * 0.13) * Math.cos(deg * 0.11 - s * 23)) * 0.32);
  };
  const us = [0.0004, 0.006, 0.02, 0.045, 0.08, 0.12, 0.165, 0.212, HEAD, 0.35, 0.45, 0.55, 0.64, PED, SL].map(X);
  parts.push(zoned(S, us, [{ n: 8, hex: skin }]));

  const plates = new Faces();
  const pitch = 0.0545;
  for (const side of [1, -1]) {
    for (let j = 0; j < 13; j++) {
      const deg = 7.5 + j * 13.75;
      for (let i = j % 2 ? -1 : 0; i < 9; i++) { // 1列おきに半枚ずらし、えらぶたの後ろの端に重ねる
        const s = HEAD + 0.022 + (i + (j % 2) * 0.5) * pitch * (1 - i * 0.006);
        if (s > PED) continue;
        const k = 1 - 0.18 * smooth(0.5, 0.72, s);
        const at = (ds, dd, l) => onSurf(S, X(s + ds * pitch * k), Math.min(180, Math.max(0, deg + dd * 13.75)), side, l).p;
        const c = onSurf(S, X(s), deg, side);
        const [L, T, R, Q] = [at(-0.47, 0, 0.0015), at(0.02, -0.9, 0.002), at(0.55, 0, 0.0085), at(0.02, 0.9, 0.002)];
        const M = at(0.1, 0, 0.0125 * k);
        const h = hash3(i, j, 0.3);
        const under = smooth(100, 155, deg);
        const tone = mix(mix(mix(gold, 0xb08030, h * 0.8), 0x86622a, smooth(60, 5, deg) * 0.5), pale, under * 0.75);
        plates.tri(L, T, M, mix(tone, 0xf0dca0, 0.16), c.n);
        plates.tri(T, R, M, mix(tone, 0x6e4c1c, 0.2), c.n);
        plates.tri(L, M, Q, mix(tone, 0x6e4c1c, 0.1), c.n);
        plates.tri(Q, M, R, mix(tone, 0x54380f, 0.34), c.n);
        // 稜線の後ろの端の、後ろ向きの棘
        const tip = at(0.72, 0, 0.0215 * k);
        const [e, g] = [at(0.12, -0.16, 0.0115 * k), at(0.12, 0.16, 0.0115 * k)];
        plates.tri(e, tip, M, mix(tone, 0xf6ead0, 0.5), c.n);
        plates.tri(g, tip, M, mix(tone, 0x7a5a2a, 0.25), c.n);
      }
    }
    // 頭の骨板の隆起
    const rg = (pts, w, h) => ridge(plates, S, pts, w, h, (k) => mix(k ? 0x8f6826 : 0xdab666, gold, 0.4), side);
    rg([[0.035, 52], [0.085, 43], [0.145, 39], [0.205, 45], [0.25, 55]], 0.017, 0.009); // 目の上
    rg([[0.068, 66], [0.08, 86], [0.112, 98], [0.152, 95], [0.182, 80], [0.196, 62]], 0.014, 0.007); // 目を囲む骨のふち
    rg([[0.184, 84], [0.206, 106], [0.206, 128], [0.186, 150]], 0.016, 0.008); // 前えらぶた
    rg([[0.2, 78], [0.222, 74], [0.248, 72]], 0.012, 0.006); // えらぶたを後ろへ走るすじ
    rg([[0.21, 104], [0.232, 104], [0.252, 105]], 0.012, 0.006);
    rg([[0.205, 132], [0.226, 135], [0.246, 139]], 0.012, 0.005);
    rg([[0.112, 100], [0.122, 114], [0.14, 128]], 0.012, 0.005); // 頬のすじ
    rg([[0.152, 97], [0.162, 112], [0.176, 126]], 0.012, 0.005);
    rg([[0.12, 12], [0.18, 10], [0.25, 9]], 0.013, 0.007);
    parts.push(...eyeball(onSurf(S, X(0.132), 68, side, -0.004), 0.033, { rim: 0x5c4218, iris: [0xc8b27a, 0x7a6434], open: 0.6, bulge: 0.8 }));
    parts.push(oval(S, { u: X(0.055), deg: 56, ru: 0.006, rd: 3, hex: 0x1c130a, side, n: 6 }), oval(S, { u: X(0.07), deg: 57, ru: 0.0045, rd: 2.4, hex: 0x1c130a, side, n: 6 }));
    // 発光器：下あごの黒い卵形のくぼみに埋まる
    parts.push(oval(S, { u: X(0.05), deg: 143, ru: 0.017, rd: 9, hex: 0x1a1410, side, n: 8, lift: 0.0022 }));
    const g = oval(S, { u: X(0.05), deg: 143, ru: 0.0095, rd: 5, hex: 0x3f9c86, side, n: 7, lift: 0.0042 });
    g.userData.glow = true;
    g.userData.keep = true;
    parts.push(g);
    // 腹びれの太い棘：斜め後ろへ開く
    const v = onSurf(S, X(0.285), 152, side, -0.004);
    spike(plates, v.p, v.p.clone().add(V(-0.135, -0.055, side * 0.035)), 0.0125, (i) => [0xd8c490, 0xb89c62, 0x9a7e46, 0xc8b078][i]);
    spike(plates, v.p.clone().add(V(-0.012, 0, 0)), v.p.clone().add(V(-0.07, -0.035, side * 0.008)), 0.008, (i) => [0xcab684, 0xa88c58][i % 2]);
    const base = [[0.272, 88], [0.281, 98], [0.287, 108], [0.289, 118]].map(([s, d]) => onSurf(S, X(s), d, side, 0.012).p.toArray());
    const tips = [[0.375, 84, 0.036], [0.402, 97, 0.05], [0.392, 110, 0.052], [0.35, 123, 0.036]].map(([s, d, l]) => onSurf(S, X(s), d, side, l).p.toArray());
    fins.push([rayedFin(base, tips, 9, (i, r) => mix(i % 2 ? 0xd6c298 : 0xb99e66, 0xf0e4c4, r * 0.35 + 0.1 * hash3(i, r, 1)), { fold: 0.002 }), FIN.PAIRED, base]);
  }
  // 第1背びれの棘：膜は無く、左右へ交互に傾く
  [[0.245, 0.062], [0.288, 0.098], [0.334, 0.1], [0.38, 0.084], [0.424, 0.062], [0.464, 0.042]].forEach(([s, h], i) => {
    const p = V(X(s), B.back(s) - 0.004, 0);
    spike(plates, p, p.clone().add(V(-h * 0.5, h, (i % 2 ? 1 : -1) * h * 0.26)), 0.0105, (k) => [0xdac692, 0xb0945a, 0x92763e, 0xc4ac72][k], 4);
  });
  parts.push(plates.build(true));
  parts.push(...jaws(B.front, { w: 0.104, y: (k) => -0.03 - 0.075 * Math.abs(k) ** 1.5, gape: (k) => 0.009 * (1 - k * k) + 0.002, r: 0.0095, lower: 0.004, up: (j, i) => mix(0x8c6a30, 0x4e3818, 0.25 + 0.3 * hash3(j, i, 1)), lo: (j, i) => mix(0xb89c68, 0x6e542c, 0.35 * hash3(j, i, 2)) }));

  const ray = (i, r) => mix(i % 4 < 2 ? 0xcdb88a : 0xb39a66, 0xeee2c4, r * 0.4);
  const d2 = along(B.back, [[0.525, -0.004], [0.575, -0.004], [0.63, -0.004]]);
  fins.push([rayedFin(d2, along(B.back, [[0.565, 0.06], [0.63, 0.098], [0.69, 0.092], [0.7, 0.036]]), 11, ray), FIN.DORSAL, d2]);
  const an = along(B.belly, [[0.535, 0.004], [0.58, 0.004], [0.628, 0.004]]);
  fins.push([rayedFin(an, along(B.belly, [[0.57, -0.05], [0.63, -0.084], [0.685, -0.08], [0.695, -0.032]]), 10, ray), FIN.ANAL, an]);
  const cb = [[X(SL - 0.004), 0.04, 0], [X(SL), 0, 0], [X(SL - 0.004), -0.037, 0]];
  fins.push([rayedFin(cb, [[X(0.985), 0.104, 0], [X(1), 0.06, 0], [X(0.968), 0, 0], [X(1), -0.058, 0], [X(0.985), -0.1, 0]], 12, ray), FIN.CAUDAL, cb]);
  return { parts: assemble(parts, fins), mode: 0 };
}
