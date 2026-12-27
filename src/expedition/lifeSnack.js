import * as THREE from 'three';
import { clamp, smooth } from './lifeKit.js';

/**
 * ラッコの食事：胸の上に置いた石へ、前足で持った二枚貝を打ちつけて割り、口へ運ぶ（図鑑の「お腹の上で貝を石で割って食べる」）。
 * 前足の上げ下げは uPose.y（creatureSoftOtter.js の aPoseB。1 で ARM だけ上がる）。貝は前足に、石は胸に付いて動く。
 */
export const ARM = { y: 0.1, x: 0.03 };
const HIT = 2.6; // 打つ速さ（回/秒）
const CYCLE = [3.4, 0.8, 5.2]; // 割る・のぞく・食べる（秒）
const ROUND = CYCLE.reduce((a, b) => a + b);

/** 食べ始めてから t 秒の、前足の高さ（0〜1）と、頭を貝へ寄せる量（0〜1） */
export function snackPose(t, ph) {
  const k = t % ROUND;
  if (k < CYCLE[0]) {
    // 振り上げて、速く打ちおろす
    const f = (k * HIT) % 1;
    return { lift: 0.62 * (f < 0.68 ? smooth(f / 0.68) : 1 - ((f - 0.68) / 0.32) ** 2), bow: 0 };
  }
  if (k < CYCLE[0] + CYCLE[1]) return { lift: 0.5 * smooth((k - CYCLE[0]) / CYCLE[1]), bow: 0.35 };
  const bite = Math.max(0, Math.sin(t * 7 + ph));
  return { lift: 0.82 + 0.12 * bite, bow: 0.5 + 0.5 * bite };
}

const LIGHT = new THREE.Vector3(0.25, 0.9, 0.35).normalize();
/** 面ごとに陰影を焼き込む（生き物の体と同じく、照明に左右されない） */
function bake(g, tone) {
  const geo = g.index ? g.toNonIndexed() : g;
  geo.computeVertexNormals();
  const { position: p, normal } = geo.attributes;
  const col = new Float32Array(p.count * 3);
  const [n, c] = [new THREE.Vector3(), new THREE.Color()];
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(normal, i);
    c.setHex(tone(Math.floor(i / 3))).multiplyScalar(0.72 + 0.34 * clamp(n.dot(LIGHT), -0.4, 1));
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

let KIT = null;
function kit() {
  if (KIT) return KIT;
  const shell = new THREE.SphereGeometry(0.03, 9, 6);
  shell.scale(1, 0.55, 1.12);
  const stone = new THREE.IcosahedronGeometry(0.036, 1);
  stone.scale(1.05, 0.42, 0.9);
  KIT = {
    shell: bake(shell, (i) => [0xd9c7a6, 0xc4ab84, 0xe6d8bd][i % 3]),
    stone: bake(stone, (i) => [0x6e7478, 0x7d8387, 0x62686c][(i * 7) % 3]),
    mat: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  };
  return KIT;
}

/** 貝と石を出し入れし、前足に合わせて動かす。m.snack が 1 のあいだだけ見える */
export function showSnack(fish, m) {
  let g = fish.userData.snack;
  if (!g) {
    if (!m.snack) return;
    const K = kit();
    g = fish.userData.snack = new THREE.Group();
    g.name = 'snack';
    g.add(new THREE.Mesh(K.shell, K.mat), new THREE.Mesh(K.stone, K.mat));
    g.children.forEach((o) => (o.raycast = () => {}));
    g.children[1].position.set(0.232, 0.071, 0);
    g.scale.setScalar(m.c.len);
    fish.add(g);
  }
  g.visible = !!m.snack;
  if (g.visible) g.children[0].position.set(0.238 + ARM.x * m.pose.b, 0.103 + ARM.y * m.pose.b, 0);
}
