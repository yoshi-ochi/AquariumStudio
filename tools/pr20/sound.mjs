/**
 * PR 動画の場の音（水の響き・泡・波・深海の低音）と、出来事の音（着水・貝を打つ）を合成する（開発用）。録音や素材は使わない。
 * 合成のしかたは tools/reel/xWater.mjs と同じ（泡は van den Doel 2005 の式）
 */
import fs from 'node:fs';

export const SR = 48000;
export const DUR = 45;
const N = SR * DUR;
const DB = (d) => 10 ** (d / 20);

function rng(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lp = (hz) => 1 - Math.exp((-2 * Math.PI * hz) / SR);
const pair = () => [new Float32Array(N), new Float32Array(N)];

/** 低域通過（2段）と高域通過を通した雑音を、env(t) の強さで足し、実効値を db にそろえる */
function noise(out, rand, { lo = 0, hi, db, env = () => 1, wide = 0.6 }) {
  const b = pair();
  const s = new Float64Array(9);
  const a = lp(hi);
  const h = lp(lo || 1);
  for (let n = 0; n < N; n++) {
    const e = env(n / SR);
    const c = rand() * 2 - 1;
    for (let k = 0; k < 2; k++) {
      const w = c * (1 - wide) + (rand() * 2 - 1) * wide;
      const o = k * 4;
      s[o] += (w - s[o]) * a;
      s[o + 1] += (s[o] - s[o + 1]) * a;
      s[o + 2] += (s[o + 1] - s[o + 2]) * h;
      b[k][n] = (s[o + 1] - (lo ? s[o + 2] : 0)) * e;
    }
  }
  let r = 0;
  for (let n = 0; n < N; n++) r += b[0][n] ** 2 + b[1][n] ** 2;
  const g = DB(db) / (Math.sqrt(r / (2 * N)) || 1);
  for (let k = 0; k < 2; k++) for (let n = 0; n < N; n++) out[k][n] += b[k][n] * g;
}

/** 泡1つ（半径 r[mm]） */
function bubble(out, t0, r, gain, pan, rise) {
  const f0 = 3000 / r;
  const d = 0.043 * f0 + 0.0014 * f0 ** 1.5;
  const n0 = Math.floor(t0 * SR);
  const len = Math.min(N - n0, Math.ceil((6.9 / d) * SR));
  const g = [Math.cos(((pan + 1) * Math.PI) / 4) * gain, Math.sin(((pan + 1) * Math.PI) / 4) * gain];
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const v = Math.sin(2 * Math.PI * f0 * (t + 0.5 * rise * d * t * t)) * Math.exp(-d * t) * Math.min(1, i / 24);
    out[0][n0 + i] += v * g[0];
    out[1][n0 + i] += v * g[1];
  }
}
function bubbles(out, rand, { rate, r: [a, b], db }) {
  for (let t = 0.3; ; ) {
    t += -Math.log(1 - rand()) / rate;
    if (t > DUR - 0.8) break;
    const r = a + (b - a) * rand() ** 1.8;
    const pan = rand() * 1.4 - 0.7;
    const burst = rand() < 0.25 ? 3 + Math.floor(rand() * 5) : 1;
    for (let k = 0; k < burst; k++) bubble(out, t + k * (0.04 + rand() * 0.06), r * (0.85 + rand() * 0.3), DB(db) * (0.3 + 0.7 * rand()) * (r / b), pan, 0.08 + rand() * 0.2);
  }
}
const sway = (rand, k = 0.25) => {
  const [a, b] = [rand() * 6.28, rand() * 6.28];
  return (t) => 1 + k * Math.sin(t * 0.83 + a) + k * 0.6 * Math.sin(t * 0.31 + b);
};

/** 場の音。sea：海の中、water：水槽の前、hum：夜の館内、deep：深海・クラゲ、wave：水面の波、wind：森や草原の風 */
const AMB = {
  wind(o, r) { noise(o, r, { lo: 120, hi: 700, db: -36, env: sway(r, 0.45), wide: 0.8 }); noise(o, r, { lo: 900, hi: 3200, db: -44, env: sway(r, 0.5), wide: 0.9 }); },
  sea(o, r) { noise(o, r, { hi: 260, db: -27, env: sway(r) }); noise(o, r, { lo: 300, hi: 800, db: -39, env: sway(r) }); bubbles(o, r, { rate: 2.4, r: [2, 7], db: -20 }); },
  water(o, r) { noise(o, r, { hi: 240, db: -29, env: sway(r, 0.15) }); noise(o, r, { lo: 300, hi: 900, db: -40, env: sway(r) }); bubbles(o, r, { rate: 4, r: [1.4, 4.5], db: -21 }); },
  hum(o, r) { noise(o, r, { hi: 170, db: -28, env: sway(r, 0.1) }); noise(o, r, { lo: 300, hi: 700, db: -43 }); bubbles(o, r, { rate: 1.2, r: [1.6, 5], db: -24 }); },
  deep(o, r) { noise(o, r, { hi: 110, db: -25, env: sway(r, 0.35) }); noise(o, r, { lo: 200, hi: 420, db: -38, env: sway(r, 0.4) }); bubbles(o, r, { rate: 0.5, r: [4, 9], db: -24 }); },
  wave(o, r) {
    const [a, b] = [r() * 6, r() * 6];
    const swell = (t) => (0.35 + 0.65 * Math.max(0, Math.sin((t * 6.283) / 6.7 + a)) ** 1.6) * (0.8 + 0.2 * Math.sin(t * 0.37 + b));
    noise(o, r, { lo: 250, hi: 1900, db: -33, env: swell, wide: 0.75 });
    noise(o, r, { hi: 300, db: -31, env: swell });
    bubbles(o, r, { rate: 1.5, r: [1.2, 3.5], db: -27 });
  },
};

/** 着水：厚い雑音の山と、遅れてくる細かい泡。大きいほど低く長い */
function splash(out, rand, { t, g, pan }) {
  const n0 = Math.floor(t * SR);
  const long = 0.5 + 1.1 * g;
  const s = [0, 0, 0, 0];
  const a = lp(1500 + 1500 * (1 - g));
  const b = lp(180);
  const pg = [Math.cos(((pan + 1) * Math.PI) / 4), Math.sin(((pan + 1) * Math.PI) / 4)];
  const amp = DB(-10) * (0.25 + 0.75 * g);
  for (let i = 0; i < long * 3 * SR && n0 + i < N; i++) {
    const x = i / SR;
    const e = Math.min(1, x / 0.03) * Math.exp(-x / (long * 0.45)) * (1 + 0.35 * Math.sin(x * 23) * Math.exp(-x * 3));
    const w = rand() * 2 - 1;
    s[0] += (w - s[0]) * a;
    s[1] += (s[0] - s[1]) * a;
    s[2] += (w - s[2]) * b;
    s[3] += (s[2] - s[3]) * b;
    const v = (s[1] * 2.2 + s[3] * 7 * g) * e * amp;
    out[0][n0 + i] += v * pg[0];
    out[1][n0 + i] += v * pg[1];
  }
  for (let k = 0; k < 14 * g; k++) bubble(out, Math.min(DUR - 0.5, t + 0.15 + rand() * long), 1.5 + rand() * 5, DB(-22) * g, pan + rand() * 0.4 - 0.2, 0.15);
}

/** 貝を石に打つ「カン」：短い硬い響き（貝殻と石の高い音） */
function tap(out, rand, { t, g, pan }) {
  const n0 = Math.floor(t * SR);
  const amp = DB(-13) * (0.35 + 0.65 * g) * (0.8 + 0.2 * rand());
  const f = [1850, 2930, 4310, 960].map((x) => x * (0.97 + rand() * 0.06));
  const pg = [Math.cos(((pan + 1) * Math.PI) / 4), Math.sin(((pan + 1) * Math.PI) / 4)];
  for (let i = 0; i < 0.16 * SR && n0 + i < N; i++) {
    const x = i / SR;
    let v = (rand() * 2 - 1) * Math.exp(-x * 900) * 0.8;
    v += Math.sin(6.283 * f[0] * x) * Math.exp(-x * 55) + 0.6 * Math.sin(6.283 * f[1] * x) * Math.exp(-x * 85) + 0.3 * Math.sin(6.283 * f[2] * x) * Math.exp(-x * 140) + 0.5 * Math.sin(6.283 * f[3] * x) * Math.exp(-x * 60);
    out[0][n0 + i] += v * amp * pg[0] * 0.6;
    out[1][n0 + i] += v * amp * pg[1] * 0.6;
  }
}

/** 場の音＋出来事の音を WAV（48kHz・ステレオ・16bit）で書く */
export function writeSound(file, amb, events = [], seed = 1) {
  const rand = rng(seed * 7919);
  const out = pair();
  AMB[amb](out, rand);
  for (let n = 0; n < N; n++) { // 入りと終わり
    const g = Math.min(1, n / (0.4 * SR), (N - n) / (0.8 * SR));
    out[0][n] *= g;
    out[1][n] *= g;
  }
  let last = -1;
  for (const e of events) {
    if (e.type === 'splash' && (e.g < 0.04 || e.t - last < 0.25)) continue; // 遠い・重なった着水
    if (e.type === 'splash') last = e.t;
    (e.type === 'tap' ? tap : splash)(out, rand, e);
  }
  const buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let n = 0; n < N; n++) for (let k = 0; k < 2; k++) buf.writeInt16LE(Math.round(32767 * Math.tanh(out[k][n])), 44 + n * 4 + k * 2);
  fs.writeFileSync(file, buf);
}
