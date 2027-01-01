import * as THREE from 'three';
import { disposeObject } from '../tanks/tankBuilder.js';
import { mulberry32 } from '../tanks/random.js';
import { getCreature } from './creatureData.js';
import { buildCreature, bodyBox } from './creatureBuilder.js';
import { fishBody } from './lifeAvoid.js';
import { behaviorOf } from './behaviorData.js';
import { needsWater } from './waterNeed.js';
import { createMotion, stepMotion, reanchor } from './lifeMotion.js';
import { lifeAnchors, anchorSig } from './lifeAnchors.js';
import { speciesPieces, sizeOf, speciesAppeal } from './growth.js';
import { BIG, LeapFx } from './leapFx.js';
import { FORMS } from './creatureForms.js';
import { variantList } from '../breeding/variants.js';
import { lifeOf, lodMinSize } from '../tanks/tankLod.js';
import { orderClearLife } from '../tanks/clearOrder.js';
import { touchAppeal } from '../tanks/appealVersion.js';
import { AFLOAT, swimZones, zoneShares, zoneScale, zoneFit, zoneCtx } from './swimZones.js';
import { boreCrown } from '../tanks/tunnelShape.js';
import { insideXZ } from './lifeKit.js';
import { getDef, hasDef } from '../tanks/tankData.js';
import { faceFlow } from './lifeFace.js';
import { contact } from './lifeContact.js';
import { SCHOOL, schoolOn } from './school/schoolOption.js';
import { fieldForm } from './lifeField.js';
import { schoolable, addSchool, dropSchools, updateSchools, preyOf } from './school/schoolLife.js';

/** 水槽内の展示生物：収容枠の計算、モデルの同期、遊泳アニメーション */
const LIFE = 'life';
const FX = 'lifeFx';

/** 水量（m³）。描いた水槽は def.volume を持つ */
export function tankVolume(def) {
  if (def.volume) return def.volume;
  const { w, h, d } = def.size;
  return w * h * d * (def.shape === 'cylinder' ? Math.PI / 4 : 1);
}

/** 収容枠の目安。30cmキューブで10、吹き抜け大水槽で約3000。超過もできるが幸福度が下がる */
export function tankCapacity(def) {
  return Math.max(10, Math.round(10 * (tankVolume(def) / 0.027) ** 0.6));
}

const sumBy = (tank, key) => Object.entries(tank.userData.creatures ?? {}).reduce((s, [id, n]) => s + (getCreature(id)?.[key] ?? 0) * n, 0);
export const usedCapacity = (tank) => sumBy(tank, 'slots');
/** 同じ種を増やすほど1匹あたりの魅力は少しずつ下がる（群れは見栄えするが青天井にはしない） */
/** 育った魚種ほど集客力が上がる（growth.js） */
export const lifeAppeal = (tank) => Object.entries(tank.userData.creatures ?? {}).reduce((s, [id, n]) => s + (getCreature(id) ? speciesAppeal(getCreature(id), id, n) : 0), 0);
/** 混み具合（1 を超えると過密） */
export const crowding = (tank, def) => usedCapacity(tank) / tankCapacity(def);

/** 描画する個体数の上限（それ以上は数だけ持つ）。群れは多めに見せる */
const MAX_MODELS = SCHOOL.lifeMax || 120;
/** 保護区のフィールドで、群れの描画に移った捕食者のうち1匹ずつ泳がせて狩りをさせる数 */
const HUNTERS = 10;

/**
 * 泳げる範囲（水槽ローカル）。哺乳類用は水域のみ。トンネル水槽はここではアーチより上で、横の通路は区画として足す（swimZones.js）。
 * 水位を下げた水槽では、体の中心が水面より下に収まるように範囲を縮める（浅いと跳ばない）
 * イルカプール（I.rim：楕円の縁の輪郭）は、縁の近くまで使う。sink は跳んだあと沈みきる時間の下限（lifeLeap.js）
 */
function swimBox(I) {
  const k = I.rim ? 0.94 : I.shape === 'cylinder' ? 0.68 : 0.86;
  const top = I.waterTop;
  const depth = Math.max(0, top - I.floorY);
  const base = I.tunnel ? boreCrown(I.tunnel) + 0.08 : I.floorY + 0.03;
  const y0 = Math.min(base, Math.max(I.floorY + Math.min(0.03, depth * 0.25), top - 0.06));
  const y1 = Math.max(y0 + 0.002, top - Math.min(0.03, depth * 0.25));
  // 自由形（L字など）は輪郭の内側だけを泳ぐ。pad はガラスから離す幅（箱の水槽の 0.86 倍に相当）
  const poly = Array.isArray(I.poly) ? I.poly : null;
  const pad = poly ? Math.min(0.12, Math.min(I.halfW, I.halfD) * 0.1) : 0;
  // 陸のある水槽（海獣水槽）：whole は水と陸を合わせた範囲（陸へ上がった生き物が使う）
  const land = I.land && top < I.land.y ? I.land : null;
  // 保護区の海の岸（I.shore）：陸は形のある足場（userData.field.footing）で渡すので、ここでは範囲だけを広げる
  const whole = land || I.shore ? { cx: 0, cz: 0, hx: I.halfW * 0.97, hz: I.halfD * 0.97, y0, y1, surf: top, floor: I.floorY, land, wide: !!I.shore } : null;
  return { land, whole, cx: I.swim?.cx ?? 0, hx: (I.swim?.halfW ?? I.halfW) * k, cz: I.swim?.cz ?? 0, hz: (I.swim?.halfD ?? I.halfD) * k, y0, y1, surf: top, floor: I.floorY, round: I.shape === 'cylinder', shallow: depth < SHALLOW, poly, pad, sink: I.sink, disc: !!I.disc };
}
/** 岸の斜面の上まで泳ぐ・陸へ上がる動き方 */
const COASTAL = new Set(['cruise', 'diver', 'seal', 'raft', 'wade', 'herp']);
/** これより浅い水（m）では跳躍しない */
const SHALLOW = 0.12;

/** 水槽で見せる大きさの倍率（大きな生物は水槽に収め、成長（ピース）に応じて育つ） */
function lifeScale(box, c, id) {
  const room = Math.min(box.hx, box.hz) * 1.4;
  return Math.min(1, room / c.len) * sizeOf(speciesPieces(id));
}

/** 保護区のフィールド：浅い水辺では、泳ぐ種を水深に収まる大きさまで小さく見せる（クジラが湿原の水面から突き出ないように） */
const DEEP = new Set(['wade', 'herp', 'diver', 'seal', 'raft']); // 陸へ上がる・水面に浮く種はそのまま
const fieldScale = (box, c, id) => {
  const base = lifeScale(box, c, id);
  return DEEP.has(behaviorOf(c).mode) ? base : zoneScale(box, bodyBox(c), c.len, base);
};

/** 水深（底から水面まで、m） */
export const waterDepth = (tank) => {
  const I = tank.userData.interior;
  return I ? Math.max(0, I.waterTop - I.floorY) : 0;
};

/** 水槽で見せたときの体高（m） */
export function bodyHeight(tank, id) {
  const c = getCreature(id);
  if (!c || !tank.userData.interior) return 0;
  return c.len * lifeScale(swimBox(tank.userData.interior), c, id) * (FORMS[c.form]?.h ?? 0.3);
}

/** 水深が体高より浅い種（id の一覧）。浅い水に立つ鳥（wade）と、水の要らない陸の種は除く */
export function shallowSpecies(tank) {
  const depth = waterDepth(tank);
  return Object.entries(tank.userData.creatures ?? {}).filter(([id, n]) => n > 0 && getCreature(id) && needsWater(id) && behaviorOf(getCreature(id)).mode !== 'wade' && bodyHeight(tank, id) > depth).map(([id]) => id);
}

/** tank.userData.creatures に合わせてモデルを作り直す。動きは種ごとの行動（lifeMotion.js）で決める */
export function syncLife(tank) {
  touchAppeal(); // 生き物の出し入れ・成長で集客力が変わる
  dropSchools(tank);
  for (const name of [LIFE, FX]) {
    const old = tank.getObjectByName(name);
    if (old) {
      tank.remove(old);
      disposeObject(old);
    }
  }
  const group = new THREE.Group();
  group.name = LIFE;
  tank.add(group);
  const I = tank.userData.interior;
  const box = swimBox(I);
  // ガラスの縁の高さ（ヤモリが登る。lifeHerpWall.js）。イルカプール・保護区のフィールドは、水槽の定義を持たない
  box.lip = hasDef(tank.userData.defId) ? (getDef(tank.userData.defId).size?.h ?? 0) : 0;
  // トンネル水槽は、回り込む範囲・アーチの上・横の通路の区画に分ける（swimZones.js）。ほかの水槽は1つ
  const zones = swimZones(I, box);
  // 水の流れの向き（チンアナゴなどが一斉に向く）は水槽ごとに決まっている
  const ctx = { box, anchors: lifeAnchors(tank), sig: anchorSig(tank), current: mulberry32(tank.userData.uid * 31 + 7)() * Math.PI * 2, checked: 0, last: null };
  group.userData.ctx = ctx;
  ctx.waterAt = tank.userData.field?.waterAt;
  ctx.heightAt = tank.userData.field?.heightAt; // 飛ぶ鳥が越える地形（lifeFly.js）
  // waterAt は保護区の波（lifeSwell.js）
  if (tank.userData.field) ctx.schools = () => preyOf(tank); // 保護区のフィールド：狩りの相手になる群れ（lifeBout.js）
  const zctx = zones.map((z) => (zones.length > 1 ? zoneCtx(ctx, z) : ctx));
  // 岸のある海域：大きく泳ぎ回る種と陸へ上がる種のほかは、群れと同じく岸の斜面の外で暮らす（驚き・狩りの相手は同じ一覧を見る）
  const calm = I.shore ? zoneCtx(Object.assign(ctx, { agents: [] }), { ...box, ...I.shore }) : null;
  let index = 0;
  let entries = Object.entries(tank.userData.creatures ?? {}).filter(([id]) => getCreature(id));
  // 群れのインスタンス描画：群れで周回する種は1つの描画命令で出し、1匹ずつのモデルの上限に数えない。
  // 水槽では試作（既定は切）。保護区のフィールド（userData.field）ではいつも使い、出す数は合計で field.schoolMax まで（種の数の割合で分ける）
  const field = tank.userData.field;
  if (schoolOn() || field) {
    const big = entries.filter(([id, n]) => schoolable(getCreature(id), n));
    const sum = big.reduce((s, [, n]) => s + n, 0);
    const cap = field?.schoolMax ?? Infinity;
    // フィールドで狩りをする種は、先頭の数匹を1匹ずつのモデルで泳がせる（群れの計算は狩りをしないため）
    const solo = (id) => (field && behaviorOf(getCreature(id)).hunt > 0 ? HUNTERS : 0);
    for (const [id, n] of big) addSchool(tank, getCreature(id), (sum <= cap ? n : Math.max(SCHOOL.min, Math.round((n / sum) * cap))) - solo(id), I.shore ? { ...box, ...I.shore } : box, field ? fieldScale(box, getCreature(id), id) : lifeScale(box, getCreature(id), id), !!field);
    entries = entries.map((e) => (big.includes(e) ? [e[0], solo(e[0])] : e)).filter(([, n]) => n > 0);
  }
  const total = entries.reduce((s, [, n]) => s + n, 0);
  for (const [id, n] of entries) {
    const c = field ? fieldForm(getCreature(id), !!box.whole) : getCreature(id);
    const shown = total <= MAX_MODELS ? n : Math.max(1, Math.round((n / total) * MAX_MODELS));
    const looks = variantList(tank, id); // アルビノ・変色個体は先頭から（数を絞っても見えるように）
    const base = field ? fieldScale(box, c, id) : lifeScale(box, c, id);
    const shares = zoneShares(zones, c, c.len * base, shown, mulberry32(tank.userData.uid * 59 + index * 13 + 5));
    let look = 0;
    for (const [zi, count] of shares.entries()) {
      if (count) addGroup(tank, group, c, count, zones[zi], calm && !COASTAL.has(behaviorOf(c).mode) ? calm : zctx[zi], zones.length > 1, base, () => looks[look++] ?? null, () => index++);
    }
  }
  orderClearLife(tank); // 半透明の生き物は、バックスクリーンの後に描く
}

/** 同じ種の count 匹を、区画 zone に入れる（sub は区画に分けた水槽：体を区画に収まる大きさにする） */
function addGroup(tank, group, c, count, zone, ctx, sub, base, nextLook, nextIndex) {
  const bb = bodyBox(c);
  const scale = sub ? zoneScale(zone, bb, c.len, base) : base;
  // 同じ種の群れ・コロニーで共有する状態。fit は体の収め方（水面・ガラス・アーチ。swimZones.js）
  const shared = { n: count, fit: zoneFit(zone, bb, c.len * scale, tank.userData.interior, c) };
  for (let i = 0; i < count; i++) {
    const fish = buildCreature(c, nextLook());
    // 水槽の水紋（ON/OFF と、この水槽の真上をくり抜いた模様）を使う
    if (tank.userData.clip) for (const k of ['uCauOn', 'uCauTex', 'uCauOrigin', 'uCauSize', 'uCauTop', 'uCauVanish']) fish.userData.uni[k] = tank.userData.clip[k];
    const rand = mulberry32(tank.userData.uid * 131 + nextIndex() * 977);
    fish.scale.setScalar(scale);
    fish.userData.ctx = ctx;
    const m = (fish.userData.motion = createMotion(c, c.len * scale, ctx, rand, shared, i));
    // 魚は体の長さと太さを覆う当たり判定（縦の姿勢で静止する魚は除く）。大きさはモデルの外接箱から
    if (FORMS[c.form] && m.mode !== 'vertical' && m.mode !== 'herp') m.body = fishBody(bb, c.len * scale);
    group.add(fish);
  }
}

export function updateLife(tank, time) {
  const group = lifeOf(tank);
  if (!group) return;
  if (schoolOn() || tank.userData.field) updateSchools(tank, time);
  const ctx = group.userData.ctx;
  // 遠くて画面で数ピクセルにしかならない個体は、泳ぎを計算せず描かない（tanks/tankLod.js）。全部がそうなら水槽ごと飛ばす
  const minL = lodMinSize(tank);
  ctx.maxL ??= group.children.reduce((a, f) => Math.max(a, f.userData.motion.L), 0);
  group.visible = ctx.maxL >= minL;
  if (!group.visible) return;
  const dt = ctx.last === null ? 0 : Math.min(0.1, Math.max(0, time - ctx.last));
  ctx.last = time;
  // 岩・海藻の配置が変わったら、巣や掴まる場所を選び直す（1秒ごとに確認）
  if (time - ctx.checked > 1) {
    ctx.checked = time;
    const sig = anchorSig(tank);
    if (sig !== ctx.sig) {
      ctx.sig = sig;
      ctx.anchors = lifeAnchors(tank);
      for (const fish of group.children) reanchor(fish.userData.motion, fish.userData.ctx ?? ctx);
    }
  }
  // 水の流れ（水槽の見た目。tanks/tankFlow.js）：うろつく・休む魚が上流を向き（lifeFace.js）、
  // 渓流魚の定位（lifeFlow.js の flowYaw）と、流れに頭を向ける種（チンアナゴなど）の向きも流れに合わせる
  const flow = tank.userData.flow;
  ctx.current0 ??= ctx.current;
  ctx.flowYaw = flow ? (flow.dir * Math.PI) / 180 + Math.PI : null;
  ctx.current = ctx.flowYaw ?? ctx.current0;
  for (const fish of group.children) {
    if (fish.userData.motion.L < minL) {
      fish.visible = false;
      continue;
    }
    stepMotion(fish, fish.userData.motion, fish.userData.ctx ?? ctx, dt, time);
    if (flow) faceFlow(fish, fish.userData.motion, flow, dt);
  }
  contact(group.children, ctx, dt); // 生き物どうしは触れ合っても食い込まない
  for (const fish of group.children) {
    const m = fish.userData.motion;
    if (m.L < minL) continue;
    surfaceSplash(tank, ctx, m, dt);
    if (m.whale) spout(tank, ctx, m, dt);
  }
  ctx.fx?.update(dt);
  // 発光する生き物：水槽のライトが消えている・暗いほど強く光る（光量は 0.2〜4.0）
  const light = tank.userData.look?.light;
  const dark = !light?.on ? 1 : Math.min(1, Math.max(0.12, (4.2 - light.intensity) / 4));
  for (const fish of group.children) {
    if (!fish.userData.glows) continue;
    const ph = fish.userData.motion?.phase ?? fish.id;
    fish.userData.uni.uGlow.value = dark * (0.78 + 0.22 * Math.sin(time * 1.6 + ph));
  }
}

/** しぶきを出す、水面からの高さ（体長の倍数）。これより低ければ、水面で揺れているだけとみなす */
const DROP_H = 0.08;

const DRIPS = 40; // 跳び上がったペンギンの体から落ちる滴（毎秒）

/** 潮吹き（保護区のクジラ・イルカ）：lifeSurface.js が m.blowN を増やすたびに1回 */
function spout(tank, ctx, m, dt) {
  if ((m.blowN ?? 0) === (m.blown ?? 0) || dt <= 0) return;
  m.blown = m.blowN;
  if (m.visible && m.ry > ctx.box.surf - m.L * 0.3) splashFx(tank, ctx).spout(m, (m.rx - m.px) / dt, (m.rz - m.pz) / dt);
}

/** しぶきの部品（最初に要るときに作る） */
function splashFx(tank, ctx) {
  if (!ctx.fx) {
    ctx.fx = new LeapFx(ctx.box.surf, (x, z) => insideXZ(ctx.box.whole ?? ctx.box, x, z, 0), !!ctx.schools);
    ctx.fx.group.name = FX;
    tank.add(ctx.fx.group);
  }
  return ctx.fx;
}

/**
 * 水面より上から水へ落ちたとき（跳躍の着水・飛び込み）に、しぶきを出す。水面を抜けて上がるときは、クジラ・シャチだけ小さめに出す。
 * ペンギンだけは、陸へ跳び上がるとき（hop）にも水を引き上げ、空中で体から滴を落とす。飛び込み（dive）は前寄りに大きめに立てる。
 * 水面に浮かんで暮らす種（ラッコ・カツオノエボシなど）には付けない
 */
function surfaceSplash(tank, ctx, m, dt) {
  const { surf, shallow } = ctx.box;
  if (dt <= 0) return;
  const vx = (m.rx - m.px) / dt;
  const vz = (m.rz - m.pz) / dt;
  const vy = Math.abs(m.ry - m.py) / dt;
  const sp = Math.hypot(vx, vz) || 1;
  const dive = m.mode === 'diver' && m.st === 'dive' && !shallow && m.visible;
  if (dive && !m.dipped && m.p > 0.5 && m.ry - surf < m.L * 0.3) {
    // 頭が水に触れた所（体の中心より前）
    m.dipped = true;
    splashFx(tank, ctx).splash(m.rx + (vx / sp) * m.L * 0.32, m.rz + (vz / sp) * m.L * 0.32, m.L, vy, { fx: (vx / sp) * 0.3, fz: (vz / sp) * 0.3, k: 0.6 });
  } else if (m.dipped && m.st !== 'dive') m.dipped = false;
  if (m.ry > surf) {
    m.peak = Math.max(m.peak ?? 0, m.ry - surf);
    if (m.L >= BIG && m.py <= surf && vy > m.L * 0.25 && m.visible && !shallow) splashFx(tank, ctx).splash(m.rx, m.rz, m.L, vy, { k: 0.5, up: 0.7 });
    if (m.mode !== 'diver' || m.st !== 'hop' || shallow || !m.visible) return;
    if (m.py <= surf) splashFx(tank, ctx).splash(m.rx, m.rz, m.L, vy, { fx: (vx / sp) * 0.5, fz: (vz / sp) * 0.5, k: 0.9, up: 1.1 });
    else if (Math.random() < DRIPS * dt) splashFx(tank, ctx).drip(m.rx, m.ry, m.rz, m.L, vx, vz);
    return;
  }
  const fell = (m.peak ?? 0) > m.L * DROP_H;
  m.peak = 0;
  if (!fell || !m.visible || shallow || m.beh.layer?.[0] >= AFLOAT) return; // 浅い水では跳ねない
  tank.userData.onSplash?.(m.rx, m.rz, m.L); // 保護区の海では、水面に泡の輪が残る（reserve/fieldNabura.js）
  splashFx(tank, ctx).splash(m.rx, m.rz, m.L, vy, dive ? { fx: (vx / sp) * 0.35, fz: (vz / sp) * 0.35, k: 1.1, up: 1.4 } : undefined);
}
