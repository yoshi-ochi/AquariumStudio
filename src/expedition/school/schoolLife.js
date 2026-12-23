import { behaviorOf } from '../behaviorData.js';
import { FORMS } from '../creatureForms.js';
import { lodMinSize } from '../../tanks/tankLod.js';
import { SCHOOL } from './schoolOption.js';
import { buildSchoolMesh } from './schoolMesh.js';
import { swimOf } from '../swimStyles.js';
import { createSchool, stepSchool, setAvoid } from './schoolSim.js';
import { packSchool, packScale, summarize, STRIDE } from './schoolPack.js';

/**
 * 水槽の群れをインスタンス描画で出す（試作。schoolOption.js で入にしたときだけ）。tankLife.js の syncLife・updateLife から呼ぶ。
 * 群れは水槽の直下の 'lifeSchool' グループ（水槽のローカル座標）。'life' グループとは別なので、1匹ずつの泳ぎ・選択・LOD には混ざらない。
 * 計算は Worker（mode 'inst'）かメインスレッド（mode 'main'）で hz 回/秒。表示は届いた2回分の間を補間する。
 * 水槽が編集中に隠されている（muted）・遠くて小さい・画面の外のときは、計算を止める
 */
const NAME = 'lifeSchool';
const live = new Map(); // id → 群れ
let worker = null;
let nextId = 1;
const stats = { simMs: 0, frames: 0 };

function onFrame({ data: m }) {
  const e = live.get(m.id);
  if (!e) return;
  // 画面の外・隠した水槽は updateSchools が呼ばれないので、ここで止める。水槽ごと片付けられた群れは Worker からも消す
  const idle = performance.now() - e.seen;
  if (idle > 300) {
    if (idle > 10000 && !e.tank.parent) return void drop(e);
    else if (!e.paused) {
      e.paused = true;
      worker.postMessage({ type: 'pause', id: e.id, on: true });
    }
  }
  e.mesh.push(new Int16Array(m.buf));
  if (m.sum) e.sum = m.sum;
  e.recv = performance.now();
  stats.simMs = m.ms;
  stats.frames++;
  worker.postMessage({ type: 'recycle', id: m.id, buf: m.buf }, [m.buf]);
}

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./schoolWorker.js', import.meta.url), { type: 'module' });
    worker.onmessage = onFrame;
  }
  return worker;
}

/** この種・数はインスタンス描画にするか（群れで周回する魚だけ） */
export function schoolable(c, n) {
  const beh = behaviorOf(c);
  return !!(beh.school && beh.mode === 'cruise' && FORMS[c.form] && (SCHOOL.forceN || n) >= SCHOOL.min);
}

/**
 * 群れ1つを水槽に出す。box は泳げる範囲（tankLife.js の swimBox）、scale は水槽で見せる大きさの倍率。
 * roam：広い海（保護区のフィールド）。群れは決まった輪を持たず、まとまって巡る（schoolShoal.js）
 */
export function addSchool(tank, c, n0, box, scale, roam = false) {
  const n = Math.min(SCHOOL.max, SCHOOL.forceN || n0);
  const L = c.len * scale;
  // 小さな魚ほど、体長の割に速く泳ぐ（広い海では、水槽のような遅い巡航だと漂って見える）
  const cruise = Math.max(0.002, behaviorOf(c).cruise * L, roam ? 1.2 * Math.sqrt(L) : 0);
  const sbox = { cx: box.cx, cz: box.cz ?? 0, hx: box.hx, hz: box.hz, y0: box.y0, y1: box.y1, round: box.round };
  const mesh = buildSchoolMesh(c, n, L, cruise, packScale(sbox, cruise));
  const clip = tank.userData.clip;
  if (clip) for (const k of ['uCauOn', 'uCauTex', 'uCauOrigin', 'uCauSize', 'uCauTop', 'uCauVanish']) mesh.uni[k] = clip[k];
  mesh.group.name = NAME;
  mesh.group.visible = false; // 最初の結果が届くまで
  tank.add(mesh.group);
  const o = { n, L, cruise, escape: (behaviorOf(c).escape ?? 8) * L, tight: !!behaviorOf(c).tight, box: sbox, seed: (tank.userData.uid ?? 1) * 977 + n, roam, freq: swimOf(c).a[0] };
  const e = { id: nextId++, tank, c, mesh, n, L, prey: null, recv: 0, seen: performance.now(), paused: false, sim: null, acc: 0, buf: null, last: null };
  // 計算は Worker（比べ用の mode 'main' のときだけメインスレッド）。保護区のフィールドは mode が切でもここへ来る
  if (SCHOOL.mode !== 'main') getWorker().postMessage({ type: 'init', id: e.id, o, hz: SCHOOL.hz });
  else {
    e.sim = createSchool(o);
    e.buf = new Int16Array(n * STRIDE);
    mesh.push(packSchool(e.sim, e.buf));
  }
  live.set(e.id, e);
  return e;
}

function drop(e) {
  live.delete(e.id);
  if (worker && !e.sim) worker.postMessage({ type: 'drop', id: e.id });
  e.mesh.group.removeFromParent();
  e.mesh.group.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
}

/** 水槽の群れを全部片付ける（syncLife で作り直す前） */
export function dropSchools(tank) {
  for (const e of [...live.values()]) if (e.tank === tank) drop(e);
}

/**
 * tank の群れが逃げる捕食者の一覧（水槽のローカル座標。中身は schoolSim.js の setAvoid）。保護区のフィールドで泳いでいる人と、狩りをする魚。
 * 体長（7番目の値）のある捕食者は、その 2.5 分の1以下の大きさの群れだけが逃げる（lifeEvade.js の threatOf と同じ）
 */
export function setSchoolAvoid(tank, list) {
  for (const e of live.values()) {
    if (e.tank !== tank) continue;
    const p = list.filter((a) => !a[6] || a[6] >= e.L * 2.5);
    if (!p.length && !e.scared) continue;
    e.scared = p.length > 0;
    if (e.sim) setAvoid(e.sim, p);
    else worker?.postMessage({ type: 'avoid', id: e.id, p });
  }
}

/** 毎コマ：補間の割合・泳ぎの時間を進め、見えない群れは計算を止める */
export function updateSchools(tank, time) {
  const minL = lodMinSize(tank);
  for (const e of live.values()) {
    if (e.tank !== tank) continue;
    e.seen = performance.now();
    const show = !tank.userData.muted && !tank.userData.offscreen && e.L >= minL;
    const pause = !show;
    if (pause !== e.paused) {
      e.paused = pause;
      if (!e.sim) worker?.postMessage({ type: 'pause', id: e.id, on: pause });
    }
    if (e.sim && show) {
      // メインスレッドで計算（比べ用）：hz 回/秒になるように進める
      const dt = e.last === null ? 0 : Math.min(0.25, Math.max(0, time - e.last));
      e.acc += dt;
      const step = 1 / SCHOOL.hz;
      if (e.acc >= step) {
        e.acc = Math.min(e.acc - step, step);
        stepSchool(e.sim, step);
        e.mesh.push(packSchool(e.sim, e.buf));
        if (e.sim.tick % 6 === 0) e.sum = summarize(e.sim);
        e.recv = performance.now();
        stats.simMs = e.sim.ms;
        stats.frames++;
      }
    }
    e.last = time;
    e.mesh.group.visible = show && e.mesh.ready();
    e.mesh.uni.uTime.value = time;
    e.mesh.uni.uAlpha.value = Math.min(1, ((performance.now() - e.recv) * SCHOOL.hz) / 1000);
  }
}

/**
 * tank の群れのまとめ（水槽のローカル座標）：[{ x, y, z, top, alarm, r, L, n }]。top は群れの上側の高さ、alarm は驚きの平均、r は広がり。
 * 海鳥・ナブラ（保護区のフィールド）が使う。まだ届いていない群れは入れない
 */
export function schoolSummary(tank) {
  const out = [];
  for (const e of live.values()) {
    if (e.tank !== tank || !e.sum) continue;
    const [x, y, z, top, alarm, r] = e.sum;
    out.push({ x, y, z, top, alarm, r, L: e.L, n: e.n });
  }
  return out;
}

/** 狩りの相手になる群れ（lifeBout.js）。同じ群れにはいつも同じ物を返す。rx・ry・rz は中心、r は横の広がり、h は上下の広がりの半分。割れているときは parts に小群が入る */
export function preyOf(tank) {
  const out = [];
  for (const e of live.values()) {
    if (e.tank !== tank || !e.sum) continue;
    const [x, y, z, top, , r, parts] = e.sum;
    e.prey ??= { school: true, c: e.c, L: e.L, n: e.n };
    out.push(Object.assign(e.prey, { rx: x, ry: y, rz: z, r: Math.max(e.L * 2, r), h: Math.max(e.L, top - y), parts: parts?.map(([id, px, py, pz, pr, h]) => ({ id, x: px, y: py, z: pz, r: pr, h })) }));
  }
  return out;
}

/** 測るとき用：群れの数・匹数・直近の計算時間（ms/回） */
export function schoolStats() {
  let fish = 0;
  let tris = 0;
  for (const e of live.values()) {
    fish += e.n;
    tris += e.n * e.mesh.triangles;
  }
  return { mode: SCHOOL.mode, schools: live.size, fish, triangles: tris, simMs: +stats.simMs.toFixed(2), frames: stats.frames };
}

if (import.meta.env.DEV && typeof window === 'object') window.__school = { stats: schoolStats, drop: dropSchools };
