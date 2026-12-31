/**
 * お正月の特別編 のリール「ひつじ年の、葉っぱのヒツジ」（台本は docs/sns/newyear-01.md）のコマを作る。
 * テングモウミウシ（英名 leaf sheep）・ウサギモウミウシ・オオアリモウミウシを、ゲームと同じ「乗る相手」の海藻の上に置いて、1種ずつアップで映す。
 * 水槽と寄り方（ガラスの外から狭い画角）は slugMode.js と同じ。大きさは実物の比ではない（3種の体長をそろえる）。
 *
 * 撮り方：node tools/reel/capture.mjs newyear01.js <出力フォルダ> [--still 3,7,11] [--cover 24]
 */
import * as THREE from 'three';
import { CREATURES } from '/src/expedition/creatureData.js';
import { hostSeat } from '/src/flora/slugHostSpecs.js';
import { createStage, orbitCam, smooth, back, FPS } from './reelStage.js';
import { createBirth } from './reelBirth.js';
import { getLayout } from './reel01Layouts.js';

export { FPS };
export const DURATION = 25.5;
const TH = 1.9; // レイアウトを組んだ向き
const S = Math.sin(TH);
const C = Math.cos(TH);
const TELE = 11; // アップの画角（度）
const END = 21.4; // 終わりの場面に切り替わる秒
const SIZE = 0.1; // 映すときの体長（m）

const CAPTIONS = [
  [0.3, 2.4, 'あけまして\nおめでとうございます'],
  [2.5, 4.2, '今年は、ひつじ年'],
  [4.4, 5.7, 'テングモウミウシ'],
  [5.8, 8.6, '英名は「リーフシープ」\n葉っぱのヒツジ'],
  [8.7, 12.2, 'ヒツジに似た顔と\n葉のような背中が、名前の由来'],
  [12.9, 14.2, 'ウサギモウミウシ'],
  [14.3, 16.7, '触角が、うさぎの耳みたい'],
  [17.4, 18.8, 'オオアリモウミウシ'],
  [18.9, 21.2, '学名の由来は、黒いアリ'],
  [21.8, 25.2, 'ほしい生き物、コメントで募集中'],
];

// 3種：場所（画面の右 u・手前 v）、頭の向き ph（右から手前へ測る角度）、体の前後の傾き pitch、乗る所の砂からの高さ y
// cams：[秒, カメラの向き（正面から。＋で右へ回りこむ）, 仰角, 距離]。間はなめらかにつなぐ
const CAST = [
  { id: 'tengumo', host: 'host_avrainvillea', u: -0.17, v: 0.04, pitch: 0.05, y: 0.075, ph: 1.05, born: 0.2, birth: 1.6, from: 0, to: 12.1,
    cams: [[0, -0.42, 0.3, 1.5], [2.0, -0.4, 0.3, 1.1], [5.6, -0.25, 0.3, 1.02], [8.4, -0.05, 0.28, 0.98], [9.8, 0.36, 0.24, 0.8], [12.2, 0.5, 0.24, 0.76]] },
  { id: 'usagimo', host: 'host_avrainvillea', u: 0.02, v: -0.05, pitch: 0.0, y: 0.07, ph: 1.95, born: 11.9, birth: 1.2, from: 12.1, to: 16.7,
    cams: [[11.9, 0.4, 0.3, 1.15], [14.2, 0.2, 0.3, 0.98], [16.8, -0.2, 0.26, 0.82]] },
  { id: 'ooarimo', host: 'host_pseudochloro', u: 0.2, v: 0.05, pitch: 0.05, y: 0.04, ph: 1.2, born: 16.4, birth: 1.2, from: 16.7, to: 21.2,
    cams: [[16.4, -0.25, 0.44, 1.15], [18.8, -0.05, 0.44, 0.98], [21.3, 0.25, 0.4, 0.84]] },
];

const along = (keys, t) => {
  const n = keys.findIndex((k) => k[0] > t);
  if (n === 0) return keys[0];
  if (n < 0) return keys[keys.length - 1];
  const [a, b] = [keys[n - 1], keys[n]];
  const k = smooth(a[0], b[0], t);
  return a.map((x, i) => x + (b[i] - x) * k);
};

export function createReel({ cover = false } = {}) {
  const at = (u, v, y = 0) => new THREE.Vector3(u * C + v * S, y, -u * S + v * C);
  const base = getLayout('slug');
  // 手前の左右の岩（と上のサンゴ）は、寄ったときにウミウシの前へかぶるので抜く
  base.objects = base.objects.filter(([, , x, z]) => x * S + z * C < 0.05);
  const hosts = CAST.map((c, i) => {
    const p = at(c.u, c.v);
    return [0, c.host, p.x, p.z, { ry: 0, s: 1, seed: 3 + i, g: 0.2 }];
  });
  const stage = createStage({ tank: 'round', layoutObjects: { ...base, objects: [...base.objects, ...hosts] }, near: 0.12, duration: DURATION, captions: CAPTIONS, tagline: [22.2, 25.2] });
  const { tank, F } = stage;
  const inv = new THREE.Matrix4();
  const byId = new Map(CREATURES.map((c) => [c.id, c]));

  tank.updateMatrixWorld(true);
  inv.copy(tank.matrixWorld).invert();
  const items = tank.children.filter((o) => hostSeat(o, inv));
  const cast = CAST.map((c, i) => {
    // 海藻を、乗るウミウシの体長が SIZE になる大きさにし、頭が ph を向くように回す。葉の表がカメラから見えるよう、傾きは pitch まで起こす
    const item = items[i];
    let seat = hostSeat(item, inv);
    const redo = () => {
      item.updateMatrixWorld(true);
      seat = hostSeat(item, inv);
    };
    item.scale.multiplyScalar(SIZE / seat.u);
    const x = new THREE.Vector3(1, 0, 0).applyQuaternion(seat.q);
    item.rotation.y += TH - c.ph - Math.atan2(-x.z, x.x);
    redo();
    const nose = Math.asin(new THREE.Vector3(1, 0, 0).applyQuaternion(seat.q).y);
    item.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1).applyQuaternion(seat.q), c.pitch - nose));
    redo();
    item.position.add(at(c.u, c.v, F + c.y).sub(seat.o));
    redo();
    const o = stage.addCreature(c.id);
    const mid = seat.o.clone().add(new THREE.Vector3(0, 0.16 * seat.u, 0));
    const fx = createBirth({ n: 200, spread: 0.24, seed: 7 + 16 * i, at: mid, size: 0.02 });
    stage.scene.add(fx.group);
    return { ...c, o, fx, seat, mid, size: seat.u, len: byId.get(c.id).len };
  });

  // 終わりの場面：1枚の大きな葉に、3匹が並んでこちらを向く（ほかの海藻は隠す）
  const leaf = items[0];
  const close = { pos: leaf.position.clone(), scale: leaf.scale.clone() };
  const LAST = 1.9; // 葉の大きさの倍率
  const middle = at(0.02, 0.02, F + 0.12);
  const setLeaf = (last) => {
    leaf.scale.copy(close.scale).multiplyScalar(last ? LAST : 1);
    leaf.position.copy(close.pos);
    leaf.updateMatrixWorld(true);
    if (last) leaf.position.add(middle.clone().sub(hostSeat(leaf, inv).o));
    leaf.updateMatrixWorld(true);
    items[1].visible = items[2].visible = !last;
  };
  setLeaf(true);
  const ray = new THREE.Raycaster();
  const row = [[-0.062, 0.0, 1.3], [0.022, 0.035, 1.6], [0.104, 0.0, 1.9]].map(([u, v, ph]) => {
    ray.set(at(u, v, F + 0.6), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(leaf, true)[0];
    const p = hit?.point ?? at(u, v, F + 0.12);
    const n = hit ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
    if (n.y < 0) n.negate();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.lerp(new THREE.Vector3(0, 1, 0), 0.5).normalize());
    return { o: p, q: q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), TH - ph)), u: SIZE };
  });
  setLeaf(false);

  function update(t) {
    const last = !cover && t >= END;
    setLeaf(last);
    cast.forEach((c, i) => {
      const u = (t - c.born) / c.birth;
      c.fx.update(cover ? 2 : u, t);
      const k = cover ? 1 : smooth(0.78, 1.05, u);
      c.o.visible = k > 0;
      if (!c.o.visible) return;
      const { o: p, q, u: unit } = last ? row[i] : c.seat;
      // 海藻の上で、ほとんど動かずに首を振る（ゲームの lifePerch.js と同じ動き）
      const g = 1.6 * t + i * 2;
      c.o.position.copy(new THREE.Vector3(Math.sin(g * 0.3) * unit * 0.06, 0, 0).applyQuaternion(q).add(p));
      c.o.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(g * 0.45) * 0.12).premultiply(q));
      c.o.scale.setScalar(Math.max(1e-4, (c.size / c.len) * back(k)));
      c.o.userData.uni.uTime.value = t + i;
    });
  }

  const shot = (c, t) => {
    const [, cth, el, dist] = along(c.cams, t);
    return { ...orbitCam(c.mid, TH + cth, el, dist), fov: TELE };
  };
  const wide = (t) => ({ ...orbitCam(middle.clone().setY(F + 0.135), TH - 0.12 + 0.05 * (t - END), 0.3, 1.62 - 0.14 * smooth(END, DURATION, t)), fov: 17 });
  const blend = (a, b, k) => ({ pos: a.pos.clone().lerp(b.pos, k), target: a.target.clone().lerp(b.target, k), fov: a.fov + (b.fov - a.fov) * k });
  const view = (t) => {
    if (cover) {
      // 表紙：テングモウミウシの顔。題を上に置くので、体を下げて写す
      const c = cast[0];
      return { ...orbitCam(c.mid.clone().add(new THREE.Vector3(0, 0.034, 0)), TH + 0.36, 0.22, 0.95), fov: TELE };
    }
    if (t >= END) return wide(t);
    let v = shot(cast[0], t);
    v = blend(v, shot(cast[1], t), smooth(12.1, 13.1, t));
    return blend(v, shot(cast[2], t), smooth(16.7, 17.6, t));
  };
  const dip = (c, t) => 1 - 0.35 * smooth(c.born, c.born + 0.5, t) * (1 - smooth(c.born + c.birth - 0.3, c.born + c.birth + 0.6, t));
  const light = (t) => (cover ? 1 : (0.3 + 0.7 * smooth(1.8, 3.1, t)) * dip(cast[1], t) * dip(cast[2], t));
  return Object.assign(stage.run({ view, light, update }), { cast });
}
