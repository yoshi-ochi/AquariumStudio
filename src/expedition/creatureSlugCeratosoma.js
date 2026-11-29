import * as THREE from 'three';
import { V, mix, tris, tube } from './creatureSlug.js';

/**
 * ツノウミウシ類（Ceratosoma。ドーリス類のうち、外套が体をおおわず、頭の盾・左右の翼・えらの後ろの角に分かれる種）。
 * 全長1に正規化、+X が頭、y=0 が底。form は doris のまま（creatureSoft が id で振り分ける）。
 * 横から見た形：体は細長く背が高い（高さ／長さ ≒ 0.12）。尾は外套の後ろへ長く伸び、全長の半分ほど。
 * 外套は前から、丸い頭の盾 → 触角の後ろのくびれ → 左右に張り出して上へ反る翼 → えら → 後ろへ反り上がる角。
 * ふちはすべて紫の細い線でふち取られ、足のふちにも紫の線がある。面の数は約1200枚。
 *
 * ニシキウミウシ（Ceratosoma trilobatum）：淡い桃白色の地に橙色のまだら。白くふち取られた赤い点が散る。
 * 触角はひだのあるこん棒形で、根元の鞘のふちが紫。えらは11枚ほどの房で、角の前に立つ。
 * c.colors：body = まだらの橙、belly = 地の淡い桃白、fin = ふちの紫。c.mark = 赤い点
 */

const rnd = (i, j) => (((Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1) + 1) % 1;
/** [x, 値] の並び（x は大きい順）から、x での値を直線で補う */
const curve = (pts) => (x) => {
  if (x >= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    if (x >= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// 外套の輪郭（上から見た半幅）：頭の盾 → くびれ → 翼 → えらの前で体の幅へ
const OUTLINE = [[0.5, 0], [0.49, 0.05], [0.47, 0.08], [0.44, 0.097], [0.41, 0.1], [0.385, 0.088], [0.36, 0.07], [0.335, 0.085], [0.31, 0.13], [0.285, 0.19], [0.26, 0.228], [0.23, 0.24], [0.2, 0.225], [0.165, 0.17], [0.125, 0.11], [0.07, 0.072], [0.03, 0.062]];
const half = curve(OUTLINE);
const crown = curve([[0.5, 0.04], [0.45, 0.08], [0.38, 0.105], [0.3, 0.135], [0.15, 0.15], [0.03, 0.145]]); // 背の中央の高さ
const brim = curve([[0.5, 0.03], [0.4, 0.04], [0.36, 0.05], [0.25, 0.06], [0.1, 0.07], [0.03, 0.09]]); // ふちの高さ（反りを除く）
const curl = curve([[0.5, 0], [0.35, 0], [0.28, 0.06], [0.22, 0.095], [0.16, 0.075], [0.1, 0.035], [0.03, 0]]); // 翼の反り上がり
const COLS = [-1, -0.94, -0.72, -0.42, 0, 0.42, 0.72, 0.94, 1]; // 外套を横に分ける位置（両端の細い帯が紫のふち）

/** 外套の背の点（x、横の割合 s） */
function mantle(x, s) {
  const a = Math.abs(s);
  const y = brim(x) + (crown(x) - brim(x)) * Math.pow(1 - Math.pow(a, 2.2), 0.75) + curl(x) * Math.pow(Math.max(0, (a - 0.45) / 0.55), 2);
  return V(x, y, s * half(x));
}

/** まだら：地の桃白に、橙の雲形と白い斑 */
function mottle(x, z, [base, orange, white], k = 0) {
  const n = Math.sin(x * 31 + z * 9 + 1.3) + Math.sin(z * 26 - x * 14) + Math.sin((x + z * 0.6) * 19 + 2) + (rnd(k, x * 97) - 0.5) * 0.8;
  if (n > 0.9) return mix(base, orange, Math.min(1, 0.55 + (n - 0.9) * 0.3));
  if (n < -1.3) return white;
  return mix(base, orange, 0.12 + 0.12 * Math.max(0, n));
}

/** 白くふち取られた赤い点（四角 A0-A1-B0-B1 の上の u, t に貼る）。白い六角の上に赤い六角を重ねる */
function spot(out, [A0, A1, B0, B1], u, t, r, [red, white]) {
  const at = (uu, tt) => A0.clone().lerp(A1, uu).lerp(B0.clone().lerp(B1, uu), tt);
  const o = at(u, t);
  const n = new THREE.Vector3().crossVectors(A1.clone().sub(A0), B0.clone().sub(A0)).normalize();
  if (n.y < -0.2 || (Math.abs(n.y) <= 0.2 && n.z * o.z < 0)) n.negate(); // 外向き
  const e1 = A1.clone().sub(A0).normalize();
  const e2 = new THREE.Vector3().crossVectors(n, e1).normalize();
  for (const [rr, lift, hex] of [[r * 1.65, 0.0025, white], [r, 0.004, red]]) {
    const ring = Array.from({ length: 6 }, (_, k) => o.clone().addScaledVector(e1, Math.cos(k * 1.0472) * rr).addScaledVector(e2, Math.sin(k * 1.0472) * rr).addScaledVector(n, lift));
    for (let k = 1; k < 5; k++) out.push([ring[0], ring[k], ring[k + 1], hex]);
  }
}

export function ceratosoma(c) {
  const { body: orange, belly: base, fin: rim } = c.colors;
  const red = c.mark ?? 0xe23a2a;
  const white = mix(base, 0xffffff, 0.65);
  const pal = [base, orange, white];
  const tailPal = [base, mix(base, orange, 0.75), white]; // 尾と体のわきのまだらは淡め
  const dot = [red, white];
  const under = 0xffffff; // 外套の裏（下向き）は陰で橙に転ぶので白（彩度0）。淡い桃色でも彩度が高く、陰で濃い橙になる
  const out = [];
  const quads = []; // 点を貼れる面 [四角, 大きさの目安]

  // ---- 外套：頭の盾から、えらの前まで ----
  const xs = OUTLINE.map(([x]) => x);
  const grid = xs.map((x, i) => (i === 0 ? COLS.map(() => V(0.5, brim(0.5), 0)) : COLS.map((s) => mantle(x, s))));
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < COLS.length - 1; j++) {
      const [a0, a1, b0, b1] = [grid[i][j], grid[i][j + 1], grid[i + 1][j], grid[i + 1][j + 1]];
      const edge = j === 0 || j === COLS.length - 2;
      const mx = (xs[i] + xs[i + 1]) / 2;
      const hex = edge ? rim : mottle(mx, ((COLS[j] + COLS[j + 1]) / 2) * half(mx), pal, j);
      if (i > 0) out.push([a0, a1, b0, hex]);
      out.push([a1, b1, b0, hex]);
      if (!edge && i > 0) quads.push([[a0, a1, b0, b1], Math.min(a0.distanceTo(a1), a0.distanceTo(b0))]);
    }
  }
  // 外套の後ろの切り口は、えらと角の根元へすぼめる
  const last = grid[grid.length - 1];
  const plug = V(0.0, 0.13, 0);
  for (let j = 0; j < COLS.length - 1; j++) out.push([last[j], last[j + 1], plug, mottle(0.02, COLS[j] * 0.05, pal, j)]);

  // ふちの厚み（紫）と、ふちの裏から足へ入りこむ面。足のふちにも紫の線
  const bw = (x) => Math.min(half(x) * 0.8, 0.058);
  for (const side of [0, COLS.length - 1]) {
    const sg = COLS[side];
    for (let i = 1; i < xs.length - 1; i++) {
      const [x0, x1] = [xs[i], xs[i + 1]];
      const [r0, r1] = [grid[i][side], grid[i + 1][side]];
      const [l0, l1] = [r0.clone().add(V(0, -0.008, -sg * 0.004)), r1.clone().add(V(0, -0.008, -sg * 0.004))];
      const [u0, u1] = [V(x0, Math.min(l0.y - 0.004, 0.1), sg * bw(x0) * 1.06), V(x1, Math.min(l1.y - 0.004, 0.1), sg * bw(x1) * 1.06)];
      const [f0, f1] = [V(x0, 0.013, sg * bw(x0)), V(x1, 0.013, sg * bw(x1))];
      const [g0, g1] = [V(x0, 0, sg * bw(x0) * 1.04), V(x1, 0, sg * bw(x1) * 1.04)];
      const flank = mottle((x0 + x1) / 2, sg * 0.05, tailPal, i + 60); // 外套の下の、体のわき
      out.push([r0, r1, l0, rim], [r1, l1, l0, rim]);
      out.push([l0, l1, u0, under], [l1, u1, u0, under]); // 外套の裏（下向き。翼に隠れる）
      out.push([u0, u1, f0, flank], [u1, f1, f0, flank]);
      out.push([f0, f1, g0, rim], [f1, g1, g0, rim]);
      if (i >= 3 && i % 2) quads.push([[u0, u1, f0, f1], 0.03]);
    }
  }
  // 頭の先の足（盾の下）
  out.push([grid[1][0].clone().setY(0.013), V(0.49, 0.013, 0), grid[1][COLS.length - 1].clone().setY(0.013), under]);

  // ---- 尾：外套の後ろから長く伸び、先がとがる（9点の輪。底のふちに紫の線） ----
  const tail = [[0.08, 0.13, 0.06], [0.02, 0.135, 0.06], [-0.06, 0.125, 0.056], [-0.15, 0.105, 0.05], [-0.25, 0.08, 0.041], [-0.35, 0.058, 0.03], [-0.43, 0.036, 0.018]];
  const ringOf = ([x, h, w]) => [V(x, 0, -w * 1.04), V(x, 0.012, -w), V(x, h * 0.5, -w), V(x, h * 0.88, -w * 0.62), V(x, h, 0), V(x, h * 0.88, w * 0.62), V(x, h * 0.5, w), V(x, 0.012, w), V(x, 0, w * 1.04)];
  const rings = tail.map(ringOf);
  const tipT = V(-0.5, 0.01, 0);
  for (let i = 0; i < rings.length; i++) {
    const [A, B] = [rings[i], rings[i + 1]];
    const x = (tail[i][0] + (tail[i + 1]?.[0] ?? -0.5)) / 2;
    for (let k = 0; k < 9; k++) {
      const k1 = (k + 1) % 9;
      const hex = k === 0 || k === 7 ? rim : k === 8 ? under : mottle(x, (k - 4) * 0.02, tailPal, k + 20);
      if (!B) {
        out.push([A[k], A[k1], tipT, hex]);
        continue;
      }
      out.push([A[k], A[k1], B[k], hex], [A[k1], B[k1], B[k], hex]);
      if (k >= 1 && k <= 6 && i >= 2) quads.push([[A[k], A[k1], B[k], B[k1]], Math.min(A[k].distanceTo(A[k1]), A[k].distanceTo(B[k]))]);
    }
  }

  // ---- 角：えらの後ろから立ち上がり、後ろへ反る。根元は前後に太く、先は丸い。左右のふちは紫 ----
  const horn = [[V(0.045, 0.12, 0), 0.046, 0.06], [V(0.022, 0.195, 0), 0.04, 0.045], [V(-0.007, 0.26, 0), 0.035, 0.035], [V(-0.042, 0.31, 0), 0.03, 0.028], [V(-0.078, 0.345, 0), 0.024, 0.02]];
  const hornTip = V(-0.108, 0.358, 0);
  const ANG = [0, 0.3, Math.PI / 2, Math.PI - 0.3, Math.PI, Math.PI + 0.3, (3 * Math.PI) / 2, 2 * Math.PI - 0.3];
  const hrings = horn.map(([o, w, t], i) => {
    const d = (horn[i + 1]?.[0] ?? hornTip).clone().sub(horn[Math.max(i - 1, 0)][0]).normalize();
    const n = V(-d.y, d.x, 0); // 前（えらの側）を向く
    return ANG.map((a) => o.clone().add(V(0, 0, w * Math.cos(a))).addScaledVector(n, t * Math.sin(a)));
  });
  const purpleFace = (k) => k === 7 || k === 0 || k === 3 || k === 4; // ふちに接する細い面
  for (let i = 0; i < hrings.length; i++) {
    const [A, B] = [hrings[i], hrings[i + 1]];
    for (let k = 0; k < 8; k++) {
      const k1 = (k + 1) % 8;
      const hex = purpleFace(k) ? rim : mottle(horn[i][0].y, Math.cos(ANG[k]) * 0.04, pal, k + 40);
      if (!B) {
        out.push([A[k], A[k1], hornTip, k < 4 ? hex : rim]);
        continue;
      }
      out.push([A[k], A[k1], B[k], hex], [A[k1], B[k1], B[k], hex]);
      if ((k === 1 || k === 2) && i < 3) quads.push([[A[k], A[k1], B[k], B[k1]], 0.03]);
    }
  }

  // ---- 白くふち取られた赤い点：面ごとに、ばらばらに ----
  quads.forEach(([q, size], i) => {
    if (size < 0.02 || rnd(i, 3) > 0.42) return;
    spot(out, q, 0.3 + 0.4 * rnd(i, 5), 0.3 + 0.4 * rnd(i, 6), Math.min(0.014, size * 0.3) * (0.7 + 0.5 * rnd(i, 7)), dot);
  });

  // ---- 触角：根元の鞘のふちが紫。ひだのあるこん棒形（5角）----
  const hornCol = [mix(base, orange, 0.25), mix(base, orange, 0.55), mix(base, 0xffffff, 0.4)];
  for (const s of [-1, 1]) {
    const base0 = mantle(0.41, s * 0.42).add(V(0, -0.004, 0));
    const d = V(-0.25, 1, s * 0.28).normalize();
    const at = (t) => base0.clone().addScaledVector(d, 0.1 * t);
    tube(out, [[at(0), 0.013, rim], [at(0.12), 0.018, rim], [at(0.2), 0.011, hornCol[0]], [at(0.42), 0.016, hornCol[1]], [at(0.56), 0.011, hornCol[1]], [at(0.7), 0.014, hornCol[1]], [at(0.86), 0.008, hornCol[2]], [at(1), 0, hornCol[2]]], 5);
  }

  // ---- えら：角の前に、前の開いた輪に立つ房。先は内へ曲がる ----
  const G = 11;
  const gc = V(0.088, crown(0.088) - 0.008, 0);
  const gill = [mix(base, orange, 0.45), mix(base, orange, 0.2), mix(base, 0xffffff, 0.3)]; // 桃色がかった房
  for (let i = 0; i < G; i++) {
    const a = ((i * 2) / (G - 1) - 1) * 2.3;
    const r = V(-Math.cos(a), 0, Math.sin(a));
    const b = gc.clone().addScaledVector(r, 0.03);
    const p = (o, up, fw) => b.clone().addScaledVector(r, o).add(V(fw, up, 0));
    tube(out, [[b, 0.008, gill[0]], [p(0.03, 0.055, 0.014), 0.02, gill[0]], [p(0.055, 0.1, 0.02), 0.017, gill[1]], [p(0.045, 0.14, 0.006), 0, gill[2]]]);
  }
  return [tris(out)];
}

/** ツノウミウシ類として作る種 */
export const CERATOSOMA = new Set(['nishikiumiushi']);
