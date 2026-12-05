import * as THREE from 'three';
import { INTERIOR_DEFS } from '../../src/tanks/tankData.js';
import { driftwoodFinish, fitToSize, stats, weld } from './deform.js';
import { spaceColonyGeometry } from './gen/spaceColony.js';
import { currentGeometry, ezTree, procTree } from './gen/others.js';
import { realWoodMesh } from './gen/realWood.js';

/** 大型流木の生成方法を、いまの形と並べて比べるページ（開発用。本体には入れない） */

const FORMS = INTERIOR_DEFS.filter((d) => d.shape === 'bigwood');
const ALL_METHODS = [
  { id: 'current', name: 'いまの形', note: 'decorBuilders.js（曲線の筒）' },
  { id: 'real', name: 'リアル（試作）', note: '溝・ねじれ・折れ口・木目' },
  { id: 'colony', name: 'Space colonization', note: '自作・依存なし' },
  { id: 'ez', name: 'ez-tree', note: '★1.8k・MIT' },
  { id: 'proc', name: 'proctree.js', note: '★195・BSD-3' },
];
// ?only=real で1つの方法だけを大きく見る
const ONLY = new URLSearchParams(location.search).get('only');
const METHODS = ONLY ? ALL_METHODS.filter((m) => m.id === ONLY) : ALL_METHODS;
const opts = { finish: true, bark: false, wire: false, spin: true, seed: Number(new URLSearchParams(location.search).get('seed')) || 1 };

// ---- 画面の格子 -------------------------------------------------------------------
const grid = document.getElementById('dl-grid');
grid.style.gridTemplateColumns = `7em repeat(${METHODS.length}, 1fr)`;
grid.append(Object.assign(document.createElement('div'), { className: 'dl-head' }));
for (const m of METHODS) {
  const h = document.createElement('div');
  h.className = 'dl-head';
  h.innerHTML = `<b>${m.name}</b><small>${m.note}</small>`;
  grid.append(h);
}
const cells = [];
for (const def of FORMS) {
  const lab = document.createElement('div');
  lab.className = 'dl-row';
  lab.dataset.form = def.wood;
  lab.innerHTML = `<b>${def.name.replace('大型流木：', '')}</b><small>${def.size.w}×${def.size.h}×${def.size.d}m</small>`;
  grid.append(lab);
  for (const m of METHODS) {
    const el = document.createElement('div');
    el.className = 'dl-cell';
    el.dataset.form = def.wood;
    const info = document.createElement('span');
    el.append(info);
    grid.append(el);
    cells.push({ el, info, def, m, obj: null });
  }
}

// ---- 描画 ---------------------------------------------------------------------------
const canvas = document.getElementById('dl-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setScissorTest(true);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x6a5a40, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(0.6, 1.5, 0.8);
scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 1 }));
scene.add(floor);
const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 20);

const finishMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
const plainMat = new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.95 });

function build(cell) {
  const { def, m } = cell;
  const seed = opts.seed;
  if (m.id === 'real') {
    const mesh = realWoodMesh(def, seed);
    const s = stats(mesh.geometry);
    cell.info.innerHTML = `<i>${m.name}：</i>${s.tris.toLocaleString()} 三角形・配信 約${s.kb.toFixed(0)}KB`;
    return mesh;
  }
  let geo, textured = null;
  if (m.id === 'current') geo = currentGeometry(def, seed);
  else if (m.id === 'colony') geo = spaceColonyGeometry(def.wood, seed);
  else if (m.id === 'proc') geo = procTree(def.wood, seed).geo;
  else {
    const r = ezTree(def.wood, seed, { textured: opts.bark });
    geo = r.geo;
    if (r.texturedMesh) {
      textured = r.texturedMesh;
      fitToSize(textured.geometry, def.size);
    }
  }
  fitToSize(geo, def.size);
  geo = weld(geo);
  if (opts.finish) driftwoodFinish(geo, seed + def.wood.length);
  const s = stats(geo);
  const obj = textured ?? new THREE.Mesh(geo, opts.finish ? finishMat : plainMat);
  if (textured) geo.dispose();
  const tex = textured ? '・樹皮画像 4枚（約0.8MB）' : '';
  cell.info.innerHTML = `<i>${m.name}：</i>${s.tris.toLocaleString()} 三角形・配信 約${s.kb.toFixed(0)}KB${tex}`;
  return obj;
}

function rebuildAll() {
  for (const c of cells) {
    if (c.obj) {
      scene.remove(c.obj);
      if (c.obj.geometry) c.obj.geometry.dispose();
    }
    try {
      c.obj = build(c);
    } catch (e) {
      console.error(c.m.id, c.def.wood, e);
      c.info.textContent = `作れませんでした：${e.message}`;
      c.obj = null;
      continue;
    }
    c.obj.visible = false;
    scene.add(c.obj);
  }
  setWire();
}

function setWire() {
  for (const c of cells) if (c.obj) c.obj.material.wireframe = opts.wire;
}

let az = 0.6, drag = null;
canvas.parentElement.addEventListener('pointerdown', (e) => (drag = e.clientX));
addEventListener('pointerup', () => (drag = null));
addEventListener('pointermove', (e) => {
  if (drag == null) return;
  az -= (e.clientX - drag) * 0.01;
  drag = e.clientX;
});

function frame() {
  const W = canvas.clientWidth, H = canvas.clientHeight;
  if (canvas.width !== Math.floor(W * renderer.getPixelRatio())) renderer.setSize(W, H, false);
  if (opts.spin && drag == null) az += 0.004;
  renderer.setScissor(0, 0, W, H);
  renderer.setClearColor(0x10202a);
  renderer.clear();
  const cr = canvas.getBoundingClientRect();
  for (const c of cells) {
    const r = c.el.getBoundingClientRect();
    if (!c.obj || !r.width || r.bottom < cr.top || r.top > cr.bottom) continue;
    const x = r.left - cr.left, y = cr.bottom - r.bottom;
    renderer.setViewport(x, y, r.width, r.height);
    renderer.setScissor(x, y, r.width, r.height);
    renderer.setClearColor(0x2a5a72);
    renderer.clear();
    const { w, h, d } = c.def.size;
    const L = Math.max(w, h, d);
    floor.scale.setScalar(L * 0.75);
    camera.aspect = r.width / r.height;
    camera.position.set(Math.sin(az) * L * 1.55, h * 0.5 + L * 0.45, Math.cos(az) * L * 1.55);
    camera.lookAt(0, h * 0.38, 0);
    camera.updateProjectionMatrix();
    c.obj.visible = true;
    renderer.render(scene, camera);
    c.obj.visible = false;
  }
  requestAnimationFrame(frame);
}

// ---- 操作 ---------------------------------------------------------------------------
for (const el of document.querySelectorAll('[data-opt]')) {
  el.checked = opts[el.dataset.opt];
  el.addEventListener('change', () => {
    opts[el.dataset.opt] = el.checked;
    if (el.dataset.opt === 'wire') setWire();
    else if (el.dataset.opt !== 'spin') rebuildAll();
  });
}
// 1形だけを大きく見る（?form=arch でも開ける）
const formSel = document.getElementById('dl-form');
formSel.append(...FORMS.map((d) => new Option(d.name.replace('大型流木：', ''), d.wood)));
const showForm = (f) => {
  grid.classList.toggle('single', !!f);
  grid.classList.toggle('one', METHODS.length === 1);
  for (const el of grid.children) el.hidden = !!f && el.dataset.form !== f;
};
formSel.addEventListener('change', () => showForm(formSel.value));
formSel.value = new URLSearchParams(location.search).get('form') ?? '';
showForm(formSel.value);
document.getElementById('dl-seed').addEventListener('click', () => {
  opts.seed++;
  document.getElementById('dl-seed-no').textContent = opts.seed;
  rebuildAll();
});

rebuildAll();
frame();
let snapR = null;
/** 確認用：1形を別の描画器で描いて JPEG の dataURL を返す（画面が隠れていても撮れる） */
function snap(form, methodId, { az: a = 0.6, el = 0.45, dist = 1.55, w = 900, h = 640, zoom = 1 } = {}) {
  const c = cells.find((q) => q.def.wood === form && q.m.id === methodId);
  if (!c?.obj) return null;
  snapR ??= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); // 1つを使い回す（作りすぎると WebGL が作れなくなる）
  const rr = snapR, cv = rr.domElement;
  rr.setSize(w, h, false);
  rr.setClearColor(0x2a5a72);
  const { w: sw, h: sh, d: sd } = c.def.size, L = Math.max(sw, sh, sd);
  floor.scale.setScalar(L * 0.75);
  const cam = new THREE.PerspectiveCamera(32 / zoom, w / h, 0.01, 20);
  cam.position.set(Math.sin(a) * L * dist, sh * 0.5 + L * el, Math.cos(a) * L * dist);
  cam.lookAt(0, sh * 0.38, 0);
  c.obj.visible = true;
  rr.render(scene, cam);
  c.obj.visible = false;
  const url = cv.toDataURL('image/jpeg', 0.88);
  return url;
}

window.__dl = { cells, opts, rebuildAll, snap };
