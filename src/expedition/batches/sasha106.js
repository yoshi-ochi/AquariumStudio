import { V, mixHex, rnd, loft, feeler, ceras, finish, ridged, line } from './kit106.js';

/**
 * 第106弾：サーシャコヤナギウミウシ（Janolus flavoanulatus）。全長1、+X が頭、y=0 が底。
 * 突起は細長く、中ほどが球のように大きくふくらみ、先が鋭い。下から 半透明の白（中に褐色の消化腺）→ 紫の小さなこぶ → 赤褐の細い輪 → 黄の輪 → 透ける黄のとがった先。
 * 体は半透明の白で、正中に紫の斑、まわりに不透明白の斑。触角は赤褐で先が白く、間に屈曲した肉質の突起。足の後ろは背の縁を越えて長く伸び、紫で外のふちが白い。
 */
export function sashakoyanagi() {
  const [out, film] = [[], []];
  const [W, PU] = [0xece6e0, 0x7a3c9c];
  const B = loft(out, {
    x0: 0.44, w: [[0, 0.06], [0.06, 0.088], [0.2, 0.092], [0.45, 0.076], [0.65, 0.048], [0.82, 0.026], [1, 0.003]], h: [[0, 0.042], [0.06, 0.078], [0.2, 0.094], [0.45, 0.088], [0.65, 0.054], [0.82, 0.028], [1, 0.005]],
    n: 13, foot: 1.12, sole: 0xf0ece8, paint: (q) => (q.last && q.t > 0.7 ? 0xfaf8f6 : q.t > 0.68 + 0.05 * q.k ? mixHex(PU, 0x8c4cae, q.r) : mixHex(W, 0xdcd4ce, q.r)),
  });
  // 正中の紫の斑と、まわりの不透明白の斑
  for (let i = 0; i < 8; i++) B.blob(0.2 + 0.072 * i, 0.06 * (i % 2 ? 1 : -1), 0.0105 - 0.0004 * i, i % 3 ? PU : 0x9450b4, { sides: 7, jag: 0.3, sx: 1.5, seed: i, lift: 0.0042 });
  for (let i = 0; i < 16; i++) B.blob(0.04 + 0.62 * ((i * 0.618) % 1), (i % 2 ? 0.34 : -0.34) * (0.7 + 0.8 * rnd(i, 3)), 0.0075, 0xffffff, { sides: 6, jag: 0.35, sx: 1.5, seed: i, lift: 0.0034 });
  line(B, 0, 0xffffff, 0.008, [0.13, 0.34], { n: 3 });
  /** 突起1本 */
  const put = (base, dir, len, seed) => {
    const d = dir.clone().normalize();
    const r = 0.034 * (len / 0.25) ** 0.7;
    const bend = V(-0.05, 0.03, 0);
    const o = (u) => base.clone().addScaledVector(d, len * u).addScaledVector(bend, len * u * u);
    ceras(film, base, dir, len, r, [[0, 0.32, 0xf4f0ec], [0.3, 0.72, 0xf0eaea], [0.5, 1, 0xe8dcee], [0.65, 0.84, 0xd8bfe6]], { sides: 4, bend: bend.clone().multiplyScalar(len) });
    feeler(out, [o(0.02), o(0.34), o(0.64)], r * 0.3, r * 0.6, [[0, mixHex(0x5c2a1a, 0x7a3820, rnd(seed, 1))]], { sides: 3, m: 1 }); // 中の消化腺
    // 赤褐の輪 → 黄の輪 → とがった先
    const tip = [];
    ceras(tip, base, dir, len, r, [[0.64, 0.86, PU], [0.71, 0.74, 0x9a3a1c], [0.81, 0.52, 0xf8c81c], [1, 0, 0xfcec9c]], { sides: 4, bend: bend.clone().multiplyScalar(len) });
    out.push(...tip);
    // 面の小さなこぶ：下は不透明白、上は紫
    const x = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
    const z = d.clone().cross(x);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + seed;
      const u = 0.27 + 0.078 * i;
      const n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a));
      const k = [0.66, 0.84, 0.98, 0.98, 0.86][i];
      const c = o(u).addScaledVector(n, r * k * 0.9);
      const q = n.clone().cross(d).multiplyScalar(r * 0.2);
      const [p1, p2, p3] = [c.clone().add(q), c.clone().sub(q), c.clone().addScaledVector(d, r * 0.42)];
      const top = c.clone().addScaledVector(n, r * 0.34).addScaledVector(d, r * 0.14);
      const hex = i < 2 ? 0xffffff : PU;
      out.push([p1, p2, top, hex], [p2, p3, top, hex]);
    }
  };
  // 背のふちを取りまく並び：外の列は開き、内の列は立つ。前の突起は前へ、後ろは後ろへ
  [{ n: 9, v: 0.84, a: 1.2, k: 0.84 }, { n: 7, v: 0.6, a: 0.72, k: 1.03 }].forEach(({ n, v, a, k }, j) => {
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const u = (i + (j % 2) * 0.5) / (n - 0.4);
      const t = 0.03 + 0.73 * u;
      const turn = 1.3 - 2.45 * u;
      const th = a + 0.26 * (rnd(i, j + s + 5) - 0.5);
      const dir = V(Math.sin(th) * Math.sin(turn) * 0.95 - 0.08, Math.cos(th) + 0.1, s * Math.sin(th) * Math.cos(turn * 0.9)).normalize();
      put(B.P(t, s * v).addScaledVector(B.N(t, s * v), -0.007), dir, 0.25 * k * (0.86 + 0.28 * rnd(i, j + s + 8)) * (u < 0.08 || u > 0.88 ? 0.74 : 1), i * 1.7 + j * 5 + s);
    }
  });
  // 触角：細長く、ひだが多い。間に屈曲した肉質の突起（不透明白）
  for (const s of [-1, 1]) {
    ridged(out, B.P(0.09, s * 0.3).add(V(0, -0.005, 0)), V(0.2, 1, s * 0.24).normalize(), 0.165, 0.0175, [0xe0d0c4, 0x9c3a20, 0xc8684a, 0xffffff], { n: 8, sides: 5, stem: 0.2, taper: 0.55 });
    feeler(out, [V(0.43, 0.03, s * 0.036), V(0.462, 0.033, s * 0.06), V(0.478, 0.028, s * 0.092)], 0.0125, 0.0065, [[0, 0xf0eae6], [0.6, 0xffffff]], { sides: 5, m: 1 });
    B.blob(0.135, s * 0.2, 0.0058, 0x121014, { sides: 6, jag: 0, lift: 0.004 });
  }
  feeler(out, [-1, -0.45, 0, 0.45, 1].map((f, i) => B.P(0.088 + (i % 2 ? 0.024 : -0.016), 0).add(V(0, 0.012 - 0.006 * Math.abs(f), 0.02 * f))), 0.013, 0.012, [[0, 0xffffff]], { sides: 5, m: 2 });
  return finish(out, film, 0.42);
}
