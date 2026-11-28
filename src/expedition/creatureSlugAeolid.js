import { V, mix, tris, tube, club } from './creatureSlug.js';

/**
 * ミノウミウシ類（背中にミノ＝鰓突起の束が並ぶ種）。全長1に正規化、+X が頭、y=0 が底。
 * 横から見た形は型の既定：細長く背は低い、尾は細く伸びる。ミノ1本は三角形3枚（先の色を変える種は6枚）。
 *
 * 種ごとの形（同じ関数を値で作り分ける）
 *   head：頭の先の x ／ w・h：体の半幅と高さ ／ sway・wave：体のうねり（幅と細かさ）／ stops：胴の輪の数
 *   clusters・span：ミノの束の数（片側）と、先頭と最後の束の x ／ per：1束のミノの数 ／ len・r：ミノの長さと太さ
 *   fan：束の中の開き（真上からの角度。内側〜外側）／ lean：後ろへの倒れ ／ sweep：上から見た開き（前向きが正。内側〜外側）
 *   tipAt：先の色が始まる位置（0 なら1色）
 *   oral・rhino：口の触手と触角の長さ ／ banded：触手に帯を入れる ／ stripe：背中の中央に線を入れる
 */
const SPEC = {
  // ムカデミノウミウシ：ムカデのように細長く、ゆるくうねる。束は前ほど大きい
  mukademino: { head: 0.4, w: 0.03, h: 0.03, sway: 0.04, wave: 6.2, stops: 8, clusters: 12, span: [0.33, -0.41], per: 5, len: 0.14, r: 0.012, fan: [0.35, 1.35], lean: 0.1, sweep: [0.4, -0.9], tipAt: 0, oral: 0.2, rhino: 0.09, banded: true },
  // エムラミノウミウシ：幅のある体に、後ろへ寝た太いミノの束。尾は長くとがる
  emuramino: { head: 0.36, w: 0.055, h: 0.06, sway: 0, wave: 0, stops: 8, clusters: 5, span: [0.17, -0.2], per: 6, len: 0.2, r: 0.019, fan: [0.15, 1.3], lean: 0.9, tipAt: 0.74, oral: 0.2, rhino: 0.13, stripe: true },
};

/** c.colors：body = ミノ、belly = 体、fin = 線や帯の色。c.mark = ミノの先（1色の種は触角の先） */
export function aeolid(c) {
  const S = SPEC[c.id] ?? SPEC.emuramino;
  const { body: cer, belly: skin, fin: accent } = c.colors;
  const tip = c.mark ?? 0xffffff;
  const out = [];

  // 体：6角の輪（底2点・肩2点・背の中央2点）。背の中央の細い面に線の色を塗る
  const L = S.head + 0.5;
  const prof = (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.5)), 0.6);
  const zc = (x) => S.sway * Math.sin((S.head - x) * S.wave);
  const half = (x) => S.w * prof((S.head - x) / L);
  const top = (x) => S.h * Math.pow(prof((S.head - x) / L), 0.7);
  const ringAt = (x) => {
    const [w, h, z] = [half(x), top(x), zc(x)];
    return [V(x, 0, z - w), V(x, 0, z + w), V(x, h * 0.78, z + w * 0.74), V(x, h, z + w * 0.2), V(x, h, z - w * 0.2), V(x, h * 0.78, z - w * 0.74)];
  };
  const side = mix(skin, S.stripe ? accent : cer, S.stripe ? 0.1 : 0.3);
  const line = S.stripe ? accent : mix(skin, 0xffffff, 0.5);
  const xs = Array.from({ length: S.stops }, (_, i) => S.head - L * (0.03 + 0.91 * Math.pow(i / (S.stops - 1), 1.15)));
  const rings = xs.map(ringAt);
  const nose = V(S.head, S.h * 0.3, zc(S.head));
  const tail = V(-0.5, 0.004, zc(-0.5));
  for (let k = 0; k < 6; k++) {
    const j = (k + 1) % 6;
    const hexAt = (i) => [skin, side, skin, i < 2 && S.stripe ? cer : line, skin, side][k]; // エムラミノは頭の線だけ橙色
    out.push([nose, rings[0][k], rings[0][j], hexAt(0)]);
    for (let i = 0; i < rings.length - 1; i++) out.push([rings[i][k], rings[i][j], rings[i + 1][k], hexAt(i + 1)], [rings[i][j], rings[i + 1][j], rings[i + 1][k], hexAt(i + 1)]);
    out.push([rings[rings.length - 1][k], rings[rings.length - 1][j], tail, hexAt(9)]);
  }

  // ミノの束：左右に対で並ぶ。束の中は内側ほど立ち、外側ほど寝て短い
  const pale = mix(cer, 0xffffff, 0.3);
  const deep = mix(cer, 0x000000, 0.14);
  for (let i = 0; i < S.clusters; i++) {
    const u = i / (S.clusters - 1);
    const x = S.span[0] + (S.span[1] - S.span[0]) * u;
    const size = (i === 0 ? 0.8 : 1) * (1 - 0.55 * Math.pow(u, 1.3));
    for (const s of [-1, 1]) {
      for (let j = 0; j < S.per; j++) {
        const v = j / (S.per - 1);
        const th = S.fan[0] + (S.fan[1] - S.fan[0]) * v;
        const bx = x - (j % 2) * S.r * 1.6;
        const base = V(bx, top(bx) * (0.95 - 0.3 * v), zc(bx) + s * half(bx) * (0.3 + 0.5 * v));
        const psi = S.sweep ? S.sweep[0] + (S.sweep[1] - S.sweep[0]) * v : 0;
        const [fwd, side2] = [-Math.sin(S.lean), Math.sin(th) * Math.cos(S.lean)];
        const dir = V(fwd * Math.cos(psi) + side2 * Math.sin(psi), Math.cos(th) * Math.cos(S.lean), s * (side2 * Math.cos(psi) - fwd * Math.sin(psi)));
        const len = S.len * size * (1 - 0.28 * v);
        const hex = (i + j) % 2 ? cer : S.tipAt ? deep : pale;
        if (S.tipAt) club(out, base, dir, len, S.r * size, hex, tip, S.tipAt);
        else tube(out, [[base, S.r * (0.6 + 0.4 * size), hex], [base.clone().addScaledVector(dir, len), 0, hex]]);
      }
    }
  }

  // 頭：触角（上向き）と口の触手（前へ開く）
  for (const s of [-1, 1]) {
    const hx = S.head - 0.07;
    const horn = V(hx, top(hx) * 0.9, zc(hx) + s * half(hx) * 0.45);
    const hornTip = horn.clone().add(V(0.02, S.rhino, s * S.rhino * 0.3));
    const mouth = V(S.head - 0.02, S.h * 0.35, zc(S.head) + s * S.w * 0.5);
    const reach = V(S.oral * 0.62, S.oral * 0.1, s * S.oral * 0.78);
    const at = (t) => mouth.clone().addScaledVector(reach, t);
    if (S.banded) {
      // 白い触手に紫の帯、触角は紫で先が白い
      tube(out, [[horn, 0.011, accent], [horn.clone().lerp(hornTip, 0.6), 0.011, accent], [hornTip, 0, tip]]);
      tube(out, [[at(0), 0.012, skin], [at(0.3), 0.011, skin], [at(0.5), 0.009, accent], [at(0.75), 0.007, skin], [at(1), 0, accent]]);
    } else {
      // 青白い触角と触手、足の前の角も小さく伸びる
      const blue = mix(skin, accent, 0.22);
      tube(out, [[horn, 0.013, skin], [horn.clone().lerp(hornTip, 0.45), 0.012, skin], [hornTip, 0, blue]]);
      tube(out, [[at(0), 0.014, skin], [at(0.5), 0.01, blue], [at(1), 0, blue]]);
      tube(out, [[V(S.head - 0.05, 0.012, s * S.w * 0.7), 0.01, skin], [V(S.head - 0.03, 0.006, s * (S.w + 0.07)), 0, blue]]);
    }
  }
  return [tris(out)];
}

/**
 * アオミノウミウシ（Glaucus atlanticus）：海面に腹を上にして浮かぶ。細く平たい体から3対の腕が出て、その先に指のようなミノが扇に開く。
 * 上の面（腹）は濃い青に銀色の帯、下の面（背）は銀色。ミノは水平に広がる（浮くので、型の「背は低い」より更に平たい）。
 * c.colors：body = 濃い青、belly = 下の面の銀色、fin = 腕と明るい青。c.mark = 腹の中央の銀色の帯
 */
export function glaucus(c) {
  const { body: navy, belly: silver, fin: blue } = c.colors;
  const stripe = c.mark ?? 0xe8ecf0;
  const out = [];
  const H = 0.03; // 体の厚みの半分
  // 6角の輪：左・下2点・右・上2点
  const rings = [[0.42, 0.045], [0.3, 0.06], [0.1, 0.055], [-0.1, 0.04], [-0.3, 0.02]].map(([x, w]) => {
    const h = H * (w / 0.06);
    return [V(x, H, -w), V(x, H - h, -w * 0.4), V(x, H - h, w * 0.4), V(x, H, w), V(x, H + h, w * 0.4), V(x, H + h, -w * 0.4)];
  });
  const all = [[V(0.48, H, 0)], ...rings, [V(-0.5, H, 0)]];
  const hexes = [silver, silver, silver, navy, stripe, navy];
  for (let i = 0; i < all.length - 1; i++) {
    const [A, B] = [all[i], all[i + 1]];
    for (let k = 0; k < 6; k++) {
      const [a0, a1, b0, b1] = [A[k % A.length], A[(k + 1) % A.length], B[k % B.length], B[(k + 1) % B.length]];
      if (A.length > 1) out.push([a0, a1, b0, hexes[k]]);
      if (B.length > 1) out.push([a1, b1, b0, hexes[k]]);
    }
  }
  // 腕：[x, 腕の長さ, ミノの数, いちばん長いミノ]。前の対ほど大きい
  for (const [x, reach, n, len] of [[0.24, 0.13, 8, 0.36], [0.02, 0.09, 7, 0.24], [-0.17, 0.05, 5, 0.14]]) {
    for (const s of [-1, 1]) {
      const hub = V(x - 0.02, H, s * (0.05 + reach));
      tube(out, [[V(x, H, s * 0.035), 0.024, blue], [hub, 0.022, mix(blue, silver, 0.25)]]);
      for (let j = 0; j < n; j++) {
        const v = j / (n - 1);
        const psi = 1.15 - 2.75 * v; // 前向きから後ろ向きへ開く
        const reachOf = len * (0.45 + 0.55 * Math.sin(Math.PI * (0.12 + 0.76 * v)));
        const dir = V(Math.sin(psi), 0.06 * Math.sin(v * 9), s * Math.cos(psi));
        tube(out, [[hub, 0.018, j % 2 ? navy : blue], [hub.clone().addScaledVector(dir, reachOf), 0, navy]]);
      }
    }
  }
  for (const s of [-1, 1]) tube(out, [[V(0.45, H, s * 0.02), 0.01, navy], [V(0.5, H, s * 0.055), 0, navy]]); // 口の触手
  return [tris(out)];
}
