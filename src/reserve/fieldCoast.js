import { FIELD } from './fieldData.js';
import { prismOf } from '../expedition/landSolid.js';

/**
 * 海域のフィールドの端に沿う、L字の陸（西と北）。描く地面（coastHeight）と、生き物の足場・当たり判定（coastFooting）を同じ式から作る。
 *   f.coast = { w, n（海岸線が中心から西・北へ何 m か）, rise（陸の高さ。水面から m）, wob（海岸線の出入り m）,
 *     shelf: [幅, 深さ]（水ぎわのゆるい坂）, steep（その先、底まで落ちる斜面の幅 m）, back（泳げる範囲の外の丘の高さ m）,
 *     flare（範囲の外で海岸線が沖から遠のく量 m。省くと 0）, wide（陸の奥行き m。省くとどこまでも陸） }
 * 海岸線は STEP m ごとの点を結んだ折れ線。断面は 陸（平ら）→ 坂 → 斜面 → 底
 */
const STEP = 6.5;
const EDGE = 26; // 足場を作る範囲（フィールドの端の少し外まで）
const REST = 1.2; // 水ぎわで休む帯の幅 m
const EAST = 21.5; // 泳ぐ範囲の東・南の端（陸の無い海域と同じ）
const KEEP = 0.86; // tankLife.js の swimBox が、渡した半幅に掛ける割合
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bumps = (x, z) => 0.5 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) + 0.35 * Math.sin(z * 0.13 + x * 0.05) + 0.15 * Math.sin((x + z) * 0.31);

/** 海岸線の k 番目の点（arm 0 西：x の値、1 北：z の値） */
function node(c, arm, k) {
  const s = Math.sin(k * 12.9898 + arm * 4.7 + c.w) * 43758.5453;
  return -(arm ? c.n : c.w) + (s - Math.floor(s) - 0.5) * 2 * c.wob - (c.flare ?? 0) * smooth(EDGE, EDGE + 36, k * STEP);
}
/** 岸に沿った位置 t での海岸線 */
function line(c, arm, t) {
  const k = Math.floor(t / STEP);
  const a = node(c, arm, k);
  return a + (node(c, arm, k + 1) - a) * (t / STEP - k);
}

/** 岸の断面：海岸線から沖へ d m の地面の高さ（水面から m） */
function profile(f, d) {
  const { rise, shelf: [sw, sd], steep, wide } = f.coast;
  if (d <= 0) return wide ? Math.min(rise, rise + (d + wide) * 0.35) : rise;
  if (d < sw) return rise - ((rise + sd) * d) / sw;
  return -sd - ((f.depth - sd) * (d - sw)) / steep;
}

/** 陸と岸の地面の高さ。底（bottom）と大きいほうを使う */
export function coastHeight(f) {
  const { coast: c } = f;
  return (x, z) => {
    const d = Math.min(x - line(c, 0, z), z - line(c, 1, x));
    let h = profile(f, d);
    // 泳げる範囲の外の陸は、丘になる
    const out = Math.max(Math.abs(x), Math.abs(z)) - EDGE;
    if (d < 0 && out > 0) h += (c.back * smooth(0, 16, out) + bumps(x * 1.3, z * 1.3) * c.back * 0.25 * smooth(0, 10, out)) * smooth(0, 5, -d) * (c.wide ? 1 - smooth(c.wide - 14, c.wide, -d) : 1);
    return f.depth + h;
  };
}

/** 陸の上（水面より上か、水ぎわの浅い所）か。岩・海藻・流氷を置かない所 */
export const onCoast = (f, x, z, gap = 0) => !!f.coast && Math.min(x - line(f.coast, 0, z), z - line(f.coast, 1, x)) < f.coast.shelf[0] + gap;

/** 岸の斜面（岩肌に塗る所）の濃さ 0〜1 */
export function bankAt(f, x, z) {
  const { coast: c } = f;
  const d = Math.min(x - line(c, 0, z), z - line(c, 1, x)) - c.shelf[0];
  return smooth(-0.4, 0.8, d) * (1 - smooth(c.steep - 1.2, c.steep + 0.4, d));
}

/** 地面の格子に足す線（海岸線と斜面のすそのまわりを細かくして、描いた陸と足場をそろえる） */
export function coastLines(f) {
  const { w, n, wob, shelf, steep } = f.coast;
  const lines = (a, b, gap) => Array.from({ length: Math.ceil((b - a) / gap) }, (_, i) => a + i * gap);
  return [...new Set([w, n])].flatMap((c) => {
    const foot = -c + shelf[0] + steep;
    return [...lines(-c - wob - 0.5, -c + wob + shelf[0] + 1, 0.5), ...lines(foot - wob, foot + wob + 1, 0.7)];
  });
}

/**
 * 生き物の足場 { solids, land }（水槽の陸の置き物と同じ形。expedition/lifeAnchors.js）。
 * 海岸線の1区切りごとに、陸・坂・斜面の3つの柱を並べる。押し出すのは沖の側だけ
 */
export function coastFooting(f) {
  const { coast: c } = f;
  const { rise, shelf: [sw, sd], steep } = c;
  const top = f.depth;
  const solids = [];
  const land = [];
  for (const arm of [0, 1]) {
    // 西の岸は、北の陸に重なる角から始める
    const from = arm ? -EDGE : Math.max(-EDGE, Math.floor((-c.n - c.wob) / STEP) * STEP);
    const at = (d, t) => (arm ? [t, d] : [d, t]);
    for (let t = from; t < EDGE - 0.1; t += STEP) {
      const [a, b] = [line(c, arm, t), line(c, arm, t + STEP)];
      const mid = (a + b) / 2;
      const lean = (b - a) / STEP;
      /** 海岸線から d0〜d1 m の帯。高さは y1 から drop だけ、沖へ下る */
      const band = (d0, d1, y1, drop) => {
        const inland = d0 === null;
        const pts = [at(inland ? -EDGE - 1 : a + d0, t), at(a + d1, t), at(b + d1, t + STEP), at(inland ? -EDGE - 1 : b + d0, t + STEP)];
        const [x, z] = at(inland ? (mid - EDGE - 1) / 2 : mid + (d0 + d1) / 2, t + STEP / 2);
        const [dx, dz] = at(1, -lean);
        const len = inland ? 1 : d1 - d0;
        const s = prismOf(pts, { x, z, y0: -2, y1, slope: drop ? { dx, dz, k: drop / len, d: len, drop } : null });
        const [ux, uz] = at(1, 0);
        for (const e of s.prism.edges) e.shut = e.nx * ux + e.nz * uz < 0.5;
        s.prism.fixed = true;
        solids.push(s);
      };
      band(null, 0, top + rise, 0);
      band(0, sw, top + rise, rise + sd);
      band(sw, sw + steep, top - sd, top - sd);
      // 上がって休む所は、水ぎわの帯から探す（expedition/lifeShore.js の landSpots）
      const pts = [at(a - REST, t), at(a, t), at(b, t + STEP), at(b - REST, t + STEP)];
      const [xs, zs] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
      const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
      land.push({ x, z, w: x1 - x0, d: z1 - z0, y0: -2, h: top + rise + 2, r: Math.min(x1 - x0, z1 - z0) / 2, bx: x, bz: z, id: 'coast' });
    }
  }
  return { solids, land };
}

/** 生き物に渡す入れ物の形：泳ぐ範囲は海岸線から沖の四角。shore は群れ（硬い物をよけない）の範囲で、斜面の外だけ */
export function coastInterior(f) {
  const { w, n, wob, shelf: [sw], steep } = f.coast;
  const span = (c, pad) => [(EAST - c + pad) / 2, (EAST + c - pad) / 2]; // [中心, 半幅]
  const foot = wob + sw + steep * 0.8;
  const [cx, hx] = span(w, 0);
  const [cz, hz] = span(n, 0);
  const [sx, shx] = span(w, foot);
  const [sz, shz] = span(n, foot);
  return {
    shape: 'box', halfW: FIELD.half, halfD: FIELD.half, floorY: f.hill * 1.5 + 0.25, waterTop: f.depth,
    swim: { cx, halfW: hx / KEEP, cz, halfD: hz / KEEP },
    shore: { cx: sx, hx: shx, cz: sz, hz: shz },
  };
}
