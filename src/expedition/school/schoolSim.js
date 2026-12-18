import { FLOCK } from '../flockData.js';

/**
 * 大きな群れ（数千〜1万匹）の計算（試作）。THREE を使わない純粋な計算なので、Worker でもメインスレッドでも動く。
 * 規則は lifeFlock.js と同じ考え方（数値は flockData.js）：
 *   分離 … 体長の約0.5〜0.9倍（FLOCK.rep・repTight）より近い仲間から離れる
 *   整列 … 整列の半径（FLOCK.ali）の中の仲間の速度に合わせる。真後ろの仲間は見ない（FLOCK.blind）
 *   結合 … 近くの仲間の中心へ寄る
 * 群れ全体は水槽の中心を回る輪（ドーナツ形。ミリング）に沿って泳ぐ。輪の太さは匹数から決める（1匹あたり FLOCK.pack × d0³）。
 * 近傍は格子（セル＝整列の半径。空間ハッシュで匹数の2倍の表に入れる）を数え上げソートで作るので、計算量は匹数に比例する。1匹が見る仲間は SCAN 匹まで。
 * 位置・速度は Float32Array（x,y,z を並べる）。schoolPack.js で水槽の箱に対する Int16 に詰める（転送と GPU への送りを半分に）
 */
const NB = 11; // 近くの仲間の和の数（1匹あたり）。最後は近くの仲間の驚きの最大
/** 驚きが仲間へ伝わる割合（1回の伝わりで弱まる）・驚きが冷める時間（秒）。驚いた魚が動くと、見ていた仲間も驚く（驚きの波。Couzin らの群れの情報の伝わり方） */
const ALARM_PASS = 0.82;
const ALARM_COOL = 1.6;
/**
 * 襲われたときの動き。小魚の逃避は 0.1 秒ほどで体長の10倍/秒を超える（behaviorData.js の escape）ので、驚いた魚ほど目標の速さに早く達する
 *   quick：速さが追いつく速さの上乗せ（驚き1で 1+quick 倍）、swift：驚きで速くなる割合（逃げる速さに対する）
 *   ball・tight：囲まれているあいだ、渦の半径と太さをこの割合だけ縮める。半径を大きく縮めると真ん中の空きが閉じて玉になる（ベイトボール）、wary：囲まれているあいだの驚きの下限
 *   run：群れごと捕食者から離れる速さ（逃げる速さに対する割合）、back：もとの所へ戻る速さ（1/秒）、reach：囲まれたと見る距離（渦の外側から m）
 *   echo：仲間の驚きにつられただけの魚の速さの上限（全速に対する割合）
 */
const RAID = { quick: 5, swift: 0.55, ball: 0.45, tight: 0.05, wary: 0.22, run: 0.28, back: 0.06, reach: 9, echo: 0.6 };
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
 * o = { n, L（体長 m）, cruise（巡航 m/秒）, escape（逃げる速さ m/秒）, tight（密な群れ）, box: { cx, hx, hz, y0, y1, round }, seed, roam }
 * roam（広い海。保護区のフィールド）：輪を水槽いっぱいに広げず、群れが収まる縦長の渦（イワシのトルネード）にまとめ、渦ごと海の中をゆっくり巡る。
 *   間隔は密な群れでも体長の約1倍に広げ、ゆったり大きく見せる
 */
export function createSchool(o) {
  const { n, L, box } = o;
  const r = rng(o.seed ?? 1);
  const d0 = L * (o.tight && !o.roam ? FLOCK.repTight : FLOCK.rep);
  const cy = (box.y0 + box.y1) / 2;
  const hy = Math.max(1e-3, (box.y1 - box.y0) / 2);
  // 輪は水槽の形に合わせただ円（半径 ra・rb）。太さは群れの体積（匹数 × 1匹あたり）が収まる太さで、水深と輪の半径を超えない
  const margin = Math.max(L * 3, Math.min(box.hx, box.hz) * 0.12);
  const R0 = Math.hypot(box.hx, box.hz) * 0.4;
  const vol = n * FLOCK.pack * d0 ** 3 * (o.roam ? 14 : 4); // 群れの中はすき間も多い（詰めた体積の約4倍。広い海ではもっとゆったり。見た目で決めた）
  let tube = Math.min(Math.min(box.hx, box.hz) * 0.45, hy * 0.9, Math.max(L * 2, Math.sqrt(vol / (2 * Math.PI ** 2 * R0))));
  let ra = Math.max(box.hx * 0.25, box.hx - tube - margin);
  let rb = Math.max(box.hz * 0.25, box.hz - tube - margin);
  // 巡る渦：輪の断面を、横は半径の 0.5 倍・縦は 1.1 倍のだ円にして、体積から半径を決める（体積 = 2π²·R·0.5R·1.1R）。渦の中心は wander の幅で動く
  let wander = null;
  let yk = 1; // 断面の縦の伸び（横 ÷ 縦）
  if (o.roam) {
    const R = Math.min(Math.min(box.hx, box.hz) * 0.5, Math.max(L * 4, Math.cbrt(vol / (2 * Math.PI ** 2 * 0.55))));
    tube = R * 0.5;
    const tubeY = Math.min(R * 1.1, hy * 0.8);
    yk = tube / tubeY;
    ra = rb = R;
    const ax = Math.max(0, box.hx - R - tube - margin);
    const az = Math.max(0, box.hz - R - tube - margin);
    const ay = Math.max(0, hy - tubeY - Math.min(margin, hy * 0.4));
    const w = (o.cruise * 0.4) / Math.max(1, ax, az); // 渦の中心は巡航の4割までの速さで動く
    wander = { ax, ay, az, w, p1: r() * 6.28, p2: r() * 6.28, p3: r() * 6.28 };
  }
  const s = {
    n, L, box, d0, cy, hy, ra, rb, tube, margin, wander, yk,
    ox: box.cx, oy: cy, oz: 0, // 輪の中心（roam では動く）
    avoid: [], // 捕食者の一覧（setAvoid）
    avoidAge: 0, // 捕食者の位置が届いてからの時間（秒）
    press: 0, // 狩りをする魚に囲まれている度合い（0〜1）。渦が小さく締まる
    sx: 0, // 捕食者から離れて、渦の中心がずれた量
    sz: 0,
    cruise: o.cruise,
    escape: Math.max(o.cruise * 2.2, o.escape ?? o.cruise * 6),
    al: new Float32Array(n), // 驚き（0〜1）。捕食者に気づくと1、仲間の驚きでも上がり、ALARM_COOL 秒で冷める
    dir: r() < 0.5 ? 1 : -1,
    p: new Float32Array(n * 3),
    v: new Float32Array(n * 3),
    ph: new Float32Array(n), // 気まぐれの位相
    beat: new Float32Array(n), // 速く泳いだぶん、尾の振りが先へ進んだ時間（秒。schoolMesh.js の tBeat）
    bend: new Float32Array(n), // 旋回の体の曲がり（シェーダーの uBend）
    nb: new Float32Array(n * NB), // 近くの仲間の和（neighbors）
    tick: 0,
    lift: 0, // 追い上げ（0〜1）：捕食者が下にいる間に上がり、群れの渦を水面の近くへ持ち上げる（ナブラ）
    r,
    time: 0,
    ms: 0, // 直近の1回の計算時間
  };
  if (wander) moveCenter(s);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const rr = Math.sqrt(r()) * tube;
    const b = r() * Math.PI * 2;
    s.p[i * 3] = s.ox + Math.cos(a) * (ra + rr * Math.cos(b));
    s.p[i * 3 + 1] = s.oy + (rr * Math.sin(b) * 0.7) / yk;
    s.p[i * 3 + 2] = s.oz + Math.sin(a) * (rb + rr * Math.cos(b));
    s.v[i * 3] = -Math.sin(a) * s.dir * o.cruise;
    s.v[i * 3 + 2] = Math.cos(a) * s.dir * o.cruise;
    s.ph[i] = r() * 100;
  }
  // 格子（セル＝整列の半径）。水槽の大きさによらず、表は匹数の2倍（空間ハッシュ）
  const cs = Math.max(d0 * FLOCK.ali, 1e-3);
  let T = 64;
  while (T < n * 2) T *= 2;
  Object.assign(s, { cs, T, start: new Int32Array(T + 1), cur: new Int32Array(T + 1), cell: new Int32Array(n), order: new Int32Array(n), sp: new Float32Array(n * 3), sv: new Float32Array(n * 3), sa: new Float32Array(n) });
  return s;
}

/**
 * 捕食者の一覧を置き換える。1つは [x, y, z, vx, vy, vz, 気づく距離, 間近の距離, 追い上げるか（0 は通り過ぎるだけ）, 体長]。
 * 7番目から先は無くてもよい（泳いでいる人・ナブラの見えない魚は速さから決める）
 */
export function setAvoid(s, list) {
  s.avoid = (list ?? []).map((a) => [...a]); // 次が届くまで動かすので写しを持つ
  s.avoidAge = 0;
}

/** 次の知らせが届くまで、捕食者をその速さで進めておく（知らせは 10 回/秒。突進は1回ぶんで 0.9m 進む） */
function runThreats(s, dt) {
  s.avoidAge += dt;
  if (s.avoidAge > 0.25) return;
  for (const a of s.avoid) for (let k = 0; k < 3; k++) a[k] += (a[k + 3] ?? 0) * dt;
}

/** 狩りをする魚に囲まれたときの群れ全体の動き：渦を締め、捕食者から離れる向きへ渦ごと逃げる。いなくなるとゆっくり戻る */
function raid(s, dt) {
  const size = s.ra + s.tube;
  let [near, fx, fz] = [0, 0, 0];
  for (const a of s.avoid) {
    if (!(a[8] > 0)) continue;
    const dx = s.ox - a[0];
    const dz = s.oz - a[2];
    const d = Math.hypot(dx, dz, s.oy - a[1]);
    if (d > size + RAID.reach) continue;
    near++;
    const h = Math.hypot(dx, dz) || 1;
    fx += (dx / h) * (1 - d / (size + RAID.reach));
    fz += (dz / h) * (1 - d / (size + RAID.reach));
  }
  s.press = Math.max(0, Math.min(1, s.press + (near ? 0.45 : -0.12) * dt));
  const l = Math.max(1, Math.hypot(fx, fz));
  const v = s.escape * RAID.run;
  s.sx += ((fx / l) * v - s.sx * RAID.back) * dt;
  s.sz += ((fz / l) * v - s.sz * RAID.back) * dt;
}

/** 巡る渦の中心を、いまの時刻の位置へ（ゆっくりした8の字。フィールドの端までは行かない） */
function moveCenter(s) {
  const w = s.wander;
  const was = s.oy; // 持ち上げた後の、前の中心の高さ
  const t = s.time * w.w;
  // 逃げてずれたぶんを足す。フィールドの端では止まる
  const at = (c, a, k, shift) => Math.max(c - a, Math.min(c + a, c + a * k + shift));
  const x0 = s.box.cx + w.ax * Math.sin(t + w.p1);
  const z0 = w.az * Math.sin(t * 0.73 + w.p2);
  s.ox = at(s.box.cx, w.ax, Math.sin(t + w.p1), s.sx);
  s.oz = at(0, w.az, Math.sin(t * 0.73 + w.p2), s.sz);
  s.sx = s.ox - x0;
  s.sz = s.oz - z0;
  s.oy = s.cy + w.ay * Math.sin(t * 0.41 + w.p3);
  // 追い上げ：下から来る捕食者に押されて、渦ごと水面のすぐ下まで上がる（本物のナブラ。逃げ場が水面しかなくなる）。いなくなると 30 秒ほどで戻る
  const below = s.avoid.some((a) => a[8] !== 0 && a[1] < was + (s.tube / s.yk) * 0.5 && Math.hypot(a[0] - s.ox, a[2] - s.oz) < s.ra + s.tube + 6);
  s.lift = Math.max(0, Math.min(1, s.lift + (below ? 0.1 : -0.03) * (s.dt ?? 0)));
  if (s.lift > 0) {
    const k = s.lift * s.lift * (3 - 2 * s.lift);
    const top = s.box.y1 - (s.tube / s.yk) * 0.5 - s.L;
    s.oy += (Math.max(s.oy, top) - s.oy) * k;
  }
}

/**
 * 格子に入れる（数え上げソート）。start[c]〜start[c+1] がセル c の魚（order の添字）。
 * 位置と速度もセルの順に並べた写し（sp・sv）を作る：近くの仲間を調べるとき、メモリを続けて読めて速い（1万匹で約3倍）
 */
function buildGrid(s) {
  const { n, p, v, box, cs, T, start, cur, cell, order, sp, sv, sa, al } = s;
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
    sa[q] = al[order[q]];
  }
}

/** dt 秒進める（大きな dt は分けて進める） */
export function stepSchool(s, dt) {
  const t0 = performance.now();
  const steps = Math.max(1, Math.ceil(dt / (1 / 20)));
  for (let k = 0; k < steps; k++) step(s, dt / steps);
  s.ms = performance.now() - t0;
}

/** i の近くの仲間の和を nb[o..o+10] に入れる：分離(3)・速度の和(3)・向きの和(3)・数・驚きの最大 */
function neighbors(s, i, px, py, pz, vx, vy, vz, nb, o) {
  const { sp: p, sv: v, sa, box, cs, T, start, order, d0, cy } = s;
  let am = 0; // 見えている仲間の驚きの最大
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
          if (sa[q] > am) am = sa[q];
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
  nb[o + 10] = am;
}

/**
 * 捕食者の情報：位置・進む向き・速さ・気づく距離。気づく距離は、近づく速さが速いほど遠くなる（見る見る大きくなる影に反応する）。
 * 速さが無ければ（止まっている・速度を渡さない）通り過ぎる相手として近くでだけ反応する
 */
function predator(s, a) {
  const vx = a[3] ?? 0;
  const vy = a[4] ?? 0;
  const vz = a[5] ?? 0;
  const sp = Math.hypot(vx, vy, vz);
  const R = a[6] ?? Math.max(1.2, s.L * 6) + sp * 1.1; // 約1秒先にぶつかる所までを見張る（狩りをする魚は、すぐ近くまで来てから割れる）
  return { x: a[0], y: a[1], z: a[2], fx: sp > 1e-3 ? vx / sp : 0, fy: sp > 1e-3 ? vy / sp : 0, fz: sp > 1e-3 ? vz / sp : 0, sp, R, near: a[7] ?? Math.max(0.6, s.L * 4) };
}

/**
 * 1匹の逃げる向き [x, y, z, 強さ0〜1]（反応しないなら null）。
 *   進路の前にいる魚は、進路から横へ割れる（ファウンテン効果：割れて捕食者の後ろで合流する）
 *   ごく近い魚は、捕食者から放射状に散る（フラッシュ拡散）
 *   後ろ・遠くの魚はほとんど反応しない
 */
function flee(P, px, py, pz, L) {
  const rx = px - P.x;
  const ry = py - P.y;
  const rz = pz - P.z;
  const d2 = rx * rx + ry * ry + rz * rz;
  if (d2 > P.far2) return null;
  const d = Math.sqrt(d2) || 1e-6;
  // 前にいるほど遠くから気づく（真後ろは気づく距離が4割）
  const ahead = (rx * P.fx + ry * P.fy + rz * P.fz) / d;
  const R = P.sp > 0.3 ? P.R * (0.7 + 0.3 * ahead) : P.near * 1.5;
  if (d > R) return null;
  const k = Math.min(1, (1 - d / R) * 1.6);
  if (d < P.near || P.sp < 0.3) return [rx / d, (ry / d) * 0.5, rz / d, k];
  // 進路からの横のずれ。進路のほぼ真上なら、体長のずれで決まる側へ
  const along = rx * P.fx + ry * P.fy + rz * P.fz;
  let lx = rx - P.fx * along;
  let ly = ry - P.fy * along;
  let lz = rz - P.fz * along;
  let ll = Math.hypot(lx, ly, lz);
  if (ll < L * 0.5) {
    const side = Math.sin(px * 12.9898 + pz * 78.233) > 0 ? 1 : -1;
    [lx, ly, lz, ll] = [-P.fz * side, 0, P.fx * side, 1];
  }
  const ex = lx / ll + (rx / d) * 0.35;
  const ey = (ly / ll) * 0.6 + (ry / d) * 0.2;
  const ez = lz / ll + (rz / d) * 0.35;
  const el = Math.hypot(ex, ey, ez) || 1;
  return [ex / el, ey / el, ez / el, k];
}

function step(s, dt) {
  buildGrid(s);
  const { n, p, v, box, cy, margin, cruise, dir, nb, beat, bend } = s;
  s.time += dt;
  s.dt = dt;
  s.tick++;
  if (s.avoid.length) runThreats(s, dt);
  if (s.wander) {
    raid(s, dt);
    moveCenter(s);
  }
  const { ox, oy, oz, yk } = s;
  const ra = s.ra * (1 - RAID.ball * s.press);
  const rb = s.rb * (1 - RAID.ball * s.press);
  const tube = s.tube * (1 - RAID.tight * s.press);
  const threats = s.avoid.map((a) => predator(s, a));
  for (const P of threats) P.far2 = Math.max(P.R, P.near * 1.5) ** 2;
  const tau = 0.6; // 目標の速度に近づく時間（秒）
  const vmin = cruise * 0.5;
  const vmax = cruise * 2.2;
  const cool = dt / ALARM_COOL;
  const al = s.al;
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
    const qx = px - ox;
    const qz = pz - oz;
    const rl = Math.sqrt(rx * rx + pz * pz) || 1e-6;
    const ql = Math.sqrt(qx * qx + qz * qz) || 1e-6;
    const ex = qx / ra;
    const ez = qz / rb;
    const el = Math.sqrt(ex * ex + ez * ez) || 1e-6;
    const gl = Math.sqrt(ez * ra * ez * ra + ex * rb * ex * rb) || 1e-6;
    let tx = ((-ez * ra) / gl) * dir * cruise;
    let ty = 0;
    let tz = ((ex * rb) / gl) * dir * cruise;
    const er = ql * (1 - 1 / el); // 輪の芯からの外向きのずれ（m）
    const eo = (py - oy) * yk;
    const off = Math.hypot(er, eo);
    if (off > tube * 0.6) {
      const k = ((off - tube * 0.6) / tube) * cruise * 1.5;
      tx -= (qx / ql) * (er / off) * k;
      tz -= (qz / ql) * (er / off) * k;
      ty -= (eo / off) * k * yk;
    }
    const ey = py - cy;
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
    // 捕食者（泳いでいる人）：気づいた魚は逃げ、驚きは見ている仲間へ伝わる。驚いている間は速く泳げる
    let a = Math.max(0, al[i] - cool, nb[o + 10] * ALARM_PASS, s.press * RAID.wary);
    // 何尾もいるときは、いちばん近い（危ない）相手から逃げる
    let e = null;
    for (const P of threats) {
      const f = flee(P, px, py, pz, s.L);
      if (f && !(e?.[3] >= f[3])) e = f;
    }
    if (e) {
      a = Math.max(a, e[3]);
      const k = s.escape * e[3] * 1.4;
      tx = tx * (1 - e[3]) + e[0] * k;
      ty = ty * (1 - e[3]) + e[1] * k;
      tz = tz * (1 - e[3]) + e[2] * k;
    }
    if (s.lift > 0) a = Math.max(a, s.lift * 0.4); // 追い上げられている群れは驚いたまま（速く泳げる）
    al[i] = a;
    // 追い上げ中は、持ち上がった渦の高さへ急いで泳ぎ上がる（下の捕食者から逃げる向き）
    if (s.lift > 0) ty += Math.max(-1, Math.min(1, (oy - py) * 0.5)) * s.lift * s.escape;
    // 驚いた仲間につられて、群れ全体が少し速く・まとまって泳ぐ（逃げる向きは仲間の向きの整列で伝わる）
    if (a > 0.05 && an) {
      const k = 1 + a * (s.escape / cruise - 1) * RAID.swift;
      tx *= k;
      ty *= k;
      tz *= k;
    }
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
    const ka = 1 - Math.exp((-dt * (1 + RAID.quick * a)) / tau);
    let nx = vx + (tx - vx) * ka;
    let ny = vy + (ty - vy) * ka;
    let nz = vz + (tz - vz) * ka;
    ny *= 1 - 0.03 * (1 - s.lift); // 上下には大きく傾かない（追い上げられている間は別）
    const ns = Math.hypot(nx, ny, nz) || 1e-6;
    const top = vmax + (s.escape - vmax) * Math.max(a * RAID.echo, e ? e[3] : 0); // 全速で逃げるのは、自分がねらわれた魚だけ
    const cl = ns < vmin ? vmin / ns : ns > top ? top / ns : 1;
    v[i3] = nx * cl;
    v[i3 + 1] = ny * cl;
    v[i3 + 2] = nz * cl;
    // 見た目：速いほど尾を速く振り、向きを変えるほど体を曲げる（曲がりの考え方は lifeTurn.js と同じ）
    const sp = ns * cl;
    if (sp > cruise) beat[i] += Math.min(4, (sp / cruise) ** 0.8 - 1) * dt;
    const turn = (vx * nz - vz * nx) / Math.max(1e-9, Math.hypot(vx, vz) * Math.hypot(nx, nz)); // 向きの変化の sin（右回りが正）
    const want = Math.max(-0.4, Math.min(0.4, ((Math.asin(Math.max(-1, Math.min(1, turn))) / dt) * s.L * 0.5) / sp));
    bend[i] += (want - bend[i]) * Math.min(1, dt * 12);
  }
  // 位置を進める（水槽の箱の外へは出さない）
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    p[i3] = Math.min(box.cx + box.hx, Math.max(box.cx - box.hx, p[i3] + v[i3] * dt));
    p[i3 + 1] = Math.min(cy + s.hy, Math.max(cy - s.hy, p[i3 + 1] + v[i3 + 1] * dt));
    p[i3 + 2] = Math.min(box.hz, Math.max(-box.hz, p[i3 + 2] + v[i3 + 2] * dt));
  }
}
