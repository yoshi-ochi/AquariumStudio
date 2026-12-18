import { env, osc, hiss, filter, vibrato } from './synthKit.js';

/**
 * 生き物の鳴き声の合成（#353）。録音は使わず、発振器と雑音で毎回少しずつ違う声を作る。
 * どの声も (ctx, out, t, p, r)：t は鳴き始めの時刻、p は声の高さの倍率、r は 0〜1 の乱数。鳴き終わりの時刻を返す。
 */
const pick = (r, a, b) => a + (b - a) * r();
const int = (r, a, b) => Math.floor(pick(r, a, b + 1));

/** ペンギン：短い「ガッ、ガッ」を何度か続け、最後を長く伸ばす（ロバのような声） */
function penguin(ctx, out, t, p, r) {
  const n = int(r, 3, 6);
  const bp = filter(ctx, out, 'bandpass', 950 * p, 1.6);
  for (let i = 0; i < n; i++) {
    const last = i === n - 1;
    const dur = last ? pick(r, 0.45, 0.75) : pick(r, 0.13, 0.24);
    const f = (last ? 360 : pick(r, 280, 340)) * p;
    const g = env(ctx, bp, t, 0.02, dur, 0.06, 0.5);
    const o = osc(ctx, g, t, t + dur + 0.1, 'sawtooth', [[0, f], [dur, f * (last ? 0.88 : 0.8)]]);
    if (last) vibrato(ctx, o.frequency, t, t + dur + 0.1, 7, 9 * p);
    t += dur + pick(r, 0.05, 0.11);
    // 息を吸う音（かすれた高い音）
    if (!last && i % 2) hiss(ctx, env(ctx, filter(ctx, out, 'bandpass', 2600, 2), t - 0.05, 0.02, 0.05, 0.03, 0.05), t - 0.05, t + 0.06);
  }
  return t;
}

/** 海鳥：上がって下がる「キュウ」を2〜4回 */
function gull(ctx, out, t, p, r) {
  const n = int(r, 2, 4);
  const bp = filter(ctx, out, 'bandpass', 1500 * p, 1);
  for (let i = 0; i < n; i++) {
    const dur = pick(r, 0.18, 0.28);
    const f = pick(r, 650, 780) * p;
    const g = env(ctx, bp, t, 0.02, dur, 0.05, 0.22);
    osc(ctx, g, t, t + dur + 0.08, 'triangle', [[0, f], [dur * 0.35, f * 1.8], [dur, f * 0.9]]);
    osc(ctx, env(ctx, bp, t, 0.02, dur, 0.05, 0.08), t, t + dur + 0.08, 'sawtooth', [[0, f], [dur * 0.35, f * 1.8], [dur, f * 0.9]]);
    t += dur + pick(r, 0.08, 0.16);
  }
  return t;
}

/** フラミンゴ：鼻にかかった「ガー」を2〜4回 */
function honk(ctx, out, t, p, r) {
  const n = int(r, 2, 4);
  const bp = filter(ctx, out, 'bandpass', 1150 * p, 3);
  for (let i = 0; i < n; i++) {
    const dur = pick(r, 0.14, 0.22);
    const f = pick(r, 320, 360) * p;
    osc(ctx, env(ctx, bp, t, 0.015, dur, 0.04, 0.4), t, t + dur + 0.06, 'square', [[0, f], [dur, f * 0.92]]);
    t += dur + pick(r, 0.07, 0.13);
  }
  return t;
}

/** ハシビロコウ：くちばしを打ち鳴らす「カタカタ」 */
function clatter(ctx, out, t, p, r) {
  const n = int(r, 12, 24);
  let rate = pick(r, 9, 12);
  const bp = filter(ctx, out, 'bandpass', 1700 * p, 2);
  for (let i = 0; i < n; i++) {
    hiss(ctx, env(ctx, bp, t, 0.002, 0.008, 0.02, 0.7), t, t + 0.04);
    t += 1 / rate;
    rate *= 1.015;
  }
  return t;
}

/** クリック音の列（イルカ・ネズミイルカ）。速くなっていく */
function clickTrain(ctx, out, t, p, r, n) {
  const hp = filter(ctx, out, 'highpass', 2800 * p, 0.7);
  let gap = pick(r, 0.05, 0.08);
  for (let i = 0; i < n; i++) {
    hiss(ctx, env(ctx, hp, t, 0.001, 0.002, 0.006, 0.2), t, t + 0.015);
    t += gap;
    gap = Math.max(0.012, gap * 0.9);
  }
  return t;
}

/** イルカ：うねる口笛を1〜2本。ときどきクリック音 */
function dolphin(ctx, out, t, p, r) {
  const n = int(r, 1, 2);
  for (let i = 0; i < n; i++) {
    const dur = pick(r, 0.45, 1.0);
    const f = pick(r, 3800, 5200) * p;
    const g = env(ctx, out, t, 0.03, dur, 0.08, 0.06);
    const o = osc(ctx, g, t, t + dur + 0.1, 'sine', [[0, f], [dur * 0.4, f * pick(r, 1.3, 1.7)], [dur, f * pick(r, 0.75, 0.95)]]);
    vibrato(ctx, o.frequency, t, t + dur + 0.1, pick(r, 3, 6), f * 0.06);
    t += dur + pick(r, 0.1, 0.3);
  }
  return r() < 0.4 ? clickTrain(ctx, out, t, p, r, int(r, 12, 28)) : t;
}

/** ネズミイルカの仲間：クリック音だけ */
const clicks = (ctx, out, t, p, r) => clickTrain(ctx, out, t, p, r, int(r, 15, 35));

/** シャチ：上がって下がる、ざらついた声 */
function orca(ctx, out, t, p, r) {
  const dur = pick(r, 0.6, 1.1);
  const f = pick(r, 850, 1000) * p;
  const g = env(ctx, filter(ctx, out, 'bandpass', 1400 * p, 1.5), t, 0.04, dur, 0.1, 0.35);
  osc(ctx, g, t, t + dur + 0.15, 'sawtooth', [[0, f], [dur * 0.3, f * 1.6], [dur, f * 0.85]]);
  return t + dur + 0.15;
}

/** シロイルカ：さえずるような短い声をたくさん（海のカナリア） */
function beluga(ctx, out, t, p, r) {
  const n = int(r, 5, 12);
  for (let i = 0; i < n; i++) {
    const dur = pick(r, 0.05, 0.12);
    const f = pick(r, 1500, 3500) * p;
    const up = r() < 0.5;
    osc(ctx, env(ctx, out, t, 0.008, dur, 0.03, 0.1), t, t + dur + 0.05, 'sine', [[0, f], [dur, f * (up ? 1.35 : 0.75)]]);
    t += dur + pick(r, 0.04, 0.13);
  }
  return t;
}

/** アシカ・オットセイ・トド：短く強い「オウッ」を3〜6回 */
function bark(ctx, out, t, p, r) {
  const n = int(r, 3, 6);
  const bp = filter(ctx, out, 'bandpass', 850 * p, 1.2);
  for (let i = 0; i < n; i++) {
    const dur = pick(r, 0.1, 0.16);
    const f = pick(r, 230, 270) * p;
    osc(ctx, env(ctx, bp, t, 0.008, dur, 0.05, 0.5), t, t + dur + 0.08, 'sawtooth', [[0, f], [dur, f * 0.75]]);
    hiss(ctx, env(ctx, bp, t, 0.005, dur * 0.6, 0.04, 0.2), t, t + dur);
    t += dur + pick(r, 0.16, 0.28);
  }
  return t;
}

/** アザラシ：低くうなる長い声 */
function moan(ctx, out, t, p, r) {
  const dur = pick(r, 0.9, 1.6);
  const f = pick(r, 110, 140) * p;
  const g = env(ctx, filter(ctx, out, 'lowpass', 750 * p, 0.8), t, 0.15, dur, 0.3, 0.45);
  const o = osc(ctx, g, t, t + dur + 0.35, 'sawtooth', [[0, f], [dur * 0.4, f * 1.3], [dur, f * 0.85]]);
  vibrato(ctx, o.frequency, t, t + dur + 0.35, 5, f * 0.04);
  return t + dur + 0.35;
}

/** ゾウアザラシ：太鼓のような低い響きの連続 */
function rumble(ctx, out, t, p, r) {
  const n = int(r, 6, 10);
  const lp = filter(ctx, out, 'lowpass', 420 * p, 1);
  for (let i = 0; i < n; i++) {
    const f = pick(r, 65, 75) * p;
    osc(ctx, env(ctx, lp, t, 0.01, 0.1, 0.08, 0.7), t, t + 0.25, 'sawtooth', [[0, f], [0.15, f * 0.85]]);
    t += pick(r, 0.18, 0.22);
  }
  return t;
}

/** マナティー・ジュゴン：高い「キュッ」を1〜3回 */
function chirp(ctx, out, t, p, r) {
  const n = int(r, 1, 3);
  for (let i = 0; i < n; i++) {
    const dur = pick(r, 0.14, 0.24);
    const f = pick(r, 2800, 3300) * p;
    const pts = [[0, f], [dur * 0.4, f * 1.25], [dur, f * 1.05]];
    osc(ctx, env(ctx, out, t, 0.015, dur, 0.04, 0.08), t, t + dur + 0.06, 'sine', pts);
    osc(ctx, env(ctx, out, t, 0.015, dur, 0.04, 0.025), t, t + dur + 0.06, 'sine', pts.map(([s, x]) => [s, x * 2]));
    t += dur + pick(r, 0.1, 0.25);
  }
  return t;
}

/** ラッコ：甲高い「キーッ」 */
function squeal(ctx, out, t, p, r) {
  const n = int(r, 1, 2);
  for (let i = 0; i < n; i++) {
    const dur = pick(r, 0.28, 0.42);
    const f = pick(r, 2000, 2400) * p;
    const o = osc(ctx, env(ctx, out, t, 0.03, dur, 0.06, 0.09), t, t + dur + 0.08, 'triangle', [[0, f * 0.9], [dur * 0.3, f * 1.1], [dur, f * 0.8]]);
    vibrato(ctx, o.frequency, t, t + dur + 0.08, 8, 140 * p);
    t += dur + pick(r, 0.15, 0.3);
  }
  return t;
}

/** ツノガエル：低い「グワッ」（速い脈の連続） */
function croak(ctx, out, t, p, r) {
  const n = int(r, 7, 11);
  const bp = filter(ctx, out, 'bandpass', 600 * p, 1.5);
  for (let i = 0; i < n; i++) {
    osc(ctx, env(ctx, bp, t, 0.004, 0.02, 0.02, 0.45), t, t + 0.05, 'sawtooth', [[0, 180 * p], [0.03, 160 * p]]);
    t += 1 / 18;
  }
  return t + 0.05;
}

/** ヤドクガエル：高く細かい「ジーッ」 */
function trill(ctx, out, t, p, r) {
  const n = int(r, 20, 38);
  for (let i = 0; i < n; i++) {
    osc(ctx, env(ctx, out, t, 0.003, 0.012, 0.01, 0.06), t, t + 0.03, 'sine', [[0, 4200 * p], [0.02, 4000 * p]]);
    t += 1 / 25;
  }
  return t;
}

/** ツメガエル：水の中の小さな「コッコッ」 */
function tick(ctx, out, t, p, r) {
  const n = int(r, 4, 9);
  const bp = filter(ctx, out, 'bandpass', 900 * p, 4);
  for (let i = 0; i < n; i++) {
    hiss(ctx, env(ctx, bp, t, 0.002, 0.01, 0.02, 0.8), t, t + 0.04);
    t += pick(r, 0.07, 0.11);
  }
  return t;
}

export const VOICE_FNS = { penguin, gull, honk, clatter, dolphin, clicks, orca, beluga, bark, moan, rumble, chirp, squeal, croak, trill, tick };
