/**
 * 苔の殻（シェルテクスチャ）の試作ページ（開発用）。ゲームのライブロック（buildLiveRock）に、陸の苔の殻を重ねる。
 *   ?rock=<id>&layers=<auto|0|4|8|16|32> で開ける。src/ や このフォルダのファイルを保存すると読み直される。
 *   コンソール／Claude からは window.__moss.set(key, value)・view(距離m)・bench()・info() が使える。
 * 本体には入れていない（本体へ入れる段取りは docs/areas/dev.md）。
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { getDef } from '../../src/tanks/tankData.js';
import { buildLiveRock, ROCK_SHAPES } from '../../src/tanks/interiorBuilder.js';
import { bakeMossSlices } from './mossSlices.js';
import { createShell, mossCover, paintRock, MOSS_TIME } from './shellMoss.js';
import { thicknessPx, pickLayers } from './shellLod.js';
import { buildClipTank, clipInto } from './clipDemo.js';
import { runBench, gpuName } from './bench.js';

const $ = (id) => document.getElementById(id);
const ROCKS = ['rock30_gray', 'rock30_seiryu', 'rock30_lava', 'rock30_brown', 'rock30', 'rock10_gray', 'rock50_gray', 'rock100_gray'];
const MOSS_FLAT = new THREE.Color(0x3b6f2c); // 遠景（殻なし）で岩肌に塗る苔の色
const query = new URLSearchParams(location.search);

/** 画面の設定（長さは m） */
const state = {
  rock: ROCKS.includes(query.get('rock')) ? query.get('rock') : ROCKS[0],
  shape: 0,
  count: 1,
  layers: query.get('layers') && query.get('layers') !== 'auto' ? Number(query.get('layers')) : 'auto',
  max: 32,
  thickness: 0.012,
  amount: 0.55,
  tile: 0.05,
  wind: 0.25,
  root: 0.55,
  slice: 12,
  clip: false,
  spin: false,
};

// ---- 3D（照明と色の変換は本体の src/core/scene.js に合わせる） ----
const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('ml-canvas').append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9db4c0');
scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x6b8f4e, 1.1));
const sun = new THREE.DirectionalLight(0xfff6e5, 1.5);
sun.position.set(3, 6, 4);
scene.add(sun);
const camera = new THREE.PerspectiveCamera(50, 1, 0.01, 200); // 本体と同じ画角
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.12;
controls.autoRotateSpeed = 2.4;
const holder = new THREE.Group();
scene.add(holder);
const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshLambertMaterial({ color: 0x6e5a44 }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const slices = bakeMossSlices({ keep: true });
/** 置いてある岩 [{ group, rock, shell, base（元の岩肌の色）, center, radius }] */
let items = [];
let busy = false; // 計測中は、ふだんの描画を止める

function resize() {
  const el = $('ml-canvas');
  if (!el.clientWidth || !el.clientHeight) return;
  renderer.setSize(el.clientWidth, el.clientHeight, false);
  camera.aspect = el.clientWidth / el.clientHeight;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe($('ml-canvas'));

/** 岩と殻を作り直す（種類・形・数・壁で切る、を変えたとき） */
function build() {
  for (const it of items) {
    it.shell.dispose();
    it.rock.geometry.dispose();
    it.rock.material.dispose();
  }
  holder.clear();
  items = [];
  const def = getDef(state.rock);
  const { w, h, d } = def.size;
  const side = Math.round(Math.sqrt(state.count));
  const tank = state.clip ? buildClipTank({ halfW: w * side, halfD: d * side * 0.8, height: h * 2 }) : null;
  if (tank) holder.add(tank);
  for (let i = 0; i < state.count; i++) {
    const group = new THREE.Group();
    buildLiveRock(group, def, { seed: 3 + i * 7, shape: state.shape });
    const rock = group.getObjectByName('rock');
    const base = rock.geometry.attributes.color.array.slice();
    const shell = createShell(rock.geometry, mossCover(rock.geometry, { amount: state.amount, seed: 1 + i }), slices, { thickness: state.thickness, tile: state.tile });
    group.add(shell.mesh);
    group.position.set((i % side) * w * 1.4 - ((side - 1) * w * 1.4) / 2, 0, Math.floor(i / side) * d * 1.4 - ((side - 1) * d * 1.4) / 2);
    // 壁で切る確認：右端の岩を右の壁に、手前の岩を手前の壁にまたがせる
    if (tank) group.position.x += w * side - ((side - 1) * w * 1.4) / 2 - w * 0.2;
    if (tank) clipInto(tank, group);
    else holder.add(group);
    items.push({ group, rock, shell, base, center: new THREE.Vector3(), radius: rock.geometry.boundingSphere.radius });
  }
  ground.scale.setScalar(Math.max(w, d) * side * 2.2);
  applyLook();
}

/** 作り直さずに変えられる設定（厚み・量・粒・風・影）を反映する */
function applyLook() {
  items.forEach((it, i) => {
    const cover = mossCover(it.rock.geometry, { amount: state.amount, seed: 1 + i });
    it.shell.setCover(cover);
    paintRock(it.rock.geometry, it.base, cover, MOSS_FLAT);
    it.shell.setThickness(state.thickness);
    const u = it.shell.uniforms;
    u.uMossTile.value = state.tile;
    u.uMossWind.value = state.wind;
    u.uMossRoot.value = state.root;
  });
}

/** 岩全体が収まる距離の倍率 k（1 = ちょうど収まる）へカメラを置く。dist を渡すと、その距離(m) */
function view(k = 1.15, dist = null) {
  const box = new THREE.Box3().setFromObject(holder);
  const s = box.getBoundingSphere(new THREE.Sphere());
  const fit = s.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov) / 2);
  controls.target.copy(s.center);
  camera.position.copy(s.center).addScaledVector(new THREE.Vector3(0.75, 0.45, 1).normalize(), dist ?? fit * k);
  controls.update();
}

/** 距離（画面上の厚み）から層の数を決めて反映する。戻り値は表示用の文字 */
function updateLayers() {
  const px = [];
  const height = renderer.domElement.height;
  for (const it of items) {
    it.rock.updateWorldMatrix(true, false);
    it.center.copy(it.rock.geometry.boundingSphere.center).applyMatrix4(it.rock.matrixWorld);
    const p = thicknessPx(camera, it.center, it.radius, state.thickness, height);
    const n = state.layers === 'auto' ? pickLayers(p, it.shell.layers, state.max) : state.layers;
    if (n !== it.shell.layers) it.shell.setLayers(n);
    px.push(p);
  }
  const used = [...new Set(items.map((it) => it.shell.layers))].sort((a, b) => a - b).join('・');
  return `画面上の苔の厚み ${Math.max(...px).toFixed(1)}px → ${used} 層${state.layers === 'auto' ? '（自動）' : ''}`;
}

let shown = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (busy) return;
  MOSS_TIME.value = now / 1000;
  controls.autoRotate = state.spin;
  controls.update();
  const text = updateLayers();
  renderer.render(scene, camera);
  if (now - shown > 250) {
    shown = now;
    const r = renderer.info.render;
    // コマ数はここに出さない（画面の更新に縛られて差が見えない）。重さは「負荷」の計測で見る
    $('ml-info').textContent = `${text} ｜ 三角形 ${r.triangles.toLocaleString()} ｜ 描画 ${r.calls} 回 ｜ ドラッグで回転・ホイールで拡大`;
  }
}

// ---- 操作パネル ----
const UNIT = { mm: 1000 };
function syncPanel() {
  for (const el of document.querySelectorAll('[data-key]')) {
    const k = UNIT[el.dataset.unit] ?? 1;
    el.value = typeof state[el.dataset.key] === 'number' ? +(state[el.dataset.key] * k).toFixed(3) : state[el.dataset.key];
    const out = el.parentElement.querySelector('output');
    if (out) out.textContent = `${el.value}${el.dataset.unit ?? ''}`;
  }
  for (const b of $('ml-layers').children) b.setAttribute('aria-pressed', String(b.dataset.layers === String(state.layers)));
  $('ml-clip').setAttribute('aria-pressed', String(state.clip));
  $('ml-spin').setAttribute('aria-pressed', String(state.spin));
  $('ml-slice').replaceChildren(slices.canvases[state.slice - 1]);
}

const REBUILD = new Set(['rock', 'shape', 'count', 'clip']);
/** 設定を1つ変える */
function set(key, value) {
  state[key] = value;
  if (REBUILD.has(key)) {
    build();
    if (key !== 'shape') view();
  } else applyLook();
  syncPanel();
}

document.querySelector('[data-key=rock]').append(...ROCKS.map((id) => new Option(getDef(id).name, id)));
document.querySelector('[data-key=shape]').append(...ROCK_SHAPES.map((s, i) => new Option(s.label, i)));
for (const el of document.querySelectorAll('[data-key]')) {
  el.addEventListener('input', () => {
    const k = UNIT[el.dataset.unit] ?? 1;
    set(el.dataset.key, el.dataset.key === 'rock' ? el.value : Number(el.value) / k);
  });
}
$('ml-layers').addEventListener('click', (e) => {
  const v = e.target.dataset?.layers;
  if (v) set('layers', v === 'auto' ? 'auto' : Number(v));
});
$('ml-clip').addEventListener('click', () => set('clip', !state.clip));
$('ml-spin').addEventListener('click', () => set('spin', !state.spin));
$('ml-bg').addEventListener('click', (e) => e.target.dataset?.bg && (scene.background = new THREE.Color(e.target.dataset.bg)));

/** いまの視点で、層の数ごとの描画時間を測って表にする */
async function bench() {
  busy = true;
  const rows = await runBench(renderer, scene, camera, (n) => items.forEach((it) => it.shell.setLayers(n)));
  busy = false;
  $('ml-result').innerHTML =
    '<tr><th>層</th><th>ミリ秒/回</th><th>コマ/秒の目安</th><th>三角形</th></tr>' +
    rows.map((r) => `<tr><td>${r.layers}</td><td>${r.ms.toFixed(2)}</td><td>${r.fps.toFixed(0)}</td><td>${r.triangles.toLocaleString()}</td></tr>`).join('');
  return rows;
}
$('ml-bench').addEventListener('click', bench);
$('ml-gpu').textContent = `GPU：${gpuName(renderer)} ／ ${renderer.domElement.width}×${renderer.domElement.height}px（計測は画面の更新に縛られない連続描画）`;

resize();
build();
view();
syncPanel();
requestAnimationFrame(frame);

window.__moss = {
  state,
  set,
  bench,
  /** カメラを岩の中心から dist(m) の距離へ置く（省くと全体が収まる距離） */
  view: (dist) => view(1.15, dist),
  info: () => ({ layers: items.map((it) => it.shell.layers), text: updateLayers(), size: [renderer.domElement.width, renderer.domElement.height], gpu: gpuName(renderer) }),
};
