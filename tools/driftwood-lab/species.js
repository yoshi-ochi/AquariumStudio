import * as THREE from 'three';
import { INTERIOR_DEFS } from '../../src/tanks/tankData.js';
import { WOOD_SPECIES } from './gen/woodSpecies.js';
import { woodSpeciesMesh } from './gen/woodMesh.js';
import { stats } from './deform.js';

/** 水槽用流木10種を並べるページ（開発用。本体には入れない）。?id=mopani で1種だけを大きく */

const q = new URLSearchParams(location.search);
const ONLY = q.get('id');
const opts = { wire: false, spin: q.get('spin') !== '0', seed: Number(q.get('seed')) || 1, target: Number(q.get('target')) || 3000 };
const IDS = Object.keys(WOOD_SPECIES).filter((id) => !ONLY || id === ONLY);
const defOf = (id) => INTERIOR_DEFS.find((d) => d.shape === 'bigwood' && d.wood === WOOD_SPECIES[id].form) ?? { name: WOOD_SPECIES[id].shape, size: WOOD_SPECIES[id].size }; // 本体の形に当てていない種類は自分の大きさを使う

const grid = document.getElementById('dl-grid');
grid.style.gridTemplateColumns = IDS.length === 1 ? '1fr' : 'repeat(3, 1fr)';
const cells = IDS.map((id) => {
  const el = document.createElement('div');
  el.className = 'dl-cell';
  const info = document.createElement('span');
  el.append(info);
  grid.append(el);
  return { id, def: defOf(id), el, info, obj: null };
});

const canvas = document.getElementById('dl-canvas');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) {
  grid.insertAdjacentHTML('beforebegin', '<p style="padding:12px;color:#ffb3a0">このブラウザで 3D（WebGL）が使えません。ブラウザを開き直すか、Edge・Chrome で開いてください。</p>');
  throw e;
}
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

function rebuild() {
  for (const c of cells) {
    if (c.obj) {
      scene.remove(c.obj);
      c.obj.geometry.dispose();
    }
    c.obj = woodSpeciesMesh(c.id, c.def.size, opts.seed, { target: opts.target });
    c.obj.material.wireframe = opts.wire;
    c.obj.visible = false;
    scene.add(c.obj);
    const s = stats(c.obj.geometry);
    c.info.textContent = `${WOOD_SPECIES[c.id].name}（${c.def.name.replace('大型流木：', '')}）：${s.tris.toLocaleString()} ポリゴン`;
  }
}

let az = Number(q.get('az') ?? 0.6), drag = null;
const VIEW = { zoom: Number(q.get('zoom')) || 1, el: Number(q.get('el') ?? 0.45) }; // ?zoom=3&el=0.15 で近くから
canvas.parentElement.addEventListener('pointerdown', (e) => (drag = e.clientX));
addEventListener('pointerup', () => (drag = null));
addEventListener('pointermove', (e) => {
  if (drag == null) return;
  az -= (e.clientX - drag) * 0.01;
  drag = e.clientX;
});

function place(cam, def, a, aspect, { el = 0.45, dist = 1.55, zoom = 1 } = {}) {
  const { w, h, d } = def.size, L = Math.max(w, h, d) * Math.max(1, (h / Math.max(w, d)) * 1.2); // 背の高い種類は離れて、上が切れないようにする
  floor.scale.setScalar(Math.max(w, h, d) * 0.75);
  cam.fov = 32 / zoom;
  cam.aspect = aspect;
  cam.position.set(Math.sin(a) * L * dist, h * 0.5 + L * el, Math.cos(a) * L * dist);
  cam.lookAt(0, h * 0.38, 0);
  cam.updateProjectionMatrix();
}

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
    place(camera, c.def, az, r.width / r.height, VIEW);
    c.obj.visible = true;
    renderer.render(scene, camera);
    c.obj.visible = false;
  }
  requestAnimationFrame(frame);
}

let snapR = null;
/** 確認用：1種を別の描画器で描いて JPEG の dataURL を返す（画面が隠れていても撮れる） */
function snap(id, { az: a = 0.6, w = 600, h = 430, ...view } = {}) {
  const c = cells.find((q) => q.id === id);
  snapR ??= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); // 1つを使い回す（作りすぎると WebGL が作れなくなる）
  const rr = snapR, cv = rr.domElement;
  rr.setSize(w, h, false);
  rr.setClearColor(0x2a5a72);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.01, 20);
  place(cam, c.def, a, w / h, view);
  c.obj.visible = true;
  rr.render(scene, cam);
  c.obj.visible = false;
  const url = cv.toDataURL('image/jpeg', 0.88);
  return url;
}

for (const el of document.querySelectorAll('[data-opt]')) {
  el.checked = opts[el.dataset.opt];
  el.addEventListener('change', () => {
    opts[el.dataset.opt] = el.checked;
    if (el.dataset.opt === 'wire') for (const c of cells) c.obj.material.wireframe = opts.wire;
  });
}
const tgt = document.getElementById('sp-target');
tgt.value = opts.target;
tgt.addEventListener('change', () => {
  opts.target = Math.max(500, Number(tgt.value) || 3000);
  rebuild();
});
document.getElementById('sp-seed-no').textContent = opts.seed;
document.getElementById('sp-seed').addEventListener('click', () => {
  opts.seed++;
  document.getElementById('sp-seed-no').textContent = opts.seed;
  rebuild();
});

rebuild();
frame();
window.__sp = { cells, opts, rebuild, snap };
