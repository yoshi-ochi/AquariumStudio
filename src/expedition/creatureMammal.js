import * as THREE from 'three';

/**
 * 四足の哺乳類：骨格 → 筋肉 → 1枚の皮、の順に作った形（tools/mammal/ の道具が書き出した mammal/<id>.js）を読み込む。
 * 胴と脚を別の部品にして差し込まないので、肩・腰から脚までが継ぎ目なくつながる。作り方は docs/model/mammal.md。
 *   data … pos 点（全長 1 を 30000 とした整数）、tri 三角形、role 面の役（下の ROLE）、hollow くぼみの深さ（0〜1。筋肉の境や脇の陰）、kind・sway 脚の印（creaturePose.js の aFin・aFinT）
 *   colorOf(role, { x, y, z, n, h, hollow }) … 三角形の重心・外向きの法線・乱数（左右で同じ）から色を決める
 */
export const ROLE = { FUR: 0, BLACK: 1, EYE: 2, GLINT: 3, RIM: 4 };

const read = (s, Type) => new Type(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);

export function mammalSkin(data, colorOf) {
  const [pos, tri, role, kind, sway, hollow] = [read(data.pos, Int16Array), read(data.tri, Uint16Array), read(data.role, Uint8Array), read(data.kind, Uint8Array), read(data.sway, Uint8Array), read(data.hollow, Uint8Array)];
  const n = tri.length;
  const [P, C, F, T] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n), new Float32Array(n)];
  const col = new THREE.Color();
  const [a, b, c, m] = Array.from({ length: 4 }, () => new THREE.Vector3());
  for (let i = 0; i < n; i += 3) {
    [a, b, c].forEach((v, k) => v.fromArray(pos, tri[i + k] * 3).divideScalar(30000));
    m.copy(a).add(b).add(c).divideScalar(3);
    const normal = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    const r = Math.sin(m.x * 127.1 + m.y * 311.7 + Math.abs(m.z) * 74.7) * 43758.5453;
    col.set(colorOf(role[i / 3], { x: m.x, y: m.y, z: m.z, n: normal, h: r - Math.floor(r), hollow: hollow[i / 3] / 255 }));
    [a, b, c].forEach((v, k) => {
      v.toArray(P, (i + k) * 3);
      col.toArray(C, (i + k) * 3);
      F[i + k] = kind[tri[i + k]];
      T[i + k] = sway[tri[i + k]] / 255;
    });
  }
  const g = new THREE.BufferGeometry();
  for (const [name, arr, size] of [['position', P, 3], ['color', C, 3], ['aFin', F, 1], ['aFinT', T, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
  g.userData.wound = true; // 面はすべて外向き
  return g;
}
