/**
 * 館内 BGM の音づくり（#353）。外部の音源ファイルを使わず、計算だけで作る。
 * 楽器：パッド（ずらした3本の波）・低音・粒の音（FM）・旋律。効果：ディレイ・リバーブ（bgmFx.mjs）。
 * どの楽器も dry（そのままの音）と、リバーブ・ディレイへ送る分を足し込む。
 */
export const SR = 44100;
const TAU = Math.PI * 2;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** 乱数（同じ seed なら同じ曲になる） */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 左右の振り分け（-1 左 〜 1 右。音の大きさは変えない） */
const pan = (p) => [Math.cos(((p + 1) * Math.PI) / 4), Math.sin(((p + 1) * Math.PI) / 4)];

/** 入れ物：そのままの音と、リバーブ・ディレイへ送る音（どれも左右） */
export function makeBus(n) {
  const f = () => new Float32Array(n);
  return { n, dryL: f(), dryR: f(), revL: f(), revR: f(), delL: f(), delR: f() };
}

function put(bus, i, v, l, r, rev, del) {
  const a = v * l;
  const b = v * r;
  bus.dryL[i] += a;
  bus.dryR[i] += b;
  bus.revL[i] += a * rev;
  bus.revR[i] += b * rev;
  bus.delL[i] += a * del;
  bus.delR[i] += b * del;
}

// ---- パッド ------------------------------------------------------------------
const TABLE = 2048;
const tables = new Map();
/** のこぎり波の倍音を上で丸めた1周期（fc が低いほど暗い音） */
function wavetable(f, fc) {
  const key = `${Math.round(f * 10)}:${fc}`;
  if (tables.has(key)) return tables.get(key);
  const t = new Float32Array(TABLE + 1);
  const top = Math.floor(Math.min(6000, SR / 2) / f);
  let norm = 0;
  for (let h = 1; h <= top; h++) {
    const amp = 1 / h / (1 + ((h * f) / fc) ** 2);
    norm += amp * amp;
    for (let i = 0; i <= TABLE; i++) t[i] += amp * Math.sin((TAU * h * i) / TABLE);
  }
  const k = 1 / Math.sqrt(norm);
  for (let i = 0; i <= TABLE; i++) t[i] *= k;
  tables.set(key, t);
  return t;
}

/** 伸ばす音：ゆっくり立ち上がり、次の和音に重なって消える。明るさがゆっくり揺れる */
export function pad(bus, rand, midi, start, dur, gain) {
  const f0 = hz(midi);
  const dark = wavetable(f0, 700);
  const bright = wavetable(f0, 2000);
  const att = 1.1;
  const rel = 2.0;
  const n0 = Math.floor(start * SR);
  const len = Math.floor((dur + rel) * SR);
  const lfoHz = 0.05 + rand() * 0.05;
  const lfoPh = rand() * TAU;
  for (const [cents, p] of [[-7, -0.65], [0, 0.05], [6, 0.65]]) {
    const inc = (f0 * 2 ** (cents / 1200) * TABLE) / SR;
    let ph = rand() * TABLE;
    const [l, r] = pan(p + (rand() - 0.5) * 0.2);
    for (let i = 0; i < len && n0 + i < bus.n; i++) {
      const t = i / SR;
      let env = t < att ? 0.5 - 0.5 * Math.cos((Math.PI * t) / att) : 1;
      if (t > dur) env *= 0.5 + 0.5 * Math.cos((Math.PI * (t - dur)) / rel);
      const k = Math.floor(ph);
      const fr = ph - k;
      const mix = 0.35 + 0.3 * Math.sin(TAU * lfoHz * (start + t) + lfoPh);
      const d = dark[k] + (dark[k + 1] - dark[k]) * fr;
      const b = bright[k] + (bright[k + 1] - bright[k]) * fr;
      put(bus, n0 + i, (d + (b - d) * mix) * env * gain, l, r, 0.55, 0);
      ph += inc;
      if (ph >= TABLE) ph -= TABLE;
    }
  }
}

// ---- 低音 --------------------------------------------------------------------
/** 低音：正弦波に倍音を少し足す（小さなスピーカーでも聞こえるように） */
export function bass(bus, midi, start, dur, gain) {
  const f = hz(midi);
  const n0 = Math.floor(start * SR);
  const rel = 0.6;
  const len = Math.floor((dur + rel) * SR);
  for (let i = 0; i < len && n0 + i < bus.n; i++) {
    const t = i / SR;
    let env = Math.min(1, t / 0.04) * (0.78 + 0.22 * Math.exp(-t / 0.5));
    if (t > dur) env *= 0.5 + 0.5 * Math.cos((Math.PI * (t - dur)) / rel);
    const w = TAU * f * t;
    const v = Math.sin(w) + 0.4 * Math.sin(2 * w) + 0.16 * Math.sin(3 * w) + 0.05 * Math.sin(4 * w);
    put(bus, n0 + i, Math.tanh(v * 0.9) * env * gain, 0.7071, 0.7071, 0.06, 0);
  }
}

// ---- 粒の音（エレピ風の FM） -------------------------------------------------
export function pluck(bus, midi, start, vel, p, gain) {
  const f = hz(midi);
  const n0 = Math.floor(start * SR);
  const len = Math.floor(3.5 * SR);
  const [l, r] = pan(p);
  const tau = 0.95 - Math.min(0.4, (midi - 60) * 0.012);
  for (let i = 0; i < len && n0 + i < bus.n; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.004) * Math.exp(-t / tau) * (t > 3 ? (3.5 - t) * 2 : 1);
    const idx = 1.1 * vel * Math.exp(-t / 0.22) + 0.12;
    const v = Math.sin(TAU * f * t + idx * Math.sin(TAU * f * t)) + 0.1 * vel * Math.exp(-t / 0.08) * Math.sin(TAU * f * 4 * t);
    put(bus, n0 + i, v * env * vel * gain, l, r, 0.6, 0.45);
  }
}

// ---- 旋律 --------------------------------------------------------------------
/** 旋律：やわらかい笛のような音。伸ばしたあとに少し揺らす */
export function lead(bus, midi, start, dur, gain) {
  const f = hz(midi);
  const n0 = Math.floor(start * SR);
  const rel = 0.9;
  const len = Math.floor((dur + rel) * SR);
  const [l, r] = pan(0.12);
  let ph = 0;
  for (let i = 0; i < len && n0 + i < bus.n; i++) {
    const t = i / SR;
    let env = t < 0.14 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.14) : 1;
    if (t > dur) env *= Math.exp(-(t - dur) / 0.28);
    const vib = Math.min(1, Math.max(0, (t - 0.35) / 0.6)) * 0.0022 * Math.sin(TAU * 4.8 * t);
    ph += (TAU * f * (1 + vib)) / SR;
    const v = Math.sin(ph) + 0.22 * Math.sin(2 * ph) + 0.07 * Math.sin(3 * ph);
    put(bus, n0 + i, v * env * gain, l, r, 0.85, 0.35);
  }
}
