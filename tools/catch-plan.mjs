/**
 * 採取地の表（どの採取地の何の漁法で何が捕れるか）を作る：npm run catch:plan
 *   上限（漁法5つ・1漁法10種。src/expedition/catchLimit.js）の中で、どの種も最低1か所で捕れるように割り当てる。モデル待ちの種の席も先に取る。
 *   いまの表の割り当てはできるだけ残す。--fresh で最初から作り直す。--check は書き出さずに、いまの表が決まりを守っているかだけ見る。
 */
import fs from 'node:fs';
import { placesOf, methodsOf } from './catch-rules.mjs';

const args = process.argv.slice(2);
const load = (p) => import(new URL(`../src/expedition/${p}`, import.meta.url).href);
const { CREATURES, DESTINATIONS, HIDDEN_PLACES } = await load('creatureData.js');
const { METHODS, SPECIES_METHODS, RIVER_METHOD_IDS } = await load('fishingData.js');
const { PLANNED, plannedPlaceIds, MIN_POOL } = await load('speciesRoster.js');
const { isWild } = await load('exclusive.js');
const { categoryOf, isSlugCatch } = await load('speciesCategories.js');
const { limitedIds } = await import(new URL('../src/stamps/aquariums.js', import.meta.url).href);
const { MAX_METHODS, MAX_CATCH, TABLE } = await load('catchLimit.js');

const places = [...DESTINATIONS, ...HIDDEN_PLACES];
const byId = new Map(places.map((d) => [d.id, d]));
const order = METHODS.map((m) => m.id);
const planned = new Map(PLANNED.map((p) => [p.id, p]));
const live = new Set(CREATURES.map((c) => c.id));
const limited = limitedIds();
const row = (c, at, m, on) => ({ id: c.id, name: c.nameJa ?? c.name, form: c.form, at, m, slug: isSlugCatch(c), live: on });
const wild = [
  ...CREATURES.filter((c) => isWild(c) && !c.remote).map((c) => row(c, c.range ?? [], planned.get(c.id)?.methods ?? SPECIES_METHODS[c.id] ?? [], true)),
  ...PLANNED.filter((p) => !live.has(p.id) && !p.gacha && !limited.has(p.id) && categoryOf(p) !== 'mammal').map((p) => row(p, plannedPlaceIds(p), p.methods ?? [], false)),
].filter((s) => s.at.length); // 合同調査だけの種は除く

/** 選べる席：[{ p, k, cost }]。cost が小さいほど、種のデータに近い */
const CROWDED = { iso: 2, reef: 2, palau: 1 }; // モデル待ちの種は、混む採取地を後回しにする
for (const s of wild) {
  const more = placesOf(s);
  s.seats = [];
  for (const [ids, far] of [[s.at, 0], [more, 3]]) for (const p of ids) {
    const d = byId.get(p);
    if (!d) continue;
    const water = d.water ?? 'sea';
    const usable = (k) => water === 'sea' || RIVER_METHOD_IDS.has(k);
    const crowd = s.live ? 0 : (CROWDED[p] ?? 0) * 3;
    for (const k of s.m.filter(usable)) s.seats.push({ p, k, cost: far + crowd });
    for (const k of methodsOf(s, water).filter(usable)) s.seats.push({ p, k, cost: far + crowd + 2 });
  }
  s.seats.sort((a, b) => a.cost - b.cost);
}

const report = [];
function check(table) {
  const at = new Map();
  for (const [p, m] of Object.entries(table)) {
    if (!byId.has(p)) report.push(`無い採取地：${p}`);
    for (const slug of [false, true]) {
      const lists = Object.entries(m).map(([k, ids]) => [k, ids.filter((id) => wild.some((s) => s.id === id && s.slug === slug))]).filter(([, l]) => l.length);
      if (lists.length > MAX_METHODS) report.push(`${p}：漁法が ${lists.length} つ`);
      for (const [k, l] of lists) if (l.length > MAX_CATCH) report.push(`${p} ${k}：${l.length} 種`);
    }
    for (const [k, ids] of Object.entries(m)) for (const id of ids) {
      const s = wild.find((x) => x.id === id);
      if (!s) report.push(`${p} ${k}：採取地の種でない ${id}`);
      else if (!s.seats.some((x) => x.p === p && x.k === k)) report.push(`${p} ${k}：${s.name} の分布か漁法に合わない`);
      else at.set(id, (at.get(id) ?? 0) + 1);
    }
  }
  for (const s of wild) if (!at.has(s.id)) report.push(`どこでも捕れない：${s.name}（${s.id}）`);
}

/** 1つのモード（通常／ウミウシ）の割り当て。{ 採取地: { 漁法: [id] } } */
function plan(list, old) {
  const open = {}; // 採取地 → 使う漁法
  const cand = {};
  for (const s of list) for (const x of s.seats) (((cand[x.p] ??= {})[x.k] ??= []).push({ s, cost: x.cost }));
  for (const [p, m] of Object.entries(cand)) {
    // 種のデータにある漁法の数を重く見て、上から5つ。いまの表の漁法は残す
    const point = ([k, l]) => (old[p]?.[k] ? 100 : 0) + Math.min(MAX_CATCH, l.filter((x) => x.cost < 2).length) * 1.5 + Math.min(MAX_CATCH, l.length);
    open[p] = new Set(Object.entries(m).sort((a, b) => point(b) - point(a)).slice(0, MAX_METHODS).map(([k]) => k));
  }
  const solve = () => {
    const seat = new Map(); // `採取地 漁法` → 種の配列
    const of = new Map(); // 種 → 席
    const key = (x) => `${x.p} ${x.k}`;
    const usable = (s) => s.seats.filter((x) => open[x.p].has(x.k));
    const put = (s, k) => (seat.set(k, [...(seat.get(k) ?? []), s]), of.set(s, k));
    const take = (s) => (seat.set(of.get(s), seat.get(of.get(s)).filter((y) => y !== s)), of.delete(s));
    // いまの表の席をまず置く
    for (const s of list) {
      const x = usable(s).find((y) => old[y.p]?.[y.k]?.includes(s.id) && (seat.get(key(y))?.length ?? 0) < MAX_CATCH);
      if (x) put(s, key(x));
    }
    const tryPut = (s, seen) => {
      const opts = usable(s).map(key).filter((k) => !seen.has(k));
      for (const k of opts) if ((seat.get(k)?.length ?? 0) < MAX_CATCH) return put(s, k), true;
      for (const k of opts) {
        if (seen.has(k)) continue;
        seen.add(k);
        for (const o of [...seat.get(k)]) {
          take(o);
          if (tryPut(o, seen)) return put(s, k), true;
          put(o, k);
        }
      }
      return false;
    };
    const left = [];
    for (const s of [...list].sort((a, b) => b.live - a.live || a.seats.length - b.seats.length)) if (!of.has(s) && !tryPut(s, new Set())) left.push(s);
    return { seat, left };
  };
  let best = solve();
  // 席の無い種が残ったら、その種の採取地で漁法を1つ入れ替えてみる
  let seed = 7;
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let i = 0; i < 600 && best.left.length; i++) {
    const s = best.left[rnd(best.left.length)];
    const x = s.seats[rnd(s.seats.length)];
    if (open[x.p].has(x.k)) continue;
    const drop = [...open[x.p]][rnd(open[x.p].size)];
    open[x.p].delete(drop);
    open[x.p].add(x.k);
    const next = solve();
    if (next.left.length <= best.left.length) best = next;
    else open[x.p].delete(x.k), open[x.p].add(drop);
  }
  for (const s of best.left) report.push(`席が無い：${s.name}（${s.id}）　${s.at.join(' ')} ／ ${s.m.join(' ')}`);

  // 空いた席：モデルのある種・まだその採取地にいない種・席の少ない種から埋める
  const { seat } = best;
  const n = new Map();
  for (const l of seat.values()) for (const s of l) n.set(s, (n.get(s) ?? 0) + 1);
  for (let round = 0; round < 6; round++) for (const [p, ks] of Object.entries(open)) for (const k of ks) {
    const id = `${p} ${k}`;
    const now = seat.get(id) ?? [];
    if (now.length >= MAX_CATCH) continue;
    const here = new Set([...ks].flatMap((q) => seat.get(`${p} ${q}`) ?? []));
    const pick = (cand[p][k] ?? []).filter((x) => !now.includes(x.s)).sort((a, b) => here.has(a.s) - here.has(b.s) || b.s.live - a.s.live || a.cost - b.cost || (n.get(a.s) ?? 0) - (n.get(b.s) ?? 0));
    for (const { s } of pick.slice(0, Math.max(1, Math.ceil((MAX_CATCH - now.length) / 3)))) now.push(s), n.set(s, (n.get(s) ?? 0) + 1);
    seat.set(id, now);
  }
  const out = {};
  for (const [id, l] of seat) {
    const [p, k] = id.split(' ');
    if (l.length) (out[p] ??= {})[k] = l.map((s) => s.id);
  }
  return out;
}

if (args.includes('--check')) check(TABLE);
else {
  const old = args.includes('--fresh') ? {} : TABLE;
  const normal = plan(wild.filter((s) => !s.slug), old);
  const slug = plan(wild.filter((s) => s.slug), old);
  const table = {};
  for (const d of places) {
    for (const k of order) {
      const ids = [...(normal[d.id]?.[k] ?? []), ...(slug[d.id]?.[k] ?? [])];
      if (ids.length) (table[d.id] ??= {})[k] = ids;
    }
  }
  check(table);
  const body = Object.entries(table).map(([p, m]) => `  // ${byId.get(p).nameJa ?? byId.get(p).name}\n  ${p}: {\n${Object.entries(m).map(([k, ids]) => `    ${k}: '${ids.join(' ')}',`).join('\n')}\n  },`).join('\n');
  fs.writeFileSync(new URL('../src/expedition/catchTable.js', import.meta.url), `/**\n * 自動生成：npm run catch:plan（tools/catch-plan.mjs。手で直してもよい。次に作り直すときも、いまの割り当てをできるだけ残す）\n * 採取地 → 漁法 → 捕れる種。上限は catchLimit.js（漁法5つ・1漁法10種。ウミウシはウミウシモードで別に数える）。モデル待ちの種も席を取ってある。\n */\nexport const CATCH = {\n${body}\n};\n`);
  for (const d of places) {
    const show = (t, slugs) => Object.entries(t[d.id] ?? {}).map(([k, ids]) => `${METHODS.find((m) => m.id === k).name} ${ids.filter((id) => live.has(id)).length}/${ids.length}`).join('・') + (slugs ? '（ウミウシ）' : '');
    const all = new Set(Object.values(normal[d.id] ?? {}).flat());
    console.log(`${d.name}：${[...all].filter((id) => live.has(id)).length}種（予定込み ${all.size}）　${show(normal)}${slug[d.id] ? `　${show(slug, true)}` : ''}`);
    if ([...all].filter((id) => live.has(id)).length < MIN_POOL) console.log('  ↑ モデルのある種が足りず、まだ地図に出ない');
  }
}
console.log(report.length ? `\n${report.length} 件の問題\n${report.join('\n')}` : `\n問題なし（${wild.length} 種）`);
process.exitCode = report.length ? 1 : 0;
