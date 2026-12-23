import { curve } from '../creatureHerpKit.js';
import { V, Faces, hash3, mix, TAU, stalk, finish } from './kit80.js';

/**
 * カイロウドウケツ Euplectella aspergillum（第80弾。参照なし型。写真をなぞらない）。高さを1（0.25m）、根元が y=0。底に立ったまま動かない。
 *
 * | 項目 | 値 | 出典・確かさ（△＝Gemini の調査だけ） |
 * |---|---|---|
 * | 高さ | 10〜30cm | en.wikipedia「Venus' flower basket」 |
 * | 太さ | Owen 1841 の標本は長さ約 200mm で、太い端 51mm・細い端 25mm | 同（どちらが上かは資料で食い違う。下が細いという △ の値に合わせた） |
 * | 格子 | 縦と横の骨が作る正方形の目に、2方向の斜めの骨が重なる | Weaver ら 2007 の要旨（https://doi.org/10.1016/j.jsb.2006.10.027 ） |
 * | 尾根 | 斜めに走るらせんの尾根が、面に垂直に張り出す | 同 |
 * | ふた | 上の端を、ふるい板がふさぐ | 同 |
 * | 根元 | 固定するための長い骨片の束 | 同。長さ 5〜15cm は △ |
 * | 目の数と幅 | 一周に約36本、間隔 2.5〜3mm | △ |
 * | 尾根の高さ | 下で約 1mm、上で約 6mm。約45度 | △ |
 * | 中のエビ | ドウケツエビのつがい。約 2〜2.5cm | つがいで入ることは en.wikipedia、大きさは △ |
 * 中のエビは、つがいで入る性質が解説にもあるので入れた。網目を主役にするため、透ける面ごしに淡く見える大きさと色にした。
 * 推定：目の数（一周20 × 縦28。実物の約半分に減らした）、筒の曲がり、骨の太さ（見えるように実物より太くした）、根元の束の見える長さ、エビの色と姿勢。
 */
export function kairoudouketsu(c) {
  const { body, belly, fin } = c.colors;
  const f = new Faces();
  const [NU, NV] = [20, 28];
  const [Y0, Y1] = [0.085, 0.95];
  const glass = mix(belly, 0xcfdcdb, 0.75);
  const cool = mix(fin, 0x6f8c96, 0.8);
  const white = mix(belly, 0xffffff, 0.4);
  const rad = curve([[0, 0.036], [0.12, 0.05], [0.35, 0.074], [0.65, 0.094], [0.88, 0.102], [1, 0.094]]);
  const axis = (t) => V(-0.07 + 0.172 * t * t, Y0 + (Y1 - Y0) * t, 0.012 * Math.sin(t * 3)); // 角笛のようにゆるく曲がる
  /** 筒の面：t は下から上、a は角度 */
  const at = (t, a, lift = 0) => {
    const p = axis(t);
    const d = axis(Math.min(1, t + 0.01)).sub(axis(Math.max(0, t - 0.01))).normalize();
    const e1 = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
    const e2 = d.clone().cross(e1);
    const n = e1.multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
    return { p: p.addScaledVector(n, rad(t) + lift), n, d };
  };
  /** 面に沿う平たい骨：pts [[t, a], …]、半幅 w */
  const strut = (pts, w, lift, hex) => {
    const P = pts.map(([t, a]) => at(t, a, lift));
    const E = P.map(({ p, n }, i) => { const e = P[Math.min(P.length - 1, i + 1)].p.clone().sub(P[Math.max(0, i - 1)].p).cross(n).normalize().multiplyScalar(w); return [p.clone().add(e), p.clone().sub(e), n]; });
    for (let i = 0; i < E.length - 1; i++) { const [[a, b, n], [q, r]] = [E[i], E[i + 1]]; const h = hex(i); f.tri(a, q, b, h, n); f.tri(b, q, r, h, n); }
  };
  // 縦の骨：外へ山形に張り出す（横から見た縁でも消えない）
  for (let i = 0; i < NU; i++) {
    const a = (i / NU) * TAU;
    const K = 14;
    const row = Array.from({ length: K + 1 }, (_, k) => { const t = k / K; const w = 0.0034 / rad(t); return [at(t, a - w, -0.001).p, at(t, a, 0.0045).p, at(t, a + w, -0.001).p, at(t, a).n]; });
    for (let k = 0; k < K; k++) for (const j of [0, 1]) {
      const [p, q, r, s] = [row[k][j], row[k][j + 1], row[k + 1][j], row[k + 1][j + 1]];
      const h = mix(glass, cool, 0.02 + 0.35 * j);
      f.tri(p, q, r, h, row[k][3]); f.tri(q, s, r, h, row[k][3]);
    }
  }
  // 横の骨（内側の輪）
  for (let j = 0; j <= NV; j++) strut(Array.from({ length: NU + 1 }, (_, i) => [j / NV, (i / NU) * TAU]), 0.0029, -0.0015, () => mix(glass, cool, 0.5));
  // 斜めの骨：左右2方向。1目おき
  for (const s of [-1, 1]) for (let i = 0; i < NU; i += 2) strut(Array.from({ length: NV + 1 }, (_, j) => [j / NV, ((i + 0.5 + s * j) / NU) * TAU]), 0.0021, 0.001, () => mix(glass, cool, 0.72));
  // らせんの尾根：面に垂直なひれ。上ほど高い
  for (const [s, n] of [[1, 3], [-1, 2]]) for (let m = 0; m < n; m++) {
    const q = Array.from({ length: NV - 1 }, (_, j) => { const t = (j + 1.5) / NV; const a = ((m / n) * NU + (s > 0 ? 0 : 3) + s * (j + 1.5)) / NU * TAU; const hi = (0.004 + 0.02 * t) * Math.min(1, (NV - 1 - j) / 4); // 上の端では低くしてふちにつなぐ
      return [at(t, a, 0).p, at(t, a, hi * (0.82 + 0.3 * hash3(j, m, s + 2))).p, at(t, a).d]; });
    for (let j = 0; j < q.length - 1; j++) { const [[a, b, d], [e, g]] = [q[j], q[j + 1]]; f.tri(a, b, e, mix(glass, white, 0.5), d); f.tri(b, g, e, white, d); }
  }
  // 上のふち（えり）と、ふるい板：ゆるく盛り上がった網
  const cap = (k, a) => { const e = at(1, a); return axis(1).lerp(e.p, k).addScaledVector(e.d, 0.036 * (1 - k * k)); };
  const top = at(1, 0).d;
  for (let i = 0; i < NU; i++) {
    const [a, b] = [(i / NU) * TAU, ((i + 1) / NU) * TAU];
    const [p, q, r, s] = [at(0.985, a, 0.001).p, at(0.985, b, 0.001).p, at(1, a, 0.015).p, at(1, b, 0.015).p];
    f.tri(p, q, r, mix(glass, white, 0.6), top); f.tri(q, s, r, glass, top);
    for (const k of [0.3, 0.56, 0.8]) { // 輪の骨
      const [m, n, u, v] = [cap(k - 0.035, a), cap(k - 0.035, b), cap(k + 0.035, a), cap(k + 0.035, b)];
      const h = mix(glass, cool, 0.7 - 0.6 * k); f.tri(m, n, u, h, top); f.tri(n, v, u, h, top);
    }
    for (const [k0, k1, sk] of i % 2 ? [[0.56, 1, 0.5]] : [[0.06, 1, -0.5]]) { // 放射の骨（少し斜め）
      const w = 0.0036;
      const [m, n] = [cap(k0, a), cap(k1, a + (sk / NU) * TAU)];
      const mid = cap((k0 + k1) / 2, a + (sk / NU) * Math.PI);
      const e = n.clone().sub(m).cross(top).normalize().multiplyScalar(w);
      for (const [x, y] of [[m, mid], [mid, n]]) { const L = [x.clone().add(e), x.clone().sub(e), y.clone().add(e), y.clone().sub(e)]; f.tri(L[0], L[1], L[2], mix(glass, cool, 0.35), top); f.tri(L[1], L[3], L[2], mix(glass, cool, 0.35), top); }
    }
  }
  // 根元：ガラスの繊維の束。下へ広がって底に届く
  const o = axis(0);
  for (let i = 0; i < 84; i++) {
    const a = i * 2.39996;
    const r = Math.sqrt((i + 0.5) / 84);
    const [u, v] = [Math.cos(a), Math.sin(a)];
    const reach = 0.15 * r * (0.62 + 0.55 * hash3(i, 1, 2));
    const P = [V(o.x + u * 0.036 * r, 0.15 - 0.03 * r, o.z + v * 0.036 * r), V(o.x + u * (0.04 * r + 0.004), 0.045, o.z + v * (0.04 * r + 0.004)), V(o.x + u * (0.012 + reach), 0, o.z + v * (0.012 + reach))];
    const e = V(-v, 0, u).multiplyScalar(0.0032);
    const h = mix(glass, 0xb9ae94, 0.25 + 0.6 * hash3(i, 3, 4));
    const out = V(u, 0.2, v);
    f.tri(P[0].clone().add(e), P[0].clone().sub(e), P[1].clone().add(e), h, out);
    f.tri(P[0].clone().sub(e), P[1].clone().sub(e), P[1].clone().add(e), h, out);
    f.tri(P[1].clone().add(e), P[1].clone().sub(e), P[2], h, out);
  }
  // 中のエビ（ドウケツエビのつがい）：網ごしに淡く見える
  const parts = [];
  for (const [t, a, k] of [[0.46, 0.4, 1], [0.66, 2.9, 0.88]]) {
    const m = axis(t);
    const [u, v] = [Math.cos(a), Math.sin(a)];
    const P = (x, y) => [m.x + u * x * k, m.y + y * k, m.z + v * x * k];
    const pink = 0xf08c70;
    parts.push(stalk([P(0.024, -0.05), P(0.03, -0.028), P(0.016, 0), P(0.002, 0.022), P(-0.012, 0.046)], [0.006 * k, 0.0105 * k, 0.014 * k, 0.0145 * k, 0.004 * k], (j) => mix(pink, 0xf6d8cc, (j % 2) * 0.5), 6, 8));
    for (const [x0, y0, x1, y1] of [[-0.01, 0.042, -0.03, 0.075], [-0.008, 0.044, 0.004, 0.09], [-0.004, 0.024, -0.042, 0.03], [0.004, 0.01, -0.036, -0.004], [0.01, 0, -0.026, -0.03]]) {
      const [p, q] = [V(...P(x0, y0)), V(...P(x1, y1))];
      const e = V(-v, 0, u).multiplyScalar(0.0022);
      f.tri(p.clone().add(e), p.clone().sub(e), q, 0xf0b8a4, V(0, 1, 0.2));
    }
  }
  // 筒の内側の薄い影：透ける面。奥の壁だけがこの面ごしに見えて沈み、手前の格子が読める
  const skin = new Faces();
  for (let j = 0; j < 9; j++) for (let i = 0; i < NU; i++) {
    const [p, q, r, s] = [at(j / 9, (i / NU) * TAU, -0.003), at(j / 9, ((i + 1) / NU) * TAU, -0.003), at((j + 1) / 9, (i / NU) * TAU, -0.003), at((j + 1) / 9, ((i + 1) / NU) * TAU, -0.003)];
    const h = 0x3d6272;
    skin.tri(p.p, q.p, r.p, h, p.n); skin.tri(q.p, s.p, r.p, h, p.n);
  }
  const film = skin.build(true);
  Object.assign(film.userData, { clear: true, opacity: 0.3, photo: true });
  return [...finish(parts, [f]), film];
}
