/**
 * ミニゲーム「レスキュー基地」で使う生き物の形を、本編の組み立て（creatureBuilder.js）から焼き出す。
 *   node tools/minigame-bake/rescue.mjs
 * 本編の組み立ては全種のデータを読み込むので、ミニゲームのページからは使わない（重い）。
 * 使う種だけの頂点と色を src/minigames/rescue/models.json に書く。本編のモデルを直したら、もう一度実行する。
 * 形式：n 頂点の数、p 位置（Int16・全長1 を 16384）、c 色（Uint8・線形）、i 番号（Uint16）。どれも base64。
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, openVite, dropCache } from '../batch/ids.mjs';

/** 採取地で捕れる種だけ（ガチャ・スタンプ限定の種は、手に入ると誤解されるので使わない） */
const IDS = ['onihitode', 'aoumigame', 'mola', 'manta', 'jinbei'];
/** 面の多い種は、頂点をこの格子（全長比）に寄せて粗くする（一度に何十匹も出る・遠くから見る） */
const COARSE = { onihitode: 0.075, manta: 0.03, jinbei: 0.028 };
const OUT = path.join(ROOT, 'src/minigames/rescue/models.json');

const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const s = await openVite({ middlewareMode: true });
try {
  const { CREATURES } = await s.ssrLoadModule('/src/expedition/creatureData.js');
  const { shapeOf } = await s.ssrLoadModule('/src/expedition/creatureBuilder.js');
  const { limitedIds } = await s.ssrLoadModule('/src/stamps/aquariums.js');
  const limited = limitedIds();
  const out = {};
  for (const id of IDS) {
    const c = CREATURES.find((k) => k.id === id);
    if (!c || c.gacha || c.promo || c.retired || limited.has(id)) throw new Error(`${id} は使えない種（限定・廃止・未登録）`);
    const shape = shapeOf(c);
    const { geo } = shape.lite ?? shape;
    const src = geo.index ? geo.toNonIndexed() : geo;
    const P = src.attributes.position;
    const C = src.attributes.color;
    const seen = new Map();
    const pos = [];
    const col = [];
    const idx = [];
    const q = COARSE[id];
    const at = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round((q ? Math.round(v / q) * q : v) * 16384));
    for (let i = 0; i < P.count; i++) {
      const f = i - (i % 3);
      const [a0, a1, a2] = [at(f), at(f + 1), at(f + 2)].map(String);
      if (a0 === a1 || a1 === a2 || a0 === a2) continue; // 格子に寄せてつぶれた面
      const p = at(i);
      const k = [C.getX(i), C.getY(i), C.getZ(i)].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255));
      const key = `${p},${k}`;
      if (!seen.has(key)) { seen.set(key, seen.size); pos.push(...p); col.push(...k); }
      idx.push(seen.get(key));
    }
    if (seen.size > 65535 || pos.some((v) => Math.abs(v) > 32767)) throw new Error(`${id} は形式に収まらない`);
    out[id] = { n: seen.size, p: b64(Int16Array.from(pos)), c: b64(Uint8Array.from(col)), i: b64(Uint16Array.from(idx)) };
    const size = [0, 1, 2].map((a) => { const v = pos.filter((_, i) => i % 3 === a).map((x) => x / 16384); return `${v.reduce((m, x) => Math.min(m, x), 9).toFixed(2)}〜${v.reduce((m, x) => Math.max(m, x), -9).toFixed(2)}`; });
    console.log(id, c.name, `${idx.length / 3} 面`, `頂点 ${seen.size}`, `mode ${shape.mode}`, `箱 ${size.join(' / ')}`, shape.lite ? 'lite' : '', shape.clearGeo ? '（膜は省く）' : '');
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify(out)}\n`);
  console.log(`${path.relative(ROOT, OUT)} ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`);
} finally {
  await s.close();
  dropCache();
}
process.exit(0);
