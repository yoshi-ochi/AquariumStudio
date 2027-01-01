import * as THREE from 'three';
import { buildObject } from '../tanks/tankBuilder.js';
import { getDef } from '../tanks/tankData.js';
import { mulberry32 } from '../tanks/random.js';
import { buildSnow } from './fieldWater.js';
import { buildRays } from './fieldRays.js';
import { buildGround, groundHeight } from './fieldLand.js';
import { buildWaterSurface } from './fieldSurface.js';
import { buildSkyDome } from './fieldSky.js';
import { makeWaves, waveHeight } from './fieldWaves.js';
import { bakeShore } from './fieldShore.js';
import { Weather } from './fieldWeather.js';
import { buildExtras } from './fieldExtras.js';
import { coastFooting, onCoast } from './fieldCoast.js';

/** 川の流れ（f.flow）の向きと速さを (x, z) の m/秒で */
const flowOf = ({ flow }) => {
  const a = ((flow?.dir ?? 0) * Math.PI) / 180;
  return new THREE.Vector2(Math.cos(a), -Math.sin(a)).multiplyScalar(flow?.speed ?? 0);
};

/** 潮の高さ（m。f.tide = { high: 満潮の高さ, period: 1回りの秒数 }。干潮が f.depth） */
const tideOf = ({ tide }, t) => (tide ? tide.high * (0.5 - 0.5 * Math.cos((t / tide.period) * Math.PI * 2)) : 0);

/** 川の石と水に浸かった幹を、生き物がよける物として渡す。石は下流の陰にも付く（expedition/lifeAnchors.js・lifeStation.js） */
function riverFooting(f, solids, heightAt) {
  const rocks = solids.filter((s) => s.r > 0.35 && !s.tree).map((s) => {
    const y0 = heightAt(s.x, s.z);
    return { x: s.x, z: s.z, bx: s.x, bz: s.z, w: s.r * 2, d: s.r * 2, r: s.r, y0, h: Math.max(0.1, s.top - y0), id: 'boulder' };
  });
  const trunks = solids.filter((s) => s.tree && Math.max(Math.abs(s.x), Math.abs(s.z)) < f.land.r + 1 && heightAt(s.x, s.z) < f.depth - 1);
  const balls = trunks.flatMap((s) => Array.from({ length: Math.ceil(f.depth / s.r / 1.5) }, (_, i) => ({ t: 'ball', x: s.x, y: s.r * (0.6 + i * 1.5), z: s.z, r: s.r })));
  return { solids: [...rocks.map((a) => ({ t: 'ball', x: a.x, y: a.y0 + a.h - a.r, z: a.z, r: a.r })), ...balls], land: [], chunks: [], rocks };
}

/**
 * 保護区のフィールドの景色（底と陸・波の立つ水面・空・光の筋・漂う粒・岩やサンゴや海藻）。
 * 見ている人が水の上に出たら、かすみ・背景を空気のものに切り替える（update）。
 * 置く物は水槽内の置き物と同じ形（buildObject）を拡大し、同じ形は1回の描画命令にまとめる（InstancedMesh）。
 * 返す物：scene・solids（泳ぐ人が通り抜けない岩 [{ x, z, r, top }]）・heightAt(x, z)（底と陸の高さ）・waves（波）・
 *   waterAt(x, z, t)（水面の高さ）・above（水の上にいるか）・update(time, camera)・dispose()
 */
export function buildFieldScene(f, seed = 1) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(f.fog);
  scene.fog = new THREE.Fog(f.fog, f.near, f.far);
  scene.add(new THREE.HemisphereLight(f.sky, f.deep, f.light * 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, f.light * 0.9);
  sun.position.set(...f.air.sun).multiplyScalar(30);
  if (!f.sunless) scene.add(sun);
  // 深海：泳ぐ人が持つライト（底の面は fieldLand.js の uLamp で同じように照らす）
  const lamp = f.sunless ? new THREE.SpotLight(0xe6f3ff, 34, 40, 0.8, 0.75, 1) : null;
  if (lamp) scene.add(lamp, lamp.target);

  // 底の起伏（中はなだらか）と、泳げる範囲の外の陸（fieldLand.js）
  const heightAt = groundHeight(f);
  const uni = { uTime: { value: 0 }, uFog: { value: new THREE.Color(f.fog) }, uNear: { value: f.near }, uFar: { value: f.far }, uFlow: { value: flowOf(f) }, uLamp: { value: new THREE.Vector4(0, 0, -1, lamp ? 3.4 : 0) } };
  const waves = makeWaves(f.sea, seed);
  const dome = buildSkyDome(f);
  const shore = bakeShore(f, heightAt);
  const surface = buildWaterSurface(f, uni, waves, shore);
  const weather = new Weather(f, seed);
  let wind = weather.at(0);
  const rays = buildRays(f, uni, seed);
  const snow = buildSnow(f, uni, seed);
  const parts = [dome, surface, rays, snow];
  const ground = f.bed ? buildGround(f, uni, heightAt) : null;
  if (ground) parts.push(ground);
  scene.add(...parts);
  // 水の下と上のかすみ（色・始まり・見えなくなる距離）
  const air = { color: new THREE.Color(f.air.horizon), near: f.air.haze[0], far: f.air.haze[1] };
  const water = { color: new THREE.Color(f.fog), near: f.near, far: f.far };
  const waterAt = (x, z, t) => f.depth + tideOf(f, t) + waveHeight(waves, x, z, t);
  let above = null;
  const setAbove = (on) => {
    if (on === above) return;
    above = on;
    const m = on ? air : water;
    scene.fog.color.copy(m.color);
    [scene.fog.near, scene.fog.far] = [m.near, m.far];
    scene.background.copy(m.color);
    uni.uFog.value.copy(m.color);
    [uni.uNear.value, uni.uFar.value] = [m.near, m.far];
    dome.material.uniforms.uAbove.value = on ? 1 : 0;
    snow.visible = !on;
    rays.visible = !on && !f.sunless;
    surface.visible = !f.sunless;
    // 上から見る間は水面を透ける物のあとに、下から見る間は先に描く（光の筋・粒が水面に隠れないように）
    surface.renderOrder = on ? 7 : 4;
  };
  setAbove(false);

  const solids = [];
  const decor = new THREE.Group();
  scene.add(decor);
  const rand = mulberry32(seed * 7919 + 13);
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const from = new THREE.Vector3();
  const rocks = []; // 上に物が乗る岩（InstancedMesh）
  /** (x, z) の地面の高さ。岩があればその上 */
  const groundAt = (x, z) => {
    let y = heightAt(x, z);
    if (rocks.length && solids.some((s) => Math.hypot(x - s.x, z - s.z) < s.r * 1.3)) {
      ray.set(from.set(x, f.depth, z), down);
      const hit = ray.intersectObjects(rocks, false)[0];
      if (hit) y = Math.max(y, hit.point.y);
    }
    return y;
  };
  /** 岩を据える高さ：岸の斜面では、低い側も埋まるまで下げる */
  const rockBed = (x, z, r) => (onCoast(f, x, z, f.coast?.steep) ? Math.min(heightAt(x + r, z), heightAt(x, z + r)) : heightAt(x, z));
  // かたまりの中心は、岩・サンゴで共通（岩のまわりにサンゴが付く）
  const centers = new Map();
  const patchCenters = (n, r) => {
    const key = `${n}:${r}`;
    if (!centers.has(key)) {
      const pr = mulberry32(seed * 131 + n * 17 + 3);
      centers.set(key, Array.from({ length: n }, () => {
        const a = pr() * Math.PI * 2;
        const d = r[0] + Math.sqrt(pr()) * (r[1] - r[0]);
        return [Math.cos(a) * d, Math.sin(a) * d];
      }));
    }
    return centers.get(key);
  };
  const spot = (e) => {
    if (e.at === 'rect') {
      const [x0, x1, z0, z1] = e.area[Math.floor(rand() * e.area.length)];
      return [x0 + rand() * (x1 - x0), z0 + rand() * (z1 - z0)];
    }
    if (e.at === 'patch') {
      const c = patchCenters(e.patches, e.r);
      const [cx, cz] = c[Math.floor(rand() * c.length)];
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * e.pr;
      return [cx + Math.cos(a) * d, cz + Math.sin(a) * d];
    }
    const a = rand() * Math.PI * 2;
    const d = e.at === 'ring' ? e.r[0] + rand() * (e.r[1] - e.r[0]) : Math.sqrt(rand()) * e.r[1];
    return [Math.cos(a) * d, Math.sin(a) * d];
  };

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const box = new THREE.Box3();
  for (const e of f.decor) {
    const def = getDef(e.def);
    if (!def) continue;
    // 形の種類ごとに1つ作り、数を分けて並べる
    const kinds = Array.from({ length: e.seeds ?? 1 }, (_, k) => {
      const obj = buildObject(def, { seed: seed * 97 + k * 31 + 5, shape: k, lite: true });
      obj.updateMatrixWorld(true);
      let src = null;
      obj.traverse((o) => (src ??= o.isMesh ? o : null));
      return src && { src, base: src.matrixWorld.clone(), size: box.setFromObject(obj).getSize(new THREE.Vector3()) };
    }).filter(Boolean);
    const per = Math.ceil(e.n / kinds.length);
    for (const kind of kinds) {
      const mesh = new THREE.InstancedMesh(kind.src.geometry, kind.src.material, per);
      mesh.frustumCulled = false; // フィールド全体に散らばる（囲む球が大きく、いつも映る）
      const made = [];
      for (let i = 0; i < per; i++) {
        // 陸と水ぎわには置かない。岩のほかは、岸の斜面にも置かない（根もとが浮く）
        const gap = e.solid ? e.scale[1] * 0.3 : f.coast?.steep;
        let [x, z] = spot(e);
        for (let k = 0; k < 8 && onCoast(f, x, z, gap); k++) [x, z] = spot(e);
        if (onCoast(f, x, z, gap)) continue;
        const s = e.scale[0] + rand() * (e.scale[1] - e.scale[0]);
        const y = (e.solid ? rockBed(x, z, kind.size.x * s * 0.35) : groundAt(x, z)) - kind.size.y * s * (e.sink ?? 0.04);
        m4.compose(pos.set(x, y, z), q.setFromAxisAngle(up, rand() * Math.PI * 2), scl.setScalar(s)).multiply(kind.base);
        mesh.setMatrixAt(made.length, m4);
        made.push({ x, z, r: Math.max(kind.size.x, kind.size.z) * s * 0.42, top: y + kind.size.y * s * 0.85 });
      }
      mesh.count = made.length;
      mesh.instanceMatrix.needsUpdate = true;
      decor.add(mesh);
      if (e.solid) {
        mesh.computeBoundingSphere();
        mesh.updateMatrixWorld(true);
        rocks.push(mesh);
        solids.push(...made);
      }
    }
  }

  const extras = buildExtras(f, seed, { heightAt, uni });
  for (const o of extras.objects) scene.add(o); // 無い海域もある
  solids.push(...extras.solids);
  const coast = f.coast ? coastFooting(f) : null;

  return {
    scene,
    solids,
    /** 生き物の足場と当たり判定（L字の陸と流氷。expedition/lifeAnchors.js）。無ければ null */
    footing: f.flow ? riverFooting(f, solids, heightAt) : coast && { solids: [...coast.solids, ...extras.footing.solids], land: [...coast.land, ...extras.footing.land], chunks: extras.footing.chunks },
    heightAt,
    waves,
    waterAt,
    uni,
    surface,
    weather,
    /** 崖で波しぶきが上がる所 [[x, z], …]（fieldNabura.js が使う） */
    spray: shore.spray,
    /** いまの風 { u（m/s）, amp, foam, cloud } */
    get wind() {
      return wind;
    },
    get above() {
      return above;
    },
    update(time, camera) {
      uni.uTime.value = time;
      extras.update(time, waterAt);
      dome.material.uniforms.uTime.value = time;
      // 風：風の波の高さ・白波・雲
      wind = weather.at(time);
      waves.windAmp = wind.amp;
      const su = surface.material.uniforms;
      if (f.tide) su.uTop.value = ground.material.uniforms.uTop.value = f.depth + tideOf(f, time);
      su.uWindAmp.value = wind.amp;
      su.uFoamWind.value = wind.foam;
      su.uSurf.value = shore.any ? (f.sea.surf ?? 0) * Math.sqrt(wind.amp) : 0;
      dome.material.uniforms.uCloud.value = wind.cloud;
      su.uCloud.value = wind.cloud;
      rays.material.uniforms.uCloud.value = wind.cloud;
      rays.material.uniforms.uRough.value = wind.amp;
      if (camera && lamp) {
        const d = camera.getWorldDirection(lamp.target.position);
        uni.uLamp.value.set(d.x, d.y, d.z, uni.uLamp.value.w);
        lamp.position.copy(camera.position);
        d.add(camera.position);
      } else if (camera) setAbove(camera.position.y > waterAt(camera.position.x, camera.position.z, time) + 0.03);
    },
    dispose() {
      // 置き物の形・材質は水槽と共有の物もあるので、まとめた入れ物（InstancedMesh）だけ捨てる
      for (const m of decor.children) m.dispose();
      extras.dispose();
      shore.tex.dispose();
      for (const p of parts) {
        p.geometry?.dispose();
        p.material?.dispose();
      }
    },
  };
}
