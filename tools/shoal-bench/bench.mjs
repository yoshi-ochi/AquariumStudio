// 保護区のフィールドの群れ（schoolShoal.js）の測定。THREE もブラウザも使わない。
//   node tools/shoal-bench/bench.mjs [匹数] [秒] [種] … 外洋（50m四方・深さ約40m）のマイワシを、突っ込んでは離れる捕食者に襲わせて数値を出す
//   --svg=ファイル … 上から見た群れを 1.5 秒おきに並べた図を書き出す（白＝ふだん、赤＝驚いた魚、黄＝捕食者）
// 見る数値（calm＝襲われる前、hunt＝狩りの間（40秒）、after＝狩りのあと）
//   mill   群れ（割れていれば自分の小群）の中心のまわりを同じ向きに回っている度合い（-1〜1。0 なら回っていない）。milling は |mill|>0.5 のコマの割合
//   polar  向きのそろい方（0〜1）    groups 0.8m より離れた塊（全体の5%以上）の数の平均    split  2つ以上に割れていたコマの割合
//   gone   割れてから1つに戻るまでの秒（中央値）    back  狩りが終わってから1つに戻るまでの秒    near  捕食者の体に最も近い魚までの距離（m。突進中の中央値）
import { writeFileSync } from 'node:fs';
import { createSchool, stepSchool, setAvoid } from '../../src/expedition/school/schoolSim.js';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const svg = process.argv.find((a) => a.startsWith('--svg='))?.slice(6);
const [N, SEC, SEED] = [Number(args[0] ?? 2600), Number(args[1] ?? 150), Number(args[2] ?? 7)];
const L = 0.18;
const HZ = 24;
const CALM = 40; // 襲われるまでの秒
const HUNT = 40; // 狩りの長さ（保護区の狩りは 18〜32 秒で、続けて別の種が来ることがある）
const box = { cx: 0, hx: 23, hz: 23, y0: 1, y1: 39, round: false };

/** 群れの塊を数える（間が 0.8m より空いたら別の塊） */
function clusters(s) {
  const c = 0.8;
  const cells = new Map();
  for (let i = 0; i < s.n; i++) {
    const k = `${Math.floor(s.p[i * 3] / c)},${Math.floor(s.p[i * 3 + 1] / c)},${Math.floor(s.p[i * 3 + 2] / c)}`;
    cells.set(k, (cells.get(k) ?? 0) + 1);
  }
  for (const [k, v] of cells) if (v < 2) cells.delete(k); // 1匹だけの所は塊をつながない
  const out = [];
  while (cells.size) {
    const [k0, v0] = cells.entries().next().value;
    cells.delete(k0);
    const q = [k0];
    let m = v0;
    while (q.length) {
      const [x, y, z] = q.pop().split(',').map(Number);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) {
        const k = `${x + a},${y + b},${z + d}`;
        const v = cells.get(k);
        if (v) (m += v), cells.delete(k), q.push(k);
      }
    }
    if (m > s.n * 0.05) out.push(m);
  }
  return out;
}

/** 捕食者2尾：群れのまわりを回り、3〜5秒おきに交互に、いちばん大きい塊のそばの魚めがけて突っ込んで抜ける（lifeBout.js の簡単な写し） */
class Hunter {
  constructor(k, r) {
    Object.assign(this, { k, r, x: 14, y: 20, z: k * 8 - 4, yaw: 0, sp: 1.5, ph: 'stalk', t: k * 2 });
  }
  step(s, dt) {
    this.t += dt;
    const T = this.aim ?? { x: s.ox, y: s.oy, z: s.oz };
    if (this.ph === 'stalk') {
      const [dx, dz] = [this.x - s.ox, this.z - s.oz];
      const d = Math.hypot(dx, dz) || 1;
      const back = Math.max(-1.5, Math.min(1, (7 - d) / 3));
      this.go(-dz / d + (dx / d) * back, (s.oy - this.y) * 0.2, dx / d + (dz / d) * back, 1.8, dt);
      if (this.t > 5) {
        const i = Math.floor(this.r() * s.n) * 3;
        Object.assign(this, { ph: 'strike', t: 0, aim: { x: s.p[i], y: s.p[i + 1], z: s.p[i + 2] } });
      }
    } else if (this.ph === 'strike') {
      const [dx, dy, dz] = [T.x - this.x, T.y - this.y, T.z - this.z];
      const d = Math.hypot(dx, dy, dz);
      this.go(dx / d, dy / d, dz / d, 7, dt, 3);
      if (d < 2 || this.t > 4) Object.assign(this, { ph: 'pass', t: 0, aim: null });
    } else {
      this.go(Math.cos(this.yaw), 0, Math.sin(this.yaw), 2, dt, 0.5);
      if (this.t > 2.5) Object.assign(this, { ph: 'stalk', t: this.r() * 2 });
    }
  }
  go(dx, dy, dz, want, dt, rate = 1.8) {
    let e = Math.atan2(dz, dx) - this.yaw;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    this.yaw += Math.max(-rate, Math.min(rate, e * 3)) * dt;
    this.sp += Math.max(-4, Math.min(9, want - this.sp)) * dt * (want > this.sp ? 1 : 0.7);
    this.v = [Math.cos(this.yaw) * this.sp, Math.max(-0.6, Math.min(0.6, dy)) * this.sp, Math.sin(this.yaw) * this.sp];
    this.x += this.v[0] * dt;
    this.y = Math.max(2, Math.min(38, this.y + this.v[1] * dt));
    this.z += this.v[2] * dt;
  }
  get list() {
    return [this.x, this.y, this.z, ...(this.v ?? [0, 0, 0]), 1.2];
  }
}

const median = (a) => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : null);
let seed = SEED * 7919;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const s = createSchool({ n: N, L, cruise: 1.2 * Math.sqrt(L), escape: 10 * L, tight: true, box, seed: SEED, roam: true, freq: 0 });
const hunters = [new Hunter(0, rand), new Hunter(1, rand)];
const acc = { calm: [], hunt: [], after: [] };
let back = null;
const near = [];
const gone = [];
let apart = null;
let ms = 0;
let bad = 0;
const frames = [];
for (let k = 0; k < (CALM + SEC) * HZ; k++) {
  const t = k / HZ;
  const hunt = t >= CALM && t < CALM + HUNT;
  const phase = hunt ? 'hunt' : t < CALM ? 'calm' : 'after';
  if (phase === 'after') setAvoid(s, []);
  if (hunt) {
    for (const h of hunters) h.step(s, 1 / HZ);
    if (k % 3 === 0) setAvoid(s, hunters.map((h) => h.list));
    for (const h of hunters) {
      if (h.ph !== 'strike' || h.t < 0.6) continue;
      let m = 99;
      for (let i = 0; i < N; i++) m = Math.min(m, Math.hypot(s.p[i * 3] - h.x, s.p[i * 3 + 1] - h.y, s.p[i * 3 + 2] - h.z));
      if (m < 6) near.push(m);
    }
  }
  stepSchool(s, 1 / HZ);
  ms += s.ms;
  if (k % 6) continue;
  let [mx, mz, vx, vy, vz] = [0, 0, 0, 0, 0];
  for (let i = 0; i < N * 3; i += 3) (mx += s.p[i] / N), (mz += s.p[i + 2] / N);
  let mill = 0;
  let sp = 0;
  for (let i = 0; i < N * 3; i += 3) {
    const own = s.table?.[s.gid[i / 3]];
    const [a, b] = [s.p[i] - (own?.x ?? mx), s.p[i + 2] - (own?.z ?? mz)];
    const [u, w] = [s.v[i], s.v[i + 2]];
    const v = Math.hypot(u, s.v[i + 1], w) || 1e-9;
    if (!Number.isFinite(a + b + v) || Math.abs(s.p[i]) > 23.01) bad++;
    mill += (a * w - b * u) / ((Math.hypot(a, b) || 1) * v) / N;
    (vx += u / v / N), (vy += s.v[i + 1] / v / N), (vz += w / v / N), (sp += v / N);
  }
  const g = clusters(s);
  acc[phase].push({ mill, polar: Math.hypot(vx, vy, vz), groups: g.length, sp });
  if (phase === 'after' && (s.groups?.length ?? g.length) === 1) back ??= t - CALM - HUNT;
  if (phase !== 'calm') {
    if (g.length > 1) apart ??= t;
    else if (apart !== null) gone.push(t - apart), (apart = null);
  }
  if (svg && t >= CALM - 12 && k % 36 === 0 && frames.length < 60) {
    const pts = [];
    for (let i = 0; i < N; i += Math.max(1, Math.floor(N / 700))) pts.push([s.p[i * 3], s.p[i * 3 + 2], s.v[i * 3], s.v[i * 3 + 2], s.al[i]]);
    frames.push({ t: t - CALM, pts, h: hunt ? hunters.map((h) => [h.x, h.z, h.yaw, h.ph]) : [] });
  }
}
const avg = (a, f) => a.reduce((x, y) => x + f(y), 0) / a.length;
const show = (a) => ({
  mill: +avg(a, (e) => e.mill).toFixed(2), milling: `${Math.round(avg(a, (e) => Math.abs(e.mill) > 0.5) * 100)}%`, left: `${Math.round(avg(a, (e) => e.mill > 0.3) * 100)}%`, right: `${Math.round(avg(a, (e) => e.mill < -0.3) * 100)}%`,
  polar: +avg(a, (e) => e.polar).toFixed(2), groups: +avg(a, (e) => e.groups).toFixed(2), split: `${Math.round(avg(a, (e) => e.groups > 1) * 100)}%`, speedBL: +(avg(a, (e) => e.sp) / L).toFixed(1),
});
console.log(JSON.stringify({ n: N, seed: SEED, calm: show(acc.calm), hunt: show(acc.hunt), after: show(acc.after), back, splits: gone.length, gone: median(gone)?.toFixed(1), goneMax: gone.length ? Math.max(...gone).toFixed(1) : null, near: median(near)?.toFixed(2), msPerStep: +(ms / ((CALM + SEC) * HZ)).toFixed(2), bad }));

if (svg) {
  const [C, W, H] = [10, 160, 160];
  const S = W / 34;
  const out = frames.map((f, i) => {
    const [ox, oy] = [(i % C) * W, Math.floor(i / C) * H];
    const cx = f.pts.reduce((a, p) => a + p[0], 0) / f.pts.length;
    const cz = f.pts.reduce((a, p) => a + p[1], 0) / f.pts.length;
    const X = (x) => (W / 2 + (x - cx) * S).toFixed(1);
    const Y = (z) => (H / 2 + (z - cz) * S).toFixed(1);
    const line = (x, z, vx, vz, l) => { const v = Math.hypot(vx, vz) || 1; return `M${X(x)} ${Y(z)}L${X(x - (vx / v) * l)} ${Y(z - (vz / v) * l)}`; };
    const calm = f.pts.filter((p) => p[4] < 0.25).map((p) => line(p[0], p[1], p[2], p[3], 0.5)).join('');
    const scared = f.pts.filter((p) => p[4] >= 0.25).map((p) => line(p[0], p[1], p[2], p[3], 0.5)).join('');
    const h = f.h.map((q) => `<path d="${line(q[0], q[1], Math.cos(q[2]), Math.sin(q[2]), 1.6)}" stroke="${q[3] === 'strike' ? '#ff0' : '#a80'}" stroke-width="3"/><circle cx="${X(q[0])}" cy="${Y(q[1])}" r="2.5" fill="#ff0"/>`).join('');
    return `<svg x="${ox}" y="${oy}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#0a3558" stroke="#245"/><path d="${calm}" stroke="#dfefff" stroke-width=".9"/><path d="${scared}" stroke="#ff6a5a" stroke-width=".9"/>${h}<text x="4" y="13" fill="#fff" font-size="11">${f.t.toFixed(1)}</text></svg>`;
  });
  writeFileSync(svg, `<svg xmlns="http://www.w3.org/2000/svg" width="${C * W}" height="${Math.ceil(frames.length / C) * H}">${out.join('')}</svg>`);
}
