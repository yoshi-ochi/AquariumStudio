import * as THREE from 'three';
import { V, tris, tube, gem } from './creatureSlug.js';

/**
 * クロスジウロコウミウシ（Cyerce nigra）。全長1に正規化、+X が頭、y=0 が底。カノコウロコウミウシ（creatureSlugCyerce.js）とは突起の形も模様も違うので、別に作る。
 * 背の突起は、平たく幅の広いうちわ形の葉。外を向く面は、先のふちと平行な弧のしま（黒が太く、あいだは白〜黄土色で細い）で、先のふちは橙黄土色。
 * 後ろを向く面は黒く、黄橙色の丸い斑がある。葉は体の軸と直角な横の列に並び（広い面が前を向く）、屋根がわらのように前から後ろへ重なる。
 * 体は短く太い（葉のかたまりの高さが、体長の半分を超える）。体は黒く、黄土色の縦の帯がある。触角は長く、途中で二またに分かれて左右へ大きく開き、先は白い。色は参考画像から決めた値。
 */
const BLACK = 0x15110d;
const CREAM = 0xf4ecd4;
const OCHRE = 0xd9a424;
const EDGE = 0xe08c1a;

/**
 * うちわ形の葉。base から dir へ len 伸び、半幅は Wd。face は外を向く面の向き。しまは u（根元 0 → 先 1）の輪で区切り、先のふちに合わせて弧になる。
 * fine は帯が9本（列の中ほどの葉）、そうでなければ7本。back は裏の面も作る。inner は、裏の面に黄橙の斑を置く（後ろから見える列）
 */
function paddle(out, base, dir, face, len, Wd, { fine, back, inner }) {
  const d = dir.clone().normalize();
  const w = new THREE.Vector3().crossVectors(d, face).normalize();
  const f = new THREE.Vector3().crossVectors(w, d).normalize();
  const hw = (u) => Wd * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.9) * 0.8), 0.8);
  const at = (u, s, off = 0) => base.clone().addScaledVector(d, len * u * (1 - 0.2 * s * s)).addScaledVector(w, hw(u) * s).addScaledVector(f, (1 - s * s) * Math.sin(Math.PI * Math.min(1, u * 1.1)) * Wd * 0.55 + off);
  const SS = [-1, -0.4, 0.4, 1];
  const sheet = (US, off, hexOf) => {
    const rows = US.map((u) => SS.map((s) => at(u, s, off)));
    for (let i = 0; i < US.length - 1; i++) {
      for (let k = 0; k < 3; k++) {
        const hex = hexOf(i, k);
        if (i > 0) out.push([rows[i][k], rows[i][k + 1], rows[i + 1][k], hex]);
        out.push([rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k], hex]);
      }
    }
  };
  // 表（前を向く面）：根元は黄土色 → 黒い弧と白い線が交互 → 先のふちは橙黄土色。白い線は、わきでは黄土色がかる
  const US = fine ? [0, 0.12, 0.27, 0.34, 0.49, 0.56, 0.71, 0.78, 0.9, 1] : [0, 0.16, 0.34, 0.42, 0.6, 0.68, 0.88, 1];
  sheet(US, 0, (i, k) => (i === 0 ? OCHRE : i === US.length - 2 ? EDGE : i % 2 ? BLACK : k === 1 ? CREAM : 0xe9c868));
  if (!back) return;
  // 裏（後ろを向く面）：黒く、先のふちだけ橙黄土色
  const UB = [0, 0.86, 1];
  sheet(UB, -0.006, (i) => (i === 1 ? EDGE : BLACK));
  if (!inner) return;
  for (const [u, s, r] of [[0.42, 0, 0.2], [0.68, -0.42, 0.16], [0.7, 0.45, 0.17]]) {
    const o = at(u, s, -0.009);
    const [a, b] = [w.clone().multiplyScalar(Wd * r), d.clone().multiplyScalar(Wd * r)];
    out.push([o.clone().add(a), o.clone().add(b), o.clone().sub(a), 0xf0b020], [o.clone().sub(a), o.clone().sub(b), o.clone().add(a), 0xf0b020]);
  }
}

/** 体を前後に詰める（葉の大きさと並びはそのまま）：全体を 0.7 倍に縮め、頭（最初の列より前）はさらに 0.6 倍。あとで全長1へ拡大する */
const X = (x) => (x > 0.25 ? 0.25 + (x - 0.25) * 0.6 : x) * 0.7;
const GROW = 0.95 / (X(0.45) - X(-0.5)); // 頭の先から尾の先までを、詰める前と同じ長さへ戻す倍率

export function cyerceNigra() {
  const out = [];
  // 体：底の広い8角の輪。足の裏は青みのある白、足のふちは白、わきは黒、背の両わきに黄土色の帯、背の中央は黒
  const stops = [[0.4, 0.034, 0.042], [0.34, 0.052, 0.062], [0.25, 0.06, 0.07], [0.1, 0.064, 0.068], [-0.06, 0.06, 0.06], [-0.22, 0.05, 0.046], [-0.36, 0.034, 0.03], [-0.45, 0.017, 0.015]];
  const rings = stops.map(([x0, w, h]) => [X(x0), w, h]).map(([x, w, h]) => [V(x, 0, -w * 1.2), V(x, 0, w * 1.2), V(x, h * 0.45, w), V(x, h * 0.9, w * 0.6), V(x, h, w * 0.2), V(x, h, -w * 0.2), V(x, h * 0.9, -w * 0.6), V(x, h * 0.45, -w)]);
  const hexOf = (i, k) => (k === 0 ? 0xdfe6f0 : k === 1 || k === 7 ? 0xe2e7f0 : k === 3 || k === 5 ? OCHRE : BLACK);
  const all = [[V(X(0.45), 0.028, 0)], ...rings, [V(X(-0.5), 0.005, 0)]];
  for (let i = 0; i < all.length - 1; i++) {
    const [A, B] = [all[i], all[i + 1]];
    for (let k = 0; k < 8; k++) {
      const [a0, a1, b0, b1] = [A[k % A.length], A[(k + 1) % A.length], B[k % B.length], B[(k + 1) % B.length]];
      if (A.length > 1) out.push([a0, a1, b0, hexOf(i, k)]);
      if (B.length > 1) out.push([a1, b1, b0, hexOf(i, k)]);
    }
  }
  // 葉：体の軸と直角な横の列に並び（広い面が前を向く）、屋根がわらのように前から後ろへ重なる。7列で、1列に2〜4枚。
  // 列の中ほどの葉は大きく、わきの葉は小さく外へ開く。後ろの列ほど後ろへ倒れる
  [[0.25, 2, 0.62], [0.15, 3, 0.85], [0.04, 4, 1], [-0.07, 4, 1.05], [-0.18, 4, 1], [-0.29, 3, 0.85], [-0.39, 2, 0.6]].forEach(([x, n, rowSize], r) => {
    for (let j = 0; j < n; j++) {
      const zf = (2 * j - (n - 1)) / n; // 列の中の位置（−1〜1）
      const size = rowSize * (1 - 0.22 * Math.abs(zf));
      paddle(out, V(X(x), 0.05 - 0.015 * Math.abs(zf), zf * 0.055), V(-0.48 - 0.05 * r, 1 - 0.2 * Math.abs(zf), zf * 0.62), V(1, 0.7, zf * 0.9).normalize(), 0.42 * size, 0.14 * size, { fine: Math.abs(zf) < 0.4 && r > 0 && r < 6, back: true, inner: r >= 5 });
    }
  });
  for (const s of [-1, 1]) {
    // 触角：太い柄が外・前へ伸び、途中で二またに分かれる（前の枝は上へ、外の枝は横へ長い）。黒に黄土色の帯、枝は灰白色で先が白い
    const RH = 0.62; // 触角の長さ（全体を拡大するぶん、体に対して長くなりすぎないように縮めておく）
    const o = V(X(0.37), 0.065, s * 0.028);
    const fork = o.clone().add(V(0.07, 0.07, s * 0.1).multiplyScalar(RH));
    tube(out, [[o, 0.02, BLACK], [o.clone().lerp(fork, 0.5), 0.019, OCHRE], [fork, 0.016, BLACK]], 4);
    for (const [dx, dy, dz] of [[0.2, 0.13, 0.1], [0.04, 0.05, 0.3]]) {
      const p = (t) => fork.clone().add(V(dx * t, dy * t, s * dz * t).multiplyScalar(RH));
      tube(out, [[fork, 0.013, BLACK], [p(0.35), 0.011, BLACK], [p(0.7), 0.007, 0xb9bcc6], [p(1), 0, 0xffffff]]);
    }
    // 口の触手：前へ低く開き、先が白い
    tube(out, [[V(X(0.41), 0.03, s * 0.022), 0.015, BLACK], [V(X(0.47), 0.028, s * 0.055), 0.011, OCHRE], [V(X(0.54), 0.022, s * 0.095), 0, 0xffffff]]);
    gem(out, V(X(0.375), 0.07, s * 0.013), 0.008, 0.006, 0.007, 0x0c1014);
  }
  // 全長1へ拡大し、尾の先を x = −0.5 に合わせる（点は面どうしで共有しているので、1点につき1回だけ動かす）
  const seen = new Set();
  for (const t of out) for (const p of t.slice(0, 3)) if (!seen.has(p)) seen.add(p) && p.set((p.x - X(-0.5)) * GROW - 0.5, p.y * GROW, p.z * GROW);
  const geo = tris(out);
  geo.userData.photo = true; // 写真から決めた色なので、陰影で色相を動かさない
  return [geo];
}
