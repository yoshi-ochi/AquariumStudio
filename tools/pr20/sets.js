/**
 * PR 動画の舞台（開発用）。ゲーム本体の部品をそのまま動かす：
 *   makeTank … 水槽1本（TankManager・tankLife・水流・泡・水紋）を暗い展示室に置く
 *   makeField … 環境保護区のフィールド（fieldView.js の _frame と同じ順で更新）
 * どちらも { scene, tank, step(time, dt, cam), schools() } を返す。
 */
import * as THREE from 'three';
import { TankManager } from '/src/tanks/tankManager.js';
import { registerCustom } from '/src/tanks/customTanks.js';
import { setWaterLevel } from '/src/tanks/waterControl.js';
import { ensureCare } from '/src/expedition/husbandry.js';
import { syncLife, updateLife } from '/src/expedition/tankLife.js';
import { updateCaustics } from '/src/tanks/caustics.js';
import { updateWater } from '/src/water/waterSurface.js';
import { setSwayTime } from '/src/flora/floraMaterial.js';
import { mulberry32 } from '/src/tanks/random.js';
import { getCreature } from '/src/expedition/creatureData.js';
import { schoolSummary, setSchoolAvoid } from '/src/expedition/school/schoolLife.js';
import { setIntruder } from '/src/expedition/lifeIntruder.js';
import { threatsOf } from '/src/expedition/lifeBout.js';
import { lifeOf } from '/src/tanks/tankLod.js';
import { getField, fieldInterior, fieldSchoolMax } from '/src/reserve/fieldData.js';
import { buildFieldScene } from '/src/reserve/fieldScenery.js';
import { Nabura } from '/src/reserve/fieldNabura.js';
import { Seabirds } from '/src/reserve/fieldBirds.js';
import { seabirdOf } from '/src/reserve/seabirdData.js';
import { setGrowthSource, MAX_PIECES } from '/src/expedition/growth.js';
import { clearCruise, calmHunters } from '../reel/xPaths.js';

const H = 1920;
setGrowthSource(() => MAX_PIECES); // 育成の済んだ大きさ（成魚）で撮る

/**
 * spec：水槽の id か建造水槽の寸法 { shape, w, h, d }（cm）。look：見た目。layout(manager, tank, rand)：中を組む関数
 * room：展示室の明るさ { hemi, key, bg, floor }（floor: null なら床を描かない）。level：水位（0〜1）。clear：周回の道を岩に当たらないように引き直す
 */
export function makeTank({ spec, look = {}, layout = null, creatures = {}, variants = null, water = 'tropical', seed = 1, level = null, room = {}, clear = true, calm = true, fog = null, black = false, haze = 0.35 }) {
  const { hemi = 0.8, sky = 0xeaf6ff, ground = 0x35506e, key = 1.1, bg = 0x03070f, floor = 0x0a1220, size = [200, 200], spots = [] } = room;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  if (fog) scene.fog = new THREE.Fog(...fog);
  const hl = new THREE.HemisphereLight(sky, ground, hemi);
  const dl = new THREE.DirectionalLight(0xfff6e5, key);
  dl.position.set(3, 9, 6);
  scene.add(hl, dl);
  const manager = new TankManager(scene);
  const id = typeof spec === 'string' ? spec : registerCustom(spec).id;
  const tank = manager.add(id, { floor: 0 });
  manager.setTankLook(tank, { frame: false, ...look });
  thin(tank, black ? 0.25 : haze, black);
  const layoutOut = layout?.(manager, tank, mulberry32(seed));
  if (level != null) setWaterLevel(tank, level); // 組み終えてから（中の組み方は、満水の高さを元に決める）
  tank.userData.creatures = { ...creatures };
  if (variants) tank.userData.variants = variants;
  ensureCare(tank).water = water;
  syncLife(tank);
  if (clear) clearCruise(tank);
  if (calm) calmHunters(tank);
  if (floor != null) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshStandardMaterial({ color: floor, roughness: 0.35, metalness: 0.2 }));
    g.rotation.x = -Math.PI / 2;
    g.position.y = -0.002;
    scene.add(g);
  }
  for (const [x, y, z, c, i, dist = 30] of spots) {
    const p = new THREE.PointLight(c, i, dist, 1.4);
    p.position.set(x, y, z);
    scene.add(p);
  }
  return {
    kind: 'tank', scene, tank, manager, I: tank.userData.interior, lights: { hemi: hl, key: dl }, layoutOut,
    schools: () => schoolSummary(tank),
    life: () => lifeOf(tank)?.children ?? [],
    setLevel: (v) => setWaterLevel(tank, v),
    /** 生き物を入れる（撮影の途中で） */
    stock(list) {
      tank.userData.creatures = { ...list };
      syncLife(tank);
      if (clear) clearCruise(tank);
      if (calm) calmHunters(tank);
    },
    step(time, dt, cam, renderer, draw) {
      updateWater(time);
      manager.updateClips();
      setSwayTime(time);
      manager.updateAeration(time);
      if (draw) manager.updateLod(cam, H, null);
      manager.updateLife(time);
      if (draw) updateCaustics(time, renderer, manager.tanks, cam, { everyFrame: true });
    },
  };
}

/**
 * ガラスと水の層の白いかすみを k 倍に薄くする（撮影用。カメラの露出を合わせるのと同じで、形・動きには触らない）。
 * black（クラゲ・深海の黒い水槽）：水面も見えなくして、生き物だけを浮かび上がらせる。look の caustics・sand は呼ぶ側で切る
 */
function thin(tank, k, black) {
  tank.traverse((m) => {
    if (!m.isMesh) return;
    if (m.name === 'waterSurface') m.material.visible = !black;
    else if (m.material.transparent && m.name !== 'look-screen') {
      m.material = m.material.clone();
      m.material.opacity *= k;
    }
  });
}

/** diver：true なら、カメラを泳いでいる人として生き物に伝える（逃げる・よける） */
export function makeField({ id, creatures = {}, diver = false, wind = null }) {
  const f = getField(id);
  const seed = [...id].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7) % 9973;
  const stage = buildFieldScene(f, seed);
  const tank = new THREE.Group();
  const swim = {};
  const fly = [];
  for (const [cid, n] of Object.entries(creatures)) {
    const c = getCreature(cid);
    if (seabirdOf(c)) fly.push({ kind: c.seabird, n: Math.min(n, 60), span: c.span, color: c.birdColor });
    else swim[cid] = n;
  }
  tank.userData = { uid: seed, creatures: swim, interior: fieldInterior(f), field: { schoolMax: fieldSchoolMax(), footing: stage.footing, waterAt: stage.waterAt } };
  stage.scene.add(tank);
  const nabura = new Nabura(stage, f, tank, seed);
  const birds = new Seabirds(stage, nabura, seed);
  syncLife(tank);
  birds.set([...fly, ...Object.entries(f.birds ?? {}).map(([kind, n]) => ({ kind, n }))]);
  if (wind != null) stage.weather.fixed = wind;
  stage.scene.traverse((o) => o.userData.setPixel?.(H / 700));
  let avoidAt = 0;
  const last = new THREE.Vector3();
  return {
    kind: 'field', scene: stage.scene, tank, stage, f, nabura, birds,
    schools: () => schoolSummary(tank).sort((a, b) => b.n - a.n),
    step(time, dt, cam) {
      stage.update(time, cam);
      setSwayTime(time);
      updateLife(tank, time);
      const p = cam.position;
      const v = dt > 0 ? p.clone().sub(last).divideScalar(dt) : new THREE.Vector3();
      if (v.length() > 6) v.set(0, 0, 0); // カットの切り替わり
      last.copy(p);
      const at = !diver || stage.above ? null : [p.x, p.y, p.z, v.x, v.y, v.z];
      const hunters = threatsOf(lifeOf(tank)?.userData.ctx);
      const threat = nabura.update(dt, time, at, hunters);
      if (time - avoidAt > 0.1) {
        avoidAt = time;
        setSchoolAvoid(tank, threat ? [threat, ...hunters] : hunters);
        setIntruder(tank, at);
      }
      birds.update(dt, time);
    },
  };
}
