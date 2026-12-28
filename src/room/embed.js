/**
 * 壁への水槽埋め込み。
 * embed = { key, along, ratio, bottom }
 *   key    : 壁ランのキー（同じ直線・同じ向き）。置いた「壁」（tankData.js の partWall）は `wall:<uid>:f`（表）・`:b`（裏）
 *   along  : ラン方向の座標（axis='x' なら x、'z' なら z）。置いた「壁」では、壁の中心からの位置（壁を動かすと水槽もついてくる）
 *   ratio  : 奥行きのうち壁の向こうに入る割合 0.5（半分）〜 1（前面が壁と面一）
 *   bottom : 水槽底面の高さ(m)
 */
export const EMBED_RATIO_MIN = 0.5;
export const EMBED_RATIO_MAX = 1;

/** 置いた「壁」のランは、中心 base と向き dir（±1）を持ち、along を壁の中心から測る */
const toWorld = (run, along) => (run.base === undefined ? along : run.base + run.dir * along);
export const runPoint = (run, along) => (run.axis === 'x' ? [toWorld(run, along), run.line] : [run.line, toWorld(run, along)]);
export function alongOf(run, x, z) {
  const a = run.axis === 'x' ? x : z;
  return run.base === undefined ? a : (a - run.base) * run.dir;
}

const PART = 'wall:';
/** 置いた「壁」への埋め込みか */
export const inPartWall = (embed) => !!embed?.key?.startsWith(PART);
/** 部屋の壁の中に入っていて、通り道をふさがない物か（置いた「壁」の水槽は、裏へ出た分が部屋の中にある） */
export const hiddenInWall = (o) => !!o.userData.embed && !inPartWall(o.userData.embed);

/** 置いた「壁」o（定義 def）の、表と裏の面のラン */
export function partWallRuns(o, def) {
  const { w, d } = def.size;
  const [s, c] = [Math.round(Math.sin(o.rotation.y)), Math.round(Math.cos(o.rotation.y))]; // 向きは90度ごと
  const axis = c ? 'x' : 'z';
  const line = axis === 'x' ? o.position.z : o.position.x;
  const base = axis === 'x' ? o.position.x : o.position.z;
  const face = (side, n) => ({ kind: 'part', key: `${PART}${o.userData.uid}:${side}`, axis, line: line + (n * (s + c) * d) / 2, from: -w / 2, to: w / 2, base, dir: c || -s, normal: [n * s, n * c] });
  return [face('f', 1), face('b', -1)];
}

/** 水槽を埋め込める壁のもと：部屋の壁と、その階に置いた「壁」 */
export function hallRuns(plan, manager) {
  const out = [...plan.runs()];
  for (const o of manager.objects.values()) {
    if (o.userData.floor !== plan.floor) continue;
    const def = manager.defOf(o);
    if (def.partWall) out.push(...partWallRuns(o, def));
  }
  return out;
}
/** 壁の内向き法線が水槽の前面(+Z)になる回転 */
export const runTheta = (run) => Math.atan2(run.normal[0], run.normal[1]);

/** 水槽を埋め込めない壁：手すり・未解放エリアとの境の工事パネル・裏にバックヤードの無い壁（noEmbed） */
const blocked = (run) => run.kind === 'rail' || run.kind === 'shutter' || !!run.noEmbed;

const flipKey = (key) => {
  const [axis, line, n, kind] = key.split(':');
  return [axis, line, -n, kind].join(':');
};

/**
 * 水槽を埋め込める壁の面。展示室どうしの境の壁（room）は1つのランで両面を持つので、
 * 裏から埋め込むときの面（キーの向きと法線が逆のラン）を足す
 */
export function embedRuns(runs) {
  const out = [];
  for (const run of runs) {
    if (blocked(run)) continue;
    out.push(run);
    if (run.kind === 'room') out.push({ ...run, key: flipKey(run.key), normal: run.normal.map((n) => -n) });
  }
  return out;
}

/** (x,z) にいちばん近いラン。half(run) は物の中心から壁側の面までの長さ（距離は面から測る） */
function nearest(runs, x, z, maxDist, bothSides, half) {
  let best = null;
  for (const run of runs) {
    const a = alongOf(run, x, z);
    if (a < run.from || a > run.to) continue;
    const perp = run.axis === 'x' ? z - run.line : x - run.line;
    // 部屋の内側（法線方向）にある場合だけ
    const inside = perp * (run.axis === 'x' ? run.normal[1] : run.normal[0]);
    if (!bothSides && inside < -0.05) continue;
    const dist = Math.abs(perp) - half(run);
    if (dist <= maxDist && (!best || dist < best.dist)) best = { run, along: a, dist };
  }
  return best;
}

/** 壁付けの物（飼育員用ドア）を付ける、(x,z) に最も近い仕切り壁。どちらの側からでもよい */
export const findPartition = (runs, x, z, maxDist) => nearest(runs.filter((r) => r.kind === 'partition'), x, z, maxDist, true, () => 0);

/**
 * 水槽（中心 x,z・占める範囲の半分 hx,hz）の面から maxDist 以内で、最も近い壁。
 * 仕切り壁なら奥はバックヤードに、外壁なら奥を囲う張り出し（アルコーブ）を作るので、
 * どちらでも水槽が建物の外にむき出しにならない。
 * near = 埋め込める壁（無ければ null）、shut = 無いときに近くにある、埋め込めない壁
 */
export function findEmbedWall(runs, x, z, { hx, hz }, maxDist) {
  const half = (run) => (run.axis === 'x' ? hz : hx);
  const near = nearest(embedRuns(runs), x, z, maxDist, false, half);
  return { near, shut: near ? null : (nearest(runs.filter(blocked), x, z, maxDist, false, half)?.run ?? null) };
}

export function findRunByKey(runs, key, along) {
  const faces = embedRuns(runs);
  const inRun = (r) => along >= r.from - 1e-6 && along <= r.to + 1e-6;
  const hit = [...faces, ...runs].find((r) => r.key === key && inRun(r)); // 前から埋め込んである物は、いまは埋め込めない壁でもそのまま残す
  if (hit) return hit;
  // 同じ線・同じ向きで、壁の種類だけ変わったもの（外壁の裏にバックヤードができて仕切り壁になった等）
  const line = key.split(':').slice(0, 3).join(':') + ':';
  return faces.find((r) => r.key.startsWith(line) && inRun(r)) ?? null;
}

/** 埋め込み状態に合わせて水槽の位置・向きを決める。ランに収まらなければ false */
export function placeEmbedded(tank, def, run, embed) {
  const { w, d } = def.size;
  if (run.to - run.from < w + 0.02) return false;
  embed.along = Math.min(Math.max(embed.along, run.from + w / 2 + 0.01), run.to - w / 2 - 0.01);
  const [px, pz] = runPoint(run, embed.along);
  const [nx, nz] = run.normal;
  // 前面 = 壁から内側へ d*(1-ratio)。中心は前面から d/2 奥。
  const off = d * (1 - embed.ratio) - d / 2;
  tank.position.set(px + nx * off, embed.bottom, pz + nz * off);
  tank.rotation.y = runTheta(run);
  return true;
}

/**
 * 壁に開ける穴（ラン座標系。at は階の座標での位置）。奥行が深く、裏のバックヤードなどの向こうの壁まで届くときは、その壁にも開ける
 * （開けないと、水槽の中に壁が見える）。side = 水槽の正面が、壁のランの法線と同じ側なら 1、裏なら -1
 */
export function holesFor(def, embed, run, runs) {
  const base = {
    along: embed.along,
    width: def.size.w + 0.004,
    bottom: embed.bottom - 0.002,
    top: embed.bottom + def.size.h + 0.004,
    lightTop: def.size.h + 0.12, // 水槽ライトの分の余裕
    round: def.shape === 'disc', // 円窓は丸い穴
  };
  const n = run.normal[0] + run.normal[1];
  const depth = def.size.d * embed.ratio; // 壁の向こう側へ出る奥行き（外壁の張り出しの深さ）
  const out = [];
  const [px, pz] = runPoint(run, embed.along);
  for (const r of runs) {
    const along = alongOf(r, px, pz);
    if (r.axis !== run.axis || r.kind === 'rail' || r.kind === 'shutter' || along < r.from || along > r.to) continue;
    let behind = (run.line - r.line) * n; // 埋め込んだ壁から奥への距離
    if (run.kind === 'part' && r.key.slice(0, -1) === run.key.slice(0, -1)) behind = 0; // 置いた「壁」の表と裏は1枚の板
    if (behind < -1e-6 || behind >= depth) continue;
    out.push({ ...base, along, at: run.axis === 'x' ? px : pz, key: r.key, side: Math.sign((r.normal[0] + r.normal[1]) * n), depth: depth - behind });
  }
  return out;
}
