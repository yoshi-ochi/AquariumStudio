/**
 * 壁に開ける穴の形。部屋の壁（room.js）と、置いた「壁」（partWalls.js）で使う。
 * 穴は四角 { x0, x1, y0, y1 }。円窓は、外接する四角に円 round = { cx, cy, r } を付ける
 */
const STEPS = 48; // 円の輪郭を左右に分ける数

/** 穴 h を、中心が x = cx の壁の面（幅 len・高さ H）に収めた形。小さすぎれば null */
export function holeRect(h, cx, len, H) {
  const r = {
    x0: Math.max(-len / 2 + 0.01, cx - h.width / 2),
    x1: Math.min(len / 2 - 0.01, cx + h.width / 2),
    y0: Math.max(0.005, h.bottom),
    y1: Math.min(H - 0.01, h.top),
  };
  if (r.x1 - r.x0 < 0.02 || r.y1 - r.y0 < 0.02) return null;
  if (h.round) r.round = { cx, cy: (h.bottom + h.top) / 2, r: h.width / 2 };
  return r;
}

/** 位置 x での穴の下端と上端 */
function spanAt({ y0, y1, round }, x) {
  if (!round) return [y0, y1];
  const s = Math.sqrt(Math.max(0, round.r ** 2 - (x - round.cx) ** 2));
  const fit = (y) => Math.min(Math.max(y, y0), y1);
  return [fit(round.cy - s), fit(round.cy + s)];
}

/** 円の輪郭を分ける x（両端ほど細かい） */
const cuts = ({ x0, x1, round }) =>
  round ? Array.from({ length: STEPS + 1 }, (_, i) => Math.min(Math.max(round.cx - round.r * Math.cos((Math.PI * i) / STEPS), x0), x1)) : [x0, x1];

const nearX = (a, b, gap) => a.x0 <= b.x1 + gap && b.x0 <= a.x1 + gap;
/** つないで1つの穴にする組か。円は、四角い範囲が重なるだけで離れていれば別の穴のまま */
function joins(a, b, gap) {
  if (!nearX(a, b, gap)) return false;
  if (!a.round && !b.round) return true;
  if (a.round && b.round) return Math.hypot(a.round.cx - b.round.cx, a.round.cy - b.round.cy) <= a.round.r + b.round.r + gap;
  const [{ round }, q] = a.round ? [a, b] : [b, a];
  const dx = round.cx - Math.min(Math.max(round.cx, q.x0), q.x1);
  const dy = round.cy - Math.min(Math.max(round.cy, q.y0), q.y1);
  return Math.hypot(dx, dy) <= round.r + gap;
}

/**
 * 壁の穴を、重なる・接するものどうしで1つの輪郭にまとめる。
 * 並べて埋め込んだ水槽の穴が重なると、穴あきの面の三角形分割が壊れて壁が水槽の前に残るため。
 * 輪郭は左右に単調（下の辺を左から右、上の辺を右から左）：x の区間ごとに、かかる穴の一番下と一番上を使う
 */
export function mergeHoles(rects, gap = 0.01) {
  let groups = [];
  for (const r of rects) {
    const hit = groups.filter((g) => g.some((q) => joins(q, r, gap)));
    groups = [...groups.filter((g) => !hit.includes(g)), [...hit.flat(), r]];
  }
  return groups.map((rs) => {
    if (rs.length === 1 && !rs[0].round) {
      const { x0, x1, y0, y1 } = rs[0];
      return [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
    }
    // x の境目ごとの区間で、その区間にかかる穴の下端・上端（すき間 gap 以下は埋めてつなぐ）
    const xs = [...new Set(rs.flatMap(cuts))].sort((a, b) => a - b);
    const bottom = [];
    const top = [];
    for (let i = 0; i < xs.length - 1; i++) {
      const m = (xs[i] + xs[i + 1]) / 2;
      const on = rs.filter((r) => r.x0 - gap <= m && r.x1 + gap >= m);
      if (!on.length) continue;
      for (const x of [xs[i], xs[i + 1]]) {
        const ys = on.map((r) => spanAt(r, x));
        bottom.push([x, Math.min(...ys.map((y) => y[0]))]);
        top.push([x, Math.max(...ys.map((y) => y[1]))]);
      }
    }
    // 同じ点・一直線に並ぶ点を省く
    const same = (p, q) => Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9;
    const pts = [...bottom, ...top.reverse()].filter((p, i, arr) => !same(p, arr[(i || arr.length) - 1]));
    return pts.filter((p, i) => {
      const a = pts[(i - 1 + pts.length) % pts.length];
      const b = pts[(i + 1) % pts.length];
      return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 1e-9;
    });
  });
}

/** 穴を、断面のふた（partWalls.js）用に縦の短冊に分ける。円だけ細かく分かれる */
export const holeSlices = (rects) =>
  rects.flatMap((r) => {
    if (!r.round) return [r];
    const xs = cuts(r);
    return xs.slice(1).flatMap((x1, i) => {
      const [y0, y1] = spanAt(r, (xs[i] + x1) / 2);
      return x1 - xs[i] > 1e-6 ? [{ x0: xs[i], x1, y0, y1 }] : [];
    });
  });
