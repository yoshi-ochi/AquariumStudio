/**
 * 撮影用の館の水槽内レイアウト（開発用。xHall.js が呼ぶ。置き方の道具は xScape.js）。
 * どの水槽も「岩を積んで傾斜を作り、その上にサンゴ・海藻・水草を生やす」。手前は砂地を残して泳ぐ場所にする。
 * 生き物の居場所はレイアウトで決まる（クマノミはイソギンチャク、タツノオトシゴは海藻、渓流魚は岩の下流側）。
 * 座標は水槽ローカル（手前のガラスが +z）。
 */
import { scaper } from './xScape.js';

const gauss = (x, z, [bx, bz, bh, br]) => bh * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (br * br));

/** 大水槽：奥へせり上がるサンゴ礁の斜面と、手前の砂地に離れ根。斜面の上ほどテーブル状のサンゴ、壁にヤギ、裾にソフトコーラル */
export function reefSlope(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const { halfW: W, halfD: D } = S.I;
  const knolls = [[-12.5, 0.6, 1.9, 1.4], [-1.5, 1.6, 1.2, 1.0], [9.5, 0.4, 2.3, 1.5], [16.2, 1.9, 1.0, 0.9]];
  const h = (x, z) => {
    if (Math.abs(x) > W - 0.35 || Math.abs(z) > D - 0.25) return 0;
    const back = 2.9 + 1.0 * Math.sin(x * 0.23 + 1) + 0.55 * Math.sin(x * 0.61 + 0.4) + 0.25 * Math.sin(x * 1.7);
    const width = 3.4 + 0.8 * Math.sin(x * 0.31 + 2);
    let v = back * (1 - Math.min(1, (z + D) / width)) ** 1.2;
    for (const k of knolls) v = Math.max(v, gauss(x, z, k));
    return v;
  };
  const rocks = S.terrain(h, { x0: -W + 0.5, x1: W - 0.5, z0: -D + 0.45, z1: D - 1.2, step: 0.78, rocks: ['rock100', 'rock100', 'rock100_base', 'rock100_gray'], rh: 0.6, fill: 0.45 });
  // 裾に中くらいの岩を散らして、砂との境目をならす
  for (let x = -W + 1; x < W - 1; x += 0.9) {
    const z = -D + 3.6 + rand() * 1.4;
    if (h(x, z) < 0.5) S.rockOn(S.pick(['rock50', 'rock50_base', 'rock30']), x + rand() * 0.5, z, 0.35);
  }
  const at = (lo, hi, fn, stepX = 1) => {
    for (let x = -W + 0.8; x < W - 0.8; x += stepX * (0.7 + rand() * 0.6)) {
      for (let t = 0; t < 6; t++) {
        const z = S.span(-D + 0.5, D - 1.3);
        const v = h(x, z);
        if (v >= lo && v < hi) {
          fn(x, z);
          break;
        }
      }
    }
  };
  // 斜面の上：テーブル状・枝状のサンゴ、ムチヤギ
  at(2.0, 9, (x, z) => S.grow(S.pick(['acropora', 'acropora', 'umieda', 'montipora']), x, z, S.span(0.7, 1.0)), 0.5);
  at(2.2, 9, (x, z) => S.grow('junceella', x, z, S.span(1.0, 1.5)), 1.6);
  // 中ほど：塊状のサンゴ・ウミキノコ・トサカ
  at(1.0, 2.4, (x, z) => S.grow(S.pick(['porites', 'brain', 'turbinaria', 'montipora', 'pocillopora', 'acropora']), x, z, S.span(0.5, 1.0)), 0.5);
  at(0.9, 2.8, (x, z) => S.grow(S.pick(['sarcophyton', 'tosaka', 'tosaka']), x, z, S.span(0.5, 1.0)), 0.55);
  // 裾：ソフトコーラル・ナガレハナサンゴ・被覆する群体
  at(0.25, 1.1, (x, z) => S.grow(S.pick(['tosaka', 'sarcophyton', 'pocillopora', 'brain']), x, z, S.span(0.3, 0.65)), 0.5);
  at(0.3, 2.0, (x, z) => S.cover(S.pick(['xenia', 'discosoma', 'gsp', 'tama', 'euphyllia', 'kikumeishi']), x, z, 40), 0.75);
  // 岩の壁：手前を向いた面にヤギとトサカを張り出させる
  for (let x = -W + 1; x < W - 1; x += 0.45 + rand() * 0.4) {
    S.growOnFace(S.pick(['akayagi', 'akayagi', 'tosaka']), x, S.I.floorY + S.span(0.6, 3.0), D - 0.3, 0, -1, S.span(0.45, 0.9));
  }
  // 離れ根の頂：イソギンチャク（クマノミの住みか）。斜面の裾：シャコガイ。砂地：クサビライシ
  for (const [x, z] of knolls) S.grow('heteractis', x + 0.1, z + 0.15, 0.55);
  for (const x of [-16, -7, 4.5, 13.5]) S.grow('shakogai', x, D - 3.2 + rand() * 0.4, S.span(0.45, 0.7));
  for (let k = 0; k < 9; k++) S.cover('fungia', S.span(-W + 1, W - 1), D - S.span(0.7, 1.6), 3, { spread: 1.6 });
  return rocks;
}

/**
 * トンネル水槽：通路の中から見る（外からは見ない）ので、左右とも通路側を砂地にあけ、外のガラス沿いに岩を積んでせり上げる。
 * 岩の列は外のガラスから数えて決め（左右で同じ形になる）、通路のガラスを突き抜けた岩は外へ寄せる（突き抜けると切り口が通路から見える）。
 * 通路側の面にヤギ、上にサンゴとイソギンチャク
 */
export function tunnelBanks(manager, tank, rand, phase = 0) {
  const S = scaper(manager, tank, rand);
  const { halfW: W, halfD: D } = S.I;
  const r0 = S.I.tunnel.r + 0.08;
  const h = (x, z) => {
    const a = Math.abs(x);
    if (a < r0 || a > W - 0.05 || Math.abs(z) > D - 0.1) return 0;
    const t = (a - r0) / (W - r0);
    // 右（+x）は低くする：左右とも高いと、上を回るトビエイの通り道が岩に当たって横すべりする（xPaths.js の left に出る）
    return (0.45 + 1.25 * t ** 1.1) * (0.72 + 0.28 * Math.sin(z * 1.5 + phase + (x > 0 ? 1.7 : 0))) * (x > 0 ? 0.62 : 1);
  };
  let rocks = 0;
  for (const sx of [-1, 1]) {
    const xs = [];
    for (let a = W - 0.25; a >= r0 + 0.45; a -= 0.36) xs.push(sx * a);
    const keep = sx < 0 ? [-W - 0.3, -r0 + 0.04, 'hi'] : [r0 - 0.04, W + 0.3, 'lo']; // 通路のガラスの手前で止める（外のガラス側は少しはみ出してよい）
    rocks += S.terrain(h, { xs, z0: -D + 0.3, z1: D - 0.3, step: 0.36, rocks: ['rock50', 'rock50', 'rock50_base', 'rock30'], rh: 0.35, fill: 0.26, after: (it) => S.fitX(it, ...keep) });
    const x = (t) => sx * (r0 + 0.12 + t * (W - r0 - 0.3));
    for (let z = -D + 0.4; z < D - 0.3; z += 0.42 + rand() * 0.3) {
      S.grow(S.pick(['acropora', 'pocillopora', 'umieda', 'montipora', 'brain', 'sarcophyton', 'tosaka']), x(S.span(0.35, 1)), z, S.span(0.2, 0.42));
      S.growOnFace(S.pick(['akayagi', 'tosaka', 'junceella']), sx * (r0 + 0.02), S.I.floorY + S.span(0.3, 1.2), z + 0.2, sx, 0, S.span(0.25, 0.4));
    }
    for (let z = -D + 0.7; z < D - 0.4; z += 1.1) S.cover(S.pick(['xenia', 'discosoma', 'gsp', 'euphyllia', 'tama']), x(S.span(0.1, 0.6)), z + rand() * 0.4, 22);
    S.grow('heteractis', x(0.3), S.span(-1.4, 1.4), 0.32);
  }
  return rocks;
}

/** アマゾン川：左右の奥へ上がる土手と、中央の谷。土手の上にバリスネリアの林、段々にアマゾンソード、流木の根が斜面をまたぐ */
export function amazonBank(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const { halfW: W, halfD: D } = S.I;
  const h = (x, z) => {
    if (Math.abs(x) > W - 0.1 || Math.abs(z) > D - 0.08) return 0;
    const back = 0.42 + 0.95 * Math.exp(-((x + 2.5) ** 2) / 2.6) + 0.75 * Math.exp(-((x - 2.4) ** 2) / 2.2) + 0.08 * Math.sin(x * 4);
    return back * (1 - Math.min(1, (z + D) / (1.75 + 0.3 * Math.sin(x * 1.1)))) ** 1.05;
  };
  const rocks = S.terrain(h, { x0: -W + 0.2, x1: W - 0.2, z0: -D + 0.2, z1: D - 0.5, step: 0.37, rocks: ['rock50_brown', 'rock50_brown', 'rock50_dark', 'rock30_brown'], rh: 0.35, fill: 0.26 });
  const zAt = (lo, hi, x) => {
    for (let t = 0; t < 8; t++) {
      const z = S.span(-D + 0.25, D - 0.4);
      const v = h(x, z);
      if (v >= lo && v < hi) return z;
    }
    return null;
  };
  // 流木：土手の肩に根張り・立ち枝、谷に倒木
  for (const [id, x, z, rotY] of [['bigwood_root', -2.7, -0.25, 0.4], ['bigwood_prong', -1.2, -0.55, 2.6], ['bigwood_twist', 2.6, -0.3, 1.0], ['bigwood_vfork', 3.3, -0.7, 4.2], ['bigwood_branch', 1.1, -0.6, 3.4], ['bigwood_log', 0.1, 0.35, 0.15], ['bigwood_spire', -3.5, -0.8, 0]]) S.setOn(id, x, z, { rotY });
  // 土手の上：背の高いバリスネリアの林（葉が水面へ届く）
  for (let x = -W + 0.3; x < W - 0.3; x += 0.33 + rand() * 0.2) {
    const z = zAt(0.55, 9, x);
    if (z != null) S.cover('vallisneria', x, z, 16, { size: S.span(1.0, 1.5), spread: 1.4 });
  }
  // 段々：アマゾンソード。裾と谷：背の低い水草の茂み
  for (let x = -W + 0.3; x < W - 0.3; x += 0.3 + rand() * 0.2) {
    const z = zAt(0.2, 0.7, x);
    if (z != null) S.cover('amazonSword', x, z, 3, { size: S.span(0.3, 0.55), spread: 1.1 });
  }
  for (let x = -W + 0.4; x < W - 0.4; x += 0.5 + rand() * 0.3) S.cover('plants', x, D - S.span(0.35, 1.0), 40, { size: S.span(0.12, 0.22), spread: 1.3 });
  for (let k = 0; k < 10; k++) S.rockOn(S.pick(['rock30_brown', 'rock10_brown', 'rock30_dark']), S.span(-W + 0.3, W - 0.3), D - S.span(0.3, 1.0), 0.4);
  return rocks;
}

/** 渓流：上流（左）ほど高い岩の段と、奥の岸の岩壁（水面の上へ出る）。流れの中に大きな石を点々と置き、その下流に魚が付く */
export function streamRapids(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const { halfW: W, halfD: D } = S.I;
  const boulders = [[-2.3, 0.1, 0.42, 0.3], [-1.0, -0.15, 0.36, 0.26], [0.3, 0.2, 0.4, 0.3], [1.5, -0.1, 0.33, 0.25], [2.5, 0.15, 0.3, 0.24]];
  const h = (x, z) => {
    if (Math.abs(x) > W - 0.05 || Math.abs(z) > D - 0.05) return 0;
    const bank = (0.78 - 0.1 * (x / W) + 0.12 * Math.sin(x * 2.3)) * (1 - Math.min(1, (z + D) / (0.68 + 0.14 * Math.sin(x * 1.7)))) ** 0.9;
    let v = bank;
    for (const b of boulders) v = Math.max(v, gauss(x, z, b));
    return v;
  };
  const rocks = S.terrain(h, { x0: -W + 0.15, x1: W - 0.15, z0: -D + 0.15, z1: D - 0.2, step: 0.24, rocks: ['rock30_seiryu', 'rock30_seiryu', 'rock30_gray', 'rock50_seiryu'], rh: 0.22, fill: 0.17 });
  // 川底：玉石を一面に。石の下流側（流れは左から右）に水草
  for (let x = -W + 0.3; x < W - 0.2; x += 0.42) S.cover('cobble', x + rand() * 0.2, S.span(-0.1, D - 0.2), 34, { spread: 1.15 });
  for (let k = 0; k < 16; k++) S.rockOn(S.pick(['rock10_seiryu', 'rock10_gray', 'rock30_seiryu']), S.span(-W + 0.2, W - 0.2), S.span(-0.2, D - 0.15), 0.4);
  for (const [bx, bz] of boulders) S.cover('vallisneria', bx - 0.32, bz + 0.05, 10, { size: 0.3, spread: 1.5 });
  // 岸の岩の上（水面より上）に草の茂み
  for (let x = -W + 0.3; x < W - 0.2; x += 0.45 + rand() * 0.3) S.cover('plants', x, -D + S.span(0.15, 0.4), 14, { size: S.span(0.15, 0.3), spread: 1.6 });
  return rocks;
}

/** 円形水槽：海藻の森（タツノオトシゴが尾を巻き付ける） */
export function weedGrove(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const R = S.I.radius;
  const h = (x, z) => (Math.hypot(x, z) > R - 0.12 ? 0 : 0.95 * Math.exp(-((x + 0.2) ** 2 + (z + 0.45) ** 2) / 0.5));
  const rocks = S.terrain(h, { x0: -R, x1: R, z0: -R, z1: R, step: 0.34, rocks: ['rock50', 'rock50_dark', 'rock30'], rh: 0.35, fill: 0.26 });
  const inside = (x, z) => Math.hypot(x, z) < R - 0.1;
  for (const [x, z, s] of [[-0.25, -0.5, 1.9], [0.2, -0.75, 1.6], [-0.6, -0.2, 1.3], [0.35, -0.3, 1.2]]) S.cover('hondawara', x, z, 4, { size: s, spread: 1.2, inside });
  for (const [x, z] of [[0.7, 0.1], [-0.8, 0.4], [0.1, 0.1]]) S.cover('kajime', x, z, 3, { size: S.span(0.5, 0.8), inside });
  S.cover('amamo', 0.35, 0.65, 90, { size: 0.55, spread: 1.6, inside });
  S.cover('amamo', -0.5, 0.75, 60, { size: 0.45, spread: 1.6, inside });
  for (let k = 0; k < 6; k++) S.cover(S.pick(['tengusa', 'umiuchiwa', 'miru', 'aosa']), S.span(-0.7, 0.7), S.span(-0.6, 0.5), 8, { inside });
  for (const [x, z] of [[-0.3, 0.3], [0.6, -0.5]]) S.cover('plants', x, z, 18, { size: 0.4, spread: 1.5, inside });
  S.setOn('driftwood', 0.1, 0.25, { rotY: 0.6 });
  return rocks;
}

/** 円形水槽：白い砂地（チンアナゴの群れ）。奥に低い岩の弧とソフトコーラル */
export function eelGarden(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const R = S.I.radius;
  const h = (x, z) => (Math.hypot(x, z) > R - 0.1 ? 0 : 0.55 * Math.exp(-((Math.hypot(x, z + 0.25) - 0.9) ** 2) / 0.03) * Math.max(0, -z + 0.15));
  const rocks = S.terrain(h, { x0: -R, x1: R, z0: -R, z1: 0.2, step: 0.3, rocks: ['rock30_base', 'rock50_base', 'rock30'], rh: 0.22, fill: 0.17 });
  for (let a = 0.25; a < 2.9; a += 0.36) S.grow(S.pick(['tosaka', 'sarcophyton', 'junceella', 'akayagi']), 0.88 * Math.cos(a + Math.PI), -0.25 - 0.8 * Math.sin(a), S.span(0.25, 0.5));
  for (let k = 0; k < 5; k++) S.cover('fungia', S.span(-0.6, 0.6), S.span(0.1, 0.8), 2, { spread: 1.5 });
  return rocks;
}

/** 円形水槽：岩の塔。面にトサカとヤギ、棚にイソギンチャク（クマノミの住みか） */
export function softPinnacle(manager, tank, rand) {
  const S = scaper(manager, tank, rand);
  const R = S.I.radius;
  const h = (x, z) => {
    const d = Math.hypot(x + 0.05, z + 0.15);
    return Math.hypot(x, z) > R - 0.15 ? 0 : Math.max(2.3 * Math.exp(-(d * d) / 0.16), 0.75 * Math.exp(-(d * d) / 0.7));
  };
  const rocks = S.terrain(h, { x0: -R, x1: R, z0: -R, z1: R, step: 0.3, rocks: ['rock50', 'rock50', 'rock50_dark', 'rock30'], rh: 0.35, fill: 0.24 });
  for (let k = 0; k < 16; k++) {
    const a = rand() * 6.283;
    S.growOnFace(S.pick(['tosaka', 'tosaka', 'akayagi', 'junceella']), 1.05 * Math.cos(a), S.I.floorY + S.span(0.5, 2.1), 1.05 * Math.sin(a), -Math.cos(a), -Math.sin(a), S.span(0.25, 0.5));
  }
  for (let k = 0; k < 7; k++) S.cover(S.pick(['xenia', 'discosoma', 'gsp', 'tubastraea']), S.span(-0.5, 0.5), S.span(-0.6, 0.4), 20);
  S.cover('entacmaea', 0.3, 0.3, 9);
  S.grow('heteractis', -0.45, 0.25, 0.35);
  return rocks;
}
