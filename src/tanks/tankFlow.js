import * as THREE from 'three';
import { flowSurfaceMaterial, waterSurfaceMaterial, FLOW_WRAP } from '../water/waterSurface.js';
import { inPoly } from './polyInside.js';
import { inBore } from './tunnelShape.js';
import { lodMinSize } from './tankLod.js';

/**
 * 水槽の水の流れ（渓流など）。水槽の見た目 look.flow = { on, dir, strength } で決める。
 *   dir：流れていく向き（度。真上から見て 0° = 水槽の右（ローカル +x）、90° = 奥（-z））、strength：0.1〜1
 * 見せ方：水面のさざ波が流れの向きへ動く（水面の材質を水槽ごとに複製）、細かな泡や粒が流れる（Points 1つ）、
 *   水草・ソフトコーラルが下流へなびく（floraMaterial.js の揺れに uFlowW を足す）、魚が流れに頭を向ける（expedition/lifeFace.js。渓流魚の定位も lifeFlow.js の flowYaw でこの向きにそろう）。
 * 泡や粒は水槽のローカル座標の子で、数は水量に合わせて 50〜260。遠くて小さく見える水槽では動かさない。
 */
export const FLOW_DIRS = [0, 45, 90, 135, 180, 225, 270, 315];
export const defaultFlow = () => ({ on: false, dir: 0, strength: 0.5 });

export function normalizeFlow(f = {}) {
  const d = defaultFlow();
  const dir = Number.isFinite(f.dir) ? ((Math.round(f.dir) % 360) + 360) % 360 : d.dir;
  const strength = Math.min(1, Math.max(0.1, Number.isFinite(f.strength) ? Math.round(f.strength * 20) / 20 : d.strength));
  return { on: !!f.on, dir, strength };
}

/** 流れの速さ（m/秒）：水面のさざ波と泡の動き */
const speedOf = (s) => 0.04 + 0.32 * s;
/** 水槽ローカルの流れの向き（単位ベクトル x, z） */
export const flowVec = (f) => [Math.cos((f.dir * Math.PI) / 180), -Math.sin((f.dir * Math.PI) / 180)];

const FX = 'flowFx';
let dotTex = null;
function dotTexture() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  dotTex = new THREE.CanvasTexture(c);
  return dotTex;
}

/** 水槽の中か（泳げる範囲と同じ考え方：円形は半径、自由形は輪郭、トンネルはアーチの外） */
function inside(I, x, y, z) {
  if (y < I.floorY + 0.01 || y > I.waterTop - 0.01) return false;
  if (Array.isArray(I.poly)) {
    if (!inPoly(I.poly, x, z)) return false;
  } else if (I.shape === 'cylinder') {
    if (Math.hypot(x, z) > (I.radius ?? I.halfW) * 0.97) return false;
  } else if (I.disc) {
    if (Math.hypot(x, y - I.disc.cy) > I.disc.r * 0.97 || Math.abs(z) > I.halfD * 0.98) return false;
  } else if (Math.abs(x) > I.halfW * 0.98 || Math.abs(z) > I.halfD * 0.98) return false;
  return !(I.tunnel && inBore(I.tunnel, x, y, z, 0.02));
}

function randomInside(I, rand, out) {
  for (let k = 0; k < 20; k++) {
    const x = (rand() * 2 - 1) * I.halfW;
    const z = (rand() * 2 - 1) * I.halfD;
    const y = I.floorY + rand() * (I.waterTop - I.floorY);
    if (inside(I, x, y, z)) return out.set(x, y, z);
  }
  return null;
}

function buildMotes(tank) {
  const I = tank.userData.interior;
  const vol = (2 * I.halfW) * (2 * I.halfD) * Math.max(0.05, I.waterTop - I.floorY);
  const n = Math.round(Math.min(260, Math.max(50, vol * 200)));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const size = Math.min(0.05, Math.max(0.012, Math.min(I.halfW, I.halfD) * 0.06));
  const mat = new THREE.PointsMaterial({
    size, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.name = FX;
  pts.frustumCulled = false;
  pts.raycast = () => {};
  // 粒ごと：年齢・寿命・速さの倍率・揺れの位相
  pts.userData.motes = Array.from({ length: n }, () => ({ age: 0, life: 0, k: 0, ph: Math.random() * 6.3 }));
  pts.userData.seed = 1;
  return pts;
}

/** 水槽の見た目を反映するときに呼ぶ（applyTankLook）。流れの ON/OFF で水面の材質と粒を付け外しする */
export function applyFlow(tank, flowIn) {
  const f = normalizeFlow(flowIn);
  const on = f.on && !!tank.userData.interior;
  const body = tank.getObjectByName('body');
  const old = tank.getObjectByName(FX);
  if (old && !on) {
    tank.remove(old);
    old.geometry.dispose();
    old.material.dispose();
  }
  const surfaces = [];
  body?.traverse((m) => {
    if (m.name !== 'waterSurface') return;
    if (on && m.material === waterSurfaceMaterial) m.material = flowSurfaceMaterial();
    else if (!on && m.material !== waterSurfaceMaterial) {
      m.material.dispose();
      m.material = waterSurfaceMaterial;
    }
    surfaces.push(m);
  });
  tank.userData.flow = on ? { ...f, surfaces, offset: tank.userData.flow?.offset ?? new THREE.Vector2() } : null;
  if (on && !old) tank.add(buildMotes(tank));
  const u = tank.userData.clip?.uFlowW;
  if (u && !on) u.value.set(0, 0, 0);
}

const _v = new THREE.Vector3();
const _p = new THREE.Vector3();

/** 毎コマ：水面のずれ・水草のなびく向き（ワールド）・泡や粒を進める */
export function updateFlow(tank, dt) {
  const f = tank.userData.flow;
  if (!f || dt <= 0) return;
  const [lx, lz] = flowVec(f);
  const speed = speedOf(f.strength);
  // 水槽の向きを含めたワールドの向き（水面の模様はワールド座標で貼ってある）
  _v.set(lx, 0, lz).transformDirection(tank.matrixWorld);
  f.offset.x = (f.offset.x + _v.x * speed * dt) % FLOW_WRAP;
  f.offset.y = (f.offset.y + _v.z * speed * dt) % FLOW_WRAP;
  for (const m of f.surfaces) {
    if (!m.material.userData.flow) continue;
    m.material.uniforms.uOffset.value.copy(f.offset);
    m.material.uniforms.uChop.value = 1 + f.strength * 0.8;
  }
  tank.userData.clip?.uFlowW.value.set(_v.x * f.strength, 0, _v.z * f.strength);
  const pts = tank.getObjectByName(FX);
  if (!pts) return;
  const I = tank.userData.interior;
  pts.visible = !I.dry && lodMinSize(tank) < 0.05;
  if (!pts.visible) return;
  const pos = pts.geometry.attributes.position;
  const col = pts.geometry.attributes.color;
  const rand = Math.random;
  pts.userData.t = (pts.userData.t ?? 0) + dt;
  const t = pts.userData.t;
  pts.userData.motes.forEach((m, i) => {
    m.age += dt;
    _p.fromBufferAttribute(pos, i);
    if (m.age >= m.life || !inside(I, _p.x, _p.y, _p.z)) {
      if (!randomInside(I, rand, _p)) _p.set(0, -100, 0);
      m.age = 0;
      m.life = 2.5 + rand() * 4;
      m.k = 0.7 + rand() * 0.6;
    }
    const s = speed * m.k * dt;
    _p.x += lx * s;
    _p.z += lz * s;
    _p.y += Math.sin(t * 2.1 + m.ph) * 0.03 * dt + 0.006 * dt; // 小さく上下に揺れながら、わずかに浮く
    pos.setXYZ(i, _p.x, _p.y, _p.z);
    // 出てすぐと消える前は薄く（加算合成なので色の暗さが透明度になる）
    const a = Math.min(1, m.age / 0.6, (m.life - m.age) / 0.8) * 0.8;
    col.setXYZ(i, a * 0.85, a * 0.95, a);
  });
  pos.needsUpdate = true;
  col.needsUpdate = true;
}
