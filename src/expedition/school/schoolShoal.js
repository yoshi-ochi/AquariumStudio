import { rng, runThreats } from './schoolKit.js';
import { SHOAL } from './shoalData.js';
import { threat, flee } from './shoalFlee.js';
import { initGroups, stepGroups } from './shoalGroups.js';

/**
 * 広い海（保護区のフィールド）の群れ。決まった輪や道はなく、1匹ずつの向きの決め方で、伸びる塊・割れ目・ちぎれた小群ができる。
 * 考え方は「なちゃっと水族館」の黒潮水槽（https://cda-social.github.io/aquarium/kuroshio-tank.html）を参考にし、式と数値はこちらで決めた（shoalData.js）。
 *   ・仲間との関係は、区画（格子）ごとの平均で見る：平均の向きへそろえ（驚いた仲間の向きほど重い）、混みすぎた所からは離れ、すいた所では寄る。体が触れる近さだけ1匹ずつ離す
 *   ・群れは向きをそろえて進む。割れる・別々に走る・合流する・ときどき渦になる、は小群ごとに決める（shoalGroups.js）
 *   ・捕食者からは、通り道の両側へ開き、後ろへ回り込むように逃げる（shoalFlee.js）。驚きは区画を伝わり、弱まりながら広がる
 *   ・向きと速さは別に決める：いろいろな向きの和は「向き」だけに使い、速さは個体差と驚きで決まる（迷っても止まらない）
 *   ・一部の魚は群れの外側にばらけて泳ぐ（はぐれ）
 * 長さは魚の間隔と群れの半径 R、速さは巡航の速さを単位にするので、匹数や魚の大きさが変わっても同じように動く
 */
const W = 40; // 区画の表の一辺（群れの中心に合わせて動かす。端より外の魚は端の区画に入れる）
const FACES = [0, 1, -1, W, -W, W * W, -W * W];
const SUM = 9; // 区画のまとめ：数・位置の和3・向きの和3（驚きで重み付け）・重みの和・驚きの最大
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** o は schoolSim.js の createSchool と同じ。freq は巡航のときの尾の振り（回/秒。swimStyles.js） */
export function createShoal(o) {
  const { n, L, box } = o;
  const r = rng(o.seed ?? 1);
  const cy = (box.y0 + box.y1) / 2;
  const hy = Math.max(1e-3, (box.y1 - box.y0) / 2);
  const R = Math.min(Math.min(box.hx, box.hz, hy) * 0.6, Math.max(L * 2.5, Math.cbrt((n * 3) / (4 * Math.PI)) * SHOAL.gap * L));
  const s = {
    shoal: true, n, L, box, cy, hy, R, cs: SHOAL.cell * SHOAL.dense * L, r,
    // 7区画（自分と隣り合う6つ）に入る目安の数。小さな群れは匹数で抑える
    full: Math.min(7 * ((SHOAL.cell * SHOAL.dense) / SHOAL.gap) ** 3 * SHOAL.fill, Math.max(4, n * 0.4)),
    cruise: o.cruise,
    escape: Math.max(o.cruise * 2.2, o.escape ?? o.cruise * 3),
    freq: o.freq ?? 0,
    w: [r() * 6.28, r() * 6.28],
    ox: box.cx + (r() * 2 - 1) * Math.max(0, box.hx - R * 2) * 0.6, // 群れの中心（実際の平均）
    oy: cy + (r() * 2 - 1) * Math.max(0, hy - R * 1.2) * 0.6,
    oz: (box.cz ?? 0) + (r() * 2 - 1) * Math.max(0, box.hz - R * 2) * 0.6,
    avoid: [], avoidAge: 0, time: 0, tick: 0, ms: 0,
    p: new Float32Array(n * 3), v: new Float32Array(n * 3), nv: new Float32Array(n * 3), id: new Float32Array(n),
    al: new Float32Array(n), na: new Float32Array(n), beat: new Float32Array(n), bend: new Float32Array(n),
    slot: new Int32Array(W * W * W), // 区画 → まとめの番号＋1
    used: new Int32Array(n), cells: 0, // 使っている区画
    sum: new Float32Array(n * SUM),
    at: new Int32Array(n), head: new Int32Array(n), next: new Int32Array(n),
  };
  initGroups(s);
  // はじめは、少し平たい玉の中に散らし、進む向きへそろえる
  const g = s.main;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const u = r() * 2 - 1;
    const q = Math.cbrt(0.06 + 0.94 * r()) * R * (stray(s, i) ? 1.5 : 1);
    const h = Math.sqrt(1 - u * u);
    const i3 = i * 3;
    s.p[i3] = s.ox + Math.cos(a) * h * q;
    s.p[i3 + 1] = clamp(s.oy + u * q * 0.75, box.y0, box.y1);
    s.p[i3 + 2] = s.oz + Math.sin(a) * h * q;
    s.v[i3] = (g.hx + (r() - 0.5) * 0.3) * o.cruise;
    s.v[i3 + 1] = (r() - 0.5) * 0.2 * o.cruise;
    s.v[i3 + 2] = (g.hz + (r() - 0.5) * 0.3) * o.cruise;
    s.id[i] = r();
  }
  return s;
}

const stray = (s, i) => s.n > 200 && i % SHOAL.stray === 0;

/** 区画に入れ、区画ごとの数・平均のもと・驚きの最大と、群れの中心を求める */
function gather(s) {
  const { n, p, v, al, cs, slot, used, sum, at, head, next } = s;
  for (let c = 0; c < s.cells; c++) slot[used[c]] = 0;
  let cells = 0;
  const gx = W / 2 - s.ox / cs;
  const gy = W / 2 - s.oy / cs;
  const gz = W / 2 - s.oz / cs;
  let [mx, my, mz] = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const x = p[i3], y = p[i3 + 1], z = p[i3 + 2];
    const l = clamp((x / cs + gx) | 0, 1, W - 2) + clamp((y / cs + gy) | 0, 1, W - 2) * W + clamp((z / cs + gz) | 0, 1, W - 2) * W * W;
    let c = slot[l] - 1;
    if (c < 0) {
      c = cells++;
      slot[l] = c + 1;
      used[c] = l;
      head[c] = -1;
      sum.fill(0, c * SUM, c * SUM + SUM);
    }
    at[i] = l;
    next[i] = head[c];
    head[c] = i;
    const k = c * SUM;
    const w = 1 + SHOAL.loud * al[i];
    sum[k]++;
    sum[k + 1] += x;
    sum[k + 2] += y;
    sum[k + 3] += z;
    sum[k + 4] += v[i3] * w;
    sum[k + 5] += v[i3 + 1] * w;
    sum[k + 6] += v[i3 + 2] * w;
    sum[k + 7] += w;
    if (al[i] > sum[k + 8]) sum[k + 8] = al[i];
    mx += x;
    my += y;
    mz += z;
  }
  s.cells = cells;
  Object.assign(s, { ox: mx / n, oy: my / n, oz: mz / n });
}

/** dt 秒進める（大きな dt は分けて進める） */
export function stepShoal(s, dt) {
  const t0 = performance.now();
  const steps = Math.max(1, Math.ceil(dt * 20));
  for (let k = 0; k < steps; k++) step(s, dt / steps);
  s.ms = performance.now() - t0;
}

function step(s, dt) {
  const { n, p, v, nv, al, na, id, beat, bend, box, cs, slot, sum, at, head, next, L, R, cruise, full, gid } = s;
  s.time += dt;
  s.tick++;
  if (s.avoid.length) runThreats(s, dt);
  gather(s);
  const threats = s.avoid.map((a) => threat(s, a));
  stepGroups(s, threats, dt, W);
  const { table, w } = s;
  const T = s.time * (cruise / R);
  const wave = 2.2 / R; // 波の細かさ（群れの端から端までで1回ほど）
  const rs = SHOAL.touch * L;
  const cool = Math.exp(-dt / SHOAL.calm);
  const pass = SHOAL.pass ** (dt * 24);
  const catchUp = 1 - (1 - SHOAL.spread) ** (dt * 24);
  const swift = s.escape - cruise;
  const [fl, fs, fv] = SHOAL.form.map((q) => 1 / q);
  const wallX = box.hx - Math.min(box.hx * 0.3, R);
  const wallZ = box.hz - Math.min(box.hz * 0.3, R);
  const wallY = s.hy - Math.min(s.hy * 0.25, L * 4);
  const rim = Math.min(box.hx, box.hz);
  const cz = box.cz ?? 0;
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const x = p[i3], y = p[i3 + 1], z = p[i3 + 2];
    const vx = v[i3], vy = v[i3 + 1], vz = v[i3 + 2];
    const me = id[i];
    const g = table[gid[i]];
    let [m, px, py, pz, qx, qy, qz, qw, alarm] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let f = 0; f < 7; f++) {
      const c = slot[at[i] + FACES[f]] - 1;
      if (c < 0) continue;
      const k = c * SUM;
      m += sum[k];
      px += sum[k + 1];
      py += sum[k + 2];
      pz += sum[k + 3];
      qx += sum[k + 4];
      qy += sum[k + 5];
      qz += sum[k + 6];
      qw += sum[k + 7];
      if (sum[k + 8] > alarm) alarm = sum[k + 8];
    }
    // そろえる・今の向き
    const ka = SHOAL.ali / (qw * cruise);
    const kv = SHOAL.keep / cruise;
    let tx = qx * ka + vx * kv;
    let ty = qy * ka + vy * kv;
    let tz = qz * ka + vz * kv;
    // 混み具合：混んでいれば近くの平均の位置から離れ、すいていれば寄る。襲われたあとは詰まったまま泳ぐ
    const kc = (SHOAL.press * clamp(m / (full * (1 + SHOAL.pack * g.stress)) - 1, SHOAL.draw, 1.6)) / cs;
    tx += (x - px / m) * kc;
    ty += (y - py / m) * kc;
    tz += (z - pz / m) * kc;
    // 触れる近さの仲間
    let look = SHOAL.look;
    for (let j = head[slot[at[i]] - 1]; j >= 0 && look-- > 0; j = next[j]) {
      if (j === i) continue;
      const a = x - p[j * 3], b = y - p[j * 3 + 1], c = z - p[j * 3 + 2];
      const d = Math.sqrt(a * a + b * b + c * c);
      if (d > rs || d < 1e-6) continue;
      const k = (SHOAL.sep * (1 - d / rs) ** 2) / d;
      tx += a * k;
      ty += b * k;
      tz += c * k;
    }
    // 小群：進む向きと、広がりすぎを戻す力（前後に長く、上下に薄い形）。驚いている間は弱く、形が崩れる
    const rx = x - g.x, ry = y - g.y, rz = z - g.z;
    const al1 = al[i];
    const fx = rx * g.hx + rz * g.hz;
    const fz = rz * g.hx - rx * g.hz;
    const rr = Math.sqrt((fx * fl) ** 2 + (fz * fs) ** 2 + (ry * fv) ** 2) + 1e-6;
    const out = stray(s, i);
    const home = out ? 1.3 + 0.4 * me : 0.8;
    const far = rr / g.R - home;
    const hold = (clamp(far, out ? -0.3 : -0.1, 1.5) * SHOAL.hold * (1 - (1 - SHOAL.fold) * Math.min(1, al1 * 1.6))) / rr;
    const go = SHOAL.go * (1 + SHOAL.goRush * g.rush) * (1 - Math.min(1, g.spin * 1.4)) * (1 - 0.6 * al1);
    tx += g.hx * go - rx * hold;
    ty += g.hy * go - ry * hold;
    tz += g.hz * go - rz * hold;
    if (g.spin > 0.02) {
      // 渦：ほぼ縦の軸のまわりを回る
      const [ax, ay, az] = [Math.sin(g.lean) * g.dir, -Math.cos(g.lean) * g.dir, 0];
      const cx = ay * rz - az * ry, cyy = az * rx - ax * rz, cz = ax * ry - ay * rx;
      const ks = g.spin / Math.sqrt(cx * cx + cyy * cyy + cz * cz + g.R * g.R * 0.06);
      tx += cx * ks;
      ty += cyy * ks;
      tz += cz * ks;
    }
    // ゆるい波（場所ごとに違う向きへ流れる）と気まぐれ
    tx += SHOAL.sway * Math.sin(ry * wave * 1.3 + T * 0.6 + me * 0.7 + w[0]);
    ty += SHOAL.sway * 0.6 * Math.sin(rz * wave + rx * wave * 0.5 - T * 0.5 + me + w[1]);
    tz += SHOAL.sway * Math.cos(rx * wave * 1.1 - T * 0.45 + me * 0.7 + w[0]);
    let danger = 0;
    if (threats.length) {
      const f = flee(threats, x, y, z, me);
      tx += f[0];
      ty += f[1];
      tz += f[2];
      danger = f[3];
    }
    const own = Math.max(danger, al1 * cool);
    const fear = own + Math.max(0, alarm * pass - own) * catchUp;
    na[i] = fear;
    // 海の端・底・水面の近くでは内へ向ける
    const bx = x - box.cx, by = y - s.cy, bz = z - cz;
    if (box.round) {
      const h = Math.hypot(bx, bz);
      const k = (Math.max(0, h - rim * 0.85) / (rim * 0.15)) * 2.5;
      tx -= (bx / (h || 1)) * k;
      tz -= (bz / (h || 1)) * k;
    } else {
      if (Math.abs(bx) > wallX) tx -= ((bx - Math.sign(bx) * wallX) / (box.hx - wallX)) * 2.5;
      if (Math.abs(bz) > wallZ) tz -= ((bz - Math.sign(bz) * wallZ) / (box.hz - wallZ)) * 2.5;
    }
    ty *= 0.8; // ふだんは横へ泳ぐほうが多い
    if (Math.abs(by) > wallY) ty -= ((by - Math.sign(by) * wallY) / (s.hy - wallY)) * 2.5;
    // 向きの和から向きだけを使い、速さは個体差・驚き・追いつくための上乗せ・割れて走る間の勢いで決める
    const speed = cruise * (0.86 + 0.3 * me + 0.35 * clamp(far - 0.4, 0, 1) + g.rush) + swift * Math.min(1, Math.max(fear * 0.8 + danger * 0.4, g.run > 0 ? 0.4 : 0));
    const kt = speed / (Math.sqrt(tx * tx + ty * ty + tz * tz) + 1e-4);
    const ease = 1 - Math.exp(-dt * (SHOAL.turn + SHOAL.turnFlee * danger + 1.5 * fear));
    nv[i3] = vx + (tx * kt - vx) * ease;
    nv[i3 + 1] = vy + (ty * kt - vy) * ease;
    nv[i3 + 2] = vz + (tz * kt - vz) * ease;
  }
  // 全員が決め終えてから、まとめて進める
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const vx = v[i3], vz = v[i3 + 2];
    const nx = nv[i3], ny = nv[i3 + 1], nz = nv[i3 + 2];
    al[i] = na[i];
    v[i3] = nx;
    v[i3 + 1] = ny;
    v[i3 + 2] = nz;
    p[i3] = clamp(p[i3] + nx * dt, box.cx - box.hx, box.cx + box.hx);
    p[i3 + 1] = clamp(p[i3 + 1] + ny * dt, box.y0, box.y1);
    p[i3 + 2] = clamp(p[i3 + 2] + nz * dt, cz - box.hz, cz + box.hz);
    // 見た目：尾の振りは速さに合わせ（1回で体長の 0.75 倍進む）、曲がるほど体を曲げる
    const sp = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-6;
    const rate = s.freq ? sp / (0.75 * L * s.freq) : (sp / cruise) ** 0.8;
    beat[i] += clamp(rate - 1, 0, 5) * dt;
    const turn = (vx * nz - vz * nx) / Math.max(1e-9, Math.hypot(vx, vz) * Math.hypot(nx, nz));
    const want = clamp(((Math.asin(clamp(turn, -1, 1)) / dt) * L * 0.5) / sp, -0.4, 0.4);
    bend[i] += (want - bend[i]) * Math.min(1, dt * 12);
  }
}
