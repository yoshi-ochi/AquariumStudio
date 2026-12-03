import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as BP from '../../src/building/blueprint.js';
import { buildFloorModel } from '../../src/building/floorModel.js';
import { Exterior } from '../../src/building/exterior.js';
import { DolphinPool } from '../../src/building/dolphinPool.js';
import { FloorPlan, CELL } from '../../src/room/floorPlan.js';

/**
 * 間取り確認ビューア（開発用）。4つの間取りそれぞれの 外観・全館（階を上下に分けた模型）・各階 を切り替えて見る。
 * 各階は、ゲームの全館の模型と同じ形（buildFloorModel）と、右のマス目（FloorPlan そのもの）で確かめる。
 *   ?layout=spiral&view=exterior|stack|<階の番号>&open=all|start
 */
const SERVICE = 100; // floorPlan.js の管理通路（展示室の周りのバックヤード）の印
const STACK_GAP = 10;
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const state = {
  layout: BP.LAYOUTS.some((l) => l.id === params.get('layout')) ? params.get('layout') : BP.LAYOUTS[0].id,
  view: params.get('view') ?? 'exterior',
  open: params.get('open') === 'start' ? 'start' : 'all',
};

// ---- 3D の舞台 ------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
$('lv-canvas').append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfdcec);
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 2000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xffffff, 0x6f8a5a, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(-60, 120, 80);
scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8fb36a, roughness: 1, depthWrite: false }));
ground.position.y = -0.4;
ground.renderOrder = -10;
scene.add(ground);
const exterior = new Exterior(scene);
const pool = new DolphinPool(scene);
const content = new THREE.Group(); // 各階・全館の模型
scene.add(content);

function resize() {
  const box = $('lv-canvas').getBoundingClientRect();
  renderer.setSize(box.width, box.height);
  camera.aspect = box.width / Math.max(1, box.height);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

function clear(g) {
  g.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) if (m) (m.map?.dispose(), m.dispose());
  });
  g.clear();
}

/** 見えている物が収まるようにカメラを置く（北東の斜め上から） */
function frame(target) {
  // 階の名札（文字の板）は敷地の隅に置くので含めない（別館だけの階で模型が端に寄ってしまう）
  const box = new THREE.Box3();
  target.updateWorldMatrix(true, true);
  target.traverse((o) => {
    if (o.isMesh && !o.isSprite && o.geometry) box.union(new THREE.Box3().setFromObject(o));
  });
  if (box.isEmpty()) return;
  const c = box.getCenter(new THREE.Vector3());
  const r = box.getSize(new THREE.Vector3()).length() / 2 / Math.min(1, camera.aspect); // 縦長の画面では引く
  controls.target.copy(c);
  camera.position.set(c.x + r * 0.55, c.y + r * 1.05, c.z + r * 0.95);
  controls.update();
}

// ---- 表示の中身 -------------------------------------------------------------------
const unlocked = () => (state.open === 'all' ? new Set(BP.ZONES.map((z) => z.id)) : new Set(BP.START_ZONES));
const floors = () => BP.floorOrder(unlocked());

function show() {
  BP.setLayout(state.layout);
  const open = unlocked();
  const list = floors();
  if (!['exterior', 'stack'].includes(state.view) && !list.includes(+state.view)) state.view = 'exterior';
  clear(content);
  pool.setLayout();
  const poolOn = open.has('pool');
  pool.setUnlocked(poolOn && (state.view === 'exterior' || +state.view === 0));
  pool.setExterior(state.view === 'exterior');
  exterior.show(state.view === 'exterior', BP.wingCount(open), BP.slugCount(open));
  if (state.view === 'stack') {
    list.forEach((f, k) => {
      const m = buildFloorModel({ floor: f, unlocked: open });
      m.position.y = k * STACK_GAP;
      content.add(m);
    });
  } else if (state.view !== 'exterior') {
    content.add(buildFloorModel({ floor: +state.view, unlocked: open }));
  }
  frame(state.view === 'exterior' ? exterior.group : content);
  renderBar(list);
  drawMap();
  const l = BP.LAYOUT;
  $('lv-info').textContent = `${l.name}（${l.id}）：${l.summary}　／　ドラッグで回転、ホイールで拡大、右ドラッグで移動`;
  history.replaceState(null, '', `?layout=${state.layout}&view=${state.view}&open=${state.open}`);
}

function renderBar(list) {
  $('lv-layouts').innerHTML = BP.LAYOUTS.map((l) => `<button data-layout="${l.id}" aria-pressed="${l.id === state.layout}">${l.name}</button>`).join('');
  const views = [['exterior', '外観'], ['stack', '全館'], ...list.map((f) => [String(f), BP.floorLabel(f)])];
  $('lv-views').innerHTML = views.map(([id, name]) => `<button data-view="${id}" aria-pressed="${String(state.view) === id}">${name}</button>`).join('');
  document.querySelectorAll('[data-open]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.open === state.open)));
}

// ---- マス目（FloorPlan そのもの） ---------------------------------------------------
const KIND = {
  floor: ['展示室・通路', null],
  service: ['周りのバックヤード（管理通路）', '#e0a030'],
  yard: ['バックヤードのエリア', '#c9ccd0'],
  locked: ['未解放', '#3a4652'],
  void: ['吹き抜け', '#9fd8ff'],
  out: ['屋外エリア', '#d3cbb9'],
};
let mapInfo = null; // { plan, x0, z0, k }

function drawMap() {
  const box = $('lv-mapbox');
  const floor = state.view === 'exterior' ? 0 : state.view === 'stack' ? null : +state.view;
  box.hidden = !$('lv-map').checked || floor === null;
  resize();
  if (box.hidden) return;
  const plan = new FloorPlan(floor, unlocked());
  let x0 = Infinity, z0 = Infinity, x1 = -1, z1 = -1;
  for (let j = 0; j < BP.GRID_Z; j++) for (let i = 0; i < BP.GRID_X; i++) {
    if (!plan.at(i, j)) continue;
    x0 = Math.min(x0, i); z0 = Math.min(z0, j); x1 = Math.max(x1, i); z1 = Math.max(z1, j);
  }
  const c = $('lv-map-canvas');
  const g = c.getContext('2d');
  g.fillStyle = '#08192a';
  g.fillRect(0, 0, c.width, c.height);
  if (x1 < 0) return;
  x0 -= 2; z0 -= 2; x1 += 2; z1 += 2;
  const k = Math.max(1, Math.floor(Math.min(c.width / (x1 - x0 + 1), 900 / (z1 - z0 + 1))));
  c.height = (z1 - z0 + 1) * k;
  g.fillStyle = '#08192a';
  g.fillRect(0, 0, c.width, c.height);
  for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
    const color = cellColor(plan, i, j);
    if (!color) continue;
    g.fillStyle = color;
    g.fillRect((i - x0) * k, (j - z0) * k, k, k);
  }
  // 50マスごとの目印の線
  g.strokeStyle = 'rgba(255,255,255,.08)';
  for (let i = Math.ceil(x0 / 10) * 10; i <= x1; i += 10) (g.beginPath(), g.moveTo((i - x0) * k, 0), g.lineTo((i - x0) * k, c.height), g.stroke());
  for (let j = Math.ceil(z0 / 10) * 10; j <= z1; j += 10) (g.beginPath(), g.moveTo(0, (j - z0) * k), g.lineTo(c.width, (j - z0) * k), g.stroke());
  mapInfo = { plan, x0, z0, k };
  $('lv-legend').innerHTML = Object.values(KIND).map(([name, color]) => `<span><i style="background:${color ?? 'linear-gradient(90deg,#7fc8e8,#6fbf9a,#f2b45a)'}"></i>${name}</span>`).join('');
}

function cellColor(plan, i, j) {
  const t = plan.at(i, j);
  if (!t) return null;
  if (t === CELL.LOCKED || t === CELL.LOCKED_OUT) return KIND.locked[1];
  if (t === CELL.VOID) return KIND.void[1];
  if (t === CELL.OUT) return KIND.out[1];
  if (plan._zoneAt(i, j) === SERVICE) return KIND.service[1];
  if (t === CELL.YARD) return KIND.yard[1];
  return BP.ZONES[plan._zoneAt(i, j)]?.color ?? '#cccccc';
}

$('lv-map-canvas').addEventListener('pointermove', (e) => {
  if (!mapInfo) return;
  const r = e.target.getBoundingClientRect();
  const s = e.target.width / r.width;
  const i = mapInfo.x0 + Math.floor(((e.clientX - r.left) * s) / mapInfo.k);
  const j = mapInfo.z0 + Math.floor(((e.clientY - r.top) * s) / mapInfo.k);
  const id = mapInfo.plan._zoneAt(i, j);
  const name = id === SERVICE ? '周りのバックヤード（管理通路）' : BP.ZONES[id]?.name ?? (mapInfo.plan.at(i, j) ? '' : '敷地外');
  $('lv-hover').textContent = `${name}　マス (${i}, ${j})`;
});

// ---- 操作 ---------------------------------------------------------------------------
$('lv-bar').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.layout) state.layout = b.dataset.layout;
  else if (b.dataset.view) state.view = b.dataset.view;
  else if (b.dataset.open) state.open = b.dataset.open;
  else return;
  show();
});
$('lv-map').addEventListener('change', () => {
  drawMap();
});

resize();
show();
renderer.setAnimationLoop(() => {
  controls.update();
  pool.update(performance.now() / 1000);
  renderer.render(scene, camera);
});
// 動作の確認用（ブラウザのコンソールから）
window.__lv = { state, show, scene, BP, camera, controls };
