/**
 * 変色個体の一覧（開発用）。もとの種と、実在の変色個体・品種（src/morphs/）を並べて見比べる。
 *   npm run viewer → http://localhost:5182/morphs.html　（?q=和名 で絞り込み）
 */
import * as THREE from 'three';
import { getCreature } from '../../src/expedition/creatureData.js';
import { buildCreature } from '../../src/expedition/creatureBuilder.js';
import { MORPHS, TYPE_NAME, isChecked } from '../../src/morphs/morphData.js';
import { CATEGORIES, categoryOf } from '../../src/expedition/speciesCategories.js';

const $ = (id) => document.getElementById(id);
const [W, H] = [480, 360];
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
renderer.setSize(W, H, false);
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, W / H, 0.0001, 200);

/** 横からの1枚（平たい種は上から） */
export function shot(id, variant, time = 0) {
  const obj = buildCreature(getCreature(id), variant);
  if (obj.userData.uni) obj.userData.uni.uTime.value = time;
  scene.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const flat = size.z > size.y * 1.5;
  const under = MORPHS[id]?.find((m) => `real:${m.key}` === variant)?.view === 'bottom';
  const dir = new THREE.Vector3(...(flat ? [0.15, under ? -1 : 1, 0.75] : [0.32, 0.2, 1])).normalize();
  const h = flat ? size.z * 0.85 + size.y * 0.6 : size.y;
  const fov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(h / 2 / fov, size.x / 2 / fov / camera.aspect) * 1.1 + size.z * 0.5;
  camera.position.copy(c).addScaledVector(dir, dist);
  camera.near = dist / 100;
  camera.far = dist * 10;
  camera.lookAt(c);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  let tri = 0;
  obj.traverse((m) => {
    if (m.isMesh && m.visible) tri += m.geometry.attributes.position.count / 3;
    m.material?.dispose();
  });
  scene.remove(obj);
  return { url: renderer.domElement.toDataURL('image/png'), tri };
}

const params = new URLSearchParams(location.search);
$('mo-search').value = params.get('q') ?? '';
const option = (v, t) => new Option(t, v);
$('mo-group').append(option('', 'すべての分類'), ...CATEGORIES.filter((c) => Object.keys(MORPHS).some((id) => categoryOf(getCreature(id)) === c.key)).map((c) => option(c.key, c.name)));
$('mo-type').append(option('', 'すべての型'), ...Object.entries(TYPE_NAME).map(([k, v]) => option(k, v)));

const shots = new Map();
const cached = (id, v) => {
  const k = `${id}|${v ?? ''}`;
  if (!shots.has(k)) shots.set(k, shot(id, v));
  return shots.get(k);
};
function card(id, variant, title, tag, text) {
  const fig = document.createElement('figure');
  if (!variant) fig.className = 'base';
  const img = new Image();
  img.src = cached(id, variant).url;
  img.alt = title;
  const cap = document.createElement('figcaption');
  const b = document.createElement('b');
  b.textContent = title;
  const small = document.createElement('small');
  small.textContent = text;
  if (tag) {
    const t = document.createElement('span');
    t.className = 'tag';
    t.textContent = tag;
    b.prepend(t);
  }
  cap.append(b, small);
  fig.append(img, cap);
  return fig;
}

let job = 0;
async function render() {
  const my = ++job;
  const q = $('mo-search').value.trim();
  const [group, type] = [$('mo-group').value, $('mo-type').value];
  $('mo-list').replaceChildren();
  let n = 0;
  let kinds = 0;
  for (const [id, list] of Object.entries(MORPHS)) {
    const c = getCreature(id);
    if (group && categoryOf(c) !== group) continue;
    const hit = list.filter((m) => (!type || m.type === type) && (!q || `${c.name}${m.name}`.includes(q)));
    if (!hit.length) continue;
    const sec = document.createElement('section');
    const h2 = document.createElement('h2');
    h2.textContent = c.name;
    const row = document.createElement('div');
    row.className = 'row';
    row.append(card(id, null, '通常', '', `三角形 ${cached(id, null).tri} 枚`), ...hit.map((m) => card(id, `real:${m.key}`, m.name, TYPE_NAME[m.type], `${m.src}${isChecked(id, m.key) ? '' : '（原典は未確認）'}${m.guess ? `｜推定：${m.guess}` : ''}`)));
    sec.append(h2, row);
    $('mo-list').append(sec);
    n += hit.length;
    kinds++;
    $('mo-count').textContent = `${kinds}種・${n}点`;
    await new Promise((r) => setTimeout(r));
    if (my !== job) return;
  }
  document.body.dataset.done = '1';
}
for (const id of ['mo-search', 'mo-group', 'mo-type']) $(id).addEventListener('input', render);
render();

/** 一覧画像（確認用）。items = ['種id', '種id|variant', …]、labels があれば名前を書く。コンソールから使う */
async function sheet(items, { cols = 6, w = 300, labels, time = 0 } = {}) {
  const [h, lab] = [w * 0.75, 22];
  const cv = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(items.length / cols) * (h + lab) });
  const g = cv.getContext('2d');
  g.fillStyle = '#0f3d55';
  g.fillRect(0, 0, cv.width, cv.height);
  g.font = '14px system-ui, "Yu Gothic UI", sans-serif';
  for (const [i, item] of items.entries()) {
    if (!item) continue;
    const [id, v] = item.split('|');
    const [x, y] = [(i % cols) * w, Math.floor(i / cols) * (h + lab)];
    if (!v) {
      g.fillStyle = '#1b5470'; // 元の種は地の色を変えて見分ける
      g.fillRect(x + 2, y + 2, w - 4, h + lab - 4);
    }
    g.fillStyle = '#fff';
    try {
      const im = new Image();
      im.src = shot(id, v || null, time).url;
      await im.decode();
      g.drawImage(im, x, y, w, h);
      g.fillText(labels?.[i] ?? item, x + 5, y + h + 15, w - 10);
    } catch (err) {
      g.fillText(`${item}：${err.message}`, x + 5, y + h + 15, w - 10);
    }
  }
  return new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.88));
}
window.__morphs = { shot, sheet, MORPHS, TYPE_NAME, getCreature };
