import { V, mix, tris, band, tube } from './creatureSlug.js';

/**
 * ホクヨウウミウシ類（背のふちに枝分かれしたえらが並び、頭の前に指のような突起のある膜を広げる種）。
 * 全長1に正規化、+X が頭、y=0 が底。横から見た形は、背が平らな低いかまぼこ形（高さ／幅 ≒ 0.5）。
 *
 * シロホクヨウウミウシ（Tritonia festiva）：半透明の白い体に白い線の模様。えらの房は青く、先が淡い。
 * 触角は筒形の鞘から白い房が出る。
 * c.colors：body = 背、belly = 腹とわき、fin = えらの青。c.mark = 線の白
 */
export function tritonia(c) {
  const { body: skin, belly: pale, fin: blue } = c.colors;
  const white = c.mark ?? 0xffffff;
  const out = [];
  const [X0, L] = [0.38, 0.88];
  const prof = (x) => Math.pow(Math.sin(Math.PI * Math.pow((X0 - x) / L, 0.6)), 0.55);
  const half = (x) => 0.095 * prof(x);
  const top = (x) => 0.1 * Math.pow(prof(x), 0.7);
  // 8角の輪：底2点・わき・背のふち（白い線）・背の中央（とぎれた白い線）
  const ringAt = (x) => {
    const [w, h] = [half(x), top(x)];
    return [V(x, 0, -w * 0.8), V(x, 0, w * 0.8), V(x, h * 0.62, w), V(x, h * 0.9, w * 0.84), V(x, h, w * 0.22), V(x, h, -w * 0.22), V(x, h * 0.9, -w * 0.84), V(x, h * 0.62, -w)];
  };
  const xs = Array.from({ length: 9 }, (_, i) => X0 - L * (0.04 + 0.9 * (i / 8)));
  const rings = xs.map(ringAt);
  const side = mix(skin, pale, 0.85);
  const hexOf = (i, k) => [pale, side, white, skin, i % 2 ? white : skin, skin, white, side][k];
  band(out, [V(X0 + 0.02, 0.04, 0)], rings[0], skin);
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < 8; k++) {
      const j = (k + 1) % 8;
      out.push([rings[i][k], rings[i][j], rings[i + 1][k], hexOf(i, k)], [rings[i][j], rings[i + 1][j], rings[i + 1][k], hexOf(i, k)]);
    }
  }
  band(out, rings[rings.length - 1], [V(-0.5, 0.006, 0)], white);

  // 頭の膜：半円に広がり、ふちから指のような突起が出る
  const hub = V(X0 - 0.01, 0.06, 0);
  const rim = Array.from({ length: 9 }, (_, j) => {
    const a = ((j - 4) / 4) * 1.75;
    return V(X0 - 0.02 + 0.12 * Math.cos(a), 0.025, 0.15 * Math.sin(a));
  });
  for (let j = 0; j < 8; j++) out.push([hub, rim[j], rim[j + 1], j % 2 ? skin : mix(skin, white, 0.3)]);
  rim.forEach((p, j) => {
    const a = ((j - 4) / 4) * 1.75;
    tube(out, [[p, 0.012, white], [p.clone().add(V(0.06 * Math.cos(a), 0.012, 0.06 * Math.sin(a))), 0, mix(white, blue, 0.35)]]);
  });

  // 触角：鞘（上が開いた筒）と、その中の白い房
  for (const s of [-1, 1]) {
    const x = X0 - 0.09;
    const base = V(x, top(x) * 0.9, s * half(x) * 0.6);
    const cup = base.clone().add(V(0, 0.055, s * 0.012));
    tube(out, [[base, 0.02, skin], [cup, 0.034, mix(skin, blue, 0.35)]], 4);
    tube(out, [[cup.clone().add(V(0, -0.01, 0)), 0.022, white], [cup.clone().add(V(0.005, 0.05, s * 0.008)), 0, mix(white, 0xf0e8c0, 0.5)]], 4);
  }

  // えら：背のふちに10対。1房は3本の枝（外・前・後ろへ開く）
  const tint = mix(blue, white, 0.45);
  for (let i = 0; i < 10; i++) {
    const x = 0.2 - 0.62 * (i / 9);
    const size = 0.6 + 0.4 * Math.sin(Math.PI * (0.15 + 0.7 * (i / 9)));
    for (const s of [-1, 1]) {
      const base = V(x, top(x) * 0.88, s * half(x) * 0.86);
      [[0, 0.55, 1], [0.6, 0.5, 0.75], [-0.6, 0.5, 0.75]].forEach(([dx, dy, dz], n) => {
        const tip = base.clone().add(V(dx, dy, s * dz).normalize().multiplyScalar(0.1 * size));
        tube(out, [[base, 0.017 * size, (i + n) % 2 ? blue : tint], [tip, 0, n ? blue : tint]]);
      });
    }
  }
  return [tris(out)];
}
