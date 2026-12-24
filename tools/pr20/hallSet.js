/**
 * 館内の舞台（開発用）。見本の水族館（samples/showcase.json）の広い展示室2つを、いまの間取りの別館 3F・4F に置き、閉館後の明るさにして歩く。
 * 描画・更新はゲームの frame() をそのまま1コマずつ呼ぶ（studio.js の play は、この舞台では自分で描かない）。セーブはどこにも書かない。
 */
import * as THREE from 'three';
import { readLayoutFile } from '/src/io/layoutIO.js';
import { MATERIALS } from '/src/tanks/materials.js';
import { BUILDING_VERSION } from '/src/building/blueprint.js';
import { wingCenter } from '/src/building/exterior.js';
import { CREATURE_RESET } from '/src/online/betaReset.js';

const DARK = { floor: '#10161f', wall: '#0f1520' };
const NIGHT = 0x04070d;
/** 見せ場の大きな円柱に入れる生き物（ほかの水槽は見本のまま） */
const STOCK = { cx_cylinder_800_600_800: { shirowani: 1, manta: 1, aoumigame: 2, madaraotobi: 3, gingame: 40 }, cx_cylinder_400_400_400: { mizukurage: 50 } };
/** 見本の階 → 置く階（別館 4F・3F） */
const FLOOR = { 10: 13, 11: 12 };

export async function makeHall({ dim = 0.22, glow = 0.55 } = {}) {
  const app = window.__app;
  const { sceneMgr, manager, room, views } = app;
  const { scene, camera } = sceneMgr;
  const controls = app.cameraCtl.controls;
  const data = await readLayoutFile(new File([await (await fetch('/samples/showcase.json')).text()], 'showcase.json'));
  // 見本は古い版の間取り（10F・11F が原点の周り）なので、2部屋だけを別館の位置へ移す
  const at = wingCenter();
  data.creatureReset = CREATURE_RESET; // 印がないと、古いセーブとして生き物が外される
  const now = Date.now();
  data.objects = data.objects.filter((o) => FLOOR[o.floor] && !/cafe|Shop/i.test(o.defId)).map((o) => ({ ...o, floor: FLOOR[o.floor], x: o.x + at.x, z: o.z + at.z, ...(STOCK[o.defId] && { creatures: STOCK[o.defId] }), clean: { last: now }, care: { ...o.care, fed: now } }));
  data.room.building = BUILDING_VERSION;
  data.room.unlocked = [...new Set([...data.room.unlocked, 'wing1', 'wing2', 'wing3', 'wing4'])];
  data.room.walls = null;
  data.room.lights = [];
  data.room.floor = { type: 'solid', color: DARK.floor };
  data.room.wall = { ...data.room.wall, color: DARK.wall };
  data.room.zoneLook = Object.fromEntries((data.room.unlocked ?? []).map((id) => [id, { floor: DARK.floor, wall: DARK.wall, ceiling: '#070b12' }]));
  data.room.ceiling = { color: '#070b12' };
  data.room.wallLook = [];
  app.setManual(true);
  app.applySnapshot(data);
  await new Promise((r) => setTimeout(r, 2500));
  for (const t of manager.tanks) if (t.userData.interior?.shape === 'box') manager.setTankLook(t, { frame: false });
  scene.traverse((o) => o.isLight && (o.intensity *= dim));
  // 館の照明を落としたあと、水槽の照明だけを点ける（光量は水深×0.4）
  for (const t of manager.tanks) {
    const h = t.userData.interior.waterTop;
    manager.setTankLook(t, { light: { on: true, type: 'rim', color: '#9fd0ff', intensity: Math.min(4, h * 0.4) } });
  }
  MATERIALS.water.emissive.setHex(0x0b5ed7);
  MATERIALS.water.emissiveIntensity = glow;
  room.grass.visible = false;
  const crowd = app.life.crowd;
  crowd.setVisible = () => (crowd.group.visible = false); // 閉館後なので来館者はいない
  Object.assign(controls, { enableDamping: false, minDistance: 0.01, maxDistance: 2000, maxPolarAngle: Math.PI });
  const render = () => {
    camera.clearViewOffset(); // 編集パネルを避けるずらしは使わない
    camera.updateProjectionMatrix();
    sceneMgr.renderer.shadowMap.needsUpdate = true;
    sceneMgr.renderer.render(scene, camera); // UI に隠れる帯も含めて全部描く
  };
  let floor = null;
  let skipped = 0;
  return {
    kind: 'hall', scene, app, selfDraw: true, at,
    go(from) {
      const n = FLOOR[from];
      views.setMode('floor');
      if (n !== app.economy.floor) views.goFloor(n);
      views.tween = null;
      views.slide = 0;
      floor = n;
    },
    step(time, dt, cam, renderer, draw) {
      if (!draw && skipped++ % 15) return; // 試し撮りで描かないコマは間引く（館の更新は重い）
      const t = cam.userData.target ?? [0, 1.5, 0];
      views.tween = null;
      views.slide = 0;
      scene.background = new THREE.Color(NIGHT);
      scene.fog?.color.setHex(NIGHT);
      camera.aspect = cam.aspect;
      camera.fov = cam.fov;
      camera.position.copy(cam.position);
      controls.target.set(...t);
      camera.lookAt(...t);
      camera.updateProjectionMatrix();
      sceneMgr.render = draw ? render : () => {};
      views.labels.group.visible = false;
      scene.traverse((o) => o.isSprite && (o.visible = false)); // 世話の合図などの印
      app.frame(dt, time);
    },
    get floor() { return floor; },
  };
}
