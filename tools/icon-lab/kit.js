/** アイコン案の共通の道具：ゲームのモデルを置いて描き、2D の背景・泡と重ねて 1024px の1枚にする */
import * as THREE from 'three';
import { CREATURES } from '/src/expedition/creatureData.js';
import { buildCreature } from '/src/expedition/creatureBuilder.js';
import { getDef } from '/src/tanks/tankData.js';
import { registerCustom } from '/src/tanks/customTanks.js';
import { buildObject } from '/src/tanks/tankBuilder.js';
import { castSurface, surfaceTargets, conformFlora } from '/src/flora/floraSurface.js';
import { Crowd } from '/src/visitors/crowd.js';

export const S = 1024;
const SS = 2; // 描く倍率（縮めて輪郭をなめらかにする）
let gl = null;
const renderer = () => {
  if (gl) return gl;
  gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1);
  gl.setSize(S * SS, S * SS, false);
  gl.setClearColor(0, 0);
  return gl;
};

export function stage({ sky = 0xffffff, ground = 0x7fa3c8, hemi = 1.7, key = 2.2, keyPos = [3, 6, 5], rim = 0, rimColor = 0x9fe8ff } = {}) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(sky, ground, hemi));
  const k = new THREE.DirectionalLight(0xffffff, key);
  k.position.set(...keyPos);
  scene.add(k);
  if (rim) {
    const r = new THREE.DirectionalLight(rimColor, rim);
    r.position.set(-4, 3, -5);
    scene.add(r);
  }
  return scene;
}

/** 生き物を置く。top・base を渡すと、体の上端・下端をその高さに合わせる。size：全長をこの長さにする。yaw：手前を向く角度（0＝右向き、+90＝正面）、pitch：頭を上げる、roll：手前へ背中を傾ける */
export function fish(parent, id, { at = [0, 0, 0], size = 1, yaw = 0, pitch = 0, roll = 0, flip = false, t = 0, uni = {}, top = null, base = null } = {}) {
  const c = CREATURES.find((x) => x.id === id);
  if (!c) throw new Error(`種が無い: ${id}`);
  const o = buildCreature(c);
  const { lod } = o.userData;
  if (lod) {
    lod.autoUpdate = false;
    lod.levels.forEach((l, i) => (l.object.visible = i === 0)); // いつも詳しい形で描く
  }
  const rad = THREE.MathUtils.degToRad;
  o.rotation.order = 'YZX';
  o.rotation.set(rad(roll), rad(flip ? 180 + yaw : -yaw), rad(pitch));
  o.scale.setScalar(size / c.len);
  o.position.set(...at);
  o.userData.uni.uTime.value = t;
  for (const [k, v] of Object.entries(uni)) Array.isArray(v) ? o.userData.uni[k].value.set(...v) : (o.userData.uni[k].value = v);
  parent.add(o);
  if (top != null || base != null) {
    o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o);
    o.position.y += top != null ? top - b.max.y : base - b.min.y;
  }
  return o;
}

/**
 * 水槽。中の生き物がはっきり見えるよう、水とガラスを薄くし、枠の色を変えられる
 * @param {string|object} spec 水槽の id か、建造水槽の寸法（cm）
 */
export function tank(parent, spec, { water = 0.16, waterColor = 0x35b4ec, glass = 0.1, frame = null, sand = null } = {}) {
  const def = typeof spec === 'string' ? getDef(spec) : registerCustom(spec);
  const o = buildObject(def);
  const made = new Map();
  o.traverse((m) => {
    if (!m.isMesh || !m.material?.userData?.shared) return;
    const src = m.material;
    if (!made.has(src)) made.set(src, src.clone());
    m.material = made.get(src);
    const hex = m.material.color?.getHex();
    if (hex === 0x2a92cf) { m.material.opacity = water; m.material.color.set(waterColor); }
    else if (hex === 0xd4f1ff) m.material.opacity = glass;
    else if (hex === 0x1d2329 && frame != null) { m.material.color.set(frame); m.material.metalness = 0; }
    else if (m.name === 'sand' && sand != null) m.material.color.set(sand);
  });
  parent.add(o);
  return o;
}

/** 水槽の中に岩・サンゴを置く。サンゴは真上から落として、岩の面に沿わせる。rows：[id, x, z, { ry, s, seed, g, y, sink（埋める深さ） }] */
export function decorate(o, rows) {
  const F = o.userData.interior.floorY;
  const placed = [];
  const shim = { interiorItems: () => placed };
  const put = (def, opt, x, y, z, ry, s) => {
    const m = buildObject(def, opt);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.scale.setScalar(s);
    o.add(m);
    return m;
  };
  o.updateMatrixWorld(true);
  const isRock = (r) => !getDef(r[0]).flora;
  for (const [id, x, z, { ry = 0, s = 1, seed = 1, g, y = 0, sink = 0 } = {}] of [...rows.filter(isRock), ...rows.filter((r) => !isRock(r))]) {
    const def = getDef(id);
    let m = put(def, { seed, growth: g == null ? undefined : { s: g } }, x, F + y, z, ry, s);
    if (def.flora) {
      const hit = castSurface(o, surfaceTargets(shim, o, m), new THREE.Vector3(x, F + o.userData.interior.waterTop * 2, z), new THREE.Vector3(0, -1, 0));
      if (hit) m.position.y = hit.p.y - sink;
      m.updateMatrix();
      conformFlora(shim, o, m);
      const grown = put(def, { seed, growth: m.userData.growth }, x, m.position.y, z, ry, s);
      o.remove(m);
      m = grown;
    }
    m.updateMatrixWorld(true);
    placed.push(m);
  }
  return placed;
}

/** 来館者（館内を歩く人と同じ形）。list：[x, z, 向き(度), 大きさ, 高さ]。tone を渡すと1色の影絵にする */
export function visitors(parent, list, tone = null) {
  const crowd = new Crowd({ scene: parent, room: {}, manager: {} });
  const d = new THREE.Object3D();
  list.forEach(([x, z, ry = 0, s = 1, y = 0], i) => {
    d.position.set(x, y, z);
    d.rotation.y = THREE.MathUtils.degToRad(ry);
    d.scale.setScalar(s);
    d.updateMatrix();
    for (const m of crowd.parts) m.setMatrixAt(i, d.matrix);
  });
  for (const m of crowd.parts) {
    m.count = list.length;
    m.instanceMatrix.needsUpdate = true;
    if (tone != null) {
      m.material = new THREE.MeshBasicMaterial({ color: tone });
      m.instanceColor = null;
    }
  }
  return crowd.group;
}

export function camera({ pos = [0, 0, 10], look = [0, 0, 0], fov = 20 } = {}) {
  const c = new THREE.PerspectiveCamera(fov, 1, 0.05, 400);
  c.position.set(...pos);
  c.lookAt(...look);
  return c;
}

export function shoot(scene, cam) {
  const r = renderer();
  r.render(scene, cam);
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(r.domElement, 0, 0, S, S);
  return cv;
}

// ---- 2D ----
export const board = () => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.imageSmoothingQuality = 'high';
  return [cv, g];
};
/** 縦のグラデーション。stops：[位置, 色] */
export function bg(g, stops) {
  const l = g.createLinearGradient(0, 0, 0, S);
  stops.forEach(([p, c]) => l.addColorStop(p, c));
  g.fillStyle = l;
  g.fillRect(0, 0, S, S);
}
export function glow(g, x, y, r, rgb, a) {
  const l = g.createRadialGradient(x, y, 0, x, y, r);
  l.addColorStop(0, `rgba(${rgb},${a})`);
  l.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = l;
  g.fillRect(0, 0, S, S);
}
/** 水面から差す光の筋。list：[上の x, 上の幅, 下の x, 下の幅, 濃さ] */
export function rays(g, list, len = 900) {
  for (const [x, w, x2, w2, a] of list) {
    const l = g.createLinearGradient(0, 0, 0, len);
    l.addColorStop(0, `rgba(255,255,255,${a})`);
    l.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = l;
    g.beginPath();
    g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x2 + w2, len); g.lineTo(x2, len);
    g.fill();
  }
}
/** 泡。list：[x, y, 半径] */
export function bubbles(g, list) {
  for (const [x, y, r] of list) {
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    g.lineWidth = Math.max(5, r * 0.16);
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(x - r * 0.34, y - r * 0.36, r * 0.2, 0, 7); g.fill();
  }
}
export function lay(g, cv, filter = 'none') {
  g.filter = filter;
  g.drawImage(cv, 0, 0);
  g.filter = 'none';
}
