import { V, mix, tris, band, tube, club } from './creatureSlug.js';

/**
 * ドーリス類（外套が体をおおい、背中に触角2本と花形のえらがある種）と、その近縁のフジタウミウシ類。
 * 全長1に正規化、+X が頭、y=0 が底。球や円柱は使わない。
 */

/**
 * サラサウミウシ（Goniobranchus tinctorius）：低いドーム形。白い背に赤い網目、外套のふちは黄色で、その内側に赤紫の点が並ぶ。
 * 触角は赤紫のこん棒形、えらは背の後ろ寄りに花のように開く。足の先が外套の後ろに少し出る。
 * c.colors：body = 網目の赤、belly = 地の白、fin = ふちの黄色。c.mark = 触角と点の赤紫
 */
export function doris(c) {
  const { body: red, belly: white, fin: yellow } = c.colors;
  const horn = c.mark ?? 0xa02a4c;
  const out = [];
  const N = 18;
  const CX = 0.04; // 外套の中心（後ろに足の先が出るぶん前へ寄せる）
  // 外套を上から見た輪郭：前がやや広い小判形（長さ 0.92 × 幅 0.42）。k は中心からの割合
  const ring = (k, y) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return V(CX + 0.46 * Math.cos(a) * k, y + (k === 1 ? 0.005 * Math.sin(a * 5) : 0), 0.21 * Math.sin(a) * (1 + 0.1 * Math.cos(a)) * k);
  });
  // 高さは型の既定（ドーム形）に、斜め横の写真の比を合わせた（高さ／幅 ≒ 0.45。イロウミウシ類は背が高め）
  const levels = [ring(1, 0.035), ring(0.965, 0.046), ring(0.8, 0.1), ring(0.63, 0.145), ring(0.45, 0.172), ring(0.25, 0.187)];
  const crown = V(CX, 0.192, 0);
  band(out, levels[0], levels[1], yellow);
  band(out, levels[1], levels[2], white);
  // 網目：赤と白を三角形ごとに塗り分ける（細かな網は面を増やさず、まだらで表す）
  const shades = [red, red, mix(red, white, 0.3), red, mix(red, white, 0.62), mix(white, red, 0.1), mix(red, white, 0.3), mix(white, red, 0.1)];
  const net = (i, row) => shades[Math.floor((Math.sin(i * 12.9898 + row * 78.233) * 43758.5453 % 1 + 1) % 1 * shades.length)];
  for (let row = 2; row < 5; row++) {
    const [A, B] = [levels[row], levels[row + 1]];
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      out.push([A[i], A[j], B[i], net(i * 2, row)], [A[j], B[j], B[i], net(i * 2 + 1, row)]);
    }
  }
  for (let i = 0; i < N; i++) out.push([levels[5][i], levels[5][(i + 1) % N], crown, net(i, 6)]);
  // 外套の裏から足へ（横から見たときに中が見えないようにふさぐ）
  band(out, levels[0], ring(0.6, 0), mix(white, 0xb8c4d0, 0.25));
  // ふちの内側に並ぶ赤紫の点（白い帯の面に貼る）
  for (let i = 0; i < N; i += 2) {
    const [a, b] = [levels[1][i].clone().lerp(levels[1][i + 1], 0.5), levels[2][i].clone().lerp(levels[2][i + 1], 0.5)];
    const w = levels[1][i + 1].clone().sub(levels[1][i]).multiplyScalar(0.14);
    const [p, q] = [a.clone().lerp(b, 0.2), a.clone().lerp(b, 0.55)];
    p.y += 0.002;
    q.y += 0.002;
    out.push([p, q.clone().add(w), q.clone().sub(w), horn]);
  }
  // 足の先
  tube(out, [[V(-0.36, 0.03, 0), 0.03, white], [V(-0.5, 0.01, 0), 0, white]], 4);

  // 触角：白い柄に赤紫のこん棒
  for (const s of [-1, 1]) {
    const base = V(0.31, 0.14, s * 0.065);
    const at = (t) => base.clone().add(V(0.035 * t, 0.15 * t, s * 0.03 * t));
    tube(out, [[at(0), 0.011, white], [at(0.3), 0.012, white], [at(0.62), 0.024, horn], [at(1), 0, horn]]);
  }
  // えら：7枚が後ろへ傾いて輪に並ぶ。白く、先は赤い
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 3) * 2.2; // 前の中央を空けた輪
    const r = V(-Math.cos(a), 0, Math.sin(a));
    const base = V(-0.25, 0.135, 0).addScaledVector(r, 0.03);
    const dir = r.clone().multiplyScalar(0.5).add(V(-0.45, 1, 0));
    club(out, base, dir, 0.115, 0.015, mix(white, red, i % 2 ? 0.18 : 0.32), mix(red, white, 0.25), 0.55);
  }
  return [tris(out)];
}

/**
 * ウデフリツノザヤウミウシ（Thecacera pacifica）：橙色のなめらかな体で、尾へ細くとがる（外套のすそは無い）。
 * 触角の先・頭の両わきの腕・えらの後ろの2本の太い突起・尾の先が黒く、その先が青い。
 * c.colors：body = 体の橙、belly = 腹の淡い橙、fin = 先端の青。c.mark = 黒
 */
export function polycera(c) {
  const { body: orange, belly: light, fin: blue } = c.colors;
  const black = c.mark ?? 0x14121c;
  const glow = mix(blue, 0xffffff, 0.35); // 突起のいちばん先は白っぽく光る青
  const out = [];
  // 体：6角の輪（底2点・わき2点・背2点）。高さは型が無いので斜めの写真から（高さ／幅 ≒ 0.85）
  const ringAt = ([x, w, h]) => [V(x, 0, -w * 0.7), V(x, 0, w * 0.7), V(x, h * 0.45, w), V(x, h, w * 0.45), V(x, h, -w * 0.45), V(x, h * 0.45, -w)];
  const stops = [[0.44, 0.08, 0.13], [0.3, 0.115, 0.195], [0.1, 0.12, 0.2], [-0.1, 0.1, 0.165], [-0.27, 0.065, 0.11], [-0.39, 0.038, 0.06], [-0.45, 0.022, 0.034]];
  const rings = stops.map(ringAt);
  const skin = (A, B, top) => {
    const n = Math.max(A.length, B.length);
    for (let k = 0; k < n; k++) {
      const hex = k === 0 ? light : top; // 底の面は淡い橙
      const [a0, a1, b0, b1] = [A[k % A.length], A[(k + 1) % A.length], B[k % B.length], B[(k + 1) % B.length]];
      if (A.length > 1) out.push([a0, a1, b0, hex]);
      if (B.length > 1) out.push([a1, b1, b0, hex]);
    }
  };
  skin([V(0.5, 0.045, 0)], rings[0], orange);
  for (let i = 0; i < rings.length - 1; i++) skin(rings[i], rings[i + 1], i === rings.length - 2 ? black : orange);
  skin(rings[rings.length - 1], [V(-0.5, 0.012, 0)], blue); // 尾の先は黒から青へ

  /** 太い突起：橙の柄 → 黒い帯 → 青い丸い先 */
  const knob = (base, dir, len, r, n) => {
    const d = dir.clone().normalize();
    const at = (t) => base.clone().addScaledVector(d, len * t);
    tube(out, [[at(0), r * 0.62, orange], [at(0.42), r * 0.8, orange], [at(0.62), r, black], [at(0.88), r * 0.78, blue], [at(1), 0, glow]], n);
  };
  for (const s of [-1, 1]) {
    // 触角：橙色で先が黒い。その外側に、鞘の黒と青の突起
    const horn = V(0.36, 0.17, s * 0.055);
    const at = (t) => horn.clone().add(V(0.03 * t, 0.18 * t, s * 0.03 * t));
    tube(out, [[at(0), 0.022, orange], [at(0.5), 0.028, orange], [at(1), 0, black]]);
    tube(out, [[V(0.345, 0.15, s * 0.09), 0.018, orange], [V(0.335, 0.19, s * 0.13), 0.024, black], [V(0.33, 0.23, s * 0.16), 0.019, blue], [V(0.328, 0.248, s * 0.172), 0, glow]]);
    // 頭の両わきの腕：外へ伸びて前へ曲がる
    tube(out, [[V(0.42, 0.07, s * 0.075), 0.019, orange], [V(0.44, 0.075, s * 0.13), 0.018, orange], [V(0.475, 0.08, s * 0.17), 0.016, black], [V(0.525, 0.085, s * 0.185), 0, blue]]);
    // えらの後ろの太い突起
    knob(V(-0.07, 0.16, s * 0.065), V(-0.35, 1, s * 0.6), 0.27, 0.058, 4);
  }
  // えら：背の中央に小さく3枚。橙に黒い筋
  for (const [dz, hex] of [[-0.035, black], [0, mix(orange, black, 0.45)], [0.035, black]]) {
    tube(out, [[V(0.04, 0.195, dz), 0.017, hex], [V(-0.01, 0.265, dz * 1.6), 0, hex]]);
  }
  return [tris(out)];
}
