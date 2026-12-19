import { osc, hiss, filter, wander } from './synthKit.js';

/**
 * ペンギンの声の合成（#388）。なかまごとに鳴き方の組み立てが違うので、1回分の音節を先に並べてから（…Call）、まとめて鳴らす（sing）。
 * 声：倍音の多い発振器（のど）＋息の雑音 → 口の開き（lowpass）→ 共鳴4つ（formant）。高さと大きさは雑音で細かく揺らす。
 * 音節の長さ・高さ・共鳴の元にした数値：
 *   フンボルトペンギン属 … Favaro ほか 2014（10.1371/journal.pone.0103460）・2015（10.1038/srep17255）の表
 *   キングペンギンの2つの高さ … Kriesell ほか 2020（10.1186/s12983-020-0351-8）の表2
 * ほかは組み立て（音節の並び）だけが資料にあり、細かい数値はこちらで決めた。
 */
// 大きさの山をなだらかに抑える（割れた音にしない）
const SOFT = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 3));
const pick = (r, a, b) => a + (b - a) * r();
const int = (r, a, b) => Math.floor(pick(r, a, b + 1));

/** 共鳴 [周波数, 幅, 大きさ]。SONG：首を伸ばして鳴くとき、CONTACT：口を閉じ気味に呼ぶとき */
const SONG = [[830, 240, 0.75], [1385, 260, 2.1], [2030, 340, 1.3], [2940, 460, 0.8]];
const CONTACT = [[490, 170, 0.6], [930, 210, 1.3], [1390, 280, 0.8], [2040, 380, 0.4]];
const KING = [[520, 260, 0.55], [1050, 320, 1.3], [1750, 420, 0.95], [2500, 560, 0.5]];
const HARSH = [[760, 320, 0.4], [1430, 380, 1.9], [2400, 560, 1.2], [3600, 900, 0.7]];

const LEVEL = 0.46; // 声の大きさの上限（ほかの生き物の声とそろえる）

/**
 * 音節の列を鳴らす。
 * @param {{ t: number, dur: number, f: number[][], a: number, breath?: number, open?: number }[]} list
 *   t 始まり（秒）、f 高さ [[長さの割合, Hz], …]、a 大きさ、breath 息の量、open 口の開き（Hz。大きいほど明るい）
 * @param {{ body: number[][], size?: number, jitter?: number, rough?: [number, number], two?: number, gain?: number }} o
 *   size 体の大きさ（共鳴の倍率。小さい種ほど高い）、jitter 高さの揺れ（割合）、rough 大きさの揺れ [回/秒, 深さ]、two 2つ目の声との差（Hz）
 * @returns {number} 鳴き終わりの時刻
 */
function sing(ctx, out, t0, list, { body, size = 1, jitter = 0.012, rough = [11, 0.3], two = 0, gain = 1 }) {
  const last = list[list.length - 1];
  const end = t0 + last.t + last.dur + 0.25;
  const throat = ctx.createGain();
  const mouth = filter(ctx, throat, 'lowpass', 1500, 0.5);
  const level = ctx.createGain();
  level.gain.value = LEVEL * gain;
  level.connect(out);
  const soft = ctx.createWaveShaper();
  soft.curve = SOFT;
  soft.connect(level);
  const master = ctx.createGain();
  master.gain.value = 0.4;
  master.connect(soft);
  for (const [f, w, a] of body) {
    const g = ctx.createGain();
    g.gain.value = a;
    g.connect(master);
    throat.connect(filter(ctx, g, 'bandpass', f * size, f / w));
  }
  wander(ctx, throat.gain, t0, end, rough[0], rough[1]);
  // 高さの揺れと息の雑音は、1回分を1つずつ作って全部の音節で使う（鳴き始めの計算を軽くする）
  const shake = ctx.createGain();
  wander(ctx, shake, t0, end, 45, jitter * 1731); // 1731 セント ≒ 割合 1
  const air = ctx.createGain();
  hiss(ctx, air, t0, end);
  for (const s of list) {
    const t = t0 + s.t;
    const att = Math.min(0.06, s.dur * 0.22);
    const rel = Math.min(0.14, s.dur * 0.35);
    const shape = (dest, peak) => {
      const g = ctx.createGain();
      g.gain.value = 0; // 始まる前に、共有の息の雑音を漏らさない
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + att);
      g.gain.linearRampToValueAtTime(peak * 0.82, t + s.dur - rel);
      g.gain.linearRampToValueAtTime(0, t + s.dur);
      g.connect(dest);
      return g;
    };
    const voice = shape(mouth, s.a * (two ? 0.55 : 1));
    for (const d of two ? [0, two] : [0]) {
      const o = osc(ctx, voice, t, t + s.dur + 0.02, 'sawtooth', s.f.map(([k, f]) => [k * s.dur, f + d]));
      shake.connect(o.detune);
    }
    if (s.breath) air.connect(shape(throat, s.a * s.breath));
    // 鳴き始めに口が開き、終わりに閉じる
    const m = mouth.frequency;
    m.setTargetAtTime((s.open ?? 4200) * size, t, att * 0.8);
    m.setTargetAtTime(1300 * size, t + s.dur - rel, rel * 0.6);
  }
  return end - 0.2;
}

/** 音節を順に置いていく小道具。put(長さ, 高さ, 大きさ, あとの間, ほか) */
function line() {
  const list = [];
  let t = 0;
  return { list, put: (dur, f, a, gap, o) => (list.push({ t, dur, f, a, ...o }), (t += dur + gap)) };
}

/** 呼び声：短い「アー」を1回（ときどき2回） */
function contact(ctx, out, t, p, r, o = {}) {
  const { list, put } = line();
  const f = pick(r, 262, 298) * p;
  const n = r() < 0.25 ? 2 : 1;
  for (let i = 0; i < n; i++) put(pick(r, 0.45, 0.68), [[0, f * 0.95], [0.35, f * 1.07], [1, f * 0.86]], 0.8, pick(r, 0.25, 0.4), { breath: 0.1, open: 2600 });
  return sing(ctx, out, t, list, { body: CONTACT, size: p, rough: [8, 0.3], ...o });
}

/** フンボルトペンギン属：ふだんは呼び声、ときどきロバのような長い歌 */
export function bray(ctx, out, t, p, r) {
  if (r() < 0.6) return contact(ctx, out, t, p, r);
  const { list, put } = line();
  const f = pick(r, 255, 285) * p;
  const gasp = (dur, a, gap) => put(dur, [[0, f * 1.25], [0.5, f * 1.5], [1, f * 1.35]], a, gap, { breath: 0.7, open: 3200 });
  // 短い声の連打：だんだん大きく、間は詰まり、声は少し長くなる
  const n = int(r, 5, 8);
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    put(pick(r, 0.14, 0.18) * (1 + 0.2 * k), [[0, f * 0.9], [0.5, f * (0.98 + 0.06 * k)], [1, f * 0.88]], 0.3 + 0.4 * k, pick(r, 0.24, 0.3) * (1 - 0.45 * k), { breath: 0.22, open: 2400 + 1400 * k });
  }
  // 長い一声 → 息を吸う声。もう一度続けることもある
  for (let i = r() < 0.4 ? 2 : 1; i > 0; i--) {
    const dur = pick(r, 0.9, 1.4);
    put(dur, [[0, f * 0.97], [0.15, f * 1.08], [0.6, f * 1.05], [1, f * 0.88]], 1, 0.07, { breath: 0.12, open: 4800 });
    gasp(pick(r, 0.3, 0.44), 0.42, pick(r, 0.1, 0.18));
  }
  return sing(ctx, out, t, list, { body: SONG, size: p });
}

/** コガタペンギン：吐く声（低いうなり）と吸う声（高くかすれる）を交互に */
export function little(ctx, out, t, p, r) {
  const { list, put } = line();
  const f = pick(r, 165, 195) * p;
  for (let i = int(r, 2, 5); i > 0; i--) {
    put(pick(r, 0.45, 0.7), [[0, f * 0.9], [0.4, f * 1.15], [1, f * 0.92]], 0.9, 0.05, { breath: 0.3, open: 3000 });
    put(pick(r, 0.2, 0.3), [[0, f * 1.7], [1, f * 2.1]], 0.4, pick(r, 0.07, 0.12), { breath: 0.9, open: 3400 });
  }
  return sing(ctx, out, t, list, { body: CONTACT, size: 1.25 * p, jitter: 0.03, rough: [28, 0.38] });
}

/** アデリーペンギン：打つような出だし → 短い声のくり返し → しわがれた長い声 */
export function adelie(ctx, out, t, p, r) {
  const { list, put } = line();
  const f = pick(r, 225, 260) * p;
  if (r() < 0.5) {
    for (let i = int(r, 4, 7); i > 0; i--) put(0.05, [[0, f * 0.8], [1, f * 0.7]], 0.35, pick(r, 0.08, 0.11), { breath: 0.6, open: 2200 });
    for (let i = int(r, 3, 5); i > 0; i--) put(pick(r, 0.12, 0.17), [[0, f], [0.5, f * 1.15], [1, f * 0.95]], 0.65, pick(r, 0.06, 0.1), { breath: 0.35 });
  }
  put(pick(r, 0.7, 1.1), [[0, f], [0.2, f * 1.25], [0.7, f * 1.1], [1, f * 0.8]], 1, 0.1, { breath: 0.3, open: 5200 });
  return sing(ctx, out, t, list, { body: HARSH, size: p, jitter: 0.03, rough: [32, 0.4] });
}

/** イワトビペンギン：長い一声のあとに、短い声を細かく続ける（高めで荒い） */
export function rockhopper(ctx, out, t, p, r) {
  const { list, put } = line();
  const f = pick(r, 300, 350) * p;
  put(pick(r, 0.45, 0.65), [[0, f * 0.9], [0.3, f * 1.2], [1, f]], 1, 0.05, { breath: 0.3, open: 6500 });
  const n = int(r, 6, 10);
  for (let i = 0; i < n; i++) {
    const g = f * (1.1 - 0.2 * (i / n));
    put(pick(r, 0.08, 0.12), [[0, g * 0.92], [0.4, g * 1.1], [1, g * 0.9]], 0.85 - 0.4 * (i / n), pick(r, 0.035, 0.06), { breath: 0.3, open: 5500 });
  }
  return sing(ctx, out, t, list, { body: HARSH, size: 1.12 * p, jitter: 0.025, rough: [30, 0.36] });
}

/** 2つの高さを同時に出す声（差がうなりに聞こえる）。音節ごとに上がって下がる */
function twoVoice(ctx, out, t, r, { n, f, diff, dur, gap, size }) {
  const { list, put } = line();
  for (let i = 0; i < n; i++) {
    const g = f * (i ? 1 : 1.04) * pick(r, 0.98, 1.02);
    put(pick(r, ...dur) * (i ? 1 : 1.35), [[0, g * 0.86], [0.3, g * 1.1], [0.7, g * 1.03], [1, g * 0.84]], 0.85 + 0.15 * r(), pick(r, ...gap), { breath: 0.06, open: 3800 });
  }
  return sing(ctx, out, t, list, { body: KING, size, two: diff, jitter: 0.006, rough: [9, 0.2] });
}

/** キングペンギン：ラッパのような音節を5〜9回 */
export const king = (ctx, out, t, p, r) =>
  twoVoice(ctx, out, t, r, { n: int(r, 5, 9), f: pick(r, 405, 445) * p, diff: pick(r, 36, 50), dur: [0.4, 0.5], gap: [0.06, 0.12], size: p });

/** エンペラーペンギン：低めで、短く刻む */
export const emperor = (ctx, out, t, p, r) =>
  twoVoice(ctx, out, t, r, { n: int(r, 7, 13), f: pick(r, 300, 335) * p, diff: pick(r, 24, 36), dur: [0.13, 0.24], gap: [0.05, 0.09], size: 0.85 * p });
