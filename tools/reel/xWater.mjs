/**
 * X の「館内を歩く紹介」動画に付ける水の音を作る（docs/sns/x.md の「音」）。録音や素材は使わず、計算で作る（権利の心配がない）。
 * 使い方：node tools/reel/xWater.mjs <出力.wav>   → 48kHz・ステレオ・動画と同じ長さ（xWalk.js の DURATION）
 * 音は3つの重ね：
 *   こもった低い水の響き … 低い雑音をゆっくり揺らす（水槽の前・水中トンネルの「ゴー」）
 *   泡                 … 1つの泡 = 音程が少し上がりながらすぐ消える正弦波。高さは泡の大きさで決まる（半径 r[m] で約 3/r Hz）。
 *                        消える速さと上がり方は van den Doel「Physically Based Models for Liquid Sounds」(2005) の式
 *   せせらぎ           … 帯ごとに強さが不規則にゆらぐ雑音（流れのサラサラ）を主に、ごく小さな泡の粒立ちと、ときどきの「コポ」を薄く。
 *                        渓流の区間で鳴らし、アマゾンではろ過の水の落ちる音としてごく小さく
 * 区間（xWalk.js の ROUTE と同じ順）ごとに重ね方を変え、切り替わりは 0.5 秒でつなぐ。
 */
import { writeFileSync } from 'node:fs';
import { ROUTE, DURATION } from './xWalk.js';

const SR = 48000;
const XFADE = 0.5;
/** 区間ごとの場面（ROUTE と同じ順）。hum：低い響き、bub：泡の数/秒と半径[mm]、brook：せせらぎの強さ */
const SCENES = [
  { name: 'hall', hum: 0.85, bub: 8, r: [1.4, 4], brook: 0 },
  { name: 'sea', hum: 0.9, bub: 5, r: [2, 7], brook: 0 },
  { name: 'sea', hum: 0.9, bub: 5.5, r: [2, 7], brook: 0 },
  { name: 'tunnel', hum: 1.0, bub: 10, r: [1.6, 6], brook: 0 },
  { name: 'river', hum: 0.5, bub: 7, r: [1, 3], brook: 0.18 },
  { name: 'stream', hum: 0.22, bub: 0, r: [1, 3], brook: 1 },
];
if (SCENES.length !== ROUTE.length) throw new Error('SCENES を xWalk.js の ROUTE の区間数に合わせる');

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261215);
const N = Math.round(DURATION * SR);
const starts = ROUTE.reduce((a, r) => [...a, a[a.length - 1] + r.t], [0]);

/** 時刻 t での、場面 i の重み（切り替わりの前後 XFADE/2 でなめらかに入れ替える） */
function weight(i, t) {
  const up = Math.min(1, Math.max(0, (t - starts[i]) / XFADE + 0.5));
  const down = Math.min(1, Math.max(0, (starts[i + 1] - t) / XFADE + 0.5));
  return Math.sqrt((i === 0 ? 1 : up) * (i === SCENES.length - 1 ? 1 : down));
}
/** 場面の値（hum・bub・brook）を時刻 t で混ぜたもの */
const mixAt = (key, t) => SCENES.reduce((s, sc, i) => s + sc[key] * weight(i, t) ** 2, 0);

const L = new Float32Array(N);
const R = new Float32Array(N);
const pair = () => [new Float32Array(N), new Float32Array(N)];
const DB = (db) => 10 ** (db / 20);
/** 層の大きさ（層ごとに測ってそろえる）：低い響きは場面の強さ1での実効値、泡は大きい泡の山（せせらぎは BROOK） */
const LEVEL = { hum: DB(-23.5), bubble: DB(-10.5) };
const rms = (b, n0 = 0, n1 = N) => {
  let e = 0;
  for (let n = n0; n < n1; n++) e += b[0][n] ** 2 + b[1][n] ** 2;
  return Math.sqrt(e / (2 * (n1 - n0))) || 1e-9;
};
/** 層 b を g 倍して全体へ足す（env があれば時刻ごとの強さを掛ける） */
function add(b, g, env) {
  for (let n = 0; n < N; n++) {
    const e = env ? g * env(n / SR) : g;
    L[n] += b[0][n] * e;
    R[n] += b[1][n] * e;
  }
}

/** 1次の低域通過を重ねがけする係数 */
const lp = (hz) => 1 - Math.exp((-2 * Math.PI * hz) / SR);

// ---- 低い水の響き：雑音を低域だけにし、ゆっくり揺らす。左右は半分だけ同じにする。
//      スマホのスピーカーは 300Hz より下がほとんど出ないので、300〜900Hz の「ざわ」も重ねる ----
function hum() {
  const out = pair();
  const a = lp(260);
  const b = lp(900);
  const s = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const ph = [rand() * 6.28, rand() * 6.28, rand() * 6.28];
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    const w = [rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1];
    // 共通・左・右の3本を2段の低域通過に通す
    for (let k = 0; k < 3; k++) {
      s[k * 2] += (w[k] - s[k * 2]) * a;
      s[k * 2 + 1] += (s[k * 2] - s[k * 2 + 1]) * a;
    }
    // 少し高い帯（水の「ざわ」）
    s[6] += (w[0] - s[6]) * b;
    s[7] += (s[6] - s[7]) * lp(300);
    s[8] += (s[6] - s[7] - s[8]) * b;
    const wash = s[8] * 1.6;
    const am = 1 + 0.22 * Math.sin(t * 0.83 + ph[0]) + 0.14 * Math.sin(t * 0.31 + ph[1]) + 0.08 * Math.sin(t * 2.1 + ph[2]);
    out[0][n] = (s[1] * 0.7 + s[3] * 0.7 + wash) * am;
    out[1][n] = (s[1] * 0.7 + s[5] * 0.7 + wash) * am;
  }
  add(out, LEVEL.hum / rms(out), (t) => mixAt('hum', t));
}

// ---- 泡1つ：半径 r[m]。gain は大きさ、pan は左右（-1〜1）、rise は音程の上がり方（0〜0.3） ----
function bubble(out, t0, r, gain, pan, rise) {
  const f0 = 3 / r;
  const d = 0.043 * f0 + 0.0014 * f0 ** 1.5;
  const sig = rise * d;
  const len = Math.min(N - Math.floor(t0 * SR), Math.ceil((6.9 / d) * SR));
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  const n0 = Math.floor(t0 * SR);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const v = Math.sin(2 * Math.PI * f0 * (t + 0.5 * sig * t * t)) * Math.exp(-d * t) * Math.min(1, i / 24);
    out[0][n0 + i] += v * gl;
    out[1][n0 + i] += v * gr;
  }
}

/** 一定でない頻度（rateAt(t) 個/秒、上限 max）で出来事を並べる */
function* poisson(rateAt, max) {
  for (let t = 0; t < DURATION; ) {
    t += -Math.log(1 - rand()) / max;
    if (t < DURATION && rand() < rateAt(t) / max) yield t;
  }
}

// ---- 水槽の泡：まばらな「ぽこ」。ときどき続けて出る。水越しなので高い音を落とす ----
function tankBubbles() {
  const bus = [new Float32Array(N), new Float32Array(N)];
  const radius = (t) => {
    // 場面ごとの半径の幅を重みで混ぜ、小さい泡が多くなるように選ぶ
    let lo = 0;
    let hi = 0;
    let ws = 0;
    SCENES.forEach((sc, i) => {
      const w = weight(i, t) ** 2 * (sc.bub > 0 ? 1 : 0);
      lo += sc.r[0] * w;
      hi += sc.r[1] * w;
      ws += w;
    });
    if (!ws) return 0.002;
    return ((lo + (hi - lo) * rand() ** 1.8) / ws) * 0.001;
  };
  for (const t of poisson((x) => mixAt('bub', x), 12)) {
    const r = radius(t);
    const pan = rand() * 1.6 - 0.8;
    const burst = rand() < 0.22 ? 3 + Math.floor(rand() * 6) : 1; // エアーの泡が続けて上がる
    for (let k = 0; k < burst; k++) {
      const tk = t + k * (0.035 + rand() * 0.06);
      if (tk >= DURATION - 0.01) break;
      bubble(bus, tk, r * (0.85 + rand() * 0.3), (0.25 + rand() ** 2 * 0.75) * (r / 0.004) ** 1.2 * 0.5, pan + (rand() - 0.5) * 0.2, 0.08 + rand() * 0.2);
    }
  }
  const a = lp(2400);
  let l1 = 0, l2 = 0, r1 = 0, r2 = 0;
  let top = 0;
  for (let n = 0; n < N; n++) {
    l1 += (bus[0][n] - l1) * a;
    l2 += (l1 - l2) * a;
    r1 += (bus[1][n] - r1) * a;
    r2 += (r1 - r2) * a;
    bus[0][n] = l2;
    bus[1][n] = r2;
    top = Math.max(top, Math.abs(l2), Math.abs(r2));
  }
  add(bus, LEVEL.bubble / (top || 1));
}

// ---- せせらぎ：流れの「サラサラ」（帯ごとに強さがゆらぐ雑音）に、ごく小さな泡の粒立ちと、ときどきの「コポ」を薄く重ねる。
//      泡の正弦波を前に出すと電子音のように聞こえるので、雑音の層を主にする。ゆらぎは決まった周期にしない ----
/** ゆっくり不規則に揺れる値（平均 0・実効値 1）。hz：揺れの速さ。200Hz で作って間を直線でつなぐ */
function drift(hz) {
  const CR = 200;
  const M = Math.ceil(DURATION * CR) + 2;
  const a = 1 - Math.exp((-2 * Math.PI * hz) / CR);
  const v = new Float32Array(M);
  let s1 = 0, s2 = 0, e = 0;
  for (let k = -CR; k < M; k++) {
    s1 += (rand() * 2 - 1 - s1) * a;
    s2 += (s1 - s2) * a;
    if (k >= 0) e += (v[k] = s2) ** 2;
  }
  const g = 1 / Math.sqrt(e / M);
  return (t) => {
    const x = Math.min(M - 2, Math.max(0, t * CR));
    const k = Math.floor(x);
    return (v[k] + (v[k + 1] - v[k]) * (x - k)) * g;
  };
}
/** ピンクノイズ（Paul Kellet の簡易版） */
function pink() {
  let b0 = 0, b1 = 0, b2 = 0;
  return () => {
    const w = rand() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    return b0 + b1 + b2 + w * 0.1848;
  };
}
/** 帯域通過（中心 fc・鋭さ q。RBJ の式） */
function bandpass(fc, q) {
  const w0 = (2 * Math.PI * fc) / SR;
  const al = Math.sin(w0) / (2 * q);
  const b0 = al / (1 + al);
  const a1 = (-2 * Math.cos(w0)) / (1 + al);
  const a2 = (1 - al) / (1 + al);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => {
    const y = b0 * (x - x2) - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}
/** 渓流の区間（切り替わりを除く）のサンプルの範囲 */
function streamSpan() {
  const i = SCENES.findIndex((sc) => sc.brook === 1);
  return [Math.round((starts[i] + XFADE) * SR), Math.min(N, Math.round((starts[i + 1] - 1.6) * SR))];
}
const BROOK = { bed: DB(-25.5), babble: DB(-31.5), gurgle: DB(-18) }; // 流れは実効値、粒立ちも実効値、コポは山
function brook() {
  const env = (t) => mixAt('brook', t);
  const span = streamSpan();
  // 流れ：帯ごとに別々にゆらぐ雑音。左右は別の雑音・同じゆらぎ
  const bed = pair();
  const BANDS = [[420, 0.5], [700, 0.8], [1100, 1], [1700, 1], [2600, 0.8], [4000, 0.5], [6000, 0.25]];
  const noise = [pink(), pink()];
  const filt = BANDS.map(([fc]) => [bandpass(fc, 1.2), bandpass(fc, 1.2)]);
  const sway = BANDS.map((_, k) => drift(1.5 + k * 0.9));
  const whole = drift(0.6);
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    const wl = noise[0]();
    const wr = noise[1]();
    const all = 1 + 0.18 * Math.max(-2, Math.min(2, whole(t)));
    let l = 0, r = 0;
    for (let k = 0; k < BANDS.length; k++) {
      const g = BANDS[k][1] * Math.max(0.15, 1 + 0.45 * Math.max(-2, Math.min(2, sway[k](t)))) * all;
      l += filt[k][0](wl) * g;
      r += filt[k][1](wr) * g;
    }
    bed[0][n] = l;
    bed[1][n] = r;
  }
  add(bed, BROOK.bed / rms(bed, ...span), env);
  // 粒立ち：半径 0.55〜2.2mm のごく小さな泡を毎秒 260 個ほど（1つずつは聞き分けられない大きさ）
  const babble = pair();
  const many = drift(2.2);
  for (const t of poisson((x) => env(x) * Math.max(0.3, 0.72 + 0.22 * many(x)) * 260, 380)) {
    if (t >= DURATION - 0.01) continue;
    bubble(babble, t, 0.00055 * 4 ** (rand() ** 1.5), rand() ** 2, rand() * 2 - 1, rand() * 0.15);
  }
  add(babble, BROOK.babble / rms(babble, ...span));
  // コポ：岩の間で空気を巻き込む少し大きな泡（半径 2.2〜4.5mm）を、ときどき
  const gurgle = pair();
  const some = drift(0.9);
  for (const t of poisson((x) => env(x) * Math.max(0.2, 1 + 0.6 * some(x)) * 5, 14)) {
    if (t >= DURATION - 0.05) continue;
    bubble(gurgle, t, 0.0022 * (4.5 / 2.2) ** rand(), 0.35 + rand() * 0.65, rand() * 1.4 - 0.7, 0.1 + rand() * 0.2);
  }
  let top = 0;
  for (let n = 0; n < N; n++) top = Math.max(top, Math.abs(gurgle[0][n]), Math.abs(gurgle[1][n]));
  add(gurgle, BROOK.gurgle / (top || 1));
}

hum();
tankBubbles();
brook();

// ---- 仕上げ：入り 0.8秒・終わり 1.5秒でなじませる。山が -3dB を超えるときだけ全体を下げる（上げはしない） ----
let peak = 0;
for (let n = 0; n < N; n++) {
  const t = n / SR;
  const f = Math.min(1, t / 0.8) * Math.min(1, (DURATION - t) / 1.5);
  L[n] *= f;
  R[n] *= f;
  peak = Math.max(peak, Math.abs(L[n]), Math.abs(R[n]));
}
const k = Math.min(1, DB(-3) / peak);
const pcm = Buffer.alloc(44 + N * 4);
pcm.write('RIFF', 0);
pcm.writeUInt32LE(36 + N * 4, 4);
pcm.write('WAVEfmt ', 8);
pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20);
pcm.writeUInt16LE(2, 22);
pcm.writeUInt32LE(SR, 24);
pcm.writeUInt32LE(SR * 4, 28);
pcm.writeUInt16LE(4, 32);
pcm.writeUInt16LE(16, 34);
pcm.write('data', 36);
pcm.writeUInt32LE(N * 4, 40);
for (let n = 0; n < N; n++) {
  pcm.writeInt16LE(Math.round(L[n] * k * 32767), 44 + n * 4);
  pcm.writeInt16LE(Math.round(R[n] * k * 32767), 46 + n * 4);
}
const out = process.argv[2];
if (!out) throw new Error('使い方：node tools/reel/xWater.mjs <出力.wav>');
writeFileSync(out, pcm);
console.log(`${out}  ${DURATION.toFixed(2)}秒  区間 ${starts.map((s) => s.toFixed(1)).join(' / ')}`);
