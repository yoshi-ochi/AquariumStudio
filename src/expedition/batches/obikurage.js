import * as THREE from 'three';
import { mix, smooth } from '../creatureKit.js';
import { V, Faces, hash3, thread } from '../creatureJellyKit.js';

/**
 * オビクラゲ（Cestum veneris）。参照なし型（写真をなぞらない）。帯の長さを1、長い向きが X、反口側（くし板の縁）が +Y。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | 長さ・高さ | 長さ 1.5m まで、高さ（帯の幅）は約 8cm | en.wikipedia「Cestum」（長さ）、encyclopedia.com「Ctenophora」（8cm。検索の要旨） |
 * | 体形 | 触手の面でひどく平たい帯。反口側の縁はゆるい弓形 | Naturalis「Zooplankton of the South Atlantic Ocean」 |
 * | くし板 | 長い列が4本、反口側の縁の全長に沿う。短い列が4本、平衡器のすぐ脇 | Naturalis、Australian Faunal Directory |
 * | 触手 | 小さな枝のある触手が、口側の縁に沿って2列に密に並ぶ | Naturalis |
 * | 口・平衡器 | 口側の縁の中央に口、反口側の中央に平衡器 | △Gemini（Naturalis の「平衡器の脇から列が始まる」と合う） |
 * | 水管 | くし板の下の管、帯の中央を両端へ走る管、口側の縁の管 | Australian Faunal Directory、△Gemini |
 * | 色 | 若いうちは透明、育つと紫を帯び、青緑〜群青の蛍光 | Naturalis |
 * | 泳ぎ | 口側を前にしてくし板で進み、筋肉で体をくねらせる | en.wikipedia |
 * | 厚さ（高さの約1/6）・端の丸み・触手の長さ | — | 推定 |
 */
const H = 0.042; // 帯の高さの半分（長さ1に対して高さ 0.084）
const T = 0.0075; // 厚さの半分

/** 帯の芯：わずかに弓なり・うねりを持たせる（くねりは頂点シェーダーの mode 0 が足す） */
const midY = (x) => 0.02 * Math.cos(x * 2.6) - 0.01 + 0.006 * Math.sin(x * 9);
const midZ = (x) => 0.022 * Math.sin(x * 7.5 + 0.6);
/** 端は幅広く丸い */
const round = (x) => Math.max(0, 1 - Math.abs(x * 2) ** 9) ** 0.5;
/** 帯の面の点。v は口側 −1 〜 反口側 +1、side は表裏 ±1、lift は面から浮かせる量 */
function at(x, v, side = 1, lift = 0) {
  const h = H * round(x) * (1 + 0.16 * Math.exp(-((x / 0.05) ** 2)) * (v < 0 ? 1 : -0.7)); // 中央は口側が張り出し、反口側は平衡器の所でくぼむ
  const t = T * (1 - 0.86 * Math.abs(v) ** 3) * (0.35 + 0.65 * round(x)) * (1 + 0.9 * Math.exp(-((x / 0.035) ** 2)));
  return V(x, midY(x) + v * h, midZ(x) + side * (t + lift));
}

const HUES = [0xff5a6a, 0xffa040, 0xf6ec50, 0x50e87a, 0x38c8f0, 0x5a78ff, 0xc060f0];
/** 虹色：くし板の列に沿って、色が流れるように変わる */
const rainbow = (u) => { const k = (((u % 1) + 1) % 1) * HUES.length; const i = Math.floor(k); return mix(HUES[i], HUES[(i + 1) % HUES.length], k - i); };

export function obikurage(c) {
  const { body, belly, fin } = c.colors;
  const white = 0xffffff;
  const violet = 0x9a86e0;
  const [glass, f, glow] = [new Faces(), new Faces(), new Faces()];

  // ---- 帯の体（透ける）：表と裏の面。両端ほど細かく分ける ----
  const NX = 46;
  const xs = Array.from({ length: NX + 1 }, (_, i) => { const u = (i / NX) * 2 - 1; return 0.5 * Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.35) * 0.9995; });
  const vs = [-1, -0.8, -0.35, 0.25, 0.75, 1];
  const tone = (i, j, e) => { const v = (vs[j] + vs[j + 1]) / 2; return mix(mix(body, fin, 0.35 + 0.3 * hash3(i, j, e)), Math.abs(v) > 0.7 ? violet : belly, Math.abs(v) > 0.7 ? 0.35 : 0.3); };
  for (const side of [-1, 1]) for (let i = 0; i < NX; i++) for (let j = 0; j < vs.length - 1; j++) {
    const [a, b, p, d] = [at(xs[i], vs[j], side), at(xs[i + 1], vs[j], side), at(xs[i], vs[j + 1], side), at(xs[i + 1], vs[j + 1], side)];
    const put = (q, h) => (side > 0 ? glass.tri(q[0], q[1], q[2], h) : glass.tri(q[0], q[2], q[1], h));
    if ((i + j) % 2) { put([a, b, p], tone(i, j, side)); put([b, d, p], tone(i, j, side + 3)); } else { put([a, b, d], tone(i, j, side)); put([a, d, p], tone(i, j, side + 3)); }
  }

  // ---- 細い線：縁と水管（どちらの面からも見えるよう、表と裏に置く） ----
  const line = (x0, x1, v, w, hex, n = 26) => {
    for (const side of [-1, 1]) for (let k = 0; k < n; k++) {
      const [xa, xb] = [x0 + ((x1 - x0) * k) / n, x0 + ((x1 - x0) * (k + 1)) / n];
      const [a, b, p, d] = [at(xa, v(xa) - w, side, 0.0006), at(xb, v(xb) - w, side, 0.0006), at(xa, v(xa) + w, side, 0.0006), at(xb, v(xb) + w, side, 0.0006)];
      const o = V(0, 0, side);
      f.tri(a, b, p, hex, o);
      f.tri(b, d, p, hex, o);
    }
  };
  const canal = mix(fin, white, 0.35);
  line(-0.496, 0.496, () => 0.955, 0.03, mix(violet, white, 0.5), 40); // 反口側の縁
  line(-0.496, 0.496, () => -0.955, 0.04, mix(violet, white, 0.6), 40); // 口側の縁（管と触手の溝）
  for (const s of [-1, 1]) line(s * 0.02, s * 0.485, (x) => 0.02 + 0.3 * (1 - smooth(0.02, 0.1, Math.abs(x))), 0.028, canal, 20); // 帯の中央の管

  // ---- くし板：反口側の縁に沿う4本の長い列（表裏 × 左右）と、平衡器の脇の短い4本 ----
  const comb = (x, v0, v1, side, w, u, k) => {
    const o = V(0, 0, side);
    const q = [at(x - w, v0, side, 0.0012), at(x + w, v0, side, 0.0012), at(x - w * 0.8, v1, side, 0.0034), at(x + w * 0.8, v1, side, 0.0034)];
    const hue = rainbow(u);
    const hex = mix(hue, white, 0.12 + 0.3 * hash3(k, side, 1));
    f.tri(q[0], q[1], q[2], hex, o);
    f.tri(q[1], q[3], q[2], mix(hex, white, 0.18), o);
    // きらめき：同じ所に光の面を重ねる（暗い水槽ほど目立つ）
    const lit = mix(hue, 0x000000, 0.62);
    const g = q.map((p) => p.clone().add(V(0, 0, side * 0.0012)));
    glow.tri(g[0], g[1], g[2], lit, o);
    glow.tri(g[1], g[3], g[2], lit, o);
  };
  const NC = 64;
  for (const side of [-1, 1]) for (const s of [-1, 1]) {
    for (let k = 0; k < NC; k++) { const x = s * (0.03 + (0.455 * k) / (NC - 1)); comb(x, 0.6, 0.9, side, 0.0024, k / 21 + side * 0.12 + s * 0.2, k); }
    for (let k = 0; k < 4; k++) comb(s * (0.007 + k * 0.0055), 0.42 + k * 0.02, 0.66 + k * 0.02, side, 0.0018, k / 6 + 0.4, k + 90);
  }

  // ---- 口・咽頭・胃と、平衡器 ----
  const pale = mix(belly, white, 0.5);
  for (const side of [-1, 1]) {
    const o = V(0, 0, side);
    const rows = [[-1.0, 0.02], [-0.8, 0.013], [-0.2, 0.011], [0.25, 0.006], [0.45, 0.009], [0.62, 0.003]].map(([v, w]) => [at(-w, v, side, 0.0008), at(w, v, side, 0.0008)]);
    for (let k = 0; k < rows.length - 1; k++) {
      const [[a, b], [p, d]] = [rows[k], rows[k + 1]];
      const hex = mix(k === 0 ? mix(violet, white, 0.45) : pale, fin, 0.25 * (k % 2));
      f.tri(a, b, p, hex, o);
      f.tri(b, d, p, mix(hex, white, 0.25), o);
    }
  }
  const s0 = new THREE.IcosahedronGeometry(0.0075, 0).toNonIndexed().translate(0, at(0, 0.98).y + 0.002, midZ(0)); // 平衡器
  const sp = s0.attributes.position;
  for (let i = 0; i < sp.count; i += 3) f.tri(...[0, 1, 2].map((k) => V(sp.getX(i + k), sp.getY(i + k), sp.getZ(i + k))), mix(0xf2e2b0, white, 0.3 * hash3(i, 1, 1)));

  // ---- 触手：口側の縁の2列の溝から出て、体の面を反口側へなびく細い糸 ----
  const NT = 62;
  for (const side of [-1, 1]) for (let i = 0; i < NT; i++) {
    const x = ((i + 0.5 + 0.5 * hash3(i, side, 1)) / (NT + 0.5) - 0.5) * 0.965;
    if (Math.abs(x) < 0.022) continue;
    const top = -0.94 + 0.55 + 0.42 * hash3(i, side, 2);
    const lean = -0.012 * (0.5 + hash3(i, side, 3));
    thread(f, (t) => at(x + lean * t * t, -0.94 + (top + 0.94) * t, side, 0.001 + 0.004 * Math.sin(t * Math.PI * 0.8)), { n: 3, w: (t) => 0.0009 * (1 - 0.5 * t), twist: 0, ph: 0, hex: () => mix(belly, white, 0.5) });
  }

  const [g, o, l] = [glass.build(true), f.build(true), glow.build(true)];
  g.userData.clear = true;
  g.userData.opacity = 0.34;
  l.userData.glow = true;
  for (const p of [g, o]) p.userData.photo = true;
  return { parts: [o, g, l], mode: 0 };
}
