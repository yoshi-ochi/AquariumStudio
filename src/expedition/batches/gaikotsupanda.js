import { mix } from '../creatureKit.js';
import { curve } from '../creatureHerpKit.js';
import { V, Faces, hash3, noise, TAU } from './kit79.js';
import { ribbon, tube } from './tube94.js';

/**
 * ガイコツパンダホヤ（参照なし型）。根元の被嚢でくっつき合う4つの個虫の群れ。底が y=0、顔は +X を向く。
 * 個虫は上半分が太い樽の胸、下半分が細い腹。頭は前へ傾いた平らな面で、そこに白い帯（顔）・細長い黒い帯2本・黒い点がのる。
 * 透ける部分（userData.clear）は、外の厚い被嚢と、内側の体の壁の2枚。値と出典は docs/model/batches/94.md
 */
const FACE = 0.74; // 顔の面の傾き（ラジアン。0 で真上、π/2 で真横）
const TOP = 0.9; // 胸の筒の上の端。ここから上は顔の面
/** 体の壁の半径と、輪の傾き（s は根元 0 → 顔の面のふち TOP）。腹は細く、胸は太い */
const BODY = curve([[0, 0.06], [0.1, 0.085], [0.22, 0.078], [0.38, 0.07], [0.46, 0.1], [0.54, 0.142], [0.64, 0.17], [0.76, 0.178], [0.86, 0.17], [0.9, 0.158]]);
const TUNIC = curve([[0, 0.19], [0.05, 0.158], [0.16, 0.14], [0.32, 0.146], [0.46, 0.178], [0.6, 0.208], [0.76, 0.215], [0.86, 0.206], [0.9, 0.192]]);
const TILT = curve([[0, 0], [0.45, 0], [0.62, 0.14], [0.78, 0.42], [0.9, FACE]]);
const LEAN = curve([[0, 0], [0.4, -0.012], [0.65, -0.01], [0.9, 0.03]]);

/** 個虫の座標（x 顔の側、y 高さ、z 横）。a は 0 が顔の側（背の正中）、π が内柱の側 */
const ringAt = (s, a, r) => { const q = TILT(s); return V(LEAN(s) + Math.cos(a) * Math.cos(q) * r, s * 0.94 - Math.cos(a) * Math.sin(q) * r, Math.sin(a) * r); };
/** 顔の面の点。u 左右、v 上下（+ が頂の側）。lift 面からの浮き */
const N = V(Math.sin(FACE), Math.cos(FACE), 0);
const UP = V(-Math.cos(FACE), Math.sin(FACE), 0);
const faceAt = (u, v, lift = 0, r = BODY(TOP), dome = 0.05) => {
  const k = Math.min(1, Math.hypot(u, v) / r);
  return V(LEAN(TOP), TOP * 0.94, u).addScaledVector(UP, v).addScaledVector(N, dome * (1 - k * k) + lift);
};

/** 個虫1つ。o 根元、h 高さ、turn 向き（顔が +X から回る角度）、tilt 外への傾き [x, z] */
function zooid(f, skin, { o, h, turn, tilt = [0, 0], seed }, col) {
  const place = (p) => { // 個虫の座標 → 群れの座標
    const b = Math.max(0, p.y) ** 1.4;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return V(o[0] + h * (p.x * c - p.z * s + tilt[0] * b), o[1] + h * p.y, o[2] + h * (p.x * s + p.z * c + tilt[1] * b));
  };
  const flat = (at, d) => place(at.clone().add(d)).sub(place(at)).normalize();
  // ---- 透ける壁：外の被嚢と、内側の体の壁 ----
  const wall = (R, S, n, dome, tint) => {
    const ring = (s) => Array.from({ length: n }, (_, i) => place(ringAt(s, (i / n) * TAU, R(s))));
    const cap = (k) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; const r = R(TOP); return place(faceAt(Math.sin(a) * r * k, -Math.cos(a) * r * k, 0, r, dome)); });
    const Q = [...S.map(ring), cap(0.8), cap(0.45), cap(0)];
    for (let j = 0; j < Q.length - 1; j++) for (let i = 0; i < n; i++) {
      const m = (i + 1) % n;
      const mid = Q[j].reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / n);
      const out = Q[j][i].clone().add(Q[j][m]).multiplyScalar(0.5).sub(mid);
      if (j >= S.length) out.addScaledVector(flat(V(0, 0.9, 0), N), 0.2 * h);
      const t = tint(i, j);
      skin.tri(Q[j][i], Q[j][m], Q[j + 1][i], t, out);
      if (j < Q.length - 2) skin.tri(Q[j][m], Q[j + 1][m], Q[j + 1][i], t, out);
    }
  };
  wall(TUNIC, [0, 0.05, 0.2, 0.36, 0.48, 0.62, 0.78, TOP], 11, 0.07, (i, j) => mix(col.glass, col.milk, 0.2 + 0.5 * hash3(i, j, seed)));
  wall(BODY, [0.02, 0.1, 0.36, 0.46, 0.54, 0.64, 0.8, TOP], 11, 0.05, (i, j) => mix(col.milk, col.glass, 0.4 * hash3(i, j, seed + 5)));

  // ---- 胸：白い横走血管（肋骨）。輪は顔の面に合わせて前へ傾き、背の正中でたるむ ----
  const M = 14;
  const sOf = (k) => 0.525 + (0.345 * k) / 10;
  const rib = (s, a, lift = 1.012) => { const d = Math.abs(((a + Math.PI) % TAU) - Math.PI); const q = s - 0.013 * Math.exp(-((d / 0.42) ** 2)); return ringAt(q, a, BODY(q) * lift); };
  for (let k = 0; k <= 10; k++) {
    const s = sOf(k);
    const [P, W] = [[], []];
    for (let i = 0; i <= M; i++) { const p = rib(s, (i / M) * TAU); P.push(place(p)); W.push(flat(p, rib(s + 0.02, (i / M) * TAU).sub(p))); }
    ribbon(f, P, W, () => h * 0.0068, (t) => (Math.abs(t - 0.5) < 0.27 ? col.far : col.bone));
  }
  // 内柱：腹の側の正中の黒い線。背の正中の短い黒い線：出水孔の下、横走血管4本ぶん。上が太い
  tube(f, [0.5, 0.58, 0.68, 0.78, 0.88].map((s) => place(ringAt(s, Math.PI, BODY(s) * 0.99)).toArray()), (t) => h * (0.007 + 0.006 * Math.sin(Math.PI * t)), () => col.black, { n: 4, steps: 7, start: true });
  tube(f, [7.4, 6.4, 5.2, 4.3, 3.4].map((k) => place(rib(sOf(k), 0, 1.02)).toArray()), (t) => h * (0.0055 + 0.0135 * Math.exp(-(((t - 0.2) / 0.2) ** 2))), () => col.black, { n: 5, steps: 8, start: true });

  // ---- 腹：食道から胃、折り返して胸へ戻る腸 ----
  const gut = [[-0.03, 0.5, 0], [-0.026, 0.4, 0.004], [-0.018, 0.28, 0.01], [-0.012, 0.18, 0.012], [0.0, 0.1, 0.0], [0.018, 0.12, -0.014], [0.02, 0.26, -0.014], [0.03, 0.4, -0.008], [0.075, 0.52, -0.006], [0.115, 0.6, 0]];
  tube(f, gut.map((p) => place(V(...p)).toArray()), (t) => h * (0.022 + 0.022 * Math.exp(-(((t - 0.3) / 0.1) ** 2))), (t, i) => mix(t < 0.42 ? col.gut : col.gut2, col.white, i % 2 ? 0.25 : 0), { n: 5, steps: 12, start: true });

  // ---- 顔：入水孔と出水孔のあいだの、横に長い白い面。黒い帯は面の前のふちに沿って左右に1本ずつ、点は中央 ----
  const [CV, RU, RV] = [-0.022, 0.15, 0.078];
  const onFace = (u, v, lift) => place(faceAt(u, v + CV, lift));
  const n0 = flat(V(0, 0.9, 0), N);
  const patch = (at, n, rr, hex) => {
    for (let j = 0; j < rr.length - 1; j++) for (let i = 0; i < n; i++) {
      const [a, b, d, e] = [at(rr[j], i), at(rr[j], i + 1), at(rr[j + 1], i), at(rr[j + 1], i + 1)];
      if (j) f.tri(a, b, d, hex, n0);
      f.tri(b, e, d, hex, n0);
    }
  };
  const oval = (cu, cv, ru, rv, lift) => (r, i) => { const t = (i / 18) * TAU; return onFace(cu + Math.cos(t) * ru * r, cv + Math.sin(t) * rv * r * (Math.sin(t) > 0 ? 0.86 : 1), lift); };
  patch(oval(0, 0, RU, RV, 0.006), 18, [0, 0.4, 0.75, 1], col.white);
  for (const s of [-1, 1]) {
    const K = 6; // 帯：面のふちの角度 -64°〜-8° に沿う
    const P = Array.from({ length: K }, (_, i) => { const t = -1.12 + (0.98 * i) / (K - 1); return [Math.cos(t) * RU * 0.86, Math.sin(t) * RV * 0.8]; });
    const w = (i) => 0.02 * Math.sin(Math.PI * (0.16 + (0.68 * i) / (K - 1)));
    for (let i = 0; i < K - 1; i++) {
      const q = (k, e) => { const [u, v] = P[k]; const [x, y] = [P[Math.min(K - 1, k + 1)][0] - P[Math.max(0, k - 1)][0], P[Math.min(K - 1, k + 1)][1] - P[Math.max(0, k - 1)][1]]; const l = Math.hypot(x, y); return onFace(s * (u - (y / l) * w(k) * e), v + (x / l) * w(k) * e, 0.013); };
      f.tri(q(i, 1), q(i, -1), q(i + 1, 1), col.black, n0); f.tri(q(i, -1), q(i + 1, -1), q(i + 1, 1), col.black, n0);
    }
  }
  patch((r, i) => onFace(Math.cos((i / 8) * TAU) * 0.0145 * r, -0.004 + Math.sin((i / 8) * TAU) * 0.0125 * r, 0.013), 8, [0, 1], col.black);

  // ---- 入水孔（顔の上）と出水孔（顔の下、径は半分）：低い筒と、少し厚いふち ----
  const siphon = (c, d, r, len) => {
    const e1 = V(0, 0, 1);
    const e2 = d.clone().cross(e1).normalize();
    const ring = (at, k) => Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * TAU; return place(c.clone().addScaledVector(d, at).addScaledVector(e1, Math.cos(t) * k).addScaledVector(e2, Math.sin(t) * k)); });
    const R = [ring(-0.015, r * 1.3), ring(len, r), ring(len + 0.004, r * 0.8)];
    const m0 = place(c.clone().addScaledVector(d, -0.03));
    for (let j = 0; j < 2; j++) for (let i = 0; i < 10; i++) {
      const m = (i + 1) % 10;
      const out = j ? flat(c, d) : R[0][i].clone().sub(m0);
      const to = j ? f : skin;
      const hex = j ? col.rim : col.milk;
      to.tri(R[j][i], R[j][m], R[j + 1][i], hex, out); to.tri(R[j][m], R[j + 1][m], R[j + 1][i], hex, out);
    }
  };
  siphon(faceAt(0, 0.112, 0.014), N.clone().addScaledVector(UP, 0.75).normalize(), 0.046, 0.034);
  siphon(faceAt(0, -0.142, 0.004), N.clone().addScaledVector(UP, -0.9).normalize(), 0.023, 0.034);
}

export function gaikotsupanda(c) {
  const { body, belly, fin } = c.colors;
  const col = { glass: mix(body, 0xb8d4e4, 0.5), milk: mix(belly, 0xeaf2f8, 0.6), white: mix(belly, 0xffffff, 0.6), bone: mix(belly, 0xf4f8fc, 0.5), far: mix(body, 0x7fa0b8, 0.55), rim: mix(body, 0xffffff, 0.35), black: mix(fin, 0x0c0c12, 0.5), gut: 0xe6d6c0, gut2: 0xd8c0a4 };
  const f = new Faces();
  const skin = new Faces();
  const Z = [
    { o: [-0.1, 0.04, 0.17], h: 1.0, turn: 0.12, tilt: [-0.03, 0.05], seed: 1 },
    { o: [-0.08, 0.04, -0.17], h: 0.88, turn: -0.14, tilt: [-0.02, -0.07], seed: 2 },
    { o: [0.15, 0.036, 0.05], h: 0.62, turn: 0.06, tilt: [0.12, 0.02], seed: 3 },
    { o: [0.05, 0.036, 0.36], h: 0.7, turn: 0.34, tilt: [0.03, 0.15], seed: 4 },
  ];
  Z.forEach((z) => zooid(f, skin, z, col));
  // ---- 付いている岩（死んだサンゴの平たい塊）。個虫は根元の被嚢でここに付く ----
  const [K, X, W] = [20, 0.02, 0.09];
  const rock = (r, y, i) => { const a = (i / K) * TAU; const k = 1 + 0.1 * Math.sin(a * 3 + 0.5) + 0.05 * Math.sin(a * 5 + 2); return V(X + Math.cos(a) * 0.38 * r * k, y + (y > 0.02 ? 0.012 * noise(Math.cos(a) * r * 3 + 4, 1, Math.sin(a) * r * 3 + 4) : 0), W + Math.sin(a) * 0.5 * r * k); };
  const R = [[0.35, 0.056], [0.7, 0.05], [0.94, 0.034], [1, 0]];
  for (let j = 0; j < R.length; j++) for (let i = 0; i < K; i++) {
    const h = (s) => mix(0x8a8078, noise(i * 0.7, j, s) > 0.5 ? 0xb06a78 : 0x5e5a52, 0.5 * hash3(i, j, s));
    if (!j) { f.tri(V(X, 0.062, W), rock(...R[0], i), rock(...R[0], i + 1), h(1), V(0, 1, 0)); continue; }
    const [a, b, d, e] = [rock(...R[j - 1], i), rock(...R[j - 1], i + 1), rock(...R[j], i), rock(...R[j], i + 1)];
    const o = a.clone().sub(V(X, 0, W)).multiplyScalar(j).add(V(0, 0.3, 0));
    f.tri(a, b, d, h(1), o); f.tri(b, e, d, h(2), o);
  }
  for (let i = 0; i < K; i++) f.tri(V(X, 0, W), rock(1, 0, i), rock(1, 0, i + 1), 0x4a4640, V(0, -1, 0));
  const [g, s] = [f.build(true), skin.build(true)];
  Object.assign(s.userData, { clear: true, opacity: 0.2 });
  for (const q of [g, s]) q.userData.photo = true;
  return [g, s];
}
