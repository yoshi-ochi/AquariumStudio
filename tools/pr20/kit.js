/** PR 動画の共通の計算・カメラの動かし方（開発用）。 */
import * as THREE from 'three';

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (a, b, x) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;
export const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const ease = { inout: (k) => k * k * (3 - 2 * k), lin: (k) => k, out: (k) => 1 - (1 - k) ** 2 };

/** 決めた2点の間を動く。a・b：{ p: [x,y,z], t: [x,y,z], fov } */
export const dolly = (a, b, e = 'inout') => (u) => {
  const k = ease[e](u);
  return { p: mix3(a.p, b.p, k), t: mix3(a.t, b.t, k), fov: lerp(a.fov ?? 40, b.fov ?? a.fov ?? 40, k) };
};

/** 点の周りを回る。az は度（0 = +z 側＝正面） */
export const orbit = ({ c, r, az = [0, 30], y = [0, 0], fov = 40, look = [0, 0, 0], e = 'inout' }) => (u) => {
  const k = ease[e](u);
  const a = (lerp(az[0], az[1], k) * Math.PI) / 180;
  const R = Array.isArray(r) ? lerp(r[0], r[1], k) : r;
  const f = Array.isArray(fov) ? lerp(fov[0], fov[1], k) : fov;
  return { p: [c[0] + Math.sin(a) * R, c[1] + lerp(y[0], y[1], k), c[2] + Math.cos(a) * R], t: [c[0] + look[0], c[1] + look[1], c[2] + look[2]], fov: f };
};

const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();
/** 個体の中で、いま描かれている物か（鳥の、使っていないほうの形を除く） */
function shown(o, fish) {
  for (let p = o; p && p !== fish; p = p.parent) if (!p.visible) return false;
  return true;
}
/** 体を囲む箱（個体の座標。触手・ひげも含む） */
function bodyBox(fish) {
  const key = fish.userData.motion?.wingsOn ? 'prBoxFly' : 'prBox'; // 鳥は、立つ形と飛ぶ形で箱が違う
  if (fish.userData[key]) return fish.userData[key];
  fish.updateWorldMatrix(true, true);
  const inv = fish.matrixWorld.clone().invert();
  const box = new THREE.Box3();
  fish.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position || !shown(o, fish)) return;
    o.geometry.boundingBox ?? o.geometry.computeBoundingBox();
    box.union(o.geometry.boundingBox.clone().applyMatrix4(_m.multiplyMatrices(inv, o.matrixWorld)));
  });
  if (box.isEmpty()) return new THREE.Box3(new THREE.Vector3(-0.1, -0.1, -0.1), new THREE.Vector3(0.1, 0.1, 0.1)); // モデルの用意がまだ
  return (fish.userData[key] = box);
}
/** 体の真ん中と、箱の8つの角（世界座標） */
function bodyOf(fish) {
  const { min, max } = bodyBox(fish);
  fish.updateWorldMatrix(true, false);
  const c = [];
  for (let n = 0; n < 8; n++) c.push(new THREE.Vector3(n & 1 ? max.x : min.x, n & 2 ? max.y : min.y, n & 4 ? max.z : min.z).applyMatrix4(fish.matrixWorld));
  const mid = c.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(8);
  return { mid: [mid.x, mid.y, mid.z], c };
}
/** 注視点 t から向き dir（カメラの方向、長さ1）へ下がって撮るとき、体が画面に収まる最小の距離。字幕にかからないよう、上は狭める */
const _r = new THREE.Vector3();
const _u = new THREE.Vector3();
function fitDist(c, t, dir, fov, fill) {
  const th = Math.tan((fov * Math.PI) / 360);
  const tw = th * (9 / 16);
  const f = _v.set(-dir[0], -dir[1], -dir[2]);
  _r.crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  _u.crossVectors(_r, f);
  let D = 0;
  for (const p of c) {
    const q = p.clone().sub(new THREE.Vector3(...t));
    const z = q.dot(f);
    const up = q.dot(_u);
    D = Math.max(D, Math.abs(q.dot(_r)) / (tw * fill) - z, (up > 0 ? up / (th * 0.5) : -up / (th * 0.85)) - z);
  }
  return D;
}
/** 泳いでいる個体（種 id の i 番目）の体の真ん中の世界座標。いなければ null */
export function whereIs(tank, id, i = 0) {
  const fish = fishOf(tank, id, i);
  return fish ? bodyOf(fish).mid : null;
}
export function fishOf(tank, id, i = 0) {
  const life = tank.children.find((c) => c.name === 'life');
  return life?.children.filter((f) => f.userData.motion?.c.id === id)[i] ?? null;
}

const SEAWARD = (225 * Math.PI) / 180;
/**
 * 1匹を追う。az・el：被写体から見たカメラの向き（度）。rel が true なら泳ぐ向きを基準（0 = 正面、180 = 真後ろ、90 = 右横）。
 * lag：注視点の追い付く速さ（1/秒）。d：距離（m）か [始め, 終わり]。keep：カメラを収める箱 [x0,x1,y0,y1,z0,z1]
 * fill：体を画面の横幅のこの割合に収める（近すぎれば自動で下がる。0 なら下がらない）。pick(m, fish)：いちばん点の高い個体を選ぶ（i の代わり）
 * front：水槽の正面のガラス側（±49度）から撮る
 * sea：岸のある海で、カメラをいつも陸側に置いて沖を向ける（岸の坂を背景に入れない）
 */
export function follow({ id, i = 0, d = 3, az = 90, el = 8, rel = true, fov = 40, lag = 3, up = 0, keep = null, lead = 0, sea = false, under = false, front = false, fill = 0.92, pick = null }) {
  let s = null;
  let who = i;
  const at = (v, u) => (Array.isArray(v) ? lerp(v[0], v[1], u) : v);
  return (u, dt, ctx) => {
    if (!s) who = pick ? best(ctx.tank, id, pick) : typeof i === 'function' ? i(ctx) : i;
    const w = whereIs(ctx.tank, id, who) ?? [0, 1, 0];
    const air = s ? null : fishOf(ctx.tank, id, who)?.userData.motion; // 飛んでいる鳥は、はじめのコマから速さと向きを合わせる（画面の端から始めない）
    const now = fishOf(ctx.tank, id, who)?.userData.motion;
    if (now?.fly) [w[0], w[1], w[2]] = [w[0] + Math.cos(now.yaw) * now.v * dt, w[1] + now.fly.vy * dt, w[2] - Math.sin(now.yaw) * now.v * dt]; // カメラを決めたあとに1コマ進むぶん
    const way = air?.fly ? { v: [Math.cos(air.yaw) * air.v, air.fly.vy, -Math.sin(air.yaw) * air.v], h: air.yaw + Math.PI / 2 } : { v: [0, 0, 0], h: null };
    s ??= { t: [...w], last: [...w], ...way, n: 0 };
    const vx = w[0] - s.last[0];
    const vz = w[2] - s.last[2];
    // 遅れの補い：速さ ÷ lag のぶん先を狙う（一定の速さで泳ぐ相手が画面の真ん中に留まる）
    if (dt > 0 && s.n) s.v = mix3(s.v, w.map((x, n) => (x - s.last[n]) / dt), 1 - Math.exp(-4 * dt));
    s.last = [...w];
    if (Math.hypot(vx, vz) > 1e-5) {
      const h = Math.atan2(vx, vz);
      if (s.h == null) s.h = h;
      else {
        const dh = Math.atan2(Math.sin(h - s.h), Math.cos(h - s.h));
        s.h += dh * (1 - Math.exp(-0.8 * dt));
      }
    }
    if (s.n++) s.t = mix3(s.t, w.map((x, n) => x + s.v[n] / lag), 1 - Math.exp(-lag * dt));
    let a = (rel ? (s.h ?? 0) : 0) + (at(az, u) * Math.PI) / 180;
    // 陸（西と北）を背にして撮る／水槽の正面のガラス側から撮る
    const base = sea ? SEAWARD : front ? 0 : null;
    if (base != null) a = base + Math.atan(1.6 * Math.atan2(Math.sin(a - base), Math.cos(a - base))) * 0.62;
    const e = (at(el, u) * Math.PI) / 180;
    let D = at(d, u);
    const fish = fill && fishOf(ctx.tank, id, who);
    if (fish) {
      const need = fitDist(bodyOf(fish).c, w, [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], at(fov, u), fill);
      s.fit = s.fit == null ? need : Math.max(need * 0.96, lerp(s.fit, need, 1 - Math.exp(-0.9 * dt))); // 体の向きが変わっても、寄り引きは急がない
      D = Math.max(D, s.fit);
    }
    const p = [s.t[0] + Math.sin(a) * Math.cos(e) * D, s.t[1] + Math.sin(e) * D, s.t[2] + Math.cos(a) * Math.cos(e) * D];
    if (keep) for (let n = 0; n < 3; n++) p[n] = Math.min(keep[n * 2 + 1], Math.max(keep[n * 2], p[n]));
    // 海：潜っている相手を追うときは、カメラを水面より上へ出さない（under は相手が水面のそばへ来ても守る）
    if (ctx.stage) {
      const top = ctx.stage.waterAt(p[0], p[2], window.vt / 1000) - 0.9;
      if (under || w[1] < top - 0.3) p[1] = Math.min(p[1], top);
    }
    const L = (rel ? lead : 0);
    return { p, t: [s.t[0] + Math.sin(s.h ?? 0) * L, s.t[1] + up, s.t[2] + Math.cos(s.h ?? 0) * L], fov: at(fov, u) };
  };
}

/** 点 score(m, fish) がいちばん高い個体の番号 */
export function best(tank, id, score) {
  let [k, top] = [0, -Infinity];
  for (let i = 0, f; (f = fishOf(tank, id, i)); i++) {
    const v = score(f.userData.motion, f);
    if (v > top) [k, top] = [i, v];
  }
  return k;
}
/** 岸（西・北）からいちばん遠い個体／手前のガラスにいちばん近い個体 */
export const farOut = (m, f) => Math.min(f.position.x, f.position.z);
export const nearGlass = (m, f) => f.position.z;
/** 個体から向き az・el（度）の側の r m に、さえぎる物（岩など）が無いか */
export function inView(f, az, el, r) {
  const [a, e] = [(az * Math.PI) / 180, (el * Math.PI) / 180];
  const o = new THREE.Vector3(...bodyOf(f).mid);
  const ray = new THREE.Raycaster(o, new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), 0.05, r);
  const life = f.parent;
  return !ray.intersectObjects(life.parent.children.filter((c) => c !== life), true).some((h) => h.object.visible && !h.object.material.transparent);
}

/** 水の上から、跳び出す個体を撮る。カメラは水面から h の高さに置いたまま、相手の横を付いていく */
export function above({ id, i = 0, d = 20, az = 80, h = 2.5, fov = 50, lag = 1.6, up = 0 }) {
  let s = null;
  return (u, dt, ctx) => {
    const w = whereIs(ctx.tank, id, i) ?? [0, 1, 0];
    const surf = ctx.stage.waterAt(w[0], w[2], window.vt / 1000);
    const D = Array.isArray(d) ? lerp(d[0], d[1], u) : d;
    if (!s) {
      const m = fishOf(ctx.tank, id, i).userData.motion;
      // 進む向きは (cos yaw, -sin yaw)。左右のうち、ほかの個体が前に入らない側から撮る
      const others = ctx.tank.children.find((c) => c.name === 'life').children.filter((f) => f.userData.motion?.L > 3 && f.userData.motion !== m);
      const side = (sg) => {
        const a = Math.PI / 2 + m.yaw + (sg * az * Math.PI) / 180;
        const o = [Math.sin(a) * D, Math.cos(a) * D];
        return { o, room: Math.min(99, ...others.map((f) => Math.hypot(f.position.x - w[0] - o[0] * 0.7, f.position.z - w[2] - o[1] * 0.7))) };
      };
      const [l, r] = [side(1), side(-1)];
      s = { t: [w[0], w[2]], last: [w[0], w[2]], v: [0, 0], y: surf, o: (l.room > r.room ? l : r).o, d: D };
    }
    const k = 1 - Math.exp(-lag * dt);
    if (dt > 0) s.v = [0, 1].map((n) => lerp(s.v[n], (w[n * 2] - s.last[n]) / dt, 1 - Math.exp(-5 * dt)));
    s.last = [w[0], w[2]];
    s.t = [lerp(s.t[0], w[0] + s.v[0] / lag, k), lerp(s.t[1], w[2] + s.v[1] / lag, k)];
    s.y = lerp(s.y, Math.max(surf, w[1]), 1 - Math.exp(-2.5 * dt));
    return { p: [s.t[0] + (s.o[0] * D) / s.d, surf + h, s.t[1] + (s.o[1] * D) / s.d], t: [s.t[0], lerp(surf, s.y, 0.6) + up, s.t[1]], fov };
  };
}
/** 決めた所に立つ人が、泳ぐ個体を目で追う（水槽の外から）。i が 'near' なら、始めの立ち位置にいちばん近い個体 */
export function watch({ id, i = 0, p, fov = 60, lag = 1, mix = 1, home = null }) {
  let s = null;
  const near = (m, f) => -Math.hypot(f.position.x - p[0][0], f.position.z - p[0][2]);
  return (u, dt, ctx) => {
    if (i === 'near') i = best(ctx.tank, id, near);
    const w = whereIs(ctx.tank, id, i) ?? [0, 1, 0];
    const g = home ? mix3(home, w, mix) : w;
    s = s ? mix3(s, g, 1 - Math.exp(-lag * dt)) : g;
    return { p: mix3(p[0], p[1], u), t: s, fov };
  };
}

/** 群れ（インスタンス描画）の中心を追う。az は世界の向き */
export function followSchool({ n = 0, d = 12, az = [0, 40], el = 0, fov = 50, lag = 1.2, summary }) {
  let s = null;
  let last = null;
  const at = (v, u) => (Array.isArray(v) ? lerp(v[0], v[1], u) : v);
  return (u, dt, ctx) => {
    // 群れの並び順は変わるので、前のコマの場所にいちばん近い群れを追い続ける
    const all = ctx.schools();
    const g = last ? all.reduce((a, b) => (Math.hypot(b.x - last.x, b.y - last.y, b.z - last.z) < Math.hypot(a.x - last.x, a.y - last.y, a.z - last.z) ? b : a), all[0]) : all[n];
    if (g) last = { x: g.x, y: g.y, z: g.z };
    const w = g ? [g.x, g.y, g.z] : [0, 8, 0];
    s = s ? mix3(s, w, 1 - Math.exp(-lag * dt)) : w;
    const a = (at(az, u) * Math.PI) / 180;
    const e = (at(el, u) * Math.PI) / 180;
    const D = at(d, u);
    return { p: [s[0] + Math.sin(a) * Math.cos(e) * D, s[1] + Math.sin(e) * D, s[2] + Math.cos(a) * Math.cos(e) * D], t: s, fov: at(fov, u) };
  };
}

/** 群れのいちばん近くを泳ぐ個体を、群れを背にして撮る（az … 群れの正面から横へずらす角度） */
export function atSchool({ id, d = 9, az = 8, fov = 60, lag = 1.4 }) {
  let who = null;
  let c = null;
  let s = null;
  const at = (v, u) => (Array.isArray(v) ? lerp(v[0], v[1], u) : v);
  return (u, dt, ctx) => {
    const near = (p, g) => Math.hypot(p[0] - g.x, p[1] - g.y, p[2] - g.z) - (g.r ?? 0);
    const all = ctx.schools().filter((g) => g.n > 150 || g === ctx.schools()[0]);
    if (who == null) who = best(ctx.tank, id, (m, f) => -Math.min(...all.map((g) => near([f.position.x, f.position.y, f.position.z], g))));
    const w = whereIs(ctx.tank, id, who) ?? [0, 8, 0];
    const from = c ?? w;
    const g = all.reduce((a, b) => (near(from, b) < near(from, a) ? b : a), all[0]);
    c = c ? mix3(c, [g.x, g.y, g.z], 1 - Math.exp(-0.8 * dt)) : [g.x, g.y, g.z];
    s = s ? mix3(s, w, 1 - Math.exp(-lag * dt)) : w;
    // 群れ・個体・カメラを一直線に並べる（上下も）
    const a = Math.atan2(s[0] - c[0], s[2] - c[2]) + (at(az, u) * Math.PI) / 180;
    const [e, D] = [Math.max(-0.6, Math.min(0.6, Math.atan2(s[1] - c[1], Math.hypot(s[0] - c[0], s[2] - c[2])))), at(d, u)];
    const p = [s[0] + Math.sin(a) * Math.cos(e) * D, s[1] + Math.sin(e) * D, s[2] + Math.cos(a) * Math.cos(e) * D];
    if (ctx.stage) p[1] = Math.min(p[1], ctx.stage.waterAt(p[0], p[2], window.vt / 1000) - 0.9);
    return { p, t: s, fov: at(fov, u) };
  };
}

/** 種 id の個体の動きの状態（lifeMotion.js の m）の一覧 */
export const motions = (s, id) => (s.tank.children.find((c) => c.name === 'life')?.children ?? []).filter((f) => f.userData.motion?.c.id === id).map((f) => f.userData.motion);

/** 合図：周回する生き物に、ゲームにある行動（leap・loop・breathe・stand・spin など）を今すぐ始めさせる（イルカプールのショーと同じ合図） */
export function cue(s, id, i, type) {
  const m = motions(s, id)[i];
  if (m) Object.assign(m, { evWant: type, evT: 0 });
  if (m?.will) m.will.gap = 0;
}

/** 立っている人の目の高さから見上げ下げする固定カメラを、ゆっくり揺らす（手持ちの息づかい） */
export const breathe = (c, amp = 0.012) => (u, dt, ctx, lt) => {
  const v = c(u, dt, ctx, lt);
  return { ...v, p: [v.p[0] + Math.sin(lt * 0.7) * amp, v.p[1] + Math.sin(lt * 1.1 + 1) * amp * 0.7, v.p[2]] };
};

/** n コマだけ、描かずに進める（studio.js の until。on の合図が効くのを待つ） */
export const after = (n) => () => n-- <= 0;
/** 合図のあと、助走を始めるまで（描かずに進める条件。studio.js の until） */
export const running = (id, i, wait = 0) => {
  let n = -1; // wait … 助走を始めてから、さらに待つコマ数。-1 … 前の跳躍が終わるのを待っている
  return (s) => (motions(s, id)[i]?.ev?.plan ? n >= 0 && n++ >= wait : ((n = 0), false));
};

/** 個体の動きの状態を、ゲームにある別の状態へ進める（例：ラッコを食事の状態に） */
export const act = (s, id, i, state) => Object.assign(motions(s, id)[i] ?? {}, state);

/** 陸にいる個体がいちばん多く集まっている所 */
export function crowd(s, ids, r = 5) {
  const all = ids.flatMap((id) => motions(s, id)).filter((m) => m.st === 'ashore');
  let best = { n: 0, p: [0, 12, 0] };
  for (const m of all) {
    const near = all.filter((o) => Math.hypot(o.rx - m.rx, o.rz - m.rz) < r);
    if (near.length > best.n) best = { n: near.length, p: ['rx', 'ry', 'rz'].map((k) => near.reduce((a, o) => a + o[k], 0) / near.length) };
  }
  return best;
}
/** 群れの集まる所を、決めた所から撮る（最初に見つけた所のまま動かさない） */
export function crowdCam(ids, { d, az, el, up = 0.4, fov = 50, r = 5 }) {
  let o = null;
  return (u, dt, ctx, lt) => {
    o ??= orbitDeg({ c: crowd(ctx, ids, r).p, d, az, el, up, fov });
    return o(u);
  };
}
const orbitDeg = ({ c, d, az, el, up, fov }) => (u) => {
  const at = (v) => (Array.isArray(v) ? lerp(v[0], v[1], u) : v);
  const [a, e, D] = [(at(az) * Math.PI) / 180, (at(el) * Math.PI) / 180, at(d)];
  return { p: [c[0] + Math.sin(a) * Math.cos(e) * D, c[1] + up + Math.sin(e) * D, c[2] + Math.cos(a) * Math.cos(e) * D], t: [c[0], c[1] + up, c[2]], fov: at(fov) };
};
/** 撮る前に群れを陸へ集める条件（studio.js の until）：陸の仲間は留まらせ、泳いでいる仲間は陸へ上がりたくさせる。1か所に n 羽集まるまで */
export const gathered = (ids, n, r = 5) => (s) => {
  for (const m of ids.flatMap((id) => motions(s, id))) {
    if (m.st === 'ashore') Object.assign(m, { t: Infinity, bump: 0 }).need.stay = 0;
    else Object.assign(m.need, { cold: 1, tired: 1 });
  }
  return crowd(s, ids, r).n >= n;
};
/** 集まった群れを、水ぎわに近い順に飛び込ませる。先頭が1羽で跳び、少し置いて次々に続く（跳ぶ動きはゲームのまま） */
export function plunge(s, ids, { r = 5, lead = 1.3, gap = 0.22 } = {}) {
  const c = crowd(s, ids, r).p;
  const all = ids.flatMap((id) => motions(s, id)).filter((m) => m.st === 'ashore').sort((p, q) => p.spot.d - q.spot.d);
  const inside = all.filter((m) => Math.hypot(m.rx - c[0], m.rz - c[2]) < r);
  all.filter((m) => !inside.includes(m)).forEach((m, i) => (m.t = lead + 1 + (i % 9) * 0.5));
  inside.forEach((m, i) => (m.t = i ? lead + i * gap : 0));
}
