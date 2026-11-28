import { V, mix, tris, band, club } from './creatureSlug.js';

/**
 * 殻を背負う種（ベニシボリ・コンシボリガイなど。薄い卵形の殻と、殻より大きい平たい体）。全長1に正規化、+X が頭、y=0 が底。
 * 横から見た形：平たい足の上に、卵形の殻が載る（殻の高さ ≒ 殻の幅）。
 *
 * 種ごとの形（同じ関数を値で作り分ける）
 *   shell：殻の前の端の x・後ろ（殻頂）の x・いちばん太い所の半径 ／ spiral：殻を巻く線の位置（前 0 → 後ろ 1）
 *   zig：縦の線を帯ごとにずらす角度（ジグザグ）／ hw：体の半幅 ／ spots：体に白い斑を散らす
 */
const SPEC = {
  // ベニシボリ：白い殻に紅色の線（巻く線2本と、その間のジグザグの線）。体は半透明の白で、ふちが青く光る
  benishibori: { shell: [0.22, -0.3, 0.15], spiral: [0.3, 0.63], zig: 0.16, hw: 0.3 },
  // コンシボリガイ：小さめの殻に赤茶色の格子の線。体は白い斑があり、ふちは青
  konshibori: { shell: [0.14, -0.2, 0.125], spiral: [0.24, 0.5, 0.76], zig: 0, hw: 0.25, spots: true },
};

/** c.colors：body = 殻の地色、belly = 体、fin = 体のふち。c.mark = 殻の線 */
export function bubble(c) {
  const S = SPEC[c.id] ?? SPEC.benishibori;
  const { body: shell, belly: flesh, fin: rim } = c.colors;
  const line = c.mark ?? 0xd83a3a;
  const out = [];

  // 体：平たい小判形。ふちは波打ち、色が違う
  const N = 14;
  const plate = (k, y, wave = 0) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return V(0.5 * Math.cos(a) * k, y + wave * Math.sin(a * 5 + 1), S.hw * Math.sin(a) * (1 - 0.12 * Math.cos(a)) * k);
  });
  const levels = [plate(1, 0.022, 0.014), plate(0.88, 0.035, 0.008), plate(0.55, 0.062), plate(0.28, 0.08)];
  const tones = S.spots ? [flesh, 0xffffff, mix(flesh, rim, 0.25), 0xffffff, flesh] : [flesh, mix(flesh, 0xffffff, 0.4), flesh];
  const tone = (i, row) => tones[(i * 3 + row * 2 + ((i * i) % 3)) % tones.length];
  band(out, levels[0], levels[1], rim);
  for (let row = 1; row < 3; row++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      out.push([levels[row][i], levels[row][j], levels[row + 1][i], tone(i * 2, row)], [levels[row][j], levels[row + 1][j], levels[row + 1][i], tone(i * 2 + 1, row)]);
    }
  }
  band(out, levels[3], [V(0, 0.085, 0)], flesh);
  band(out, levels[0], plate(0.7, 0), mix(flesh, 0x8090a0, 0.3)); // 裏

  // 頭の盾の突起：前に2つ、殻の前に2つ（耳のように立つ）。先はふちの色
  const [xf, xa, R] = S.shell;
  const [pale, edge] = [mix(flesh, 0xffffff, 0.5), mix(rim, 0xffffff, 0.35)];
  for (const s of [-1, 1]) {
    club(out, V(0.36, 0.05, s * 0.1), V(0.8, 0.55, s * 0.6), 0.14, 0.05, pale, edge, 0.62);
    club(out, V(xf + 0.06, 0.07, s * 0.1), V(-0.5, 0.8, s * 0.6), 0.15, 0.055, pale, edge, 0.62);
  }

  // 殻：卵形。16角の輪（広い面と細い面が交互。細い面が縦の線になる）を、巻く線の所で細い帯に分ける
  const cy = R * 0.92 + 0.07;
  const radius = (t) => R * Math.pow(Math.sin(Math.PI * (0.08 + 0.87 * t)), 0.8);
  const [thin, wide] = [0.07, (Math.PI * 2) / 8 - 0.07];
  const ringAt = (t, twist) => Array.from({ length: 16 }, (_, k) => {
    const a = twist + Math.floor(k / 2) * (wide + thin) + (k % 2) * wide;
    return V(xf + (xa - xf) * t, cy + radius(t) * Math.cos(a), radius(t) * Math.sin(a));
  });
  const ts = [0, ...S.spiral.flatMap((p) => [p - 0.018, p + 0.018]), 1];
  const stations = ts.map((t, i) => ringAt(t, (Math.ceil(i / 2) % 2 ? 1 : -1) * S.zig));
  band(out, [V(xf + 0.03, cy - R * 0.1, 0)], stations[0], shell);
  for (let i = 0; i < stations.length - 1; i++) {
    for (let k = 0; k < 16; k++) {
      const j = (k + 1) % 16;
      const hex = i % 2 || k % 2 ? line : shell; // 奇数の帯は巻く線、細い面は縦の線
      out.push([stations[i][k], stations[i][j], stations[i + 1][k], hex], [stations[i][j], stations[i + 1][j], stations[i + 1][k], hex]);
    }
  }
  band(out, stations[stations.length - 1], [V(xa - 0.035, cy + R * 0.05, 0)], shell);
  return [tris(out)];
}
