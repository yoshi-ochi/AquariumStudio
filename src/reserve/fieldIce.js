/**
 * 南極の氷原の氷と雪（f.polar の陸域）。地面の形（iceDeck。fieldTerrain.js の deck の代わり）と、その色（ICE_GLSL。fieldLand.js が使う）。
 *   雪原  風が作る吹きだまりのうねり（iceRelief。生き物の足の高さにも使う）と、風下へ伸びる畝（サスツルギ。色だけ）
 *   棚氷  暮らす範囲の外を囲む氷の崖。張り出しと入り込み・縦の割れ目・積もった雪の層・すその崩れた雪
 *   営巣地 f.land.nests の所は、ペンギンの糞で赤茶けた地面になる
 * 生き物が歩く範囲（±r）の高さは 0.3m ほどの差におさめる（lifeShore.js の足場の平らさの確かめを通るように）
 */
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (i, j) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** なめらかな乱数（0〜1） */
export function noise2(x, z) {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - j].map((t) => t * t * (3 - 2 * t));
  const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
  return a + (hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u - a) * v;
}

/** 雪原のうねり（m。水ぎわでは 0）。暮らす範囲でも外でも同じ式 */
export function iceRelief(f) {
  const { x0 } = f.land;
  return (x, z) => {
    const inland = smooth(x0 + 0.6, x0 + 4, x);
    if (inland <= 0) return 0;
    return inland * (0.13 * Math.sin(x * 0.52 + Math.sin(z * 0.31) * 1.7) + 0.09 * Math.sin(z * 0.74 - x * 0.25 + 1.1) + 0.05 * Math.sin(x * 1.4 + z * 1.05) + 0.06);
  };
}

/** 高さ（m。水面は f.depth） */
export function iceDeck(f) {
  const { r, x0, rise, back, slope } = f.land;
  const top = f.depth + rise;
  const relief = iceRelief(f);
  return (x, z) => {
    const wide = smooth(r, r + 8, Math.abs(z));
    // 水ぎわの縁は欠けて出入りする。暮らす範囲では、生き物が上がる縁（x0）より沖へ 0.5m まで
    const chip = 0.42 * noise2(z * 0.6, 3) ** 1.5 + 0.1 * noise2(z * 1.4, 8);
    const coast = x0 - chip * (1 - wide) + (Math.sin(z * 0.16) * 3.5 + (noise2(z * 0.5, 5) - 0.5) * 3) * wide;
    const on = smooth(coast - slope, coast, x);
    if (on <= 0) return 0;
    // 崖：まわりに沿った張り出し（柱）と入り込み。範囲の内側へは出ない
    const a = Math.atan2(z, x) * 20;
    const bay = 4.2 * noise2(a * 0.13, 1) ** 2 + 1.7 * Math.abs(noise2(a * 0.42, 2) * 2 - 1) + 0.4 * noise2(a * 1.7, 4);
    const out = Math.max(x, Math.abs(z)) - r - 0.8 - bay;
    const tall = back * (0.66 + 0.5 * noise2(a * 0.12, 9));
    const foot = 0.75 * smooth(-3.4, 0, out) * (0.5 + noise2(a * 0.8, 6)); // すそに崩れて積もった雪
    const wall = tall * (0.8 * smooth(0, 0.9, out) + 0.2 * smooth(1.2, 7, out));
    const dune = (noise2(x * 0.12, z * 0.12) * 1.5 + noise2(x * 0.3, z * 0.3) * 0.5) * smooth(2, 10, out) + 3 * smooth(14, 60, out);
    return on * (top + relief(x, z) + foot * (1 - smooth(0, 0.9, out)) + wall + dune);
  };
}

/** 地面の格子に足す線 { x, z }（崖と水ぎわのまわりを細かくする） */
export function iceLines(f) {
  const { r, x0 } = f.land;
  const run = (a, b, gap) => Array.from({ length: Math.ceil((b - a) / gap) }, (_, i) => a + i * gap);
  const wall = run(r - 2.4, r + 6, 0.38);
  return { x: [...wall, ...run(x0 - 1.5, x0 + 0.5, 0.18)], z: [...wall, ...wall.map((v) => -v), ...run(-r + 2.4, r - 2.4, 0.6)] };
}

/** 営巣地 [x, z, 半径, 濃さ] を4つまで */
export const nestsOf = (f) => Array.from({ length: 4 }, (_, i) => f.land?.nests?.[i] ?? [0, 0, 1, 0]).flat();

/**
 * 雪と氷の色。iceLand(位置, 面の向き, 水面からの高さ, 目までの距離)。
 * 光の当たる雪は暖かい白、陰は空の青。氷の壁は、古い層ほど青く、割れ目の奥は濃い青
 */
export const ICE_GLSL = `uniform vec3 uSun; uniform vec4 uNest[4];
  float ihash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec3 inoise(vec2 p) { // 値と、x・y の傾き
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f), d = 6.0 * f * (1.0 - f);
    float a = ihash(i), b = ihash(i + vec2(1, 0)), c = ihash(i + vec2(0, 1)), e = ihash(i + 1.0), k = a - b - c + e;
    return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, d * vec2(b - a + k * u.y, c - a + k * u.x));
  }
  vec3 iceLand(vec3 W, vec3 N, float h, float dist) {
    vec2 p = W.xz;
    vec2 w = vec2(p.x * 0.94 + p.y * 0.34, p.y * 0.94 - p.x * 0.34); // 風の向き
    float near = 1.0 - smoothstep(10.0, 55.0, dist);
    float flat_ = smoothstep(0.55, 0.9, N.y);
    vec3 a = inoise(w * vec2(0.34, 1.15));
    vec3 b = inoise(w * vec2(1.2, 4.6) + a.x * 2.0);
    vec3 c = inoise(w * vec2(5.0, 11.0));
    vec2 g = a.yz * vec2(0.34, 1.15) * 0.26 + b.yz * vec2(1.2, 4.6) * 0.045 * near + c.yz * vec2(5.0, 11.0) * 0.006 * near;
    vec3 n = normalize(N - vec3(g.x * 0.94 - g.y * 0.34, 0.0, g.x * 0.34 + g.y * 0.94) * flat_);
    float lit = smoothstep(0.02, 0.86, dot(n, uSun));
    vec3 col = mix(vec3(0.30, 0.47, 0.74), vec3(0.98, 0.955, 0.91), lit);
    // 風が雪を飛ばした、硬く青い氷の肌
    float bare = smoothstep(0.62, 0.8, inoise(p * 0.19 + 4.0).x + (b.x - 0.5) * 0.18) * flat_;
    col = mix(col, mix(vec3(0.24, 0.50, 0.70), vec3(0.62, 0.83, 0.92), lit * 0.8 + c.x * 0.2), bare * 0.6);
    // 雪の粒のきらめき
    float s = ihash(floor(p * 42.0));
    col += step(0.9965, s) * near * lit * 0.35 * smoothstep(14.0, 3.0, dist);
    // 営巣地：糞で赤茶けた地面
    float nest = 0.0;
    for (int i = 0; i < 4; i++) nest = max(nest, uNest[i].w * smoothstep(1.0, 0.35, distance(p, uNest[i].xy) / uNest[i].z + (a.x - 0.5) * 0.7 + (b.x - 0.5) * 0.35));
    col = mix(col, mix(vec3(0.60, 0.43, 0.36), vec3(0.80, 0.70, 0.62), b.x * 0.6 + c.x * 0.4) * (0.6 + 0.4 * lit), nest * flat_ * 0.82);
    // 氷の壁
    float wall = 1.0 - smoothstep(0.3, 0.72, N.y);
    if (wall > 0.0) {
      float t = atan(p.y, p.x) * 20.0;
      vec3 q = inoise(vec2(t * 0.5, h * 0.35));
      float band = sin(h * 5.2 + q.x * 5.0 + sin(t * 0.21) * 2.0) * 0.5 + 0.5; // 積もった雪の層
      float fine = sin(h * 17.0 + q.x * 9.0) * 0.5 + 0.5;
      vec3 rib = inoise(vec2(t * 1.3 + q.x * 1.6, h * 0.2));
      // 縦の割れ目：雑音の等高線を、太さのそろった細い筋にする（上ほど開く）。ある所とない所がある
      vec3 k = inoise(vec2(t * 0.34 + 11.0, h * 0.07 + 2.0) + 0.05 * inoise(vec2(t * 0.8, h * 1.9)).x);
      float crack = 1.0 - smoothstep(0.0, 0.03 + 0.012 * max(h, 0.0), abs(k.x - 0.5) / max(length(k.yz * vec2(0.34, 0.07)), 0.05));
      crack *= smoothstep(0.52, 0.72, inoise(vec2(t * 0.23 + 5.0, h * 0.2)).x);
      // 古い氷ほど（下ほど）青く、ところどころ気泡の抜けた濃い青の帯が入る
      vec3 ice = mix(vec3(0.20, 0.52, 0.72), vec3(0.66, 0.84, 0.92), smoothstep(-1.0, 6.5, h + q.x * 3.5));
      ice = mix(ice, vec3(0.86, 0.93, 0.96), 0.12 + 0.22 * band + 0.08 * fine * near);
      ice = mix(ice, vec3(0.10, 0.38, 0.62), 0.5 * smoothstep(0.66, 0.8, inoise(vec2(t * 0.16 + 3.0, h * 0.42 + t * 0.05)).x));
      ice = mix(ice, vec3(0.04, 0.20, 0.38), crack * 0.85);
      // 面の向きと、柱のような縦のふくらみの陰影
      ice *= 0.42 + 0.66 * smoothstep(-0.55, 0.85, dot(N, uSun) + rib.y * 0.22);
      ice += vec3(0.0, 0.035, 0.07) * (1.0 - lit); // 陰でも中を通った青い光が残る
      col = mix(col, ice, wall);
    }
    return col;
  }`;
