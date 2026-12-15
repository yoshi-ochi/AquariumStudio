/**
 * X の撮影用の館：周回する生き物の道を、岩・サンゴに当たらない開けた水へ引き直す（docs/sns/x.md の「生き物の動き」）。
 * 岩を高く積んだ水槽では、周回の道（lifeCruise.js の輪）が岩を通り、岩をよける処理に体ごと横へ押し出されて
 * 横すべりに見える（道の選び直しは左右にしか縮めず、魚以外は選び直さない）。ここでは輪の奥行き・中心・高さも変えて、
 * 体と群れの広がりのぶんを空けて通れる輪のうち、いちばん大きいものを選ぶ。ゲームの動きの処理は変えない。
 */
import { solidTop } from '/src/expedition/lifeKit.js';
import { hillLift } from '/src/expedition/swimZones.js';

const TAU = Math.PI * 2;
const SAMPLES = 64;

/** 硬い物の上面の高さの格子（上から見た高さの地図。張り出しの下も埋まっているとみなす）。物ごとに、その外接円の中の升目だけを調べる */
function heightMap(box, solids, cell) {
  const x0 = box.cx - box.hx;
  const z0 = -box.hz;
  const nx = Math.ceil((box.hx * 2) / cell) + 1;
  const nz = Math.ceil((box.hz * 2) / cell) + 1;
  const h = new Float32Array(nx * nz).fill(box.y0);
  const one = [null];
  for (const s of solids) {
    one[0] = s;
    const R = (s.t === 'shape' ? s.br : s.r) + cell;
    const i0 = Math.max(0, Math.floor((s.x - R - x0) / cell));
    const i1 = Math.min(nx - 1, Math.ceil((s.x + R - x0) / cell));
    const j0 = Math.max(0, Math.floor((s.z - R - z0) / cell));
    const j1 = Math.min(nz - 1, Math.ceil((s.z + R - z0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) h[j * nx + i] = Math.max(h[j * nx + i], solidTop(one, x0 + i * cell, z0 + j * cell, cell * 0.5));
  }
  return { x0, z0, nx, nz, cell, h };
}

/** 高さの地図を、体の幅（半径 pad）のぶん太らせる */
function dilate(M, pad) {
  const n = Math.ceil(pad / M.cell);
  const out = new Float32Array(M.h.length);
  for (let j = 0; j < M.nz; j++) {
    for (let i = 0; i < M.nx; i++) {
      let top = -Infinity;
      for (let dj = -n; dj <= n; dj++) {
        const jj = j + dj;
        if (jj < 0 || jj >= M.nz) continue;
        for (let di = -n; di <= n; di++) {
          const ii = i + di;
          if (ii < 0 || ii >= M.nx || di * di + dj * dj > n * n) continue;
          top = Math.max(top, M.h[jj * M.nx + ii]);
        }
      }
      out[j * M.nx + i] = top;
    }
  }
  return { ...M, h: out };
}

const topAt = (M, x, z) => {
  const i = Math.min(M.nx - 1, Math.max(0, Math.round((x - M.x0) / M.cell)));
  const j = Math.min(M.nz - 1, Math.max(0, Math.round((z - M.z0) / M.cell)));
  return M.h[j * M.nx + i];
};

/** lifeCruise.js の pathPos と同じ式（道の上の位置） */
function pathPos(P, phi, cx, out) {
  out.x = (P.cx ?? cx) + Math.cos(phi + P.p1) * P.ax;
  out.z = (P.cz ?? 0) + Math.sin(phi + P.p1 + Math.sin(phi * 0.5 + P.p2) * 0.4) * P.az;
  out.y = P.cy + Math.sin(phi * 1.7 + P.p3) * P.ay;
  if (P.hill) out.y = hillLift(P.hill, out.x, out.y);
  return out;
}

const A = { x: 0, y: 0, z: 0 };
const N = { x: 0, y: 0, z: 0 };

/** 道が硬い物に当たる所の数（2周ぶん。clear は体の下に空ける高さ、ahead は体の先を調べる距離：岩をよける処理の先読みと同じ） */
function blocked(P, box, M, clear, ahead) {
  let n = 0;
  for (let k = 0; k < SAMPLES; k++) {
    const phi = (k / SAMPLES) * 2 * TAU;
    pathPos(P, phi, box.cx, A);
    pathPos(P, phi + 0.02 * P.dir, box.cx, N);
    const hl = Math.hypot(N.x - A.x, N.z - A.z) || 1;
    if (A.y - clear < topAt(M, A.x, A.z) || A.y - clear < topAt(M, A.x + ((N.x - A.x) / hl) * ahead, A.z + ((N.z - A.z) / hl) * ahead)) n++;
  }
  return n;
}

/** 道の候補：輪の左右の長さ・左右の位置・奥行き・前後の位置・高さ・上下の揺れを変えたもの */
function* candidates(base, box, round, maxX, maxZ, yLo, yHi, cx0) {
  for (const sx of [1, 0.8, 0.62, 0.45, 0.3]) {
    const ax = Math.max(0.01, Math.min(base.ax, maxX) * sx);
    const freeX = maxX - ax;
    // 左右の位置：元の位置（ガラスの内側に収める）と、左右へずらした位置
    const xs = round ? [undefined] : [Math.min(box.cx + freeX, Math.max(box.cx - freeX, cx0)), ...[-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) => box.cx + freeX * u)];
    for (const sz of [1, 0.85, 0.7, 0.55, 0.42, 0.3, 0.2, 0.13]) {
      const az = Math.max(0.01, maxZ * sz);
      if (round && Math.hypot(ax, az) > Math.min(maxX, maxZ)) continue;
      const zs = round ? [0] : Array.from({ length: 9 }, (_, c) => (maxZ - az) * (1 - c / 4)); // 手前（+z）から奥へ
      for (const cx of xs) {
        for (const cz of zs) {
          for (let l = 0; l <= 10; l++) {
            const cy = l === 10 ? base.cy : yLo + ((yHi - yLo) * l) / 9;
            for (const sy of [1, 0.4, 0.1]) {
              const ay = base.ay * sy;
              if (cy - ay >= yLo && cy + ay <= yHi) yield { ax, az, cx, cz, cy, ay };
            }
          }
        }
      }
    }
  }
}

/** 1つの道を引き直す。変えたら true */
function refit(P, m, box, M0, spread) {
  // 岩をよける処理（lifeSocial.js・lifeAvoid.js）は、体の太さ＋体長の半分の幅で、横にも上下にも岩を太らせて調べる。それより少し広く空ける
  const r = m.body?.r ?? m.L * 0.25;
  const reach = r + m.L * 0.5;
  const pad = reach + m.L * 0.08 + spread;
  const clear = reach + m.L * 0.03 + spread * 0.4;
  const ahead = m.L * 0.8;
  const M = dilate(M0, pad);
  if (!blocked(P, box, M, clear, ahead)) return false;
  const round = !!box.round;
  const maxX = box.hx - m.margin;
  const maxZ = box.hz - m.margin;
  const yLo = box.y0 + r + m.L * 0.15;
  const yHi = box.y1 - Math.max(r, m.L * 0.12);
  const base = { ...P };
  const cx0 = base.cx ?? box.cx;
  const T = { ...P };
  let best = null;
  let bestScore = -Infinity;
  for (const c of candidates(base, box, round, maxX, maxZ, yLo, yHi, cx0)) {
    Object.assign(T, c);
    const n = blocked(T, box, M, clear, ahead);
    // 当たらないことが先。その上で、体長に対して奥行きのある輪・大きい輪・元の高さと位置に近い輪
    const size = (c.ax * c.az) / (base.ax * Math.max(base.az, 0.01));
    const lift = Math.abs(c.cy - base.cy) / (yHi - yLo + 1e-6);
    const shift = round ? 0 : Math.abs(c.cx - cx0) / (box.hx * 2);
    const score = -n * 100 + Math.min(1, c.az / (m.L * 1.2)) * 6 + size - lift * 2 - shift * 3 + (c.ay / Math.max(base.ay, 1e-6)) * 0.3;
    if (score > bestScore) (bestScore = score), (best = { ...c, n });
  }
  if (!best) return false;
  const { n, ...fit } = best;
  Object.assign(P, fit, { R: (fit.ax + fit.az) / 2 });
  P.left = n;
  return true;
}

/**
 * 狩りの突進を止める。突進する魚は道を外れて積んだ岩へ突っ込み、重なった岩から押し出される向きが足し合わされて
 * 体が大きく飛ぶ（撮影用の館の水槽は岩を何百個も重ねているため）。返り値は止めた個体の数
 */
export function calmHunters(tank) {
  const life = tank.children.find((c) => c.name === 'life');
  let n = 0;
  for (const fish of life?.children ?? []) {
    const m = fish.userData.motion;
    if (!(m?.beh.hunt > 0)) continue;
    m.huntT = Infinity;
    m.hunt = null;
    n++;
  }
  return n;
}

/**
 * 水槽の中の周回する生き物の道を引き直す。群れは共有の道を1度だけ。
 * 返り値：{ paths: 道の数, moved: 引き直した数, left: 引き直しても岩に当たる道（種の id） }
 */
export function clearCruise(tank) {
  const life = tank.children.find((c) => c.name === 'life');
  const out = { paths: 0, moved: 0, left: [] };
  if (!life) return out;
  const seen = new Set();
  const maps = new Map(); // 区画（トンネル水槽）ごとの高さの地図
  for (const fish of life.children) {
    const m = fish.userData.motion;
    const ctx = fish.userData.ctx;
    const P = m?.path;
    if (!m || !ctx || m.mode !== 'cruise' || !P || seen.has(P)) continue;
    seen.add(P);
    out.paths++;
    const solids = ctx.anchors?.solids;
    if (!solids?.length || ctx.box.poly) continue; // 自由形の水槽は、輪を輪郭に収める決まりが別にあるので触らない
    if (!maps.has(ctx)) maps.set(ctx, heightMap(ctx.box, solids, Math.min(0.2, Math.max(0.06, Math.min(ctx.box.hx, ctx.box.hz) / 20))));
    const n = m.sh?.n ?? 1;
    const spread = m.beh.school && n > 1 ? m.L * (m.beh.tight ? 0.45 : 0.9) * Math.cbrt(n) * (P.sq ?? 1) : 0;
    if (!refit(P, m, ctx.box, maps.get(ctx), spread)) continue;
    out.moved++;
    P.sig = ctx.sig;
    if (P.left) out.left.push(`${m.c.id}:${P.left}`);
  }
  return out;
}
