/**
 * プレー画面の動画のための演出：飼育員が、採れた魚を入れた水槽（タライ）を抱えて館内を歩き、水槽へ移す。
 * ゲームにこの場面は無い（漁から展示までの流れを絵で見せるために、録画のときだけ館内の場面へ足す）。
 * playRecord.mjs が開発サーバーのページで読み込み、window.__app（開発時だけある）を使って動かす。
 */
import * as THREE from 'three';
import { buildCreature } from '/src/expedition/creatureBuilder.js';
import { getCreature } from '/src/expedition/creatureData.js';
import { syncLife } from '/src/expedition/tankLife.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (a, b, x) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });

/** 飼育員（身長約1.65m）。fishId があれば腕を前に出してタライを抱える。null なら手ぶら（腕は呼ぶ側で付ける） */
export function buildKeeper(fishId) {
  const g = new THREE.Group();
  const leg = () => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.5, 2, 6), std(0x24303f));
    m.geometry.translate(0, -0.3, 0);
    m.position.y = 0.72;
    return m;
  };
  const legL = leg();
  const legR = leg();
  legL.position.x = -0.1;
  legR.position.x = 0.1;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.36, 3, 8), std(0x1f8fa8));
  body.scale.z = 0.7;
  body.position.y = 1.08;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), std(0xf2cda8));
  head.position.y = 1.52;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), std(0x16566b));
  cap.position.y = 1.55;
  const arm = (x) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.34, 2, 6), std(0x1f8fa8));
    m.rotation.x = -1.1;
    m.position.set(x, 1.12, -0.2);
    return m;
  };
  g.add(legL, legR, body, head, cap);
  if (!fishId) return { g, legL, legR };
  // タライ：青い箱に水、中に魚
  const tub = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.36), std(0x2f6fb0, { side: THREE.DoubleSide }));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.32), new THREE.MeshStandardMaterial({ color: 0x8fd3f0, transparent: true, opacity: 0.75, roughness: 0.2, depthWrite: false }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.1;
  tub.add(box, water);
  const c = getCreature(fishId);
  const fish = [0, 1, 2, 3].map((i) => {
    const f = buildCreature(c);
    f.scale.setScalar(0.2 / c.len);
    f.position.set(-0.14 + 0.09 * i, 0.15, (i % 2 ? 0.06 : -0.06));
    f.rotation.y = i % 2 ? 0.3 : Math.PI - 0.3;
    tub.add(f);
    return f;
  });
  tub.position.set(0, 1.05, -0.42);
  g.add(arm(-0.2), arm(0.2), tub);
  return { g, legL, legR, tub, fish };
}

/**
 * 飼育員が入口側から水槽まで歩き、魚を水槽へ移す。終わると水槽の寄りの絵で止まる。
 * @param {{ id?: string, n?: number, seconds?: number }} o 魚の id・匹数・全体の秒
 * @returns {Promise<void>} 終わったら解決
 */
export function carryIn({ id = 'masaba', n = 4, seconds = 11 } = {}) {
  const app = window.__app;
  const tank = [...app.manager.objects.values()].find((o) => o.userData.interior);
  const scene = app.sceneMgr.scene;
  const cam = app.cameraCtl.camera;
  const ctl = app.cameraCtl.controls;
  const T = tank.position;
  const top = T.y + tank.userData.interior.waterTop;
  const k = buildKeeper(id);
  scene.add(k.g);
  ctl.enabled = false;
  const from = new THREE.Vector3(T.x + 0.4, 0, T.z + 9);
  const to = new THREE.Vector3(T.x, 0, T.z + 0.75);
  const start = performance.now();
  let released = false;
  return new Promise((resolve) => {
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      const u = t / seconds;
      // 歩く（〜55%）→ 持ち上げて傾ける → 魚が水槽へ → 一歩下がる
      const w = smooth(0, 0.55, u);
      k.g.position.lerpVectors(from, to, w);
      k.g.position.z += 0.5 * smooth(0.86, 1, u);
      k.g.rotation.y = 0; // 奥（水槽）を向く
      const walking = u < 0.55 || u > 0.86;
      const sw = walking ? Math.sin(t * 9) * 0.5 : 0;
      k.legL.rotation.x = sw;
      k.legR.rotation.x = -sw;
      k.g.position.y = walking ? Math.abs(Math.sin(t * 9)) * 0.02 : 0;
      const lift = smooth(0.56, 0.66, u) * (1 - smooth(0.82, 0.9, u));
      k.tub.position.set(0, 1.05 + (top + 0.1 - 1.05) * lift * 0.9, -0.42 - 0.12 * lift);
      k.tub.rotation.x = -0.9 * smooth(0.64, 0.72, u) * (1 - smooth(0.8, 0.88, u));
      k.fish.forEach((f, i) => {
        const a = smooth(0.66 + 0.03 * i, 0.74 + 0.03 * i, u); // 1匹ずつ弧を描いて水槽へ
        f.position.z = (i % 2 ? 0.06 : -0.06) - 0.36 * a;
        f.position.y = 0.15 + 0.16 * Math.sin(a * Math.PI) - 0.1 * a;
        f.visible = a < 1;
        f.userData.uni.uTime.value = t * 3 + i;
      });
      if (!released && u > 0.74) {
        released = true;
        const list = (tank.userData.creatures ??= {});
        list[id] = (list[id] ?? 0) + n;
        syncLife(tank);
      }
      // カメラ：歩く飼育員を斜め前から追い、最後は水槽へ寄る
      const z = smooth(0.5, 0.72, u);
      const near = smooth(0.84, 1, u);
      const look = k.g.position.clone().add(new THREE.Vector3(0, 1.0, -0.4)).lerp(new THREE.Vector3(T.x, T.y + 0.2, T.z), z);
      const pos = k.g.position.clone().add(new THREE.Vector3(2.6, 1.9, 2.6)).lerp(new THREE.Vector3(T.x + 1.5, T.y + 0.75, T.z + 1.9), z).lerp(new THREE.Vector3(T.x + 0.35, T.y + 0.32, T.z + 1.15), near);
      cam.position.copy(pos);
      ctl.target.copy(look);
      cam.lookAt(look);
      if (u < 1) return requestAnimationFrame(tick);
      scene.remove(k.g);
      resolve();
    };
    tick();
  });
}

/** 水槽の寄りの絵のまま seconds 秒見せる（魚が泳ぐ） */
export const hold = (seconds) => new Promise((r) => setTimeout(r, seconds * 1000));

/** カメラ操作を戻す */
export function release() {
  window.__app.cameraCtl.controls.enabled = true;
}

/** いまある水槽を、水槽の画面で開く */
export function openTank() {
  const app = window.__app;
  app.openTank([...app.manager.objects.values()].find((o) => o.userData.interior));
}
