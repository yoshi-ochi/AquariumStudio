import { V, mix, feeler, finish, rnd } from './creatureSlugLoft.js';

/**
 * ミスガイ（Hydatina physis、第9弾、2026-12-23、参照なし型）：薄い球形の殻と、殻に収まらない大きなひれ。全長1に正規化、+X が頭、y=0 が底。
 * 記載（seaslug.world/species/hydatina_physis、2026-12-23 閲覧。写真は計測していない）：薄い半透明の殻に茶褐〜黒の波状の横縞、殻長は最大約60mm／
 * 体はピンク〜クリームで、外套と足のひれが広がり、ふちは波打って青く縁取られる。
 * 推定：殻の長さは体の半分、縞の数 13、ひれの波の数
 */
export function misugai() {
  const out = [];
  const [PINK, CREAM, BLUE, LINE] = [0xf0b4b4, 0xfae2d6, 0x4c8ce8, 0x4a2a1a];
  const N = 40;
  // ひれ：下の大きな足と、その上の外套のすそ。外ほど大きく波打つ
  const skirt = (cx, L, W, y0, amp, nw, ph) => {
    const ring = (k, y, w) => Array.from({ length: N }, (_, i) => {
      const a = (i / N) * 6.2832;
      const lobe = 1 + 0.05 * Math.sin(a * 4 + ph) * k ** 3;
      return V(cx + L * Math.cos(a) * k * lobe, Math.max(0.003, y + w * Math.sin(a * nw + ph) + 0.35 * w * Math.sin(a * (nw + 4) + 2)), W * Math.sin(a) * k * lobe);
    });
    const rs = [[0.42, y0 + 0.055, 0], [0.7, y0 + 0.035, amp * 0.3], [0.9, y0 + 0.02, amp * 0.8], [0.965, y0 + 0.02, amp], [1, y0 + 0.022, amp * 1.1]].map((r) => ring(...r));
    for (let r = 0; r < 4; r++) for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const hex = r === 3 ? BLUE : r === 2 ? mix(0xfcf0ea, CREAM, rnd(i, r + ph)) : mix(PINK, CREAM, 0.25 + 0.6 * rnd(i, r + ph));
      out.push([rs[r][i], rs[r + 1][i], rs[r][j], hex], [rs[r + 1][i], rs[r + 1][j], rs[r][j], hex]);
    }
    for (let i = 0; i < N; i++) out.push([rs[0][i], rs[0][(i + 1) % N], V(cx, y0 + 0.07, 0), CREAM]);
  };
  skirt(-0.02, 0.48, 0.31, 0, 0.018, 9, 1);
  skirt(-0.05, 0.36, 0.25, 0.05, 0.026, 7, 3);
  // 頭：前へ2枚・殻の前へ2枚の、ひれのような張り出し
  const leaf = (o, d, l, w, up) => {
    const side = V(-d.z, 0, d.x).normalize();
    const at = (u, f) => o.clone().addScaledVector(d, l * u).addScaledVector(side, w * f * Math.sin(Math.PI * (0.2 + 0.66 * u))).add(V(0, up * u + 0.02 * Math.sin(f * 4 + u * 5) * u, 0));
    const [us, fs] = [[0, 0.4, 0.75, 0.93, 1], [-1, -0.5, 0, 0.5, 1]];
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const hex = i === 3 ? BLUE : mix(PINK, CREAM, 0.3 + 0.6 * rnd(i, k)); out.push([at(us[i], fs[k]), at(us[i + 1], fs[k]), at(us[i], fs[k + 1]), hex], [at(us[i + 1], fs[k]), at(us[i + 1], fs[k + 1]), at(us[i], fs[k + 1]), hex]); }
  };
  for (const s of [-1, 1]) {
    leaf(V(0.3, 0.08, s * 0.03), V(0.75, 0, s * 0.55).normalize(), 0.2, 0.085, 0.015);
    leaf(V(0.27, 0.1, s * 0.05), V(-0.25, 0, s * 1).normalize(), 0.17, 0.08, 0.075);
    feeler(out, [V(0.33, 0.09, s * 0.028), V(0.35, 0.11, s * 0.034)], 0.008, 0.005, [[0, 0x101014]], { sides: 5, m: 1 }); // 目
  }
  feeler(out, [V(0.18, 0.1, 0), V(0.3, 0.1, 0), V(0.41, 0.075, 0)], 0.07, 0.045, [[0, CREAM], [0.5, PINK]], { sides: 8 });
  const soft = out.length; // ここまでが体（面は上向き）、ここから殻（面は殻の中心から外向き）
  // 殻：球に近い卵形。殻頂は後ろで、少しくぼむ
  const [xf, xa, R, cy] = [0.25, -0.29, 0.2, 0.225];
  const K = 20;
  const rad = (t) => R * Math.sin(Math.PI * (0.085 + 0.86 * t)) ** 0.52;
  const at = (t, a, lift = 0) => V(xf + (xa - xf) * t, cy + (rad(t) + lift) * Math.cos(a), (rad(t) + lift) * Math.sin(a));
  const ts = [0, 0.05, 0.1, 0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.88, 0.95, 1];
  for (let i = 0; i < ts.length - 1; i++) for (let k = 0; k < K; k++) {
    const [a, b] = [(k / K) * 6.2832, ((k + 1) / K) * 6.2832];
    const hex = mix(0xf6e6cc, 0xe8d0ac, rnd(i * 21 + k, 7));
    out.push([at(ts[i], a), at(ts[i], b), at(ts[i + 1], a), hex], [at(ts[i], b), at(ts[i + 1], b), at(ts[i + 1], a), hex]);
  }
  for (let k = 0; k < K; k++) { const [a, b] = [(k / K) * 6.2832, ((k + 1) / K) * 6.2832]; out.push([at(1, a), at(1, b), V(xa + 0.012, cy, 0), 0x6a4028], [at(0, a), at(0, b), V(xf - 0.03, cy, 0), CREAM]); }
  // 波打つ横縞：殻を巻く細い線。太さと間が少しずつ違う
  for (let i = 0; i < 13; i++) {
    const t0 = 0.05 + 0.071 * i + 0.012 * (rnd(i, 3) - 0.5);
    const w = 0.0065 + 0.005 * rnd(i, 4);
    const tt = (a) => t0 + 0.011 * Math.sin(a * 5 + i * 1.7) + 0.006 * Math.sin(a * 11 + i);
    const hex = mix(LINE, 0x6e3e22, rnd(i, 5));
    for (let k = 0; k < 26; k++) {
      const [a, b] = [-2.3 + (4.6 * k) / 26, -2.3 + (4.6 * (k + 1)) / 26];
      out.push([at(tt(a) - w, a, 0.004), at(tt(b) - w, b, 0.004), at(tt(a) + w, a, 0.004), hex], [at(tt(b) - w, b, 0.004), at(tt(b) + w, b, 0.004), at(tt(a) + w, a, 0.004), hex]);
    }
  }
  // 平たいひれは、面の向きを位置から推し量ると裏返る（creatureFacet.js）。先に向きをそろえて渡す
  const heart = V((xf + xa) / 2, cy, 0);
  out.forEach((f, i) => {
    const n = f[1].clone().sub(f[0]).cross(f[2].clone().sub(f[0]));
    if (n.dot(i < soft ? V(0, 1, 0) : f[0].clone().sub(heart)) < 0) [f[1], f[2]] = [f[2], f[1]];
  });
  const parts = finish(out);
  parts[0].userData.wound = true;
  return parts;
}
