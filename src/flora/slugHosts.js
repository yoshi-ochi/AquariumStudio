import { Unit, V, at, rgb, mix, rng, stick, tube, disc, blob, bead } from './floraKit.js';
import { TAU, clamp, smooth, foot, lump, scatter, mound, rock, branch } from './slugHostParts.js';

/**
 * ウミウシが乗る相手（食べもの・すみか）の形。1個体のウミウシの下に敷く一かたまりで、単位はウミウシの体長＝1（使うときに len 倍する）。
 * 原点がウミウシの足の裏、+X が頭、+Y が上。ウミウシの下（FOOT）は平らに保ち、突起を出さない。
 *   crust 岩を覆うカイメン・コケムシ（osc：出水口、cone：円錐の突起、spine：とげ） / finger 指の形に立つカイメン / net 細い管の網（石灰海綿） / hydroid ヒドロ虫の茂み / stalk 1本ずつ立つヒドロ虫 / squirt 群体ボヤ
 *   bush 枝分かれして茂るコケムシ / fan うちわ形の海藻（ハウチワ・ハゴロモ類。fringe：縁の糸の数） / tuft 糸の束の海藻（マユハキモ） / polyps 八放サンゴのポリプ
 *   sand 砂とミズヒキゴカイの糸 / raft 水面に浮くギンカクラゲ
 * どの種にどれを使うかは slugHostData.js。戻り値 { unit, seat: { y, tilt } }（ウミウシを置く高さと、前後の傾き）
 */
function crust(r, o) {
  const u = new Unit();
  rock(u, r);
  const [a, b, pit] = o.c.map((h) => rgb(h));
  const H = (x, z) => lump(x, z, o.k ?? 2) * (o.bump ?? 0.05) * foot(x, z) + 0.03 * smooth(0.55, 0.9, Math.hypot(x, z)) * foot(x, z);
  const g = mound(o.R ?? 1.2, H, { seg: 28, rings: 10, k: o.k ?? 2 });
  u.addFaces(g, (m) => mix(a, b, clamp(0.45 + lump(m.x, m.z, 7) * 0.45 + (r() - 0.5) * 0.3)));
  g.dispose();
  // 出水口：低い煙突と、暗い穴
  for (const [x, z] of scatter(r, o.osc ?? 0, 0.4, 0.98, 0.2)) {
    const w = 0.035 + r() * 0.03;
    const y = H(x, z) - 0.01;
    const lean = V((r() - 0.5) * 0.4, 1, (r() - 0.5) * 0.4);
    const h = (o.pipe ?? 0.06) * (0.7 + r() * 0.6);
    u.add(stick(w * 1.9, w, h, 7), (i, p, v) => mix(a, b, clamp((v.y - y) / h) * 0.9), at([x, y, z], lean));
    u.add(disc(w * 0.94, 7, 1, (t) => (t < 0.5 ? -0.02 : 0)), pit, at(V(x, y, z).addScaledVector(lean.normalize(), h * 0.93), lean));
  }
  // とげ（とげのあるコケムシ）：虫室ごとに立つ短いとげ
  for (const [x, z] of scatter(r, o.spine ?? 0, 0.3, 1.04, 0.062)) u.add(stick(0.016, 0.002, 0.06 + r() * 0.035, 3), (i, p, v) => (v.y > H(x, z) + 0.03 ? b : a), at([x, H(x, z) - 0.01, z], V((r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7)));
  // 円錐の小さな突起（骨格の繊維が表面を持ち上げたもの。角質海綿の特徴）
  for (const [x, z] of scatter(r, o.cone ?? 0, 0.3, 1.02, 0.085)) u.add(stick(0.034, 0.004, 0.05 + r() * 0.02, 4), (i, p, v) => (v.y > H(x, z) + 0.02 ? b : mix(a, b, 0.5)), at([x, H(x, z) - 0.012, z]));
  return { unit: u, seat: { y: 0 } };
}

/** 指の形に立つカイメン。ウミウシは、横に倒れた枝の根元の面を這う */
function finger(r, o) {
  const { unit: u } = crust(r, { ...o, osc: 0, bump: 0.03, R: 0.95 });
  const [a, b, pit] = o.c.map((h) => rgb(h));
  for (const [x, z] of scatter(r, o.n ?? 15, 0.42, 0.95, 0.24)) {
    const L = (0.55 + r() * 0.65) * (z > 0.15 ? 0.4 : 1);
    const p = V(x, -0.05, z);
    const d = V(x * 0.35, 1, z * 0.3).normalize();
    const w = 0.07 + r() * 0.02;
    const pts = [0, 0.3, 0.6, 0.85, 1].map((t) => p.clone().addScaledVector(d, L * t).add(V(Math.sin(t * 4 + x * 9) * 0.05, 0, Math.cos(t * 5 + z * 9) * 0.05)));
    u.add(tube(pts, (t) => w * (t > 0.95 ? 0.45 : 1 - t * 0.2 + 0.1 * Math.sin(t * 17 + x * 5)), 7), (i, q, v) => mix(a, b, clamp(0.3 + (v.y + 0.05) / 1.1 + (r() - 0.5) * 0.2)));
    u.add(disc(w * 0.45, 7, 1, (t) => 0.02 * (1 - t)), b, at(pts[4], d));
    for (let k = 1; k < 4; k++) u.add(disc(0.018, 5, 1), pit, at(pts[k].clone().add(V(0, 0, w * 0.98)), V(0, 0.1, 1)));
  }
  return { unit: u, seat: { y: 0 } };
}

function net(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.12 });
  const [a, b, pit] = o.c.map((h) => rgb(h));
  // 点を散らし、近い点どうしを細い管で結ぶ（2段に重ねて網のかたまりにする）
  const pts = [];
  for (let k = 0; k < 900 && pts.length < 120; k++) {
    const t = r() * TAU;
    const d = Math.sqrt(r()) * 1.05;
    const x = Math.cos(t) * d;
    const z = Math.sin(t) * d;
    const y = -0.08 + (0.05 + r() * 0.17 * foot(x, z)) * (1 - 0.5 * d * d);
    if (pts.every((q) => q.distanceTo(V(x, y, z)) > 0.14)) pts.push(V(x, y, z));
  }
  pts.forEach((p, i) => {
    const near = pts.map((q, j) => [q.distanceTo(p), j]).filter(([, j]) => j > i).sort((m, n) => m[0] - n[0]).slice(0, 3);
    for (const [d, j] of near) {
      if (d > 0.34) continue;
      const mid = p.clone().lerp(pts[j], 0.5).add(V(0, 0.03 * foot(p.x, p.z), 0));
      u.add(tube([p, mid, pts[j]], 0.026, 4), (n, q, v) => mix(a, b, clamp((v.y + 0.08) * 5)));
    }
  });
  for (const [x, z] of scatter(r, 7, 0.45, 0.85, 0.3)) {
    u.add(stick(0.04, 0.034, 0.16, 7), b, at([x, 0.02, z]));
    u.add(disc(0.032, 7, 1, () => 0), pit, at([x, 0.172, z]));
  }
  return { unit: u, seat: { y: 0 } };
}

function hydroid(r, o) {
  const u = new Unit();
  rock(u, r, { top: 0 });
  const [stem, body, tent] = o.c.map((h) => rgb(h));
  const sway = (v) => 0.05 * clamp(v.y / 1.2) ** 2;
  for (const [x, z] of scatter(r, o.n ?? 34, 0.4, 1.15, 0.15)) {
    const out = V(x * 0.35, 1, z * 0.35).normalize();
    branch(u, r, V(x, -0.08, z), out, (o.h ?? 0.2) * (0.8 + r() * 0.4) * (z > 0.15 ? 0.45 : 1), 0.012, 2, { stem, fork: 2, open: 0.5 }, (p, d) => {
      // ポリプ：丸い頭と、開いた触手の輪
      u.add(bead(), body, at(p, d, [0.026, 0.034, 0.026]), sway);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        const g = stick(0.0075, 0.003, 0.085, 3).rotateZ(-1.05 - (k % 2) * 0.35).translate(0.016, 0, 0).rotateY(a);
        u.add(g, tent, at(p, d), sway);
        g.dispose();
      }
    });
  }
  return { unit: u, seat: { y: 0 } };
}

/** 1本ずつ立つヒドロ虫（クダウミヒドラ類）：細い茎の先に、長い触手の輪と短い触手の房、あいだに子のう */
function stalk(r, o) {
  const u = new Unit();
  rock(u, r, { top: 0 });
  const [stem, body, tent] = o.c.map((h) => rgb(h));
  const sway = (v) => 0.06 * clamp(v.y / 1.1) ** 2;
  for (const [x, z] of scatter(r, o.n ?? 12, 0.46, 1.0, 0.36)) {
    const L = (0.5 + r() * 0.35) * (z > 0.15 ? 0.4 : 1);
    const d = V(x * 0.3, 1, z * 0.3).normalize();
    const p = V(x, -0.06, z);
    const q = p.clone().addScaledVector(d, L);
    u.add(tube([p, p.clone().lerp(q, 0.5).add(V(0.03 * Math.sin(x * 9), 0, 0.03)), q], 0.018, 5), stem, null, sway);
    u.add(blob(1), body, at(q.clone().addScaledVector(d, 0.03), d, [0.052, 0.062, 0.052]), sway);
    for (let k = 0; k < 16; k++) {
      const g = tube([V(0.04, 0, 0), V(0.14, 0.035, 0), V(0.23, -0.03 - r() * 0.04, 0)], (t) => 0.0085 * (1 - t * 0.5), 3).rotateY((k / 16) * TAU);
      u.add(g, tent, at(q, d), sway);
      g.dispose();
    }
    for (let k = 0; k < 10; k++) {
      const g = stick(0.006, 0.003, 0.07, 3).rotateZ(-0.5).translate(0.02, 0.07, 0).rotateY((k / 10) * TAU);
      u.add(g, tent, at(q, d), sway);
      g.dispose();
    }
    for (let k = 0; k < 6; k++) u.add(bead(), mix(body, stem, 0.35), at(q.clone().add(V(Math.cos(k) * 0.07, 0.02, Math.sin(k) * 0.07)), d, 0.022), sway);
  }
  return { unit: u, seat: { y: 0 } };
}

function bush(r, o) {
  const u = new Unit();
  rock(u, r, { top: 0 });
  const [stem, tipC] = o.c.map((h) => rgb(h));
  const sway = (v) => 0.04 * clamp(v.y / 1.1) ** 2;
  for (const [x, z] of scatter(r, o.n ?? 9, 0.5, 1.05, 0.3)) {
    branch(u, r, V(x, -0.08, z), V(x * 0.4, 1, z * 0.4).normalize(), 0.24 * (0.8 + r() * 0.4) * (z > 0.2 ? 0.6 : 1), 0.02, 2, { stem, fork: 3, open: 0.7 }, (p, d) => {
      // 枝先：虫室が2列に並ぶ、平たい小枝の束
      for (let k = 0; k < 3; k++) {
        const dir = d.clone().add(V((r() - 0.5) * 1.1, 0.1, (r() - 0.5) * 1.1)).normalize();
        const g = stick(0.017, 0.011, 0.17, 4).scale(1, 1, 0.45);
        u.add(g, (i, q, v) => mix(stem, tipC, clamp(v.distanceTo(p) / 0.13)), at(p, dir), sway);
        g.dispose();
      }
    });
  }
  return { unit: u, seat: { y: 0 } };
}

function squirt(r, o) {
  const u = new Unit();
  rock(u, r);
  const [a, b, pit] = o.c.map((h) => rgb(h));
  const put = (x, z, w, h) => {
    const g = blob(1);
    const top = V(x, 0, z);
    u.add(g, (i, p, v) => mix(a, b, clamp((v.y + 0.1) / (h + 0.1))), at([x, h - w * 0.8 - 0.05, z], [0, r() * 3, 0], [w, w * 0.8 + 0.05, w]));
    g.dispose();
    // 個虫の入水孔：こぶの面に散る点
    for (let k = 0; k < 7; k++) {
      const t = k * 2.4;
      const e = Math.sqrt((k + 0.4) / 7) * 0.8;
      const n = V(Math.cos(t) * e, Math.sqrt(1 - e * e), Math.sin(t) * e);
      const q = V(top.x + n.x * w, h - w * 0.8 - 0.05 + n.y * (w * 0.8 + 0.05), z + n.z * w).addScaledVector(n, -0.004);
      u.add(disc(w * 0.11, 5, 1, () => 0.008), pit, at(q, n));
    }
  };
  // 足の下は低いこぶ、まわりは高いこぶ
  for (let i = -2; i <= 2; i++) for (const z of [-0.13, 0.13]) put(i * 0.24 + (z > 0 ? 0.08 : 0), z, 0.17, 0.0);
  for (const [x, z] of scatter(r, 26, 0.4, 1.02, 0.19)) put(x, z, 0.12 + r() * 0.06, 0.06 + r() * 0.16 * (z > 0.25 ? 0.4 : 1));
  return { unit: u, seat: { y: 0 } };
}

function fan(r, o) {
  const u = new Unit();
  const [a, b, rim] = o.c.map((h) => rgb(h));
  const R = o.R ?? 1.7;
  // 厚みのある、縁の波打つうちわ。ウミウシは葉の面の上（原点）を這う。柄は後ろ下へ伸びる
  const at0 = V(0.55 * R - 0.75, 0, 0);
  const H = (x, z) => 0.05 * lump(x * 0.6, z * 0.6, 3) * foot(x, z) - 0.13 * (Math.hypot(x, z) / R) ** 2;
  for (const side of [1, -1]) {
    const g = disc(1, 40, 9);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = Math.hypot(p.getX(i), p.getZ(i));
      const an = Math.atan2(p.getZ(i), p.getX(i));
      const q = R * t * (1 + 0.05 * Math.sin(an * 5 + 1) * t) * (1 - 0.22 * Math.max(0, -Math.cos(an)) ** 3 * t);
      const x = Math.cos(an) * q + at0.x * 0.4;
      const z = Math.sin(an) * q * 0.86;
      p.setXYZ(i, x, H(x, z) - (side < 0 ? 0.07 * (1 - t ** 4) : 0), z);
    }
    u.addFaces(g, (m) => {
      const t = Math.hypot(m.x - at0.x * 0.4, m.z / 0.86) / R;
      const ring = 0.5 + 0.5 * Math.sin(t * 26); // 成長の輪
      return mix(mix(a, b, clamp(0.25 + ring * 0.25 + r() * 0.35)), rim, smooth(0.86, 1, t) * 0.8);
    });
    g.dispose();
  }
  // 縁の、ほつれた糸
  const fringe = o.fringe ?? 150;
  for (let k = 0; k < fringe; k++) {
    const an = (k / fringe) * TAU;
    const q = R * (1 + 0.05 * Math.sin(an * 5 + 1)) * (1 - 0.22 * Math.max(0, -Math.cos(an)) ** 3) * 0.985;
    const x = Math.cos(an) * q + at0.x * 0.4;
    const z = Math.sin(an) * q * 0.86;
    u.add(stick(0.018, 0.006, 0.02 + r() * 0.045, 3), rim, at([x, H(x, z), z], V(Math.cos(an), (r() - 0.5) * 0.7, Math.sin(an))));
  }
  const s = V(-R * 0.72 + at0.x * 0.4, H(-R * 0.72, 0) - 0.03, 0);
  u.add(tube([s, s.clone().add(V(-0.35, -0.12, 0)), s.clone().add(V(-0.75, -0.5, 0))], (t) => 0.13 - t * 0.03, 8), a);
  return { unit: u, seat: { y: 0.012, tilt: o.tilt ?? 0.5 } };
}

function tuft(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.3 });
  const [a, b] = o.c.map((h) => rgb(h));
  const L = o.L ?? 1.25;
  // 1点から出た細い糸が、ウミウシの重みで外へ倒れて広がる
  for (let k = 0; k < (o.n ?? 300); k++) {
    const t = r() * TAU;
    const q = r();
    const d = V(Math.cos(t), 0, Math.sin(t));
    const len = L * (0.7 + r() * 0.35);
    const up = q < 0.45 ? 0 : (q - 0.45) * 0.75 * foot(d.x * 0.7, d.z * 0.7);
    const side = (r() - 0.5) * 0.35;
    const pt = (s, y) => V(d.x * s * len - d.z * side * s * s, y, d.z * s * len + d.x * side * s * s);
    const pts = [pt(0.04, -0.28), pt(0.22, -0.05 - r() * 0.05), pt(0.55, -0.04 + up * 0.55), pt(0.82, -0.08 + up * 0.75), pt(1, -0.2 + up * 0.6)];
    const c = mix(a, b, r());
    u.add(tube(pts, (s) => 0.0135 * (1 - s * 0.35), 3), (i, p, v) => mix(a, c, clamp(v.length() / 0.5)), null, (v) => 0.035 * clamp(Math.hypot(v.x, v.z) / L) ** 2);
  }
  return { unit: u, seat: { y: 0 } };
}

function polyps(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.01 });
  const [stem, cup, tent] = o.c.map((h) => rgb(h));
  const sway = (v) => 0.03 * clamp(v.y / 0.5) ** 2;
  for (const [x, z] of scatter(r, o.n ?? 46, 0.42, 1.08, 0.15)) {
    const h = (0.14 + r() * 0.14) * (z > 0.2 ? 0.6 : 1);
    const d = V((r() - 0.5) * 0.4 + x * 0.2, 1, (r() - 0.5) * 0.4 + z * 0.2).normalize();
    const p = V(x, -0.06, z);
    u.add(stick(0.034, 0.026, h, 6), (i, q, v) => mix(stem, cup, clamp((v.y + 0.06) / h)), at(p, d), sway);
    // 8本の羽状の触手
    const top = p.clone().addScaledVector(d, h);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      const g = disc(0.052, 5, 1, (t, an) => -0.012 * Math.cos(an) * t, { oval: 0.42 }).translate(0.055, 0.0, 0).rotateZ(0.45).rotateY(a);
      u.add(g, tent, at(top, d), sway);
      g.dispose();
    }
    u.add(disc(0.026, 6, 1), cup, at(top.clone().addScaledVector(d, 0.004), d), sway);
  }
  return { unit: u, seat: { y: 0 } };
}

function sand(r, o) {
  const u = new Unit();
  const [a, b, worm] = o.c.map((h) => rgb(h));
  const H = (x, z) => (0.028 * Math.sin(x * 5 + z * 2.2 + 0.6) + 0.015 * lump(x, z, 2)) * foot(x, z);
  const g = mound(1.45, H, { seg: 30, rings: 12, edge: 0.08, drop: 0.2 });
  u.addFaces(g, () => mix(a, b, r()));
  g.dispose();
  for (let k = 0; k < 70; k++) {
    const t = r() * TAU;
    const d = 0.35 + r() * 0.95;
    const x = Math.cos(t) * d;
    const z = Math.sin(t) * d;
    u.add(bead(), mix(b, rgb([0xffffff, 0x8a7a68, 0xd8a890][k % 3]), 0.6), at([x, H(x, z), z], [0, r() * 3, 0], 0.012 + r() * 0.014));
  }
  // ミズヒキゴカイの仲間：体は砂の中、糸のような触手・えらだけが砂の上へ出る
  for (const [x, z] of scatter(r, 3, 0.55, 0.95, 0.6)) for (let k = 0; k < 13; k++) {
    const t = r() * TAU;
    const L = 0.16 + r() * 0.2;
    const pt = (s, y) => V(x + Math.cos(t + s * 1.4) * L * s, H(x, z) + y, z + Math.sin(t + s * 1.4) * L * s);
    u.add(tube([pt(0, -0.02), pt(0.3, 0.05 + r() * 0.05), pt(0.65, 0.03), pt(1, 0.012)], (s) => 0.011 * (1 - s * 0.5), 3), worm, null, 0.004);
  }
  return { unit: u, seat: { y: 0 } };
}

function raft(r, o) {
  const u = new Unit();
  const [disk, rim, tent] = o.c.map((h) => rgb(h));
  // ギンカクラゲ：水面の円い盤と、放射状に広がる青い触手。ウミウシの頭の先に浮く
  const c = V(0.74, 0, 0.06);
  const g = disc(0.36, 24, 5, (t) => 0.025 * (1 - t * t));
  u.addFaces(g, (m) => mix(disk, rim, smooth(0.26, 0.34, Math.hypot(m.x - c.x, m.z - c.z)) * 0.9 + (r() - 0.5) * 0.1), at(c));
  g.dispose();
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * TAU + r() * 0.05;
    const L = 0.2 + r() * 0.16;
    const d = V(Math.cos(a), 0, Math.sin(a));
    const p = (s, y) => c.clone().addScaledVector(d, 0.34 + L * s).setY(y);
    u.add(tube([p(0, 0), p(0.5, -0.015), p(1, -0.05 - r() * 0.05)], 0.0085, 3), tent, null, 0.01);
    if (k % 2) u.add(bead(), rim, at(p(1, -0.07), [0, 0, 0], 0.016), 0.01);
  }
  return { unit: u, seat: { y: -0.05 } };
}

const KINDS = { crust, finger, net, hydroid, stalk, bush, squirt, fan, tuft, polyps, sand, raft };

/** 台を1つ作る。spec = { kind, c: 色, …形の値 } */
export const buildHostUnit = (spec, seed = 1) => KINDS[spec.kind](rng(seed * 7919 + 17), spec);
