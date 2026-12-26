/**
 * ペンギンキャンプの敵（ホッキョクグマ）の形を、本編の組み立て（creatureBuilder.js）から焼き出す。
 *   node tools/minigame-bake/rescue.mjs
 * 本編の組み立ては全種のデータを読み込むので、ミニゲームのページからは使わない（重い）。
 * 頂点と色を src/minigames/rescue/models.json に書く。本編のモデルを直したら、もう一度実行する。
 * 形式：n 頂点の数、p 位置（Int16・全長1 を 16384）、c 色（Uint8・線形）、f 脚の動き（Uint8・付け根 0 → 足先 255）、i 番号（Uint16）。どれも base64。
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, openVite, dropCache } from '../batch/ids.mjs';

const ID = 'hokkyokuguma';
const OUT = path.join(ROOT, 'src/minigames/rescue/models.json');
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

const s = await openVite({ middlewareMode: true });
try {
  const { CREATURES } = await s.ssrLoadModule('/src/expedition/creatureData.js');
  const { shapeOf } = await s.ssrLoadModule('/src/expedition/creatureBuilder.js');
  const c = CREATURES.find((k) => k.id === ID);
  if (!c) throw new Error(`${ID} が見つからない`);
  const shape = shapeOf(c);
  const src = shape.geo.index ? shape.geo.toNonIndexed() : shape.geo;
  const P = src.attributes.position;
  const C = src.attributes.color;
  const F = src.attributes.aFin;
  const W = src.attributes.aFinT;
  if (!F || !W) throw new Error('脚の動きの重みが無い');
  const seen = new Map();
  const pos = [];
  const col = [];
  const leg = [];
  const idx = [];
  for (let i = 0; i < P.count; i++) {
    const p = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v * 16384));
    const k = [C.getX(i), C.getY(i), C.getZ(i)].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255));
    const f = F.getX(i) > 6.5 ? Math.round(W.getX(i) * 255) : 0;
    const key = `${p},${k},${f}`;
    if (!seen.has(key)) { seen.set(key, seen.size); pos.push(...p); col.push(...k); leg.push(f); }
    idx.push(seen.get(key));
  }
  if (seen.size > 65535 || pos.some((v) => Math.abs(v) > 32767)) throw new Error('形式に収まらない');
  fs.writeFileSync(OUT, `${JSON.stringify({ [ID]: { n: seen.size, p: b64(Int16Array.from(pos)), c: b64(Uint8Array.from(col)), f: b64(Uint8Array.from(leg)), i: b64(Uint16Array.from(idx)) } })}\n`);
  const size = [0, 1, 2].map((a) => { const v = pos.filter((_, i) => i % 3 === a).map((x) => x / 16384); return `${Math.min(...v).toFixed(3)}〜${Math.max(...v).toFixed(3)}`; });
  const mean = [0, 1, 2].map((a) => (col.filter((_, i) => i % 3 === a).reduce((m, x) => m + x, 0) / seen.size).toFixed(0));
  console.log(c.name, `${idx.length / 3} 面`, `頂点 ${seen.size}`, `mode ${shape.mode}`, `脚の頂点 ${leg.filter(Boolean).length}（最大 ${Math.max(...leg)}）`, `箱 ${size.join(' / ')}`, `色の平均 ${mean}`, shape.lite ? 'lite あり' : '', shape.clearGeo ? '膜あり' : '');
  console.log(`${path.relative(ROOT, OUT)} ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`);
} finally {
  await s.close();
  dropCache();
}
process.exit(0);
