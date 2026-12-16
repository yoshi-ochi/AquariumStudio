import { QUALITY } from '../core/quality.js';
import { rockGeometry } from './rockShape.js';
import { chunksOf, updateChunks, dropChunks } from './rockBatch.js';

/**
 * 岩の簡略化。画面で QUALITY.rockPx ピクセルより小さく映る岩は、同じ式で分割を粗くした形（三角形 約1/9）に替える。
 * 岩を数百個置いた水槽（岩の壁など）で、描く三角形の数を減らす。近づけば細かい形に戻る（行き来しないよう2割の幅を持たせる）。
 *   ・粗い形は要るときに作る（1コマに使う時間に上限。作るまでは細かい形のまま）
 *   ・距離は岩ごとに測る（40m の水槽でも、手前の岩だけ細かくする）
 *   ・粗い形の間は、切り口のふたの補助の描画（clipCapPass.js）も省く（数ピクセルの穴は見えない）
 *   ・当たり判定（expedition/solidShape.js）は、いつも細かい形（solidGeometry）から作る
 *   ・区画の岩が全部粗い形なら、まとめて描く（rockBatch.js）
 *   ・水槽内の編集中（setRockEdit）：編集している水槽だけ、岩を1個ずつ描く（動かすたびにまとめ直さない）。
 *     ほかの水槽は、編集中もまとめたまま描く
 */
const STATE = new WeakMap(); // 岩のメッシュ → { def, opts, full, coarse, size }
const LISTS = new WeakMap(); // 水槽の contents → { n, rev, list: [[置き物, 岩のメッシュ]], chunks, x, y, z, at, todo, epoch }
let rev = 0; // 岩が作られる・捨てられるたびに増える（一覧の作り直しの合図）
const BUDGET_MS = 6; // 粗い形を作るのに1コマで使う時間の上限（1個 約1.3ms・パソコン）
const BUDGET_MAX = 80; // コマが遅い間（細かい形のままの岩が多くて重い）は、コマの時間の 35% まで使って早く終わらせる
const HYST = 1.2;
const MOVE = 0.25; // カメラがこれ（m）より動くか、RECHECK コマたったら選び直す（物を動かしている間も追いつく）
const RECHECK = 30;
let editing = null; // 水槽内の編集中の水槽（編集していなければ null）
let epoch = 0; // editing が変わったら増える（全部の水槽で選び直す）

/** 水槽内の編集中の水槽（していなければ null）。main.js が毎コマ呼ぶ */
export function setRockEdit(tank) {
  if (tank === editing) return;
  editing = tank;
  epoch++;
}

/** 岩のメッシュ（interiorBuilder.js の buildLiveRock）を簡略化の対象にする */
export function setupRockLod(mesh, def, opts) {
  const full = mesh.geometry;
  const s = { def, opts, full, coarse: null, size: 0 };
  STATE.set(mesh, s);
  rev++;
  // 片方が捨てられたら（tankBuilder.js の disposeObject は今付いている形だけ捨てる）、もう片方も捨てる
  full.addEventListener('dispose', () => drop(s, full));
}

/** 当たり判定・大きさの計算に使う形（粗い形に替えていても細かい形） */
export const solidGeometry = (mesh) => STATE.get(mesh)?.full ?? mesh.geometry;

/** 粗い形に替えているか（clipCapPass.js） */
export const isCoarse = (mesh) => {
  const s = STATE.get(mesh);
  return !!s && mesh.geometry === s.coarse;
};

/** contents の中の岩（置き物の中の入れ子）の一覧。置き物の数が変わる・岩が作られる・捨てられたら作り直す */
function rocksIn(contents) {
  const c = LISTS.get(contents);
  if (c && c.n === contents.children.length && c.rev === rev) return c;
  const list = [];
  for (const item of contents.children) item.traverse((o) => STATE.has(o) && list.push([item, o]));
  // ほかの水槽で岩が増減した・岩でない物を出し入れしただけなら、この水槽の一覧（とまとめた岩）はそのまま使う
  if (c && c.list.length === list.length && c.list.every((e, i) => e[1] === list[i][1])) {
    c.rev = rev;
    c.n = contents.children.length;
    return c;
  }
  dropChunks(c?.chunks);
  const fresh = { n: contents.children.length, rev, list, chunks: chunksOf(list, contents.parent?.userData.interior), x: 0, y: 0, z: 0, at: -Infinity, todo: true, epoch: -1 };
  LISTS.set(contents, fresh);
  return fresh;
}

function makeCoarse(s) {
  const g = rockGeometry(s.def, { ...s.opts, coarse: true, lift: s.full.userData.lift });
  g.addEventListener('dispose', () => drop(s, g));
  s.coarse = g;
}

/** 岩の形の片方（from）が捨てられたら、もう片方も捨てる（1回だけ） */
function drop(s, from) {
  if (s.gone) return;
  s.gone = true;
  rev++;
  for (const g of [s.full, s.coarse]) if (g && g !== from) g.dispose();
}

let spent = 0;
let frameId = -1;
let frameAt = 0; // 前のコマを始めた時刻
let budget = BUDGET_MS;

/**
 * 水槽1基の岩の細かさを選ぶ。k：1m を距離 1m で見たときのピクセル数（tankLod.js）、cam：カメラの位置（ワールド）、frame：コマの番号。
 * full：全部細かくする（サムネイルの撮影など）
 */
export function updateRockLod(contents, k, cam, frame, full = false) {
  if (frame !== frameId) {
    frameId = frame;
    spent = 0;
    const now = performance.now();
    const ms = now - frameAt; // 前のコマにかかった時間（止まっていた間は数えない）
    frameAt = now;
    budget = ms < 1500 ? Math.min(BUDGET_MAX, Math.max(BUDGET_MS, ms * 0.35)) : BUDGET_MS;
  }
  const px = QUALITY.rockPx;
  const c = rocksIn(contents);
  const mine = !!editing && contents.parent === editing; // 編集中の水槽：1個ずつ描く
  if (!full) {
    // カメラがほとんど動いていなければ、選び直さない（毎コマ全部の岩を測らない）
    const still = Math.hypot(cam.x - c.x, cam.y - c.y, cam.z - c.z) < MOVE && frame - c.at < RECHECK;
    if (still && !c.todo && c.px === px && c.epoch === epoch) return;
    c.x = cam.x;
    c.y = cam.y;
    c.z = cam.z;
    c.at = frame;
    c.px = px;
    c.epoch = epoch;
  } else c.at = -Infinity; // 全部細かくしたあとは、次のコマで選び直す
  c.todo = false;
  for (const [item, mesh] of c.list) {
    if (item.userData.ghost) continue; // 遠くて隠した置き物（tankLod.js）の岩も粗くする（区画をまとめられるように）
    const s = STATE.get(mesh);
    if (!s.size) {
      const b = s.full.boundingSphere ?? (s.full.computeBoundingSphere(), s.full.boundingSphere);
      s.size = b.radius * 2;
    }
    let want = false;
    if (!full) {
      const e = mesh.matrixWorld.elements;
      const scale = Math.hypot(e[0], e[1], e[2]);
      const d = Math.max(0.3, Math.hypot(e[12] - cam.x, e[13] - cam.y, e[14] - cam.z));
      const p = (s.size * scale * k) / d; // 画面での大きさ（ピクセル）
      want = mesh.geometry === s.coarse ? p < px * HYST : p < px;
    }
    if (want && !s.coarse) {
      if (spent > budget) {
        c.todo = true; // 残りは次のコマで作る
        continue;
      }
      const t = performance.now();
      makeCoarse(s);
      spent += performance.now() - t;
    }
    const g = want ? s.coarse : s.full;
    if (mesh.geometry !== g) mesh.geometry = g;
  }
  const todo = updateChunks(c.chunks, contents.parent, !mine && !full, {
    isCoarse,
    coarseOf: (m) => STATE.get(m).coarse,
    defOf: (m) => STATE.get(m).def,
    budget: () => spent <= budget,
    spend: (ms) => (spent += ms),
  });
  if (todo) c.todo = true;
}
