import { Unit, V, at, rgb, mix, rng, stick, tube, disc, blob, bead } from './floraKit.js';
import { TAU, clamp, smooth, foot, lump, scatter, mound, rock, branch } from './slugHostParts.js';
import { sponge } from './slugHostSponge.js';
import { codium, grape, plume, disks, laurel, grass, kelp } from './slugHostAlgae.js';
import { feather, tree, cup, anemone, gorgon, tunicate, soft, vase } from './slugHostCnidaria.js';

/**
 * ウミウシが乗る相手（食べもの・すみか）の形。1個体のウミウシの下に敷く一かたまりで、単位はウミウシの体長＝1（使うときに len 倍する）。
 * 原点がウミウシの足の裏、+X が頭、+Y が上。ウミウシの下（FOOT）は平らに保ち、突起を出さない。
 *   sponge 岩を覆うカイメン・群体ボヤ（質感は slugHostSponge.js） / crust とげのあるコケムシ / finger 指の形に立つカイメン / hydroid ヒドロ虫の茂み / stalk 1本ずつ立つヒドロ虫
 *   web 枝が網につながった八放サンゴ（ポリプは縮んで色の点になる） / bush 枝分かれして茂るコケムシ / fan うちわ形の海藻（fringe：縁の糸、grain：付いた砂粒、line：縦の細い筋）
 *   sand 砂とミズヒキゴカイの糸 / raft 水面に浮くギンカクラゲ
 *   codium ミル / grape 海ぶどう類 / plume ハネモ（slugHostAlgae.js） ／ feather 羽状のヒドロ虫 / tree 樹枝状のヒドロ虫 / cup イボヤギ類 / anemone イソギンチャク / gorgon ヤギ類 / tunicate 群体ボヤ（slugHostCnidaria.js）
 *   disks サボテングサ / laurel 紅藻（ソゾ） / grass アマモ / kelp コンブの葉（slugHostAlgae.js） ／ soft ウミキノコ類 / vase ホヤ（slugHostCnidaria.js）
 * どの種にどれを使うかは slugHostData.js。戻り値 { unit, seat: { y, tilt } }（ウミウシを置く高さと、前後の傾き）
 */
function crust(r, o) {
  const u = new Unit();
  rock(u, r);
  const [a, b] = o.c.map((h) => rgb(h));
  const H = (x, z) => lump(x, z, o.k ?? 2) * (o.bump ?? 0.05) * foot(x, z) + 0.03 * smooth(0.55, 0.9, Math.hypot(x, z)) * foot(x, z);
  const g = mound(o.R ?? 1.2, H, { seg: 28, rings: 10, k: o.k ?? 2 });
  u.addFaces(g, (m) => mix(a, b, clamp(0.45 + lump(m.x, m.z, 7) * 0.45 + (r() - 0.5) * 0.3)));
  g.dispose();
  // とげ（とげのあるコケムシ）：虫室ごとに立つ短いとげ
  for (const [x, z] of scatter(r, o.spine ?? 0, 0.3, 1.04, 0.062)) u.add(stick(0.016, 0.002, 0.06 + r() * 0.035, 3), (i, p, v) => (v.y > H(x, z) + 0.03 ? b : a), at([x, H(x, z) - 0.01, z], V((r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7)));
  return { unit: u, seat: { y: 0 } };
}

/** 指の形に立つカイメン。ウミウシは、横に倒れた枝の根元の面を這う */
function finger(r, o) {
  const { unit: u } = crust(r, { ...o, bump: 0.03, R: 0.95 });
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
    branch(u, r, V(x, -0.08, z), V(x * 0.4, 1, z * 0.4).normalize(), 0.24 * (0.8 + r() * 0.4) * (z > 0.2 ? o.low ?? 0.6 : 1), 0.02, 2, { stem, fork: 3, open: 0.7 }, (p, d) => {
      // 枝先：虫室が2列に並ぶ、平たい小枝の束
      for (let k = 0; k < 3; k++) {
        const dir = d.clone().add(V((r() - 0.5) * 1.1, 0.1, (r() - 0.5) * 1.1)).normalize();
        const g = stick(0.017, 0.011, 0.17 * (o.low && z > 0.2 ? 0.55 : 1), 4).scale(1, 1, 0.45);
        u.add(g, (i, q, v) => mix(stem, tipC, clamp(v.distanceTo(p) / 0.13)), at(p, dir), sway);
        g.dispose();
      }
    });
  }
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
      const line = o.line ? 0.4 * Math.sin(m.z * 46 + Math.sin(m.x * 2) * 2) : ring * 0.25;
      return mix(mix(a, b, clamp(0.3 + line + r() * 0.35)), rim, smooth(0.86, 1, t) * 0.8);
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
  // 葉の面に付いた砂粒
  for (const [x, z] of scatter(r, o.grain ?? 0, 0.2, R * 0.82, 0.03)) u.add(bead(), rgb([0xd8d2bc, 0xc8a878, 0x8a9468][Math.floor(r() * 3)]), at([x, H(x, z), z], [0, r() * 3, 0], 0.008 + r() * 0.01));
  const s = V(-R * 0.72 + at0.x * 0.4, H(-R * 0.72, 0) - 0.03, 0);
  u.add(tube([s, s.clone().add(V(-0.35, -0.12, 0)), s.clone().add(V(-0.75, -0.5, 0))], (t) => 0.13 - t * 0.03, 8), a);
  return { unit: u, seat: { y: 0.012, tilt: o.tilt ?? 0.5 } };
}

/** 枝が網につながった八放サンゴ。ウミウシは太い枝に沿って這う。縮んだポリプは、枝の面の色の点 */
function web(r, o) {
  const u = new Unit();
  rock(u, r, { top: -0.26 });
  const [a, b, dot, dotDark] = o.c.map((h) => rgb(h));
  const pts = [-1.05, -0.62, -0.2, 0.22, 0.64, 1.06].map((x) => V(x, -0.1, Math.sin(x * 3) * 0.03));
  const main = pts.length;
  for (let k = 0; k < 1600 && pts.length < 34; k++) {
    const t = r() * TAU;
    const d = Math.sqrt(r()) * 1.2;
    const p = V(Math.cos(t) * d, -0.1 - 0.16 * d ** 3 + (r() - 0.5) * 0.06, Math.sin(t) * d * 0.95);
    if (Math.abs(p.z) > 0.26 && pts.every((q) => q.distanceTo(p) > 0.3)) pts.push(p);
  }
  const skin = (n, g, v) => mix(a, b, clamp(0.55 + (v.y + 0.1 + 0.16 * Math.hypot(v.x, v.z) ** 3) * 4 + lump(v.x, v.z, 3) * 0.2));
  pts.forEach((p, i) => u.add(blob(1), skin, at(p, [0, i, 0], i < main ? 0.118 : 0.1))); // 枝のつなぎ目
  const done = new Set();
  const limb = (i, j) => {
    const key = `${Math.min(i, j)},${Math.max(i, j)}`;
    if (i === j || done.has(key)) return;
    done.add(key);
    const [p, q] = [pts[i], pts[j]];
    const w = (i < main && j < main ? 0.115 : 0.085) * (0.9 + r() * 0.2);
    const m = p.clone().lerp(q, 0.5).add(i < main && j < main ? V() : V((r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.08));
    u.add(tube([p, p.clone().lerp(m, 0.5), m, m.clone().lerp(q, 0.5), q], w, 7), skin);
    const L = p.distanceTo(q);
    const along = q.clone().sub(p).normalize();
    const side = V(-along.z, 0, along.x).normalize();
    for (let d = 0.05, e = 0; d < L; d += 0.075, e++) for (const s of e % 2 ? [-0.85, 0.5] : [-0.2, 1.05]) {
      const an = s + (r() - 0.5) * 0.4;
      const n = V(0, Math.cos(an), 0).addScaledVector(side, Math.sin(an));
      const t = clamp((d + r() * 0.04) / L);
      const c = t < 0.5 ? p.clone().lerp(m, t * 2) : m.clone().lerp(q, t * 2 - 1);
      if (c.y + n.y * w > -0.01 && foot(c.x, c.z) < 0.3) continue;
      const e = c.addScaledVector(n, w * 0.96);
      const g = 0.02 + r() * 0.01;
      u.add(disc(g, 5, 1, (h) => 0.008 * (1 - h)), (i2, p2, v) => (v.distanceTo(e) < g * 0.6 ? dotDark : dot), at(e, n));
    }
  };
  for (let i = 0; i < main - 1; i++) limb(i, i + 1);
  for (let i = main; i < pts.length; i++) pts.map((q, j) => [q.distanceTo(pts[i]), j]).filter(([d]) => d > 0 && d < 0.62).sort((m, n) => m[0] - n[0]).slice(0, 3).forEach(([, j]) => limb(i, j));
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

const KINDS = { sponge, crust, finger, hydroid, stalk, bush, web, fan, sand, raft, codium, grape, plume, feather, tree, cup, anemone, gorgon, tunicate, disks, laurel, grass, kelp, soft, vase };

/** 台を1つ作る。spec = { kind, c: 色, …形の値 } */
export const buildHostUnit = (spec, seed = 1) => KINDS[spec.kind](rng(seed * 7919 + 17), spec);
