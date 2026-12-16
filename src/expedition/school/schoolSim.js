import { FLOCK } from '../flockData.js';

/**
 * 大きな群れ（数千〜1万匹）の計算（試作）。THREE を使わない純粋な計算なので、Worker でもメインスレッドでも動く。
 * 規則は lifeFlock.js と同じ考え方（数値は flockData.js）：
 *   分離 … 体長の約0.5〜0.9倍（FLOCK.rep・repTight）より近い仲間から離れる
 *   整列 … 整列の半径（FLOCK.ali）の中の仲間の速度に合わせる。真後ろの仲間は見ない（FLOCK.blind）
 *   結合 … 近くの仲間の中心へ寄る
 * 群れ全体は水槽の中心を回る輪（ドーナツ形。ミリング）に沿って泳ぐ。輪の太さは匹数から決める（1匹あたり FLOCK.pack × d0³）。
 * 近傍は格子（セル＝整列の半径。空間ハッシュで匹数の2倍の表に入れる）を数え上げソートで作るので、計算量は匹数に比例する。1匹が見る仲間は SCAN 匹まで。
 * 位置・速度は Float32Array（x,y,z を並べる）。pack() で水槽の箱に対する Int16 に詰める（転送と GPU への送りを半分に）
 */
const NB = 10; // 近くの仲間の和の数（1匹あたり）
const SCAN = 48; // 1匹が調べる仲間の上限（密集しても計算量が増えすぎない）
/** セル (x, y, z) の入る表の位置（空間ハッシュ。表の大きさ T は2の累乗） */
const hash = (x, y, z, T) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (T - 1);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * o = { n, L（体長 m）, cruise（巡航 m/秒）, tight（密な群れ）, box: { cx, hx, hz, y0, y1, round }, seed }
 */
export function createSchool(o) {
  const { n, L, box } = o;
  const r = rng(o.seed ?? 1);
  const d0 = L * (o.tight ? FLOCK.repTight : FLOCK.rep);
  const cy = (box.y0 + box.y1) / 2;
  const hy = Math.max(1e-3, (box.y1 - box.y0) / 2);
  // 輪は水槽の形に合わせただ円（半径 ra・rb）。太さは群れの体積（匹数 × 1匹あたり）が収まる太さで、水深と輪の半径を超えない
  const margin = Math.max(L * 3, Math.min(box.hx, box.hz) * 0.12);
  const R0 = Math.hypot(box.hx, box.hz) * 0.4;
  const vol = n * FLOCK.pack * d0 ** 3 * 4; // 群れの中はすき間も多い（詰めた体積の約4倍。見た目で決めた）
  const tube = Math.min(Math.min(box.hx, box.hz) * 0.45, hy * 0.9, Math.max(L * 2, Math.sqrt(vol / (2 * Math.PI ** 2 * R0))));
  const ra = Math.max(box.hx * 0.25, box.hx - tube - margin);
  const rb = Math.max(box.hz * 0.25, box.hz - tube - margin);
  const s = {
    n, L, box, d0, cy, hy, ra, rb, tube, margin,
    cruise: o.cruise,
    dir: r() < 0.5 ? 1 : -1,
    p: new Float32Array(n * 3),
    v: new Float32Array(n * 3),
    ph: new Float32Array(n), // 気まぐれの位相
    nb: new Float32Array(n * NB), // 近くの仲間の和（neighbors）
    tick: 0,
    r,
    time: 0,
    ms: 0, // 直近の1回の計算時間
  };
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const rr = Math.sqrt(r()) * tube;
    const b = r() * Math.PI * 2;
    s.p[i * 3] = box.cx + Math.cos(a) * (ra + rr * Math.cos(b));
    s.p[i * 3 + 1] = cy + rr * Math.sin(b) * 0.7;
    s.p[i * 3 + 2] = Math.sin(a) * (rb + rr * Math.cos(b));
    s.v[i * 3] = -Math.sin(a) * s.dir * o.cruise;
    s.v[i * 3 + 2] = Math.cos(a) * s.dir * o.cruise;
    s.ph[i] = r() * 100;
  }
  // 格子（セル＝整列の半径）。水槽の大きさによらず、表は匹数の2倍（空間ハッシュ）
  const cs = Math.max(d0 * FLOCK.ali, 1e-3);
  let T = 64;
  while (T < n * 2) T *= 2;
  Object.assign(s, { cs, T, start: new Int32Array(T + 1), cur: new Int32Array(T + 1), cell: new Int32Array(n), order: new Int32Array(n), sp: new Float32Array(n * 3), sv: new Float32Array(n * 3) });
  return s;
}

/**
 * 格子に入れる（数え上げソート）。start[c]〜start[c+1] がセル c の魚（order の添字）。
 * 位置と速度もセルの順に並べた写し（sp・sv）を作る：近くの仲間を調べるとき、メモリを続けて読めて速い（1万匹で約3倍）
 */
function buildGrid(s) {
  const { n, p, v, box, cs, T, start, cur, cell, order, sp, sv } = s;
  const x0 = box.cx - box.hx;
  const y0 = s.cy - s.hy;
  const z0 = -box.hz;
  start.fill(0);
  for (let i = 0; i < n; i++) {
    const c = hash(((p[i * 3] - x0) / cs) | 0, ((p[i * 3 + 1] - y0) / cs) | 0, ((p[i * 3 + 2] - z0) / cs) | 0, T);
    cell[i] = c;
    start[c + 1]++;
  }
  for (let c = 0; c < T; c++) start[c + 1] += start[c];
  cur.set(start);
  for (let i = 0; i < n; i++) order[cur[cell[i]]++] = i;
  for (let q = 0; q < n; q++) {
    const i3 = order[q] * 3;
    const q3 = q * 3;
    sp[q3] = p[i3];
    sp[q3 + 1] = p[i3 + 1];
    sp[q3 + 2] = p[i3 + 2];
    sv[q3] = v[i3];
    sv[q3 + 1] = v[i3 + 1];
    sv[q3 + 2] = v[i3 + 2];
  }
}

/** dt 秒進める（大きな dt は分けて進める） */
export function stepSchool(s, dt) {
  const t0 = performance.now();
  const steps = Math.max(1, Math.ceil(dt / (1 / 20)));
  for (let k = 0; k < steps; k++) step(s, dt / steps);
  s.ms = performance.now() - t0;
}

/** i の近くの仲間の和を nb[o..o+9] に入れる：分離(3)・速度の和(3)・向きの和(3)・数 */
function neighbors(s, i, px, py, pz, vx, vy, vz, nb, o) {
  const { sp: p, sv: v, box, cs, T, start, order, d0, cy } = s;
  const x0 = box.cx - box.hx;
  const y0 = cy - s.hy;
  const z0 = -box.hz;
  const rAli2 = (d0 * FLOCK.ali) ** 2;
  const rSep = d0;
  const blind = -FLOCK.blind;
  const vl = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1e-6;
  let sx = 0, sy = 0, sz = 0; // 分離
  let ax = 0, ay = 0, az = 0, an = 0; // 整列
  let cx = 0, cyy = 0, cz = 0; // 結合
  let seen = 0;
  const ix = ((px - x0) / cs) | 0;
  const iy = ((py - y0) / cs) | 0;
  const iz = ((pz - z0) / cs) | 0;
  scan: for (let X = ix - 1; X <= ix + 1; X++)
    for (let Y = iy - 1; Y <= iy + 1; Y++)
      for (let Z = iz - 1; Z <= iz + 1; Z++) {
        // 隣のセルどうしが表の同じ位置に入ると2回数えるが、まれ（約1%）なので気にしない
        const c = hash(X, Y, Z, T);
        for (let q = start[c], e = start[c + 1]; q < e; q++) {
          if (order[q] === i) continue;
          const j3 = q * 3;
          const dx = p[j3] - px, dy = p[j3 + 1] - py, dz = p[j3 + 2] - pz;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > rAli2 || d2 < 1e-12) continue;
          const d = Math.sqrt(d2);
          if (d < rSep) {
            const k = (1 - d / rSep) / d;
            sx -= dx * k;
            sy -= dy * k;
            sz -= dz * k;
          }
          // 真後ろの仲間は見えない（分離だけ効く）
          if ((dx * vx + dy * vy + dz * vz) / (d * vl) < blind) continue;
          ax += v[j3];
          ay += v[j3 + 1];
          az += v[j3 + 2];
          cx += dx;
          cyy += dy;
          cz += dz;
          an++;
          if (++seen >= SCAN) break scan;
        }
      }
  nb[o] = sx;
  nb[o + 1] = sy;
  nb[o + 2] = sz;
  nb[o + 3] = ax;
  nb[o + 4] = ay;
  nb[o + 5] = az;
  nb[o + 6] = cx;
  nb[o + 7] = cyy;
  nb[o + 8] = cz;
  nb[o + 9] = an;
}

function step(s, dt) {
  buildGrid(s);
  const { n, p, v, box, cy, ra, rb, tube, margin, cruise, dir, nb } = s;
  s.time += dt;
  s.tick++;
  const tau = 0.6; // 目標の速度に近づく時間（秒）
  const vmin = cruise * 0.5;
  const vmax = cruise * 2.2;
  const ka = 1 - Math.exp(-dt / tau);
  const wob = cruise * FLOCK.noise * 0.6;
  const { order } = s;
  for (let q = 0; q < n; q++) {
    const i = order[q];
    const i3 = i * 3;
    const px = p[i3], py = p[i3 + 1], pz = p[i3 + 2];
    const vx = v[i3], vy = v[i3 + 1], vz = v[i3 + 2];
    // 近くの仲間の和（分離・整列・結合）は1回おきに半分ずつ計算し直す（反応の遅れ 約0.08秒。lifeFlock.js と同じ考え方）
    const o = i * NB;
    if (((i + s.tick) & 1) === 0) neighbors(s, i, px, py, pz, vx, vy, vz, nb, o);
    const an = nb[o + 9];
    // 輪（だ円）に沿う向き（水平に回る）と、輪の芯へ戻す力
    const rx = px - box.cx;
    const rl = Math.sqrt(rx * rx + pz * pz) || 1e-6;
    const ex = rx / ra;
    const ez = pz / rb;
    const el = Math.sqrt(ex * ex + ez * ez) || 1e-6;
    const gl = Math.sqrt(ez * ra * ez * ra + ex * rb * ex * rb) || 1e-6;
    let tx = ((-ez * ra) / gl) * dir * cruise;
    let ty = 0;
    let tz = ((ex * rb) / gl) * dir * cruise;
    const er = rl * (1 - 1 / el); // 輪の芯からの外向きのずれ（m）
    const ey = py - cy;
    const off = Math.hypot(er, ey);
    if (off > tube * 0.6) {
      const k = ((off - tube * 0.6) / tube) * cruise * 1.5;
      tx -= (rx / rl) * (er / off) * k;
      tz -= (pz / rl) * (er / off) * k;
      ty -= (ey / off) * k;
    }
    if (an) {
      const w = 0.55;
      const kc = FLOCK.kCoh * 2;
      tx = tx * (1 - w) + (nb[o + 3] / an) * w + (nb[o + 6] / an) * kc;
      ty = ty * (1 - w) + (nb[o + 4] / an) * w + (nb[o + 7] / an) * kc;
      tz = tz * (1 - w) + (nb[o + 5] / an) * w + (nb[o + 8] / an) * kc;
    }
    const ks = cruise * FLOCK.kSep * 0.8;
    tx += nb[o] * ks;
    ty += nb[o + 1] * ks * 0.6;
    tz += nb[o + 2] * ks;
    // 気まぐれ（ゆっくり変わるゆらぎ）
    const ph = s.ph[i] + s.time * 0.7;
    tx += Math.sin(ph) * wob;
    ty += Math.sin(ph * 1.3 + 2) * wob * 0.3;
    tz += Math.cos(ph * 0.9) * wob;
    // ガラス・底・水面から離す
    if (box.round) {
      const lim = Math.min(box.hx, box.hz) - margin;
      if (rl > lim) {
        const k = ((rl - lim) / margin) * cruise * 3;
        tx -= (rx / rl) * k;
        tz -= (pz / rl) * k;
      }
    } else {
      const wx = Math.abs(rx) - (box.hx - margin);
      if (wx > 0) tx -= Math.sign(rx) * (wx / margin) * cruise * 3;
      const wz = Math.abs(pz) - (box.hz - margin);
      if (wz > 0) tz -= Math.sign(pz) * (wz / margin) * cruise * 3;
    }
    const wy = Math.abs(ey) - (s.hy - Math.min(margin, s.hy * 0.4));
    if (wy > 0) ty -= Math.sign(ey) * (wy / margin) * cruise * 3;
    let nx = vx + (tx - vx) * ka;
    let ny = vy + (ty - vy) * ka;
    let nz = vz + (tz - vz) * ka;
    ny *= 0.97; // 上下には大きく傾かない
    const ns = Math.hypot(nx, ny, nz) || 1e-6;
    const cl = ns < vmin ? vmin / ns : ns > vmax ? vmax / ns : 1;
    v[i3] = nx * cl;
    v[i3 + 1] = ny * cl;
    v[i3 + 2] = nz * cl;
  }
  // 位置を進める（水槽の箱の外へは出さない）
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    p[i3] = Math.min(box.cx + box.hx, Math.max(box.cx - box.hx, p[i3] + v[i3] * dt));
    p[i3 + 1] = Math.min(cy + s.hy, Math.max(cy - s.hy, p[i3 + 1] + v[i3 + 1] * dt));
    p[i3 + 2] = Math.min(box.hz, Math.max(-box.hz, p[i3 + 2] + v[i3 + 2] * dt));
  }
}

/** 詰める範囲：位置は水槽の箱（中心と半幅）、速度は vs（m/秒）を 1 として Int16 にする */
export const packScale = (box, cruise) => ({ center: [box.cx, (box.y0 + box.y1) / 2, 0], half: [box.hx, Math.max(1e-3, (box.y1 - box.y0) / 2), box.hz], vs: cruise * 2.5 });

/** 位置・速度を Int16（x,y,z,vx,vy,vz を並べる）に詰める */
export function packSchool(s, out) {
  const { n, p, v } = s;
  const { center, half, vs } = packScale(s.box, s.cruise);
  const q = (x) => Math.max(-32767, Math.min(32767, Math.round(x * 32767)));
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const o = i * 6;
    out[o] = q((p[i3] - center[0]) / half[0]);
    out[o + 1] = q((p[i3 + 1] - center[1]) / half[1]);
    out[o + 2] = q((p[i3 + 2] - center[2]) / half[2]);
    out[o + 3] = q(v[i3] / vs);
    out[o + 4] = q(v[i3 + 1] / vs);
    out[o + 5] = q(v[i3 + 2] / vs);
  }
  return out;
}
