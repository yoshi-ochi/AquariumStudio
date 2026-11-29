import * as THREE from 'three';
import { V, mix, tris, band, tube, gem } from './creatureSlug.js';

/**
 * ウロコウミウシ類（嚢舌類。風船のようにふくらんだ、うろこ形の大きな背側突起を背負う種）。全長1に正規化、+X が頭、y=0 が底。
 * 横から見た形：体は細長く平たい。突起は体より高く立ち、外と後ろへ傾く。面の数は約1200枚（模様の細かい種）。
 * 突起は前後に平たく、幅の広い向きが体の軸と直角になる（広い面が前と後ろを向き、左右の突起が花びらのように開く）。
 *
 * カノコウロコウミウシ（Cyerce kikutarobabai）：淡い黄白色の体に、卵形の突起が7対。突起は根元側が透きとおり（白い斑がある）、
 * 先側は濃い赤紫で、黄橙色の斑が鹿の子模様に散る。ふちに黄橙色の線。頭・触角・口の触手は赤紫を帯び、触角は長く、先半分が二またに分かれる。
 * 足は体より幅が広い。わきの低い所には、赤紫に黄橙の帯のある小さな突起が並ぶ。
 * c.colors：body = 突起の赤紫、belly = 体と突起の根元の白、fin = 斑とふちの黄橙。c.mark = 頭・触角の赤紫
 */

/**
 * うろこ形の突起。base から dir へ len 伸びる卵形（幅 2R、厚みはその 0.45 倍の6角）。face は表（広い面）の向き。
 * 根元側は半透明（clear に入れる）で白い斑、先側は赤紫に黄橙の斑。外側のふちに黄橙の線
 */
function scale(out, clear, base, dir, face, len, R, [maroon, white, orange]) {
  const d = dir.clone().normalize();
  const w = new THREE.Vector3().crossVectors(d, face).normalize();
  const f = new THREE.Vector3().crossVectors(w, d).normalize();
  const ring = (t, r) => Array.from({ length: 6 }, (_, k) => base.clone().addScaledVector(d, len * t).addScaledVector(w, r * Math.cos(k * 1.0472)).addScaledVector(f, r * 0.45 * Math.sin(k * 1.0472)));
  const [r1, r2, r3] = [ring(0.25, R * 0.72), ring(0.55, R), ring(0.83, R * 0.7)];
  const tip = base.clone().addScaledVector(d, len);
  band(clear, [base], r1, white);
  band(clear, r1, r2, white);
  band(out, r2, r3, maroon);
  band(out, r3, [tip], mix(maroon, 0x200010, 0.25));
  // 面 k（輪 A・B のあいだ）の上の、ひし形の斑
  const spot = (A, B, k, t, size, hex) => {
    const [a0, a1, b0, b1] = [A[k], A[(k + 1) % 6], B[k % B.length], B[(k + 1) % B.length]];
    const o = a0.clone().lerp(a1, 0.5).lerp(b0.clone().lerp(b1, 0.5), t);
    const n = o.clone().sub(base.clone().addScaledVector(d, d.dot(o.clone().sub(base)))).normalize(); // 軸から外へ
    o.addScaledVector(n, 0.004);
    const [du, dt] = [a1.clone().sub(a0).multiplyScalar(size * 0.45), d.clone().multiplyScalar(len * size * 0.13)];
    out.push([o.clone().add(du), o.clone().add(dt), o.clone().sub(du), hex], [o.clone().sub(du), o.clone().sub(dt), o.clone().add(du), hex]);
  };
  for (let k = 0; k < 6; k++) spot(r2, r3, k, k % 2 ? 0.3 : 0.6, 0.58, orange); // 赤紫の所に、互い違いの黄橙の斑
  for (const k of [1, 4]) spot(r2, r3, k, 0.8, 0.5, orange); // 広い面にはもう1つ
  spot(r3, [tip], 1, 0.4, 0.5, orange);
  spot(r3, [tip], 4, 0.4, 0.5, orange);
  for (const k of [1, 4]) spot(r1, r2, k, 0.5, 0.8, 0xffffff); // 透きとおった所の白い斑
  // 外側のふちの線（面からわずかに浮かせる）
  const e = w.z * base.z > 0 ? 0 : 3;
  const edge = [r2[e], r3[e], tip].map((p) => p.clone().addScaledVector(w, e ? -0.004 : 0.004));
  const s = f.clone().multiplyScalar(R * 0.16);
  out.push([edge[0].clone().add(s), edge[1].clone().add(s), edge[1].clone().sub(s), orange], [edge[0].clone().add(s), edge[1].clone().sub(s), edge[0].clone().sub(s), orange], [edge[1].clone().add(s), edge[2], edge[1].clone().sub(s), orange]);
}

/**
 * クロスジウロコウミウシ（Cyerce nigra）の突起：平たい葉の形（4角）。黒と淡い色の横じまが先のふちと平行に並び、ふちは橙黄色。
 * 表（前）の面はしまの淡い所が黄色い。透きとおらない
 */
function striped(out, base, dir, face, len, R, [black, cream, orange]) {
  const d = dir.clone().normalize();
  const w = new THREE.Vector3().crossVectors(d, face).normalize();
  const f = new THREE.Vector3().crossVectors(w, d).normalize();
  const ring = (t, r) => [w, f, w.clone().negate(), f.clone().negate()].map((v, k) => base.clone().addScaledVector(d, len * t).addScaledVector(v, r * (k % 2 ? 0.2 : 1)));
  const rs = [[0.14, 0.5], [0.3, 0.84], [0.46, 1], [0.62, 0.96], [0.78, 0.76], [0.91, 0.46]].map(([t, r]) => ring(t, R * r));
  const tip = base.clone().addScaledVector(d, len);
  const yellow = mix(orange, 0xf6e060, 0.5);
  band(out, [base], rs[0], black);
  for (let i = 0; i < rs.length - 1; i++) {
    for (let k = 0; k < 4; k++) {
      const hex = i % 2 ? black : k < 2 ? yellow : cream;
      out.push([rs[i][k], rs[i][(k + 1) % 4], rs[i + 1][k], hex], [rs[i][(k + 1) % 4], rs[i + 1][(k + 1) % 4], rs[i + 1][k], hex]);
    }
  }
  band(out, rs[rs.length - 1], [tip], orange);
  // 両わきのふちの橙黄色の線
  for (const e of [0, 2]) {
    const s = f.clone().multiplyScalar(R * 0.12);
    const o = (e ? w.clone().negate() : w).multiplyScalar(0.004);
    for (let i = 1; i < rs.length - 1; i++) {
      const [a, b] = [rs[i][e].clone().add(o), rs[i + 1][e].clone().add(o)];
      out.push([a.clone().add(s), b.clone().add(s), b.clone().sub(s), orange], [a.clone().add(s), b.clone().sub(s), a.clone().sub(s), orange]);
    }
  }
}

export function cyerce(c) {
  const K = c.id === 'kurosujiuroko'; // 黒い体に黄色い足のふち、しま模様の葉。触角は黒く、先が白い
  const { body: maroon, belly: white, fin: orange } = c.colors;
  const pink = c.mark ?? 0xc86a8c;
  const out = [];
  const clear = []; // 半透明で描く面（突起の根元側）
  // 体：底の広い8角の輪（足は体より広い）。背は内臓が透けて灰緑色、頭は赤紫
  const stops = [[0.41, 0.035, 0.045], [0.35, 0.055, 0.07], [0.26, 0.062, 0.076], [0.12, 0.066, 0.072], [-0.05, 0.062, 0.062], [-0.22, 0.052, 0.048], [-0.36, 0.036, 0.032], [-0.45, 0.018, 0.016]];
  const rings = stops.map(([x, w, h]) => [V(x, 0, -w * 1.2), V(x, 0, w * 1.2), V(x, h * 0.45, w), V(x, h * 0.9, w * 0.6), V(x, h, w * 0.2), V(x, h, -w * 0.2), V(x, h * 0.9, -w * 0.6), V(x, h * 0.45, -w)]);
  const back = K ? maroon : mix(white, 0x8c9a78, 0.45);
  const head = K ? maroon : mix(pink, white, 0.25);
  const flank = K ? mix(maroon, orange, 0.25) : white;
  const sole = K ? mix(orange, 0xf6e060, 0.4) : white;
  const hexOf = (i, k) => (k === 0 || (K && (k === 1 || k === 7)) ? sole : i < 2 ? head : k >= 3 && k <= 5 ? back : flank);
  const all = [[V(0.46, 0.03, 0)], ...rings, [V(-0.5, 0.005, 0)]];
  for (let i = 0; i < all.length - 1; i++) {
    const [A, B] = [all[i], all[i + 1]];
    for (let k = 0; k < 8; k++) {
      const [a0, a1, b0, b1] = [A[k % A.length], A[(k + 1) % A.length], B[k % B.length], B[(k + 1) % B.length]];
      if (A.length > 1) out.push([a0, a1, b0, hexOf(i, k)]);
      if (B.length > 1) out.push([a1, b1, b0, hexOf(i, k)]);
    }
  }
  const at = (x) => {
    const j = Math.max(1, stops.findIndex((p) => p[0] <= x));
    const t = (stops[j - 1][0] - x) / (stops[j - 1][0] - stops[j][0]);
    return [stops[j - 1][1] + (stops[j][1] - stops[j - 1][1]) * t, stops[j - 1][2] + (stops[j][2] - stops[j - 1][2]) * t];
  };
  // 背側突起：7対。真ん中ほど大きく、後ろほど寝る
  [0.55, 0.85, 1, 1, 0.9, 0.75, 0.55].forEach((size, i) => {
    const x = 0.22 - 0.094 * i;
    const [w, h] = at(x);
    for (const s of [-1, 1]) {
      const lean = 0.12 + 0.07 * i;
      // 広い面を前へ向け、外へ開いて立てる（左右の突起の内側のふちが、背の中央で寄り合う）
      const args = [V(x, h * 0.8, s * w * 0.55), V(-lean, 1, s * (0.44 + 0.08 * (i % 2))), V(1, 0.15, 0)];
      if (K) striped(out, ...args, 0.46 * size, 0.125 * size, [maroon, white, orange]);
      else scale(out, clear, ...args, 0.42 * size, 0.115 * size, [maroon, white, orange]);
    }
  });
  for (const s of [-1, 1]) {
    // わきの低い所の小さな突起：赤紫に黄橙の帯
    for (const x of K ? [] : [0.17, 0.04, -0.1, -0.24]) {
      const [w, h] = at(x);
      const p = (t) => V(x, h * 0.4, s * w * 1.02).add(V(-0.2, 0.55, s).normalize().multiplyScalar(0.085 * t));
      tube(out, [[p(0), 0, maroon], [p(0.4), 0.03, maroon], [p(0.7), 0.028, orange], [p(1), 0, maroon]], 4);
    }
    // 触角：長く、先半分が二またに分かれる
    const horn = (t, spread = 0) => V(0.37 + 0.11 * t, 0.07 + 0.2 * t, s * (0.03 + 0.1 * t + spread));
    tube(out, [[horn(0), 0.022, head], [horn(0.3), 0.02, pink], [horn(0.55), 0.019, mix(pink, white, 0.35)]], 4);
    for (const d of [-1, 1]) tube(out, [[horn(0.55), 0.015, pink], [horn(0.8, d * 0.03).add(V(d * 0.02, 0, 0)), 0.011, mix(pink, white, 0.35)], [horn(1.05, d * 0.055).add(V(d * 0.035, 0, 0)), 0, mix(pink, white, 0.6)]]);
    // 口の触手：前へ低く開く
    tube(out, [[V(0.42, 0.03, s * 0.025), 0.017, head], [V(0.48, 0.028, s * 0.07), 0.014, pink], [V(0.54, 0.024, s * 0.125), 0, mix(pink, white, 0.5)]], 4);
    gem(out, V(0.375, 0.073, s * 0.014), 0.009, 0.007, 0.008, 0x0c1014); // 目（寄り目）
  }
  if (!clear.length) return [tris(out)];
  const film = tris(clear);
  film.userData.clear = true; // creatureBuilder が半透明（depthWrite: false）で描く
  return [tris(out), film];
}
