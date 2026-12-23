import { curve } from '../creatureHerpKit.js';
import { V, Faces, hash3, mix, peg, TAU } from './kit79.js';

/**
 * ガンガゼ（Diadema setosum）。参照なし型（写真をなぞらない）。とげを含むさしわたしを1、底が y=0。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | 殻 | 径 7cm まで、高さ 約4cm（高さ÷径 0.57）。黒い | en.wikipedia「Diadema setosum」 |
 * | とげ | 体に比べてきわめて長く細い。中空。ふつう黒 | en.wikipedia |
 * | とげの長さ÷殻の径 | 約 3.2（モデルは最も長いもので 2.1。殻と模様が見えるように短めにした） | △Gemini（Coppard & Campbell 2004。要旨では未確認） |
 * | 肛門のまわり | 上の中央の円すい形のふくらみに、鮮やかな橙色の輪 | en.wikipedia |
 * | 白い点 | 5つ。歩帯のあいだ（間歩帯）にある | en.wikipedia |
 * | 青い点 | 生殖板の上と、殻に沿う列 | en.wikipedia |
 * | はう速さ | 約 50cm/分（25cm の個体で体長の 0.033 倍/秒。逃げるときに近い値とみて、ふだんは 0.02 とした） | △Gemini |
 * | とげの本数（約 270）・太さ・傾き、殻を底から浮かせる高さ | 太さは水槽で見える太さにした | 推定 |
 */
const D = 0.2; // 殻の径
const LIFT = 0.035; // 口の側の短いとげで立つ高さ
export function gangaze(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const R = D / 2;
  const H = D * 0.56;
  // 殻の断面 [高さの割合, 半径の割合]（口の側 0 → 頂 1）
  const prof = [[0, 0], [0, 0.5], [0.09, 0.78], [0.26, 0.97], [0.46, 1], [0.66, 0.9], [0.83, 0.69], [0.94, 0.44], [0.985, 0.25], [1, 0]];
  const r = curve(prof.slice(1).map(([y, q]) => [y, q * R]));
  const at = (h, a, lift = 0) => {
    const e = 0.01;
    const dr = (r(Math.min(1, h + e)) - r(Math.max(0, h - e))) / ((Math.min(1, h + e) - Math.max(0, h - e)) * H);
    const n = V(Math.cos(a), -dr, Math.sin(a)).normalize();
    return { p: V(Math.cos(a) * r(h), LIFT + h * H, Math.sin(a) * r(h)).addScaledVector(n, lift), n };
  };
  // ---- 殻 ----
  const M = 20;
  const ring = prof.map(([y, q], j) => Array.from({ length: M }, (_, i) => { const a = ((i + (j % 2) * 0.5) / M) * TAU; return V(Math.cos(a) * q * R, LIFT + y * H, Math.sin(a) * q * R); }));
  const mid = V(0, LIFT + H * 0.45, 0);
  const put = (a, b, d) => { const m = a.clone().add(b).add(d).divideScalar(3); f.tri(a, b, d, mix(body, belly, 0.7 * hash3(m.x, m.y, m.z)), m.clone().sub(mid)); };
  for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < M; i++) {
    const k = (i + 1) % M;
    const [a, b, q, d] = [ring[j][i], ring[j][k], ring[j + 1][i], ring[j + 1][k]];
    if (j === 0) put(a, q, d);
    else if (j === ring.length - 2) put(a, b, q);
    else if (j % 2) put(a, b, d), put(a, d, q);
    else put(a, b, q), put(b, d, q);
  }
  // ---- 肛門のふくらみ：黒い円すい → 橙色の輪 → 黒い孔 ----
  const top = LIFT + H;
  const lathe = [[0.03, -0.004], [0.025, 0.012], [0.021, 0.021], [0.0135, 0.027], [0.009, 0.025], [0, 0.021]];
  const col = [body, mix(body, belly, 0.6), 0xff8a1e, 0xffa63a, 0x140c08];
  for (let j = 0; j < lathe.length - 1; j++) for (let i = 0; i < 12; i++) {
    const q = (k, w) => V(Math.cos((w / 12) * TAU) * lathe[k][0], top + lathe[k][1], Math.sin((w / 12) * TAU) * lathe[k][0]);
    const out = V(Math.cos(((i + 0.5) / 12) * TAU) * (j > 2 ? -0.2 : 1), j ? 1.2 : 0.4, Math.sin(((i + 0.5) / 12) * TAU) * (j > 2 ? -0.2 : 1));
    f.tri(q(j, i), q(j, i + 1), q(j + 1, i), col[j], out);
    f.tri(q(j, i + 1), q(j + 1, i + 1), q(j + 1, i), col[j], out);
  }
  // ---- 間歩帯（5つ）：頂の近くの白い点と、青い点の列 ----
  const dot = (h, a, q, hex, n = 6) => { const { p, n: d } = at(h, a, -0.001); peg(f, [p, p.clone().addScaledVector(d, 0.0045)], [q, q * 0.75], () => hex, n); };
  for (let k = 0; k < 5; k++) {
    const a = ((k + 0.5) / 5) * TAU;
    dot(0.875, a, 0.0125, 0xf6f8ff, 8);
    dot(0.965, a, 0.005, 0x3f86ff, 5);
    for (const [h, w] of [[0.8, 0.13], [0.72, 0.15], [0.63, 0.16], [0.54, 0.16]]) for (const s of [-1, 1]) dot(h, a + s * w, 0.0042, 0x2f74f0, 4);
  }
  // ---- 長いとげ：黄金角で散らす。白い点と肛門のまわりは空けて、上から模様が見えるようにする ----
  const N = 250;
  for (let k = 0; k < N; k++) {
    const h = 0.05 + 0.87 * ((k + 0.5) / N) ** 0.92;
    const a = k * TAU * 0.381966;
    const inter = Math.abs((((a / TAU) * 5) % 1) - 0.5) * 2; // 間歩帯の中央 0 → 歩帯の中央 1
    if (h > 0.76 && inter < 0.42) continue;
    const { p, n } = at(h, a, -0.002);
    const d = n.clone().add(V((hash3(k, 1, 2) - 0.5) * 0.34, (hash3(k, 2, 2) - 0.5) * 0.3 + 0.1, (hash3(k, 3, 2) - 0.5) * 0.34));
    if (h > 0.7) d.addScaledVector(V(Math.cos(a), 0, Math.sin(a)), 0.32 * hash3(k, 7, 2) - 0.12); // 上のとげは外へ開く
    d.normalize();
    let len = (h < 0.2 ? 0.12 + 1.1 * h : 0.34 + 0.08 * hash3(k, 4, 2)) * (h > 0.6 ? 1.04 : 1);
    if (d.y < -0.02) len = Math.min(len, (p.y - 0.001) / -d.y); // 下を向くとげは底で止める
    const q = p.clone().addScaledVector(d, len);
    const hex = mix(fin, belly, 0.35 + 0.5 * hash3(k, 5, 2));
    peg(t, [p, p.clone().addScaledVector(d, len * 0.5), q], [0.0048, 0.0034, 0], (j, i) => mix(hex, 0x4a4658, i === 0 ? 0.55 : 0.12), 3, k);
  }
  // ---- 口の側の短いとげ：これで底に立つ ----
  for (let k = 0; k < 40; k++) {
    const a = k * TAU * 0.381966;
    const rr = R * (0.4 + 0.42 * ((k + 0.5) / 40));
    const p = V(Math.cos(a) * rr, LIFT + 0.012, Math.sin(a) * rr);
    peg(t, [p, V(p.x * 1.25, 0.0006, p.z * 1.25)], [0.0045, 0.0014], () => mix(fin, belly, 0.6 * hash3(k, 6, 2)), 3, k);
  }
  const parts = [f.build(true), t.build(true)];
  for (const g of parts) g.userData.photo = true;
  return parts;
}
