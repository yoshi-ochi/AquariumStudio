// juv.mjs が開くページ：幼体モデルを升目に並べ、1枚の画像にして返す（ゲームの描画をそのまま使う）
import * as THREE from 'three';
import { getCreature as live } from '/src/expedition/creatureData.js';
import { PLANNED } from '/src/expedition/speciesRoster.js';
import { buildCreature } from '/src/expedition/creatureBuilder.js';
import { buildJuvenile } from '/src/breeding/juvenile/index.js';

const getCreature = (id) => live(id) ?? PLANNED.find((c) => c.id === id);
const { ids, ref, adult, cols, w: W, views: V, bg } = window.JOB;
const views = ref ? [] : V;
const H = Math.round(W * 0.72);
const HEAD = 20;
const DIR = { side: [0, 0, 1], top: [0, 1, 0.0001], front: [1, 0.06, 0.0001], diag: [0.75, 0.42, 0.8], back: [-0.8, 0.4, 0.7] };
const post = (p, body) => fetch(p, { method: 'POST', body });

function run() {
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1);
  R.setSize(W, H, false);
  const shots = (adult ? 1 : 0) + views.length;
  const out = Object.assign(document.createElement('canvas'), { width: W * shots * cols, height: (H + HEAD) * Math.ceil(ids.length / cols) });
  const g = out.getContext('2d');
  g.fillStyle = '#08202e';
  g.fillRect(0, 0, out.width, out.height);
  const draw = (obj, dir, x, y) => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(bg);
    scene.add(obj);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const mid = box.getCenter(new THREE.Vector3());
    const cam = new THREE.PerspectiveCamera(20, W / H, 0.0001, 1000);
    if (dir === 'top') cam.up.set(0, 0, -1);
    cam.position.set(...DIR[dir]).normalize();
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
    const inv = cam.quaternion.clone().invert();
    const k = Math.tan(THREE.MathUtils.degToRad(10)) * 0.93;
    let d = 0;
    for (let i = 0; i < 8; i++) {
      const v = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(mid).applyQuaternion(inv);
      d = Math.max(d, v.z + Math.max(Math.abs(v.y) / k, Math.abs(v.x) / (k * (W / H))));
    }
    cam.position.multiplyScalar(d).add(mid);
    cam.near = d / 100;
    cam.far = d * 10;
    cam.updateProjectionMatrix();
    R.render(scene, cam);
    g.drawImage(R.domElement, x, y);
  };
  ids.forEach((id, i) => {
    const x = (i % cols) * W * shots;
    const y = Math.floor(i / cols) * (H + HEAD);
    const c = getCreature(id);
    let n = 0;
    try {
      const j = ref ? new THREE.Group() : buildJuvenile(id, c);
      j.traverse((m) => m.geometry && (n += m.geometry.attributes.position.count / 3));
      if (adult) draw(buildCreature(c), V[0], x, y + HEAD);
      views.forEach((v, q) => draw(j, v, x + W * (q + (adult ? 1 : 0)), y + HEAD));
    } catch (e) { g.fillStyle = '#f88'; g.fillText(String(e), x + 6, y + 60); }
    g.fillStyle = '#fff';
    g.font = '13px "Yu Gothic UI", Meiryo, sans-serif';
    g.fillText(`${c.nameJa ?? c.name} ${id} ${n}面`, x + 6, y + 15);
  });
  return out.toDataURL('image/jpeg', 0.9).split(',')[1];
}
try { await post('/__sheet/save', run()); } catch (e) { await post('/__sheet/error', String(e.stack ?? e)); }
