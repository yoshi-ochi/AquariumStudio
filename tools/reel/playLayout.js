/**
 * プロモーション用の演出：飼育員が水槽の横に立ち、手で石を入れ、動かし、海藻を植える。
 * ゲームの操作画面ではない（実際は水槽内レイアウトの画面でタップして置く）。録画のときだけ館内の場面へ足す。
 * playRecord.mjs が開発サーバーのページで読み込み、window.__app（開発時だけある）を使って動かす。
 */
import * as THREE from 'three';
import { getDef } from '/src/tanks/tankData.js';
import { buildObject } from '/src/tanks/tankBuilder.js';
import { applyClip } from '/src/tanks/tankClip.js';
import { buildKeeper, smooth } from './playStage.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const skin = new THREE.MeshStandardMaterial({ color: 0xf2cda8, roughness: 0.8 });
const sleeve = new THREE.MeshStandardMaterial({ color: 0x1f8fa8, roughness: 0.8 });

/** 画面の文字やボタンと、未解放エリアの名札を隠して、3Dの絵だけにする */
export function cleanScreen() {
  const canvas = window.__app.sceneMgr.renderer.domElement;
  window.__app.sceneMgr.scene.traverse((o) => {
    if (!o.isSprite || o.material.depthTest) return;
    o.material.transparent = true;
    o.material.opacity = 0;
  });
  for (let e = canvas; e.parentElement; e = e.parentElement) {
    for (const s of e.parentElement.children) if (s !== e && !['SCRIPT', 'STYLE'].includes(s.tagName)) s.style.visibility = 'hidden';
  }
}

/** a から b へ伸びる腕の1節 */
function bone(mat, r) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, 1, 8), mat);
  m.userData.set = (a, b) => {
    const d = b.clone().sub(a);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.y = d.length();
    m.quaternion.setFromUnitVectors(UP, d.normalize());
  };
  return m;
}

// 置く物：[種類, 物の id, x, z, 倍率, 向き, seed]。x・z は水槽の中心からの m（60cm水槽）
const PLAN = [
  ['put', 'rock10', -0.15, 0.02, 1.3, 0.4, 1],
  ['put', 'rock10_dark', -0.04, -0.03, 1.0, 1.9, 2],
  ['put', 'rock10', 0.13, 0.0, 1.15, 2.8, 3],
  ['move', 1, -0.085, 0.055, 1.2], // 2つ目の石を手前へ寄せて回す
  ['put', 'kajime', -0.21, -0.07, 0.55, 0, 4],
  ['put', 'amamo', 0.2, -0.08, 0.5, 0.5, 5],
  ['put', 'hondawara', 0.04, -0.09, 0.48, 1.2, 6],
  ['put', 'amamo', -0.08, -0.1, 0.45, 2.0, 7],
];

/**
 * @param {{ step?: number, finale?: number }} o 1つ置くのにかける秒・最後に水槽へ寄る秒
 * @returns {Promise<void>} 終わったら解決（水槽の寄りの絵で止まる）
 */
export function layoutShow({ step = 2.5, finale = 5 } = {}) {
  const app = window.__app;
  const tank = [...app.manager.objects.values()].find((o) => o.userData.interior);
  const { floorY: fy, waterTop: wt, halfW: hw } = tank.userData.interior;
  const scene = app.sceneMgr.scene;
  const cam = app.cameraCtl.camera;
  const ctl = app.cameraCtl.controls;
  ctl.enabled = false;
  cleanScreen();
  const crowd = scene.getObjectByName('visitors'); // 来館者がカメラの前を横切るので、この場面では出さない

  // 水槽と同じ位置・向きの台。飼育員と腕はこの中（＝水槽の座標）で動かす
  const G = new THREE.Group();
  G.position.copy(tank.position);
  G.rotation.copy(tank.rotation);
  scene.add(G);
  const k = buildKeeper(null);
  const HOME = V(-hw - 0.3, -tank.position.y, -0.02);
  k.g.rotation.y = -Math.PI / 2 - 0.45; // 水槽のほうを向き、少しカメラ側へ開く
  const upper = bone(sleeve, 0.05);
  const fore = bone(skin, 0.036);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skin);
  G.add(k.g, upper, fore, hand);

  const REST = V(-hw - 0.06, wt + 0.2, 0.04);
  const items = [];
  PLAN.forEach((p) => {
    if (p[0] !== 'put') return items.push(null);
    const [, id, x, z, s, ry, seed] = p;
    const make = (clip) => {
      const o = buildObject(getDef(id), { seed });
      o.scale.setScalar(s);
      o.rotation.y = ry;
      o.position.set(x, fy, z);
      o.visible = false;
      tank.add(o);
      if (clip && tank.userData.clip) applyClip(o, tank.userData.clip);
      return o;
    };
    // 運ぶ間は水槽の外も通るので切り取らない物を見せ、置いたら水槽の中の物（ガラスで切り取る）に替える
    items.push({ carry: make(false), set: make(true), grip: getDef(id).flora ? 0.03 : 0.05 * s });
  });

  const start = performance.now();
  const total = PLAN.length * step;
  return new Promise((resolve) => {
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      const i = Math.min(PLAN.length - 1, Math.floor(t / step));
      const p = t < total ? (t - i * step) / step : 1;
      const act = PLAN[i];
      let h = REST.clone();
      if (act[0] === 'put') {
        const it = items[i];
        const over = V(act[2], wt + 0.12, act[3]);
        const down = V(act[2], fy + it.grip, act[3]);
        h = REST.clone().lerp(over, smooth(0.05, 0.38, p)).lerp(down, smooth(0.38, 0.68, p));
        if (p > 0.72) h = down.clone().lerp(over, smooth(0.72, 0.86, p)).lerp(REST, smooth(0.84, 1, p));
        const held = p < 0.7;
        it.carry.visible = held;
        it.set.visible = !held;
        it.carry.position.set(h.x, h.y - it.grip, h.z);
        it.carry.scale.setScalar(act[4] * smooth(0, 0.1, p));
      } else {
        const it = items[act[1]];
        const from = V(PLAN[act[1]][2], fy + it.grip, PLAN[act[1]][3]);
        const to = V(act[2], fy + it.grip, act[3]);
        const u = smooth(0.42, 0.72, p);
        const at = from.clone().lerp(to, u);
        const over = at.clone().setY(wt + 0.12);
        h = REST.clone().lerp(from.clone().setY(wt + 0.12), smooth(0.03, 0.22, p)).lerp(at, smooth(0.2, 0.4, p));
        if (p > 0.76) h = at.clone().lerp(over, smooth(0.76, 0.88, p)).lerp(REST, smooth(0.86, 1, p));
        it.set.position.set(at.x, fy, at.z);
        it.set.rotation.y = PLAN[act[1]][5] + act[4] * u;
      }
      for (let j = 0; j < i; j++) if (items[j]) { items[j].carry.visible = false; items[j].set.visible = true; }

      // 終わったら一歩下がって腕を下ろす
      const end = smooth(total, total + 1.4, t);
      k.g.position.copy(HOME).add(V(0.35 * h.x - 0.75 * end, 0, 0));
      const sh = k.g.position.clone().add(V(0.2, 1.3, 0.1));
      h.lerp(sh.clone().add(V(0.02, -0.5, 0.06)), end);
      if (crowd) crowd.scale.setScalar(0.0001); // visible はゲームが毎コマ戻すので、縮めて消す
      const el = sh.clone().lerp(h, 0.5).add(V(-0.1, 0.1 * (1 - end), 0.08));
      upper.userData.set(sh, el);
      fore.userData.set(el, h);
      hand.position.copy(h);
      k.g.rotation.z = 0;

      // カメラ：飼育員と水槽を斜め前から → 最後は水槽へ寄る
      const near = smooth(total + 0.3, total + 2.6, t);
      const look = V(-0.2, wt + 0.13, 0).lerp(V(0, (fy + wt) / 2 + 0.01, 0), near);
      const pos = V(0.2, wt + 0.42, 1.55).lerp(V(0.14, (fy + wt) / 2 + 0.1, 0.98), near);
      G.updateMatrixWorld(true);
      cam.position.copy(G.localToWorld(pos));
      const L = G.localToWorld(look);
      ctl.target.copy(L);
      cam.lookAt(L);
      if (t < total + finale) return requestAnimationFrame(tick);
      for (const it of items) if (it) tank.remove(it.carry);
      resolve();
    };
    tick();
  });
}
