/**
 * 改良メダカ30品種の一覧（開発用）。横と上の2枚を並べ、押すと大きく回して見られる。
 *   npm run viewer → http://localhost:5182/medaka.html　（?q=品種名 で絞り込み）
 */
import * as THREE from 'three';
import { buildCreature } from '../../src/expedition/creatureBuilder.js';
import { MEDAKA, registerMedaka } from '../../src/expedition/medakaBreeds.js';
import { medakaCounts } from '../../src/expedition/medaka/model.js';

registerMedaka();
const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text ?? '', className: cls ?? '' });
const DIRS = { side: [0, 0, 1], top: [0, 1, 0.0001], front: [1, 0.06, 0.0001], spin: [0.5, 0.35, 1] };

/** 外接箱が収まるように、向き dir からカメラを置く */
function frame(camera, box, dir, top) {
  const mid = box.getCenter(new THREE.Vector3());
  camera.up.set(0, top ? 0 : 1, top ? -1 : 0);
  camera.position.set(...dir).normalize();
  camera.lookAt(0, 0, 0);
  const inv = camera.quaternion.clone().invert();
  const k = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.92;
  let dist = 0;
  for (let i = 0; i < 8; i++) {
    const v = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(mid).applyQuaternion(inv);
    dist = Math.max(dist, v.z + Math.max(Math.abs(v.y) / k, Math.abs(v.x) / (k * camera.aspect)));
  }
  camera.position.multiplyScalar(dist).add(mid);
  camera.near = dist / 100;
  camera.far = dist * 10;
  camera.updateProjectionMatrix();
}
const drop = (obj) => obj.traverse((m) => m.material?.dispose());

const [W, H] = [960, 480];
const small = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
small.setSize(W, H, false);
function shots(c) {
  const scene = new THREE.Scene();
  const obj = buildCreature(c);
  scene.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const camera = new THREE.PerspectiveCamera(20, W / H, 0.0001, 200);
  const urls = ['side', 'top'].map((v) => {
    frame(camera, box, DIRS[v], v === 'top');
    small.render(scene, camera);
    return small.domElement.toDataURL('image/png');
  });
  let tri = 0;
  obj.traverse((m) => m.isMesh && (tri += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3));
  drop(obj);
  return { urls, tri };
}

function card(c, no) {
  const { urls, tri } = shots(c);
  const fig = el('figure');
  const open = el('button', '', 'open');
  open.setAttribute('aria-label', `${c.name}を拡大`);
  const pair = el('div', '', 'pair');
  urls.forEach((src, i) => pair.append(Object.assign(new Image(), { src, alt: `${c.name}（${i ? '上' : '横'}）` })));
  open.append(pair);
  open.onclick = () => show(c);
  const cap = el('figcaption');
  const title = el('b', `${no}. ${c.name}`);
  title.prepend(el('span', c.shape, 'tag'));
  cap.append(title, el('small', c.trait), el('small', medakaCounts(c.id)), el('small', c.account), el('small', `根拠：${c.why}`));
  if (c.guess) cap.append(el('small', `推定：${c.guess}`, 'guess'));
  cap.append(el('small', `三角形 ${tri} 枚`));
  fig.append(open, cap);
  return Object.assign(fig, { breed: c });
}

// 拡大：開いている間だけ描く
let big, scene, camera, fish, box, raf, view = 'spin', angle = 0, zoom = 1, now;
function draw(ms) {
  raf = requestAnimationFrame(draw);
  if (fish.userData.uni) fish.userData.uni.uTime.value = ms / 1000;
  if (view === 'spin') angle = ms / 2600;
  frame(camera, box, view === 'spin' ? [Math.sin(angle), 0.32, Math.cos(angle)] : DIRS[view], view === 'top');
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
  big.render(scene, camera);
}
function show(c) {
  now = c;
  if (!$('md-big').open) $('md-big').showModal();
  const cv = $('md-canvas');
  big ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, canvas: cv });
  big.setPixelRatio(Math.min(2, devicePixelRatio));
  big.setSize(cv.clientWidth, cv.clientHeight, false);
  camera ??= new THREE.PerspectiveCamera(22, cv.clientWidth / cv.clientHeight, 0.0001, 200);
  if (fish) { scene.remove(fish); drop(fish); }
  scene ??= new THREE.Scene();
  fish = buildCreature(c);
  scene.add(fish);
  fish.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(fish);
  $('md-name').textContent = `${c.name}（${c.shape}）`;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(draw);
}
const shown = () => [...$('md-list').children].filter((f) => !f.hidden).map((f) => f.breed);
const step = (d) => { const l = shown(); show(l[(l.indexOf(now) + d + l.length) % l.length]); };
const near = (k) => (zoom = Math.min(8, Math.max(1, zoom * k)));
$('md-in').onclick = () => near(1.5);
$('md-out').onclick = () => near(1 / 1.5);
$('md-canvas').addEventListener('wheel', (e) => { e.preventDefault(); near(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
$('md-prev').onclick = () => step(-1);
$('md-next').onclick = () => step(1);
$('md-close').onclick = () => $('md-big').close();
$('md-big').addEventListener('close', () => cancelAnimationFrame(raf));
document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => (view = b.dataset.view)));

function filter() {
  const [q, s] = [$('md-search').value.trim(), $('md-shape').value];
  for (const f of $('md-list').children) f.hidden = !((!s || f.breed.shape === s) && `${f.breed.name}${f.breed.trait}${f.breed.account}`.includes(q));
  $('md-count').textContent = `${shown().length}品種`;
}
$('md-shape').append(new Option('すべての体型', ''), ...[...new Set(MEDAKA.map((c) => c.shape))].map((s) => new Option(s, s)));
$('md-search').value = new URLSearchParams(location.search).get('q') ?? '';
for (const id of ['md-search', 'md-shape']) $(id).addEventListener('input', filter);
for (const [i, c] of MEDAKA.entries()) {
  $('md-list').append(card(c, i + 1));
  filter();
  await new Promise((r) => setTimeout(r));
}
document.body.dataset.done = '1';
