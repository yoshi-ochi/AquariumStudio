import { TAU, clamp } from './lifeKit.js';
import { groundY } from './lifeShore.js';
import { DRY, WET, nearCell, route, spotAt } from './lifeNav.js';
import { edgeOf, openWater, others, pickLand, strollTo } from './lifeBearPlan.js';
import { choose } from './lifeMind.js';
import { wallNear } from './lifeHerpWall.js';

/**
 * 両生類・爬虫類の行動の選び方と、行き先の決め方（lifeHerp.js から）。体は動かさない。
 *   1段目 必ず先に見ること … 息が足りなければ水面へ・陸の種が水の底にいれば陸へ・仲間に押されたら離れる
 *   2段目 欲求の強さ … 種ごとの行動（herpData.js の acts）に、結び付いた欲求の強さで点を付けて選ぶ。
 *         行動に水陸の決まり（at）があれば、出入り口を通ってそちらへ移ってから行う
 */

/** 今いる所のまとまり（陸1つ・水の底1つ）。使える足場が無ければ undefined */
export function patchOf(m, N, kind = 0) {
  const i = nearCell(N, m.x, m.z, kind);
  return i < 0 ? undefined : N.patches[N.comp[i]];
}

/** 泳げる深さがあるか（体の高さより余裕があるか） */
export const swimmable = (m, ctx, x = m.x, z = m.z) => m.S.swim > 0 && ctx.box.surf - groundY(ctx, x, z) > m.tall * 1.4;

/** 次の行動 { a, gate, land, spot } を選ぶ。できる行動が無ければ null */
export function decide(m, ctx, N, P) {
  const { S, need } = m;
  const dry = P.kind === DRY;
  if (S.home === 'land' && !dry) {
    const to = pickLand(m, N);
    if (to) return { a: S.acts.find((a) => a.at !== 'water') ?? S.acts[0], gate: to.g, land: to.p, why: 'out' };
  }
  const list = S.acts.map((a) => {
    const o = { st: a.st, a, score: a.w * ((a.base ?? 0.2) + need[a.need]) };
    if (a.at && (a.at === 'land') !== dry) {
      // 陸と水を移る：行き来できる所が無ければ選ばない
      if (dry) o.gate = edgeOf(m, P);
      else {
        const to = pickLand(m, N, S.home === 'water' ? -2 : -1);
        if (to) (o.gate = to.g), (o.land = to.p);
      }
      return o.gate ? o : null;
    }
    if (a.swim && !swimmable(m, ctx)) return null;
    if (a.wall && !(o.wall = wallNear(m, ctx, N, P))) return null;
    if (a.roam && !(o.spot = roamTo(m, ctx, N, P, a))) return null;
    return o;
  });
  return choose(m, list);
}

/** 歩き回る・泳ぎ回る次の点 */
export const roamTo = (m, ctx, N, P, a) => (a.swim ? openWater(m, N, P) : strollTo(m, N, P));

const taken = (m, p) => others(m).some((o) => Math.hypot((o.spot ?? o).x - p.x, (o.spot ?? o).z - p.z) < (m.L + o.L) * 0.45);

/** まとまり P の中から、cost がいちばん小さい所を選ぶ */
function best(m, N, P, n, cost) {
  let win = null;
  for (let i = 0; i < n; i++) {
    const p = spotAt(N, P.cells[Math.floor(m.r() * P.cells.length)]);
    const c = cost(p) + (taken(m, p) ? 3 : 0) + (Math.hypot(p.x - m.x, p.z - m.z) / m.L) * 0.08 + m.r() * 0.3;
    if (!win || c < win.c) win = { ...p, c };
  }
  return win;
}

/** 隠れる所までの近さ（体長の倍数。岩・流木・海藻の縁から。近くに無ければガラスの隅から） */
function coverGap(m, ctx, p) {
  const A = ctx.anchors;
  let d = Infinity;
  for (const k of ['rocks', 'holds']) for (const a of A?.[k] ?? []) d = Math.min(d, Math.max(0, Math.hypot(p.x - a.x, p.z - a.z) - a.r));
  const b = ctx.box.whole ?? ctx.box;
  const corner = Math.max(0, b.hx - Math.abs(p.x - b.cx)) + Math.max(0, b.hz - Math.abs(p.z - (b.cz ?? 0)));
  return Math.min(d, corner + m.L * 1.5) / m.L;
}

/** その行動をする所。その場でよければ null */
export function placeFor(m, ctx, N, P, a) {
  if (a.place === 'cover') return best(m, N, P, 40, (p) => Math.min(6, coverGap(m, ctx, p)));
  if (a.place === 'sun') {
    // 日光浴：明るい、開けた高い所
    return best(m, N, P, 24, (p) => Math.max(0, 2 - coverGap(m, ctx, p)) * 0.6 - clamp((groundY(ctx, p.x, p.z) - ctx.box.surf) / m.L, 0, 4) * 0.3);
  }
  return null;
}

/** 今の所から (x, z) までの道。まとまりの外なら null */
export const wayTo = (m, N, P, x, z) => route(N, m, x, z, P.id, others(m));

/** 水槽に入れたときに居る所：陸の種は陸、水の種は水の底、行き来する種はどちらか（isle：陸の無い海の浮島では、縁が高く登れない種があるので陸） */
export function startAt(m, N, isle = false) {
  const want = m.S.home === 'land' || (isle && m.S.home !== 'water') ? DRY : m.S.home === 'water' ? WET : m.r() < 0.5 ? DRY : WET;
  const pool = N.patches.filter((p) => p.kind === want && p.cells.length > 3);
  const list = pool.length ? pool : N.patches;
  if (!list.length) return null;
  // 広いまとまりほど選ばれやすい
  let u = m.r() * list.reduce((s, p) => s + p.cells.length, 0);
  const P = list.find((p) => (u -= p.cells.length) <= 0) ?? list[0];
  return { ...best(m, N, P, 12, () => 0), yaw: m.r() * TAU };
}
