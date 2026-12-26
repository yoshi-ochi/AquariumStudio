import { V, mixHex, rnd, loft, feeler, finish } from './kit106.js';

/**
 * 第106弾：殻のある2種。全長1、+X が頭、y=0 が底、左は −Z。
 *   ベニヤカタガイ：象牙色の丸い殻に、薄紅の幅の広い帯が2本、境に黒い線。体は半透明の白で、ふちが白い。殻長は体長の約 0.55
 *   ユリヤガイ：左右2枚の緑の殻を背のちょうつがいでつなぐ。殻頂のすぐ下が大きくくぼむ。体も緑で、筒に巻いた触角
 */
/** 塊ごとに面の向きをそろえる：flat は薄いひれ（上向き）、そうでなければ閉じた塊（外向き） */
function face(list, flat) {
  const sum = list.reduce((k, [a, b, c]) => k + (flat ? b.clone().sub(a).cross(c.clone().sub(a)).y : a.dot(b.clone().cross(c))), 0);
  return sum < 0 ? list.map(([a, b, c, hex]) => [a, c, b, hex]) : list;
}

export function beniyakata() {
  const out = [];
  const film = [];
  const [SOFT, EDGE, IV, PK, K] = [0xd2d6d6, 0xffffff, 0xf0ebe0, 0xe8a0ae, 0x1a1618];
  // 足と外套：大きさの違う2枚の薄いひれ。ふちは白い
  const N = 30;
  const skirt = (cx, L, W, y0, amp, nw, ph, tail) => {
    const ring = (k, y, w) => Array.from({ length: N }, (_, i) => {
      const a = (i / N) * 6.2832;
      const c = Math.cos(a);
      const x = c < 0 ? L * tail * c : L * c; // 後ろは長く、細くとがる
      const wide = W * Math.sin(a) * (c < 0 ? 1 - 0.32 * c * c : 1);
      return V(cx + x * k, Math.max(0.003, y + w * Math.sin(a * nw + ph) + 0.3 * w * Math.sin(a * (nw + 3) + 2)), wide * k);
    });
    const rs = [[0.45, y0 + 0.05, 0], [0.76, y0 + 0.03, amp * 0.4], [0.955, y0 + 0.014, amp], [1, y0 + 0.016, amp * 1.1]].map((r) => ring(...r));
    const [clear, rim] = [[], []];
    for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const hex = r === 2 ? EDGE : mixHex(SOFT, r ? 0xe2e6e6 : 0xc6cccc, rnd(i, r + ph));
      (r === 2 ? rim : clear).push([rs[r][i], rs[r + 1][i], rs[r][j], hex], [rs[r + 1][i], rs[r + 1][j], rs[r][j], hex]);
    }
    for (let i = 0; i < N; i++) clear.push([rs[0][i], rs[0][(i + 1) % N], V(cx, y0 + 0.062, 0), SOFT]);
    film.push(...face(clear, true));
    out.push(...face(rim, true));
  };
  skirt(0.02, 0.4, 0.23, 0, 0.012, 6, 1, 1.3);
  skirt(-0.02, 0.3, 0.2, 0.045, 0.018, 5, 3, 1.05);
  // 頭：前へ2枚・後ろ（殻の前）へ2枚の、やわらかい張り出し
  const leaf = (o, d, l, w, up) => {
    const side = V(-d.z, 0, d.x).normalize();
    const at = (u, f) => o.clone().addScaledVector(d, l * u).addScaledVector(side, w * f * Math.sin(Math.PI * (0.22 + 0.62 * u))).add(V(0, up * u + 0.012 * Math.sin(f * 3 + u * 4) * u, 0));
    const [us, fs] = [[0, 0.45, 0.88, 1], [-1, 0, 1]];
    const list = [];
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const hex = i === 2 ? EDGE : mixHex(SOFT, 0xe2e6e6, rnd(i, k + up * 90)); list.push([at(us[i], fs[k]), at(us[i + 1], fs[k]), at(us[i], fs[k + 1]), hex], [at(us[i + 1], fs[k]), at(us[i + 1], fs[k + 1]), at(us[i], fs[k + 1]), hex]); }
    out.push(...face(list, true));
  };
  for (const s of [-1, 1]) {
    leaf(V(0.34, 0.066, s * 0.03), V(0.78, 0, s * 0.62).normalize(), 0.17, 0.062, -0.004);
    leaf(V(0.31, 0.085, s * 0.045), V(-0.42, 0, s).normalize(), 0.135, 0.056, 0.06);
  }
  // 透ける足の中の、体の芯
  for (const [pts, r0, r1, hex] of [[[V(0.18, 0.085, 0), V(0.3, 0.08, 0), V(0.41, 0.052, 0)], 0.062, 0.043, 0xdadedc], [[V(0.24, 0.036, 0), V(-0.1, 0.036, 0), V(-0.4, 0.022, 0)], 0.034, 0.016, 0xc8c4bc]]) {
    const list = [];
    feeler(list, pts, r0, r1, [[0, hex], [0.5, mixHex(hex, 0xf4f4f0, 0.4)]], { sides: 7 });
    out.push(...face(list, false));
  }
  for (const s of [-1, 1]) feeler(out, [V(0.352, 0.11, s * 0.02), V(0.366, 0.118, s * 0.025)], 0.0085, 0.006, [[0, 0x121216]], { sides: 5, m: 1 }); // 目
  const shell = [];
  // 殻：球に近い卵形。前が広い口、後ろが低い殻頂。帯の境の位置に輪切りを置き、帯はわずかに斜めに巻く
  const [xf, xa, R, cy] = [0.245, -0.305, 0.2, 0.222];
  const K1 = 20;
  const rad = (t) => R * Math.sin(Math.PI * (0.045 + 0.9 * t)) ** 0.52;
  const at = (t, a, lift = 0) => {
    const tt = Math.min(1, Math.max(0, t + 0.018 * Math.sin(Math.PI * t) * Math.sin(a))); // 巻きの傾き
    return V(xf + (xa - xf) * tt, cy + (rad(tt) + lift) * Math.cos(a), (rad(tt) + lift) * Math.sin(a));
  };
  // [輪切りの位置, その手前の帯の色]
  const cuts = [[0], [0.05, IV], [0.12, IV], [0.2, IV], [0.225, K], [0.31, PK], [0.4, PK], [0.425, K], [0.51, IV], [0.59, IV], [0.615, K], [0.7, PK], [0.785, PK], [0.812, K], [0.89, IV], [0.955, IV], [1, 0xf0dccc]];
  for (let i = 1; i < cuts.length; i++) for (let k = 0; k < K1; k++) {
    const [a, b] = [(k / K1) * 6.2832, ((k + 1) / K1) * 6.2832];
    const c = cuts[i][1];
    const hex = c === K ? K : mixHex(c, c === PK ? 0xf4b4be : 0xfcf8ec, rnd(i * 21 + k, 7));
    const [t0, t1] = [cuts[i - 1][0], cuts[i][0]];
    shell.push([at(t0, a), at(t0, b), at(t1, a), hex], [at(t0, b), at(t1, b), at(t1, a), hex]);
  }
  for (let k = 0; k < K1; k++) { const [a, b] = [(k / K1) * 6.2832, ((k + 1) / K1) * 6.2832]; shell.push([at(1, a), at(1, b), V(xa - 0.008, cy, 0), PK], [at(0, b), at(0, a), V(xf - 0.03, cy, 0), SOFT]); }
  const c = V((xf + xa) / 2, cy, 0);
  const out2 = shell[0][0].clone().sub(c).dot(shell[0][1].clone().sub(shell[0][0]).cross(shell[0][2].clone().sub(shell[0][0]))) < 0;
  out.push(...(out2 ? shell.map(([p, q, r, hex]) => [p, r, q, hex]) : shell));
  const parts = finish(out, film, 0.62);
  parts.forEach((g) => { g.userData.wound = true; });
  return parts;
}

export function yuriyagai() {
  const out = [];
  const [G, L, D] = [0x58bc34, 0x8cd858, 0x2f8a26];
  const B = loft(out, {
    w: [[0, 0.05], [0.05, 0.07], [0.15, 0.066], [0.4, 0.085], [0.7, 0.062], [0.88, 0.03], [1, 0.003]], h: [[0, 0.055], [0.05, 0.09], [0.15, 0.11], [0.4, 0.14], [0.7, 0.1], [0.88, 0.04], [1, 0.005]],
    n: 13, foot: 1.12, sole: 0xa8dc80, paint: (q) => mixHex(0x74c848, 0x62b83a, q.r),
  });
  for (let i = 0; i < 12; i++) B.blob(0.02 + 0.17 * rnd(i, 1), 0.8 * (rnd(i, 2) * 2 - 1), 0.0045, 0xd8f4b8, { sides: 5, seed: i });
  for (const s of [-1, 1]) {
    // 筒に巻いた触角：外の面に溝、先は開いた口
    const p = B.P(0.07, s * 0.46).add(V(0, -0.006, 0));
    const e = p.clone().add(V(0.075, 0.105, s * 0.07));
    const m = p.clone().lerp(e, 0.5).add(V(0.012, 0.004, 0));
    feeler(out, [p, m, e, e.clone().add(V(-0.006, -0.008, -s * 0.004))], 0.019, 0.02, [[0, 0x74c848], [0.5, L], [0.84, D]], { sides: 7 });
    const g = (u) => p.clone().lerp(e, u).add(V(0.012 * Math.sin(u * 3), 0.004, s * 0.0195));
    const w = V(0.0034, 0.001, 0);
    out.push([g(0.12), g(0.55).add(w), g(0.55).sub(w), D], [g(0.55).add(w), g(0.93), g(0.55).sub(w), D]);
    B.blob(0.13, s * 0.36, 0.0085, 0x10140e, { sides: 7, jag: 0, lift: 0.004 }); // 目
    B.blob(0.13, s * 0.36, 0.013, 0xd8f4b8, { sides: 8, jag: 0, lift: 0.0025 });
  }
  // 2枚の殻：背のちょうつがいでつながり、下へ向かって少し開く。輪郭は殻頂がやや後ろの、角の丸い三角に近い卵形
  const [cx, cy, open] = [-0.09, 0.275, 0.13];
  const N = 22;
  const umbo = [-0.055, 0.165]; // 殻頂（中心から）
  const edge = (a) => { // a：真上 0 → 前 → 下 → 後ろ。上は殻頂へ向かってせばまる
    const [sx, sy] = [Math.sin(a), Math.cos(a)];
    const k = 1 / (Math.abs(sx) ** 2.2 + Math.abs(sy) ** 2.2) ** (1 / 2.2);
    const up = Math.max(0, sy);
    return [(sx > 0 ? 0.36 : 0.31) * sx * k * (1 - 0.3 * up) + umbo[0] * up * up, (sy > 0 ? 0.19 : 0.205) * sy * k];
  };
  const valve = (s) => {
    const at = (r, i, lift = 0) => {
      const [ex, ey] = edge((i / N) * 6.2832);
      const q = (1 - r) * 0.8; // 成長線は殻頂の近くへ集まる
      const [x, y] = [ex * r + umbo[0] * q, ey * r + umbo[1] * q];
      const m = Math.min(1, r / 0.42);
      const dip = 0.045 * Math.exp(-(((x - umbo[0] - 0.075) / 0.06) ** 2) - ((y - umbo[1] + 0.05) / 0.04) ** 2); // 殻頂のすぐ下の大きなくぼみ
      const z = 0.142 * Math.max(0, 1 - r ** 2.8) ** 0.55 * (0.62 + 0.38 * m * m * (3 - 2 * m)) - dip * Math.min(1, (1 - r) * 5) + lift;
      return V(cx + x, cy + y - open * z * 0.25, s * (z + open * (0.19 - y) * 0.9 + 0.004));
    };
    const rs = [0, 0.24, 0.45, 0.64, 0.8, 0.92, 1];
    for (let r = 0; r < 6; r++) for (let i = 0; i < N; i++) {
      const hex = r === 5 ? mixHex(L, 0xb4e878, rnd(i, 3)) : mixHex(r % 2 ? G : 0x4cb030, r % 2 ? 0x68c840 : 0x5cbc38, rnd(i + r * 23, s + 4));
      const [a, b, c, d] = [at(rs[r], i), at(rs[r], i + 1), at(rs[r + 1], i), at(rs[r + 1], i + 1)];
      const m = a.clone().add(d).multiplyScalar(0.5);
      const pit = Math.exp(-(((m.x - cx - umbo[0] - 0.075) / 0.06) ** 2) - ((m.y - cy - umbo[1] + 0.065) / 0.045) ** 2); // くぼみは陰って濃い
      const h = mixHex(hex, 0x256e20, 0.75 * pit);
      if (r) out.push([a, b, c, h]);
      out.push([b, d, c, h]);
    }
    for (const r of [0.56, 0.76]) for (let i = 0; i < N; i++) { // 成長線
      const [a, b, c, d] = [at(r, i, 0.0026), at(r, i + 1, 0.0026), at(r + 0.02, i, 0.0026), at(r + 0.02, i + 1, 0.0026)];
      out.push([a, b, c, D], [b, d, c, D]);
    }
  };
  valve(1);
  valve(-1);
  // 殻の中をうめる体（前と下のすき間から見える）
  const inner = [];
  for (let i = 0; i < 12; i++) {
    const ring = (x, y0, y1, w) => Array.from({ length: 7 }, (_, k) => { const a = (k / 6) * Math.PI; return V(x, y0 + (y1 - y0) * Math.sin(a), w * Math.cos(a)); });
    const u = (j) => { const f = j / 12; const e = Math.sin(Math.PI * (0.06 + 0.93 * f)) ** 0.6; return ring(cx + 0.31 - 0.5 * f, 0.09, 0.09 + 0.3 * e, 0.012 + 0.062 * e); };
    const [a, b] = [u(i), u(i + 1)];
    for (let k = 0; k < 6; k++) inner.push([a[k], a[k + 1], b[k], mixHex(0x7ccc4c, 0x64b83c, rnd(i, k))], [a[k + 1], b[k + 1], b[k], mixHex(0x7ccc4c, 0x64b83c, rnd(i, k + 9))]);
    if (i === 0) for (let k = 0; k < 6; k++) inner.push([a[k], a[k + 1], V(a[0].x, 0.09, 0), 0x7ccc4c]);
  }
  out.push(...inner);
  // 左の殻の殻頂に残る、小さな巻いた幼い殻
  const c0 = V(cx + umbo[0] + 0.004, cy + umbo[1] + 0.012, -0.05);
  feeler(out, Array.from({ length: 6 }, (_, i) => c0.clone().add(V(Math.cos(i * 1.05) * (0.015 - 0.0022 * i), Math.sin(i * 1.05) * (0.015 - 0.0022 * i), -0.003 * i))), 0.01, 0.006, [[0, L]], { sides: 4, m: 1 });
  return finish(out);
}
