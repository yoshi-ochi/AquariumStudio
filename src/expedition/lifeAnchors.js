import * as THREE from 'three';
import { getDef } from '../tanks/tankData.js';
import { specOf } from '../flora/floraBuilder.js';
import { shapeSolid, tubeBalls } from './solidShape.js';
import { landSolid, shutEdges } from './landSolid.js';
import { hostSeat } from '../flora/slugHostSpecs.js';
import { inPoly } from '../tanks/polyInside.js';

/**
 * 水槽内オブジェ（岩・海藻・サンゴ・流木）を、生き物の居場所として読み取る。座標は水槽ローカル。
 * rocks: 岩穴にすむ生き物の巣・待ち伏せの場所、holds: タツノオトシゴが尾を巻き付ける場所、coral: クマノミ・スズメダイの住みか
 * hosts: 着底生物（ウミウシが乗る。lifePerch.js）。小さく柔らかいので当たり判定は付けない
 * land: 陸・流氷（半陸生の生き物が上がる。lifeShore.js）
 * solids: 生き物が入り込めない硬い物の形（当たり判定。作り方は solidShape.js）。
 *   shape … 岩・サンゴ・シャコガイ：実際の形の輪郭。岩と塊状のサンゴは表面ちょうど、
 *           ヤギ・トサカ・枝状のサンゴなど細かい形は、枝をならした簡略な輪郭にする
 *   ball … 流木・大型流木：幹・枝の中心線に沿って並べた球
 *   イソギンチャク・海藻・水草は柔らかくなびき、生き物が中にすむので当たり判定を付けない。岩を覆う薄い群体も岩の判定で足りる
 */
const SHAPE_SURFACE = [16, 24, true]; // 表面ちょうど（高さの層・向きの区画・区画の半径は平均）
const SHAPE_MASS = [10, 16]; // 塊状・板状のサンゴ
const SHAPE_SIMPLE = [6, 12]; // 細かい形の簡略化
const FINE = new Set(['tosaka', 'akayagi', 'junceella', 'acropora', 'umieda', 'pocillopora', 'seriatopora']); // 枝・房の細かい種
const SOFT_PASS = new Set(['heteractis', 'stichodactyla']); // イソギンチャク（クマノミが中にすむ）

/** 当たり判定の付け方：'wood'（球の列）・[層, 区画]（輪郭）・null（付けない） */
function solidKind(def) {
  if (def.group === 'rock') return SHAPE_SURFACE;
  if (def.growth === 'driftwood' || def.shape === 'bigwood') return 'wood';
  const spec = def.flora ? specOf(def) : null;
  if (spec?.kind !== 'grow' || SOFT_PASS.has(def.id)) return null; // 固着点から育つ種だけ
  return FINE.has(def.id) ? SHAPE_SIMPLE : SHAPE_MASS;
}
const box = new THREE.Box3();
const inv = new THREE.Matrix4();

/** 着底生物の乗る所が、ガラスの内側で水面より下にあるか（ガラスぎわに置いて切れた物・水から出た物には乗らない） */
function inTank(I, o, pad) {
  if (!I) return true;
  if (o.y > (I.waterTop ?? Infinity) || (Array.isArray(I.poly) && !inPoly(I.poly, o.x, o.z))) return false;
  if (I.shape === 'cylinder') return Math.hypot(o.x, o.z) < I.radius - pad;
  return Math.abs(o.x) < I.halfW - pad && Math.abs(o.z) < I.halfD - pad;
}

const HOLD_DECOR = new Set(['driftwood', 'plants']);

export function lifeAnchors(tank) {
  const out = { rocks: [], holds: [], coral: [], land: [], hosts: [], solids: [], sig: '' };
  // 海獣水槽の陸の岩。スロープ（ramp）は下をくぐれる板で、ほかの魚の道は変えず、半陸生の生き物だけがよける（lifeShore.js）
  const pool = tank.userData.interior?.land;
  for (const b of pool?.bumps ?? []) if (b.ramp || !pool.bare) (b.ramp ? (out.ramp ??= []) : out.solids).push({ t: 'ball', ...b });
  // 保護区のフィールドの陸と流氷（reserve/fieldCoast.js・fieldFloes.js）
  const foot = tank.userData.field?.footing;
  if (foot) {
    out.solids.push(...foot.solids);
    out.land.push(...foot.land);
    out.chunks = [...foot.chunks];
    out.rocks.push(...(foot.rocks ?? [])); // 川の石（渓流魚が下流の陰に付く）
  }
  const contents = tank.getObjectByName('contents');
  if (!contents) return out;
  tank.updateMatrixWorld(true);
  inv.copy(tank.matrixWorld).invert();
  for (const item of contents.children) {
    if (item.userData.ghost) continue;
    const def = getDef(item.userData.defId);
    if (!def) continue;
    if (def.shape === 'land') {
      const s = landSolid(item, inv, def.land === 'floe') ?? shapeSolid(item, inv, ...SHAPE_MASS);
      if (s) out.solids.push(s);
      if (s && def.land === 'chunk') (out.chunks ??= []).push(s); // 上に乗れない飾り（lifeNav.js）
      if (s?.prism) {
        const { y0, y1, x, z } = s.prism;
        const r = s.br;
        box.setFromObject(item).applyMatrix4(inv);
        out.land.push({ x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, w: box.max.x - box.min.x, d: box.max.z - box.min.z, y0, h: y1 - y0, r, bx: x, bz: z, id: def.id });
      }
      continue;
    }
    if (def.slugs) {
      const seat = hostSeat(item, inv);
      if (seat && inTank(tank.userData.interior, seat.o, seat.u * 0.1)) out.hosts.push({ ...seat, slugs: def.slugs, by: [], x: seat.o.x, z: seat.o.z, y0: seat.o.y, h: seat.u, r: seat.u });
      continue;
    }
    const solid = solidKind(def);
    if (solid === 'wood') tubeBalls(item, inv, out.solids);
    else if (solid) {
      const s = shapeSolid(item, inv, ...solid);
      if (s) out.solids.push(s);
    }
    const g = def.group;
    const kind = g === 'rock' ? 'rock' : g === 'seaweed' ? 'hold' : g === 'coral' || g === 'soft' ? 'coral' : HOLD_DECOR.has(def.id) ? 'hold' : null;
    if (!kind) continue;
    box.setFromObject(item).applyMatrix4(inv);
    if (box.isEmpty()) continue;
    // bx, bz は根元（配置した位置）。海藻は葉が垂れて外接箱の中心が根元からずれるので、掴まる場所は根元から選ぶ
    const a = { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, w: box.max.x - box.min.x, d: box.max.z - box.min.z, y0: box.min.y, h: box.max.y - box.min.y, bx: item.position.x, bz: item.position.z, id: def.id };
    a.r = Math.min(a.w, a.d) / 2;
    if (kind === 'rock') out.rocks.push(a);
    else if (kind === 'coral') out.coral.push(a), out.holds.push(a);
    else out.holds.push(a);
  }
  if (out.land.length) shutEdges(out.solids, tank.userData.interior);
  return out;
}

/** 水槽内オブジェの配置が変わったかを調べるための目印（数と位置・大きさの合計） */
export function anchorSig(tank) {
  const pool = tank.userData.interior?.land?.bare ? 'b' : ''; // 海獣水槽の陸の岩を片付けたか
  const contents = tank.getObjectByName('contents');
  if (!contents) return pool;
  let n = 0;
  let s = 0;
  for (const c of contents.children) {
    if (c.userData.ghost) continue;
    n++;
    s += c.position.x * 3.1 + c.position.y * 5.3 + c.position.z * 7.7 + c.rotation.y + c.scale.x + (c.userData.landH ?? 0) * 11.3;
    if (getDef(c.userData.defId)?.slugs) s += (c.userData.growth?.s ?? 0) * 13.7 + (c.userData.growth?.p?.[3] ?? 0) * 0.17; // 着底生物は大きさ・付く面の向きでも、乗る所が変わる
  }
  return `${pool}${n}:${s.toFixed(3)}`;
}
