// 哺乳類とペンギンの、行動の選び方の測定。開発サーバー（dev-offline）のプレビューで実行する。描画はしない。
//   const { decideBench, NARROW } = await import('/tools/motion-bench/decide.js');
//   await decideBench(NARROW, { sec: 1200 })                        ホッキョクグマ
//   await decideBench(SCENES.seal, { only: 'gomafuazarashi' })        ほかの種（周回する種の st は、行動か気分の名前）
// 1匹ごとの値：
//   st     状態ごとの時間の割合（%）   walk  歩いた・泳いだ距離（体長/分）   turn  向きを変えた合計（回転/分）
//   stamp  その場で足踏みしながら回っていた時間の割合（%。前後2秒で体長の0.2倍も進まずに、向きだけ変わる）   longest  それが続いた最長（秒）
//   swaps  陸を移った回数   dry  陸にいた時間の割合（%）   why  移動を決めた理由の回数
//   deep   泳いだ高さの割合（%。下・中・上の3等分）   cover  泳いだ場所の広さ（水槽を上から 12×12 に分けたうち、通ったマスの割合 %）
//   edge   足場のない所に立っていたコマの割合（%）   jump  1コマの移動の最大（体長の倍数）   dy  1コマの上下の最大（体長の倍数）
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const r2 = (v) => +v.toFixed(2);

/** 狭い陸が2つ、水をはさんで向かい合う水槽（氷のかたまりで、歩ける所はさらに狭い） */
export const NARROW = {
  defId: 'cx_box_500_250_300',
  waterLevel: 0.65,
  creatures: { hokkyokuguma: 2 },
  contents: [
    { defId: 'land_ice200', seed: 1168486281, x: 1.48, y: 0.195, z: -0.48, rotY: 0 },
    { defId: 'floe200', seed: 2083330092, x: -1.48, y: 1.404, z: -0.441, rotY: 0 },
    { defId: 'icechunk100', seed: 1375182170, x: -1.767, y: 1.725, z: -0.744, rotY: 0 },
    { defId: 'icechunk100', seed: 1836085862, x: 1.98, y: 1.743, z: -1.08, rotY: 0 },
    { defId: 'icechunk100', seed: 1970587949, x: 1.98, y: 1.744, z: -0.366, rotY: 0 },
    { defId: 'icechunk100', seed: 1282367626, x: 1.84, y: 1.742, z: -0.706, rotY: 0 },
  ],
};

const two = (id, n) => ({ creatures: { [id]: n } });
/** 種ごとの測定に使う水槽 */
export const SCENES = {
  seal: { ...NARROW, ...two('gomafuazarashi', 3) },
  sealPool: { defId: 'mammal', ...two('gomafuazarashi', 4), contents: [] },
  walrus: { ...NARROW, ...two('seiuchi', 2) },
  otter: { defId: 'mammal', ...two('rakko', 5), contents: [] },
  penguin: { defId: 'mammal', ...two('humboldt', 8), contents: [] },
  penguinIce: { ...NARROW, ...two('humboldt', 8) },
  dolphin: { defId: 'cx_box_2000_600_1200', ...two('bandou', 4), contents: [] },
  manatee: { defId: 'cx_box_1000_400_800', ...two('manatee', 2), contents: [] },
  sealion: { defId: 'cx_box_1000_400_800', ...two('todo', 3), contents: [] },
  orca: { defId: 'cx_box_3000_800_2000', ...two('shachi', 2), contents: [] },
  turtle: { defId: 'cx_box_1000_400_800', ...two('aoumigame', 2), contents: [] },
  croc: { ...NARROW, ...two('saltwatercroc', 1), contents: NARROW.contents.slice(0, 1) },
};

/** 両生類・爬虫類の水槽（幅 w cm）。level 水位・land 陸・rock 岩（隠れる所）を置くか */
export const herpScene = (id, n, { level = 0.5, land = true, rock = true, w = 150 } = {}) => ({
  defId: `cx_box_${w}_60_60`,
  waterLevel: level,
  ...two(id, n),
  contents: [
    ...(land ? [{ defId: 'land_rock60', seed: 7, x: w / 200 - 0.32, y: 0.06, z: 0, rotY: 0 }] : []),
    ...(rock ? [{ defId: 'rock30', seed: 11, x: -w / 200 + 0.25, y: 0.06, z: -0.1, rotY: 0.4 }] : []),
  ],
});

/** 1匹の動きを、間をあけて書き出す（止まったまま動かないときの調べ用） */
export async function traceOne(item, id, sec, every, f, i = 0) {
  const { tank } = await decideBench(item, { sec: 0.1, only: id, keep: true });
  const { updateLife } = await import('/src/expedition/tankLife.js');
  const m = tank.children.find((c) => c.name === 'life').children.map((c) => c.userData.motion).filter((q) => q.c.id === id)[i];
  tank.userData.lodPpm = Infinity;
  const out = [];
  for (let k = 0, T = 5000; k < sec * 60; k++) {
    updateLife(tank, (T += 1 / 60));
    if (k % Math.round(every * 60) === 0) out.push(f(m, k / 60));
  }
  window.__app.manager.remove(tank);
  return out;
}

export async function decideBench(item, { sec = 600, fps = 60, only = 'hokkyokuguma', keep = false, trace = 0 } = {}) {
  const { updateLife } = await import('/src/expedition/tankLife.js');
  const { registerCustomIds } = await import('/src/tanks/customTanks.js');
  const { groundY } = await import('/src/expedition/lifeShore.js');
  registerCustomIds([item.defId]);
  const M = window.__app.manager;
  const tank = M.add(item.defId, { x: 0, z: 0, ...item, floor: 0, embed: null });
  const life = tank.children.find((c) => c.name === 'life');
  const ctx = life.userData.ctx;
  const ms = life.children.map((f) => f.userData.motion).filter((m) => m.c.id === only);
  const S = ms.map(() => ({ st: {}, d: 0, w: 0, stamp: 0, run: 0, longest: 0, swaps: 0, dry: 0, edge: 0, jump: 0, dy: 0, nan: 0, why: {}, deep: [0, 0, 0], cells: new Set(), at: {}, buf: [], path: [], side: null }));
  tank.userData.lodPpm = Infinity;
  let T = 1000;
  updateLife(tank, T);
  updateLife(tank, (T += 1 / fps));
  const n = sec * fps;
  for (let k = 0; k < n; k++) {
    for (const m of ms) m._b = [m.rx, m.ry, m.rz, m.ryaw];
    updateLife(tank, (T += 1 / fps));
    for (const [i, m] of ms.entries()) {
      const s = S[i];
      const [x, y, z, a] = m._b;
      if (!Number.isFinite(m.rx + m.ry + m.rz + m.ryaw)) s.nan++;
      const d = Math.hypot(m.rx - x, m.rz - z) / m.L;
      const w = Math.abs(wrap(m.ryaw - a));
      const st = m.st ?? m.ev?.type ?? m.will?.mood ?? 'cruise';
      s.st[st] = (s.st[st] ?? 0) + 1;
      s.d += d;
      s.w += w;
      s.jump = Math.max(s.jump, d);
      s.dy = Math.max(s.dy, Math.abs(m.ry - y) / m.L);
      const g = groundY(ctx, m.rx, m.rz);
      const dry = g > ctx.box.surf - m.L * 0.05;
      if (dry) s.dry++;
      else {
        const { box } = ctx;
        s.deep[Math.min(2, Math.max(0, Math.floor(((m.ry - box.y0) / (box.y1 - box.y0)) * 3)))]++;
        s.cells.add(Math.floor(((m.rx - box.cx) / box.hx + 1) * 6) * 100 + Math.floor((m.rz / box.hz + 1) * 6));
      }
      if (!dry && m.ry > ctx.box.surf + m.L * 0.03) s.edge++;
      // 陸を移ったか：足もとの陸の番号
      if (dry) {
        const id = (ctx.anchors.land ?? []).findIndex((l) => Math.abs(m.rx - l.x) < l.w / 2 && Math.abs(m.rz - l.z) < l.d / 2);
        if (id >= 0 && s.side !== null && id !== s.side) s.swaps++;
        if (id >= 0) s.side = id;
      }
      if (m.why && m.why !== s.last) s.why[m.why] = (s.why[m.why] ?? 0) + 1;
      s.last = m.why;
      if (k % 6 === 0) {
        s.buf.push([m.rx, m.rz, s.w]);
        if (s.buf.length > 40) s.buf.shift();
        const [bx, bz, bw] = s.buf[0];
        const on = s.buf.length === 40 && Math.hypot(m.rx - bx, m.rz - bz) < m.L * 0.2 && s.w - bw > 0.35;
        s.run = on ? s.run + 0.1 : 0;
        if (on) (s.stamp += 6), (s.at[st] = (s.at[st] ?? 0) + 0.1);
        s.longest = Math.max(s.longest, s.run);
      }
      if (trace && k % (trace * fps) === 0) s.path.push(`${Math.round(k / fps)}:${st}${m.why ? `(${m.why})` : ''} ${r2(m.rx)},${r2(m.ry)},${r2(m.rz)} ${Math.round((m.ryaw * 180) / Math.PI)}`);
    }
  }
  const out = S.map((s, i) => ({
    L: r2(ms[i].L),
    st: Object.fromEntries(Object.entries(s.st).map(([k, v]) => [k, r2((v / n) * 100)])),
    walk: r2(s.d / (sec / 60)), turn: r2(s.w / (Math.PI * 2) / (sec / 60)),
    stamp: r2((s.stamp / n) * 100), longest: r2(s.longest), swaps: s.swaps, dry: r2((s.dry / n) * 100), deep: s.deep.map((v) => Math.round((v / Math.max(1, n - s.dry)) * 100)), cover: Math.round(s.cells.size / 1.44),
    edge: r2((s.edge / n) * 100), jump: r2(s.jump), dy: r2(s.dy), nan: s.nan, stampAt: Object.fromEntries(Object.entries(s.at).map(([k, v]) => [k, r2(v)])), why: s.why, ...(trace && { path: s.path }),
  }));
  if (!keep) M.remove(tank);
  return keep ? { out, tank } : out;
}
