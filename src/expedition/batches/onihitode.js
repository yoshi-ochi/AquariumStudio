import { curve } from '../creatureHerpKit.js';
import { V, Faces, hash3, mix, noise, peg, star, TAU } from './kit79.js';

/**
 * オニヒトデ（Acanthaster planci）。参照なし型（写真をなぞらない）。とげを含むさしわたしを1、底が y=0。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | さしわたし | ふつう 25〜35cm | en.wikipedia「Crown-of-thorns starfish」 |
 * | 腕の数 | 21本まで。ふつう 14〜20本（モデルは 15本） | 上限は en.wikipedia、ふつうの数は △Gemini（ADW ほか） |
 * | 盤の径÷全体の径 | 約 0.5 とする例。近い種 A. benziei の R/r は 1.57（モデルは腕の付け根までで 0.56） | △Gemini |
 * | 背のとげ | 長さ 4〜5cm（30cm の個体で全体の 13〜17%）。先が鋭い | en.wikipedia |
 * | 色 | 紫・青紫・赤みのある灰色・褐色で先が赤いとげ、または緑で先が黄色いとげ | en.wikipedia |
 * | はう速さ | 平均 35cm/分（30cm の個体で体長の 0.019 倍/秒） | en.wikipedia、Mueller ら 2011 |
 * | とげの本数（約 260）・太さ・傾き、腕ごとの長さと曲がり | — | 推定 |
 */
const N = 15;
export function onihitode(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const teal = mix(body, 0x2f7a84, 0.78);
  const red = mix(fin, body, 0.15);
  const arms = Array.from({ length: N }, (_, i) => ({ R: 0.43 + 0.05 * hash3(i, 1, 4), bend: (hash3(i, 2, 4) - 0.5) * 0.8, wave: (hash3(i, 3, 4) - 0.5) * 0.5, lift: i % 4 === 1 ? 0.03 : 0.004 * hash3(i, 4, 4) }));
  const w = curve([[0, 0.056], [0.3, 0.05], [0.65, 0.041], [0.88, 0.027], [0.97, 0.013], [1, 0.0015]]);
  const h = curve([[0, 0.042], [0.4, 0.036], [0.75, 0.026], [0.95, 0.012], [1, 0.001]]);
  // 盤の内側では幅を広く取り、腕のあいだの谷を盤の中まで伸ばさない
  const inside = (s) => 1 + 1.6 * Math.max(0, 1 - s / 0.263);
  const { at, s0 } = star(f, {
    n: N, arms, inner: 5, top: 6, bot: 2, ts: [0.14, 0.3, 0.46, 0.62, 0.77, 0.9, 0.97, 1],
    W: (s, t) => w(t) * inside(s), T: (s, t) => h(t) + 0.022 * Math.max(0, 1 - (s / 0.27) ** 2), C: () => 0.022,
    K: (t) => Math.sqrt(1 - Math.min(0.999, Math.max(0, (t - 0.8) / 0.2)) ** 2),
    hex: ({ u, up, m, h: r, s }) => {
      if (!up) return mix(belly, mix(teal, 0xe0d0b0, 0.6), 0.45 + 0.2 * r);
      const v = noise(m.x * 15 + 4, m.y * 10, m.z * 15);
      const spot = noise(m.x * 42, 3, m.z * 42) > 0.66 ? 0.4 : 0; // 皮鰓の赤みの斑
      return mix(mix(mix(teal, body, 0.6 * v), red, spot + 0.12 * r), 0x2c3a40, s > 0.21 ? 0.45 * Math.abs(u) ** 3 : 0);
    },
  });
  /** とげ：太い根元 → 細い軸 → 赤い先 */
  const thorn = (i, s, u, len, lean, k) => {
    const { p, n } = at(i, s, u, -0.004);
    const a = (i / N) * TAU;
    const d = n.clone().addScaledVector(V(Math.cos(a), 0, Math.sin(a)), lean).add(V((hash3(k, i, 5) - 0.5) * 0.6, 0.15, (hash3(k, i, 6) - 0.5) * 0.6)).normalize();
    const q = p.clone().addScaledVector(d, len);
    if (q.y < 0.004) q.y = 0.004;
    const g = mix(mix(teal, 0xb4a4a0, 0.55), body, 0.3 * hash3(k, i, 7));
    peg(f, [p, p.clone().lerp(q, 0.6), q], [0.0072, 0.0048, 0], (j) => (j ? mix(red, 0xe84a34, 0.7) : g), 3, k);
  };
  // 盤：黄金角で散らす
  for (let k = 0; k < 62; k++) {
    const a = k * TAU * 0.381966;
    const r = s0 * 0.98 * Math.sqrt((k + 0.6) / 62);
    const i = ((Math.round((a / TAU) * N) % N) + N) % N;
    let da = a - (i / N) * TAU;
    da -= Math.round(da / TAU) * TAU;
    thorn(i, r * Math.cos(da), Math.max(-1, Math.min(1, Math.tan(da) / Math.tan(Math.PI / N))) * 0.96, 0.1 + 0.03 * hash3(k, 1, 8), 0.15 + (0.55 * r) / s0, k);
  }
  // 腕：背に左右交互の列、両脇に外へ張る列
  for (let i = 0; i < N; i++) {
    const L = arms[i].R - s0;
    for (let k = 0; k < 6; k++) thorn(i, s0 + L * (0.1 + 0.155 * k), (k % 2 ? 1 : -1) * 0.34, 0.112 - 0.009 * k + 0.02 * hash3(k, i, 9), 0.45 + 0.09 * k, k + 70);
    for (let k = 0; k < 4; k++) for (const side of [-1, 1]) thorn(i, s0 + L * (0.26 + 0.2 * k), side * 0.93, 0.066 - 0.005 * k, 0.7, k * 2 + side + 90);
  }
  const g = f.build(true);
  g.userData.photo = true;
  return [g];
}
