import { clamp, lerp, mix, rand } from './kit.js';

/**
 * 仔魚だけにある部品（fish.js の体に足す）。どれも透けない部品として積む。位置は t（0 吻端 → 1 尾の付け根）と v（0 背 → 1 腹）。
 *   armor { hex, band 目を通る帯 [t0, t1, 色], t, flaps: [[t0, v0, t1, v1, 半幅, 浮き], …] } トリクチス（チョウチョウウオ科の仔魚）の、頭を包む骨の板と、後ろへ張り出す板
 *   spines [[t, v, [dx, dy, dz], 太さ, 色, とげの数, 先の色], …] まっすぐな長い棘（dz が 0 でなければ左右）
 *   teeth [数, 長さ] 口の切れ目に並ぶ歯（o.mouth の線に沿う）
 */
export function larvaMarks(F, core) {
  const { S, O, at } = F;
  if (S.armor) armor(F, core, S.armor);
  for (const [t, v, d, w, hex, saw = 0, tip = hex] of S.spines ?? []) for (const side of d[2] ? [1, -1] : [1]) {
    const o = at(t, v, d[2] ? side : 0);
    const p = (u) => [o[0] + d[0] * u, o[1] + d[1] * u, o[2] + side * d[2] * u];
    core.tube([p(0), p(0.35), p(0.7), p(1)], [w, w * 0.85, w * 0.6, w * 0.12], (j) => (j > 1 ? tip : hex), { n: 4, cap0: false });
    const len = Math.hypot(...d);
    for (let i = 0; i < saw; i++) {
      const u = lerp(0.18, 0.92, i / (saw - 1));
      const [a, s] = [p(u), w * (1.9 - u)];
      // 棘の前の縁に、先を向いた小さなとげを並べる
      core.cone(a, [a[0] + (d[0] / len) * s * 0.9 - (d[1] / len) * -s * Math.sign(d[1] || 1), a[1] + (d[1] / len) * s * 0.9 - (d[0] / len) * s * Math.sign(d[1] || 1), a[2]], w * 0.6, u > 0.66 ? tip : hex, 3);
    }
  }
  if (S.teeth && O.mouth) {
    const [n, len] = S.teeth;
    const [[t0, v0], [t1, v1]] = O.mouth;
    for (const side of [1, -1]) for (let i = 0; i < n; i++) {
      const u = (i + 0.4) / n;
      const o = at(lerp(Math.max(0.012, t0), t1 * 0.8, u), lerp(v0, v1, u * 0.8), side, 0.002);
      const up = i % 2 ? 1 : -1;
      core.cone(o, [o[0], o[1] + up * len * (1 - u * 0.4), o[2] + side * 0.001], len * 0.28, 0xfbfcfa, 3);
    }
  }
}

function armor({ at }, m, { hex, band, t: tEnd = 0.3, flaps = [] }) {
  const [NT, NV] = [9, 8];
  for (const side of [1, -1]) for (let i = 0; i < NT; i++) for (let j = 0; j < NV; j++) {
    const p = (a, b) => { const v = lerp(0.02, 0.97, b / NV); return at(lerp(0.03, tEnd - Math.abs(v - 0.45) * 0.05, a / NT), v, side, 0.004); };
    const [a, b, c, d] = [p(i, j), p(i, j + 1), p(i + 1, j), p(i + 1, j + 1)];
    const o = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2, 0];
    const t = lerp(0.03, tEnd, (i + 0.5) / NT);
    const tone = band && t > band[0] && t < band[1] ? mix(band[2], hex, 0.12) : mix(hex, i === NT - 1 ? 0x6c7474 : 0xffffff, i === NT - 1 ? 0.3 : rand(i * 9 + j, 4) * 0.22); // 骨の面のざらつきと、板のふち
    m.out(o, a, b, c, tone);
    m.out(o, b, d, c, mix(tone, 0x000000, 0.05));
  }
  for (const [t0, v0, t1, v1, w, lift] of flaps) for (const side of [1, -1]) {
    const N = 7;
    const edge = (u, s) => {
      const [t, v] = [lerp(t0, t1, u), lerp(v0, v1, u)];
      const k = w * (0.7 + 0.3 * Math.sin(Math.PI * Math.min(1, u * 1.3))) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.55) / 0.45) ** 2));
      const [dt, dv] = [t1 - t0, v1 - v0];
      const l = Math.hypot(dt, dv) || 1;
      return at(clamp(t - (dv / l) * k * s, 0.01, 0.99), clamp(v + (dt / l) * k * s * 1.4, 0.01, 0.99), side, 0.007 + lift * u);
    };
    const cols = [mix(hex, 0x4c5252, 0.55), hex, mix(hex, 0xffffff, 0.35), hex, mix(hex, 0x4c5252, 0.55)];
    const cut = [-1, -0.8, -0.3, 0.3, 0.8, 1];
    for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) {
      const q = (u, s) => edge(u, s);
      const [a, b, c, d] = [q(i / N, cut[j]), q(i / N, cut[j + 1]), q((i + 1) / N, cut[j]), q((i + 1) / N, cut[j + 1])];
      const o = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2, 0];
      const h = i === N - 1 ? cols[0] : cols[j];
      m.out(o, a, b, c, h);
      m.out(o, b, d, c, h);
    }
  }
}
