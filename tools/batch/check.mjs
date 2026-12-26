/**
 * 弾のモデルの検査（開発用）。Vite 経由でゲームの組み立てをそのまま呼び、数値で確かめる。全60種でも1分以内。
 *   node tools/batch/check.mjs 75            … 弾の番号（複数可）
 *   node tools/batch/check.mjs yashigani     … id（既存の種も可）
 *   node tools/batch/check.mjs 75 --no-move  … 動きの検査を省く
 * 出る値
 *   形    ok＝本物の形／仮＝組み立ても輪郭のデータも無い（待ち）   ready＝lifeNN.js の ready（輪郭のデータの種は常に○）
 *   面    三角形の数   NaN＝数でない頂点   潰れ＝面積がほぼ0の三角形
 *   箱    体長1にそろえた外接箱（長さ・高さ・幅）と、いちばん低い y（底の種は 0 のはず）
 *   裏    閉じた塊（穴のない立体）のうち、面が内側を向いているもの   逆目＝となりと表裏が食い違う辺（wound の部品だけ）
 *         全部の部品が wound のときだけ陰影に効く（それ以外は bakeFacets が外向きにそろえる）ので、そのときだけ ✗ にする
 *   動き  5m の水槽で 60 秒動かす。効いた mode と、位置が NaN になったコマ数・体がガラスの外へ出たコマの割合
 */
import { idsOf, openVite, dropCache, takeTurn } from './ids.mjs';

const args = process.argv.slice(2);
const move = !args.includes('--no-move');
const ids = await idsOf(args.filter((a) => !a.startsWith('--')));
await takeTurn('check');
const s = await openVite({ middlewareMode: true });
const load = (p) => s.ssrLoadModule(p);
const f3 = (v) => v.toFixed(3);
let bad = 0;
const MAX_TRIS = 3300; // 第81〜86弾の上限（目標は 2,000 枚。2026-12-24 のユーザーの指示）
const LIMITED = new Set(await idsOf(['81', '82', '83', '84', '85', '86']));

/** 部品ごとに、裏返った塊と逆目を数える（頂点は位置でまとめる） */
function winding(g) {
  const src = g.index ? g.toNonIndexed() : g;
  const p = src.attributes.position.array;
  const key = new Map();
  const id = [];
  for (let i = 0; i < p.length; i += 3) {
    const k = `${Math.round(p[i] * 1e5)},${Math.round(p[i + 1] * 1e5)},${Math.round(p[i + 2] * 1e5)}`;
    if (!key.has(k)) key.set(k, key.size);
    id.push(key.get(k));
  }
  const up = Array.from({ length: key.size }, (_, i) => i);
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const edges = new Map();
  let flat = 0;
  const tris = [];
  for (let t = 0; t < id.length; t += 3) {
    const [a, b, c] = [id[t], id[t + 1], id[t + 2]];
    if (a === b || b === c || a === c) { flat++; continue; }
    tris.push(t);
    up[root(a)] = root(b);
    up[root(b)] = root(c);
    for (const [u, v] of [[a, b], [b, c], [c, a]]) edges.set(`${u}>${v}`, (edges.get(`${u}>${v}`) ?? 0) + 1);
  }
  const open = new Set();
  let clash = 0;
  for (const [k, n] of edges) {
    const [u, v] = k.split('>');
    if (n > 1) clash++;
    if ((edges.get(`${v}>${u}`) ?? 0) !== n) open.add(root(+u));
  }
  const vol = new Map();
  for (const t of tris) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.subarray(t * 3, t * 3 + 9);
    const r = root(id[t]);
    vol.set(r, (vol.get(r) ?? 0) + ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx));
  }
  return { flat, clash, inside: [...vol].filter(([r, v]) => !open.has(r) && v < -1e-9).length };
}

try {
  const { CREATURES } = await load('/src/expedition/creatureData.js');
  const { PLANNED } = await load('/src/expedition/speciesRoster.js');
  const { buildCreature, bodyBox, shapeOf, softParts } = await load('/src/expedition/creatureBuilder.js');
  const { ANATOMY } = await load('/src/expedition/creatureAnatomy.js');
  const { hasBatch } = await load('/src/expedition/batches/build.js');
  const { isModeled } = await load('/src/expedition/speciesRelease.js');
  const { BATCH_BEH } = await load('/src/expedition/batches/life.js');
  const { behaviorOf } = await load('/src/expedition/behaviorData.js');
  const life = move && (await load('/src/expedition/tankLife.js'));
  const { buildObject } = move ? await load('/src/tanks/tankBuilder.js') : {};
  const { getDef } = move ? await load('/src/tanks/tankData.js') : {};
  if (move) (await load('/src/tanks/customTanks.js')).registerCustomIds(['cx_box_500_250_300']);

  for (const id of ids) {
    const def = CREATURES.find((c) => c.id === id) ?? PLANNED.find((c) => c.id === id);
    if (!def) { console.log(`✗ ${id}：種のデータに無い`); bad++; continue; }
    const ng = [];
    try {
      let tris = 0;
      let nan = 0;
      buildCreature(def).traverse(({ geometry: g }) => {
        if (!g) return;
        tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
        for (const a of Object.values(g.attributes)) for (const v of a.array) if (!Number.isFinite(v)) nan++;
      });
      const b = bodyBox(def);
      const size = ['x', 'y', 'z'].map((k) => b.max[k] - b.min[k]);
      const real = !!ANATOMY[id] || hasBatch(def) || !BATCH_BEH[id];
      const mode = shapeOf(def).mode;
      let wind = '';
      let flat = 0;
      if (!ANATOMY[id] && hasBatch(def)) {
        const parts = softParts(def).parts;
        const main = parts.filter((g) => !g.userData.clear && !g.userData.glow);
        const strict = main.every((g) => g.userData.wound);
        const w = parts.map(winding);
        const sum = (k, l = w) => l.reduce((n, x) => n + x[k], 0);
        flat = sum('flat');
        const clash = sum('clash', w.filter((_, i) => parts[i].userData.wound));
        wind = ` 裏${sum('inside')} 逆目${clash}${strict ? '（wound）' : ''}`;
        if (strict && (sum('inside') || clash)) ng.push('面の向き');
      }
      if (nan) ng.push('NaN');
      const long = behaviorOf(def).mode === 'burrow' ? Math.max(...size) : size[0]; // 底に立つ種（サンゴなど）は、いちばん長い辺
      if (real && LIMITED.has(id) && tris > MAX_TRIS) ng.push(`面が ${MAX_TRIS} 枚を超える`);
      if (real && (long > 1.6 || long < 0.4)) ng.push('長さ');
      const ready = isModeled(def) || !BATCH_BEH[id];
      if (ready && !real) ng.push('ready なのに形が無い');
      let run = '';
      if (move) {
        if (!CREATURES.includes(def)) CREATURES.push(def); // この検査の中だけ
        const r = moveTest(id, life, buildObject(getDef('cx_box_500_250_300')));
        const want = behaviorOf(def).mode;
        run = ` ｜動き ${r.mode}${r.mode === want ? '' : `（指定 ${want}）`} NaN${r.nan} 外${r.out}%`;
        if (r.mode !== want) ng.push('mode が効いていない');
        if (r.nan) ng.push('動きが NaN');
      }
      if (ng.length) bad++;
      console.log(`${ng.length ? '✗' : real ? '○' : '－'} ${id} ${def.name}：形${real ? 'ok' : '仮'} ready${ready ? '○' : '×'} mode${mode} 面${tris} NaN${nan} 潰れ${flat} 箱${size.map(f3).join('×')} 底y${f3(b.min.y)}${wind}${run}${ng.length ? `  ← ${ng.join('・')}` : ''}`);
    } catch (e) {
      bad++;
      console.log(`✗ ${id} ${def.name}：エラー ${e.stack.split('\n').slice(0, 3).join(' ')}`);
    }
  }
} finally {
  await s.close();
  dropCache();
}
console.log(bad ? `${bad} 種に問題あり` : `${ids.length} 種、問題なし（－ は形の待ち）`);
process.exit(bad ? 1 : 0);

function moveTest(id, { syncLife, updateLife }, tank) {
  Object.assign(tank.userData, { uid: 7, defId: 'cx_box_500_250_300', creatures: { [id]: 2 }, lodPpm: Infinity });
  syncLife(tank);
  const ms = tank.children.find((c) => c.name === 'life').children.map((f) => f.userData.motion);
  const I = tank.userData.interior;
  let nan = 0;
  let out = 0;
  const n = 60 * 30;
  for (let k = 0, T = 1000; k < n; k++) {
    updateLife(tank, (T += 1 / 30));
    for (const m of ms) {
      if (!Number.isFinite(m.rx + m.ry + m.rz + m.ryaw)) nan++;
      else if (Math.abs(m.rx) > I.halfW || Math.abs(m.rz) > I.halfD) out++;
    }
  }
  return { mode: ms[0].mode, nan, out: ((out / n / ms.length) * 100).toFixed(1) };
}
