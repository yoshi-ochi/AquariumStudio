import { clamp, ease, smooth } from './lifeKit.js';

/**
 * クジラ・イルカの水面での行動（保護区だけ。lifeCruise.js の特別な行動 surface）。
 *   上がる → 息を吐いて（潮吹き）吸い、背中を丸めて浅く沈む、を何度かくり返す → 最後に大きく背を曲げて潜る。
 *   深く潜る大型種は、潜るとき尾びれを水の上へ持ち上げる（フルークアップ）
 * 高さは体の中心。噴気は m.blowN を1つ増やして知らせる（tankLife.js の spouts が blowFx.js へ渡す）
 */
const BIG = 3.4; // これより大きい種は、ゆっくり浮き沈みする（体長 m）

/** 1回の浮上の計画。y は今の高さ、v は今の速さ */
export function surfacePlan(m, ctx, y, v) {
  const W = m.whale;
  const { L } = m;
  const big = smooth((L - 2) / (BIG * 2));
  const top = ctx.box.surf - Math.min((m.fit?.roof ?? L * 0.1) * 0.5, L * 0.055); // 背中が水の上に出る、体の中心の高さ（細い種ほど浅い）
  const depth = ctx.box.surf - ctx.box.y0;
  // 尾びれを上げるときの頭の下げ方：頭が底につかえない角度まで
  const steep = Math.asin(clamp((depth * 0.85) / L - 0.2, 0, 0.42) * 2);
  const fluke = m.r() < W.fluke && steep > 0.55 && !ctx.box.shallow;
  const beat = 2.3 + 3.7 * big;
  const n = Math.max(1, W.blows + Math.round(m.r() * 2 - 1));
  return { y0: y, top, rise: clamp((1.5 * (top - y)) / Math.max(v * 0.7, 0.05), 1.6, 45), n, beat, dip: L * (0.3 - 0.17 * big), fluke, steep: Math.min(steep, 1), dive: fluke ? 5 + 2 * big : 2.6 + 2.4 * big, big, done: 0 };
}

/**
 * 1コマ進める。y は周回の道の高さ、v は泳ぐ速さ。{ y, pitch, speed, tail, kick, arch, end } を返す
 */
export function surfaceStep(m, ctx, ev, dt, y, v) {
  const P = (ev.plan ??= surfacePlan(m, ctx, y, v));
  const { L } = m;
  ev.t += dt;
  let t = ev.t;
  const out = { speed: 1, tail: 1, kick: 1, arch: 0, end: false };
  let pose = null; // 速度の向きではなく、決めた角度にする
  if (t < P.rise) {
    // 上がる：はじめと終わりをなめらかに
    const u = t / P.rise;
    out.y = P.y0 + (P.top - P.y0) * smooth(u);
    out.tail = 1.3 - 0.4 * u;
  } else if ((t -= P.rise) < (P.n - 1) * P.beat) {
    // 噴いては、背を丸めて浅く沈む
    const u = (t % P.beat) / P.beat;
    out.y = P.top - P.dip * (0.5 - 0.5 * Math.cos(u * Math.PI * 2));
    out.arch = 0.5 * Math.max(0, Math.sin(u * Math.PI * 2 + 0.5)) * (1 - 0.4 * P.big);
    out.speed = 0.95;
  } else {
    t -= (P.n - 1) * P.beat;
    const u = Math.min(1, t / P.dive);
    if (P.fluke) {
      // 背を大きく曲げて頭から下り、尾を水の上へ。そのまま尾を上げて滑り込む
      const tip = smooth(u / 0.42);
      const slide = smooth((u - 0.46) / 0.54);
      pose = -P.steep * tip * (1 - smooth((u - 0.8) / 0.2));
      const lift = 0.5 * Math.sin(P.steep) - 0.13; // 尾が体長の 0.13 倍ほど水面から出る、体の中心の深さ
      out.y = P.top - (L * lift - (ctx.box.surf - P.top)) * tip - L * 0.75 * slide * Math.sin(P.steep);
      out.arch = 0.75 * Math.sin(Math.PI * clamp(u / 0.55, 0, 1));
      out.speed = 1 - 0.45 * tip * (1 - slide);
      out.kick = 1 - 0.85 * tip * (1 - smooth((u - 0.75) / 0.2));
    } else {
      out.y = P.top - L * 0.5 * smooth(u);
      out.arch = 0.65 * Math.sin(Math.PI * clamp(u / 0.6, 0, 1));
    }
    out.end = u >= 1;
  }
  // 噴気：浮ききるたびに1回
  const k = Math.floor((ev.t - P.rise * 0.96) / P.beat);
  if (k >= P.done && P.done < P.n && (m.lid ?? 1) > 0.85) (P.done = k + 1), (m.blowN = (m.blowN ?? 0) + 1);
  // 頭の上下：動いている向き
  const dy = dt > 0 && ev.py !== undefined ? (out.y - ev.py) / dt : 0;
  ev.py = out.y;
  const up = ev.t < P.rise * 0.8 ? 0.5 : 0.42 - 0.27 * P.big; // 水面では、大きい種ほど体を水平に保つ
  const want = pose ?? clamp(Math.atan2(dy, Math.max(v, 0.2)) * 1.15, -0.6, up);
  ev.pit = ease(ev.pit ?? m.pitch, want, pose === null ? 3.5 : 6, dt);
  out.pitch = ev.pit;
  return out;
}
