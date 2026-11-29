import { V, mix, tris, band, tube } from './creatureSlug.js';

/**
 * 殻を背負う種（ベニシボリ・コンシボリガイなど。薄い卵形の殻と、殻より大きい平たい体）。全長1に正規化、+X が頭、y=0 が底。
 * 横から見た形：平たい足の上に、卵形の殻が載る（殻は輪切りにすると丸く、高さ ≒ 幅）。殻頂は後ろ。
 * 殻の柄は、殻の面に沿う細い帯で描く（殻を巻く線＝輪、縦の線＝輪と輪の間を結ぶ弧）。面の数は 600〜750 枚。
 *
 * 種ごとの形（同じ関数を値で作り分ける。位置 t は殻の前の端 0 → 殻頂 1）
 *   shell：殻の前の端の x・殻頂の x・いちばん太い所の半径 ／ ts：殻の輪切りの位置
 *   rings：殻を巻く線 [位置（ts の番号）, 太さ] ／ rows：縦の線の本数（見える範囲）
 *   zones：縦の線を引く区間 [ts の番号の並び, 弓なりの大きさ, 半本ずらすか]
 *   hw：体の半幅 ／ spots：体に白い斑を散らす
 */
const SPEC = {
  // ベニシボリ：白い殻に紅色の線。巻く線は太い2本と、前と殻頂寄りの細い2本。その間を、区間ごとにずれた弓なりの縦線が結ぶ
  benishibori: {
    shell: [0.24, -0.37, 0.2], ts: [0, 0.15, 0.32, 0.49, 0.66, 0.84, 1], rings: [[1, 0.55], [2, 1], [4, 1], [5, 0.55]], rows: 9,
    zones: [[[1, 2], 0.1, true], [[2, 3, 4], 0.16, false], [[4, 5], -0.1, true]], hw: 0.25,
  },
  // コンシボリガイ：淡い桃色の小さな殻に、赤茶色の格子（巻く線3本と、ゆるく曲がる縦線）
  konshibori: {
    shell: [0.13, -0.17, 0.105], ts: [0, 0.25, 0.5, 0.75, 1], rings: [[1, 1], [2, 1], [3, 1]], rows: 7,
    zones: [[[0, 1, 2, 3, 4], 0.07, false]], hw: 0.2, spots: true,
  },
};

/**
 * エンビノアルダガイ（Noalda sp. 2）：白く透きとおった細い体。頭に耳のような突起が2つ立ち、背中のふくらみ（外套）の窓から
 * 茶色い線にはさまれた黄褐色の殻が帯のようにのぞく。体の後ろは二またに分かれて、長くとがった尾になる。
 * 横から見た形：背中のふくらみがいちばん高く（高さ ≒ 幅）、尾は低く伸びる。
 * c.colors：body = 殻の黄褐色、belly = 体の白、fin = 尾や陰の青みのある白。c.mark = 殻の線
 */
function noalda(c) {
  const { body: shell, belly: white, fin: pale } = c.colors;
  const line = c.mark ?? 0x3a1c12;
  const out = [];
  // 体：底の平たい8角の輪（底2点・わきの下・わきの上・背2点）。頭から背中のふくらみの下まで
  const stops = [[0.47, 0.04, 0.035], [0.44, 0.065, 0.055], [0.39, 0.085, 0.072], [0.33, 0.1, 0.085], [0.26, 0.103, 0.09], [0.18, 0.1, 0.09], [0.1, 0.095, 0.086], [0.02, 0.085, 0.08], [-0.03, 0.072, 0.072], [-0.07, 0.055, 0.06]];
  const rings = stops.map(([x, w, h]) => [V(x, 0, -w), V(x, 0, w), V(x, h * 0.4, w * 1.05), V(x, h * 0.85, w * 0.8), V(x, h, w * 0.35), V(x, h, -w * 0.35), V(x, h * 0.85, -w * 0.8), V(x, h * 0.4, -w * 1.05)]);
  band(out, [V(0.5, 0.02, 0)], rings[0], white);
  for (let i = 0; i < rings.length - 1; i++) band(out, rings[i], rings[i + 1], white);
  band(out, rings[rings.length - 1], [V(-0.1, 0.03, 0)], white);
  // 背中のふくらみ：卵形。後ろ寄りに、線にはさまれた殻の帯（帯は後ろへ少し傾く）
  const hump = (x, r, hex) => [V(x, 0.112 + (0.15 - x) * 0.04, 0), r, hex];
  tube(out, [hump(0.27, 0), hump(0.25, 0.045, white), hump(0.21, 0.08, white), hump(0.15, 0.103, white), hump(0.1, 0.108, white), hump(0.072, 0.106, white), hump(0.06, 0.105, line), hump(0.02, 0.097, shell), hump(0.008, 0.092, line), hump(-0.03, 0.06, white), hump(-0.06, 0, white)], 12);
  for (const s of [-1, 1]) {
    // 尾：二またに分かれ、長くとがる
    tube(out, [[V(-0.03, 0.05, s * 0.035), 0.045, white], [V(-0.11, 0.045, s * 0.047), 0.04, white], [V(-0.2, 0.04, s * 0.06), 0.034, white], [V(-0.3, 0.034, s * 0.075), 0.026, white], [V(-0.4, 0.027, s * 0.09), 0.016, white], [V(-0.5, 0.02, s * 0.1), 0, mix(white, pale, 0.5)]], 8);
    // 頭の耳のような突起：外へ開いて立ち、先は丸い
    tube(out, [[V(0.37, 0.07, s * 0.05), 0.04, white], [V(0.36, 0.12, s * 0.075), 0.038, white], [V(0.345, 0.17, s * 0.095), 0.032, white], [V(0.325, 0.215, s * 0.108), 0.02, white], [V(0.31, 0.24, s * 0.113), 0, pale]], 5);
    // 頭の前の角（口のわきのふくらみ）
    tube(out, [[V(0.46, 0.03, s * 0.03), 0.022, white], [V(0.485, 0.025, s * 0.06), 0.014, white], [V(0.495, 0.02, s * 0.085), 0, pale]], 4);
    // 体のわきのひだ（側足）：背中のふくらみに沿って立ち上がる
    const fold = [V(0.28, 0.035, s * 0.105), V(0.2, 0.11, s * 0.122), V(0.12, 0.14, s * 0.125), V(0.05, 0.11, s * 0.115), V(0, 0.035, s * 0.09)];
    for (let i = 0; i < 4; i++) out.push([fold[i], fold[i + 1], V(0.14, 0.035, s * 0.1), i % 2 ? mix(white, pale, 0.5) : white]);
    // 目
    const eye = V(0.41, 0.07, s * 0.022);
    out.push([eye.clone().add(V(0.008, 0, 0)), eye.clone().add(V(-0.006, 0.002, 0.007)), eye.clone().add(V(-0.006, 0.002, -0.007)), 0x101014]);
  }
  return [tris(out)];
}

/** c.colors：body = 殻の地色、belly = 体、fin = 体のふち。c.mark = 殻の線 */
export function bubble(c) {
  if (c.id === 'enbinoaruda') return noalda(c);
  const S = SPEC[c.id] ?? SPEC.benishibori;
  const { body: shell, belly: flesh, fin: rim } = c.colors;
  const line = c.mark ?? 0xd83a3a;
  const white = mix(flesh, 0xffffff, 0.75);
  const out = [];
  const [xf, xa, R] = S.shell;
  const cy = R + 0.04;

  // 足：平たい小判形。ふちは波打ち、色が違う。ベニシボリは青みのある半透明、コンシボリガイは白い斑
  const N = 24;
  const plate = (k, y, wave = 0) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return V(0.5 * Math.cos(a) * k, y + wave * Math.sin(a * 5 + 1), S.hw * Math.sin(a) * (1 - 0.1 * Math.cos(a)) * k);
  });
  const levels = [plate(1, 0.02, 0.012), plate(0.93, 0.03, 0.008), plate(0.6, 0.06), plate(0.3, 0.075)];
  const deep = mix(flesh, 0x5f86a8, 0.45);
  const tones = S.spots ? [white, mix(flesh, rim, 0.4), white, white, mix(flesh, rim, 0.25)] : [deep, mix(deep, flesh, 0.5), deep];
  const tone = (i, row) => tones[(i * 3 + row * 2 + ((i * i) % 3)) % tones.length];
  band(out, levels[0], levels[1], rim);
  for (let row = 1; row < 3; row++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      out.push([levels[row][i], levels[row][j], levels[row + 1][i], tone(i * 2, row)], [levels[row][j], levels[row + 1][j], levels[row + 1][i], tone(i * 2 + 1, row)]);
    }
  }
  band(out, levels[3], [V(0, 0.08, 0)], tone(1, 3));
  band(out, levels[0], plate(0.7, 0), mix(flesh, 0x8090a0, 0.3)); // 裏

  // 頭の盾：白い板から、前へ2つ・殻の前へ2つの突起（耳のように開く）。板の上に黒い目
  const tip = mix(rim, 0xffffff, S.spots ? 0.2 : 0.6);
  const pad = (s) => [V(0.45, 0.07, s * 0.06), V(xf + 0.04, 0.1, s * 0.1)];
  out.push([pad(-1)[0], pad(1)[0], pad(1)[1], white], [pad(-1)[0], pad(1)[1], pad(-1)[1], white]);
  const lobe = (a, b, p) => {
    const q = a.clone().lerp(b, 0.5).lerp(p, 0.6);
    out.push([a, b, q, white], [a, q, p, tip], [b, q, p, tip]);
  };
  for (const s of [-1, 1]) {
    const [front, back] = pad(s);
    lobe(front, back.clone().lerp(front, 0.3), V(0.4, 0.11, s * S.hw * 0.82)); // 前の突起：横へ広がる
    lobe(back.clone().lerp(front, 0.4), V(xf + 0.02, 0.1, s * 0.02), V(xf - 0.02, cy - R * 0.35, s * R * 0.85)); // 後ろの突起：殻の前に低くかぶさる
    const eye = V(0.36, 0.088, s * 0.028);
    out.push([eye.clone().add(V(0.012, 0, 0)), eye.clone().add(V(0, 0.002, 0.01)), eye.clone().add(V(-0.012, 0.003, 0)), 0x101014], [eye.clone().add(V(0.012, 0, 0)), eye.clone().add(V(-0.012, 0.003, 0)), eye.clone().add(V(0, 0.002, -0.01)), 0x101014]);
  }

  // 殻：卵形。16角の輪のうち、体に埋まる下の2面は作らない。輪切りは ts のあいだにも1つずつ入れて、なめらかにする
  const K = 16;
  const P = K - 1; // 輪の点の数
  const radius = (t) => R * Math.pow(Math.sin(Math.PI * (0.1 + 0.84 * t)), 0.7);
  const at = (t, th, lift = 0) => V(xf + (xa - xf) * t, cy + (radius(t) + lift) * Math.cos(th), (radius(t) + lift) * Math.sin(th));
  const angle = (k) => ((k - (P - 1) / 2) / K) * Math.PI * 2; // k = 0〜14：-157.5° 〜 +157.5°
  const stations = S.ts.flatMap((t, i) => (i < S.ts.length - 1 ? [t, (t + S.ts[i + 1]) / 2] : [t])).map((t) => Array.from({ length: P }, (_, k) => at(t, angle(k))));
  const strip = (A, B, hex) => {
    for (let k = 0; k < A.length - 1; k++) out.push([A[k], A[k + 1], B[k], hex], [A[k + 1], B[k + 1], B[k], hex]);
  };
  for (let i = 0; i < stations.length - 1; i++) strip(stations[i], stations[i + 1], shell);
  for (let k = 0; k < P - 1; k++) {
    out.push([V(xf + 0.025, cy - R * 0.1, 0), stations[0][k], stations[0][k + 1], shell]);
    out.push([stations[stations.length - 1][k], stations[stations.length - 1][k + 1], V(xa - 0.045, cy + R * 0.08, 0), mix(shell, 0xf0a0b0, 0.5)]); // 殻頂は淡い桃色
  }
  // 柄：面からわずかに浮かせた細い帯
  const LIFT = 0.004;
  for (const [i, w] of S.rings) {
    const [t, dt] = [S.ts[i], 0.014 * w];
    strip(Array.from({ length: P - 2 }, (_, k) => at(t - dt, angle(k + 1), LIFT)), Array.from({ length: P - 2 }, (_, k) => at(t + dt, angle(k + 1), LIFT)), line);
  }
  const dTh = 0.03;
  const gap = (2 * 1.95) / (S.rows - 1);
  for (const [idx, bow, half] of S.zones) {
    for (let r = 0; r < S.rows - (half ? 1 : 0); r++) {
      const th = -1.95 + gap * (r + (half ? 0.5 : 0));
      const pts = idx.map((i, n) => [Math.min(0.97, Math.max(0.04, S.ts[i])), th + bow * Math.sin((Math.PI * n) / (idx.length - 1)) + (idx.length === 2 ? bow * (n - 0.5) : 0)]);
      // 殻の丸みに沿うよう、輪と輪のあいだで1回折る
      const fine = pts.flatMap((q, n) => (n < pts.length - 1 ? [q, [(q[0] + pts[n + 1][0]) / 2, (q[1] + pts[n + 1][1]) / 2]] : [q]));
      for (let n = 0; n < fine.length - 1; n++) {
        const [[t0, a0], [t1, a1]] = [fine[n], fine[n + 1]];
        out.push([at(t0, a0 - dTh, LIFT), at(t0, a0 + dTh, LIFT), at(t1, a1 + dTh, LIFT), line], [at(t0, a0 - dTh, LIFT), at(t1, a1 + dTh, LIFT), at(t1, a1 - dTh, LIFT), line]);
      }
    }
  }
  return [tris(out)];
}
