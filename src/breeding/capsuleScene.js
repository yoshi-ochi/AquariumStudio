import * as THREE from 'three';
import { mulberry32 } from '../tanks/random.js';
import { getCreature } from '../expedition/creatureData.js';
import { buildCreature } from '../expedition/creatureBuilder.js';
import { categoryOf } from '../expedition/speciesCategories.js';
import { modeOf } from './breedData.js';
import { nurseryPose, parentPose } from './nurseryPose.js';
import { fitSize, moveOne, placeOne } from './broodMotion.js';

/**
 * 3Dの育成カプセルの中身を作る（絵は capsule.js、描画は capsuleStage.js）。色と形は絵とそろえる。
 * 産卵・妊娠は親のペア、ふ化は卵（クラゲはストロビラ、産む種は親のまま）、保育は育てている数の幼体。
 */
export const R = 0.6; // 筒の半径
export const H = 0.96; // 筒の高さ
const IN = R - 0.05; // 生き物が動ける半径
const WATER = 0.76; // 水面の高さ
const BED = 0.07; // 敷材の厚さ
const TURN = Math.PI * 2;
/** 見せる大きさ（いちばん長い辺）。数が多いほど小さく */
const SHOW = [0, 0.56, 0.5, 0.43, 0.38, 0.34, 0.31];
const PAIR = 0.52;

const mat = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
const clear = (color, opacity, side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ color, opacity, side, transparent: true, depthWrite: false });

/** 角の丸い筒の断面（回して作る） */
function profile(r, top, round = 0.17) {
  const pts = [new THREE.Vector2(0.001, 0)];
  for (let i = 0; i <= 6; i++) pts.push(new THREE.Vector2(r - round + Math.sin((i / 12) * Math.PI) * round, round - Math.cos((i / 12) * Math.PI) * round));
  if (top < H) return [...pts, new THREE.Vector2(r, top)];
  for (let i = 0; i <= 6; i++) pts.push(new THREE.Vector2(r - round + Math.cos((i / 12) * Math.PI) * round, top - round + Math.sin((i / 12) * Math.PI) * round));
  return pts;
}

/** 入れ物（回さない）。back：生き物の後ろ、front：前のガラスと映り込み */
function jar(deep, dry) {
  const g = new THREE.Group();
  const add = (geo, m, y = 0, order = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.y = y;
    mesh.renderOrder = order;
    g.add(mesh);
    return mesh;
  };
  add(new THREE.LatheGeometry(profile(R, H), 40), clear(deep ? 0x1b3f63 : 0xc9eefa, 1, THREE.BackSide), 0, -3);
  if (!dry) {
    add(new THREE.CircleGeometry(R - 0.09, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: deep ? 0x2f6796 : 0x74c3dc }), 0.02);
    add(new THREE.LatheGeometry(profile(R - 0.005, WATER), 40), clear(deep ? 0x24598a : 0x8fd8ee, 1, THREE.BackSide), 0, -2);
    add(new THREE.CircleGeometry(R - 0.006, 40).rotateX(-Math.PI / 2), clear(deep ? 0x4c86b8 : 0xdff6fc, 0.45, THREE.DoubleSide), WATER, 3);
  }
  add(new THREE.LatheGeometry(profile(R + 0.012, H), 40), clear(deep ? 0x7fb6dd : 0xbfe9f6, 0.16, THREE.DoubleSide), 0, 5);
  add(new THREE.CylinderGeometry(R + 0.018, R + 0.018, 0.42, 6, 1, true, -0.62, 0.1), clear(0xffffff, 0.6, THREE.DoubleSide), 0.55, 6); // 映り込み
  add(new THREE.CylinderGeometry(R * 0.78, R * 0.8, 0.13, 40), mat(deep ? 0x6a4fb0 : 0x2f7aa3), H + 0.04);
  add(new THREE.CylinderGeometry(R * 0.97, R * 1.03, 0.17, 40), mat(deep ? 0x4b3787 : 0x1a4a6c), -0.09);
  add(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: 0x63d7e6 }), -0.09).position.z = R * 1.0;
  return g;
}

const M = new THREE.Matrix4();
/** 同じ形をまとめて描く。at：[x, y, z, 大きさ] の一覧 */
function many(geo, m, at) {
  const mesh = new THREE.InstancedMesh(geo, m, at.length);
  at.forEach(([x, y, z, s], i) => mesh.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, y, z)));
  mesh.frustumCulled = false;
  return mesh;
}

/** 水の中の卵のかたまり（透ける卵の中に目） */
function roe() {
  const at = [];
  const ring = (n, r, y) => { for (let i = 0; i < n; i++) at.push([Math.cos((i / n) * TURN + y * 9) * r, y, Math.sin((i / n) * TURN + y * 9) * r, 1]); };
  ring(9, 0.3, 0.13);
  ring(5, 0.16, 0.18);
  ring(5, 0.2, 0.32);
  at.push([0, 0.4, 0, 1.05]);
  const g = new THREE.Group();
  const shell = many(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshLambertMaterial({ color: 0xffc98a, transparent: true, opacity: 0.8, depthWrite: false }), at);
  shell.renderOrder = 1;
  g.add(shell, many(new THREE.SphereGeometry(0.036, 10, 8), mat(0x5a3a28), at.map(([x, y, z]) => [x * 1.09, y + 0.015, z * 1.09, 1])));
  return g;
}

/** 鳥・爬虫類の殻のある卵（敷材の上に、育てている数） */
function shells(n) {
  const r = n < 2 ? 0 : 0.1 + n * 0.02;
  return many(new THREE.SphereGeometry(0.11, 18, 14).scale(1, 1.28, 1), mat(0xf6efe0), Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TURN) * r, BED + 0.14, Math.sin((i / n) * TURN) * r, 1]));
}

/** ストロビラ：ポリプにくびれができて、エフィラが皿のように重なる */
function strobila(n) {
  const g = new THREE.Group();
  const geo = new THREE.LatheGeometry([[0.03, 0], [0.025, 0.12], ...Array.from({ length: 6 }, (_, i) => [[0.035, 0.15 + i * 0.05], [0.075 + i * 0.008, 0.18 + i * 0.05]]).flat(), [0.001, 0.46]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  g.add(many(geo, new THREE.MeshLambertMaterial({ color: 0xffd9bd, side: THREE.DoubleSide }), Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TURN) * 0.3, 0.01, Math.sin((i / n) * TURN) * 0.3, 0.85 + (i % 3) * 0.12])));
  return g;
}

/** 生き物の形は館内の3Dと共有なので、写しを使う（描画の仕組みが別で、片付けが互いに影響しないように）。近くで見る形だけ残す */
function ownShape(o, copies) {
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

/** J：幼体モデル（juvenile/index.js）。幼体の無い種は、絵と同じく親を小さく見せる。{ still 入れ物, turn 指で回す中身, update, dispose } */
export function buildCapsule(job, deep, J) {
  const c = getCreature(job.id);
  const kind = categoryOf(c);
  const eggs = job.stage === 1 && modeOf(job.id) !== 'live';
  const young = job.stage === 2;
  const own = young && J?.hasJuvenile(job.id);
  const laid = eggs && (kind === 'bird' || kind === 'reptile');
  const pose = own ? nurseryPose(job.id, J.juvenileData(job.id)) : parentPose(job.id);
  const dry = eggs ? laid : pose === 'dry';
  const still = jar(deep, dry);
  const turn = new THREE.Group();
  const list = [];
  const rand = mulberry32(job.seed);

  if (eggs) turn.add(laid ? shells(job.alive) : kind === 'jelly' ? strobila(job.alive) : roe());
  else {
    const n = young ? job.alive : 2;
    const copies = new Map();
    const area = { cx: 0, w: IN, d: IN, low: dry ? BED : 0.05, high: WATER - 0.03 };
    const first = rand() * TURN;
    const dir = rand() < 0.5 ? -1 : 1;
    for (let k = 0; k < n; k++) {
      const o = ownShape(own ? J.buildJuvenile(job.id) : buildCreature(c), copies);
      const show = young ? SHOW[Math.min(n, 6)] : PAIR;
      let fit = fitSize(o, () => show);
      // 底や敷材の上では、となりと重ならない大きさまで縮める
      if (n > 1 && (pose === 'floor' || pose === 'dry')) {
        const sin = 1.8 * Math.sin(Math.PI / n);
        const need = n < 3 ? fit.wide : 0.9 * Math.max(fit.wide, fit.len);
        const shrink = (IN * sin) / (need + fit.half * sin);
        if (shrink < 1) {
          o.scale.setScalar(1);
          fit = fitSize(o, () => show * shrink);
        }
      }
      list.push(placeOne(o, fit, { pose, area, slot: first / TURN + k / n, level: n > 1 ? 0.15 + (0.7 * k) / (n - 1) : 0.5, phase: first + (k * TURN) / n, dir }));
      turn.add(o);
    }
  }
  if (dry) {
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.02, R - 0.1, BED, 36), mat(0xd9c39a));
    bed.position.y = BED / 2 + 0.005;
    turn.add(bed);
  }
  const bubbles = dry ? null : many(new THREE.SphereGeometry(1, 10, 8), clear(0xffffff, 0.7), Array.from({ length: 9 }, () => [0, 0, 0, 1]));
  const drops = Array.from({ length: 9 }, () => ({ a: rand() * TURN, r: 0.1 + rand() * 0.4, t: rand(), s: 0.009 + rand() * 0.012 }));
  if (bubbles) turn.add(bubbles);

  return {
    still, turn,
    update(time) {
      for (const f of list) moveOne(f, time);
      if (eggs && !laid) turn.children[0].rotation.set(Math.sin(time * 0.8) * 0.03, 0, Math.cos(time * 0.6) * 0.03); // 水流でゆれる
      if (!bubbles) return;
      drops.forEach((d, i) => bubbles.setMatrixAt(i, M.makeScale(d.s, d.s, d.s).setPosition(Math.cos(d.a) * d.r, 0.05 + ((d.t + time * 0.12) % 1) * (WATER - 0.07), Math.sin(d.a) * d.r)));
      bubbles.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const g of [still, turn]) g.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose();
        if (m.isInstancedMesh) m.dispose();
      });
    },
  };
}
