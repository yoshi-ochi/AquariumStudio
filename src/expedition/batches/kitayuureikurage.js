import { mix, smooth } from '../creatureKit.js';
import { TAU, V, Faces, hash3, bellOf, skinBell, thread, frill, hang, polar } from '../creatureJellyKit.js';
import { finish } from '../creatureSoftNettle.js';

/**
 * キタユウレイクラゲ（Cyanea capillata）。参照なし型（写真をなぞらない）。傘の直径を1、+Y が上。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | 縁の葉 | 8つに分かれ、上から見て八つの角の星形。切れ込みごとに感覚器（計8） | en.wikipedia「Lion's mane jellyfish」 |
 * | 触手 | 8群、1群に70〜150本、4列 | 同上。モデルは1群14本・2列（計112本）に減らした |
 * | 触手の長さ | 大きい個体で30m以上 | 同上。水槽に収まるよう、傘の直径の0.9〜1.8倍に縮めた |
 * | 口腕 | 幅広く、ひだが多い | 同上。長さ（直径の0.75〜0.95倍）は推定 |
 * | 色 | 若いうちは橙〜黄褐色、育つと赤〜紫を帯びる。同属の青い種（ブルージェリー）は C. lamarckii | 同上。配色は推定 |
 * | 傘の高さ | 記載が見つからず、直径の0.25倍とした（平たい皿形） | 推定 |
 * | 切れ込みの深さ | 半径の約4割（属の一般の記載は1/3〜1/2。△Gemini） | 推定 |
 */
const LOBES = 8;
const COL = 80; // 傘の列（1つの葉に10列。切れ込みの谷が必ず列に乗る）

/** 切れ込み：谷で 1、葉のなかほどで 0。葉の先の真ん中にも浅いくぼみ */
const cleft = (a) => {
  const u = ((((a / TAU) * LOBES) % 1) + 1) % 1;
  const d = Math.min(u, 1 - u) * 2; // 谷 0 → 葉の中央 1
  return Math.max(0, 1 - d / 0.8) ** 1.5 + 0.14 * Math.max(0, 1 - (1 - d) / 0.24);
};

/** 切れ込みのある傘の面。列をずらさず（ずらすと谷がつぶれる）、面の表裏は並び順でそろえる */
function lobedSkin(f, B, ss, hex) {
  const pt = (i, j) => B((i / COL) * TAU, ss[j]);
  const top = B(0, 0);
  for (let i = 0; i < COL; i++) {
    const am = ((i + 0.5) / COL) * TAU;
    f.tri(top, pt(i + 1, 0), pt(i, 0), hex(am, ss[0] / 2, i, 0));
    for (let j = 0; j < ss.length - 1; j++) {
      const [a, b, p, d] = [pt(i, j), pt(i + 1, j), pt(i, j + 1), pt(i + 1, j + 1)];
      const s = (ss[j] + ss[j + 1]) / 2;
      if ((i % 10 < 5) === (j % 2 === 0)) { f.tri(a, b, p, hex(am, s, i, j)); f.tri(b, d, p, hex(am, s, i, j + 0.5)); } else { f.tri(a, b, d, hex(am, s, i, j)); f.tri(a, d, p, hex(am, s, i, j + 0.5)); }
    }
  }
}

export function kitayuureikurage(c) {
  const { body, belly, fin: red } = c.colors;
  const dark = mix(red, 0x4a1410, 0.35);
  const base = bellOf([[0, 0, 0.2], [0.2, 0.125, 0.194], [0.4, 0.25, 0.17], [0.6, 0.365, 0.122], [0.78, 0.448, 0.058], [0.9, 0.488, -0.002], [1, 0.5, -0.055]]);
  const cut = (a, s) => s * (1 - 0.4 * cleft(a) * smooth(0.45, 1, s));
  const B = (a, s, lift = 0) => base(a, cut(a, s), lift);
  const under = (a, s) => base(a, cut(a, s), -0.075 * (1 - smooth(0.1, 0.95, s)) - 0.004); // 内傘：中央ほど厚い
  const glass = new Faces();
  const f = new Faces();

  // ---- 傘（透ける）：中央は赤褐色、葉は黄褐色で縁が淡い ----
  const tone = (a, s, i, j) => mix(mix(body, belly, smooth(0.35, 0.95, s)), red, 0.34 * (1 - smooth(0.1, 0.6, s)) + 0.14 * hash3(i, j, 1));
  lobedSkin(glass, B, [0.16, 0.34, 0.5, 0.64, 0.78, 0.9, 1], tone);

  // ---- 内傘（不透明）：胃のある暗い中央と、環状の筋のひだ。葉には放射状の筋が伸びる ----
  skinBell(f, under, { n: 40, ss: [0.2, 0.36, 0.47, 0.56], down: true, hex: (a, s, i, j) => (s < 0.38 ? mix(dark, body, 0.2 + 0.25 * hash3(i, j, 2)) : mix(body, i % 2 ? red : belly, 0.3 + 0.15 * hash3(i, j, 3))) });
  for (let i = 0; i < LOBES * 6; i++) {
    const a = ((Math.floor(i / 6) + 0.16 + (i % 6) * 0.136) / LOBES) * TAU;
    const ss = [0.55, 0.69, 0.82, 0.94];
    const q = ss.map((s) => { const w = 0.017 * (1.25 - s); return [under(a - w / 0.4, s), under(a + w / 0.4, s)]; });
    for (let k = 0; k < 3; k++) {
      const [[p0, p1], [p2, p3]] = [q[k], q[k + 1]];
      const hex = mix(red, belly, 0.25 + 0.2 * k + 0.12 * hash3(i, k, 4));
      f.tri(p0, p1, p2, hex);
      if (k < 2) f.tri(p1, p3, p2, hex);
    }
  }
  // 感覚器：切れ込みの奥の小さな粒
  for (let k = 0; k < LOBES; k++) {
    const a = (k / LOBES) * TAU;
    const p = B(a, 1);
    const o = polar(a, 0.012, 0);
    const t = V(-o.z, 0, o.x);
    f.tri(p.clone().add(t), p.clone().sub(t), p.clone().add(o).setY(p.y - 0.018), mix(belly, red, 0.2), o);
  }

  // ---- 触手：葉ごとの馬蹄形の群れ（内傘の、葉の付け根）。細く長く、群れのままなびく ----
  const N = 14;
  for (let k = 0; k < LOBES; k++) for (let j = 0; j < N; j++) {
    const i = k * N + j;
    const u = (j / (N - 1)) * 2 - 1;
    const a = ((k + 0.5) / LOBES) * TAU + u * 0.27;
    const s = 0.72 - 0.17 * u * u - (j % 2) * 0.05;
    const o = under(a, s);
    const len = (0.95 + 0.85 * hash3(i, 5, 2) ** 1.4) * (1 - 0.12 * Math.abs(u));
    const P = hang(o.clone().setY(o.y + 0.006), len, { lean: V(-0.13 + 0.07 * hash3(k, 1, 1), 0, 0.09 * (hash3(k, 2, 1) - 0.5)), sway: 0.02 + 0.022 * hash3(i, 3, 3), freq: 5 + 3 * hash3(i, 2, 2), ph: k * 1.3 + j * 0.35, pull: 0.12 + 0.1 * hash3(i, 7, 7) });
    thread(f, P, { n: 9, w: (t) => 0.0068 * (1 - 0.6 * t), ph: a, twist: 4, hex: (t, m) => mix(mix(red, body, 0.45 + 0.5 * hash3(i, 9, 1)), belly, 0.62 * t + 0.14 * hash3(i, m, 8)) });
  }

  // ---- 口腕：4本。幅広い幕が何枚も重なり、中央に厚いひだの塊を作る ----
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.4;
    const P = hang(polar(a, 0.075, 0.075), 0.76 + 0.2 * hash3(k, 4, 4), { lean: V(-0.1, 0, 0.05 * (k - 1.5)), sway: 0.035, freq: 5.5, ph: k * 1.9, pull: -0.5 });
    const w = (t) => 0.2 * (0.5 + 0.5 * smooth(0, 0.18, t)) * (1 - 0.82 * smooth(0.25, 1, t));
    [0, 2.1, 4.2].forEach((d, m) => frill(f, (t) => P(t).setX(P(t).x + m * 0.004), {
      n: 26, dir: (t) => a + d + t * 3.2, w: (t) => w(t) * (m ? 0.85 : 1), wave: 0.52, ph: k * 3 + m, ease: 1.1,
      hex: (t, col, i) => mix(col ? mix(body, belly, 0.45) : mix(dark, red, 0.6), col ? belly : red, 0.4 * hash3(i, k, m) + 0.25 * t),
    }));
  }
  return finish(glass, f, 0.62);
}
