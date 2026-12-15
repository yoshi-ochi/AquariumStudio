/**
 * 撮影用の館の水槽内レイアウトの道具（開発用。xTanks.js が使う）。ゲームで置ける物だけを、ゲームと同じ置き方で置く：
 *   ・岩は高さを指定して積める（tankManager.createInterior の y）。高さの関数に沿って積み、傾斜・丘・壁を作る
 *   ・サンゴ・海藻・水草は「付く点と面の向き」の列を持つ（flora/floraBuilder.js の growth.p）。岩の面へレイを落として点を決める
 *     （ゲームのブラシと同じ floraSurface.castSurface）ので、岩の傾斜の上に生える
 * 座標はすべて水槽ローカル（手前のガラスが +z）。
 */
import * as THREE from 'three';
import { getDef } from '/src/tanks/tankData.js';
import { specOf, encodeNormal, hexRing } from '/src/flora/floraBuilder.js';
import { surfaceTargets, castSurface } from '/src/flora/floraSurface.js';

const DOWN = new THREE.Vector3(0, -1, 0);
const TERRAIN_SHAPES = [0, 0, 1, 3, 4, 5]; // 丸い・平たい・ふたこぶ・張り出し・角ばった（縦長は塔にだけ使う）
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function scaper(manager, tank, rand) {
  const I = tank.userData.interior;
  let targets = null; // レイを当てる岩・流木（岩を足したら作り直す）
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const seed = () => 1 + Math.floor(rand() * 2 ** 30);
  const span = (a, b) => a + rand() * (b - a);
  const top = () => (I.waterTop ?? 3) + 0.6;

  /** 岩を1つ（y は底面の高さ。砂より下なら埋まる） */
  function rock(id, x, y, z, shape = pick(TERRAIN_SHAPES)) {
    targets = null;
    return manager.createInterior(tank, id, { x, y, z, rotY: rand() * 6.283, seed: seed(), shape });
  }

  /**
   * 高さの関数 h(x, z)（砂からの高さ m）に沿って岩を積む。表面の1層と、となりより高い分の下支えだけを置く（中は空洞）。
   * rocks：岩の id、rh：その岩の高さ、step：並べる間隔、fill：下へ積む間隔
   */
  function terrain(h, { x0, x1, z0, z1, step, rocks, rh, fill = rh * 0.7 }) {
    let n = 0;
    for (let x = x0; x <= x1 + 1e-6; x += step) {
      for (let z = z0; z <= z1 + 1e-6; z += step) {
        const px = x + (rand() - 0.5) * step * 0.45;
        const pz = z + (rand() - 0.5) * step * 0.45;
        const v = h(px, pz);
        if (v < rh * 0.3) continue;
        const low = Math.max(0, Math.min(h(px + step, pz), h(px - step, pz), h(px, pz + step), h(px, pz - step)));
        let y = I.floorY + v - rh;
        rock(pick(rocks), px, y, pz);
        n++;
        for (y -= fill; y > I.floorY + low - rh && y > I.floorY - rh * 0.6; y -= fill, n++) rock(pick(rocks), px + (rand() - 0.5) * step * 0.3, y, pz + (rand() - 0.5) * step * 0.3);
      }
    }
    return n;
  }

  /** 真上から落として当たる面（岩・流木の上面か砂）。{ p, n } */
  const drop = (x, z) => castSurface(tank, (targets ??= surfaceTargets(manager, tank)), new THREE.Vector3(x, top(), z), DOWN);
  /** 横から（向き dx, dz へ）進めて当たる面。岩の壁にヤギ・トサカを張り出させるのに使う */
  const face = (x, y, z, dx, dz) => castSurface(tank, (targets ??= surfaceTargets(manager, tank)), new THREE.Vector3(x, y, z), new THREE.Vector3(dx, 0, dz).normalize());

  /** 面の上に岩を足す（sink：岩の高さに対して埋める割合） */
  function rockOn(id, x, z, sink = 0.3, shape) {
    const hit = drop(x, z);
    return hit && rock(id, x, hit.p.y - getDef(id).size.h * sink, z, shape);
  }

  const sizeToS = (spec, size) => (spec.size && size != null ? clamp((size - spec.size[0]) / (spec.size[1] - spec.size[0])) : spec.s0);

  /** 固着点から育つ種（サンゴ・ソフトコーラル・イソギンチャク）を面に1つ。size は大きさ（m） */
  function grow(id, x, z, size, hit = drop(x, z)) {
    if (!hit) return null;
    const spec = specOf(getDef(id));
    return manager.createInterior(tank, id, { x: hit.p.x, y: hit.p.y, z: hit.p.z, rotY: 0, seed: seed(), growth: { p: [0, 0, 0, encodeNormal(hit.n)], s: sizeToS(spec, size) } });
  }
  /** 岩の壁の横向きの面に1つ（(x, y, z) から (dx, dz) の向きに探す） */
  const growOnFace = (id, x, y, z, dx, dz, size) => grow(id, x, z, size, face(x, y, z, dx, dz));

  /**
   * 面に広がる種（海藻・水草・被覆するサンゴ・玉石）を n 株。中心 (x, z) の周りに六角形に詰め、1株ずつ面へ落とす。
   * spread：間隔の倍率（1 でとなりと接する）、size：1株の高さ（m。高さを持つ種だけ）
   */
  function cover(id, x, z, n, { size, spread = 1, inside = () => true } = {}) {
    const spec = specOf(getDef(id));
    const c = drop(x, z);
    if (!c) return null;
    const p = [];
    for (const [dx, dz] of hexRing(Math.min(n, spec.max ?? 300), spec.gap * spread)) {
      const jx = x + dx + (rand() - 0.5) * spec.gap * spread * 0.5;
      const jz = z + dz + (rand() - 0.5) * spec.gap * spread * 0.5;
      if (!inside(jx, jz)) continue;
      const hit = drop(jx, jz);
      if (hit) p.push(Math.round((hit.p.x - c.p.x) * 1000), Math.round((hit.p.y - c.p.y) * 1000), Math.round((hit.p.z - c.p.z) * 1000), encodeNormal(hit.n));
    }
    if (p.length < 4) return null;
    return manager.createInterior(tank, id, { x: c.p.x, y: c.p.y, z: c.p.z, rotY: 0, seed: seed(), growth: { p, s: sizeToS(spec, size) } });
  }

  /** 流木などを面の上に置く */
  function setOn(id, x, z, { rotY = rand() * 6.283, sink = 0.04 } = {}) {
    const hit = drop(x, z);
    targets = null;
    return hit && manager.createInterior(tank, id, { x, y: hit.p.y - sink, z, rotY, seed: seed() });
  }

  return { I, rand, pick, span, rock, rockOn, terrain, drop, face, grow, growOnFace, cover, setOn };
}
