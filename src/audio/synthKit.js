/**
 * 合成の小道具（#353）：雑音・発振器・フィルター・音量の山。どれも鳴らし終わると自分で消える。
 */
let noise = null;

/** 2秒の白い雑音（使い回す） */
export function noiseBuffer(ctx) {
  if (noise?.sampleRate === ctx.sampleRate) return noise;
  const n = ctx.sampleRate * 2;
  const b = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return (noise = b);
}

/** 音量の山：t0 から att 秒で peak まで上がり、dur 秒のところから rel 秒で消える */
export function env(ctx, dest, t0, att, dur, rel, peak) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + att);
  g.gain.setValueAtTime(peak, t0 + Math.max(att, dur));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(att, dur) + rel);
  g.connect(dest);
  return g;
}

/** 発振器。pts は [秒（t0 から）, 周波数] の並び。間は指数で変える */
export function osc(ctx, dest, t0, end, type, pts) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(pts[0][1], t0);
  for (let i = 1; i < pts.length; i++) o.frequency.exponentialRampToValueAtTime(pts[i][1], t0 + pts[i][0]);
  o.connect(dest);
  o.start(t0);
  o.stop(end);
  return o;
}

/** 雑音を鳴らす（頭の位置はばらす） */
export function hiss(ctx, dest, t0, end) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer(ctx);
  s.loop = true;
  s.connect(dest);
  s.start(t0, Math.random() * 1.5);
  s.stop(end);
  return s;
}

export function filter(ctx, dest, type, freq, q = 1) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(dest);
  return f;
}

/** 周波数をゆらす（ビブラート）。rate 回/秒、depth Hz */
export function vibrato(ctx, param, t0, end, rate, depth) {
  const lfo = ctx.createOscillator();
  const g = ctx.createGain();
  lfo.frequency.value = rate;
  g.gain.value = depth;
  lfo.connect(g);
  g.connect(param);
  lfo.start(t0);
  lfo.stop(end);
}

/** 値を不規則に揺らす（生き物の声の震え・かすれ）。rate 回/秒くらいの速さ、depth は揺れの大きさ（標準偏差） */
export function wander(ctx, param, t0, end, rate, depth) {
  const g = ctx.createGain();
  // 白い雑音から遅い揺れだけを通すと小さくなるので、その分を戻す
  g.gain.value = depth / (0.577 * Math.sqrt((rate * 1.11 * 2) / ctx.sampleRate));
  g.connect(param);
  hiss(ctx, filter(ctx, g, 'lowpass', rate, 0.707), t0, end);
}
