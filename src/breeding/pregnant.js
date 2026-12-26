import * as THREE from 'three';
import { getCreature } from '../expedition/creatureData.js';
import { buildCreature } from '../expedition/creatureBuilder.js';

/**
 * 妊娠中の親のモデル。成体の形の写しを使い、お腹だけをふくらませる（ひれ・脚の長さと、足の裏の高さは変えない）。
 * 位置と大きさは全長1に対する比（頭 +X、上 Y）。
 *   at お腹の中心 / s 前後の広がり / w 横・d 腹側へのふくらみ（その場所の体の半幅・腹の深さに対する割合） / disc エイの円盤（上下に [高さ, 横の広がり]）
 *   up 立った体（中心は高さ、腹は前 +X） / eggs 尾の下に付ける卵 [前の端, 後ろの端, 半径, 色]
 *   cut [x0, x1, y0, y1] オスだけの部品（角・牙）を外す範囲 / nose [x, 倍率] x から先を縮める（オスの大きな鼻）
 */
const SHARK = { at: 0.06, s: 0.17, w: 0.42, d: 0.75 };
const FISH = { at: 0.08, s: 0.15, w: 0.75, d: 0.45 };
const CETACEAN = { at: -0.06, s: 0.19, w: 0.36, d: 0.58 };
const SEAL = { at: -0.08, s: 0.18, w: 0.42, d: 0.55 };
const LAND = { at: -0.1, s: 0.15, w: 0.5, d: 0.6 };
const RAY = { at: 0.02, s: 0.15, disc: [0.042, 0.1] };
/** 前後の位置などが決まりと違う種。タツノオトシゴはオスの育児のう、シードラゴンはオスの尾の下、カミソリウオ類はメスの腹びれの袋で卵を守る */
const SPEC = {
  tatsu: { up: true, at: -0.17, s: 0.1, w: 0.9, d: 0.95 },
  bigbelly: { up: true, at: -0.03, s: 0.1, w: 1.1, d: 1.5 },
  weedysea: { eggs: [-0.12, -0.3, 0.009, 0xd8587a] },
  leafysea: { eggs: [-0.12, -0.225, 0.009, 0xe07a8c] },
  kamisoriuo: { at: -0.1, s: 0.09, w: 1.6, d: 0.3 },
  nishikifuuraiuo: { at: -0.02, s: 0.09, w: 1.6, d: 0.3 },
  manta: { ...RAY, at: 0.06 }, nanyoumanta: { ...RAY, at: 0.06 },
  ikkaku: { ...CETACEAN, cut: [0.5, 9, -9, 9] },
  sitatunga: { ...LAND, cut: [0.2, 0.6, 0.79, 9] },
  tenguzaru: { ...LAND, at: -0.02, s: 0.12, nose: [0.31, 0.45] },
  lesserpanda: { ...LAND, at: -0.06 }, hokkyokugitsune: { ...LAND, at: 0.02, s: 0.12 }, meerkat: { ...LAND, at: -0.1, s: 0.11 }, waokitsunezaru: { ...LAND, at: -0.1, s: 0.1 }, parmawallaby: { ...LAND, at: -0.13, s: 0.1 },
};
for (const id of ['ashika', 'todo', 'minamiottosei', 'otaria', 'seiuchi', 'gomafuazarashi', 'kurakakeazarashi', 'weddellseal', 'tategotoazarashi', 'wamonazarashi', 'baikalazarashi', 'rakko', 'jugon', 'manatee', 'amazonmanatee', 'africanmanatee']) SPEC[id] = SEAL;

const BY_FORM = { shark: SHARK, hammer: SHARK, ray: RAY, whale: CETACEAN, grouper: FISH, beast: LAND, seahorse: FISH };
const specOf = (c, legs) => SPEC[c.id] ?? (legs ? LAND : BY_FORM[c.form] ?? FISH);

const q = (l, k) => l.sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * k))] ?? 0;
const ease = (u) => (u >= 1 ? 1 : u <= 0 ? 0 : u * (1.5 - 0.5 * u * u));

/** 体の軸 ia の位置 t で切った断面の点（ひれは除く） */
function slice(geo, t, ia) {
  const [P, F, I] = [geo.attributes.position, geo.attributes.aFin, geo.index];
  const n = I ? I.count : P.count;
  const p = (i) => { const k = I ? I.getX(i) : i; return [P.getX(k), P.getY(k), P.getZ(k)]; };
  const out = [];
  for (let i = 0; i < n; i += 3) {
    const kind = F ? F.getX(I ? I.getX(i) : i) : 0;
    if (kind > 0 && kind < 7) continue;
    const v = [p(i), p(i + 1), p(i + 2)];
    for (let k = 0; k < 3; k++) {
      const [a, b] = [v[k], v[(k + 1) % 3]];
      if ((a[ia] - t) * (b[ia] - t) > 0 || a[ia] === b[ia]) continue;
      const u = (t - a[ia]) / (b[ia] - a[ia]);
      out.push(a.map((x, j) => x + (b[j] - x) * u));
    }
  }
  return out;
}

/** 角・牙を外し（面をつぶす）、鼻を縮める */
function trim(geo, S) {
  const [P, I] = [geo.attributes.position, geo.index];
  if (S.nose) for (let i = 0; i < P.count; i++) if (P.getX(i) > S.nose[0]) P.setX(i, S.nose[0] + (P.getX(i) - S.nose[0]) * S.nose[1]);
  if (!S.cut || I) return;
  const [x0, x1, y0, y1] = S.cut;
  const cut = slice(geo, S.at, 0);
  const core = [S.at, q(cut.map((p) => p[1]), 0.5), 0]; // 見えない体の中へ集める
  for (let i = 0; i < P.count; i += 3) if ([0, 1, 2].every((k) => P.getX(i + k) > x0 && P.getX(i + k) < x1 && P.getY(i + k) > y0 && P.getY(i + k) < y1)) for (let k = 0; k < 3; k++) P.setXYZ(i + k, ...core);
}

/** 尾の下に並べた卵（シードラゴン） */
function clutch(body, [t0, t1, r, color], scale) {
  const at = [];
  for (let i = 0; i < 15; i++) {
    const t = t0 + ((t1 - t0) * i) / 14;
    const cut = slice(body, t, 0).filter((p) => Math.abs(p[2]) < 0.03);
    if (!cut.length) continue;
    const mid = q(cut.map((p) => p[1]), 0.5);
    const near = cut.filter((p) => Math.abs(p[1] - mid) < 0.05);
    const low = Math.min(...near.map((p) => p[1]));
    for (const a of i % 2 ? [-1, 0, 1] : [-0.5, 0.5]) at.push([t, low + r * (0.1 + a * a * 0.9), a * r * 1.6]);
  }
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshLambertMaterial({ color }), at.length);
  at.forEach((p, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(...p)));
  mesh.scale.setScalar(scale);
  return mesh;
}

/** ふくらみの大きさ（0〜1）amount で、頂点を動かす関数を作る */
function swell(geo, S, amount) {
  const [ia, id, sg] = S.up ? [1, 0, 1] : [0, 1, -1]; // 体の軸・腹の向き
  if (S.disc) {
    const [h, wide] = S.disc;
    return (v) => {
      const w = Math.exp(-(((v[0] - S.at) / S.s) ** 2) - (v[2] / wide) ** 2) * amount;
      v[1] += (v[1] >= 0 ? 0.8 : -1) * h * w * ease(Math.abs(v[1]) / 0.012);
    };
  }
  const ds = slice(geo, S.at, ia).map((p) => [p[id] * sg, Math.abs(p[2])]); // お腹の中心の輪切り
  const half = q(ds.map((e) => e[1]), 0.92);
  const mid = q(ds.filter((e) => e[1] > half * 0.75).map((e) => e[0]), 0.5); // いちばん太い所の高さ
  const low = q(ds.filter((e) => e[1] < half * 0.4).map((e) => e[0]), 0.98); // 腹の下端（脚は体の外側にあるので、真ん中だけを見る）
  const deep = Math.max(half * 0.5, low - mid);
  const feet = S.legs ? low + 0.6 * Math.max(0.02, -low) : null; // 四つ足：ここより下は動かさない（床は y = 0）
  return (v) => {
    const d = v[id] * sg;
    let w = Math.exp(-(((v[ia] - S.at) / S.s) ** 2)) * amount;
    if (feet != null) w *= 1 - ease((d - low) / (feet - low));
    v[2] += Math.sign(v[2]) * S.w * half * w * ease(Math.abs(v[2]) / half) * (d < mid ? 1 - 0.55 * ease((mid - d) / deep) : 1);
    v[id] += sg * S.d * deep * w * ease((d - mid + deep * 0.15) / deep);
  };
}

/** 色には陰影が焼き込んであるので、向きが変わった面の明るさも合わせる */
function bend(g, move) {
  const [P, K] = [g.attributes.position, g.attributes.color];
  const I = g.index;
  const n = I ? I.count : P.count;
  const at = (i) => (I ? I.getX(i) : i);
  const up = () => {
    const out = new Float32Array(P.count);
    const len = new Float32Array(P.count);
    const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < n; i += 3) {
      const t = [at(i), at(i + 1), at(i + 2)];
      a.fromBufferAttribute(P, t[0]);
      b.fromBufferAttribute(P, t[1]).sub(a);
      c.fromBufferAttribute(P, t[2]).sub(a);
      b.cross(c);
      const m = b.length();
      const s = b.y * Math.sign(b.z * a.z || 1); // 外向きの面として見る
      for (const k of t) { out[k] += s; len[k] += m; }
    }
    return out.map((y, k) => (len[k] ? y / len[k] : 0));
  };
  const before = up();
  const v = [0, 0, 0];
  for (let i = 0; i < P.count; i++) {
    v[0] = P.getX(i); v[1] = P.getY(i); v[2] = P.getZ(i);
    move(v);
    P.setXYZ(i, ...v);
  }
  const after = up();
  if (K) for (let i = 0; i < K.count; i++) { const k = 1 + 0.4 * (after[i] - before[i]); if (Math.abs(k - 1) > 0.004) K.setXYZ(i, K.getX(i) * k, K.getY(i) * k, K.getZ(i) * k); }
  P.needsUpdate = true;
}

/** 生き物の形は館内の3Dと共有なので、写しを使う（描画の仕組みが別で、片付けが互いに影響しないように）。近くで見る形だけ残す */
export function ownShape(o, copies = new Map()) {
  const lod = o.userData.lod;
  if (lod) {
    lod.autoUpdate = false;
    lod.levels.forEach((l, i) => (l.object.visible = !i));
    for (const l of lod.levels.slice(1)) lod.remove(l.object);
  }
  o.traverse((m) => {
    if (!m.geometry) return;
    if (!copies.has(m.geometry)) copies.set(m.geometry, m.geometry.clone());
    m.geometry = copies.get(m.geometry);
  });
  return o;
}

/** 妊娠中の親（buildCreature と同じ形の Group。形は写しなので、使い終わったら捨てる）。amount：お腹の大きさ 0〜1 */
export function buildMother(id, amount = 1) {
  const c = getCreature(id);
  const o = ownShape(buildCreature(c));
  const meshes = [];
  o.traverse((m) => m.geometry && meshes.push(m));
  const body = meshes[0].geometry;
  const legs = body.attributes.aFin?.getX(0) >= 7; // 四つ足の形は全部の頂点に脚の印が付く
  const S = { ...specOf(c, legs), ...(legs && { legs: true }) };
  for (const m of meshes) trim(m.geometry, S);
  if (S.eggs) o.add(clutch(body, S.eggs, c.len));
  if (S.w || S.disc) {
    const move = swell(body, S, amount);
    for (const m of meshes) bend(m.geometry, move);
  }
  return o;
}
