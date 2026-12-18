import { rng, runThreats } from './schoolKit.js';

/**
 * 広い海（保護区のフィールド）の群れ。決まった輪や道はなく、1匹ずつの向きの決め方だけで、回る玉・帯・割れ目ができる。
 * 考え方は「なちゃっと水族館」の黒潮水槽（https://cda-social.github.io/aquarium/kuroshio-tank.html）を参考にし、式と数値はこちらで決めた。
 *   ・仲間との関係は、区画（格子）ごとの平均で見る：平均の向きへそろえ、混みすぎた所からは離れ、すいた所では寄る。体が触れる近さだけ1匹ずつ離す
 *   ・群れ全体には、実際の中心のまわりを回る弱い傾きと、広がりすぎを戻す力だけを足す。回る軸はゆっくり傾くので、渦は形を変え続ける
 *   ・向きと速さは別に決める：いろいろな向きの和は「向き」だけに使い、速さは個体差と驚きで決まる（迷っても止まらない）
 *   ・捕食者がこれから通る所を先読みし、その道から横へよける。驚きは区画を伝わり、弱まりながら広がる
 *   ・一部の魚は群れの外を小さな組で回る（はぐれ）
 * 長さは魚の間隔 U と群れの半径 R、速さは巡航の速さを単位にするので、匹数や魚の大きさが変わっても同じように動く
 */
const SHOAL = {
  gap: 1.5, // 群れをならした魚の間隔（体長の倍数）。群れの半径 R はここから決まる
  dense: 1.15, // 混んだ所の間隔（体長の倍数）。これより混むと離れ、すくと寄る
  cell: 2.4, // 区画の大きさ（dense の間隔の倍数）
  touch: 0.85, // 1匹ずつ離れ始める距離（体長の倍数）
  look: 20, // 同じ区画の中で、触れる近さを調べる数の上限
  ali: 0.95, // 仲間の平均の向き
  keep: 0.3, // 今の向き
  press: 1.1, // 混み具合
  sep: 2.6, // 触れる近さ
  hold: 1.5, // 広がりすぎを戻す
  spin: [0.28, 0.72], // 回る傾き（強い時と弱い時をゆっくり行き来する）
  sway: 0.3, // 群れの中を流れる、ゆるい波
  drift: 0.5, // 群れごと、行き先へ向かう
  turn: 4.6, // 向きを変える速さ（1/秒）
  turnFlee: 11, // 危ない魚が向きを変える速さの上乗せ
  flee: 5.5, // 捕食者の道からよける強さ
  ahead: 0.6, // 捕食者の通る所を先読みする時間（秒）
  pass: 0.86, // 驚きが隣へ伝わる割合（1回ごと）
  calm: 0.75, // 驚きが冷める時間（秒）
  stray: 23, // 何匹に1匹がはぐれか
};
const W = 40; // 区画の表の一辺（群れの中心に合わせて動かす。端より外の魚は端の区画に入れる）
const FACES = [0, 1, -1, W, -W, W * W, -W * W];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** o は schoolSim.js の createSchool と同じ。freq は巡航のときの尾の振り（回/秒。swimStyles.js） */
export function createShoal(o) {
  const { n, L, box } = o;
  const r = rng(o.seed ?? 1);
  const cy = (box.y0 + box.y1) / 2;
  const hy = Math.max(1e-3, (box.y1 - box.y0) / 2);
  const R = Math.min(Math.min(box.hx, box.hz, hy) * 0.6, Math.max(L * 2.5, Math.cbrt((n * 3) / (4 * Math.PI)) * SHOAL.gap * L));
  const cs = SHOAL.cell * SHOAL.dense * L;
  const s = {
    shoal: true, n, L, box, cy, hy, R, cs, r,
    // 7区画（自分と隣り合う6つ）に入る目安の数。小さな群れは匹数で抑える
    full: Math.min(7 * SHOAL.cell ** 3 * 0.75, Math.max(4, n * 0.4)),
    cruise: o.cruise,
    escape: Math.max(o.cruise * 2.2, o.escape ?? o.cruise * 3),
    freq: o.freq ?? 0,
    w: [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28], // 行き先と、回る軸の位相
    dir: r() < 0.5 ? 1 : -1,
    ox: 0, oy: 0, oz: 0, // 群れの中心（実際の平均）
    avoid: [], avoidAge: 0, time: 0, tick: 0, ms: 0,
    p: new Float32Array(n * 3), v: new Float32Array(n * 3), nv: new Float32Array(n * 3), id: new Float32Array(n),
    al: new Float32Array(n), na: new Float32Array(n), beat: new Float32Array(n), bend: new Float32Array(n),
    slot: new Int32Array(W * W * W), // 区画 → まとめの番号＋1
    used: new Int32Array(n), cells: 0, // 使っている区画
    sum: new Float32Array(n * 8), // 区画のまとめ：数・位置の和3・速度の和3・驚きの最大
    at: new Int32Array(n), head: new Int32Array(n), next: new Int32Array(n),
  };
  const g = goal(s);
  Object.assign(s, { ox: g[0], oy: g[1], oz: g[2] });
  // はじめは、少し平たい玉の中に散らし、軸のまわりへ向ける
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const u = r() * 2 - 1;
    const q = Math.cbrt(0.06 + 0.94 * r()) * R * (stray(s, i) ? 1.7 : 1);
    const h = Math.sqrt(1 - u * u);
    const i3 = i * 3;
    s.p[i3] = s.ox + Math.cos(a) * h * q;
    s.p[i3 + 1] = clamp(s.oy + u * q * 0.75, box.y0, box.y1);
    s.p[i3 + 2] = s.oz + Math.sin(a) * h * q;
    s.v[i3] = -Math.sin(a) * s.dir * o.cruise;
    s.v[i3 + 1] = (r() - 0.5) * 0.2 * o.cruise;
    s.v[i3 + 2] = Math.cos(a) * s.dir * o.cruise;
    s.id[i] = r();
  }
  return s;
}

const stray = (s, i) => s.n > 200 && i % SHOAL.stray === 0;

/** 群れの行き先：海の中を、深さも含めて自由にゆっくり巡る */
function goal(s) {
  const { box, R, w } = s;
  const t = (s.time * s.cruise * 0.3) / Math.max(1, box.hx);
  const ax = Math.max(0, box.hx - R * 2.2) * 0.7;
  const az = Math.max(0, box.hz - R * 2.2) * 0.7;
  const ay = Math.max(0, s.hy - R * 1.2);
  return [box.cx + ax * Math.sin(t + w[0]), s.cy + ay * Math.sin(t * 0.7 + w[2]), az * Math.sin(t * 0.73 + w[1])];
}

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
      sum.fill(0, c * 8, c * 8 + 8);
    }
    at[i] = l;
    next[i] = head[c];
    head[c] = i;
    const k = c * 8;
    sum[k]++;
    sum[k + 1] += x;
    sum[k + 2] += y;
    sum[k + 3] += z;
    sum[k + 4] += v[i3];
    sum[k + 5] += v[i3 + 1];
    sum[k + 6] += v[i3 + 2];
    if (al[i] > sum[k + 7]) sum[k + 7] = al[i];
    mx += x;
    my += y;
    mz += z;
  }
  s.cells = cells;
  Object.assign(s, { ox: mx / n, oy: my / n, oz: mz / n });
}

/** 捕食者1尾：位置・速度・よける幅。幅は体の大きさから決め、小さな群れが丸ごと散らないよう、群れの半径でも抑える */
function threat(s, a) {
  const [vx, vy, vz] = [a[3] ?? 0, a[4] ?? 0, a[5] ?? 0];
  const sp = Math.hypot(vx, vy, vz);
  const size = a[6] ? a[6] * 0.45 + sp * 0.06 : Math.max(0.6, s.L * 4);
  const R = Math.min(size, s.R * 0.45) + s.L * 2.5;
  return { x: a[0], y: a[1], z: a[2], vx, vy, vz, vv: sp * sp + 1e-3, R, far2: (R + sp * SHOAL.ahead) ** 2 };
}

/** dt 秒進める（大きな dt は分けて進める） */
export function stepShoal(s, dt) {
  const t0 = performance.now();
  const steps = Math.max(1, Math.ceil(dt * 20));
  for (let k = 0; k < steps; k++) step(s, dt / steps);
  s.ms = performance.now() - t0;
}

function step(s, dt) {
  const { n, p, v, nv, al, na, id, beat, bend, box, cs, slot, sum, at, head, next, L, R, cruise, full } = s;
  s.time += dt;
  s.tick++;
  if (s.avoid.length) runThreats(s, dt);
  gather(s);
  const { ox, oy, oz, time: t, w } = s;
  const g = goal(s);
  const gl = Math.hypot(g[0] - ox, g[1] - oy, g[2] - oz) || 1;
  const gk = (SHOAL.drift * Math.min(1, gl / (R * 2))) / gl;
  const [dx, dy, dz] = [(g[0] - ox) * gk, (g[1] - oy) * gk, (g[2] - oz) * gk];
  // 回る軸：ほぼ縦。ゆっくり傾く。時間の尺度は、群れを半周する時間
  const T = t * (cruise / R);
  const lean = 0.5 + 0.25 * Math.sin(T * 0.11 + w[0]);
  const la = T * 0.07 + w[3];
  const [ax, ay, az] = [Math.sin(lean) * Math.cos(la) * s.dir, -Math.cos(lean) * s.dir, Math.sin(lean) * Math.sin(la) * s.dir];
  const spin = SHOAL.spin[0] + (SHOAL.spin[1] - SHOAL.spin[0]) * (0.5 + 0.5 * Math.sin(T * 0.13 + w[1]));
  const wave = 2.2 / R; // 波の細かさ（群れの端から端までで1回ほど）
  const threats = s.avoid.map((a) => threat(s, a));
  const rs = SHOAL.touch * L;
  const cool = Math.exp(-dt / SHOAL.calm);
  const pass = SHOAL.pass ** (dt * 24);
  const swift = s.escape - cruise;
  const wallX = box.hx - Math.min(box.hx * 0.3, R);
  const wallZ = box.hz - Math.min(box.hz * 0.3, R);
  const wallY = s.hy - Math.min(s.hy * 0.25, L * 4);
  const rim = Math.min(box.hx, box.hz);
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const x = p[i3], y = p[i3 + 1], z = p[i3 + 2];
    const vx = v[i3], vy = v[i3 + 1], vz = v[i3 + 2];
    const me = id[i];
    let [m, px, py, pz, qx, qy, qz, alarm] = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let f = 0; f < 7; f++) {
      const c = slot[at[i] + FACES[f]] - 1;
      if (c < 0) continue;
      const k = c * 8;
      m += sum[k];
      px += sum[k + 1];
      py += sum[k + 2];
      pz += sum[k + 3];
      qx += sum[k + 4];
      qy += sum[k + 5];
      qz += sum[k + 6];
      if (sum[k + 7] > alarm) alarm = sum[k + 7];
    }
    // そろえる・今の向き
    const ka = SHOAL.ali / (m * cruise);
    const kv = SHOAL.keep / cruise;
    let tx = qx * ka + vx * kv;
    let ty = qy * ka + vy * kv;
    let tz = qz * ka + vz * kv;
    // 混み具合：混んでいれば近くの平均の位置から離れ、すいていれば寄る
    const kc = (SHOAL.press * clamp(m / full - 1, -0.6, 1.6)) / cs;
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
    // 群れ全体：中心のまわりを回る傾きと、広がりすぎを戻す力
    const rx = x - ox, ry = y - oy, rz = z - oz;
    const rr = Math.sqrt(rx * rx + ry * ry + rz * rz) + 1e-6;
    const out = stray(s, i);
    const home = out ? 1.5 + 0.5 * me : 0.8;
    const hold = (clamp(rr / R - home, out ? -0.5 : -0.1, 1.5) * SHOAL.hold) / rr;
    const cx = ay * rz - az * ry, cyy = az * rx - ax * rz, cz = ax * ry - ay * rx;
    const ks = (spin * (out && me < 0.25 ? -0.8 : 1)) / Math.sqrt(cx * cx + cyy * cyy + cz * cz + R * R * 0.06);
    tx += cx * ks - rx * hold + dx;
    ty += cyy * ks - ry * hold + dy;
    tz += cz * ks - rz * hold + dz;
    // ゆるい波（場所ごとに違う向きへ流れる）と気まぐれ
    tx += SHOAL.sway * Math.sin(ry * wave * 1.3 + T * 0.6 + me * 0.7);
    ty += SHOAL.sway * 0.6 * Math.sin(rz * wave + rx * wave * 0.5 - T * 0.5 + me);
    tz += SHOAL.sway * Math.cos(rx * wave * 1.1 - T * 0.45 + me * 0.7);
    // 捕食者：少し先までの通り道でいちばん近づく点から、横へよける
    let danger = 0;
    for (const P of threats) {
      let a = x - P.x, b = y - P.y, c = z - P.z;
      if (a * a + b * b + c * c > P.far2) continue;
      const q = clamp((a * P.vx + b * P.vy + c * P.vz) / P.vv, -0.15, SHOAL.ahead);
      a -= q * P.vx;
      b -= q * P.vy;
      c -= q * P.vz;
      const d = Math.sqrt(a * a + b * b + c * c) + 1e-6;
      if (d > P.R) continue;
      const k = 1 - d / P.R;
      if (k > danger) danger = k;
      const f = (SHOAL.flee * k) / d;
      tx += a * f;
      ty += b * f;
      tz += c * f;
    }
    const fear = Math.max(danger, al[i] * cool, alarm * pass);
    na[i] = fear;
    // 海の端・底・水面の近くでは内へ向ける
    const bx = x - box.cx, by = y - s.cy;
    if (box.round) {
      const h = Math.hypot(bx, z);
      const k = (Math.max(0, h - rim * 0.85) / (rim * 0.15)) * 2.5;
      tx -= (bx / (h || 1)) * k;
      tz -= (z / (h || 1)) * k;
    } else {
      if (Math.abs(bx) > wallX) tx -= ((bx - Math.sign(bx) * wallX) / (box.hx - wallX)) * 2.5;
      if (Math.abs(z) > wallZ) tz -= ((z - Math.sign(z) * wallZ) / (box.hz - wallZ)) * 2.5;
    }
    ty *= 0.8; // ふだんは横へ泳ぐほうが多い
    if (Math.abs(by) > wallY) ty -= ((by - Math.sign(by) * wallY) / (s.hy - wallY)) * 2.5;
    // 向きの和から向きだけを使い、速さは個体差・驚き・追いつくための上乗せで決める
    const speed = cruise * (0.86 + 0.3 * me + 0.35 * clamp(rr / R - home - 0.4, 0, 1)) + swift * Math.min(1, fear * 0.8 + danger * 0.4);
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
    p[i3 + 2] = clamp(p[i3 + 2] + nz * dt, -box.hz, box.hz);
    // 見た目：尾の振りは速さに合わせ（1回で体長の 0.75 倍進む）、曲がるほど体を曲げる
    const sp = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-6;
    const rate = s.freq ? sp / (0.75 * L * s.freq) : (sp / cruise) ** 0.8;
    beat[i] += clamp(rate - 1, 0, 5) * dt;
    const turn = (vx * nz - vz * nx) / Math.max(1e-9, Math.hypot(vx, vz) * Math.hypot(nx, nz));
    const want = clamp(((Math.asin(clamp(turn, -1, 1)) / dt) * L * 0.5) / sp, -0.4, 0.4);
    bend[i] += (want - bend[i]) * Math.min(1, dt * 12);
  }
}
