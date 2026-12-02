import { V, mix, tris, tube } from './creatureSlug.js';

/**
 * フジエラミノウミウシ（Tenellia ornata）：黄色い細身の体で、頭は橙色。背に、ふっくらした紡錘形のミノが斜めの列になって並ぶ。
 * ミノは透きとおったさやの中に、あざやかな青（蛍光のような紺）の組織が透け、先は白い（memo.txt の指示）。
 * 触角はなめらかで長く、根元が橙色で先は淡い。口の触手も長く、白っぽい。尾は白く細くとがる。
 * 全長1に正規化、+X が頭、y=0 が底。横から見た形はミノウミウシ類の既定（細長く背は低い。高さ／幅 0.6）。
 * c.colors：body = 体の黄、belly = 足と尾の淡い色、fin = ミノの中の青。c.mark = ミノの先の白
 */
const HEAD = 0.34; // 頭の先の x
const [BW, BH] = [0.05, 0.06]; // 体の半幅と高さ
// ミノの列（片側）：[x, 1列の本数, 大きさ]。中ほどの列が大きく、後ろほど小さい
const ROWS = [[0.2, 2, 0.8], [0.13, 3, 1], [0.05, 3, 1.1], [-0.03, 3, 1.08], [-0.11, 2, 1], [-0.19, 2, 0.88], [-0.27, 1, 0.74], [-0.34, 1, 0.58]];

export function tenellia(c) {
  const { body: skin, belly: pale, fin: blue } = c.colors;
  const white = c.mark ?? 0xffffff;
  const orange = mix(skin, 0xf07a10, 0.62);
  const sheath = mix(pale, 0xffffff, 0.35);
  const out = [];
  const clear = []; // 半透明で描く面（ミノのさや）

  // 体：8角の輪。頭の近くがいちばん太く、尾へ細くなる
  const L = HEAD + 0.5;
  const prof = (x) => Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, (HEAD - x) / L)), 0.5)), 0.6);
  const half = (x) => BW * prof(x);
  const top = (x) => BH * Math.pow(prof(x), 0.7);
  const xs = Array.from({ length: 11 }, (_, i) => HEAD - L * (0.03 + 0.92 * Math.pow(i / 10, 1.1)));
  const rings = xs.map((x) => {
    const [w, h] = [half(x), top(x)];
    return [V(x, 0, -w * 0.85), V(x, 0, w * 0.85), V(x, h * 0.4, w), V(x, h * 0.86, w * 0.72), V(x, h, w * 0.24), V(x, h, -w * 0.24), V(x, h * 0.86, -w * 0.72), V(x, h * 0.4, -w)];
  });
  // 色：底は淡く、わきは黄、背は頭ほど橙色。尾は白っぽい
  const hexAt = (i, k) => {
    const u = i / xs.length;
    if (k === 0) return pale;
    if (u > 0.8) return mix(pale, 0xffffff, 0.4);
    const back = mix(orange, skin, Math.min(1, u * 4));
    return k === 4 ? mix(back, 0xfff0b0, 0.2) : k === 3 || k === 5 ? back : mix(skin, back, 0.4);
  };
  const all = [[V(HEAD, BH * 0.35, 0)], ...rings, [V(-0.5, 0.004, 0)]];
  for (let i = 0; i < all.length - 1; i++) {
    const [A, B] = [all[i], all[i + 1]];
    for (let k = 0; k < 8; k++) {
      const [a0, a1, b0, b1] = [A[k % A.length], A[(k + 1) % A.length], B[k % B.length], B[(k + 1) % B.length]];
      if (A.length > 1) out.push([a0, a1, b0, hexAt(i, k)]);
      if (B.length > 1) out.push([a1, b1, b0, hexAt(i, k)]);
    }
  }

  // ミノ：透きとおったさや（clear）→ 白い先（不透明）。中に青い組織（根元寄りは濃く、先寄りは明るい）
  const deep = mix(blue, 0x1a1a9a, 0.4);
  const bright = mix(blue, 0x6a9cff, 0.35);
  const ceras = (base, dir, len, r) => {
    const p = (t) => base.clone().addScaledVector(dir, len * t).add(V(-0.1 * len * t * t, 0, 0)); // 先は少し後ろへ流れる
    tube(clear, [[p(0), 0, sheath], [p(0.26), r * 0.88, sheath], [p(0.54), r, sheath], [p(0.8), r * 0.72, sheath]], 4);
    tube(out, [[p(0.8), r * 0.72, white], [p(1), 0, white]], 4);
    tube(out, [[p(0.13), 0, deep], [p(0.5), r * 0.72, blue], [p(0.79), 0, bright]], 3);
  };
  ROWS.forEach(([x, n, size], i) => {
    const lean = 0.3 + 0.07 * i; // 後ろの列ほど寝る
    for (const s of [-1, 1]) {
      for (let j = 0; j < n; j++) {
        const v = n > 1 ? j / (n - 1) : 0.35; // 内側 0 → 外側 1
        const th = 0.22 + 0.95 * v; // 真上からの開き
        const bx = x - 0.022 * j + (s > 0 ? 0 : 0.012); // 列は斜め後ろへ。左右で少しずらす
        const base = V(bx, top(bx) * (0.96 - 0.4 * v), s * half(bx) * (0.3 + 0.55 * v));
        const dir = V(-Math.sin(lean), Math.cos(th) * Math.cos(lean), s * Math.sin(th) * Math.cos(lean));
        ceras(base, dir, 0.17 * size * (1 - 0.16 * v), 0.027 * size * (1 - 0.1 * v));
      }
    }
  });

  // 頭：長い触角（上へ）と口の触手（斜め前へ開く）、足の前の小さな角
  for (const s of [-1, 1]) {
    const hx = HEAD - 0.075;
    const horn = (t) => V(hx + 0.06 * t, top(hx) * 0.9 + 0.24 * t, s * (half(hx) * 0.4 + 0.07 * t));
    tube(out, [[horn(0), 0.014, orange], [horn(0.3), 0.014, mix(orange, skin, 0.5)], [horn(0.65), 0.01, mix(skin, 0xfffbe8, 0.7)], [horn(1), 0, 0xfffdf4]], 4);
    const oral = (t) => V(HEAD - 0.02 + 0.13 * t, BH * 0.36 + 0.015 * t, s * (BW * 0.45 + 0.17 * t));
    tube(out, [[oral(0), 0.013, mix(skin, pale, 0.6)], [oral(0.3), 0.012, mix(pale, 0xffffff, 0.7)], [oral(0.65), 0.008, 0xfffdf6], [oral(1), 0, 0xffffff]], 4);
    tube(out, [[V(HEAD - 0.05, 0.012, s * BW * 0.7), 0.009, pale], [V(HEAD - 0.045, 0.008, s * (BW + 0.03)), 0, mix(pale, 0xffffff, 0.5)]]);
  }

  const film = tris(clear);
  film.userData.clear = true; // creatureBuilder が半透明（depthWrite: false）で描く
  film.userData.opacity = 0.2; // 中の青がよく見えるまで透かす
  const geo = tris(out);
  geo.userData.photo = true; // 写真から決めた色なので、陰影で色相を動かさない
  return [geo, film];
}
