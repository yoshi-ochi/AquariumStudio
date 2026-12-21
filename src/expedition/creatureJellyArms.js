/**
 * タコクラゲ型の口腕：透明な柄 → 房状のもこもこ → 先へ伸びる棒状の付属器、の3段を n 本。
 * 比率は参考画像（reference/fish/タコクラゲ/main.png・ref-oralarms.webp）から測った（かさの直径＝1）：
 * 房は長さ約0.4・全体の広がり約0.88、付属器は長さ約0.6〜0.8・太さ約0.09で先がやや太く白い。
 */
const TAU = Math.PI * 2;

export function frillArms(oral, grid) {
  const { n, hex, light, rod, tip, body } = oral;
  const parts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.3;
    const c = Math.cos(a), s = Math.sin(a);
    /** 軸から r0 の位置を中心にした、半径 w の輪 */
    const ring = (u, y, r0, w, col) => [c * r0 + Math.cos(u * TAU) * w, y, s * r0 + Math.sin(u * TAU) * w, col];
    // 柄：かさの下から房へ下りる
    parts.push(grid(6, 3, (u, v) => ring(u, 0.08 - v * 0.28, 0.09 + v * 0.11, 0.04 + v * 0.015, body)));
    // 房：こぶだらけで、下の端がいちばん張り出す
    parts.push(grid(10, 10, (u, v) => {
      const t = u * TAU;
      const lump = Math.sin(t * 3 + v * 19 + i) * Math.sin(t * 2 - v * 27 + i * 2.3);
      const base = 0.092 * Math.min(1, 0.35 + v * 2.2) * (v > 0.9 ? (1 - v) * 7 + 0.25 : 1);
      return ring(u, -0.16 - v * 0.42 + lump * 0.022, 0.21 + v * 0.08, base * (1 + lump * 0.38), lump > 0.2 ? light : hex);
    }));
    // 付属器：房の下から伸びる棒。長さは腕ごとに少し変える
    const len = 0.56 + 0.14 * ((i * 0.618) % 1);
    parts.push(grid(6, 10, (u, v) => {
      const w = 0.024 + 0.024 * v * v + 0.003 * Math.sin(v * 40);
      const bend = Math.sin(v * 3 + i * 1.9) * 0.03 * v;
      return ring(u, -0.53 - v * len, 0.265 + v * 0.11 + bend, w * (v > 0.95 ? 0.55 : 1), v > 0.85 ? tip : rod);
    }));
  }
  return parts;
}
