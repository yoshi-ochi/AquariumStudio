import * as THREE from 'three';

/**
 * 半陸生の生き物（ペンギン・水鳥・ラッコ）の姿勢。モデルは参考画像の姿勢で作ってあり（図鑑・写真の見た目はそのまま）、
 * 別の姿勢は「元の形からのずれ」を頂点に2つまで持たせて、シェーダー（creatureBuilder.js の uPose）で混ぜる。
 *   aPoseA … uPose.x の割合で足す（ペンギン：泳ぐ姿勢／水鳥：首を下ろして食べる／ラッコ：頭を伸ばして潜る）
 *   aPoseB … uPose.y の割合で足す（フラミンゴ：たたんだ脚を下ろして両脚で立つ／ウミウ：体を寝かせて水に浮く）
 *   aFin 6 翼（フリッパー）・7 左脚・8 右脚（足先は中心線をまたぐので、左右は位置でなく印で分ける）。aFinT は翼では肩からの距離、脚では付け根 0 → 足先 1。uPose.z が振れ幅、uPose.w が位相
 * メンダコ（uMode 9）は aPoseA が傘をすぼめた鐘の形で、ひれの羽ばたきは uTime で動く（creatureSoftMendako.js）。
 * サクラダンゴウオ（uMode 0）だけは、uPose.x の 0〜1 で A を通って B へ動く（creatureSoftLumpRest.js）。
 * ホッキョクグマ（uMode 10）の脚は、足ごとのずれ uFeet で動かす（lifeStep.js。左右・前後は頂点の位置で分ける）。
 * 使わない種は属性を持たない（WebGL の既定値 0 になり、形は変わらない）。
 */
export const LIMB = { WING: 6, LEG: 7, LEG_R: 8 };
/** uMode（creatureBuilder.js のシェーダー）。scuttle は stilt と同じで、足を左右（Z）へ踏み出す横歩きのカニ */
export const POSE_MODE = { penguin: 6, wader: 7, bear: 10, stilt: 7, scuttle: 7.25, otter: 8, dumbo: 9, flyer: 7.75 };

const _p = new THREE.Vector3();
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 部品 g の頂点を fn(p)（p を書き換える）で動かしたずれを、属性 name に記録する。面の向きをそろえる（creatureKit の wound）前でも後でもよい */
export function setPose(g, name, fn) {
  const pos = g.attributes.position;
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    _p.fromBufferAttribute(pos, i);
    const { x, y, z } = _p;
    fn(_p);
    out[i * 3] = _p.x - x;
    out[i * 3 + 1] = _p.y - y;
    out[i * 3 + 2] = _p.z - z;
  }
  g.setAttribute(name, new THREE.Float32BufferAttribute(out, 3));
  return g;
}

/** 翼・脚の印。weight(p) が aFinT */
export function tagLimb(g, kind, weight) {
  const pos = g.attributes.position;
  const t = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) t[i] = weight(_p.fromBufferAttribute(pos, i));
  g.setAttribute('aFin', new THREE.Float32BufferAttribute(new Float32Array(pos.count).fill(kind), 1));
  g.setAttribute('aFinT', new THREE.Float32BufferAttribute(t, 1));
  return g;
}

/** まとめる部品のどれかが姿勢を持つなら、無い部品を 0 で埋める（結合には属性がそろっている必要がある） */
export function ensurePose(list) {
  for (const name of ['aPoseA', 'aPoseB']) {
    if (!list.some((g) => g.attributes[name])) continue;
    for (const g of list) if (!g.attributes[name]) g.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  }
}

/** 横から見た面（XY）で、軸 (cx, cy) のまわりに a 回す（+ で前 +X が上 +Y へ） */
export function turnXY(p, cx, cy, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const dx = p.x - cx;
  const dy = p.y - cy;
  p.x = cx + dx * c - dy * s;
  p.y = cy + dx * s + dy * c;
}

/** 首を曲げる：w(p) が 0→1 になる所で、軸のまわりに a まで回す */
export const bendHead = (cx, cy, a, w) => (p) => turnXY(p, cx, cy, a * w(p));

/** 高さ y0→y1 で 0→1 */
export const rise = (y0, y1) => (p) => smooth(y0, y1, p.y);

const basisOf = (dir, wide) => {
  const d = new THREE.Vector3(...dir).normalize();
  const w = new THREE.Vector3(...wide);
  w.addScaledVector(d, -w.dot(d)).normalize();
  return [d, w, new THREE.Vector3().crossVectors(d, w)];
};

/**
 * 部品を別の置き方へ移す：付け根 a0・伸びる向き d0・幅の向き w0 の部品を、付け根 a1・向き d1・幅 w1 へ。k は長さの倍率
 */
export function reframe(a0, d0, w0, a1, d1, w1, k = 1) {
  const A = basisOf(d0, w0);
  const B = basisOf(d1, w1);
  const q = new THREE.Vector3();
  return (p) => {
    q.set(p.x - a0[0], p.y - a0[1], p.z - a0[2]);
    const t = [q.dot(A[0]) * k, q.dot(A[1]), q.dot(A[2])];
    p.set(...a1);
    B.forEach((v, i) => p.addScaledVector(v, t[i]));
  };
}

/** 同じ作り方で作った2つの部品の列（頂点の数と順が同じ）の差を、属性 name に記録する。fn は alt の頂点をさらに動かす */
export function diffPose(parts, alt, name, fn) {
  const q = new THREE.Vector3();
  parts.forEach((g, k) => {
    const to = alt[k].attributes.position;
    let i = 0;
    setPose(g, name, (p) => {
      q.fromBufferAttribute(to, i++);
      fn?.(q);
      p.copy(q);
    });
    alt[k].dispose();
  });
}
