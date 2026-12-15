import { QUALITY } from '../core/quality.js';
import { rockGeometry } from './rockShape.js';

/**
 * 岩の簡略化。画面で QUALITY.rockPx ピクセルより小さく映る岩は、同じ式で分割を粗くした形（三角形 約1/9）に替える。
 * 岩を数百個置いた水槽（岩の壁など）で、描く三角形の数を減らす。近づけば細かい形に戻る（行き来しないよう2割の幅を持たせる）。
 *   ・粗い形は要るときに作る（1コマに使う時間に上限。作るまでは細かい形のまま）
 *   ・距離は岩ごとに測る（40m の水槽でも、手前の岩だけ細かくする）
 *   ・粗い形の間は、切り口のふたの補助の描画（clipCapPass.js）も省く（数ピクセルの穴は見えない）
 *   ・当たり判定（expedition/solidShape.js）は、いつも細かい形（solidGeometry）から作る
 */
const STATE = new WeakMap(); // 岩のメッシュ → { def, opts, full, coarse, size }
const LISTS = new WeakMap(); // 水槽の contents → { n, rev, list: [[置き物, 岩のメッシュ]], x, y, z, at, todo }
let rev = 0; // 岩が作られる・捨てられるたびに増える（一覧の作り直しの合図）
const BUDGET_MS = 6; // 粗い形を作るのに1コマで使う時間の上限（1個 約1.3ms・パソコン）
const HYST = 1.2;
const MOVE = 0.25; // カメラがこれ（m）より動くか、RECHECK コマたったら選び直す（物を動かしている間も追いつく）
const RECHECK = 30;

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
  const fresh = { n: contents.children.length, rev, list, x: 0, y: 0, z: 0, at: -Infinity, todo: true };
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

/**
 * 水槽1基の岩の細かさを選ぶ。k：1m を距離 1m で見たときのピクセル数（tankLod.js）、cam：カメラの位置（ワールド）、frame：コマの番号。
 * full：全部細かくする（サムネイルの撮影など）
 */
export function updateRockLod(contents, k, cam, frame, full = false) {
  if (frame !== frameId) {
    frameId = frame;
    spent = 0;
  }
  const px = QUALITY.rockPx;
  const c = rocksIn(contents);
  if (!full) {
    // カメラがほとんど動いていなければ、選び直さない（毎コマ全部の岩を測らない）
    const still = Math.hypot(cam.x - c.x, cam.y - c.y, cam.z - c.z) < MOVE && frame - c.at < RECHECK;
    if (still && !c.todo && c.px === px) return;
    c.x = cam.x;
    c.y = cam.y;
    c.z = cam.z;
    c.at = frame;
    c.px = px;
  } else c.at = -Infinity; // 全部細かくしたあとは、次のコマで選び直す
  c.todo = false;
  for (const [item, mesh] of c.list) {
    if (!item.visible || item.userData.ghost) continue;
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
      if (spent > BUDGET_MS) {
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
}
