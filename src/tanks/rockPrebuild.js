import { getDef, hasDef } from './tankData.js';
import { rockGeometry } from './rockShape.js';

/**
 * 岩の形の先づくり。セーブの反映（main.js の applySnapshot）は1回のかたまりで、岩を千個以上置いた館では
 * 岩の形づくりだけで数秒〜十数秒かかり、その間は読み込み画面の動きも止まる。
 * 反映の前に、岩の形だけを少しずつ（1回 SLICE_MS まで）作ってためておき、反映のときはためた形を使う。
 * 合間に画面を描けるので、読み込み画面が止まらず、進み具合も出せる。形そのものは同じ（rockShape.js の同じ式）。
 */
const SLICE_MS = 12;
const READY = new Map(); // `${defId}|${seed}|${shape}` → { geo, n }（同じ岩が n 個。コピーした水槽は seed も同じ）
const keyOf = (defId, seed, shape) => `${defId}|${seed}|${shape ?? 0}`;

/**
 * 次の区切りまで譲る。setTimeout(0) は続けて呼ぶと 4ms 待たされ、裏に回ると大きく遅らされるので、MessageChannel を使う。
 * 区切りの合間にブラウザーが1コマ描ける（描画を待つことはしないので、画面が隠れていても同じ速さで進む）
 */
const channel = typeof MessageChannel === 'function' ? new MessageChannel() : null;
const yieldNow = () => new Promise((resolve) => {
  if (!channel) return setTimeout(resolve, 0);
  channel.port1.onmessage = () => resolve();
  channel.port2.postMessage(0);
});

/** セーブの中の岩（水槽の contents） */
function rocksOf(objects) {
  const list = [];
  for (const o of objects ?? []) {
    for (const c of o.contents ?? []) {
      if (!hasDef(c.defId) || !Number.isFinite(c.seed)) continue;
      const def = getDef(c.defId);
      if (def.shape === 'liveRock') list.push([def, c.seed, c.shape ?? 0]);
    }
  }
  return list;
}

/**
 * セーブの配置物（data.objects）の岩の形を先に作る。onProgress(済んだ数, 全部の数)。
 * 終わったら applySnapshot を呼び、そのあと clearPrebuiltRocks() で使わなかった分を捨てる
 */
export async function prebuildRocks(objects, onProgress) {
  clearPrebuiltRocks();
  const list = rocksOf(objects);
  let t = performance.now();
  for (let i = 0; i < list.length; i++) {
    const [def, seed, shape] = list[i];
    const key = keyOf(def.id, seed, shape);
    const hit = READY.get(key);
    if (hit) hit.n++;
    else READY.set(key, { geo: rockGeometry(def, { seed, shape }), n: 1 });
    if (performance.now() - t >= SLICE_MS) {
      onProgress?.(i + 1, list.length);
      await yieldNow();
      t = performance.now();
    }
  }
  onProgress?.(list.length, list.length);
}

/** 先に作ってあれば、その形を1つ取り出す（interiorBuilder.js の buildLiveRock）。無ければ null */
export function takePrebuiltRock(def, seed, shape) {
  if (!READY.size) return null;
  const key = keyOf(def.id, seed, shape);
  const hit = READY.get(key);
  if (!hit) return null;
  if (--hit.n > 0) return hit.geo.clone(); // 同じ岩がまだ要る：写しを渡す（形は岩ごとに別々に持つ。rockLod.js が片方ずつ捨てる）
  READY.delete(key);
  return hit.geo;
}

/** 使わなかった形を捨てる */
export function clearPrebuiltRocks() {
  for (const { geo } of READY.values()) geo.dispose();
  READY.clear();
}
