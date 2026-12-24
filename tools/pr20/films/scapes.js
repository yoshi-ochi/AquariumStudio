/** 水槽の中のレイアウト（開発用）。置き方の道具は tools/reel/xScape.js。ゲームで置ける物だけを使う */
import { scaper } from '../../reel/xScape.js';

const bump = (x, z, bx, bz, h, r) => h * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (r * r));

/** 120〜180cm 水槽：左が高い三角構図のサンゴ礁。右手前は砂を残す */
export function reefTriangle(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const { halfW: W, halfD: D } = S.I;
  const H = S.I.waterTop - S.I.floorY;
  const h = (x, z) => (Math.abs(x) > W - 0.04 || Math.abs(z) > D - 0.04 ? 0 : Math.max(bump(x, z, -W * 0.5, -D * 0.25, H * 0.62, W * 0.42), bump(x, z, W * 0.62, -D * 0.35, H * 0.3, W * 0.22)));
  S.terrain(h, { x0: -W + 0.08, x1: W - 0.08, z0: -D + 0.07, z1: D * 0.12, step: 0.13, rocks: ['rock30', 'rock30_base', 'rock10', 'rock30_gray'], rh: 0.13, fill: 0.1 });
  const zOf = (x) => S.span(-D * 0.75, D * 0.3);
  for (let k = 0; k < 2; k++) for (let x = -W + 0.12; x < W - 0.1; x += 0.07) {
    const z = zOf(x);
    const v = h(x, z);
    if (v > H * 0.35) S.grow(S.pick(['acropora', 'umieda', 'montipora', 'seriatopora']), x, z, S.span(0.12, 0.2));
    else if (v > H * 0.1) S.grow(S.pick(['pocillopora', 'brain', 'goniopora', 'euphyllia', 'sarcophyton', 'tosaka', 'turbinaria']), x, z, S.span(0.09, 0.16));
  }
  // 手前の斜面にも、低いサンゴとソフトコーラルを散らす（白い岩肌を残しすぎない）
  for (let k = 0; k < 15; k++) S.cover(S.pick(['xenia', 'discosoma', 'gsp']), W * (k < 10 ? S.span(-0.85, -0.05) : S.span(0.35, 0.85)), D * S.span(-0.05, 0.4), 10);
  for (let k = 0; k < 22; k++) S.grow(S.pick(['brain', 'goniopora', 'pocillopora', 'euphyllia', 'tubastraea']), W * (k < 14 ? S.span(-0.85, -0.05) : S.span(0.35, 0.85)), D * S.span(-0.1, 0.42), S.span(0.09, 0.16));
  for (const [x, z] of [[-W * 0.78, -D * 0.4], [W * 0.68, -D * 0.4]]) S.grow('akayagi', x, z, 0.26);
  S.grow('heteractis', -W * 0.18, D * 0.12, 0.2);
  S.grow('entacmaea', -W * 0.42, D * 0.3, 0.16);
  S.grow('shakogai', W * 0.3, D * 0.2, 0.16);
}

/** クマノミの家：岩の丘のてっぺんに大きなイソギンチャク */
export function anemoneHill(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const { halfW: W, halfD: D } = S.I;
  const h = (x, z) => (Math.abs(x) > W - 0.04 || Math.abs(z) > D - 0.04 ? 0 : Math.max(bump(x, z, 0, -0.03, 0.17, 0.24), bump(x, z, -W * 0.75, -D * 0.45, 0.3, 0.22), bump(x, z, W * 0.78, -D * 0.45, 0.22, 0.2)));
  S.terrain(h, { x0: -W + 0.08, x1: W - 0.08, z0: -D + 0.14, z1: D - 0.24, step: 0.12, rocks: ['rock10', 'rock10_base', 'rock30_base'], rh: 0.1, fill: 0.08 });
  S.grow('heteractis', 0, 0.06, 0.26);
  for (let x = -W + 0.1; x < W - 0.08; x += 0.09) {
    if (Math.abs(x) < 0.17) continue;
    S.grow(S.pick(['acropora', 'montipora', 'pocillopora', 'tosaka', 'goniopora', 'euphyllia', 'sarcophyton']), x, S.span(-D * 0.8, 0), S.span(0.1, 0.18));
  }
  for (const [x, z] of [[-0.45, 0.12], [0.45, 0.14]]) S.cover(S.pick(['xenia', 'gsp']), x, z, 14);
}

/** 白い砂地のチンアナゴ：奥に低い岩とソフトコーラル */
export function gardenEels(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const { halfW: W, halfD: D } = S.I;
  const h = (x, z) => (Math.abs(x) > W - 0.04 || Math.abs(z) > D - 0.04 ? 0 : Math.max(bump(x, z, -W * 0.85, -D * 0.7, 0.34, 0.3), bump(x, z, W * 0.9, -D * 0.7, 0.24, 0.26)));
  S.terrain(h, { x0: -W + 0.1, x1: W - 0.1, z0: -D + 0.08, z1: 0, step: 0.16, rocks: ['rock30_base', 'rock30', 'rock50_base'], rh: 0.14, fill: 0.11 });
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) S.grow(S.pick(['tosaka', 'sarcophyton', 'junceella', 'akayagi', 'acropora']), s * W * S.span(0.6, 0.95), -D * S.span(0.4, 0.9), S.span(0.14, 0.26));
}

/** 海藻の森：背の高いホンダワラ・カジメ・アマモ */
export function weedForest(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const { halfW: W, halfD: D } = S.I;
  const inside = (x, z) => Math.abs(x) < W - 0.05 && Math.abs(z) < D - 0.05;
  const h = (x, z) => (inside(x, z) ? Math.max(bump(x, z, -W * 0.55, -D * 0.4, 0.28, 0.3), bump(x, z, W * 0.65, -D * 0.5, 0.18, 0.24)) : 0);
  S.terrain(h, { x0: -W + 0.1, x1: W - 0.1, z0: -D + 0.08, z1: D * 0.4, step: 0.15, rocks: ['rock30_dark', 'rock30_brown', 'rock10_dark'], rh: 0.13, fill: 0.1 });
  for (const [x, z, s] of [[-W * 0.7, -D * 0.5, 0.75], [-W * 0.35, -D * 0.65, 0.65], [W * 0.75, -D * 0.6, 0.6], [W * 0.35, -D * 0.75, 0.45]]) S.cover('hondawara', x, z, 4, { size: s, spread: 1.1, inside });
  for (const [x, z] of [[-W * 0.1, -D * 0.6], [W * 0.55, -D * 0.2]]) S.cover('kajime', x, z, 3, { size: S.span(0.3, 0.45), inside });
  S.cover('amamo', W * 0.3, -D * 0.55, 26, { size: 0.38, spread: 1.4, inside });
  S.cover('amamo', -W * 0.75, -D * 0.4, 16, { size: 0.32, spread: 1.4, inside });
  for (let k = 0; k < 10; k++) S.cover(S.pick(['tengusa', 'umiuchiwa', 'miru', 'aosa', 'tosakanori', 'sw_dictyopteris']), S.span(-W * 0.8, W * 0.8), S.span(-D * 0.5, D * 0.4), 6, { inside });
}

/** 冷たい海の岩場：丸い岩の段と、赤い海藻・石灰藻 */
export function coldRocks(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const { halfW: W, halfD: D } = S.I;
  const h = (x, z) => (Math.abs(x) > W - 0.03 || Math.abs(z) > D - 0.03 ? 0 : Math.max(bump(x, z, -W * 0.5, -D * 0.3, 0.17, 0.17), bump(x, z, W * 0.6, -D * 0.4, 0.12, 0.14)));
  S.terrain(h, { x0: -W + 0.06, x1: W - 0.06, z0: -D + 0.06, z1: D * 0.5, step: 0.075, rocks: ['rock10', 'rock10_gray', 'rock10_base'], rh: 0.07, fill: 0.05 });
  for (let k = 0; k < 6; k++) S.cover(S.pick(['sw_lithophyllum', 'pirihiba']), S.span(-W * 0.85, W * 0.85), S.span(-D * 0.7, D * 0.1), 4, { size: 0.03 });
}

/** 深海の底：黒い岩の段と、ヤギ・ウミトサカ */
export function abyss(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const { halfW: W, halfD: D } = S.I;
  const h = (x, z) => (Math.abs(x) > W - 0.1 || Math.abs(z) > D - 0.1 ? 0 : Math.max(bump(x, z, -W * 0.65, -D * 0.4, 0.9, 0.8), bump(x, z, W * 0.7, -D * 0.5, 0.6, 0.7)));
  S.terrain(h, { x0: -W + 0.2, x1: W - 0.2, z0: -D + 0.15, z1: D * 0.5, step: 0.32, rocks: ['rock50_dark', 'rock50_dark', 'rock30_dark'], rh: 0.3, fill: 0.22 });
  for (let k = 0; k < 14; k++) S.grow(S.pick(['akayagi', 'junceella', 'tubastraea', 'akayagi']), S.span(-W * 0.9, W * 0.9), S.span(-D * 0.8, D * 0.1), S.span(0.2, 0.4));
}

/** カワウソの川岸：海獣水槽の陸に流木と石、水の底に丸い岩 */
export function riverBank(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const { halfD: D } = S.I;
  for (const [x, z, id] of [[-2, -1.3, 'rock50_brown'], [-1.5, -1.6, 'rock50_dark'], [-0.6, -1.6, 'rock30_brown'], [-2.1, 0.6, 'rock30_brown'], [-1.2, 0.9, 'rock10_brown'], [-0.4, 1.1, 'rock30_dark']]) S.rockOn(id, x, z, 0.2);
  for (const [x, z] of [[-1.9, -0.9], [-1, -1.7]]) S.cover('vallisneria', x, z, 14, { size: 0.5 });
}
