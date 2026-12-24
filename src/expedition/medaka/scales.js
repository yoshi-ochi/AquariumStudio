import { clamp, lerp, sm } from './body.js';
import { shade } from './mesh.js';
import { gain, lameOf, mix, rgb } from './paint.js';

/** 後ろの縁の丸み：列の中央 0 → 上下の端 1 */
const round = (e) => 0.55 * (1 - Math.sqrt(1 - Math.min(1, e * e))) + 0.45 * e * e;
const ETA = [-1, -0.72, -0.36, 0, 0.36, 0.72, 1];

/** 列 r のうろこが始まる位置（鰓ぶたの後ろの縁。頭の上は目の後ろまで） */
export function gillEdge(body, r) {
  const HL = body.HL;
  if (r < -1.4) return lerp(HL * 0.95, HL * 0.55, sm(1.4, 2.4, -r));
  return r < 1 ? HL * lerp(0.95, 1, sm(-1.4, 0, r)) : HL * (1 - 0.3 * sm(1, 6, r) ** 1.4);
}

/**
 * 円鱗を1枚ずつ瓦のように並べる。となりの列は半枚ずれ、見えている部分だけを作る（後ろの縁は次の列の上に重なる）。
 * 数えた結果 { lateral, transverse, total } を返す
 */
export function addScales(geo, body, L, paint) {
  const { lateral, up, low } = body.S.count;
  const ds = (1 - body.HL) / lateral;
  const lift = 0.0021 * (body.SL / 0.83);
  const rim = L.rim ? rgb(L.rimhex ?? 0x15110f) : null;
  const count = { lateral: 0, transverse: 0, total: 0 };
  const mid = body.HL + (Math.round((0.47 - body.HL) / ds) + 0.5) * ds; // 体高が最も高い所のうろこの中心
  for (const side of [1, -1]) for (let r = -up; r <= low; r++) {
    const odd = Math.abs(r) % 2;
    const start = gillEdge(body, r);
    for (let i = -14; i < lateral; i++) {
      const c = body.HL + (i + (odd ? 0 : 0.5)) * ds;
      if (c < start || c > 1 + ds * 0.6) continue; // 最後の列は尾びれの付け根にかぶさる
      const [lo, hi] = [-body.U(c), body.W(c)];
      const a0 = body.row(c, r);
      if (a0 < lo - 0.2 * body.row(c, 1) || a0 > hi + 0.2 * body.row(c, 1)) continue; // 背びれ・尻びれの付け根で終わる列
      const seed = (r + 9) * 131 + i * 7 + (side > 0 || r === -up || r === low ? 0 : 5000); // 正中の列は左右で1枚
      const at = body.at(c, a0, side);
      const s = body.sec(c);
      const lame = lameOf(L, c, (s.yt - at.p[1]) / (s.yt - s.yb), seed);
      const rows = [[], [], []];
      ETA.forEach((e) => {
        const k = Math.abs(e);
        const back = 0.5 - 0.5 * round(k);
        const front = -0.5 * round(1 - k) - 0.16;
        [0, 0.66, 1].forEach((q, j) => {
          const t = c + ds * lerp(front, back, q);
          const h = lift * (q * q * 0.95 - 0.12);
          const P = body.at(t, clamp(body.row(t, r + e), -body.U(t), body.W(t)), side, h);
          const [x, y, z] = P.n;
          // 後ろへ反り上がる向きと、上下の丸みを照りに足す
          const N = [x + 0.24 * (q - 0.35), y - 0.2 * e * (1 - 0.6 * Math.abs(y)), z];
          const l = Math.hypot(...N);
          let col = paint(t, P.p[1], P.p[2], side);
          col = gain(col, lerp(L.dark ? 0.8 : 0.84, 1.05, sm(0, 0.72, q)));
          if (lame) col = mix(col, lame.hex, lame.k * (L.frame ? (q > 0.9 ? 1 : 0.1) : lerp(0.72, 1, sm(0, 0.5, q)) * (1 - 0.35 * sm(0.86, 1, q))));
          if (rim) col = mix(col, rim, L.rim * (q > 0.9 ? 1 : 0.12) * (1 - 0.35 * sm(0.7, 1, -r / up)) * (1 - 0.5 * sm(0.75, 1, r / low)));
          else if (!lame) col = gain(col, 1 - (L.edge ?? 0.13) * (q > 0.9 ? 1 : 0));
          rows[j].push(geo.v(P.p, shade(col, [N[0] / l, N[1] / l, N[2] / l], lame ? 0.5 : L.gloss ?? 0.2)));
        });
      });
      geo.sheet(rows);
      if (side > 0) {
        if (r === 0 && c < 1) count.lateral++;
        if (Math.abs(c - mid) < ds * 0.6 && (odd ? c > mid : true)) count.transverse += r === -up || r === low ? 0.5 : 1;
      }
      count.total++;
    }
  }
  return count;
}
