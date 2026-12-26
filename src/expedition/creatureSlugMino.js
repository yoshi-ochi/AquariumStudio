import { V, loft, feeler, ceras, rowsOf, eyes, finish, rnd } from './creatureSlugLoft.js';
import { ridged } from './creatureSlugMantleParts.js';
import { MINO_A } from './creatureSlugMinoSpecs.js';
import { MINO_B } from './creatureSlugMinoSpecs2.js';
import { MINO_C } from './creatureSlugMinoSpecs3.js';
import { MINO_D } from './creatureSlugMinoSpecs4.js';

/**
 * ミノウミウシ類（第7弾、2026-12-23、参照なし型）：値の表で作り分ける。全長1に正規化、+X が頭、y=0 が底。種ごとの値と出典は creatureSlugMinoSpecs*.js。
 *
 *   x0：頭の先の x ／ w・h：体の半幅と高さの表 ／ foot：足の倍率 ／ zc：うねり ／ paint(q)：体の色（creatureSlugLoft.js）
 *   rows：[[x, 本数, 長さの倍率], …] 横の列（片側）。place：rowsOf の並べ方 ／ shoes：[[x, 前後の幅, 本数, 倍率], …] 馬蹄形の束（背の側で閉じ、足の側へ開く弧）
 *   cer：{ len, r, bands(情報) => [[位置, 太さ, 手前の帯の色], …], bend：先の曲がり [x, y, 内向き], sides }
 *   rhino：{ x, v, len, fx, out, kind：'smooth' | 'fold'（ひだ）| 'papilla'（後ろに粒状の突起）| 'cup'（途中のふくらみ。nodes）, r, cols }　cols は feeler の [[u, 色], …]、fold は ridged の4色
 *   oral：{ len, r, cols, up, out }　口触手 ／ corner：{ len, r, hex }　足の前の角 ／ eye：目の位置 [t, v]
 *   draw(B, out)：斑・線
 */
const W0 = [[0, 0.018], [0.05, 0.04], [0.18, 0.044], [0.45, 0.05], [0.7, 0.036], [0.9, 0.014], [1, 0.002]];
const H0 = [[0, 0.018], [0.05, 0.048], [0.18, 0.056], [0.45, 0.06], [0.7, 0.042], [0.9, 0.016], [1, 0.004]];

/** 馬蹄形の束：弧の上にミノを2重に並べる */
function shoesOf(B, shoes, { v = [0.24, 0.72], th = [0.35, 1.35], lean = [0.45, 0.95], jit = 0.16 }, put) {
  shoes.forEach(([x, w, n, k = 1], i) => {
    const u = shoes.length > 1 ? i / (shoes.length - 1) : 0;
    for (const s of [-1, 1]) for (let j = 0; j < n; j++) {
      const f = n > 1 ? (j / (n - 1)) * 2 - 1 : 0; // −1：前の脚 → 0：背の側 → 1：後ろの脚
      const e = rnd(i * 17 + j, s + 3) - 0.5;
      const d = Math.abs(f) ** 1.4;
      const [t, vv] = [B.T(x - w * f + e * 0.008), s * (v[0] + (v[1] - v[0]) * d + 0.1 * (j % 2))];
      const a = th[0] + (th[1] - th[0]) * d + e * jit;
      const l = lean[0] + (lean[1] - lean[0]) * u + (rnd(i * 7 + j, s + 9) - 0.5) * jit * 1.6;
      put(B.P(t, vv).addScaledVector(B.N(t, vv), -0.004), V(-Math.sin(l), Math.cos(a) * Math.cos(l), s * Math.sin(a) * Math.cos(l)), k * (1 - 0.35 * d) * (1 + e * jit), { i, j, s, f: d, u, r: rnd(i * 3 + j, s) });
    }
  });
}

/** 触角の後ろの、粒状の突起（Coryphellina 属）：縦3列 */
function papillae(out, at, dir, len, r, hex, n = 6) {
  const side = V(0, 0, 1);
  const back = V(-dir.y, dir.x, 0).normalize();
  for (let i = 0; i < n; i++) for (const k of [-1, 0, 1]) {
    const c = at.clone().addScaledVector(dir, len * (0.34 + (0.52 * (i + (k ? 0.5 : 0))) / n));
    const d = back.clone().addScaledVector(side, k * 0.8).normalize();
    const w = r * 0.42;
    const base = c.clone().addScaledVector(d, r * 0.5);
    const tip = c.clone().addScaledVector(d, r * 2.1).addScaledVector(dir, r * 0.5);
    const p = dir.clone().multiplyScalar(w);
    const q = dir.clone().cross(d).normalize().multiplyScalar(w);
    out.push([base.clone().add(p), base.clone().add(q), tip, hex], [base.clone().add(q), base.clone().sub(p), tip, hex], [base.clone().sub(p), base.clone().add(p), tip, hex]);
  }
}

export function minoSlug(S) {
  const out = [];
  const x0 = S.x0 ?? 0.38;
  const B = loft(out, { x0, x1: -0.5, w: S.w ?? W0, h: S.h ?? H0, foot: S.foot ?? 1.15, n: S.n ?? 16, zc: S.zc, sec: S.sec, paint: S.paint, sole: S.sole });
  S.draw?.(B, out);

  const C = S.cer;
  const put = (base, dir, k, q) => {
    const len = C.len * k;
    const bend = C.bend && V(C.bend[0], C.bend[1], -q.s * (C.bend[2] ?? 0) + (C.wild ? (q.r - 0.5) * C.wild : 0)).multiplyScalar(len);
    ceras(out, base, dir, len, C.r * (0.55 + 0.45 * k), C.bands(q), { sides: C.sides ?? 4, bend });
  };
  if (S.rows) rowsOf(B, S.rows, S.place ?? {}, put);
  if (S.shoes) shoesOf(B, S.shoes, S.place ?? {}, put);

  // 触角
  const R = S.rhino;
  for (const s of [-1, 1]) {
    const at = B.P(B.T(R.x ?? x0 - 0.07), s * (R.v ?? 0.34)).add(V(0, -0.004, 0));
    const dir = V(R.fx ?? 0.25, 1, s * (R.out ?? 0.35)).normalize();
    if (R.kind === 'fold') ridged(out, at, dir, R.len, R.r, R.cols, { n: 6, sides: 5, stem: 0.26, taper: 0.55, ...R.fold });
    else if (R.kind === 'cup') ceras(out, at, dir, R.len, R.r, R.nodes, { sides: 6 }); // 途中にふくらみのある触角
    else {
      const p = (t, b = 0) => at.clone().addScaledVector(dir, R.len * t).add(V(-0.25 * R.len * b, 0, 0));
      feeler(out, [p(0), p(0.35, 0), p(0.7, 0.2), p(1, 0.5)], R.r, R.r * 0.42, R.cols, { sides: 5 });
      if (R.kind === 'papilla') papillae(out, at, dir, R.len, R.r, R.dots ?? R.cols[R.cols.length - 1][1]);
    }
  }
  // 口触手：頭の前のかどから、前と横へゆるく曲がって伸びる
  const O = S.oral;
  if (O) for (const s of [-1, 1]) {
    const at = V(x0 - 0.018, B.H(0.04) * 0.5, s * B.W(0.05) * 0.6);
    const [f, o, up] = [O.fwd ?? 0.6, O.out ?? 0.72, O.up ?? 0.12];
    const p = (t) => at.clone().add(V(O.len * f * Math.sin(t * 1.5) , O.len * (up * t + 0.1 * t * t), s * O.len * o * t * (0.7 + 0.3 * t)));
    feeler(out, [p(0), p(0.33), p(0.66), p(1)], O.r, O.r * 0.4, O.cols, { sides: 5 });
  }
  // 足の前の角
  const K = S.corner;
  if (K) for (const s of [-1, 1]) {
    const at = V(x0 - 0.045, 0.012, s * B.W(0.08) * 0.9);
    feeler(out, [at, at.clone().add(V(0.012, 0, s * K.len * 0.55)), at.clone().add(V(-0.35 * K.len, 0, s * K.len))], K.r, K.r * 0.4, [[0, K.hex], [0.7, K.tip ?? K.hex]], { sides: 4 });
  }
  if (S.eye) eyes(B, S.eye[0], S.eye[1], 0.006);
  return finish(out);
}

const SPEC = { ...MINO_A, ...MINO_B, ...MINO_C, ...MINO_D };
/** この作り方のミノウミウシ類（id → 形） */
export const MINO = Object.fromEntries(Object.entries(SPEC).map(([id, S]) => [id, () => minoSlug(S)]));
