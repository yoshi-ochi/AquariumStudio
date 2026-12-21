import * as THREE from 'three';
import { body, loft, blade, mix, smooth, wound } from './creatureKit.js';
import { hash3 } from './creatureHerpKit.js';
import { V } from './creatureZone.js';
import { pipe, onPipe } from './creatureCephKit.js';
import { LIMB, diffPose, tagLimb } from './creaturePose.js';

/**
 * コウモリダコ（Vampyroteuthis infernalis）。参照なし型（2026-12-21、第38弾）：写真を使わず、記載の数値と文から組み立てる。
 * 全長（外套の後ろの端〜腕の先。傘をすぼめたとき）を1とし、+X が外套の後ろ。ひれで外套の側へ進み、傘の口は -X を向く。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 全長と外套長 | 最大 28〜30 cm・13 cm | 外套と頭で 0.47 倍 | Wikipedia・Animal Diversity Web |
 * | 腕 | 8本。ほぼ同じ長さで、外套長の約2倍（膜の中の分も含む） | 8本とも同じ | 検索の要約（本文は未確認） |
 * | 腕の間の膜 | 腕の 1/2〜2/3（Gemini の調査では 60〜80%） | 0.78 倍（腕の線の上） | 同上・未確認 |
 * | 目 | 体長 15 cm で径 2.5 cm。赤にも青にも見える | 径 0.088 倍（30 cm で 2.6 cm） | Wikipedia |
 * | ひれ | 成体は1対。長い櫂の形で、外套の後ろの側面につく | 長さは外套長の約半分 | Tree of Life・Naturalis（長さは Gemini の調査で 0.51 倍・未確認） |
 * | 吸盤と触毛 | 触毛は腕の全長に対で並び、吸盤は先の半分だけ | 触毛 片側7本、吸盤は先の半分に3個 | Tree of Life |
 * | 糸 | 2本。第1・第2腕の間のくぼみに収まり、全長の8倍まで伸びる。漂うときは1本を伸ばす | 1本だけ伸ばした姿（短く描く） | Tree of Life |
 * | 発光器 | ひれの後ろに大きな円いもの1対、腹側と腕・膜の外側に小さなもの多数、腕の先が光る | 同じ（数は減らす） | Tree of Life |
 * | 頭の背側 | 両目の間に、淡い光受容斑が2つ | 同じ | Tree of Life・Naturalis |
 * | 色 | 黒地に赤褐色。カリフォルニア沖では赤褐色が勝る。膜の口側が最も黒い | 赤褐色（採取地がモントレー湾） | Tree of Life |
 * | 姿勢 | ふだんは水平。腕と膜を前へ広げて、傘か鐘の形になる | 広げた傘を元の形、すぼめた形を aPoseA | Tree of Life |
 *
 * 推定：外套の輪郭と太さ、傘の開く角度、膜のふちのへこみ、触毛の長さ。
 */
const COLS = 24; // 1周の列。3本に1本が腕の中線（背の正中から 22.5°・67.5°…）
const ang = (i) => ((i + 0.5) / COLS) * Math.PI * 2;
const isArm = (i) => i % 3 === 1;
const WEB = 0.415; // 腕の線の上での、膜のふちまでの長さ
const ARM = 0.53;
// 外套と頭：[x, 半径, 縦の割合]
const BODY = [[0.497, 0.02, 1], [0.484, 0.053, 1], [0.458, 0.086, 1], [0.418, 0.114, 0.98], [0.365, 0.133, 0.96], [0.3, 0.139, 0.95], [0.235, 0.134, 0.94], [0.175, 0.125, 0.94], [0.125, 0.121, 0.95], [0.075, 0.125, 0.96], [0.03, 0.122, 0.97]];
const OUT = [0.12, 0.28, 0.46, 0.64, 0.82, 1]; // 膜の外側の輪（ふちまでの割合）
const IN = [1, 0.8, 0.58, 0.36, 0.16];

/** 傘の断面：腕の付け根からの長さ l の位置と、進む向き。a0 → a1（体軸からの角度）へ滑らかに開く */
function profile(a0, a1, a2) {
  const [n, h] = [60, ARM * 1.02 / 60];
  const T = [[0, 0.122, 0]];
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    const a = a0 + (a1 - a0) * smooth(0, 0.45, t) + (a2 - a1) * smooth(0.55, 1, t);
    const [x, r] = T[k - 1];
    T.push([x - Math.cos(a) * h, r + Math.sin(a) * h, a]);
  }
  return (l) => {
    const f = Math.min(n - 1e-6, Math.max(0, l / h));
    const i = Math.floor(f);
    const [p, q, w] = [T[i], T[i + 1], f - i];
    return [0, 1, 2].map((m) => p[m] + (q[m] - p[m]) * w);
  };
}
const OPEN = profile(0.5, 0.98, 0.5);
const SHUT = profile(0.16, 0.16, -0.3);

function build(c, prof) {
  const { body: red, belly, fin: dark } = c.colors;
  const black = mix(dark, 0x0c0608, 0.62);
  const rust = mix(red, 0x9a4a34, 0.35);
  const pale = c.mark ?? 0xe6c4b4;
  const parts = [];
  const put = (g, tag) => (Object.assign(g.userData, tag), parts.push(g), g);
  /** 腕と膜の面の上の点：角度 a、付け根からの長さ l、面から外へ lift */
  const on = (a, l, lift = 0) => {
    const [x, r, t] = prof(l);
    const R = r + Math.cos(t) * lift;
    return V(x + 0.012 + Math.sin(t) * lift, Math.cos(a) * R * 0.97, Math.sin(a) * R);
  };
  const dirOut = (a, l) => { const t = prof(l)[2]; return V(Math.sin(t), Math.cos(a) * Math.cos(t), Math.sin(a) * Math.cos(t)); };
  /** 膜のふち：腕の間がへこむ */
  const edge = (i) => WEB * (isArm(i) ? 1 : 0.86);

  // ---- 外套・頭・膜の外側・内側を、ふちを回ってつづく1枚の皮にする ----
  const rings = BODY.map(([x, r, k]) => Array.from({ length: COLS }, (_, i) => {
    const a = ang(i);
    const eye = 0.016 * Math.exp(-(((x - 0.052) / 0.04) ** 2) - ((Math.abs(Math.sin(a)) - 1) / 0.2) ** 2); // 目のまわりのふくらみ
    return [x, Math.cos(a) * r * k, Math.sin(a) * (r + eye)];
  }));
  for (const s of OUT) rings.push(Array.from({ length: COLS }, (_, i) => on(ang(i), edge(i) * s, isArm(i) ? 0.007 * (1 - s * 0.4) : -0.006 * Math.sin(Math.PI * s)).toArray()));
  for (const s of IN) rings.push(Array.from({ length: COLS }, (_, i) => on(ang(i), edge(i) * s, (isArm(i) ? -0.017 * (1 - s * 0.45) : -0.012) - 0.03 * (1 - s) ** 2).toArray()));
  const [b, o] = [BODY.length, BODY.length + OUT.length];
  put(loft(rings, (j, i) => {
    const h = hash3(j, Math.min(i, COLS - 1 - i), 3);
    const under = Math.max(0, -Math.cos(ang(i) + Math.PI / COLS));
    if (j >= o - 1) return isArm(i) || isArm(i + 1) ? mix(black, dark, 0.35 + 0.3 * h) : mix(black, 0x060406, 0.4 * h); // 口側はいちばん黒い
    const cloud = 0.5 + 0.5 * Math.sin(j * 1.15 + 1.3 * Math.sin(Math.abs(COLS / 2 - 0.5 - i) * 0.9)); // 黒と赤褐色の、雲のようなむら
    const skin = mix(mix(red, dark, 0.08 + 0.34 * h + 0.38 * cloud), rust, h > 0.74 ? 0.5 : 0.1);
    const arm = j >= b - 1 && (isArm(i) || isArm(i + 1));
    return mix(arm ? mix(skin, rust, 0.35) : skin, black, under * 0.28 + (j >= b && !arm ? 0.25 : 0));
  }), { closed: true });
  // 口：いちばん奥のくちばし
  const mx = on(0, IN[4] * WEB, 0).x + 0.02;
  put(body(pipe([[mx, 0, 0], [mx - 0.03, 0, 0]], [0.018, 0.004], 2), () => 0x2a2024, 5), { closed: true });

  // ---- 腕8本：膜のふちから先が出る。先は白く光る。内側に触毛の列、先の半分に吸盤 ----
  const cirri = [];
  const cups = [];
  const tri = (list, p, q, r, hex) => list.push([p, q, r, hex]);
  for (let k = 0; k < 8; k++) {
    const i = k * 3 + 1;
    const a = ang(i);
    const P = (l, w = 0) => on(a, l, -0.004 + w).toArray();
    const sp = pipe([P(WEB * 0.9), P(WEB * 1.02), P(WEB * 1.12), P(WEB * 1.22), P(ARM)], [[0.012, 0.0125], [0.0108, 0.0112], [0.0088, 0.009], [0.0055, 0.0056], [0.0012, 0.0012]], 6, dirOut(a, WEB).toArray());
    put(body(sp, (j, q) => (q === 2 || q === 3 ? mix(dark, black, 0.4) : mix(mix(red, dark, 0.25 + 0.3 * hash3(j, q, k)), rust, 0.25)), 5), { closed: true });
    const lat = V(0, -Math.sin(a), Math.cos(a));
    const inner = (l) => dirOut(a, l).negate();
    for (let q = 0; q < 7; q++) {
      const l = 0.1 + q * 0.062;
      for (const s of [-1, 1]) {
        const k1 = 1 - 0.62 * smooth(WEB - 0.03, WEB + 0.08, l); // 膜から出た腕は細いので、根もとを腕の面に合わせる
        const p = on(a, l, -0.004 - 0.011 * k1).addScaledVector(lat, s * 0.0095 * k1);
        const e = on(a, l + 0.011, -0.004 - 0.011 * k1).addScaledVector(lat, s * 0.0095 * k1);
        const tip = p.clone().add(e).multiplyScalar(0.5).addScaledVector(inner(l), 0.021).addScaledVector(lat, s * 0.012);
        tri(cirri, p.toArray(), e.toArray(), tip.toArray(), mix(belly, pale, 0.45));
      }
    }
    for (let q = 0; q < 3; q++) {
      const l = 0.27 + q * 0.062;
      const n = inner(l);
      const p = on(a, l, -0.0165);
      const along = lat.clone().cross(n);
      const R = Array.from({ length: 4 }, (_, m) => p.clone().addScaledVector(lat, Math.cos((m * Math.PI) / 2) * 0.0072).addScaledVector(along, Math.sin((m * Math.PI) / 2) * 0.0072).toArray());
      const top = p.clone().addScaledVector(n, 0.006).toArray();
      for (let m = 0; m < 4; m++) tri(cups, top, R[m], R[(m + 1) % 4], mix(belly, pale, 0.65));
    }
  }

  // ---- 発光器：ひれの後ろの大きな1対・腕の先・腹側に散る小さな点。暗い水槽ほど強く光る ----
  const glow = [];
  const spot = (p, n, r, hex, m = 5) => {
    const e1 = V(1, 0, 0).addScaledVector(n, -n.x).normalize();
    const e2 = n.clone().cross(e1);
    const R = Array.from({ length: m }, (_, q) => p.clone().addScaledVector(e1, Math.cos((q / m) * 6.2832) * r).addScaledVector(e2, Math.sin((q / m) * 6.2832) * r).toArray());
    for (let q = 1; q < m - 1; q++) tri(glow, R[0], R[q], R[q + 1], hex);
  };
  const radius = (x) => { let j = 0; while (j < BODY.length - 2 && BODY[j + 1][0] > x) j++; const [p, q] = [BODY[j], BODY[j + 1]]; return p[1] + ((q[1] - p[1]) * (p[0] - x)) / (p[0] - q[0]); };
  for (let k = 0; k < 8; k++) {
    const a = ang(k * 3 + 1);
    for (const s of [-1, 1]) spot(on(a, ARM - 0.02, 0.006 * s), dirOut(a, ARM - 0.02), 0.0085, 0x5a94b4, 4);
  }
  for (let q = 0; q < 26; q++) {
    const a = Math.PI + (hash3(q, 2, 1) - 0.5) * 3.4;
    if (q < 12) {
      const x = 0.1 + 0.33 * hash3(q, 5, 2);
      const r = radius(x) + 0.0025;
      spot(V(x, Math.cos(a) * r * 0.955, Math.sin(a) * r), V(0, Math.cos(a), Math.sin(a)), 0.0036, 0x3f7f9c, 3);
    } else {
      const arm = ang(3 * (q % 8) + 1);
      const l = 0.07 + 0.3 * hash3(q, 7, 4);
      spot(on(arm, l, 0.0105), dirOut(arm, l), 0.0036, 0x3f7f9c, 3);
    }
  }
  const plain = (list) => {
    const g = new THREE.BufferGeometry();
    const col = new THREE.Color();
    g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(([p, q, r]) => [...p, ...q, ...r]), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap((t) => { col.set(t[3]); return [col.r, col.g, col.b, col.r, col.g, col.b, col.r, col.g, col.b]; }), 3));
    return g;
  };

  const face = [];
  for (const s of [-1, 1]) {
    // ---- 目：とても大きく、頭の両脇から張り出す ----
    const E = V(0.05, 0.012, s * 0.128);
    const n = V(-0.16, 0.12, s).normalize();
    const e1 = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const e2 = n.clone().cross(e1);
    const K = 12;
    const R = [[0.052, -0.012, mix(red, dark, 0.4)], [0.046, 0.007, mix(rust, pale, 0.25)], [0.0405, 0.013, 0x9a5a58], [0.0335, 0.0165, 0x86b0c4], [0.0225, 0.0195, 0x0a0d14]].map(([r, d, hex]) => ({ hex, d, r, p: Array.from({ length: K }, (_, q) => {
      const a = ((q + 0.5) / K) * Math.PI * 2;
      return E.clone().addScaledVector(n, d).addScaledVector(e1, Math.sin(a) * r).addScaledVector(e2, Math.cos(a) * r).toArray();
    }) }));
    for (let j = 0; j < R.length - 1; j++) for (let q = 0; q < K; q++) {
      const m = (q + 1) % K;
      const hex = j === 3 ? mix(R[j].hex, 0xc05a54, q % 3 === 0 ? 0.35 : 0.08) : R[j].hex;
      const T = [[R[j].p[q], R[j].p[m], R[j + 1].p[q]], [R[j].p[m], R[j + 1].p[m], R[j + 1].p[q]]];
      for (const [x, y, z] of T) face.push(s > 0 ? [x, z, y, hex] : [x, y, z, hex]);
    }
    const mid = E.clone().addScaledVector(n, 0.0235).toArray();
    R[4].p.forEach((x, q, A) => face.push([mid, x, A[(q + 1) % K], 0x0a0d14]));
    const g = E.clone().addScaledVector(n, 0.025).addScaledVector(e1, 0.0105);
    const G = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, y]) => g.clone().addScaledVector(e1, y * 0.005).addScaledVector(e2, x * 0.005).toArray());
    face.push([G[0], G[1], G[2], 0xf4f8fa], [G[0], G[2], G[3], 0xf4f8fa]);
    // 頭の背側の、淡い光受容斑
    const a = s * 0.36;
    const C0 = V(0.055, Math.cos(a) * 0.1235, Math.sin(a) * 0.1275);
    const nn = V(0, Math.cos(a), Math.sin(a));
    const t = V(0, -Math.sin(a), Math.cos(a));
    const O = Array.from({ length: 8 }, (_, q) => C0.clone().addScaledVector(nn, 0.0015 - 0.0012 * Math.abs(Math.sin((q / 8) * 6.2832))).add(V(Math.cos((q / 8) * 6.2832) * 0.025, 0, 0)).addScaledVector(t, Math.sin((q / 8) * 6.2832) * 0.013).toArray());
    for (let q = 0; q < 8; q++) face.push([C0.clone().addScaledVector(nn, 0.0024).toArray(), O[q], O[(q + 1) % 8], mix(pale, rust, 0.35)]);

    // ---- ひれ：後ろの側面から出る長い櫂。先は丸く、付け根は細い ----
    const root = V(0.372, 0.045, s * 0.118);
    const T = [0, 0.14, 0.34, 0.56, 0.78, 0.93, 1];
    const HW = [0.024, 0.031, 0.042, 0.046, 0.04, 0.023, 0.004];
    const fin = blade(T.map((u) => root.clone().add(V(0.052 * u - 0.012 * u * u, 0.02 * u, s * 0.212 * u)).toArray()), HW, T.map((u) => 0.011 * (1 - u * 0.8)), [1, -0.12, 0], (j, side, q) => mix(mix(red, dark, 0.3 + 0.4 * hash3(j, q, 8)), rust, side ? 0.45 : 0.15));
    put(fin, { closed: true, fin: root.z });
    // ひれの後ろの大きな円い発光器（ふたつき）
    const lx = 0.438;
    const la = s * 1.12;
    const ln = V(0.5, Math.cos(la) * 0.8, Math.sin(la) * 0.8).normalize();
    const lp = V(lx, Math.cos(la) * 0.099, Math.sin(la) * 0.102);
    const u1 = V(1, 0, 0).addScaledVector(ln, -ln.x).normalize();
    const v1 = ln.clone().cross(u1);
    const disc = (r, d) => Array.from({ length: 8 }, (_, q) => lp.clone().addScaledVector(ln, d).addScaledVector(u1, Math.cos((q / 8) * 6.2832) * r).addScaledVector(v1, Math.sin((q / 8) * 6.2832) * r).toArray());
    const [d0, d1] = [disc(0.0185, 0.001), disc(0.0125, 0.0065)];
    for (let q = 0; q < 8; q++) {
      const m = (q + 1) % 8;
      face.push([d0[q], d0[m], d1[q], mix(rust, pale, 0.35)], [d0[m], d1[m], d1[q], mix(rust, pale, 0.35)], [lp.clone().addScaledVector(ln, 0.0085).toArray(), d1[q], d1[m], 0xd8dccc]);
    }
    spot(lp.clone().addScaledVector(ln, 0.0095), ln, 0.0125, 0x3c7f9a, 8);
  }
  for (const [list, tag] of [[cirri, {}], [cups, {}], [face, {}], [glow, { glow: true }]]) put(plain(list), tag);

  // 漏斗：頭の腹側から前へ
  put(body(pipe([[0.075, -0.112, 0], [0.028, -0.138, 0], [-0.008, -0.15, 0]], [[0.022, 0.034], [0.02, 0.028], [0.012, 0.017]], 4), (j) => mix(mix(red, dark, 0.3), rust, j * 0.2), 7), { closed: true });
  // 糸：背側の第1・第2腕の間から、1本だけ長く伸ばす
  const w = ang(2.5);
  const q0 = on(w, 0.05, -0.006);
  const S = [q0.toArray(), on(w, 0.15, 0.03).toArray(), on(w, 0.27, 0.075).toArray()];
  const z = on(w, 0.27, 0.075);
  for (const [dx, dy, dz] of [[-0.12, 0.03, 0.02], [-0.24, 0.01, 0.055], [-0.36, -0.045, 0.05], [-0.47, -0.06, 0.02]]) S.push([z.x + dx, z.y + dy, z.z + dz]);
  put(body(pipe(S, [0.0052, 0.0046, 0.004, 0.0036, 0.0032, 0.0028, 0.0012], 14), (j) => mix(rust, pale, 0.15 + 0.03 * j), 4), { closed: true });
  return parts;
}

/** 傘を広げた形を元とし、すぼめた形へのずれを aPoseA に持たせる（動きは creatureBuilder.js の uMode 9 と lifeDrift.js） */
export function vampire(c) {
  const parts = build(c, OPEN);
  diffPose(parts, build(c, SHUT), 'aPoseA');
  for (const g of parts) {
    if (g.userData.closed) wound([g]);
    Object.assign(g.userData, { wound: true, photo: true });
    const z0 = g.userData.fin;
    if (z0 != null) tagLimb(g, LIMB.WING, (p) => Math.max(0, Math.abs(p.z) - Math.abs(z0)));
  }
  return parts;
}
