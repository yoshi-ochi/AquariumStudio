import { body, mix, smooth, spine } from './creatureKit.js';
import { hash3 } from './creatureHerpKit.js';
import { Faces, V, line, onSurf, zoned } from './creatureZone.js';
import { FIN } from './finTag.js';
import { X, along, assemble, boss, eyeball, jaws, rayedFin, shell, spike } from './creatureReliefKit.js';

/**
 * チョウチンアンコウ（Himantolophus groenlandicus）の雌。参照なし型（2026-12-22、第44弾）。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 体 | 短く高い、球に近い形 | 体高は標準体長の 0.70 倍 | FishBase（比は推定） |
 * | 骨板 | 広い円形の底と中央の棘。頭と体に散る。大きな個体で 40 以上 | 片側 24 | Wikipedia 英語版。数は Gemini の要約 |
 * | 乳頭 | 吻とあごに、低く丸いもの | 同じ | Wikipedia 英語版 |
 * | 背びれ・尻びれ・胸びれ | 軟条 5〜6・4・14〜18。腹びれは無い | 5・4・15 | FishBase・Wikipedia 日本語版 |
 * | 尾びれ | 軟条 9 | 9 | Gemini の要約 |
 * | 誘引突起 | 太い。標準体長の 28〜54%。付け根は目の前 | 約 38% | Wikipedia 英語版・FishBase |
 * | 擬餌 | 球の先に短い付属物1対、まわりに4つのふくらみ。球の前・後ろ・付け根から枝 | 同じ | Wikipedia 英語版 |
 * | 下あご | 上あごより前へ出る | 同じ | Gemini の要約 |
 * | 色 | 灰〜黒褐色。ひれの条はまばらに色づき、付け根が黒い | 同じ | Wikipedia 日本語版・FishBase |
 * 推定：体幅・目の径・骨板の並び・枝の長さの配分。
 */
const SL = 0.79;
const B = shell({
  top: [[0, 0.03], [0.01, 0.075], [0.03, 0.115], [0.06, 0.155], [0.1, 0.196], [0.15, 0.234], [0.21, 0.262], [0.28, 0.272], [0.36, 0.262], [0.44, 0.232], [0.52, 0.182], [0.59, 0.13], [0.65, 0.093], [0.71, 0.075], [SL, 0.068]],
  bot: [[0, -0.075], [0.01, -0.125], [0.03, -0.162], [0.06, -0.196], [0.1, -0.226], [0.15, -0.252], [0.21, -0.272], [0.28, -0.28], [0.36, -0.27], [0.44, -0.238], [0.52, -0.186], [0.59, -0.133], [0.65, -0.096], [0.71, -0.077], [SL, -0.068]],
  wid: [[0, 0.07], [0.01, 0.112], [0.03, 0.146], [0.06, 0.173], [0.1, 0.196], [0.15, 0.212], [0.21, 0.218], [0.28, 0.21], [0.36, 0.188], [0.44, 0.154], [0.52, 0.113], [0.59, 0.077], [0.65, 0.05], [0.71, 0.033], [SL, 0.014]],
  bend: (q, s, deg) => { // 皮膚のたるみ：ゆるい波を面に足す
    const k = 1 + 0.018 * Math.sin(s * 31 + deg * 0.07) * Math.sin(deg * 0.09 - s * 9) * smooth(0.08, 0.2, s);
    return V(q.x, q.y * k, q.z * k);
  },
});
const { S } = B;

export function football() {
  const parts = [];
  const fins = [];
  const skinHex = 0x3b342f;
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    const mot = Math.sin(s * 37 + deg * 0.08) * Math.cos(deg * 0.1 - s * 21);
    const k = mix(mix(skinHex, 0x201c1b, 0.35 + 0.4 * Math.max(0, mot)), 0x5e5349, 0.3 * h + 0.32 * Math.max(0, -mot));
    return mix(k, 0x6a5d52, smooth(110, 170, deg) * 0.28);
  };
  parts.push(zoned(S, [0.0004, 0.01, 0.03, 0.06, 0.1, 0.15, 0.21, 0.28, 0.35, 0.42, 0.49, 0.56, 0.63, 0.7, SL].map(X), [{ n: 10, hex: skin }]));

  const f = new Faces();
  // 骨板：片側 24。頭と背に大きく、尾へ小さい（並びは不ぞろい）
  const PL = [[0.13, 34, 0.026], [0.205, 22, 0.03], [0.185, 58, 0.028], [0.275, 44, 0.033], [0.295, 12, 0.028], [0.255, 80, 0.03], [0.36, 66, 0.032], [0.37, 28, 0.031], [0.345, 98, 0.028], [0.27, 118, 0.026], [0.44, 48, 0.029], [0.45, 86, 0.029], [0.43, 118, 0.026], [0.46, 14, 0.025], [0.4, 146, 0.024], [0.2, 142, 0.022], [0.53, 66, 0.026], [0.525, 104, 0.024], [0.535, 30, 0.023], [0.6, 48, 0.02], [0.605, 88, 0.021], [0.6, 128, 0.018], [0.665, 70, 0.016], [0.67, 112, 0.015]];
  for (const side of [1, -1]) {
    PL.forEach(([s0, d0, r], i) => {
      const [s, d] = [s0 + (hash3(i, side, 0.2) - 0.5) * 0.02, d0 + (hash3(i, side + 3, 0.5) - 0.5) * 7];
      boss(f, onSurf(S, X(s), d, side), r, r * 1.05, (t, k) => (t ? mix(0xb3a48c, 0x8a7a64, hash3(i, k, 4)) : mix(0x6b5f53, 0x453c35, hash3(i, k, side))), { k: 5, lean: r * 0.25, seed: i + side * 0.4, neck: 0.3, rise: 0.26 });
    });
    // 吻とあごの乳頭
    for (let i = 0; i < 20; i++) {
      const [s, d] = [0.035 + 0.075 * hash3(i, 3.1, side), i % 2 ? 22 + 44 * hash3(i, 1.7, side) : 128 + 42 * hash3(i, 4.4, side)];
      const { p, n } = onSurf(S, X(s), d, side, -0.001);
      spike(f, p, p.clone().addScaledVector(n, 0.0075), 0.0075, (k) => mix(0x5c5147, 0x2e2826, k / 3), 4);
    }
    parts.push(...eyeball(onSurf(S, X(0.112), 57, side, -0.003), 0.0175, { rim: 0x2a2422, iris: [0x59636a, 0x2a3238], open: 0.72, bulge: 0.8, m: 10 }));
    parts.push(line(S, [[X(0.335), 122], [X(0.352), 128], [X(0.352), 136], [X(0.338), 142]], [0.005, 0.012, 0.012, 0.005], { hex: 0x0d0b0b, side, lift: 0.0022 })); // えら穴：胸びれの下後ろの小さな孔
    const base = [[0.318, 97], [0.33, 104], [0.336, 112], [0.334, 119]].map(([s, d]) => onSurf(S, X(s), d, side, -0.004).p.toArray());
    const tips = [[0.405, 86, 0.028], [0.44, 98, 0.052], [0.438, 114, 0.056], [0.402, 128, 0.034]].map(([s, d, l]) => onSurf(S, X(s), d, side, l).p.toArray());
    fins.push([rayedFin(base, tips, 13, (i, r) => mix(r ? 0x6b5f56 : 0x241f1e, 0x3a322e, (i % 2) * 0.55), { notch: 0.84, fold: 0.003 }), FIN.PAIRED, base]);
  }
  // 口：幅が広く、角が下がる。下あごが前へ出る。内向きに倒れる細い歯
  const [w, y, gape] = [0.128, (k) => -0.036 - 0.052 * k * k, (k) => 0.034 * (1 - Math.abs(k) ** 2.4) + 0.003];
  parts.push(...jaws(B.front, { w, y, gape, r: 0.0125, lower: 0.016, inner: 0x171011, up: (j, i) => mix(0x4a4039, 0x25201e, 0.3 + 0.5 * hash3(j, i, 1)), lo: (j, i) => mix(0x574b42, 0x2a2422, 0.2 + 0.5 * hash3(j, i, 2)) }));
  for (let i = 0; i < 17; i++) {
    const k = -0.84 + (1.68 * i) / 16;
    const l = (0.012 + 0.012 * hash3(i, 1.1, 2)) * (1 - 0.45 * Math.abs(k));
    const a = B.front(y(k) + gape(k) / 2, k * w, 0.005).p;
    const b = B.front(y(k + 0.03) - gape(k + 0.03) / 2, (k + 0.03) * w, 0.013).p;
    if (i % 2) spike(f, a, a.clone().add(V(-0.003, -l, 0)), 0.0026, (n) => [0xd8d2c0, 0xb4ac98, 0xc8c0ac][n], 3);
    spike(f, b, b.clone().add(V(-0.005, l, 0)), 0.0028, (n) => [0xd8d2c0, 0xb4ac98, 0xc8c0ac][n], 3);
  }
  // 誘引突起：吻の上から太い柄が前へ弧を描き、球の先と枝がほのかに光る
  const root = V(X(0.075), B.back(0.075) - 0.012, 0);
  const E = V(X(-0.035), 0.392, 0); // 擬餌の球の中心
  const stalk = spine([[root.x, root.y, 0], [root.x + 0.012, root.y + 0.075, 0], [root.x + 0.045, root.y + 0.15, 0], [E.x - 0.022, E.y - 0.012, 0]], [0.0155, 0.0115, 0.01, 0.0135], 9);
  parts.push(body(stalk, (j, i) => mix(0x3e3631, 0x1e1a1a, 0.3 * (j % 2) + 0.4 * hash3(j, i, 1)), 6));
  parts.push(body(spine([[E.x - 0.026, E.y - 0.014, 0], [E.x - 0.012, E.y - 0.007, 0], [E.x + 0.006, E.y + 0.002, 0], [E.x + 0.022, E.y + 0.009, 0], [E.x + 0.03, E.y + 0.012, 0]], [0.013, 0.023, 0.0255, 0.018, 0.007], 6), (j, i) => mix(j < 3 ? 0x2b2524 : 0x8f8a80, 0x5a504a, 0.5 * hash3(j, i, 5)), 8));
  for (const [y0, z0] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) boss(f, { p: E.clone().add(V(0.021, 0.008 + y0 * 0.012, z0 * 0.012)), n: V(0.75, y0 * 0.45, z0 * 0.45).normalize() }, 0.009, 0.0085, () => 0xa9b8b4, { k: 5, seed: y0 + z0, neck: 0.7, rise: 0.7 });
  const thread = (p, d, l, r, sag) => {
    const q = (t) => { const v = p.clone().addScaledVector(d, l * t); return [v.x, v.y - sag * l * t * t, v.z]; };
    parts.push(body(spine([q(0), q(0.45), q(1)], [r, r * 0.7, r * 0.22], 4), (j) => mix(j < 2 ? 0x2c2625 : 0x9aa6a4, 0xd5dedb, j > 2 ? 0.7 : 0), 4));
    return V(...q(1));
  };
  const tips = [];
  const at = (x, y0, z) => E.clone().add(V(x, y0, z));
  for (const s of [1, -1]) {
    tips.push(thread(at(0.028, 0.012, s * 0.005), V(0.9, 0.25, s * 0.35).normalize(), 0.022, 0.0055, 0)); // 先の短い1対
    tips.push(thread(at(-0.018, -0.012, s * 0.015), V(-0.25, -0.62, s * 0.74).normalize(), 0.118, 0.005, 0.25));
    tips.push(thread(at(-0.03, -0.018, s * 0.008), V(-0.75, -0.35, s * 0.55).normalize(), 0.09, 0.0042, 0.3));
    tips.push(thread(at(-0.012, 0.022, s * 0.004), V(-0.86, 0.42, s * 0.28).normalize(), 0.1, 0.0048, 0.35)); // 後ろの、先が二股の枝
  }
  tips.push(thread(at(0.008, -0.022, 0), V(0.55, -0.8, 0).normalize(), 0.085, 0.0048, 0.1));
  parts.push(f.build(true));
  const light = new Faces();
  const puff = (p, r, hex) => { const O = [V(1, 0, 0), V(0, 0, 1), V(-1, 0, 0), V(0, 0, -1)]; for (let i = 0; i < 4; i++) for (const s of [1, -1]) light.tri(p.clone().addScaledVector(O[i], r), p.clone().addScaledVector(O[(i + 1) % 4], r), p.clone().add(V(0, s * r, 0)), hex, O[i].clone().add(O[(i + 1) % 4])); };
  puff(at(0.022, 0.009, 0), 0.025, 0x22666e);
  tips.forEach((p) => puff(p, 0.0042, 0x2a6f78));
  const glow = light.build(true);
  glow.userData.glow = true;
  parts.push(glow);

  const ray = (i, r) => mix(r ? 0x756a60 : 0x1f1b1b, 0x3a332f, (i % 2) * 0.6);
  const o = { notch: 0.8, fold: 0.003 };
  const d = along(B.back, [[0.635, -0.006], [0.675, -0.006], [0.715, -0.006]]);
  fins.push([rayedFin(d, along(B.back, [[0.69, 0.095], [0.765, 0.115], [0.8, 0.07]]), 5, ray, o), FIN.DORSAL, d]);
  const a = along(B.belly, [[0.655, 0.006], [0.69, 0.006], [0.72, 0.006]]);
  fins.push([rayedFin(a, along(B.belly, [[0.705, -0.085], [0.77, -0.1], [0.8, -0.06]]), 4, ray, o), FIN.ANAL, a]);
  const cb = [[X(SL - 0.006), 0.062, 0], [X(SL), 0, 0], [X(SL - 0.006), -0.062, 0]];
  fins.push([rayedFin(cb, [[X(0.955), 0.125, 0], [X(0.995), 0.07, 0], [X(1), 0, 0], [X(0.995), -0.07, 0], [X(0.955), -0.122, 0]], 9, ray, { notch: 0.86, fold: 0.003 }), FIN.CAUDAL, cb]);
  return { parts: assemble(parts, fins), mode: 0 };
}
