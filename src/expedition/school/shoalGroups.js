import { GROUP } from './shoalData.js';

/**
 * 群れの中の小群：割れる・別々に走る・また1つになる・ときどき渦になる。
 * ふだんは小群1つ（＝群れ全体）で、海の中の行き先へ向きをそろえて進む。魚は自分の小群の番号 s.gid[i] を持ち、その小群の中心へ寄り、小群の進む向きを気にする。
 *   割れる   捕食者が群れの真ん中を抜けるとき、その道の両側で分ける（cut）。伸びてちぎれた塊も、別の小群になる（tear）
 *   走る     割れた小群は、道の両側へ離れて走る（run 秒）。そのあともしばらくは別々に泳ぐ（apart 秒）
 *   合流     襲われていなければ、いちばん近い小群へ急いで寄り、触れたら1つに戻る（join）
 */
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const span = (r, [a, b]) => a + (b - a) * r();

function make(s, id, h) {
  return {
    id, n: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, R: s.R, // 数・中心・平均の速度・目安の半径
    hx: h[0], hy: h[1], hz: h[2], // 進む向き（長さ1）
    to: null, run: 0, apart: 0, quiet: 99, stress: 0, rest: 0, rush: 0, flee: h,
    spin: 0, millT: span(s.r, GROUP.mill.every) * (0.4 + 0.6 * s.r()), mill: 0, dir: 1, lean: 0, way: 0,
  };
}

export function initGroups(s) {
  const a = s.r() * Math.PI * 2;
  s.gid = new Uint8Array(s.n);
  s.groups = [make(s, 0, [Math.cos(a), 0, Math.sin(a)])];
  s.main = s.groups[0];
  s.tearT = GROUP.every;
  s.mark = new Int32Array(s.n); // tear 用：区画 → 塊の番号
  s.stack = new Int32Array(s.n);
  Object.assign(s.main, { n: s.n, x: s.ox, y: s.oy, z: s.oz });
}

const byId = (s, id) => s.groups.find((g) => g.id === id);
function freeId(s) {
  for (let k = 0; k < 64; k++) if (!byId(s, k)) return k;
  return 0;
}
const most = (s) => clamp(Math.ceil(s.n / GROUP.each), 2, GROUP.max);
const minPart = (s) => Math.max(GROUP.min, s.n * GROUP.part);

/** 小群ごとの数・中心・平均の速度。いなくなった小群は消す。いちばん大きい小群を main にする（少しの差では替えない） */
function tally(s) {
  const { n, p, v, gid } = s;
  const G = (s.table ??= []);
  G.length = 0;
  for (const g of s.groups) (G[g.id] = g), Object.assign(g, { n: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
  for (let i = 0; i < n; i++) {
    const g = G[gid[i]];
    const k = i * 3;
    g.n++;
    g.x += p[k];
    g.y += p[k + 1];
    g.z += p[k + 2];
    g.vx += v[k];
    g.vy += v[k + 1];
    g.vz += v[k + 2];
  }
  s.groups = s.groups.filter((g) => g.n > 0);
  for (const g of s.groups) {
    for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz']) g[k] /= g.n;
    g.R = s.R * Math.cbrt(g.n / n) * (1 - GROUP.tight * Math.min(1, g.stress));
  }
  const top = s.groups.reduce((a, b) => (b.n > a.n ? b : a));
  if (!s.groups.includes(s.main) || top.n > s.main.n * 1.3) s.main = top;
}

/** 行き先：海の中のどこか。着いたら次を選ぶ */
function waypoint(s) {
  const { box, R, r } = s;
  const e = Math.min(R * 1.6, Math.min(box.hx, box.hz) * 0.6);
  const a = r() * Math.PI * 2;
  const q = Math.sqrt(r());
  const ry = Math.max(0, s.hy - R * 0.9);
  return [box.cx + Math.cos(a) * q * (box.hx - e), s.cy + (r() * 2 - 1) * ry, (box.cz ?? 0) + Math.sin(a) * q * (box.hz - e)];
}

/** 捕食者 P が小群 g の真ん中を抜けるとき、道の両側で2つに分ける */
function cut(s, g, P) {
  const { n, p, gid, r } = s;
  const h = Math.hypot(P.vx, P.vz) || 1;
  // 分ける面は捕食者の道を含む。ふだんは左右に、ときどき斜めに（上下へ）分かれる
  const tilt = (r() - 0.5) * 1.6;
  const c = Math.cos(tilt);
  const side = [(-P.vz / h) * c, Math.sin(tilt), (P.vx / h) * c];
  const on = (i) => (p[i * 3] - P.x) * side[0] + (p[i * 3 + 1] - P.y) * side[1] + (p[i * 3 + 2] - P.z) * side[2] > 0;
  let k = 0;
  for (let i = 0; i < n; i++) if (gid[i] === g.id && on(i)) k++;
  if (Math.min(k, g.n - k) < minPart(s)) return;
  const small = k * 2 < g.n; // 少ないほうを新しい小群にする
  const id = freeId(s);
  for (let i = 0; i < n; i++) if (gid[i] === g.id && on(i) === small) gid[i] = id;
  const back = [-P.vx / P.sp, (-P.vy / P.sp) * 0.5, -P.vz / P.sp];
  const dir = (q) => {
    const w = 0.15 + r() * 0.5;
    const d = side.map((x, j) => x * q + back[j] * w);
    const l = Math.hypot(...d);
    return d.map((x) => x / l);
  };
  const b = make(s, id, dir(small ? 1 : -1));
  s.groups.push(b);
  g.flee = dir(small ? -1 : 1);
  Object.assign(b, { stress: 1, to: null, n: small ? k : g.n - k });
  for (const e of [g, b]) part(s, e);
}

/** 分かれた直後：離れて走り、しばらく合流しない */
function part(s, g) {
  Object.assign(g, { run: span(s.r, GROUP.run), apart: span(s.r, GROUP.apart), rest: GROUP.rest, mill: 0 });
}

/** ちぎれた塊を、別の小群にする。区画のつながり（斜めも含む26方向）で調べ、いちばん大きい塊をもとの小群のまま残す */
function tear(s, W) {
  const { cells, used, slot, sum, head, next, gid, mark, stack } = s;
  mark.fill(-1, 0, cells);
  const found = [];
  for (let c = 0; c < cells; c++) {
    if (mark[c] >= 0 || sum[c * 9] < 2) continue;
    const id = gid[head[c]];
    const k = found.length;
    let [top, m] = [0, 0];
    mark[(stack[top++] = c)] = k;
    while (top) {
      const e = stack[--top];
      m += sum[e * 9];
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (let d = -1; d < 2; d++) {
            const f = slot[used[e] + a + b * W + d * W * W] - 1;
            if (f < 0 || mark[f] >= 0 || sum[f * 9] < 2 || gid[head[f]] !== id) continue;
            mark[f] = k;
            stack[top++] = f;
          }
    }
    found.push({ id, m });
  }
  for (const g of [...s.groups]) {
    const own = found.filter((f) => f.id === g.id && f.m >= minPart(s)).sort((a, b) => b.m - a.m);
    for (const f of own.slice(1)) {
      if (s.groups.length >= most(s)) return;
      const id = freeId(s);
      const k = found.indexOf(f);
      for (let c = 0; c < cells; c++) if (mark[c] === k) for (let j = head[c]; j >= 0; j = next[j]) gid[j] = id;
      const v = Math.hypot(g.vx, g.vy, g.vz) || 1;
      const b = make(s, id, [g.vx / v, g.vy / v, g.vz / v]);
      s.groups.push(b);
      Object.assign(b, { n: f.m, stress: g.stress, apart: span(s.r, GROUP.apart) * 0.6, rest: g.rest });
    }
  }
}

/**
 * 合流：もう逃げていない小群は、自分より大きい小群のうちいちばん近いものへ向かい、触れたらその群れに入る。
 * 大きいほうはふだんどおり進む（互いに追うと、しっぽを追いかけ合って回り続ける）
 */
function join(s, g) {
  if (g.apart > 0 || g.quiet < GROUP.quiet) return null;
  let [o, d] = [null, Infinity];
  for (const e of s.groups) {
    const q = Math.hypot(e.x - g.x, e.y - g.y, e.z - g.z) - e.R;
    if ((e.n > g.n || (e.n === g.n && e.id < g.id)) && q < d) [o, d] = [e, q];
  }
  if (!o || o.apart > 0) return null;
  if (d + o.R > (o.R + g.R) * GROUP.join) return o;
  for (let i = 0; i < s.n; i++) if (s.gid[i] === g.id) s.gid[i] = o.id;
  o.n += g.n;
  g.n = 0;
  return null;
}

/** 毎回：小群の様子を進め、進む向き (hx, hy, hz)・急ぐ割合 rush・渦の強さ spin を決める。W は区画の表の一辺 */
export function stepGroups(s, threats, dt, W) {
  tally(s);
  for (const g of [...s.groups]) {
    for (const k of ['run', 'apart', 'rest']) g[k] = Math.max(0, g[k] - dt);
    g.quiet += dt;
    g.stress *= Math.exp(-dt / GROUP.stress);
    for (const P of threats) {
      if (!P.fast) continue;
      const [a, b, c] = [g.x - P.x, g.y - P.y, g.z - P.z];
      const t = (a * P.vx + b * P.vy + c * P.vz) / P.vv; // 中心にいちばん近づくまでの秒
      const miss = Math.hypot(a - t * P.vx, b - t * P.vy, c - t * P.vz);
      if (t < -0.2 || (t - g.R / P.sp) > 1 || miss > g.R + P.R) continue;
      g.quiet = 0;
      g.stress = Math.min(1, g.stress + dt * 2);
      if (t > GROUP.look || t < 0 || g.rest > 0 || miss > g.R * GROUP.miss || s.groups.length >= most(s)) continue;
      g.rest = GROUP.rest;
      if (s.r() < GROUP.split) cut(s, g, P);
    }
  }
  s.tearT -= dt;
  if (s.tearT <= 0) {
    s.tearT = GROUP.every;
    tear(s, W);
  }
  for (const g of s.groups) if (g.n > 0) steer(s, g, dt);
  if (s.groups.some((g) => !g.n)) s.groups = s.groups.filter((g) => g.n > 0);
  s.table.length = 0;
  for (const g of s.groups) s.table[g.id] = g;
  if (!s.groups.includes(s.main)) s.main = s.groups.reduce((a, b) => (b.n > a.n ? b : a));
}

function steer(s, g, dt) {
  const { box } = s;
  const o = s.groups.length > 1 ? join(s, g) : null;
  let d;
  g.rush += ((o ? GROUP.rush : 0) - g.rush) * Math.min(1, dt);
  if (g.run > 0) d = [...g.flee];
  else if (o) d = [o.x - g.x, o.y - g.y, o.z - g.z];
  else if (g.quiet < 4 && g.stress > 0.15) d = [g.vx, g.vy * 0.5, g.vz]; // 逃げた向きのまま、しばらく進む
  else {
    if (!g.to || Math.hypot(g.to[0] - g.x, g.to[2] - g.z) < g.R + 1.5 || (g.way -= dt) < 0) Object.assign(g, { to: waypoint(s), way: 20 + s.r() * 25 });
    d = [g.to[0] - g.x, (g.to[1] - g.y) * 0.7, g.to[2] - g.z];
  }
  const l = Math.hypot(...d) || 1;
  d = d.map((x) => x / l);
  // 海の端・底・水面へ向かっているときは、手前から向きを変える
  const m = g.R + s.cruise * 5;
  const wall = (p, c, h) => clamp((Math.abs(p - c) - (h - Math.min(m, h * 0.6))) / Math.min(m, h * 0.6), 0, 1) * Math.sign(c - p) * 1.6;
  d[0] += wall(g.x, box.cx, box.hx);
  d[1] += wall(g.y, s.cy, s.hy) * 0.6;
  d[2] += wall(g.z, box.cz ?? 0, box.hz);
  const k = 1 - Math.exp(-dt * GROUP.steer * (g.quiet < 4 ? 5 : 1));
  const [x, y, z] = [g.hx + (d[0] - g.hx) * k, g.hy + (d[1] * 0.8 - g.hy) * k, g.hz + (d[2] - g.hz) * k];
  const q = Math.hypot(x, y, z) || 1;
  Object.assign(g, { hx: x / q, hy: y / q, hz: z / q });
  mill(s, g, dt);
}

/** 渦：襲われていないときだけ、ときどき数秒〜十数秒。向きは毎回変わる */
function mill(s, g, dt) {
  const M = GROUP.mill;
  if (g.quiet < 6 || s.groups.length > 1 || s.n < M.min) g.mill = 0;
  else if (g.mill > 0) g.mill -= dt;
  else if ((g.millT -= dt) < 0) Object.assign(g, { mill: span(s.r, M.hold), millT: span(s.r, M.every), dir: s.r() < 0.5 ? 1 : -1, lean: (s.r() - 0.5) * 1.2, way: 0 });
  g.spin += ((g.mill > 0 ? M.spin : 0) - g.spin) * Math.min(1, (dt / M.ramp) * (g.quiet < 6 ? 8 : 2));
}

