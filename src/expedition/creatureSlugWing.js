import { V, mix, tris, band, tube } from './creatureSlug.js';

/**
 * ウミコチョウ類（頭楯類。体の両わきのひれ＝側足で羽ばたいて泳ぐ種）。全長1に正規化、+X が頭、y=0 が底。
 *
 * ムラサキウミコチョウ（Sagaminopteron ornatum）：ふっくらした紫の体。頭の盾の後ろが筒（水管）になって立ち、
 * 両わきのひれは背中へ巻き上がる。水管・ひれのふち・後ろの突起は橙色で、その内側に白い線が入る。
 * c.colors：body = 体の紫、belly = 腹の淡い紫、fin = ふちの橙。c.mark = ふちの内側の白
 */
export function batwing(c) {
  const { belly: pale, fin: orange } = c.colors;
  const purple = mix(c.colors.body, pale, 0.35); // 高い突起のぶん体が陰って濃く出るので、明るめに塗る
  const cream = c.mark ?? 0xfbe6b8;
  const out = [];
  // 体：12角の輪。高さは型が無いので斜め横の写真から（高さ／長さ ≒ 0.3、幅／長さ ≒ 0.4）。面の数は全体で約600枚
  const K = 12;
  const stops = [[0.46, 0.06, 0.08], [0.42, 0.1, 0.13], [0.34, 0.14, 0.18], [0.25, 0.17, 0.22], [0.15, 0.19, 0.27], [0.05, 0.2, 0.3], [-0.05, 0.2, 0.3], [-0.15, 0.19, 0.28], [-0.24, 0.165, 0.24], [-0.32, 0.13, 0.18], [-0.39, 0.09, 0.12], [-0.44, 0.05, 0.07]];
  const ringAt = ([x, w, h]) => Array.from({ length: K }, (_, k) => {
    const a = (k / K) * Math.PI * 2;
    return V(x, h * Math.max(0, (Math.cos(a) + 0.6) / 1.6), w * Math.sin(a) * (Math.cos(a) < -0.6 ? 0.8 : 1));
  });
  const rings = stops.map(ringAt);
  band(out, [V(0.5, 0.05, 0)], rings[0], purple);
  for (let i = 0; i < rings.length - 1; i++) band(out, rings[i], rings[i + 1], purple);
  band(out, rings[rings.length - 1], [V(-0.5, 0.015, 0)], purple);
  // 頭の盾：前の面を淡くして、頭と胴の境を見せる
  for (const k of [K - 2, K - 1, 0, 1]) out.push([V(0.5, 0.052, 0), rings[0][k], rings[0][(k + 1) % K], pale], [rings[0][k], rings[0][(k + 1) % K], rings[1][k], pale], [rings[0][(k + 1) % K], rings[1][(k + 1) % K], rings[1][k], pale]);

  // 水管：頭の盾の後ろに立つ筒。白い筒に橙の先
  const sip = (t) => V(0.13 - 0.09 * t, 0.26 + 0.36 * t, 0);
  tube(out, [[sip(0), 0.07, purple], [sip(0.25), 0.055, purple], [sip(0.45), 0.047, mix(purple, cream, 0.5)], [sip(0.62), 0.041, cream], [sip(0.85), 0.03, orange], [sip(1), 0, orange]], 6);

  // ひれ（側足）：体のわきから上へ巻き上がる。内側は紫、ふちは白い線と橙。ふちは波打つ
  const M = 12;
  const width = (x) => 0.2 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (0.46 - x) / 0.9))), 0.7);
  for (const s of [-1, 1]) {
    const rows = [];
    for (let i = 0; i <= M; i++) {
      const u = i / M;
      const x = 0.3 - 0.62 * u;
      const reach = 0.3 * Math.pow(Math.sin(Math.PI * (0.08 + 0.84 * u)), 0.8) * (1 + (u > 0.5 ? 0.25 : 0)); // 後ろ寄りが広い
      const flare = 0.05 + 0.04 * Math.sin(u * 10); // ふちは外へ反って波打つ
      const root = V(x, 0.07, s * width(x) * 0.98);
      // 体に沿って立ち上がり（わきでふくらむ）、ふちで外へ反る
      rows.push([0, 0.45, 0.8, 0.88, 1].map((t) => root.clone().add(V(-0.2 * u * reach * t, reach * 1.15 * t, s * (0.05 * Math.sin(Math.PI * t * 0.8) + flare * t * t)))));
    }
    for (let i = 0; i < M; i++) {
      [mix(purple, 0x000000, 0.12), purple, cream, orange].forEach((hex, k) => {
        const [a0, a1, b0, b1] = [rows[i][k], rows[i][k + 1], rows[i + 1][k], rows[i + 1][k + 1]];
        out.push([a0, a1, b0, hex], [a1, b1, b0, hex]);
      });
    }
  }

  // 後ろ：背のこぶの先のむち状の突起と、その下の橙のひだ
  const whip = (t) => V(-0.27, 0.22, 0).add(V(-0.75, 0.65, 0).normalize().multiplyScalar(0.2 * t));
  tube(out, [[whip(0), 0.03, purple], [whip(0.3), 0.034, purple], [whip(0.5), 0.03, mix(purple, orange, 0.5)], [whip(0.75), 0.018, orange], [whip(1), 0, orange]], 5);
  for (const s of [-1, 1]) {
    const lobe = (t) => V(-0.36, 0.12, s * 0.03).add(V(-0.8, 0.5, s * 0.45).normalize().multiplyScalar(0.12 * t));
    tube(out, [[lobe(0), 0.02, mix(orange, cream, 0.3)], [lobe(0.5), 0.03, mix(orange, cream, 0.3)], [lobe(0.8), 0.02, orange], [lobe(1), 0, orange]], 4);
  }
  return [tris(out)];
}
