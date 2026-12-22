import { times, rng } from './kit.js';
import { DARKWOOD, WOOD, blade, frond, pot } from './parts.js';

/** 観葉植物（小さな鉢植えから大木まで）。モンステラ・ケンチャヤシ・ウンベラータは decorBuilders.js */
const PI = Math.PI;
const BARK = [0x5a4632, 0x8a7458];
const SOIL = 0x3a2a1c;

/**
 * 根元から先へ伸びる葉。rx：0 で真上、PI/2 で水平。先は垂れる（droop）。
 * form：'heart'（根元が広い）・'fiddle'（先が広い）・ふつうは楕円
 */
export function leaf(k, len, wid, c, x, y, z, { form, droop = 0.25, fold = 0.25, n = 4, ...o } = {}) {
  const width = (v) => (form === 'heart' ? Math.sin(PI * Math.min(1, 0.22 + v * 0.78)) ** 0.75 : form === 'fiddle' ? Math.sin(PI * v ** 1.35) ** 0.7 * (0.55 + v * 0.5) : Math.sin(PI * v) ** 0.75);
  k.surf(2, n, (u, v) => {
    const w = wid * (v === 0 ? (form === 'heart' ? 0.3 : 0.06) : v === 1 ? 0.02 : width(v));
    const back = form === 'heart' ? Math.abs(u - 0.5) * 2 * (1 - v) * len * 0.22 : 0; // ハート形の根元の切れ込み
    return [(u - 0.5) * w, v * len - back, droop * len * v * v - Math.abs(u - 0.5) * w * fold];
  }, c, x, y, z, o);
}

/** 先へ細くなる幹・枝・根 */
export function limb(k, pts, r0, r1, c = BARK, { seg = 9, n = 12, wob = 0 } = {}) {
  const at = (t) => {
    const f = Math.min(pts.length - 1.0001, Math.max(0, t * (pts.length - 1)));
    const i = Math.floor(f);
    const q = f - i;
    const s = q * q * (3 - 2 * q) * 0.5 + q * 0.5;
    return pts[i].map((a, j) => a + (pts[i + 1][j] - a) * s);
  };
  k.surf(seg, n, (u, v) => {
    const p = at(v);
    const [a, b] = [at(v - 0.03), at(v + 0.03)];
    const d = b.map((q, j) => q - a[j]);
    const L = Math.hypot(...d) || 1;
    const [dx, dy, dz] = d.map((q) => q / L);
    // 向きに直交する2本の軸
    const side = Math.abs(dy) > 0.95 ? [1, 0, 0] : [-dz, 0, dx];
    const sl = Math.hypot(...side);
    const s = side.map((q) => q / sl);
    const e = [dy * s[2] - dz * s[1], dz * s[0] - dx * s[2], dx * s[1] - dy * s[0]];
    const t = u * PI * 2;
    const r = (r0 + (r1 - r0) * v) * (1 + Math.sin(t * 3 + v * 9) * wob);
    return p.map((q, j) => q + (Math.cos(t) * s[j] + Math.sin(t) * e[j]) * r);
  }, (u, v) => (Math.sin(u * 40 + v * 13) > 0.1 ? c[0] : c[1]));
}

/** 葉の茂み：暗い芯のまわりに葉を散らす。blobs = [[x, y, z, 半径], …] */
function canopy(k, blobs, n, len, wid, colors, seed, o = {}) {
  const r = rng(seed);
  for (const [x, y, z, R] of blobs) {
    k.ball(R * 0.64, 0x2f6a34, x, y, z, { s: [1, 0.62, 1], seg: 10, rows: 7 });
    times(n, () => {
      const a = r() * PI * 2;
      const e = Math.asin(r() * 1.5 - 0.5); // 下側は少なめ
      const q = R * (0.55 + r() * 0.42);
      leaf(k, len * (0.8 + r() * 0.4), wid, colors[Math.floor(r() * colors.length)], x + Math.cos(a) * Math.cos(e) * q, y + Math.sin(e) * q * 0.72, z + Math.sin(a) * Math.cos(e) * q, { ry: PI / 2 - a + (r() - 0.5), rx: 1.3 - e * 0.6 + (r() - 0.5) * 0.7, n: 2, ...o });
    });
  }
}

/** 丸い大きな植えます（大木用） */
function tub(k, r, h, c) {
  k.lathe([[0.001, 0], [r * 0.88, 0], [r, h], [r * 0.92, h], [r * 0.9, h - 0.06], [0.001, h - 0.06]], c, 0, 0, 0, { seg: 32 });
  k.cyl(r * 0.9, 0.012, SOIL, 0, h - 0.055, 0, { seg: 28 });
}

export const PLANTS = {
  // ---- 小さな鉢植え
  pothos(k) {
    // 木の台に置いた鉢から垂れる
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.rod([x * 0.16, 0, z * 0.16], [x * 0.11, 0.56, z * 0.11], 0.013, DARKWOOD);
    k.cyl(0.17, 0.025, WOOD, 0, 0.56, 0, { seg: 22 });
    k.at(0, 0.585, 0, {}, () => pot(k, 0.12, 0.17, 0xf0ece4, 0, 0));
    const r = rng(4);
    times(11, (i) => {
      const a = (i / 11) * PI * 2;
      const len = 0.16 + ((i * 5) % 7) * 0.05;
      const p = (q) => [Math.cos(a) * (0.09 + Math.min(0.08, q * 0.3)), 0.76 - Math.max(0, q - 0.12) * len * 1.15, Math.sin(a) * (0.09 + Math.min(0.08, q * 0.3))];
      k.tube([0, 0.2, 0.5, 0.8, 1].map(p), 0.004, 0x7a9a4a, { n: 10, seg: 4 });
      times(Math.round(3 + len * 10), (j, n) => leaf(k, 0.085, 0.075, r() > 0.3 ? 0x5fa83c : 0xb4d068, ...p((j + 0.5) / n), { form: 'heart', ry: PI / 2 - a + (j % 2 ? 0.8 : -0.8), rx: 1.9 + r() * 0.4 }));
    });
    times(14, (i) => leaf(k, 0.1, 0.085, i % 3 ? 0x5fa83c : 0xa4c85c, Math.cos(i * 2.4) * 0.05, 0.77 + (i % 4) * 0.02, Math.sin(i * 2.4) * 0.05, { form: 'heart', ry: i * 2.4, rx: 0.5 + (i % 3) * 0.3 }));
  },
  sansevieria(k) {
    pot(k, 0.15, 0.22, 0x2f3a40, 0, 0);
    const c = (u, v) => (u === 0.5 ? (Math.floor(v * 8) % 2 ? 0x2f6a40 : 0x5a8a5a) : 0xd8cc6a);
    times(15, (i) => {
      const a = i * 2.4;
      const q = Math.sqrt(i / 15) * 0.1;
      blade(k, 0.55 - q * 1.6 + (i % 3) * 0.03, 0.06, c, Math.cos(a) * q, 0.2, Math.sin(a) * q, { ry: PI / 2 - a, lean: 0.02 + q * 1.4, bend: 0.12 });
    });
  },
  cactusMix(k) {
    k.lathe([[0.001, 0], [0.2, 0], [0.26, 0.13], [0.24, 0.13], [0.23, 0.11], [0.001, 0.11]], 0xc87a54, 0, 0, 0, { seg: 26 }).cyl(0.23, 0.012, 0xdcc89a, 0, 0.105, 0, { seg: 24 });
    /** ひだのあるサボテン */
    const rib = (R, H, ribs, c, x, z, y = 0.11) => {
      k.surf(ribs * 4, 8, (u, v) => {
        const a = u * PI * 2;
        const q = R * Math.sin(PI * (0.3 + v * 0.7)) ** 0.55 * (1 + 0.1 * Math.cos(a * ribs));
        return [Math.cos(a) * -q, v * H, Math.sin(a) * q];
      }, (u) => (Math.cos(u * PI * 2 * ribs) > 0.7 ? 0xb4cc94 : c), x, y, z, { m: 'solid' });
    };
    rib(0.055, 0.36, 9, 0x3f7a4a, -0.07, -0.08);
    rib(0.042, 0.23, 8, 0x4a8a54, 0.03, -0.13);
    rib(0.075, 0.12, 12, 0x5a9a5a, 0.1, 0.06);
    rib(0.05, 0.08, 10, 0x74a864, -0.12, 0.08);
    for (const [x, y, s, rz] of [[0.14, 0.17, 0.06, -0.2], [0.17, 0.26, 0.045, -0.5], [0.11, 0.27, 0.042, 0.35]]) k.ball(s, 0x6aa85a, x, y, -0.07, { s: [0.85, 1.2, 0.3], rz, seg: 12 });
    times(6, (i) => leaf(k, 0.04, 0.02, 0xf0649a, 0.1, 0.225, 0.06, { ry: i * 1.05, rx: 0.8 }));
    const r = rng(6);
    times(12, (i) => k.rock(0.014 + r() * 0.012, i % 2 ? 0xb0a894 : 0x8a8478, Math.cos(i * 2.1) * 0.19, 0.122, Math.sin(i * 2.1) * 0.19, { seed: i + 1, detail: 0 }));
  },
  adiantum(k) {
    pot(k, 0.12, 0.17, 0x8fa8a0, 0, 0);
    const r = rng(9);
    times(26, (i) => {
      const a = i * 2.4;
      const R = 0.1 + r() * 0.14;
      const H = 0.24 + r() * 0.13 - R * 0.35;
      const tip = [Math.cos(a) * R, 0.16 + H, Math.sin(a) * R];
      k.tube([[Math.cos(a) * 0.02, 0.15, Math.sin(a) * 0.02], [Math.cos(a) * R * 0.4, 0.16 + H * 0.7, Math.sin(a) * R * 0.4], tip], 0.0022, 0x2a2420, { n: 5, seg: 3 });
      // 扇形の小さな葉
      times(13, (j) => leaf(k, 0.05, 0.05, [0x7cc05a, 0x94d06c, 0x66ac4c][j % 3], tip[0] + (r() - 0.5) * 0.09, tip[1] - r() * 0.07, tip[2] + (r() - 0.5) * 0.09, { form: 'fiddle', ry: r() * 6.3, rx: 0.9 + r() * 0.7, n: 2 }));
    });
  },
  bromeliad(k) {
    pot(k, 0.14, 0.19, 0xe8e0d0, 0, 0);
    times(22, (i) => blade(k, 0.38 - (i / 22) * 0.12, 0.055, i % 2 ? 0x3f8a48 : 0x59a254, 0, 0.17, 0, { ry: i * 2.4, lean: 0.85 - (i / 22) * 0.55, bend: 1 }));
    k.cyl(0.012, 0.2, 0x7aa04a, 0, 0.2, 0, { seg: 8 });
    times(20, (i) => blade(k, 0.17 - (i / 20) * 0.09, 0.045, i > 15 ? 0xffc23c : i % 2 ? 0xe23a34 : 0xf0583c, 0, 0.32 + (i / 20) * 0.12, 0, { ry: i * 2.4, lean: 0.95 - (i / 20) * 0.75, bend: 0.4 }));
  },
  // ---- 中くらいの鉢植え
  rubberTree(k) {
    pot(k, 0.2, 0.36, 0xe4dccc, 0, 0);
    limb(k, [[0, 0.32, 0], [0.05, 0.75, 0.02], [-0.01, 1.35, 0]], 0.026, 0.014);
    limb(k, [[0.045, 0.75, 0.02], [0.17, 1.0, 0.08], [0.17, 1.3, 0.1]], 0.016, 0.01);
    const veins = (u) => (u === 0.5 ? 0xa4c470 : 0x3a7a34);
    const veinsY = (u) => (u === 0.5 ? 0xb8d484 : 0x57983e);
    const spray = (n, x, z, y0, y1, seed) => times(n, (i) => {
      const a = i * 2.4 + seed;
      const t = i / (n - 1);
      leaf(k, 0.3 - Math.abs(t - 0.4) * 0.12, 0.2, t > 0.7 ? veinsY : veins, x + Math.cos(a) * 0.02, y0 + (y1 - y0) * t, z + Math.sin(a) * 0.02, { form: 'fiddle', ry: PI / 2 - a, rx: 1.35 - t * 0.9, n: 7 });
    });
    spray(17, 0.01, 0, 0.8, 1.36, 0);
    spray(11, 0.17, 0.09, 1.0, 1.32, 1);
  },
  dracaena(k) {
    pot(k, 0.22, 0.34, 0x4a5258, 0, 0);
    for (const [x, z, h, seed] of [[-0.09, -0.04, 1.32, 0], [0.09, -0.05, 0.98, 1], [0.01, 0.1, 0.66, 2]]) {
      k.cyl(0.042, h - 0.3, [0x8a7250, 0xb09a72], x, 0.3, z, { seg: 12 });
      times(Math.round(h * 9), (i) => k.ring(0.042, 0.003, 0x7a6444, x, 0.36 + i * 0.1 * (h - 0.4) / (h * 0.9), z, { rx: PI / 2, seg: 12, rs: 4 }));
      times(26, (i) => blade(k, 0.46 - (i / 26) * 0.12, 0.06, (u) => (u === 0.5 ? 0xc8d472 : 0x3f8238), x, h - 0.03 + (i / 26) * 0.09, z, { ry: i * 2.4 + seed, lean: 1.15 - (i / 26) * 0.95, bend: 1.3 }));
    }
  },
  alocasia(k) {
    pot(k, 0.24, 0.36, 0x6a4a3a, 0, 0);
    limb(k, [[0, 0.3, 0], [0.03, 0.42, 0], [0.02, 0.56, 0]], 0.07, 0.05, [0x6a5a3c, 0x8a9a5a]);
    times(9, (i) => {
      const a = i * 2.4 + 0.5;
      const t = i / 8;
      const R = 0.34 - t * 0.2;
      const y = 0.72 + t * 0.42;
      k.tube([[0, 0.48, 0], [Math.cos(a) * R * 0.35, y * 0.85, Math.sin(a) * R * 0.35], [Math.cos(a) * R, y, Math.sin(a) * R]], 0.014 - t * 0.004, 0x7aaa54, { n: 8, seg: 6 });
      const c = (u, v) => (u === 0.5 ? 0xa8d07a : Math.sin(v * 22) > 0.4 ? 0x4f9a48 : 0x34803a);
      leaf(k, 0.46 - t * 0.1, 0.42 - t * 0.1, c, Math.cos(a) * (R - 0.08), y + 0.03, Math.sin(a) * (R - 0.08), { form: 'heart', ry: PI / 2 - a, rx: 1.45 - t * 0.85, droop: 0.35, n: 10 });
    });
  },
  strelitzia(k) {
    pot(k, 0.28, 0.44, 0xf0ece4, 0, 0);
    // 左右に扇のように開く
    times(9, (i) => {
      const s = i % 2 ? 1 : -1;
      const t = Math.ceil(i / 2) / 4;
      const x = s * t * 0.42;
      const y = 1.62 - t * 0.5 + (i % 3) * 0.05;
      const z = ((i % 3) - 1) * 0.1;
      k.tube([[s * t * 0.06, 0.4, z * 0.4], [x * 0.45, y * 0.65, z * 0.7], [x, y, z]], 0.017, 0x7aa85a, { n: 9, seg: 6 });
      const c = (u, v) => (u === 0.5 ? 0xb4d48a : Math.sin(v * 40) > 0.5 ? 0x5fa352 : 0x458c40);
      k.at(x, y, z, { rz: -s * t * 0.75, ry: (i % 3) * 0.5 - 0.5 }, () => leaf(k, 0.72, 0.3, c, 0, -0.02, 0, { rx: 0.12 + t * 0.25, droop: 0.3, n: 12 }));
    });
    for (const s of [-1, 1]) blade(k, 0.5, 0.09, 0x6aa84c, s * 0.08, 0.42, 0.06, { ry: s * 1.2, lean: 0.25, bend: 0.5 });
  },
  // ---- 大きな木
  treeFern(k) {
    tub(k, 0.42, 0.42, 0x6a6e68);
    limb(k, [[0, 0.36, 0], [0.05, 1.0, 0.02], [0, 1.78, 0]], 0.15, 0.1, [0x33261c, 0x54402c], { seg: 14, n: 22, wob: 0.12 });
    const r = rng(3);
    // 葉の落ちたあと
    times(70, (i) => {
      const y = 0.46 + (i / 70) * 1.26;
      const a = i * 2.4;
      k.ball(0.022, i % 3 ? 0x4a3826 : 0x7a6242, 0.03 + Math.cos(a) * 0.14 * (1.05 - y * 0.18), y, Math.sin(a) * 0.14 * (1.05 - y * 0.18), { seg: 6, rows: 4, s: [1, 1.5, 1] });
    });
    times(13, (i) => frond(k, 1.12 + r() * 0.12, 0.24, i % 2 ? 0x4a8f3e : 0x5fa64a, 0, 1.76, 0, { ry: (i / 13) * PI * 2, lean: 0.5 + (i % 3) * 0.14, bend: 1.35, n: 17 }));
    times(8, (i) => frond(k, 0.85, 0.18, 0x7cbc58, 0, 1.78, 0, { ry: (i / 8) * PI * 2 + 0.3, lean: 0.12, bend: 1.15, n: 13 }));
    times(4, (i) => k.tube([[0, 1.76, 0], [Math.cos(i * 1.6) * 0.05, 2.04, Math.sin(i * 1.6) * 0.05], [Math.cos(i * 1.6) * 0.15, 2.12, Math.sin(i * 1.6) * 0.15], [Math.cos(i * 1.6) * 0.16, 2.03, Math.sin(i * 1.6) * 0.16]], 0.014, 0xa8c46a, { n: 12 }));
    times(9, (i) => frond(k, 0.3, 0.08, 0x6aac50, Math.cos(i * 0.7) * 0.27, 0.37, Math.sin(i * 0.7) * 0.27, { ry: PI / 2 - i * 0.7, lean: 0.5, n: 7 }));
  },
  gajumaru(k) {
    tub(k, 0.72, 0.4, 0x54606a);
    // からみ合う幹と、枝から降りて土に届く気根
    const bark = [0x7a6c5a, 0xa09280];
    times(7, (i) => {
      const a = (i / 7) * PI * 2;
      limb(k, [[Math.cos(a) * 0.34, 0.33, Math.sin(a) * 0.34], [Math.cos(a + 0.5) * 0.15, 0.72, Math.sin(a + 0.5) * 0.15], [Math.cos(a + 1.5) * 0.1, 1.2, Math.sin(a + 1.5) * 0.1], [Math.cos(a + 2.2) * 0.12, 1.75, Math.sin(a + 2.2) * 0.12]], 0.1, 0.07, bark, { n: 14, wob: 0.08 });
    });
    const tops = [[-0.72, 2.3, 0.12, 0.5], [0.7, 2.36, -0.16, 0.52], [0.05, 2.36, 0.58, 0.48], [-0.05, 2.4, -0.6, 0.48], [0, 2.72, 0, 0.56]];
    for (const [x, y, z] of tops) limb(k, [[0, 1.6, 0], [x * 0.5, 1.85, z * 0.5], [x, y - 0.12, z]], 0.075, 0.03, bark, { n: 9 });
    const r = rng(12);
    times(20, (i) => {
      const a = i * 2.4;
      const R = 0.24 + r() * 0.34;
      const y = 1.72 + R * 0.45;
      const reach = i % 3 !== 0;
      const x = Math.cos(a) * R;
      const z = Math.sin(a) * R;
      k.tube([[x, y, z], [x * 1.02, y - 0.5, z * 0.98], [x * 0.98, reach ? 0.34 : y - 0.55 - r() * 0.4, z]], reach ? 0.012 + r() * 0.01 : 0.005, bark[1], { n: 8, seg: 5 });
    });
    canopy(k, tops, 190, 0.16, 0.1, [0x3f8a40, 0x54a04c, 0x6cb458, 0x347a38], 21, { droop: 0.1 });
  },
  kapok(k) {
    // 板根の大木（アマゾンのカポック）：低い植えますから天井近くまで
    k.soft(1.7, 0.3, 1.5, 0x5a4a38, 0, 0, 0, { r: 0.05 }).box(1.58, 0.01, 1.38, SOIL, 0, 0.297, 0);
    const bark = [0x7c7462, 0x9c9480];
    limb(k, [[0, 0.28, 0], [0.02, 1.2, 0], [0, 2.75, 0]], 0.17, 0.11, bark, { seg: 14, n: 18, wob: 0.03 });
    // 板のように張り出す根
    times(6, (i) => {
      const a = (i / 6) * PI * 2 + 0.25;
      const L = 0.5 + (i % 2) * 0.1;
      const H = 1.05 + (i % 3) * 0.16;
      k.at(0, 0.28, 0, { ry: -a }, () => {
        k.surf(12, 7, (u, v) => {
          const q = 1 - v;
          const x = 0.08 + (L - 0.08) * q ** 1.9;
          const s = Math.sin(u * PI * 2);
          return [(Math.cos(u * PI * 2) * 0.5 + 0.5) * x, v * H, s * (0.045 + 0.03 * v) + Math.sin(v * 4 + i) * 0.03 * q];
        }, (u, v) => (Math.sin(v * 30 + i) > 0.3 ? bark[0] : bark[1]));
      });
    });
    const tops = [[-0.82, 2.82, 0.1, 0.44], [0.8, 2.86, -0.1, 0.46], [0.18, 2.88, 0.72, 0.42], [-0.2, 2.84, -0.72, 0.42], [0, 3.08, 0, 0.5]];
    for (const [x, y, z] of tops) limb(k, [[0, 2.3, 0], [x * 0.5, 2.52, z * 0.5], [x, y - 0.1, z]], 0.07, 0.025, bark, { n: 8 });
    canopy(k, tops, 180, 0.2, 0.085, [0x4c9a48, 0x64ae54, 0x86c268, 0x3a8440], 33);
    // つると、幹に着いたブロメリア
    times(5, (i) => {
      const a = i * 1.26 + 0.4;
      const R = 0.55;
      k.tube([[Math.cos(a) * R, 2.6, Math.sin(a) * R], [Math.cos(a) * R * 1.05, 1.9, Math.sin(a) * R], [Math.cos(a) * R * 0.9, 1.3 + (i % 3) * 0.2, Math.sin(a) * R * 0.9]], 0.009, 0x6a6a3c, { n: 8, seg: 5 });
      times(6, (j) => leaf(k, 0.1, 0.055, 0x5aa24a, Math.cos(a) * R, 1.6 + j * 0.16, Math.sin(a) * R, { ry: j * 2.1, rx: 1.7 }));
    });
    for (const [y, a] of [[1.55, 0.5], [2.0, 2.7], [1.8, 4.6]]) k.at(Math.cos(a) * 0.14, y, Math.sin(a) * 0.14, {}, () => {
      times(12, (i) => blade(k, 0.2, 0.035, i < 3 ? 0xe85a4a : 0x6aae54, 0, 0, 0, { ry: i * 2.4, lean: i < 3 ? 0.2 : 0.8, bend: 0.7 }));
    });
    const r = rng(8);
    times(10, (i) => frond(k, 0.34, 0.09, i % 2 ? 0x5a9f48 : 0x74b858, Math.cos(i * 0.63) * 0.68, 0.29, Math.sin(i * 0.63) * 0.56, { ry: r() * 6, lean: 0.45, n: 7 }));
  },
};
