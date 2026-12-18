import { mulberry32 } from '../tanks/random.js';

/**
 * 保護区のフィールドの水面の波（Gerstner 波＝トロコイド波の重ね合わせ）。
 * 考え方は GPU Gems 1 第1章「Effective Water Simulation from Physical Models」（Finch 2004）と同じ：
 *   波 i ごとに 向き D・波数 k＝2π/波長・振幅 A・角速度 ω＝√(g·k)（深い水の分散関係）・位相 φ・尖り Q
 *   位置 = (x + Σ Q·A·D.x·cos θ, Σ A·sin θ, z + Σ Q·A·D.z·cos θ)、θ = k·(D·xz) − ω·t + φ
 *   法線 = (−Σ D.x·kA·cos θ, 1 − Σ Q·kA·sin θ, −Σ D.z·kA·cos θ)
 * 波の成分は、有義波高（Hs）・波長の幅・風の向きとばらつきから決める（Hs ≈ 4σ、σ² = ΣA²/2）。
 * 頂の白波は、波が尖って面が縮む所（1 − Σ Q·kA·sin θ が小さい所）に出す。
 * 同じ波を、GPU（頂点シェーダー：WAVE_GLSL）と CPU（waveHeight：海鳥が波に揺られる・水の上か下かの判定）で計算する。
 * 風の波（うねりでない成分）は、いまの風（fieldWeather.js）で高さが変わる：set.windAmp 倍（シェーダーは uWindAmp）
 */
export const MAX_WAVES = 8;
const G = 9.81;

/**
 * sea = { hs（有義波高 m）, len: [最短, 最長]（波長 m）, n（波の数）, wind（風の向き rad）, spread（向きのばらつき rad）, steep（尖り 0〜1）, swell?: { hs, len, dir } }
 * swell：遠くから来るうねり（外洋）。風の波とは別の向き・長い波長の成分を足す
 * 返す物：{ waves: [{ dx, dz, k, a, w, ph, q, wind }], uA（vec4 の配列：D.x, D.z, k, A）, uB（ω, φ, Q, 風の波なら 1）, windAmp, steep（実際の尖り）}
 */
export function makeWaves(sea, seed = 1) {
  const r = mulberry32(seed * 613 + 11);
  const list = [];
  const add = (hs, [l0, l1], n, dir, spread, steep, wind) => {
    if (!(hs > 0) || n <= 0) return;
    const part = [];
    for (let i = 0; i < n; i++) {
      // 波長は幅の中で等比に並べ、少しずらす。振幅は波長に比べた形（長い波ほど高い）
      const t = n > 1 ? i / (n - 1) : 0.5;
      const len = l0 * (l1 / l0) ** t * (0.9 + r() * 0.2);
      const a = dir + (r() * 2 - 1) * spread;
      part.push({ dx: Math.cos(a), dz: Math.sin(a), k: (2 * Math.PI) / len, a: len, ph: r() * Math.PI * 2, wind });
    }
    // ΣA² = Hs²/8 になるよう揃え、1つの波の傾き kA は 0.13 まで（それより急な波は崩れる）
    const s = Math.sqrt(hs ** 2 / 8 / part.reduce((m, w) => m + w.a ** 2, 0));
    for (const w of part) {
      w.a = Math.min(w.a * s, 0.13 / w.k);
      w.w = Math.sqrt(G * w.k);
    }
    // 尖り：全体で steep になるように分ける（Q·k·A の和が 1 を超えると面が裏返る）
    const sum = part.reduce((m, w) => m + w.k * w.a, 0) || 1;
    for (const w of part) w.q = Math.min(1, steep / sum);
    list.push(...part);
  };
  const sw = sea.swell;
  if (sw) add(sw.hs, sw.len, 2, sw.dir ?? sea.wind, 0.12, 0.35, false);
  add(sea.hs, sea.len, Math.min(MAX_WAVES - list.length, sea.n ?? 6), sea.wind ?? 0, sea.spread ?? 0.6, sea.steep ?? 0.4, true);
  const uA = [];
  const uB = [];
  for (let i = 0; i < MAX_WAVES; i++) {
    const w = list[i];
    uA.push(w ? [w.dx, w.dz, w.k, w.a] : [1, 0, 0, 0]);
    uB.push(w ? [w.w, w.ph, w.q, w.wind ? 1 : 0] : [0, 0, 0, 0]);
  }
  // 実際の尖り（Σ Q·k·A）。1つの波の Q は 1 までなので、sea.steep より小さいことがある。白波はこれに比べた尖りで出す
  const steep = list.reduce((m, w) => m + w.q * w.k * w.a, 0);
  return { waves: list, uA, uB, windAmp: 1, steep };
}

/** (x, z) の水面の高さ（水面の高さ 0 からのずれ m）。横のずれは小さいので無視する */
export function waveHeight(set, x, z, t) {
  let y = 0;
  for (const w of set.waves) y += w.a * (w.wind ? set.windAmp : 1) * Math.sin(w.k * (w.dx * x + w.dz * z) - w.w * t + w.ph);
  return y;
}

/** (x, z) の水面の傾き（法線の xz）。海鳥の体の傾きに使う */
export function waveSlope(set, x, z, t) {
  let sx = 0;
  let sz = 0;
  for (const w of set.waves) {
    const c = w.k * w.a * (w.wind ? set.windAmp : 1) * Math.cos(w.k * (w.dx * x + w.dz * z) - w.w * t + w.ph);
    sx += w.dx * c;
    sz += w.dz * c;
  }
  return [sx, sz];
}

/** 頂点シェーダーで使う：gerstner(xz, t, out disp, out normal, out crest)。uWA・uWB は makeWaves の uA・uB、uWaveK は波の強さ（遠くで 0 へ） */
export const WAVE_GLSL = `
uniform vec4 uWA[${MAX_WAVES}];
uniform vec4 uWB[${MAX_WAVES}];
uniform float uWindAmp;
void gerstner(vec2 p, float t, float amp, out vec3 disp, out vec3 nrm, out float crest) {
  disp = vec3(0.0);
  vec3 n = vec3(0.0, 1.0, 0.0);
  float squeeze = 0.0;
  for (int i = 0; i < ${MAX_WAVES}; i++) {
    vec4 a = uWA[i];
    vec4 b = uWB[i];
    float A = a.w * amp * mix(1.0, uWindAmp, b.w);
    float th = a.z * dot(a.xy, p) - b.x * t + b.y;
    float s = sin(th);
    float c = cos(th);
    float qa = b.z * A;
    disp += vec3(qa * a.x * c, A * s, qa * a.y * c);
    float wa = a.z * A;
    n.x -= a.x * wa * c;
    n.z -= a.y * wa * c;
    n.y -= b.z * wa * s;
    squeeze += b.z * wa * s;
  }
  nrm = normalize(n);
  crest = squeeze;
}
`;
