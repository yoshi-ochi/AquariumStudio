import * as THREE from 'three';
import { mulberry32 } from '../tanks/random.js';
import { getCreature } from '../expedition/creatureData.js';
import { thumbKey } from '../core/thumbCache.js';
import { shotQueue } from './shotQueue.js';
import { parentPose } from './nurseryPose.js';
import { buildMother } from './pregnant.js';
import { H, clear, many, mat, moveBubbles } from './capsuleScene.js';

/** 妊娠・出産の段階の見せ方：カプセルには入れず、お腹の大きい親を1頭だけ大きく見せる（3D と一覧の画像） */
export const MOTHER_REV = 1; // お腹のふくらませ方（pregnant.js）を変えたら上げる（端末の画像を撮り直す合図）
const [LONG, TALL] = [1.5, 0.92]; // 見せる大きさ（前後・左右の長さと、高さ）
const BED = 0.05;
const box = new THREE.Box3();
const size = new THREE.Vector3();

const dispose = (o) => o.traverse((m) => {
  m.geometry?.dispose();
  m.material?.dispose();
  if (m.isInstancedMesh) m.dispose();
});

/** 妊娠中の親の画像の URL。まだ無ければ '' */
export const motherShot = shotQueue({
  key: (id) => `thumb:m:${id}:${MOTHER_REV}:${thumbKey('c', getCreature(id))}`,
  build: (id) => buildMother(id),
  dispose,
});

/** buildCapsule と同じ形の中身を返す */
export function buildMotherScene(job, deep) {
  const pose = parentPose(job.id);
  const dry = pose === 'dry';
  const ground = dry || pose === 'floor';
  const still = new THREE.Group();
  const turn = new THREE.Group();
  if (!dry) {
    // 水の色（奥の絵。生き物より先に描く）
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 56).scale(1.04, 0.74, 1), new THREE.MeshBasicMaterial({ color: deep ? 0x24598a : 0xa6e0f1, depthTest: false, depthWrite: false }));
    water.position.set(0, H / 2 - 0.09, 0);
    water.renderOrder = -3;
    still.add(water);
  }
  const mom = buildMother(job.id, job.stage ? 1 : 0.75); // 出産が近いほど大きい
  box.setFromObject(mom).getSize(size);
  mom.scale.setScalar(Math.min(LONG / Math.max(size.x, size.z), TALL / size.y));
  box.setFromObject(mom);
  const body = new THREE.Group(); // 体の真ん中を軸に回す
  mom.position.set(-(box.min.x + box.max.x) / 2, ground ? BED - box.min.y : -(box.min.y + box.max.y) / 2, -(box.min.z + box.max.z) / 2);
  const base = ground ? (dry ? -0.06 : -0.02) : H / 2 - 0.09;
  body.add(mom);
  turn.add(body);
  if (ground) {
    const half = Math.max(0.42, Math.min(0.78, box.getSize(size).x * 0.56));
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(half, half * 0.97, BED, 44), mat(0xd9c39a));
    bed.position.y = base + BED / 2;
    turn.add(bed);
  }
  const rand = mulberry32(job.seed);
  const drops = Array.from({ length: 8 }, () => ({ a: rand() * Math.PI * 2, r: 0.35 + rand() * 0.45, t: rand(), s: 0.01 + rand() * 0.014 }));
  const bubbles = dry ? null : many(new THREE.SphereGeometry(1, 10, 8), clear(0xffffff, 0.7), drops.map(() => [0, 0, 0, 1]));
  if (bubbles) still.add(bubbles);

  return {
    still, turn,
    update(time) {
      mom.userData.uni.uTime.value = time * 0.7; // ゆったり動く
      body.rotation.y = -0.42 + Math.sin(time * 0.3) * 0.16;
      body.position.y = base + (ground ? 0 : Math.sin(time * 0.6) * 0.02);
      if (bubbles) moveBubbles(bubbles, drops, time, 0.05, 0.85);
    },
    dispose: () => [still, turn].forEach(dispose),
  };
}
