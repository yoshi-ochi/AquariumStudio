/**
 * 水槽台・ボックス台・ひな壇の高さ（物ごとに変えられる。tankData.js の heightRange がある物だけ）。
 * 高さは userData.height に持ち、標準の高さなら持たない（以前のセーブと同じ形）。
 */
const EPS = 0.02; // 上の段に触れるだけなら、下の段に置けることにする（m）
const cache = new Map();

/** 範囲に収めて 1cm 単位にする。標準の高さ・変えられない物・値が無いときは undefined */
export function snapHeight(def, v) {
  if (!def.heightRange || !Number.isFinite(v)) return undefined;
  const { min, max } = def.heightRange;
  const h = Math.round(Math.min(max, Math.max(min, v)) * 100) / 100;
  return h === def.size.h ? undefined : h;
}

/** 高さを変えた定義（変えていなければ元の定義のまま） */
export function sizedDef(def, height) {
  if (height === undefined || !def.heightRange) return def;
  const key = `${def.id}:${height}`;
  if (!cache.has(key)) cache.set(key, { ...def, size: { ...def.size, h: height } });
  return cache.get(key);
}

/**
 * 台の上に置く水槽の底の高さ。ひな壇（steps）は手前（+z）が低く、水槽の奥の端がかかる段に載せる（段にめり込ませない）。
 * def：台の定義（sizedDef）、z：台のローカル座標での水槽の中心、half：同じ向きの奥行きの半分
 */
export function standTop(def, z, half) {
  const { h, d } = def.size;
  const n = def.steps ?? 1;
  const k = Math.floor(((d / 2 - (z - half + EPS)) / d) * n);
  return (h * (Math.min(n - 1, Math.max(0, k)) + 1)) / n;
}
